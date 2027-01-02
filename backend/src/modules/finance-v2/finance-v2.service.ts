import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import * as crypto from 'crypto';
import { IOrder, OrderStatus, SettlementStatus } from '../../database/schemas/Order';
import { IUser, UserRole } from '../../database/schemas/User';
import { ISystemSetting } from '../../database/schemas/SystemSetting';
import {
  IOrderPayment,
  OrderPaymentStatus,
  PaymentGatewayType,
} from '../../database/schemas/OrderPayment';
import {
  IContractorEarning,
  ContractorEarningStatus,
} from '../../database/schemas/ContractorEarning';
import {
  IPayoutRequest,
  PayoutRequestStatus,
} from '../../database/schemas/PayoutRequest';
import {
  IRefundTransaction,
  RefundTransactionStatus,
} from '../../database/schemas/RefundTransaction';
import {
  IFinancialLedger,
  LedgerEntryType,
  LedgerDirection,
} from '../../database/schemas/FinancialLedger';
import { calculatePitBreakdown } from './finance-v2.utils';
import { getEscrowHoldMs } from '../orders/services/escrow-hold.util';
import { NotificationsService } from '../notifications/notifications.service';
import { MailService } from '../../common/mail.service';

const PAYOUT_REJECT_COOLDOWN_MS = 15 * 60 * 1000; // 15 phút chờ sau khi bị từ chối
const PAYOUT_DAILY_REJECT_LIMIT = 3;

const normalizeBankText = (val?: string) => String(val || '').trim().toLowerCase();

@Injectable()
export class FinanceV2Service {
  private readonly logger = new Logger(FinanceV2Service.name);

  constructor(
    @InjectModel('Order') private orderModel: Model<IOrder>,
    @InjectModel('User') private userModel: Model<IUser>,
    @InjectModel('SystemSetting') private settingModel: Model<ISystemSetting>,
    @InjectModel('OrderPayment') private orderPaymentModel: Model<IOrderPayment>,
    @InjectModel('ContractorEarning')
    private contractorEarningModel: Model<IContractorEarning>,
    @InjectModel('PayoutRequest') private payoutRequestModel: Model<IPayoutRequest>,
    @InjectModel('RefundTransaction')
    private refundTransactionModel: Model<IRefundTransaction>,
    @InjectModel('FinancialLedger')
    private financialLedgerModel: Model<IFinancialLedger>,
    private readonly notificationsService: NotificationsService,
    private readonly mailService: MailService,
  ) {}

  async isV2Enabled(): Promise<boolean> {
    if (process.env.FINANCE_MODEL_V2_ENABLED === 'true') return true;
    const setting = await this.settingModel
      .findOne({ key: 'FINANCE_MODEL_V2_ENABLED' })
      .lean();
    return setting?.value === true || setting?.value === 'true';
  }

  async getStatus() {
    const enabled = await this.isV2Enabled();
    return {
      success: true,
      financeModel: 'MODEL_B_DIRECT_SERVICE_PROVIDER',
      v2Enabled: enabled,
      features: {
        orderBasedCheckout: true,
        contractorEarningsLedger: true,
        pitWithholding10PercentThreshold: 2_000_000,
        customerWalletDepositsBlockedWhenEnabled: true,
      },
    };
  }

  async recordLedgerEntry(params: {
    entryType: LedgerEntryType;
    direction: LedgerDirection;
    amount: number;
    description: string;
    createdBy: string;
    orderId?: string | Types.ObjectId;
    userId?: string | Types.ObjectId;
    referenceId?: string;
    metadata?: Record<string, any>;
    isTest?: boolean;
  }) {
    const rounded = Math.max(0, Math.round(Number(params.amount || 0)));
    const entryCode = `LED-${Date.now()}-${crypto
      .randomBytes(3)
      .toString('hex')
      .toUpperCase()}`;

    return this.financialLedgerModel.create({
      entryCode,
      entryType: params.entryType,
      direction: params.direction,
      amount: rounded,
      orderId: params.orderId ? new Types.ObjectId(params.orderId) : undefined,
      userId: params.userId ? new Types.ObjectId(params.userId) : undefined,
      referenceId: params.referenceId,
      description: params.description,
      createdBy: params.createdBy,
      metadata: params.metadata || {},
      isTest: Boolean(params.isTest),
    });
  }

  async createOrderPaymentIntent(orderId: string, customerId: string) {
    if (!Types.ObjectId.isValid(orderId)) {
      throw new BadRequestException('Mã đơn hàng không hợp lệ');
    }
    const order = await this.orderModel.findById(orderId).lean<any>();
    if (!order) throw new NotFoundException('Không tìm thấy đơn hàng');
    if (String(order.customerId) !== String(customerId)) {
      throw new ForbiddenException('Bạn không có quyền thanh toán đơn hàng này');
    }

    const settledTotalAmount =
      typeof order.pricing?.final_amount === 'number' && order.pricing.final_amount > 0
        ? Number(order.pricing.final_amount)
        : Number(order.pricing?.total_amount || 0);
    const depositAmount = Number(order.pricing?.deposit_amount || 0);
    const remainingAmount = Math.max(0, Math.round(settledTotalAmount - depositAmount));
    const isRemainingPhase = Boolean(order.payment?.deposit_paid && !order.payment?.final_paid && remainingAmount > 0);
    const paymentPhase: 'INITIAL' | 'REMAINING' = isRemainingPhase ? 'REMAINING' : 'INITIAL';

    const phaseFilter = isRemainingPhase
      ? { 'metadata.phase': 'REMAINING' }
      : { 'metadata.phase': { $ne: 'REMAINING' } };

    const [existing, adminBankSetting] = await Promise.all([
      this.orderPaymentModel
        .findOne({
          orderId: order._id,
          ...phaseFilter,
          status: { $in: [OrderPaymentStatus.PENDING, OrderPaymentStatus.PAID] },
        })
        .sort({ createdAt: -1 }),
      this.settingModel.findOne({ key: 'ADMIN_BANK_INFO' }).lean(),
    ]);

    const rawBank: any = adminBankSetting?.value || null;
    const bankInfo = rawBank
      ? {
          bankId: rawBank.bankId || rawBank.bankName || 'MB',
          bankName: rawBank.bankName || rawBank.bankId || 'MB Bank',
          accountNo: rawBank.accountNo || rawBank.accountNumber || '',
          accountName: rawBank.accountName || rawBank.accountHolder || '',
        }
      : null;

    if (existing && (existing.status === OrderPaymentStatus.PAID || existing.expiresAt > new Date())) {
      return { success: true, payment: existing, bankInfo, reused: true, phase: paymentPhase };
    }

    const expectedAmount = isRemainingPhase
      ? remainingAmount
      : Math.max(0, Math.round(Number(order.pricing?.deposit_amount || order.pricing?.total_amount || 0)));
    if (expectedAmount <= 0) {
      throw new BadRequestException('Số tiền thanh toán đơn hàng không hợp lệ');
    }

    const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
    const orderCode = String(order.orderCode || suffix).replace(/[^A-Z0-9]/gi, '');
    const paymentReference = `LR${orderCode}${suffix.slice(0, 3)}`;
    const expiresAt = new Date(Date.now() + 30 * 60 * 1000);

    const payment = await this.orderPaymentModel.create({
      orderId: order._id,
      customerId: new Types.ObjectId(customerId),
      paymentReference,
      expectedAmount,
      gateway: PaymentGatewayType.SEPAY_CORPORATE,
      status: OrderPaymentStatus.PENDING,
      expiresAt,
      isTest: Boolean(order.isTest),
      metadata: { orderCode: order.orderCode, phase: paymentPhase },
    });

    return { success: true, payment, bankInfo, reused: false, phase: paymentPhase };
  }

