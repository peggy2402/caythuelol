import { Injectable, NotFoundException, BadRequestException, Logger } from '@nestjs/common';
import { InjectModel, InjectConnection } from '@nestjs/mongoose';
import { Model, Types, Connection } from 'mongoose';

import { IUser, UserRole } from '../../../database/schemas/User';
import { IOrder, OrderStatus } from '../../../database/schemas/Order';
import {
  ITransaction,
  TransactionType,
  TransactionStatus,
} from '../../../database/schemas/Transaction';
import { IBoosterApplication } from '../../../database/schemas/BoosterApplication';
import { ISystemSetting } from '../../../database/schemas/SystemSetting';
import { IBlog } from '../../../database/schemas/Blog';
import { IWithdrawal } from '../../../database/schemas/Withdrawal';
import { IAuditLog } from '../../../database/schemas/AuditLog';
import { IBoosterProfile } from '../../../database/schemas/BoosterProfile';
import {
  IOperatingExpense,
  ExpenseCategory,
  ExpenseCycle,
} from '../../../database/schemas/OperatingExpense';
import { getClientIp } from '../../../common/utils/ip.util';
import { encryptSecret, decryptSecret } from '../../../common/utils/crypto.util';
import { LoyaltyService } from '../../loyalty/loyalty.service';
import { NotificationsService } from '../../notifications/notifications.service';
import { MailService } from '../../../common/mail.service';
import * as bcrypt from 'bcryptjs';

@Injectable()
export class AdminDisputesService {
  private readonly logger = new Logger(AdminDisputesService.name);

  constructor(
    @InjectModel('User') private userModel: Model<IUser>,
    @InjectModel('Order') private orderModel: Model<IOrder>,
    @InjectModel('Transaction') private transactionModel: Model<ITransaction>,
    @InjectModel('BoosterProfile') private boosterProfileModel: Model<IBoosterProfile>,
    @InjectModel('BoosterApplication') private boosterAppModel: Model<IBoosterApplication>,
    @InjectModel('SystemSetting') private settingModel: Model<ISystemSetting>,
    @InjectModel('Blog') private blogModel: Model<IBlog>,
    @InjectModel('Withdrawal') private withdrawalModel: Model<IWithdrawal>,
    @InjectModel('AuditLog') private auditLogModel: Model<IAuditLog>,
    @InjectModel('OperatingExpense') private expenseModel: Model<IOperatingExpense>,
    @InjectConnection() private readonly connection: Connection,
    private loyaltyService: LoyaltyService,
    private notificationsService: NotificationsService,
    private mailService: MailService,
  ) {}

  async listDisputes() {
    const disputes = await this.orderModel
      .find({ status: OrderStatus.DISPUTED })
      .populate('customerId', 'username email')
      .populate('boosterId', 'username email')
      .sort({ updatedAt: -1 })
      .lean();

    return { success: true, disputes };
  }

