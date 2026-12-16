import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { InjectModel, InjectConnection } from '@nestjs/mongoose';
import { Model, Types, Connection } from 'mongoose';

import { IOrder, OrderStatus, SettlementStatus, IOrderSnapshot } from '../../../database/schemas/Order';
import { getEscrowHoldHours } from './escrow-hold.util';
import { IUser, UserRole } from '../../../database/schemas/User';
import {
  ITransaction,
  TransactionType,
  TransactionStatus,
} from '../../../database/schemas/Transaction';
import { MailService } from '../../../common/mail.service';
import { DiscordService } from '../../../common/discord.service';
import { PricingEngineService } from '../../pricing/pricing-engine.service';
import { LoyaltyService } from '../../loyalty/loyalty.service';
import { NotificationsService } from '../../notifications/notifications.service';
import { ChatGateway } from '../../chat/chat.gateway';
import { IBoosterProfile } from '../../../database/schemas/BoosterProfile';
import {
  AOV_RANK_LADDER,
  matchAovLadderIndex,
  calculateAovStarDifferencePricing,
  isAovRankExceeded,
} from '../../../common/aov.config';

@Injectable()
export class OrderDisputeService {
  private readonly logger = new Logger(OrderDisputeService.name);

  constructor(
    @InjectModel('Order') private orderModel: Model<IOrder>,
    @InjectModel('User') private userModel: Model<IUser>,
    @InjectModel('Transaction') private transactionModel: Model<ITransaction>,
    @InjectModel('BoosterProfile') private boosterProfileModel: Model<IBoosterProfile>,
    @InjectConnection() private readonly connection: Connection,
    private mailService: MailService,
    private pricingEngine: PricingEngineService,
    private loyaltyService: LoyaltyService,
    private notificationsService: NotificationsService,
    private chatGateway: ChatGateway,
    private discordService: DiscordService,
  ) {}

