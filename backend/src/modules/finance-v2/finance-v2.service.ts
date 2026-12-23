import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import * as crypto from 'crypto';
import { IOrder } from '../../database/schemas/Order';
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

@Injectable()
export class FinanceV2Service {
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

    const existing = await this.orderPaymentModel
      .findOne({
        orderId: order._id,
        status: { $in: [OrderPaymentStatus.PENDING, OrderPaymentStatus.PAID] },
      })
      .sort({ createdAt: -1 });

    if (existing && (existing.status === OrderPaymentStatus.PAID || existing.expiresAt > new Date())) {
      return { success: true, payment: existing, reused: true };
    }

    const expectedAmount = Math.max(
      0,
      Math.round(Number(order.pricing?.deposit_amount || order.pricing?.total_amount || 0)),
    );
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
      metadata: { orderCode: order.orderCode },
    });

    return { success: true, payment, reused: false };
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

  async getContractorEarnings(boosterId: string) {
    const boosterObjectId = new Types.ObjectId(boosterId);
    const [earnings, payouts] = await Promise.all([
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
    ]);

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

    const taxPreview = calculatePitBreakdown(summary.availableAmount, 0);

    return {
      success: true,
      summary,
      taxPreview,
      earnings,
      payouts,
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

  async getAdminFinanceSummary() {
    const [
      paidOrdersAgg,
      pendingOrdersCount,
      earningsByStatus,
      pitAgg,
      pendingRefundsAgg,
      ledgerCount,
    ] = await Promise.all([
      this.orderPaymentModel.aggregate([
        { $match: { status: OrderPaymentStatus.PAID, isTest: { $ne: true } } },
        { $group: { _id: null, total: { $sum: '$paidAmount' }, count: { $sum: 1 } } },
      ]),
      this.orderPaymentModel.countDocuments({
        status: OrderPaymentStatus.PENDING,
        isTest: { $ne: true },
      }),
      this.contractorEarningModel.aggregate([
        { $match: { isTest: { $ne: true } } },
        { $group: { _id: '$status', total: { $sum: '$contractorShareAmount' }, count: { $sum: 1 } } },
      ]),
      this.payoutRequestModel.aggregate([
        { $match: { status: { $in: [PayoutRequestStatus.APPROVED, PayoutRequestStatus.PAID] }, isTest: { $ne: true } } },
        { $group: { _id: null, totalPit: { $sum: '$pitTaxAmount' }, totalNet: { $sum: '$netPayoutAmount' } } },
      ]),
      this.refundTransactionModel.aggregate([
        { $match: { status: { $in: [RefundTransactionStatus.PENDING, RefundTransactionStatus.PROCESSING] }, isTest: { $ne: true } } },
        { $group: { _id: null, total: { $sum: '$refundAmount' }, count: { $sum: 1 } } },
      ]),
      this.financialLedgerModel.countDocuments({ isTest: { $ne: true } }),
    ]);

    return {
      success: true,
      v2Enabled: await this.isV2Enabled(),
      grossPaidOrders: paidOrdersAgg[0]?.total || 0,
      paidOrdersCount: paidOrdersAgg[0]?.count || 0,
      awaitingPaymentsCount: pendingOrdersCount,
      earningsByStatus,
      pitWithheldLiability: pitAgg[0]?.totalPit || 0,
      totalNetPaidToContractors: pitAgg[0]?.totalNet || 0,
      pendingRefundAmount: pendingRefundsAgg[0]?.total || 0,
      pendingRefundCount: pendingRefundsAgg[0]?.count || 0,
      ledgerEntryCount: ledgerCount,
    };
  }
}