  async markOrderPaymentPaid(params: {
    paymentReference: string;
    gatewayTransactionId: string;
    paidAmount: number;
    rawPayload?: Record<string, any>;
  }) {
    const existingByGateway = await this.orderPaymentModel.findOne({
      gatewayTransactionId: params.gatewayTransactionId,
    });
    if (existingByGateway) {
      return { success: true, duplicate: true, payment: existingByGateway };
    }

    const payment = await this.orderPaymentModel.findOne({
      paymentReference: params.paymentReference,
      status: OrderPaymentStatus.PENDING,
    });
    if (!payment) {
      throw new NotFoundException('Không tìm thấy yêu cầu thanh toán chờ xử lý');
    }

    const paidRounded = Math.round(Number(params.paidAmount || 0));
    if (paidRounded !== payment.expectedAmount) {
      throw new BadRequestException(
        `Số tiền thanh toán không khớp (${paidRounded}đ vs ${payment.expectedAmount}đ)`,
      );
    }

    payment.status = OrderPaymentStatus.PAID;
    payment.paidAmount = paidRounded;
    payment.gatewayTransactionId = params.gatewayTransactionId;
    payment.paidAt = new Date();
    payment.metadata = {
      ...(payment.metadata || {}),
      gatewayPayload: params.rawPayload || {},
    };
    await payment.save();

    await this.recordLedgerEntry({
      entryType: LedgerEntryType.ORDER_REVENUE,
      direction: LedgerDirection.CREDIT,
      amount: paidRounded,
      orderId: payment.orderId,
      userId: payment.customerId,
      referenceId: params.gatewayTransactionId,
      description: `Doanh thu đơn hàng thanh toán trực tiếp (${payment.paymentReference})`,
      createdBy: 'SYSTEM_WEBHOOK',
      isTest: payment.isTest,
    });

    return { success: true, duplicate: false, payment };
  }

  /**
   * Ghi nhận doanh thu V2 khi khách hàng thanh toán phần còn lại (REMAINING) bằng số dư ví cũ còn tồn.
   */
  async recordLegacyWalletRemainingPayment(params: {
    orderId: string;
    customerId: string;
    amount: number;
    orderCode?: string;
    isTest?: boolean;
  }) {
    const amount = Math.max(0, Math.round(Number(params.amount || 0)));
    if (amount <= 0) return null;

    const paymentReference = `LRREM${(params.orderCode || params.orderId.slice(-6)).replace(/[^A-Z0-9]/gi, '').toUpperCase()}${Date.now().toString().slice(-4)}`;
    const payment = await this.orderPaymentModel.create({
      orderId: new Types.ObjectId(params.orderId),
      customerId: new Types.ObjectId(params.customerId),
      paymentReference,
      expectedAmount: amount,
      paidAmount: amount,
      status: OrderPaymentStatus.PAID,
      paidAt: new Date(),
      expiresAt: new Date(),
      isTest: Boolean(params.isTest),
      metadata: {
        phase: 'REMAINING',
        source: 'LEGACY_WALLET_SETTLEMENT',
      },
    });

    await this.recordLedgerEntry({
      entryType: LedgerEntryType.ORDER_REVENUE,
      direction: LedgerDirection.CREDIT,
      amount,
      orderId: new Types.ObjectId(params.orderId),
      userId: new Types.ObjectId(params.customerId),
      referenceId: paymentReference,
      description: `Doanh thu phần còn lại đơn #${params.orderCode || params.orderId.slice(-6)} (từ số dư ví)`,
      createdBy: 'SYSTEM_SETTLEMENT',
      isTest: Boolean(params.isTest),
    });

    return payment;
  }

  async getContractorEarnings(boosterId: string) {
    const boosterObjectId = new Types.ObjectId(boosterId);
    const now = new Date();
    await this.contractorEarningModel.updateMany(
      {
        boosterId: boosterObjectId,
        status: ContractorEarningStatus.HELD,
        holdUntil: { $lte: now },
      },
      {
        $set: {
          status: ContractorEarningStatus.AVAILABLE,
          availableAt: now,
        },
      },
    );

    const [earnings, payouts, userDoc] = await Promise.all([
      this.contractorEarningModel
        .find({ boosterId: boosterObjectId })
        .sort({ createdAt: -1 })
        .limit(50)
        .lean(),
      this.payoutRequestModel
        .find({ boosterId: boosterObjectId })
        .sort({ createdAt: -1 })
        .limit(30)
        .lean(),
      this.userModel.findById(boosterObjectId).select('profile.bank_info').lean(),
    ]);

    const payoutEligibility = await this.evaluatePayoutEligibility(
      boosterObjectId,
      userDoc?.profile?.bank_info,
    );

    const summary = earnings.reduce(
      (acc, item) => {
        if (item.status === ContractorEarningStatus.HELD) {
          acc.heldAmount += item.contractorShareAmount;
        } else if (item.status === ContractorEarningStatus.AVAILABLE) {
          acc.availableAmount += item.contractorShareAmount;
        } else if (item.status === ContractorEarningStatus.PAID) {
          acc.paidAmount += item.contractorShareAmount;
        } else if (
          item.status === ContractorEarningStatus.PAYOUT_REQUESTED ||
          item.status === ContractorEarningStatus.PAYOUT_PROCESSING
        ) {
          acc.processingAmount += item.contractorShareAmount;
        }
        return acc;
      },
      { heldAmount: 0, availableAmount: 0, processingAmount: 0, paidAmount: 0 },
    );

    const feeSetting = await this.settingModel.findOne({ key: 'withdraw_fee' }).lean();
    const withdrawFee = Math.max(0, Math.round(Number(feeSetting?.value || 0)));
    const taxPreview = calculatePitBreakdown(summary.availableAmount, withdrawFee);

    return {
      success: true,
      summary,
      withdrawFee,
      taxPreview,
      earnings,
      payouts,
      payoutEligibility,
    };
  }