  async resolveDispute(
    orderId: string,
    decision: 'REFUND_CUSTOMER' | 'PAY_BOOSTER' | 'RESUME' | 'REJECT_DISPUTE_REQUIRE_ACTION',
  ) {
    const session = await this.connection.startSession();
    session.startTransaction();

    try {
      const order = await this.orderModel.findById(orderId).session(session);
      if (!order) throw new NotFoundException('Không tìm thấy đơn hàng');

      // Tìm tất cả các khoản PAYMENT_RELEASE đã từng giải ngân cho booster từ đơn này
      const boosterReleaseTxs = await this.transactionModel.find({
        orderId: order._id,
        type: TransactionType.PAYMENT_RELEASE,
        userId: order.boosterId,
      }).session(session);

      const totalPaidToBooster = boosterReleaseTxs.reduce((sum, tx) => sum + (tx.amount || 0), 0);
      const wasBoosterPaid = totalPaidToBooster > 0;

      if (decision === 'REFUND_CUSTOMER') {
        const customer = await this.userModel.findById(order.customerId).session(session);
        if (customer) {
          customer.wallet_balance += order.pricing.deposit_amount;
          await customer.save({ session });

          await this.transactionModel.create(
            [
              {
                userId: customer._id,
                orderId: order._id,
                type: TransactionType.REFUND,
                amount: order.pricing.deposit_amount,
                balanceAfter: customer.wallet_balance,
                status: TransactionStatus.SUCCESS,
                description: `Hoàn tiền khiếu nại đơn #${order.orderCode || order._id.toString().slice(-6)}`,
              },
            ],
            { session },
          );
        }

        order.status = OrderStatus.REFUNDED;
        order.dispute = {
          ...(order.dispute || { reason: '' }),
          status: 'RESOLVED',
          resolution: 'ADMIN_REFUND_CUSTOMER',
          resolvedByRole: 'ADMIN',
          resolvedAt: new Date(),
          fundsDeducted: Boolean(wasBoosterPaid),
        } as any;

        // Tự động thu hồi điểm tích lũy đã cộng từ đơn này khi hoàn tiền khiếu nại cho Customer
        await this.loyaltyService.revokeOrderPoints(
          order.customerId.toString(),
          order._id as Types.ObjectId,
          order.orderCode || order._id.toString().slice(-6),
          session,
        );

        // Penalty debt system if booster was paid (Chỉ thu hồi đúng số tiền thực tế đã giải ngân cho Booster)
        if (wasBoosterPaid && order.boosterId && totalPaidToBooster > 0) {
          const booster = await this.userModel.findById(order.boosterId).session(session);
          if (booster) {
            const amountToRevoke = totalPaidToBooster;
            if (order.dispute?.fundsDeducted) {
              // Tiền đã bị hold vào pending_balance lúc tạo khiếu nại, giờ chỉ cần hủy bỏ khỏi pending_balance
              booster.pending_balance = Math.max(0, (booster.pending_balance || 0) - amountToRevoke);
            } else {
              // Chưa bị hold trước đó: trừ wallet_balance
              booster.wallet_balance -= amountToRevoke;
              if (booster.wallet_balance < 0) {
                booster.debt_info = booster.debt_info || { is_in_debt: false, reminder_count: 0 };
                booster.debt_info.is_in_debt = true;
                booster.debt_info.reminder_count = 0;
                booster.debt_info.ban_deadline = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
              }
            }
            await booster.save({ session });

            const isDepositCompensation = amountToRevoke < (order.pricing?.booster_earnings || 0);
            await this.transactionModel.create(
              [
                {
                  userId: booster._id,
                  orderId: order._id,
                  type: TransactionType.DISPUTE_PENALTY,
                  amount: -amountToRevoke,
                  balanceAfter: booster.wallet_balance,
                  status: TransactionStatus.SUCCESS,
                  description: isDepositCompensation
                    ? `Thu hồi tiền bồi thường cọc do khiếu nại thành công đơn #${order.orderCode || order._id.toString().slice(-6)}`
                    : `Thu hồi tiền công do khiếu nại thành công đơn #${order.orderCode || order._id.toString().slice(-6)}`,
                },
              ],
              { session },
            );
          }
        }
      } else if (decision === 'PAY_BOOSTER') {
        if (order.dispute?.fundsDeducted && order.boosterId) {
          // Tiền công hoặc tiền bồi thường cọc đang bị hold ở pending_balance: giải phóng trở lại wallet_balance cho Booster
          const amountToRelease = (order.dispute as any)?.deductedAmount || totalPaidToBooster || order.pricing?.booster_earnings || 0;
          const booster = await this.userModel.findById(order.boosterId).session(session);
          if (booster && amountToRelease > 0) {
            booster.pending_balance = Math.max(0, (booster.pending_balance || 0) - amountToRelease);
            booster.wallet_balance += amountToRelease;
            await booster.save({ session });

            await this.transactionModel.create(
              [
                {
                  userId: booster._id,
                  orderId: order._id,
                  type: TransactionType.PAYMENT_RELEASE,
                  amount: amountToRelease,
                  balanceAfter: booster.wallet_balance,
                  status: TransactionStatus.SUCCESS,
                  description: `Giải tỏa tiền tạm giữ đơn hàng #${order.orderCode || order._id.toString().slice(-6)} sau khi khiếu nại được giải quyết`,
                },
              ],
              { session },
            );
          }
        } else if (!wasBoosterPaid && order.boosterId) {
          const booster = await this.userModel.findById(order.boosterId).session(session);
          if (booster) {
            // Sàn chỉ có thể chi trả tối đa trên số tiền thực tế khách đã đóng
            const totalCustomerPaid = order.pricing?.deposit_amount || order.pricing?.total_amount || 0;
            const platformFee = order.pricing?.service_fee || order.pricing?.platform_fee || Math.round((order.pricing?.base_price || totalCustomerPaid) * 0.02);
            const safeDepositEarnings = Math.max(0, totalCustomerPaid - platformFee);

            // Nếu đơn đã thanh toán toàn bộ: trả đúng booster_earnings
            // Nếu đơn mới cọc và khách bỏ đơn (mất cọc): trả tiền cọc sau khi trừ phí sàn an toàn
            const amount = order.payment?.final_paid
              ? (order.pricing?.booster_earnings || safeDepositEarnings)
              : (order.pricing?.booster_earnings && order.pricing.booster_earnings <= safeDepositEarnings
                  ? order.pricing.booster_earnings
                  : safeDepositEarnings);

            booster.wallet_balance += amount;
            await booster.save({ session });

            await this.transactionModel.create(
              [
                {
                  userId: booster._id,
                  orderId: order._id,
                  type: TransactionType.PAYMENT_RELEASE,
                  amount,
                  balanceAfter: booster.wallet_balance,
                  status: TransactionStatus.SUCCESS,
                  description: `Giải ngân khiếu nại (Khách mất cọc) đơn #${order.orderCode || order._id.toString().slice(-6)}: +${amount.toLocaleString('vi-VN')} đ (Phí sàn: ${platformFee.toLocaleString('vi-VN')} đ)`,
                },
              ],
              { session },
            );
          }
        }
        order.status = OrderStatus.COMPLETED;
        order.payment = order.payment || ({} as any);
        order.payment.booster_received_pending = true;
        order.payment.booster_released = true;
        (order.payment as any).hold_until = undefined;
        order.dispute = {
          ...(order.dispute || { reason: '' }),
          status: 'REJECTED',
          resolution: 'ADMIN_PAY_BOOSTER',
          resolvedByRole: 'ADMIN',
          resolvedAt: new Date(),
          fundsDeducted: false,
        } as any;
        const paidTotal = order.pricing?.final_amount || order.pricing?.total_amount || 0;
        if (paidTotal > 0) {
          await this.loyaltyService.awardOrderPoints(
            order.customerId.toString(),
            order._id as Types.ObjectId,
            order.orderCode || order._id.toString().slice(-6),
            paidTotal,
            session,
          );
        }
      } else if (decision === 'RESUME') {
        const prevStatus = (order.dispute as any)?.previousStatus;
        const hasMatches = Array.isArray(order.match_history) && order.match_history.length > 0;
        const hadInProgress =
          hasMatches ||
          (Array.isArray(order.timeline) &&
            order.timeline.some((t: any) => t.status === OrderStatus.IN_PROGRESS));

        order.status =
          prevStatus === OrderStatus.APPROVED || (!hadInProgress && prevStatus !== OrderStatus.IN_PROGRESS)
            ? OrderStatus.APPROVED
            : OrderStatus.IN_PROGRESS;

        order.dispute = {
          ...(order.dispute || { reason: '' }),
          status: 'RESOLVED',
          resolution: 'ADMIN_RESUMED',
          resolvedByRole: 'ADMIN',
          resolvedAt: new Date(),
          adminNote:
            (order.dispute?.adminNote ? order.dispute.adminNote + ' | ' : '') +
            'Admin phân xử: Mở lại đơn tiếp tục thực hiện',
        } as any;
      } else if (decision === 'REJECT_DISPUTE_REQUIRE_ACTION') {
        // Bác khiếu nại của khách, yêu cầu khách tiếp tục xử lý sai lệch rank
        if (order.mismatch_info) {
          order.status = OrderStatus.RANK_MISMATCH;
        } else {
          order.status = OrderStatus.IN_PROGRESS;
        }
        order.dispute = {
          ...(order.dispute || { reason: '' }),
          status: 'REJECTED',
          resolution: 'ADMIN_REJECTED_MISMATCH',
          resolvedByRole: 'ADMIN',
          resolvedAt: new Date(),
          adminNote: (order.dispute?.adminNote ? order.dispute.adminNote + ' | ' : '') + 'Admin đối soát xác nhận Booster đúng. Bác khiếu nại, chuyển về để Khách xử lý tiếp.',
        } as any;
      }

      const isFullPaymentOrder =
        order.serviceType === 'RANK_BOOST' ||
        (order.pricing?.deposit_amount || 0) >= (order.pricing?.total_amount || 0) ||
        Boolean(order.payment?.final_paid);
      const moneyLabel = isFullPaymentOrder ? 'tiền thanh toán' : 'tiền cọc';

      if (!order.timeline) order.timeline = [];
      order.timeline.push({
        status: order.status,
        timestamp: new Date(),
        note: `Admin phân xử khiếu nại [${decision}]: ${
          decision === 'REFUND_CUSTOMER'
            ? `Hoàn ${order.pricing.deposit_amount.toLocaleString('vi-VN')} đ ${moneyLabel} về ví khách.`
            : decision === 'PAY_BOOSTER'
            ? `Giải ngân ${moneyLabel} hợp lệ cho Booster.`
            : decision === 'REJECT_DISPUTE_REQUIRE_ACTION'
            ? 'Admin bác bỏ khiếu nại của khách. Giữ nguyên báo cáo lệch rank của Booster, chuyển về cho Khách xử lý tiếp.'
            : 'Admin phê duyệt mở lại đơn để tiếp tục thực hiện.'
        }`,
      });

      await order.save({ session });
      await session.commitTransaction();

      // Gửi thông báo minh bạch cho cả Khách hàng & Booster về quyết định của Ban Quản Trị
      const orderCodeDisplay = order.orderCode || order._id.toString().slice(-6).toUpperCase();
      if (decision === 'REJECT_DISPUTE_REQUIRE_ACTION') {
        this.notificationsService
          .notifyUser({
            userId: order.customerId,
            title: `Phán quyết khiếu nại - Đơn #${orderCodeDisplay}`,
            message: `Ban Quản Trị đã đối soát bằng chứng từ Booster và xác nhận báo cáo sai lệch Rank là chính xác. Khiếu nại đã đóng. Vui lòng vào đơn hàng để gửi lại tài khoản hoặc xác nhận bù cọc.`,
            type: 'ORDER_UPDATE',
            variant: 'warning',
            link: `/orders/${order._id}`,
          })
          .catch(() => {});
      } else if (decision === 'RESUME') {
        this.notificationsService
          .notifyUser({
            userId: order.customerId,
            title: `Ban Quản Trị đã mở lại đơn #${orderCodeDisplay}`,
            message: `Ban Quản Trị đã xem xét khiếu nại và mở lại đơn #${orderCodeDisplay} để Booster tiếp tục thực hiện. Bạn vẫn được bảo lưu đầy đủ quyền đối soát 24h sau khi đơn hoàn thành.`,
            type: 'ORDER_UPDATE',
            variant: 'info',
            link: `/orders/${order._id}`,
          })
          .catch(() => {});
        if (order.boosterId) {
          this.notificationsService
            .notifyUser({
              userId: order.boosterId,
              title: `Ban Quản Trị đã mở lại đơn #${orderCodeDisplay}`,
              message: `Ban Quản Trị đã phê duyệt mở lại đơn hàng #${orderCodeDisplay}. Vui lòng tiếp tục hoàn thành đơn theo đúng mục tiêu cam kết.`,
              type: 'ORDER_UPDATE',
              variant: 'info',
              link: `/orders/${order._id}`,
            })
            .catch(() => {});
        }
      } else if (decision === 'PAY_BOOSTER') {
        this.notificationsService
          .notifyUser({
            userId: order.customerId,
            title: `Phán quyết tranh chấp - Đơn #${orderCodeDisplay}`,
            message: `Ban Quản Trị đã đối soát bằng chứng và quyết định hoàn tất đơn #${orderCodeDisplay}, giải ngân tiền công cho Booster. Tranh chấp đã đóng dứt điểm.`,
            type: 'ORDER_UPDATE',
            variant: 'info',
            link: `/orders/${order._id}`,
          })
          .catch(() => {});
        if (order.boosterId) {
          this.notificationsService
            .notifyUser({
              userId: order.boosterId,
              title: `Tranh chấp đơn #${orderCodeDisplay} đã được giải quyết`,
              message: `Ban Quản Trị đã xác nhận hoàn thành đơn #${orderCodeDisplay} và giải ngân trực tiếp tiền công vào số dư khả dụng của bạn.`,
              type: 'PAYMENT',
              variant: 'success',
              link: `/orders/${order._id}`,
            })
            .catch(() => {});
        }
      } else if (decision === 'REFUND_CUSTOMER') {
        this.notificationsService
          .notifyUser({
            userId: order.customerId,
            title: `Hoàn tiền tranh chấp - Đơn #${orderCodeDisplay}`,
            message: `Ban Quản Trị đã chấp nhận khiếu nại và hoàn tiền đơn #${orderCodeDisplay} về ví của bạn.`,
            type: 'PAYMENT',
            variant: 'success',
            link: `/orders/${order._id}`,
          })
          .catch(() => {});
        if (order.boosterId) {
          this.notificationsService
            .notifyUser({
              userId: order.boosterId,
              title: `Phán quyết tranh chấp - Đơn #${orderCodeDisplay}`,
              message: `Ban Quản Trị đã quyết định hoàn tiền đơn #${orderCodeDisplay} cho Khách hàng sau khi đối soát bằng chứng.`,
              type: 'ORDER_UPDATE',
              variant: 'warning',
              link: `/orders/${order._id}`,
            })
            .catch(() => {});
        }
      }

      return { success: true, message: `Phân xử khiếu nại thành công [${decision}]` };
    } catch (error) {
      await session.abortTransaction();
      throw error;
    } finally {
      session.endSession();
    }
  }


