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
import { getEscrowHoldMs } from './escrow-hold.util';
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
import { FinanceV2Service } from '../../finance-v2/finance-v2.service';
import { IBoosterProfile } from '../../../database/schemas/BoosterProfile';
import {
  AOV_RANK_LADDER,
  matchAovLadderIndex,
  calculateAovStarDifferencePricing,
  isAovRankExceeded,
} from '../../../common/aov.config';

@Injectable()
export class OrderSettlementService {
  private readonly logger = new Logger(OrderSettlementService.name);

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
    private financeV2Service: FinanceV2Service,
  ) {}

  async payRemaining(orderId: string, customerId: string) {
    const session = await this.connection.startSession();
    session.startTransaction();

    try {
      let filter: any;
      if (Types.ObjectId.isValid(orderId)) {
        filter = { $or: [{ _id: new Types.ObjectId(orderId) }, { orderCode: orderId }] };
      } else {
        filter = { orderCode: orderId.trim().toUpperCase() };
      }

      const order = await this.orderModel.findOne(filter).session(session);
      if (!order) throw new NotFoundException('Không tìm thấy đơn hàng');

      if (order.customerId.toString() !== customerId.toString()) {
        throw new ForbiddenException('Bạn không phải là chủ sở hữu đơn hàng này');
      }

      const settledTotalAmount =
        typeof order.pricing?.final_amount === 'number' && order.pricing.final_amount > 0
          ? Number(order.pricing.final_amount)
          : Number(order.pricing?.total_amount || 0);
      const depositAmount = Number(order.pricing?.deposit_amount || 0);
      const remainingAmount = Math.max(0, settledTotalAmount - depositAmount);

      if (order.payment?.final_paid && remainingAmount <= 0) {
        throw new BadRequestException('Đơn hàng này đã được thanh toán 100% trước đó');
      }

      const customer = await this.userModel.findById(customerId).session(session);
      if (!customer) throw new NotFoundException('Không tìm thấy tài khoản khách hàng');

      const isV2 = await this.financeV2Service.isV2Enabled();

      if (customer.wallet_balance < remainingAmount) {
        if (isV2) {
          throw new BadRequestException({
            statusCode: 400,
            message: `Vui lòng thanh toán trực tiếp phần còn lại (${remainingAmount.toLocaleString('vi-VN')} đ) qua VietQR!`,
            requiresDirectPayment: true,
            requiredAmount: remainingAmount,
          });
        }
        throw new BadRequestException({
          statusCode: 400,
          message: `Số dư ví không đủ để thanh toán số tiền còn lại (${remainingAmount.toLocaleString('vi-VN')} đ). Vui lòng nạp thêm!`,
          insufficientBalance: true,
          requiredAmount: remainingAmount,
          currentBalance: customer.wallet_balance,
          missingAmount: remainingAmount - customer.wallet_balance,
        });
      }

      // 1. Trừ tiền ví Customer
      customer.wallet_balance -= remainingAmount;
      await customer.save({ session });

      // 2. Lưu Transaction giữ tiền còn lại
      await this.transactionModel.create(
        [
          {
            userId: customer._id,
            orderId: order._id,
            type: TransactionType.PAYMENT_HOLD,
            amount: -remainingAmount,
            balanceAfter: customer.wallet_balance,
            status: TransactionStatus.SUCCESS,
            description: `Thanh toán phần còn lại đơn hàng #${order.orderCode || order._id.toString().slice(-6)}`,
            metadata: {
              remainingAmount,
              depositAmount,
              totalAmount: settledTotalAmount,
            },
          },
        ],
        { session },
      );

      // Cập nhật payment & pricing của order
      order.pricing.deposit_amount = settledTotalAmount;
      order.pricing.remaining_amount = 0;
      order.pricing.settlement_status = SettlementStatus.SETTLED;
      order.payment.deposit_paid = true;
      order.payment.final_paid = true;
      order.payment.is_locked = false;

      // 3. Tạm giữ thu nhập cho Booster vào pending_balance trong 24h đối soát Escrow
      // Ưu tiên order.pricing.booster_earnings đã được quyết toán theo thực tế (bao gồm vượt RR trong trần hoặc hoàn thành 1 phần)
      const boosterEarnings =
        typeof order.pricing.booster_earnings === 'number' && order.pricing.booster_earnings > 0
          ? Number(order.pricing.booster_earnings)
          : Number(order.pricing.booster_order_value) ||
            (order.pricing.service_fee > 0
              ? Math.max(0, settledTotalAmount - order.pricing.service_fee)
              : settledTotalAmount);
      const holdMs = await getEscrowHoldMs(this.orderModel.db);
      const holdUntil = new Date(Date.now() + holdMs);

      if (isV2) {
        await this.financeV2Service.recordLegacyWalletRemainingPayment({
          orderId: order._id.toString(),
          customerId: customer._id.toString(),
          amount: remainingAmount,
          orderCode: order.orderCode,
          isTest: Boolean(order.isTest),
        });
      }

      if (order.boosterId && !order.payment.booster_received_pending && boosterEarnings > 0) {
        order.payment.booster_received_pending = true;
        order.payment.booster_released = false;
        order.payment.booster_hold_until = holdUntil;

        if (isV2) {
          await this.financeV2Service.accrueContractorEarning({
            orderId: order._id.toString(),
            boosterId: order.boosterId.toString(),
            grossOrderAmount: Number(order.pricing?.total_amount || 0),
            contractorShareAmount: boosterEarnings,
            holdUntil,
            orderCode: order.orderCode,
            isTest: Boolean(order.isTest),
            session,
          });
        } else {
          const booster = await this.userModel.findByIdAndUpdate(
            order.boosterId,
            { $inc: { pending_balance: boosterEarnings } },
            { new: true, session },
          );

          await this.transactionModel.create(
            [
              {
                userId: order.boosterId,
                orderId: order._id,
                type: TransactionType.PAYMENT_HOLD,
                amount: boosterEarnings,
                balanceAfter: booster!.wallet_balance,
                status: TransactionStatus.SUCCESS,
                description: `Tạm giữ tiền công quyết toán đơn hàng #${order.orderCode || order._id.toString().slice(-6)} (Escrow 24h)`,
                metadata: {
                  boosterEarnings,
                  orderCode: order.orderCode,
                  holdUntil,
                  isPendingHold: true,
                },
              },
            ],
            { session },
          );
        }
      }

      order.status = OrderStatus.COMPLETED;
      (order as any).completedAt = new Date();
      order.pricing.settlement_status = SettlementStatus.SETTLED;
      if (!order.timeline) order.timeline = [];
      order.timeline.push({
        status: OrderStatus.COMPLETED,
        timestamp: new Date(),
        actor: new Types.ObjectId(customerId),
        note: `Khách hàng thanh toán phần còn lại (${remainingAmount.toLocaleString('vi-VN')} đ) và quyết toán đơn hàng thành công.`,
      });

      order.markModified('pricing');
      order.markModified('payment');
      await order.save({ session });

      // Cộng điểm loyalty
      await this.loyaltyService.awardOrderPoints(
        customerId,
        order._id as Types.ObjectId,
        order.orderCode || order._id.toString().slice(-6),
        settledTotalAmount,
        session,
      );

      await session.commitTransaction();

      // Bắn thông báo Realtime
      const orderCodeDisplay = order.orderCode || order._id.toString().slice(-6).toUpperCase();
      const isV2ForNotify = await this.financeV2Service.isV2Enabled();
      if (order.boosterId) {
        this.notificationsService
          .notifyUser({
            userId: order.boosterId,
            title: `Đơn hàng #${orderCodeDisplay} đã được quyết toán!`,
            message: isV2ForNotify
              ? `Khách hàng đã thanh toán nốt phần còn lại. Thù lao ${boosterEarnings.toLocaleString('vi-VN')} đ đã được ghi nhận vào mục Thu nhập CTV (đối soát 24h).`
              : `Khách hàng đã thanh toán nốt phần còn lại. Thu nhập ${boosterEarnings.toLocaleString('vi-VN')} đ đã được cộng vào ví của bạn.`,
            type: 'ORDER_UPDATE',
            variant: 'success',
            link: `/orders/${order._id}`,
          })
          .catch(() => {});
      }

      this.chatGateway.broadcastBoosterJobsUpdated();

      return {
        success: true,
        message: 'Thanh toán phần còn lại và quyết toán đơn hàng thành công!',
        order,
      };
    } catch (err) {
      await session.abortTransaction();
      throw err;
    } finally {
      session.endSession();
    }
  }

  async settleOrder(orderId: string, userId: string, body?: any, userRole?: string) {
    let filter: any;
    if (Types.ObjectId.isValid(orderId)) {
      filter = { $or: [{ _id: new Types.ObjectId(orderId) }, { orderCode: orderId }] };
    } else {
      filter = { orderCode: orderId.trim().toUpperCase() };
    }

    const order = await this.orderModel.findOne(filter);
    if (!order) throw new NotFoundException('Không tìm thấy đơn hàng');

    const isAdmin = userRole === UserRole.ADMIN || userRole === UserRole.STAFF;
    const isCustomer = String(order.customerId) === String(userId);
    const isBooster = order.boosterId && String(order.boosterId) === String(userId);
    if (!isAdmin && !isCustomer && !isBooster) {
      throw new ForbiddenException('Bạn không có quyền quyết toán đơn hàng này');
    }

    const amount = Number(body?.amount || 0);
    if (isCustomer && !isAdmin && amount > 0) {
      const customer = await this.userModel.findById(userId);
      if (!customer) throw new NotFoundException('Không tìm thấy tài khoản khách hàng');
      if (Number(customer.wallet_balance || 0) < amount) {
        throw new BadRequestException({
          statusCode: 400,
          message: 'Số dư ví của bạn không đủ để thanh toán phần quyết toán còn lại. Vui lòng nạp thêm tiền!',
          insufficientBalance: true,
          requiredAmount: amount,
          currentBalance: Number(customer.wallet_balance || 0),
          missingAmount: amount - Number(customer.wallet_balance || 0),
        });
      }
      customer.wallet_balance -= amount;
      await customer.save();

      await this.transactionModel.create({
        userId: customer._id,
        orderId: order._id,
        type: TransactionType.PAYMENT_HOLD,
        amount: -amount,
        balanceAfter: customer.wallet_balance,
        status: TransactionStatus.SUCCESS,
        description: `Thanh toán quyết toán đơn hàng #${order.orderCode || order._id.toString().slice(-6)}`,
      });

      if (!order.pricing) order.pricing = {} as any;
      order.pricing.deposit_amount = (Number(order.pricing.deposit_amount) || 0) + amount;
      order.pricing.remaining_amount = 0;
    }

    // Nếu Booster chưa nhận tiền và đơn đã được settle 100% -> tạm giữ tiền công vào pending_balance 24h đối soát
    const totalAmount = Number(order.pricing?.total_amount || 0);
    const baseBoosterValue = Number(order.pricing?.booster_order_value)
      || Number(order.pricing?.booster_earnings)
      || (order.pricing?.service_fee > 0 ? Math.max(0, totalAmount - order.pricing.service_fee) : 0)
      || totalAmount;

    if (order.boosterId && !order.payment?.booster_received_pending && baseBoosterValue > 0) {
      if (!order.payment) order.payment = {} as any;
      const holdMs = await getEscrowHoldMs(this.orderModel.db);
      const holdUntil = new Date(Date.now() + holdMs);
      order.payment.booster_received_pending = true;
      order.payment.booster_released = false;
      order.payment.booster_hold_until = holdUntil;

      const booster = await this.userModel.findByIdAndUpdate(
        order.boosterId,
        { $inc: { pending_balance: baseBoosterValue } },
        { new: true },
      );

      await this.transactionModel.create({
        userId: order.boosterId,
        orderId: order._id,
        type: TransactionType.PAYMENT_HOLD,
        amount: baseBoosterValue,
        balanceAfter: booster ? booster.wallet_balance : 0,
        status: TransactionStatus.SUCCESS,
        description: `Tạm giữ tiền công quyết toán đơn hàng #${order.orderCode || order._id.toString().slice(-6)} (Escrow 24h)`,
        metadata: {
          boosterEarnings: baseBoosterValue,
          orderCode: order.orderCode,
          holdUntil,
          isPendingHold: true,
        },
      });
    }

    order.pricing.settlement_status = SettlementStatus.SETTLED;
    order.payment.final_paid = true;
    order.status = OrderStatus.COMPLETED;
    (order as any).completedAt = new Date();
    if (!order.timeline) order.timeline = [];
    order.timeline.push({
      status: OrderStatus.COMPLETED,
      timestamp: new Date(),
      actor: new Types.ObjectId(userId),
      note: 'Quyết toán đơn hàng thành công',
    });
    order.markModified('pricing');
    order.markModified('payment');
    await order.save();

    return { success: true, message: 'Quyết toán đơn hàng thành công', order };
  }

  async refundOrder(orderId: string, userId: string, userRole?: string) {
    let filter: any;
    if (Types.ObjectId.isValid(orderId)) {
      filter = { $or: [{ _id: new Types.ObjectId(orderId) }, { orderCode: orderId }] };
    } else {
      filter = { orderCode: orderId.trim().toUpperCase() };
    }

    const order = await this.orderModel.findOne(filter);
    if (!order) throw new NotFoundException('Không tìm thấy đơn hàng');

    const isAdmin = userRole === UserRole.ADMIN || userRole === UserRole.STAFF;
    if (!isAdmin) {
      throw new ForbiddenException('Chỉ Quản trị viên mới có quyền hoàn tiền đơn hàng');
    }

    order.pricing.settlement_status = SettlementStatus.REFUNDED;
    order.status = OrderStatus.REFUNDED;
    if (!order.timeline) order.timeline = [];
    order.timeline.push({
      status: OrderStatus.REFUNDED,
      timestamp: new Date(),
      actor: new Types.ObjectId(userId),
      note: 'Hoàn tiền đơn hàng',
    });
    order.markModified('pricing');
    await order.save();

    return { success: true, message: 'Hoàn tiền đơn hàng thành công', order };
  }

}