  /**
   * Kiểm tra điều kiện chống spam khi CTV gửi yêu cầu chi trả:
   * 1) Không có yêu cầu đang chờ duyệt (PENDING/APPROVED/PROCESSING).
   * 2) Không vượt quá 3 lần bị từ chối trong 24h gần nhất.
   * 3) Phải chờ hết cooldown 15 phút sau lần bị từ chối gần nhất.
   * 4) Nếu bị từ chối do sai thông tin ngân hàng, bắt buộc phải đổi thông tin ngân hàng trước khi gửi lại.
   */
  private async evaluatePayoutEligibility(
    boosterObjectId: Types.ObjectId,
    currentBankInfo?: { bankName?: string; accountNumber?: string; accountHolder?: string } | null,
  ) {
    const now = Date.now();
    const oneDayAgo = new Date(now - 24 * 60 * 60 * 1000);

    const [activePending, recentRejected, recentRejectCount24h] = await Promise.all([
      this.payoutRequestModel
        .findOne({
          boosterId: boosterObjectId,
          status: {
            $in: [
              PayoutRequestStatus.PENDING,
              PayoutRequestStatus.APPROVED,
              PayoutRequestStatus.PROCESSING,
            ],
          },
        })
        .select('_id status createdAt')
        .lean(),
      this.payoutRequestModel
        .findOne({
          boosterId: boosterObjectId,
          status: PayoutRequestStatus.REJECTED,
        })
        .sort({ rejectedAt: -1, updatedAt: -1 })
        .lean(),
      this.payoutRequestModel.countDocuments({
        boosterId: boosterObjectId,
        status: PayoutRequestStatus.REJECTED,
        $or: [{ rejectedAt: { $gte: oneDayAgo } }, { updatedAt: { $gte: oneDayAgo } }],
      }),
    ]);

    if (activePending) {
      return {
        canRequest: false,
        blockCode: 'HAS_PENDING_PAYOUT',
        blockReason: 'Bạn đang có yêu cầu chi trả chờ Admin duyệt, vui lòng đợi xử lý xong trước khi gửi đợt mới.',
        cooldownUntil: null,
        requiresBankUpdate: false,
        lastRejectedNote: recentRejected?.note || null,
      };
    }

    if (recentRejectCount24h >= PAYOUT_DAILY_REJECT_LIMIT) {
      return {
        canRequest: false,
        blockCode: 'DAILY_REJECT_LIMIT',
        blockReason: `Yêu cầu chi trả của bạn đã bị từ chối ${recentRejectCount24h} lần trong 24 giờ qua. Vui lòng kiểm tra lại thông tin hoặc liên hệ Admin trước khi gửi tiếp.`,
        cooldownUntil: null,
        requiresBankUpdate: false,
        lastRejectedNote: recentRejected?.note || null,
      };
    }

    if (recentRejected) {
      const rejectedTime = new Date(
        (recentRejected as any).rejectedAt || recentRejected.updatedAt || recentRejected.createdAt,
      ).getTime();
      const cooldownUntilMs = rejectedTime + PAYOUT_REJECT_COOLDOWN_MS;
      if (now < cooldownUntilMs) {
        const remainMin = Math.ceil((cooldownUntilMs - now) / 60000);
        return {
          canRequest: false,
          blockCode: 'REJECT_COOLDOWN',
          blockReason: `Đợt yêu cầu trước vừa bị từ chối (${recentRejected.note || 'Xem chi tiết'}). Vui lòng đợi ${remainMin} phút trước khi gửi lại.`,
          cooldownUntil: new Date(cooldownUntilMs).toISOString(),
          requiresBankUpdate: recentRejected.rejectReasonCode === 'BANK_INFO_INVALID',
          lastRejectedNote: recentRejected.note || null,
        };
      }

      if (recentRejected.rejectReasonCode === 'BANK_INFO_INVALID' && currentBankInfo) {
        const snap = recentRejected.bankInfoSnapshot;
        const isSameBank =
          snap &&
          normalizeBankText(snap.bankName) === normalizeBankText(currentBankInfo.bankName) &&
          normalizeBankText(snap.accountNumber) === normalizeBankText(currentBankInfo.accountNumber) &&
          normalizeBankText(snap.accountHolder) === normalizeBankText(currentBankInfo.accountHolder);

        if (isSameBank) {
          return {
            canRequest: false,
            blockCode: 'BANK_INFO_UNCHANGED',
            blockReason:
              'Đợt trước bị từ chối do sai thông tin ngân hàng. Vui lòng cập nhật lại Số TK / Ngân hàng / Tên chủ TK trong Hồ sơ trước khi gửi lại.',
            cooldownUntil: null,
            requiresBankUpdate: true,
            lastRejectedNote: recentRejected.note || null,
          };
        }
      }
    }

    return {
      canRequest: true,
      blockCode: null,
      blockReason: null,
      cooldownUntil: null,
      requiresBankUpdate: false,
      lastRejectedNote: recentRejected?.note || null,
    };
  }

  async createContractorPayoutRequest(
    boosterId: string,
    earningIds: string[],
    clientBankInfo?: any,
  ) {
    if (!Array.isArray(earningIds) || earningIds.length === 0) {
      throw new BadRequestException('Vui lòng chọn ít nhất một khoản thù lao đủ điều kiện');
    }

    const user = await this.userModel.findById(boosterId).lean();
    if (!user) throw new NotFoundException('Không tìm thấy tài khoản CTV');
    if (user.role !== UserRole.BOOSTER) {
      throw new ForbiddenException('Chỉ tài khoản Cộng tác viên (Booster) mới được yêu cầu chi trả thù lao');
    }

    const bankInfo = clientBankInfo || user.profile?.bank_info;
    if (!bankInfo?.bankName || !bankInfo?.accountNumber) {
      throw new BadRequestException('Vui lòng cập nhật tài khoản ngân hàng chính chủ trước khi rút thù lao');
    }

    const eligibility = await this.evaluatePayoutEligibility(new Types.ObjectId(boosterId), bankInfo);
    if (!eligibility.canRequest) {
      throw new BadRequestException(eligibility.blockReason || 'Bạn tạm thời chưa thể gửi yêu cầu chi trả lúc này');
    }

    const objectIds = earningIds
      .filter((id) => Types.ObjectId.isValid(id))
      .map((id) => new Types.ObjectId(id));
    if (objectIds.length !== earningIds.length) {
      throw new BadRequestException('Danh sách khoản thù lao không hợp lệ');
    }

    const eligible = await this.contractorEarningModel.find({
      _id: { $in: objectIds },
      boosterId: new Types.ObjectId(boosterId),
      status: ContractorEarningStatus.AVAILABLE,
    });

    if (eligible.length !== objectIds.length) {
      throw new BadRequestException('Một số khoản thù lao không ở trạng thái khả dụng (AVAILABLE)');
    }

    const grossAmount = eligible.reduce((sum, e) => sum + e.contractorShareAmount, 0);
    const feeSetting = await this.settingModel.findOne({ key: 'withdraw_fee' }).lean();
    const transferFee = Number(feeSetting?.value || 0);
    const breakdown = calculatePitBreakdown(grossAmount, transferFee);

    const payout = await this.payoutRequestModel.create({
      boosterId: new Types.ObjectId(boosterId),
      earningIds: eligible.map((e) => e._id),
      grossAmount: breakdown.grossAmount,
      pitTaxRate: breakdown.pitTaxRate,
      pitTaxAmount: breakdown.pitTaxAmount,
      transferFee: breakdown.transferFee,
      netPayoutAmount: breakdown.netPayoutAmount,
      bankInfoSnapshot: {
        bankName: bankInfo.bankName,
        accountNumber: bankInfo.accountNumber,
        accountHolder: bankInfo.accountHolder || user.username,
      },
      status: PayoutRequestStatus.PENDING,
      isTest: Boolean(user.isTestAccount),
    });

    await this.contractorEarningModel.updateMany(
      { _id: { $in: eligible.map((e) => e._id) } },
      {
        $set: {
          status: ContractorEarningStatus.PAYOUT_REQUESTED,
          payoutRequestId: payout._id,
        },
      },
    );

    // Bắn thông báo (Notification Bell + Socket Realtime) cho toàn bộ Admin & Staff phụ trách Tài chính / Rút tiền
    this.userModel
      .find({
        $or: [
          { role: UserRole.ADMIN },
          { role: UserRole.STAFF, staffPermissions: { $in: ['withdrawals', 'transactions'] } },
        ],
      })
      .select('_id')
      .lean()
      .then((admins) => {
        const adminIds = admins
          .map((a: any) => a._id)
          .filter((id: any) => String(id) !== String(boosterId));
        if (adminIds.length === 0) return;
        return this.notificationsService.notifyUsers(adminIds, {
          title: `Yêu cầu chi trả thù lao mới (${breakdown.netPayoutAmount.toLocaleString('vi-VN')} đ)`,
          message: `${user.username} gửi yêu cầu thanh toán ${eligible.length} đơn (thực nhận ${breakdown.netPayoutAmount.toLocaleString('vi-VN')} đ) về ${bankInfo.bankName} - ${bankInfo.accountNumber}.`,
          type: 'PAYMENT',
          variant: 'info',
          link: '/admin/finance-v2',
        });
      })
      .catch(() => {});

    return { success: true, payout, breakdown };
  }