  async createDispute(
    orderId: string,
    userId: string,
    reason: string,
    userRole?: string,
    category?: string,
  ) {
    let filter: any;
    if (Types.ObjectId.isValid(orderId)) {
      filter = { $or: [{ _id: new Types.ObjectId(orderId) }, { orderCode: orderId }] };
    } else {
      filter = { orderCode: orderId.trim().toUpperCase() };
    }

    const order = await this.orderModel.findOne(filter);
    if (!order) throw new NotFoundException('Không tìm thấy đơn hàng');

    const customerIdStr = (order.customerId as any)?._id?.toString() || order.customerId?.toString();
    const boosterIdStr = (order.boosterId as any)?._id?.toString() || order.boosterId?.toString();
    const isAdmin = userRole === UserRole.ADMIN || userRole === UserRole.STAFF;
    const uid = userId?.toString();

    if (uid !== customerIdStr && uid !== boosterIdStr && !isAdmin) {
      throw new ForbiddenException('Bạn không có quyền báo lỗi hoặc khiếu nại đơn hàng này');
    }

    const openedByRole: 'CUSTOMER' | 'BOOSTER' | 'ADMIN' =
      uid === boosterIdStr ? 'BOOSTER' : uid === customerIdStr ? 'CUSTOMER' : 'ADMIN';

    // Booster không được mở khiếu nại sau khi đã báo cáo hoàn thành đơn hàng
    if (openedByRole === 'BOOSTER' && order.status === OrderStatus.COMPLETED) {
      throw new BadRequestException(
        'Đơn hàng đã hoàn thành và đang trong thời gian đối soát Escrow. Booster không thể mở báo cáo sự cố lúc này.',
      );
    }

    const previousStatus = order.status;

    // Chỉ khóa cổng khiếu nại nếu đơn đã có phán quyết cuối cùng từ Admin (ADMIN_PAY_BOOSTER)
    const existingDisputeResolution = String((order.dispute as any)?.resolution || '').toUpperCase();
    const existingDisputeStatus = String((order.dispute as any)?.status || '').toUpperCase();
    const isFinalAdminPayBooster =
      existingDisputeResolution === 'ADMIN_PAY_BOOSTER' ||
      (!existingDisputeResolution && existingDisputeStatus === 'REJECTED' && Boolean(order.payment?.booster_released));
    if (!isAdmin && order.status === OrderStatus.COMPLETED && isFinalAdminPayBooster) {
      throw new BadRequestException(
        'Tranh chấp của đơn hàng này đã được Ban Quản Trị phân xử cuối cùng. Cổng khiếu nại đã chính thức đóng.',
      );
    }

    const isCompletedBeforeDispute = order.status === OrderStatus.COMPLETED;
    if (isCompletedBeforeDispute && userRole !== UserRole.ADMIN && userRole !== UserRole.STAFF) {
      if (typeof (order as any).rating?.stars === 'number' && (order as any).rating.stars > 0) {
        throw new BadRequestException(
          'Đơn hàng đã được nghiệm thu và đánh giá hoàn tất. Cổng khiếu nại đã chính thức đóng.',
        );
      }
      const completedEntry = Array.isArray(order.timeline)
        ? [...order.timeline].reverse().find((t: any) => t.status === OrderStatus.COMPLETED)
        : null;
      const completedAt = new Date(
        (order as any).completedAt || completedEntry?.timestamp || order.updatedAt,
      );
      const holdHours = await getEscrowHoldHours(this.orderModel.db);
      const holdMs = holdHours * 60 * 60 * 1000;
      const holdDeadlineMs = order.payment?.booster_hold_until
        ? new Date(order.payment.booster_hold_until).getTime()
        : completedAt.getTime() + holdMs;
      if (Date.now() > holdDeadlineMs) {
        throw new BadRequestException(
          `Đã quá thời hạn ${holdHours} giờ khiếu nại kể từ khi đơn hàng hoàn thành. Toàn bộ số tiền đã thuộc về Booster.`,
        );
      }
    }

    // TỰ ĐỘNG TẠM GIỮ (HOLD) TIỀN CÔNG / TIỀN BỒI THƯỜNG CỦA BOOSTER NẾU ĐƠN ĐÃ ĐƯỢC GIẢI NGÂN (HOẶC ĐÃ COMPLETED)
    let fundsHeld = false;
    let amountToHold = 0;
    if (order.boosterId) {
      // 1. Kiểm tra số tiền thực tế đã từng giải ngân cho Booster qua các giao dịch PAYMENT_RELEASE của đơn này
      const isReleased = Boolean(order.payment?.booster_released);
      const boosterReleaseTxs = await this.transactionModel.find({
        orderId: order._id,
        type: TransactionType.PAYMENT_RELEASE,
        userId: order.boosterId,
      });
      const actualPaidToBooster = boosterReleaseTxs.reduce((sum, tx) => sum + (tx.amount || 0), 0);

      const baseBoosterValue = Number(order.pricing?.booster_order_value)
        || Number(order.pricing?.booster_earnings)
        || (order.pricing?.service_fee > 0 ? Math.max(0, (order.pricing?.total_amount || 0) - order.pricing.service_fee) : 0)
        || (order.pricing?.total_amount || 0);

      if (isReleased || actualPaidToBooster > 0) {
        amountToHold = actualPaidToBooster > 0 ? actualPaidToBooster : baseBoosterValue;
        if (amountToHold > 0) {
          const booster = await this.userModel.findById(order.boosterId);
          if (booster) {
            booster.wallet_balance -= amountToHold;
            booster.pending_balance = (booster.pending_balance || 0) + amountToHold;
            if (booster.wallet_balance < 0) {
              booster.debt_info = booster.debt_info || { is_in_debt: false, reminder_count: 0 };
              booster.debt_info.is_in_debt = true;
              booster.debt_info.reminder_count = 0;
              booster.debt_info.ban_deadline = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
            }
            await booster.save();

            await this.transactionModel.create({
              userId: booster._id,
              orderId: order._id,
              type: TransactionType.PAYMENT_HOLD,
              amount: -amountToHold,
              balanceAfter: booster.wallet_balance,
              status: TransactionStatus.SUCCESS,
              description: `Tạm giữ tiền giải ngân/bồi thường đơn #${order.orderCode || order._id.toString().slice(-6)} do phát sinh khiếu nại từ khách hàng`,
              metadata: {
                amountHeld: amountToHold,
                orderCode: order.orderCode,
              },
            });

            fundsHeld = true;
          }
        }
      } else if (order.payment?.booster_received_pending) {
        // Tiền đang nằm trong pending_balance bảo vệ Escrow 24h, giữ nguyên trạng thái đóng băng
        amountToHold = baseBoosterValue;
        fundsHeld = true;
      }

      // Thông báo cho Booster biết tiền đang được tạm giữ an toàn trong lúc Admin đối soát
      if (fundsHeld) {
        const orderCodeDisplay = order.orderCode || order._id.toString().slice(-6).toUpperCase();
        this.notificationsService
          .notifyUser({
            userId: order.boosterId,
            title: `⚠️ Tạm giữ tiền công - Đơn #${orderCodeDisplay}`,
            message: `Khách hàng vừa gửi khiếu nại: "${reason}". Số tiền (${amountToHold.toLocaleString('vi-VN')} đ) được tạm giữ vào số dư chờ (Pending) trong thời gian Admin phân xử.`,
            type: 'ORDER_UPDATE',
            variant: 'warning',
            link: `/orders/${order._id}`,
          })
          .catch(() => {});
      }
    }

    order.status = OrderStatus.DISPUTED;
    order.dispute = {
      reason,
      category: category || (openedByRole === 'BOOSTER' ? 'OTHER' : 'OTHER'),
      status: 'PENDING',
      fundsDeducted: fundsHeld,
      ...(fundsHeld ? { deductedAmount: amountToHold } : {}),
      openedBy: new Types.ObjectId(userId),
      openedByRole,
      previousStatus,
      createdAt: new Date(),
    } as any;
    order.markModified('dispute');

    if (!order.timeline) order.timeline = [];
    order.timeline.push({
      status: OrderStatus.DISPUTED,
      timestamp: new Date(),
      actor: new Types.ObjectId(userId),
      note: `${openedByRole === 'BOOSTER' ? 'Booster báo sự cố' : 'Khách hàng khiếu nại'}${category ? ` [${category}]` : ''}: ${reason}${fundsHeld ? ' (Đã tạm giữ tiền công Booster vào quỹ chờ)' : ''}`,
    });

    await order.save();

    // Thông báo ngay cho bên còn lại biết về sự cố / khiếu nại
    const orderCodeDisplay = order.orderCode || order._id.toString().slice(-6).toUpperCase();
    if (openedByRole === 'BOOSTER' && order.customerId) {
      this.notificationsService
        .notifyUser({
          userId: order.customerId,
          title: `Booster báo sự cố đơn #${orderCodeDisplay}`,
          message: `Booster vừa báo sự cố: "${reason}". Vui lòng vào đơn hàng để kiểm tra, cập nhật lại tài khoản/mật khẩu hoặc hủy đơn hoàn tiền.`,
          type: 'ORDER_UPDATE',
          variant: 'warning',
          link: `/orders/${order._id}`,
        })
        .catch(() => {});
    } else if (openedByRole === 'CUSTOMER' && order.boosterId && !fundsHeld) {
      this.notificationsService
        .notifyUser({
          userId: order.boosterId,
          title: `Khách hàng mở khiếu nại đơn #${orderCodeDisplay}`,
          message: `Khách hàng vừa gửi khiếu nại: "${reason}". Vui lòng kiểm tra đơn hàng và phối hợp đối soát.`,
          type: 'ORDER_UPDATE',
          variant: 'warning',
          link: `/orders/${order._id}`,
        })
        .catch(() => {});
    }

    // Bắn thông báo (Notification Bell + Realtime Toast) cho toàn bộ Admin & Staff phụ trách Tranh chấp
    this.userModel
      .find({
        $or: [
          { role: UserRole.ADMIN },
          { role: UserRole.STAFF, staffPermissions: 'disputes' },
        ],
      })
      .select('_id')
      .lean()
      .then((admins) => {
        const adminIds = admins
          .map((a: any) => a._id)
          .filter((id: any) => String(id) !== String(userId));
        if (adminIds.length === 0) return;
        const roleLabel = openedByRole === 'BOOSTER' ? 'Booster báo sự cố' : 'Khách hàng khiếu nại';
        return this.notificationsService.notifyUsers(adminIds, {
          title: `${roleLabel} - Đơn #${orderCodeDisplay}`,
          message: `${category ? `[${category}] ` : ''}${reason}`,
          type: 'ORDER_UPDATE',
          variant: 'warning',
          link: '/admin/disputes',
        });
      })
      .catch(() => {});

    // Bắn thông báo khiếu nại về Discord Admin
    this.userModel
      .findById(userId)
      .select('username')
      .lean()
      .then((opener) => {
        this.discordService.notifyDispute({
          orderCode: order.orderCode || order._id.toString().slice(-6).toUpperCase(),
          openedBy: `${opener?.username || 'Người dùng'} (${openedByRole})`,
          reason: `${category ? `[${category}] ` : ''}${reason}`,
          orderAmount: order.pricing?.total_amount,
        }).catch(() => {});
      })
      .catch(() => {});

    return {
      success: true,
      message: fundsHeld
        ? 'Đã gửi khiếu nại thành công! Tiền công của Booster đã được tạm giữ an toàn trong lúc Admin phân xử.'
        : openedByRole === 'BOOSTER'
          ? 'Đã gửi báo cáo sự cố thành công! Hệ thống đã thông báo cho Khách hàng và Admin.'
          : 'Đã gửi khiếu nại đến Admin. Admin sẽ can thiệp xử lý.',
    };
  }