  async getOrders(query: {
    page?: number;
    limit?: number;
    status?: string;
    search?: string;
    game?: string;
    env?: string;
    timeRange?: string;
    startDate?: string;
    endDate?: string;
  }): Promise<any> {
    const page = Number(query.page || 1);
    const limit = Number(query.limit || 15);
    const skip = (page - 1) * limit;

    const andConditions: any[] = [];

    const testUsers = await this.userModel
      .find({
        $or: [
          { isTestAccount: true },
          { email: { $regex: /@(datingbomb\.com|test\.com|example\.com)$/i } },
        ],
      })
      .select('_id')
      .lean();
    const testUserIds = testUsers.map((u: any) => u._id);
    const testOrderCondition: any = {
      $or: [
        { isTest: true },
        { 'details.isTest': true },
        ...(testUserIds.length > 0
          ? [{ customerId: { $in: testUserIds } }, { boosterId: { $in: testUserIds } }]
          : []),
      ],
    };

    const envFilter = String(query.env || 'ALL').toUpperCase();
    let envMatchForStats: Record<string, any> = {};
    if (envFilter === 'TEST') {
      andConditions.push(testOrderCondition);
      envMatchForStats = testOrderCondition;
    } else if (envFilter === 'PRODUCTION') {
      const prodCond = { $nor: [testOrderCondition] };
      andConditions.push(prodCond);
      envMatchForStats = prodCond;
    }

    // Filter status
    if (query.status && query.status !== 'ALL') {
      andConditions.push({ status: query.status });
    }

    // Filter game
    if (query.game && query.game !== 'ALL') {
      const g = query.game.trim();
      const gRegex = new RegExp(`^${g}$`, 'i');
      andConditions.push({
        $or: [
          { 'snapshot.gameCode': gRegex },
          { 'details.game': gRegex },
          { 'details.gameCode': gRegex },
          { game: gRegex },
          { gameCode: gRegex },
        ],
      });
    }

    // Filter time range
    if (query.timeRange && query.timeRange !== 'ALL') {
      const now = new Date();
      let start: Date | null = null;
      let end: Date | null = null;

      if (query.timeRange === 'TODAY') {
        start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
        end = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
      } else if (query.timeRange === 'YESTERDAY') {
        start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1, 0, 0, 0, 0);
        end = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1, 23, 59, 59, 999);
      } else if (query.timeRange === '7DAYS') {
        start = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      } else if (query.timeRange === '30DAYS') {
        start = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      } else if (query.timeRange === 'THIS_MONTH') {
        start = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
      }