  async createRefundRequest(params: {
    orderId: string;
    customerId: string;
    refundAmount: number;
    reason: string;
    customerBankInfo: {
      bankName: string;
      accountNumber: string;
      accountHolder: string;
    };
  }) {
    if (!Types.ObjectId.isValid(params.orderId)) {
      throw new BadRequestException('Mã đơn hàng không hợp lệ');
    }
    const order = await this.orderModel.findById(params.orderId).lean<any>();
    if (!order) throw new NotFoundException('Không tìm thấy đơn hàng');
    if (String(order.customerId) !== String(params.customerId)) {
      throw new ForbiddenException('Bạn không có quyền gửi yêu cầu hoàn tiền cho đơn này');
    }
    if (
      !params.customerBankInfo?.bankName ||
      !params.customerBankInfo?.accountNumber ||
      !params.customerBankInfo?.accountHolder
    ) {
      throw new BadRequestException('Vui lòng cung cấp đầy đủ thông tin tài khoản ngân hàng nhận hoàn tiền');
    }

    const refundAmount = Math.round(Number(params.refundAmount || 0));
    if (refundAmount <= 0) {
      throw new BadRequestException('Số tiền hoàn không hợp lệ');
    }

    const orderPayment = await this.orderPaymentModel
      .findOne({ orderId: order._id, status: OrderPaymentStatus.PAID })
      .lean();

    const refund = await this.refundTransactionModel.create({
      orderId: order._id,
      orderPaymentId: orderPayment?._id,
      customerId: new Types.ObjectId(params.customerId),
      refundAmount,
      reason: params.reason || 'Yêu cầu hoàn tiền đơn hàng',
      customerBankInfo: params.customerBankInfo,
      status: RefundTransactionStatus.PENDING,
      isTest: Boolean(order.isTest),
    });

    return { success: true, refund };
  }

  async getAdminFinanceSummary(scope: 'prod' | 'test' | 'all' = 'prod') {
    const scopeMatch: Record<string, any> =
      scope === 'test'
        ? { isTest: true }
        : scope === 'all'
          ? {}
          : { isTest: { $ne: true } };

    const [
      paidOrdersAgg,
      pendingOrdersCount,
      earningsByStatus,
      pitAgg,
      pendingRefundsAgg,
      completedRefundsAgg,
      ledgerCount,
    ] = await Promise.all([
      this.orderPaymentModel.aggregate([
        { $match: { status: OrderPaymentStatus.PAID, ...scopeMatch } },
        { $group: { _id: null, total: { $sum: '$paidAmount' }, count: { $sum: 1 } } },
      ]),
      this.orderPaymentModel.countDocuments({
        status: OrderPaymentStatus.PENDING,
        ...scopeMatch,
      }),
      this.contractorEarningModel.aggregate([
        { $match: { ...scopeMatch } },
        { $group: { _id: '$status', total: { $sum: '$contractorShareAmount' }, count: { $sum: 1 } } },
      ]),
      this.payoutRequestModel.aggregate([
        { $match: { status: { $in: [PayoutRequestStatus.APPROVED, PayoutRequestStatus.PAID] }, ...scopeMatch } },
        {
          $group: {
            _id: null,
            totalPit: { $sum: '$pitTaxAmount' },
            totalNet: { $sum: '$netPayoutAmount' },
            totalTransferFee: { $sum: '$transferFee' },
          },
        },
      ]),
      this.refundTransactionModel.aggregate([
        { $match: { status: { $in: [RefundTransactionStatus.PENDING, RefundTransactionStatus.PROCESSING] }, ...scopeMatch } },
        { $group: { _id: null, total: { $sum: '$refundAmount' }, count: { $sum: 1 } } },
      ]),
      this.refundTransactionModel.aggregate([
        { $match: { status: RefundTransactionStatus.COMPLETED, ...scopeMatch } },
        { $group: { _id: null, total: { $sum: '$refundAmount' }, count: { $sum: 1 } } },
      ]),
      this.financialLedgerModel.countDocuments({ ...scopeMatch }),
    ]);

    const grossPaidOrders = paidOrdersAgg[0]?.total || 0;
    const completedRefundAmount = completedRefundsAgg[0]?.total || 0;

    return {
      success: true,
      v2Enabled: await this.isV2Enabled(),
      scope,
      grossPaidOrders,
      netPaidRevenue: Math.max(0, grossPaidOrders - completedRefundAmount),
      paidOrdersCount: paidOrdersAgg[0]?.count || 0,
      awaitingPaymentsCount: pendingOrdersCount,
      earningsByStatus,
      pitWithheldLiability: pitAgg[0]?.totalPit || 0,
      totalNetPaidToContractors: pitAgg[0]?.totalNet || 0,
      totalTransferFee: pitAgg[0]?.totalTransferFee || 0,
      pendingRefundAmount: pendingRefundsAgg[0]?.total || 0,
      pendingRefundCount: pendingRefundsAgg[0]?.count || 0,
      completedRefundAmount,
      completedRefundCount: completedRefundsAgg[0]?.count || 0,
      ledgerEntryCount: ledgerCount,
    };
  }

  async getAdminPayoutsAndRefunds(scope: 'prod' | 'test' | 'all' = 'prod') {
    const scopeMatch: Record<string, any> =
      scope === 'test'
        ? { isTest: true }
        : scope === 'all'
          ? {}
          : { isTest: { $ne: true } };

    const [payouts, refunds, orderPayments] = await Promise.all([
      this.payoutRequestModel
        .find(scopeMatch)
        .populate('boosterId', 'username email')
        .sort({ createdAt: -1 })
        .limit(50)
        .lean(),
      this.refundTransactionModel
        .find(scopeMatch)
        .populate('customerId', 'username email profile.bank_info')
        .populate('orderId', 'orderCode')
        .sort({ createdAt: -1 })
        .limit(50)
        .lean(),
      this.orderPaymentModel
        .find({ status: OrderPaymentStatus.PAID, ...scopeMatch })
        .populate('customerId', 'username email')
        .populate('orderId', 'orderCode serviceType pricing')
        .sort({ paidAt: -1, createdAt: -1 })
        .limit(50)
        .lean(),
    ]);
    const isPlaceholder = (val?: string) => {
      const s = String(val || '').trim();
      return !s || s === 'Chờ khách cung cấp' || s === 'Chưa có tên NH';
    };

    const enrichedRefunds = refunds.map((r: any) => {
      const snap = r.customerBankInfo || {};
      const live = r.customerId?.profile?.bank_info || {};
      const mergedBankName = !isPlaceholder(snap.bankName)
        ? String(snap.bankName).trim()
        : String(live.bankName || '').trim();
      const mergedAccNo = !isPlaceholder(snap.accountNumber)
        ? String(snap.accountNumber).trim()
        : String(live.accountNumber || '').trim();
      const mergedHolder = !isPlaceholder(snap.accountHolder)
        ? String(snap.accountHolder).trim()
        : String(live.accountHolder || '').trim();

      const hasAnyRealField = Boolean(mergedBankName || mergedAccNo || mergedHolder);
      const customerBankInfo = hasAnyRealField
        ? {
            bankName: mergedBankName || 'Chưa có tên NH',
            accountNumber: mergedAccNo || 'Chờ khách cung cấp',
            accountHolder: mergedHolder || 'Chờ khách cung cấp',
          }
        : {
            bankName: 'Chờ khách cung cấp',
            accountNumber: 'Chờ khách cung cấp',
            accountHolder: 'Chờ khách cung cấp',
          };

      const sanitizedCustomer =
        r.customerId && typeof r.customerId === 'object'
          ? {
              _id: r.customerId._id,
              username: r.customerId.username,
              email: r.customerId.email,
            }
          : r.customerId;

      return {
        ...r,
        customerId: sanitizedCustomer,
        customerBankInfo,
      };
    });

    return { success: true, payouts, refunds: enrichedRefunds, orderPayments };
  }