  async withdrawDispute(orderId: string, userId: string, userRole?: string) {
    let filter: any;
    if (Types.ObjectId.isValid(orderId)) {
      filter = { $or: [{ _id: new Types.ObjectId(orderId) }, { orderCode: orderId }] };
    } else {
      filter = { orderCode: orderId.trim().toUpperCase() };
    }

    const order = await this.orderModel.findOne(filter);
    if (!order) throw new NotFoundException('Không tìm thấy đơn hàng');

    if (order.status !== OrderStatus.DISPUTED) {
      throw new BadRequestException('Đơn hàng không ở trạng thái khiếu nại');
    }

    const customerIdStr = (order.customerId as any)?._id?.toString() || order.customerId?.toString();
    const boosterIdStr = (order.boosterId as any)?._id?.toString() || order.boosterId?.toString();
    const isAdmin = userRole === UserRole.ADMIN || userRole === UserRole.STAFF;
    const uid = userId?.toString();

    // Xác định ai là người đã mở khiếu nại (hỗ trợ cả đơn mới có openedBy/openedByRole và đơn cũ check qua timeline)
    const lastDisputeEntry = Array.isArray(order.timeline)
      ? [...order.timeline].reverse().find((t: any) => t.status === OrderStatus.DISPUTED)
      : null;
    const openerIdStr = order.dispute?.openedBy?.toString() || lastDisputeEntry?.actor?.toString();
    const openerRole =
      order.dispute?.openedByRole ||
      (openerIdStr && openerIdStr === boosterIdStr
        ? 'BOOSTER'
        : openerIdStr && openerIdStr === customerIdStr
          ? 'CUSTOMER'
          : 'CUSTOMER');

    const isOpener =
      (openerIdStr && openerIdStr === uid) ||
      (openerRole === 'BOOSTER' && uid === boosterIdStr) ||
      (openerRole === 'CUSTOMER' && uid === customerIdStr);

    if (!isOpener && !isAdmin) {
      throw new ForbiddenException(
        openerRole === 'BOOSTER'
          ? 'Chỉ Booster đã mở báo cáo sự cố mới có quyền rút lại báo cáo này'
          : 'Chỉ Khách hàng đã gửi khiếu nại mới có quyền rút khiếu nại',
      );
    }

    const actorLabel = isAdmin
      ? 'Ban Quản Trị (Admin)'
      : openerRole === 'BOOSTER'
        ? 'Booster'
        : 'Khách hàng';

    // Khôi phục đúng trạng thái trước khi mở khiếu nại
    const prevStatus = order.dispute?.previousStatus as OrderStatus | undefined;
    const hadCompleted = Array.isArray(order.timeline) && order.timeline.some((t: any) => t.status === OrderStatus.COMPLETED);
    const hadInProgress =
      (Array.isArray(order.match_history) && order.match_history.length > 0) ||
      (Array.isArray(order.timeline) && order.timeline.some((t: any) => t.status === OrderStatus.IN_PROGRESS));

    let restoredStatus: OrderStatus;
    if (prevStatus && [OrderStatus.APPROVED, OrderStatus.IN_PROGRESS, OrderStatus.COMPLETED, OrderStatus.RANK_MISMATCH].includes(prevStatus)) {
      restoredStatus = prevStatus;
    } else if (
      order.mismatch_info &&
      !order.mismatch_info.resolvedAt &&
      order.mismatch_info.status === 'WAITING_CUSTOMER_CONFIRMATION'
    ) {
      restoredStatus = OrderStatus.RANK_MISMATCH;
    } else if (hadCompleted) {
      restoredStatus = OrderStatus.COMPLETED;
    } else if (hadInProgress) {
      restoredStatus = OrderStatus.IN_PROGRESS;
    } else {
      restoredStatus = OrderStatus.APPROVED;
    }

    // Chỉ hoàn trả về wallet_balance nếu tiền công trước đó thực sự đã giải ngân vào ví chính rồi mới bị thu hồi tạm giữ
    if (order.dispute?.fundsDeducted && order.boosterId && order.payment?.booster_released) {
      const amountToRelease = (order.dispute as any)?.deductedAmount || order.pricing?.booster_earnings || 0;
      if (amountToRelease > 0) {
        const booster = await this.userModel.findById(order.boosterId);
        if (booster) {
          booster.pending_balance = Math.max(0, (booster.pending_balance || 0) - amountToRelease);
          booster.wallet_balance += amountToRelease;
          await booster.save();

          await this.transactionModel.create({
            userId: booster._id,
            orderId: order._id,
            type: TransactionType.PAYMENT_RELEASE,
            amount: amountToRelease,
            balanceAfter: booster.wallet_balance,
            status: TransactionStatus.SUCCESS,
            description: `Hoàn trả tiền tạm giữ đơn #${order.orderCode || order._id.toString().slice(-6)} do ${actorLabel} khôi phục đơn`,
            metadata: {
              amountReleased: amountToRelease,
              orderCode: order.orderCode,
            },
          });
        }
      }
    }

    order.status = restoredStatus;

    if (order.dispute) {
      order.dispute.status = 'RESOLVED';
      (order.dispute as any).resolution = isAdmin ? 'ADMIN_RESUMED' : 'WITHDRAWN';
      (order.dispute as any).resolvedByRole = isAdmin ? 'ADMIN' : openerRole;
      (order.dispute as any).resolvedAt = new Date();
      order.dispute.fundsDeducted = false;
      order.dispute.adminNote =
        (order.dispute.adminNote ? order.dispute.adminNote + ' | ' : '') +
        (isAdmin
          ? 'Ban Quản Trị đã khôi phục đơn hàng để tiếp tục thực hiện'
          : `${actorLabel} tự nguyện rút khiếu nại/báo cáo sự cố`);
      order.markModified('dispute');
    }

    if (!order.timeline) order.timeline = [];
    order.timeline.push({
      status: order.status,
      timestamp: new Date(),
      actor: new Types.ObjectId(userId),
      note: isAdmin
        ? 'Ban Quản Trị (Admin) đã khôi phục đơn hàng để tiếp tục thực hiện.'
        : `${actorLabel} đã tự nguyện rút lại khiếu nại/báo cáo sự cố để tiếp tục đơn hàng.`,
    });

    await order.save();

    // Gửi thông báo chính xác tác nhân thực hiện
    const orderCodeDisplay = order.orderCode || order._id.toString().slice(-6).toUpperCase();
    if (isAdmin) {
      if (order.customerId) {
        this.notificationsService
          .notifyUser({
            userId: order.customerId,
            title: `Ban Quản Trị đã mở lại đơn #${orderCodeDisplay}`,
            message: `Ban Quản Trị đã khôi phục đơn hàng #${orderCodeDisplay} để tiếp tục thực hiện. Bạn vẫn giữ đầy đủ quyền đối soát 24h sau khi đơn hoàn thành.`,
            type: 'ORDER_UPDATE',
            variant: 'info',
            link: `/orders/${order._id}`,
          })
          .catch(() => {});
      }
      if (order.boosterId) {
        this.notificationsService
          .notifyUser({
            userId: order.boosterId,
            title: `Ban Quản Trị đã mở lại đơn #${orderCodeDisplay}`,
            message: `Ban Quản Trị đã khôi phục đơn hàng #${orderCodeDisplay}. Vui lòng tiếp tục hoàn thành đơn hàng.`,
            type: 'ORDER_UPDATE',
            variant: 'info',
            link: `/orders/${order._id}`,
          })
          .catch(() => {});
      }
    } else {
      const notifyTargetId = openerRole === 'BOOSTER' ? order.customerId : order.boosterId;
      if (notifyTargetId) {
        this.notificationsService
          .notifyUser({
            userId: notifyTargetId,
            title: `${actorLabel} đã rút khiếu nại - Đơn #${orderCodeDisplay}`,
            message: `${actorLabel} đã rút lại báo cáo sự cố/khiếu nại. Đơn hàng #${orderCodeDisplay} đã được khôi phục để tiếp tục thực hiện.`,
            type: 'ORDER_UPDATE',
            variant: 'success',
            link: `/orders/${order._id}`,
          })
          .catch(() => {});
      }
    }

    return {
      success: true,
      status: order.status,
      message: isAdmin
        ? 'Ban Quản Trị đã mở lại đơn hàng thành công!'
        : `Đã rút ${openerRole === 'BOOSTER' ? 'báo cáo sự cố' : 'khiếu nại'} thành công. Đơn hàng đã được mở lại để tiếp tục!`,
    };
  }

}