      const dateClause: any = {};
      if (start) dateClause.$gte = start;
      if (end) dateClause.$lte = end;
      if (start || end) {
        andConditions.push({ createdAt: dateClause });
      }
    } else if (query.startDate || query.endDate) {
      const dateClause: any = {};
      if (query.startDate) dateClause.$gte = new Date(query.startDate);
      if (query.endDate) {
        const e = new Date(query.endDate);
        e.setHours(23, 59, 59, 999);
        dateClause.$lte = e;
      }
      andConditions.push({ createdAt: dateClause });
    }

    // Search query
    if (query.search && query.search.trim()) {
      const trimmed = query.search.trim();
      const searchRegex = { $regex: trimmed, $options: 'i' };
      const searchOr: any[] = [
        { orderCode: searchRegex },
        { service_type: searchRegex },
        { 'game_account.ingame_name': searchRegex },
        { 'details.ingame_name': searchRegex },
        { 'details.current_rank': searchRegex },
        { 'details.desired_rank': searchRegex },
      ];

      if (Types.ObjectId.isValid(trimmed)) {
        searchOr.push({ _id: new Types.ObjectId(trimmed) });
      }

      // Check if matches user username / email
      const matchedUsers = await this.userModel.find({
        $or: [{ username: searchRegex }, { email: searchRegex }]
      }).select('_id').limit(20).lean();

      if (matchedUsers.length > 0) {
        const userIds = matchedUsers.map(u => u._id);
        searchOr.push({ customerId: { $in: userIds } });
        searchOr.push({ boosterId: { $in: userIds } });
      }

      andConditions.push({ $or: searchOr });
    }

    const filter = andConditions.length > 0 ? { $and: andConditions } : {};

    const [rawOrders, total, statsCounts] = await Promise.all([
      this.orderModel
        .find(filter)
        .populate('customerId', 'username email profile avatar isTestAccount')
        .populate('boosterId', 'username email profile avatar isTestAccount')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      this.orderModel.countDocuments(filter),
      this.orderModel.aggregate([
        ...(Object.keys(envMatchForStats).length > 0 ? [{ $match: envMatchForStats }] : []),
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 },
          },
        },
      ]),
    ]);

    const testIdSet = new Set(testUserIds.map((id: any) => String(id)));
    const orders = (rawOrders || []).map((o: any) => {
      const custTest =
        Boolean(o.customerId?.isTestAccount) ||
        (o.customerId?._id && testIdSet.has(String(o.customerId._id)));
      const boostTest =
        Boolean(o.boosterId?.isTestAccount) ||
        (o.boosterId?._id && testIdSet.has(String(o.boosterId._id)));
      return {
        ...o,
        isTest: Boolean(o.isTest || o.details?.isTest || custTest || boostTest),
      };
    });

    const totalPages = Math.ceil(total / limit) || 1;

    // Convert aggregate stats to friendly key-value map
    const summaryStats: Record<string, number> = {
      TOTAL: 0,
      IN_PROGRESS: 0,
      COMPLETED: 0,
      DISPUTED: 0,
      RANK_MISMATCH: 0,
    };
    statsCounts.forEach((sc: any) => {
      summaryStats[sc._id] = sc.count;
      summaryStats.TOTAL += sc.count;
    });

    return {
      orders,
      summaryStats,
      pagination: {
        total,
        page,
        totalPages,
        limit,
      },
    };
  }

  // 2. Quản lý Bài viết (Blogs CMS)

  async getDisputes(status?: string): Promise<any> {
    const filter: any = {};
    if (!status || status === 'PENDING') {
      filter.status = OrderStatus.DISPUTED;
    } else if (status === 'RESOLVED') {
      filter.status = {
        $in: [
          OrderStatus.REFUNDED,
          OrderStatus.CANCELLED,
          OrderStatus.COMPLETED,
          OrderStatus.IN_PROGRESS,
          OrderStatus.APPROVED,
          OrderStatus.RANK_MISMATCH,
        ],
      };
      filter.$or = [
        { 'dispute.status': { $in: ['RESOLVED', 'REJECTED'] } },
        { 'dispute.reason': { $exists: true } },
      ];
    } else if (status === 'ALL') {
      filter.$or = [
        { status: OrderStatus.DISPUTED },
        { 'dispute.status': { $exists: true } },
        { 'dispute.reason': { $exists: true } },
      ];
    }

    const disputes = await this.orderModel
      .find(filter)
      .populate('customerId', 'username email profile')
      .populate('boosterId', 'username email profile')
      .sort({ updatedAt: -1 })
      .lean();

    return { success: true, disputes };
  }

  async updateDisputeNote(orderId: string, note: string): Promise<any> {
    const order = await this.orderModel.findById(orderId);
    if (!order) throw new NotFoundException('Không tìm thấy đơn hàng');

    order.admin_note = note;
    if (order.dispute) {
      order.dispute.adminNote = note;
    }
    await order.save();

    return { success: true, message: 'Đã cập nhật ghi chú nội bộ' };
  }

  // 9. Cấu hình Riot API
}