  async processAdminPayout(params: {
    payoutId: string;
    adminId: string;
    action: 'APPROVE_PAID' | 'REJECT';
    bankTransferRef?: string;
    note?: string;
    rejectReasonCode?: string;
  }) {
    if (!Types.ObjectId.isValid(params.payoutId)) {
      throw new BadRequestException('Mã yêu cầu chi trả không hợp lệ');
    }
    const payout = await this.payoutRequestModel.findById(params.payoutId);
    if (!payout) throw new NotFoundException('Không tìm thấy yêu cầu chi trả');
    if (
      payout.status === PayoutRequestStatus.PAID ||
      payout.status === PayoutRequestStatus.REJECTED
    ) {
      throw new BadRequestException('Yêu cầu chi trả này đã được xử lý trước đó');
    }

    if (params.action === 'REJECT') {
      const cleanNote = String(params.note || '').trim();
      if (params.rejectReasonCode === 'OTHER' && cleanNote.length < 5) {
        throw new BadRequestException('Vui lòng nhập lý do từ chối cụ thể (tối thiểu 5 ký tự) khi chọn Khác');
      }
      payout.status = PayoutRequestStatus.REJECTED;
      payout.note = cleanNote || 'Từ chối bởi Admin';
      if (params.rejectReasonCode) {
        payout.rejectReasonCode = params.rejectReasonCode;
      }
      payout.rejectedAt = new Date();
      payout.approvedBy = new Types.ObjectId(params.adminId);
      await payout.save();

      await this.contractorEarningModel.updateMany(
        { _id: { $in: payout.earningIds } },
        { $set: { status: ContractorEarningStatus.AVAILABLE }, $unset: { payoutRequestId: 1 } },
      );

      this.notificationsService
        .notifyUser({
          userId: payout.boosterId,
          title: 'Yêu cầu chi trả thù lao bị từ chối',
          message: `Yêu cầu thanh toán ${payout.netPayoutAmount.toLocaleString('vi-VN')} đ đã bị từ chối. Lý do: ${payout.note}. Thù lao đã được hoàn về trạng thái Khả dụng.`,
          type: 'PAYMENT',
          variant: 'warning',
          link: '/booster/earnings',
        })
        .catch(() => {});

      return { success: true, payout };
    }

    if (!params.bankTransferRef?.trim()) {
      throw new BadRequestException('Vui lòng nhập mã giao dịch chuyển khoản ngân hàng (bankTransferRef)');
    }

    payout.status = PayoutRequestStatus.PAID;
    payout.bankTransferRef = params.bankTransferRef.trim();
    payout.approvedBy = new Types.ObjectId(params.adminId);
    payout.paidAt = new Date();
    if (params.note) payout.note = params.note;
    await payout.save();

    await this.contractorEarningModel.updateMany(
      { _id: { $in: payout.earningIds } },
      { $set: { status: ContractorEarningStatus.PAID, paidAt: payout.paidAt } },
    );

    await this.recordLedgerEntry({
      entryType: LedgerEntryType.PAYOUT_DISBURSEMENT,
      direction: LedgerDirection.DEBIT,
      amount: payout.netPayoutAmount,
      userId: payout.boosterId,
      referenceId: payout.bankTransferRef,
      description: `Chi trả thù lao CTV (${payout.earningIds.length} đơn)`,
      createdBy: params.adminId,
      isTest: payout.isTest,
    });

    if (payout.pitTaxAmount > 0) {
      await this.recordLedgerEntry({
        entryType: LedgerEntryType.PIT_WITHHELD,
        direction: LedgerDirection.CREDIT,
        amount: payout.pitTaxAmount,
        userId: payout.boosterId,
        referenceId: payout.bankTransferRef,
        description: `Khấu trừ thuế TNCN 10% tại nguồn (đợt chi trả ${payout._id})`,
        createdBy: params.adminId,
        isTest: payout.isTest,
      });
    }

    this.notificationsService
      .notifyUser({
        userId: payout.boosterId,
        title: `Đã chuyển khoản thù lao ${payout.netPayoutAmount.toLocaleString('vi-VN')} đ`,
        message: `Admin đã duyệt và chuyển khoản ${payout.netPayoutAmount.toLocaleString('vi-VN')} đ (${payout.earningIds.length} đơn) với mã giao dịch ${payout.bankTransferRef}.`,
        type: 'PAYMENT',
        variant: 'success',
        link: '/booster/earnings',
      })
      .catch(() => {});

    return { success: true, payout };
  }

  async processAdminRefund(params: {
    refundId: string;
    adminId: string;
    action: 'COMPLETE' | 'REJECT';
    bankTransferRef?: string;
  }) {
    if (!Types.ObjectId.isValid(params.refundId)) {
      throw new BadRequestException('Mã hoàn tiền không hợp lệ');
    }
    const refund = await this.refundTransactionModel.findById(params.refundId);
    if (!refund) throw new NotFoundException('Không tìm thấy yêu cầu hoàn tiền');
    if (
      refund.status === RefundTransactionStatus.COMPLETED ||
      refund.status === RefundTransactionStatus.REJECTED
    ) {
      throw new BadRequestException('Yêu cầu hoàn tiền đã được xử lý trước đó');
    }

    if (params.action === 'REJECT') {
      refund.status = RefundTransactionStatus.REJECTED;
      refund.processedBy = new Types.ObjectId(params.adminId);
      await refund.save();
      return { success: true, refund };
    }

    if (!params.bankTransferRef?.trim()) {
      throw new BadRequestException('Vui lòng nhập mã giao dịch hoàn tiền ngân hàng (bankTransferRef)');
    }

    refund.status = RefundTransactionStatus.COMPLETED;
    refund.bankTransferRef = params.bankTransferRef.trim();
    refund.processedBy = new Types.ObjectId(params.adminId);
    refund.completedAt = new Date();
    await refund.save();

    await this.recordLedgerEntry({
      entryType: LedgerEntryType.REFUND_OUT,
      direction: LedgerDirection.DEBIT,
      amount: refund.refundAmount,
      orderId: refund.orderId,
      userId: refund.customerId,
      referenceId: refund.bankTransferRef,
      description: `Hoàn tiền đơn hàng về TK gốc (${refund.reason})`,
      createdBy: params.adminId,
      isTest: refund.isTest,
    });

    return { success: true, refund };
  }

  /**
   * Ghi nhận thù lao CTV (ContractorEarning) khi đơn hàng hoàn thành trong chế độ Model B.
   * Thay thế cơ chế cộng pending_balance vào ví nội bộ.
   */
  async accrueContractorEarning(params: {
    orderId: string;
    boosterId: string;
    grossOrderAmount: number;
    contractorShareAmount: number;
    holdUntil: Date;
    orderCode?: string;
    isTest?: boolean;
    session?: any;
  }) {
    const orderObjectId = new Types.ObjectId(params.orderId);
    const boosterObjectId = new Types.ObjectId(params.boosterId);
    const shareAmount = Math.max(0, Math.round(params.contractorShareAmount));
    const grossAmount = Math.max(0, Math.round(params.grossOrderAmount));

    const existing = await this.contractorEarningModel
      .findOne({ orderId: orderObjectId, boosterId: boosterObjectId })
      .session(params.session || null);

    if (existing) {
      return existing;
    }

    const [created] = await this.contractorEarningModel.create(
      [
        {
          orderId: orderObjectId,
          boosterId: boosterObjectId,
          grossOrderAmount: grossAmount,
          contractorShareAmount: shareAmount,
          status: ContractorEarningStatus.HELD,
          holdUntil: params.holdUntil,
          note: `Thù lao CTV đơn #${params.orderCode || params.orderId.slice(-6)} (Tạm giữ đối soát 24h)`,
          isTest: Boolean(params.isTest),
        },
      ],
      params.session ? { session: params.session } : undefined,
    );

    await this.recordLedgerEntry({
      entryType: LedgerEntryType.CONTRACTOR_ACCRUAL,
      direction: LedgerDirection.CREDIT,
      amount: shareAmount,
      orderId: orderObjectId,
      userId: boosterObjectId,
      referenceId: created._id.toString(),
      description: `Ghi nhận thù lao CTV đơn #${params.orderCode || params.orderId.slice(-6)} (HELD 24h)`,
      createdBy: params.boosterId,
      isTest: Boolean(params.isTest),
    });

    return created;
  }

  /**
   * Mở khóa sớm thù lao CTV từ HELD -> AVAILABLE khi khách hàng nghiệm thu & đánh giá sớm.
   */
  async releaseContractorEarning(orderId: string, boosterId: string) {
    if (!Types.ObjectId.isValid(orderId) || !Types.ObjectId.isValid(boosterId)) {
      return null;
    }
    const earning = await this.contractorEarningModel.findOne({
      orderId: new Types.ObjectId(orderId),
      boosterId: new Types.ObjectId(boosterId),
    });
    if (!earning) return null;

    if (
      earning.status === ContractorEarningStatus.HELD ||
      earning.status === ContractorEarningStatus.PENDING
    ) {
      earning.status = ContractorEarningStatus.AVAILABLE;
      earning.availableAt = new Date();
      earning.note = 'Đã mở khóa do khách hàng nghiệm thu & đánh giá';
      await earning.save();
    }
    return earning;
  }

  /**
   * Tạo yêu cầu hoàn tiền hệ thống (khi hủy đơn hoặc hoàn chênh lệch ở chế độ Zero-Wallet Model B).
   */
  async createSystemRefundRecord(params: {
    orderId: string;
    customerId: string;
    refundAmount: number;
    reason: string;
    isTest?: boolean;
    customerBankInfo?: {
      bankName?: string;
      accountNumber?: string;
      accountHolder?: string;
    };
  }) {
    const amount = Math.max(0, Math.round(params.refundAmount));
    if (amount <= 0) return null;

    const customer = await this.userModel
      .findById(params.customerId)
      .select('username profile.bank_info')
      .lean();
    const profileBank = customer?.profile?.bank_info;
    const providedBank = params.customerBankInfo;
    const bankInfo = {
      bankName: providedBank?.bankName?.trim() || profileBank?.bankName?.trim() || 'Chờ khách cung cấp',
      accountNumber: providedBank?.accountNumber?.trim() || profileBank?.accountNumber?.trim() || 'Chờ khách cung cấp',
      accountHolder: providedBank?.accountHolder?.trim() || profileBank?.accountHolder?.trim() || 'Chờ khách cung cấp',
    };

    const refund = await this.refundTransactionModel.create({
      orderId: new Types.ObjectId(params.orderId),
      customerId: new Types.ObjectId(params.customerId),
      refundAmount: amount,
      reason: params.reason,
      customerBankInfo: bankInfo,
      status: RefundTransactionStatus.PENDING,
      isTest: Boolean(params.isTest),
    });

    // Bắn thông báo cho Admin & Staff Tài chính về yêu cầu hoàn tiền mới
    this.userModel
      .find({
        $or: [
          { role: UserRole.ADMIN },
          { role: UserRole.STAFF, staffPermissions: { $in: ['withdrawals', 'transactions'] } },
        ],
      })
      .select('_id')
      .lean()
      .then((admins) => {
        const adminIds = admins
          .map((a: any) => a._id)
          .filter((id: any) => String(id) !== String(params.customerId));
        if (adminIds.length === 0) return;
        return this.notificationsService.notifyUsers(adminIds, {
          title: `Yêu cầu hoàn tiền mới (${amount.toLocaleString('vi-VN')} đ)`,
          message: `${customer?.username || 'Khách hàng'} hủy đơn (${params.reason}) — STK: ${bankInfo.bankName} ${bankInfo.accountNumber}.`,
          type: 'PAYMENT',
          variant: 'warning',
          link: '/admin/finance-v2',
        });
      })
      .catch(() => {});

    return refund;
  }

  async remindCustomerRefundBankInfo(refundId: string) {
    if (!Types.ObjectId.isValid(refundId)) {
      throw new BadRequestException('Mã yêu cầu hoàn tiền không hợp lệ');
    }
    const refund = await this.refundTransactionModel
      .findById(refundId)
      .populate('customerId', 'username email profile.bank_info')
      .populate('orderId', 'orderCode')
      .lean<any>();
    if (!refund) throw new NotFoundException('Không tìm thấy yêu cầu hoàn tiền');

    if (
      refund.status === RefundTransactionStatus.COMPLETED ||
      refund.status === RefundTransactionStatus.REJECTED
    ) {
      throw new BadRequestException('Yêu cầu hoàn tiền này đã được xử lý xong');
    }

    const customer = refund.customerId;
    const email = String(customer?.email || '').trim();
    if (!email) {
      throw new BadRequestException('Khách hàng chưa có địa chỉ email để gửi nhắc nhở');
    }

    const escapeHtml = (val: unknown) =>
      String(val ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');

    const orderCode = escapeHtml(refund.orderId?.orderCode || String(refund._id).slice(-6));
    const username = escapeHtml(customer?.username || 'Bạn');
    const amountText = `${Math.round(Number(refund.refundAmount || 0)).toLocaleString('vi-VN')} đ`;
    const siteUrl = (process.env.FRONTEND_URL || 'https://www.leorankgg.vn').replace(/\/+$/, '');
    const profileUrl = `${siteUrl}/profile`;

    const snapBank = refund.customerBankInfo || {};
    const liveBank = customer?.profile?.bank_info || {};
    const hasAccNo = Boolean(
      (snapBank.accountNumber && snapBank.accountNumber !== 'Chờ khách cung cấp') ||
        liveBank.accountNumber?.trim(),
    );
    const hasBankName = Boolean(
      (snapBank.bankName &&
        snapBank.bankName !== 'Chờ khách cung cấp' &&
        snapBank.bankName !== 'Chưa có tên NH') ||
        liveBank.bankName?.trim(),
    );
    const missingDesc =
      hasAccNo && !hasBankName
        ? 'Hiện tại hồ sơ của bạn đã có số tài khoản nhưng còn thiếu <strong>Tên ngân hàng</strong>. Vui lòng cập nhật đầy đủ Tên ngân hàng, Số tài khoản và Chủ tài khoản tại trang Hồ sơ cá nhân để Admin tiến hành hoàn tiền ngay:'
        : 'Hiện tại hồ sơ của bạn chưa có đầy đủ thông tin tài khoản ngân hàng (Tên ngân hàng, Số tài khoản, Chủ tài khoản). Vui lòng cập nhật tại trang Hồ sơ cá nhân để Admin tiến hành hoàn tiền ngay:';

    const subject = `[LEORANK GG] Cập nhật STK ngân hàng để nhận hoàn tiền đơn #${orderCode}`;
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; background: #090b10; color: #e4e4e7; padding: 24px; border-radius: 14px; border: 1px solid #27272a;">
        <h2 style="color: #22d3ee; margin-top: 0;">Yêu cầu cập nhật thông tin ngân hàng nhận hoàn tiền</h2>
        <p>Xin chào <strong>${username}</strong>,</p>
        <p>Đơn hàng <strong>#${orderCode}</strong> của bạn đã được hủy và đang có khoản hoàn tiền <strong style="color: #34d399;">${amountText}</strong> chờ Admin chuyển khoản về tài khoản ngân hàng gốc.</p>
        <p>${missingDesc}</p>
        <div style="margin: 22px 0; text-align: center;">
          <a href="${profileUrl}" style="display: inline-block; background: #10b981; color: #090b10; font-weight: bold; text-decoration: none; padding: 12px 24px; border-radius: 10px;">Cập nhật Ngân hàng ngay</a>
        </div>
        <p style="font-size: 12px; color: #a1a1aa;">Ngay sau khi bạn lưu thông tin ngân hàng tại <strong>${profileUrl}</strong>, hệ thống sẽ tự động đồng bộ STK vào yêu cầu hoàn tiền cho Admin xử lý.</p>
      </div>
    `;

    await this.mailService.sendEmail(email, subject, html);

    if (customer?._id) {
      this.notificationsService
        .notifyUser({
          userId: customer._id,
          title: `Vui lòng cập nhật STK để hoàn ${amountText}`,
          message: `Đơn #${refund.orderId?.orderCode || ''} đang chờ bạn cập nhật tài khoản ngân hàng trong Hồ sơ để Admin chuyển khoản hoàn tiền.`,
          type: 'PAYMENT',
          variant: 'warning',
          link: '/profile',
        })
        .catch(() => {});
    }

    return {
      success: true,
      sentTo: email,
      message: `Đã gửi email & thông báo nhắc @${customer?.username || 'Khách'} (${email}) cập nhật STK ngân hàng!`,
    };
  }

  async setV2Enabled(enabled: boolean, adminId: string) {
    await this.settingModel.findOneAndUpdate(
      { key: 'FINANCE_MODEL_V2_ENABLED' },
      {
        $set: {
          value: enabled,
          updatedBy: new Types.ObjectId(adminId),
        },
      },
      { upsert: true, new: true },
    );
    return {
      success: true,
      v2Enabled: await this.isV2Enabled(),
      envForced: process.env.FINANCE_MODEL_V2_ENABLED === 'true',
    };
  }

  async applyPaidOrderPaymentToOrder(payment: IOrderPayment, noteSource = 'VietQR') {
    const order = await this.orderModel.findById(payment.orderId);
    if (!order) return null;

    const phase: 'INITIAL' | 'REMAINING' =
      payment.metadata?.phase === 'REMAINING' ? 'REMAINING' : 'INITIAL';

    if (
      phase === 'INITIAL' &&
      (order.status === OrderStatus.PENDING_PAYMENT || order.status === OrderStatus.QUOTE_SUBMITTED)
    ) {
      const totalAmt = Number(order.pricing?.total_amount || 0);
      const depositAmt = Number(order.pricing?.deposit_amount || totalAmt);
      const isFinalPaid = depositAmt >= totalAmt;
      const isQuoteAccepted = order.status === OrderStatus.QUOTE_SUBMITTED && Boolean(order.boosterId);
      order.status = isQuoteAccepted ? OrderStatus.APPROVED : OrderStatus.PAID;
      if (isQuoteAccepted && order.details?.proposed_target_badge) {
        order.details = {
          ...(order.details || {}),
          target_badge: order.details.proposed_target_badge,
          target_badge_label:
            order.details.proposed_target_badge_label || order.details.proposed_target_badge,
          target_badge_image:
            order.details.proposed_target_badge_image || order.details.target_badge_image,
          accepted_proposed_badge: true,
        };
        order.markModified('details');
      }
      if (order.pricing) {
        order.pricing.settlement_status = isFinalPaid
          ? SettlementStatus.SETTLED
          : SettlementStatus.DEPOSIT_HELD;
      }
      order.payment = {
        ...(order.payment || {}),
        is_locked: true,
        deposit_paid: true,
        final_paid: isFinalPaid,
        booster_received_pending: Boolean(order.payment?.booster_received_pending),
      };
      order.timeline = order.timeline || [];
      order.timeline.push({
        status: order.status,
        timestamp: new Date(),
        actor: order.customerId,
        note: isQuoteAccepted
          ? `Khách hàng đã đồng ý báo giá & thanh toán trực tiếp qua ${noteSource} (${payment.paymentReference}) — Booster có thể bắt đầu cày`
          : `Khách hàng thanh toán trực tiếp thành công qua ${noteSource} (${payment.paymentReference})`,
      });
      order.markModified('pricing');
      order.markModified('payment');
      await order.save();
      void this.dispatchInitialPaidOrderNotifications(order, isQuoteAccepted);
    } else if (phase === 'REMAINING' && !order.payment?.final_paid) {
      const settledTotalAmount =
        typeof order.pricing?.final_amount === 'number' && order.pricing.final_amount > 0
          ? Number(order.pricing.final_amount)
          : Number(order.pricing?.total_amount || 0);

      if (!order.pricing) order.pricing = {} as any;
      order.pricing.deposit_amount = settledTotalAmount;
      order.pricing.remaining_amount = 0;
      order.pricing.settlement_status = SettlementStatus.SETTLED;

      order.payment = {
        ...(order.payment || {}),
        deposit_paid: true,
        final_paid: true,
        is_locked: false,
      };

      const boosterEarnings =
        typeof order.pricing?.booster_earnings === 'number' && order.pricing.booster_earnings > 0
          ? Number(order.pricing.booster_earnings)
          : Number(order.pricing?.booster_order_value) ||
            (order.pricing?.service_fee > 0
              ? Math.max(0, settledTotalAmount - order.pricing.service_fee)
              : settledTotalAmount);

      if (order.boosterId && !order.payment.booster_received_pending && boosterEarnings > 0) {
        const holdMs = await getEscrowHoldMs(this.orderModel.db);
        const holdUntil = new Date(Date.now() + holdMs);
        order.payment.booster_received_pending = true;
        order.payment.booster_released = false;
        order.payment.booster_hold_until = holdUntil;

        await this.accrueContractorEarning({
          orderId: order._id.toString(),
          boosterId: order.boosterId.toString(),
          grossOrderAmount: Number(order.pricing?.total_amount || 0),
          contractorShareAmount: boosterEarnings,
          holdUntil,
          orderCode: order.orderCode,
          isTest: Boolean(order.isTest),
        });
      }

      order.status = OrderStatus.COMPLETED;
      (order as any).completedAt = new Date();
      order.timeline = order.timeline || [];
      order.timeline.push({
        status: OrderStatus.COMPLETED,
        timestamp: new Date(),
        actor: order.customerId,
        note: `Khách hàng thanh toán nốt phần còn lại (${payment.expectedAmount.toLocaleString('vi-VN')} đ) qua ${noteSource} (${payment.paymentReference}) và quyết toán đơn hàng thành công.`,
      });
      order.markModified('pricing');
      order.markModified('payment');
      await order.save();
    }

    return { order, phase };
  }

  /**
   * Giả lập thanh toán thành công cho đơn hàng của Tài khoản Test (isTestAccount === true).
   * Tuyệt đối chặn tài khoản thường.
   */
  async simulateTestOrderPayment(orderId: string, customerId: string) {
    if (!Types.ObjectId.isValid(orderId)) {
      throw new BadRequestException('Mã đơn hàng không hợp lệ');
    }
    const user = await this.userModel
      .findById(customerId)
      .select('isTestAccount username')
      .lean();
    if (!user?.isTestAccount) {
      throw new ForbiddenException(
        'Chỉ tài khoản Test (isTestAccount) mới được phép giả lập thanh toán',
      );
    }

    const order = await this.orderModel.findById(orderId);
    if (!order) throw new NotFoundException('Không tìm thấy đơn hàng');
    if (String(order.customerId) !== String(customerId)) {
      throw new ForbiddenException('Bạn không có quyền thao tác đơn hàng này');
    }
    if (!order.isTest) {
      throw new ForbiddenException('Chỉ đơn hàng Test mới được phép giả lập thanh toán');
    }

    const intent = await this.createOrderPaymentIntent(orderId, customerId);
    const paymentDoc: any = intent.payment;

    if (paymentDoc.status !== OrderPaymentStatus.PAID) {
      await this.markOrderPaymentPaid({
        paymentReference: paymentDoc.paymentReference,
        gatewayTransactionId: `TEST-${Date.now()}`,
        paidAmount: paymentDoc.expectedAmount,
        rawPayload: { simulatedByTestAccount: true, customerId },
      });
    }

    const applied = await this.applyPaidOrderPaymentToOrder(
      paymentDoc,
      'Giả lập thanh toán Test',
    );
    const updatedOrder = applied?.order || order;

    return {
      success: true,
      simulated: true,
      payment: { ...paymentDoc.toObject?.(), status: OrderPaymentStatus.PAID },
      order: updatedOrder,
    };
  }

  private async dispatchInitialPaidOrderNotifications(
    order: any,
    isQuoteAccepted: boolean,
  ): Promise<void> {
    try {
      const customer = await this.userModel
        .findById(order.customerId)
        .select('username email')
        .lean();

      const orderCodeDisplay =
        order.orderCode || order._id.toString().slice(-6).toUpperCase();
      const gameCodeUpper = (order.gameCode || 'LOL').toUpperCase();
      const gameNameMap: Record<string, string> = {
        LOL: 'LMHT',
        LMHT: 'LMHT',
        AOV: 'Liên Quân Mobile',
        LIENQUAN: 'Liên Quân Mobile',
        VALORANT: 'Valorant',
        TFT: 'ĐTCL',
        CS2: 'CS2',
      };
      const gameDisplay = gameNameMap[gameCodeUpper] || gameCodeUpper;
      const routeText =
        order.details?.current_rank && order.details?.desired_rank
          ? ` (${order.details.current_rank} → ${order.details.desired_rank})`
          : '';
      const serviceDisplay = String(order.serviceType || 'Cày thuê')
        .replace(/_/g, ' ')
        .replace(/-/g, ' ');
      const totalPrice = Number(order.pricing?.total_amount || 0);

      // 1. Email xác nhận thanh toán & đặt đơn thành công cho Khách hàng
      if (customer?.email) {
        this.mailService
          .sendCustomerOrderSuccessNotification({
            customerEmail: customer.email,
            customerName: customer.username || 'Quý khách',
            orderId: order._id.toString(),
            orderCode: orderCodeDisplay,
            gameName: gameDisplay,
            serviceName: serviceDisplay.toUpperCase(),
            routeText,
            totalPrice,
          })
          .catch((err) => {
            this.logger.warn(
              `Không thể gửi email xác nhận đơn #${orderCodeDisplay} cho khách ${customer.email}: ${err?.message}`,
            );
          });
      }

      // 2. Thông báo tới Booster được chỉ định / ghép hoặc toàn Sàn việc làm
      if (order.boosterId) {
        const booster = await this.userModel
          .findById(order.boosterId)
          .select('username email')
          .lean();

        if (booster?.email) {
          this.mailService
            .sendNewOrderNotification(
              booster.email,
              booster.username || 'Booster',
              order._id.toString(),
              order.serviceType || 'Cày thuê',
              Number(order.pricing?.booster_earnings || 0),
              orderCodeDisplay,
            )
            .catch((err) => {
              this.logger.warn(
                `Không thể gửi email đơn mới #${orderCodeDisplay} cho Booster ${booster.email}: ${err?.message}`,
              );
            });
        }

        await this.notificationsService.notifyUser({
          userId: order.boosterId,
          title: isQuoteAccepted
            ? 'Khách đã duyệt báo giá & thanh toán!'
            : 'Bạn có đơn hàng mới cần cày!',
          message: isQuoteAccepted
            ? `Khách hàng @${customer?.username || 'Khách hàng'} đã thanh toán đơn #${orderCodeDisplay} - ${gameDisplay}${routeText}. Bạn có thể bắt đầu cày ngay!`
            : `Khách hàng @${customer?.username || 'Khách hàng'} vừa thanh toán đơn #${orderCodeDisplay} - ${gameDisplay}${routeText}. Vào Sàn Việc Làm để xác nhận nhận đơn ngay!`,
          type: 'ORDER_UPDATE',
          variant: isQuoteAccepted ? 'success' : 'info',
          link: isQuoteAccepted ? `/orders/${order._id}` : '/booster/jobs',
        });

        await this.notificationsService.notifyUser({
          userId: order.customerId,
          title: isQuoteAccepted
            ? 'Thanh toán báo giá thành công!'
            : 'Thanh toán & đặt đơn thành công!',
          message: isQuoteAccepted
            ? `Đơn hàng #${orderCodeDisplay} - ${gameDisplay}${routeText} đã được thanh toán. Booster @${booster?.username || 'Booster'} có thể bắt đầu cày ngay.`
            : `Đơn hàng #${orderCodeDisplay} - ${gameDisplay}${routeText} đã được gửi tới Booster @${booster?.username || 'Booster'} và đang chờ xác nhận nhận đơn.`,
          type: 'ORDER_UPDATE',
          variant: 'success',
          link: `/orders/${order._id}`,
        });
      } else {
        await this.notificationsService.notifyUser({
          userId: order.customerId,
          title: 'Thanh toán & đặt đơn thành công!',
          message: `Đơn hàng #${orderCodeDisplay} - ${gameDisplay}${routeText} đã được đưa lên Sàn Việc Làm. Hệ thống sẽ báo ngay khi có Booster nhận đơn!`,
          type: 'ORDER_UPDATE',
          variant: 'success',
          link: `/orders/${order._id}`,
        });

        const boosters = await this.userModel
          .find({
            role: UserRole.BOOSTER,
            _id: { $ne: order.customerId },
            'booster_info.isReady': { $ne: false },
            isTestAccount: order.isTest ? true : { $ne: true },
          })
          .select('_id username email booster_info.service_settings.selectedGames')
          .lean();

        const normTarget =
          gameCodeUpper === 'LMHT'
            ? 'LOL'
            : gameCodeUpper === 'LIENQUAN'
              ? 'AOV'
              : gameCodeUpper;
        const eligibleBoosters = boosters.filter((b: any) => {
          const selected: string[] =
            b.booster_info?.service_settings?.selectedGames || [];
          if (!Array.isArray(selected) || selected.length === 0) return true;
          return selected.some((g: any) => {
            const c = (typeof g === 'string' ? g : g?.gameCode || '')
              .toUpperCase()
              .trim();
            const nc = c === 'LMHT' ? 'LOL' : c === 'LIENQUAN' ? 'AOV' : c;
            return nc === normTarget;
          });
        });

        const eligibleIds = eligibleBoosters.map((b: any) => b._id);
        if (eligibleIds.length > 0) {
          await this.notificationsService.notifyUsers(eligibleIds, {
            title: 'Có đơn hàng mới đang chờ nhận!',
            message: `Đơn #${orderCodeDisplay} - ${gameDisplay}${routeText} đang chờ trên Sàn Việc Làm. Vào nhận đơn ngay!`,
            type: 'ORDER_UPDATE',
            variant: 'info',
            link: '/booster/jobs',
          });

          const emailTargets = eligibleBoosters.filter((b: any) =>
            Boolean(b.email),
          );
          const earningsAmount = Number(order.pricing?.booster_earnings || 0);
          for (let i = 0; i < emailTargets.length; i += 5) {
            const chunk = emailTargets.slice(i, i + 5);
            await Promise.allSettled(
              chunk.map((b: any) =>
                this.mailService.sendMarketplaceOrderNotification({
                  boosterEmail: b.email,
                  boosterName: b.username || 'Booster',
                  orderCode: orderCodeDisplay,
                  gameName: gameDisplay,
                  serviceName: serviceDisplay,
                  routeText,
                  earnings: earningsAmount,
                }),
              ),
            );
          }
        }
      }
    } catch (err: any) {
      this.logger.warn(
        `Lỗi gửi thông báo sau khi thanh toán đơn ${order?._id}: ${err?.message || err}`,
      );
    }
  }
}
