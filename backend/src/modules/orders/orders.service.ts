import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { InjectModel, InjectConnection } from '@nestjs/mongoose';
import { Model, Types, Connection } from 'mongoose';

import { IOrder, OrderStatus, SettlementStatus, IOrderSnapshot } from '../../database/schemas/Order';
import { IUser, UserRole } from '../../database/schemas/User';
import {
  ITransaction,
  TransactionType,
  TransactionStatus,
} from '../../database/schemas/Transaction';
import { MailService } from '../../common/mail.service';
import { DiscordService } from '../../common/discord.service';
import { PricingEngineService } from '../pricing/pricing-engine.service';
import { LoyaltyService } from '../loyalty/loyalty.service';
import { NotificationsService } from '../notifications/notifications.service';
import { ChatGateway } from '../chat/chat.gateway';
import { IBoosterProfile } from '../../database/schemas/BoosterProfile';
import {
  AOV_RANK_LADDER,
  matchAovLadderIndex,
  calculateAovStarDifferencePricing,
  isAovRankExceeded,
} from '../../common/aov.config';

@Injectable()
export class OrdersService {
  private readonly logger = new Logger(OrdersService.name);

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

  async checkout(userId: string, body: any) {
    const serviceType = body.serviceType;
    const boosterId = body.boosterId || body.booster_id || undefined;
    const details =
      body.details ||
      (body.service_data
        ? {
            ...body.service_data,
            game: body.game || body.service_data?.game || 'LOL',
            account_info: body.account_credentials,
            note: body.note,
          }
        : undefined);
    const options = body.options || body.service_data?.addons || {};

    const rawPricing = body.pricing || {};
    const totalAmount = Number(
      rawPricing.total_amount ??
        rawPricing.final_price ??
        rawPricing.original_price ??
        body.total_amount ??
        0,
    );
    const depositAmount = Number(rawPricing.deposit_amount ?? totalAmount);
    const pricing = {
      ...rawPricing,
      total_amount: totalAmount,
      deposit_amount: depositAmount,
      deposit_percent:
        rawPricing.deposit_percent ??
        (totalAmount > 0 && depositAmount < totalAmount
          ? Math.round((depositAmount / totalAmount) * 100)
          : 100),
      coupon_code: rawPricing.coupon_code || body.coupon_applied || undefined,
    };

    if (!serviceType || !details || totalAmount <= 0) {
      throw new BadRequestException('Vui lòng cung cấp đầy đủ thông tin đơn hàng');
    }

    if (boosterId && boosterId === userId) {
      throw new BadRequestException('Bạn không thể tự thuê chính mình!');
    }

    const session = await this.connection.startSession();
    session.startTransaction();

    try {
      const user = await this.userModel.findById(userId).session(session);
      if (!user) throw new NotFoundException('Không tìm thấy người dùng');

      const amountToDeduct = pricing.deposit_amount || pricing.total_amount;
      if (user.wallet_balance < amountToDeduct) {
        throw new BadRequestException({
          statusCode: 400,
          message: 'Số dư ví không đủ để thanh toán. Vui lòng nạp thêm tiền.',
          insufficientBalance: true,
          requiredAmount: amountToDeduct,
          currentBalance: user.wallet_balance,
          missingAmount: amountToDeduct - user.wallet_balance,
        });
      }

      const customCode = 'BK-' + Math.random().toString(36).substring(2, 8).toUpperCase();

      const normalizedGameCode = (details?.game || body.game || 'LOL').toUpperCase();
      const isUnitBasedService =
        details?.pricingModel === 'UNIT_BASED' ||
        ['NET_WINS', 'net-wins'].includes(serviceType) ||
        Boolean(details?.is_point_boost);
      const snapshotAddonsCost = Number(pricing.optionFees || pricing.option_fees || pricing.addons_cost || 0);
      const snapshotFeePercent = Number(pricing.platform_fee_percent || 0);

      const orderSnapshot: IOrderSnapshot = {
        gameCode: normalizedGameCode,
        serviceSlug: serviceType,
        pricingModel: isUnitBasedService ? 'UNIT_BASED' : 'FIXED_TRANSITION',
        initialState: {
          rankId: details?.current_rank_id || details?.current_rank,
          rankLabel: details?.current_rank,
          lp: parseInt(details?.current_lp ?? details?.start_lp) || 0,
        },
        targetState: {
          rankId: details?.desired_rank_id || details?.desired_rank,
          rankLabel: details?.desired_rank,
          lp: parseInt(details?.target_lp ?? details?.desired_points) || 0,
        },
        unitPrice: Number(details?.unitPrice || details?.unit_price_per_lp || details?.rate || 1000),
        unitLabel: details?.unit || (normalizedGameCode === 'VALORANT' ? 'RR' : 'LP'),
        lpGainMultiplier: Number(details?.lp_gain_multiplier || 1) || 1,
        platformFeePercent: snapshotFeePercent,
        discountAmount: Number(pricing.discount_amount || 0),
        addonsSnapshot:
          snapshotAddonsCost > 0
            ? [
                {
                  slug: 'addons_bundle',
                  name: 'Tùy chọn mở rộng',
                  pricingType: 'FIXED_AMOUNT',
                  price: snapshotAddonsCost,
                  calculationBase: 'BASE_PRICE',
                  cost: snapshotAddonsCost,
                },
              ]
            : [],
        depositPercent: pricing.deposit_percent || (amountToDeduct >= pricing.total_amount ? 100 : 30),
        estimatedAmount: pricing.total_amount,
        depositAmount: amountToDeduct,
        overTargetPolicySnapshot: {
          allowOverTarget:
            details?.allowOverTarget !== undefined
              ? Boolean(details.allowOverTarget)
              : isUnitBasedService && normalizedGameCode !== 'AOV',
          maxOverTargetUnits:
            parseInt(details?.maxOverTargetUnits) ||
            (isUnitBasedService ? (normalizedGameCode === 'AOV' ? 0 : 25) : 0),
          chargeOverTarget:
            details?.chargeOverTarget !== undefined
              ? Boolean(details.chargeOverTarget)
              : isUnitBasedService && normalizedGameCode !== 'AOV',
        },
        createdAt: new Date(),
      };

      const validBoosterId =
        boosterId && Types.ObjectId.isValid(boosterId)
          ? new Types.ObjectId(boosterId)
          : undefined;

      const basePrice = Number(pricing.basePrice || pricing.base_price || 0);
      const optionFees = Number(pricing.optionFees || pricing.option_fees || pricing.addons_cost || 0);
      const listedPrice = Number(pricing.listed_price || pricing.original_price || (basePrice + optionFees) || totalAmount);
      const discountAmount = Number(pricing.discount_amount || 0);
      let serviceFee = Number(pricing.service_fee || 0);

      // Phân bổ tài chính và nguồn tài trợ Voucher
      const rawCoupon = String(pricing.coupon_code || body.coupon_applied || '').trim().toUpperCase();
      let fundingSource: 'PLATFORM' | 'BOOSTER' | 'SHARED' | null = pricing.funding_source || null;
      let platformSubsidy = Number(pricing.platform_subsidy || 0);
      let boosterDiscount = Number(pricing.booster_discount || 0);
      let boosterEarnings = 0;

      if (discountAmount > 0 || rawCoupon) {
        if (!fundingSource) {
          if (rawCoupon.startsWith('LRV-')) {
            fundingSource = 'PLATFORM';
          } else if (pricing.is_booster_coupon || body.is_booster_coupon) {
            fundingSource = 'BOOSTER';
          } else {
            fundingSource = 'PLATFORM'; // Mặc định voucher hệ thống do Sàn tài trợ
          }
        }

        if (fundingSource === 'PLATFORM') {
          platformSubsidy = discountAmount;
          boosterDiscount = 0;
          // Sàn tài trợ 100% -> Thu nhập Booster được bảo toàn nguyên vẹn theo giá niêm yết!
          boosterEarnings = listedPrice > 0 ? listedPrice : Math.max(0, totalAmount - serviceFee + discountAmount);
        } else if (fundingSource === 'BOOSTER') {
          platformSubsidy = 0;
          boosterDiscount = discountAmount;
          // Booster tự tài trợ -> Khấu trừ vào thu nhập của Booster
          boosterEarnings = Math.max(0, (listedPrice > 0 ? listedPrice : totalAmount) - boosterDiscount);
        } else {
          // SHARED
          platformSubsidy = Number(pricing.platform_subsidy || 0);
          boosterDiscount = Number(pricing.booster_discount || Math.max(0, discountAmount - platformSubsidy));
          boosterEarnings = Math.max(0, (listedPrice > 0 ? listedPrice : totalAmount) - boosterDiscount);
        }
      } else {
        // Đơn không áp voucher
        fundingSource = null;
        platformSubsidy = 0;
        boosterDiscount = 0;
        if (serviceFee > 0) {
          boosterEarnings = Math.max(0, totalAmount - serviceFee);
        } else {
          boosterEarnings = listedPrice > 0 ? listedPrice : totalAmount;
        }
      }

      const boosterOrderValue = boosterEarnings;
      const computedFeeBase = Math.max(0, totalAmount - serviceFee) || (basePrice + optionFees);
      const resolvedPlatformFeePercent =
        typeof pricing.platform_fee_percent === 'number' && pricing.platform_fee_percent >= 0
          ? pricing.platform_fee_percent
          : computedFeeBase > 0 && serviceFee > 0
            ? Math.round((serviceFee / computedFeeBase) * 1000) / 10
            : 0;

      const newOrder = new this.orderModel({
        orderCode: customCode,
        customerId: user._id,
        boosterId: validBoosterId,
        serviceType,
        status: OrderStatus.PAID,
        pricing: {
          ...pricing,
          base_price: basePrice,
          option_fees: optionFees,
          addons_cost: optionFees,
          service_amount: basePrice + optionFees,
          service_fee: serviceFee,
          platform_fee: serviceFee,
          platform_fee_percent: resolvedPlatformFeePercent,
          original_price: listedPrice,
          listed_price: listedPrice,
          deposit_amount: amountToDeduct,
          remaining_amount: Math.max(0, totalAmount - amountToDeduct),
          discount_amount: discountAmount,
          funding_source: fundingSource,
          platform_subsidy: platformSubsidy,
          booster_discount: boosterDiscount,
          booster_order_value: boosterOrderValue,
          booster_earnings: boosterEarnings,
          settlement_status: amountToDeduct >= totalAmount ? SettlementStatus.SETTLED : SettlementStatus.DEPOSIT_HELD,
        },
        payment: {
          is_locked: true,
          deposit_paid: true,
          final_paid: amountToDeduct >= totalAmount,
          booster_received_pending: false,
        },
        snapshot: orderSnapshot,
        details,
        options,
        timeline: [
          {
            status: OrderStatus.PAID,
            timestamp: new Date(),
            actor: user._id,
            note: 'Khách hàng thanh toán đặt cọc đơn hàng thành công qua Escrow Hold',
          },
        ],
      });

      await newOrder.save({ session });

      if (pricing.coupon_code && String(pricing.coupon_code).toUpperCase().startsWith('LRV-')) {
        await this.loyaltyService.markVoucherUsed(
          userId,
          pricing.coupon_code,
          newOrder._id as Types.ObjectId,
          session,
        );
      }

      user.wallet_balance -= amountToDeduct;
      await user.save({ session });

      await this.transactionModel.create(
        [
          {
            userId: user._id,
            orderId: newOrder._id,
            type: TransactionType.PAYMENT_HOLD,
            amount: -amountToDeduct,
            balanceAfter: user.wallet_balance,
            status: TransactionStatus.SUCCESS,
            description: amountToDeduct >= totalAmount
              ? `Thanh toán trọn gói đơn hàng #${newOrder.orderCode || newOrder._id.toString().slice(-6)} (100% Escrow)`
              : `Đặt cọc đơn hàng #${newOrder.orderCode || newOrder._id.toString().slice(-6)} (${orderSnapshot.depositPercent}% Escrow)`,
            metadata: {
              depositPercent: orderSnapshot.depositPercent,
              depositAmount: amountToDeduct,
              remainingAmount: Math.max(0, totalAmount - amountToDeduct),
              totalAmount,
            },
          },
        ],
        { session },
      );

      await session.commitTransaction();

      // Gửi thông báo In-App + Realtime cho cả Booster & Customer khi có đơn mới cần cày
      const orderCodeDisplay = newOrder.orderCode || newOrder._id.toString().slice(-6).toUpperCase();
      const gameCodeUpper = (orderSnapshot.gameCode || 'LOL').toUpperCase();
      const gameNameMap: Record<string, string> = {
        LOL: 'LMHT',
        AOV: 'Liên Quân Mobile',
        LIENQUAN: 'Liên Quân Mobile',
        VALORANT: 'Valorant',
        TFT: 'ĐTCL',
        CS2: 'CS2',
      };
      const gameDisplay = gameNameMap[gameCodeUpper] || gameCodeUpper;
      const routeText =
        details?.current_rank && details?.desired_rank
          ? ` (${details.current_rank} → ${details.desired_rank})`
          : '';

      // 1. Gửi Email thông báo đặt đơn thành công cho KHÁCH HÀNG (Customer)
      if (user.email) {
        this.mailService
          .sendCustomerOrderSuccessNotification({
            customerEmail: user.email,
            customerName: user.username || 'Quý khách',
            orderId: newOrder._id.toString(),
            orderCode: orderCodeDisplay,
            gameName: gameDisplay,
            serviceName: (serviceType || '').replace(/_/g, ' ').replace(/-/g, ' ').toUpperCase(),
            routeText,
            totalPrice: totalAmount,
          })
          .catch((err) => {
            this.logger.warn(`Không thể gửi email xác nhận đặt đơn cho khách ${user.email}: ${err?.message}`);
          });
      }

      if (validBoosterId) {
        this.userModel
          .findById(validBoosterId)
          .select('username email')
          .lean()
          .then(async (booster) => {
            if (booster?.email) {
              this.mailService.sendNewOrderNotification(
                booster.email,
                booster.username,
                newOrder._id.toString(),
                serviceType,
                newOrder.pricing.booster_earnings || 0,
              );
            }

            // 1. Thông báo cho Booster được chỉ định / ghép
            await this.notificationsService.notifyUser({
              userId: validBoosterId,
              title: 'Bạn có đơn hàng mới cần cày!',
              message: `Khách hàng @${user.username} vừa đặt đơn #${orderCodeDisplay} - ${gameDisplay}${routeText}. Vào Sàn Việc Làm để xác nhận nhận đơn ngay!`,
              type: 'ORDER_UPDATE',
              variant: 'info',
              link: '/booster/jobs',
            });
            this.chatGateway.broadcastBoosterJobsUpdated(validBoosterId.toString());

            // 2. Thông báo xác nhận cho Customer
            await this.notificationsService.notifyUser({
              userId: user._id,
              title: 'Đặt đơn cày thuê thành công!',
              message: `Đơn hàng #${orderCodeDisplay} - ${gameDisplay}${routeText} đã được gửi tới Booster @${booster?.username || 'Booster'} và đang chờ xác nhận nhận đơn.`,
              type: 'ORDER_UPDATE',
              variant: 'success',
              link: `/orders/${newOrder._id}`,
            });
          })
          .catch(() => {});
      } else {
        // Đơn công khai lên Sàn việc làm: thông báo cho Customer và các Booster sẵn sàng nhận tựa game này
        this.notificationsService
          .notifyUser({
            userId: user._id,
            title: 'Đặt đơn cày thuê thành công!',
            message: `Đơn hàng #${orderCodeDisplay} - ${gameDisplay}${routeText} đã được đưa lên Sàn Việc Làm. Hệ thống sẽ báo ngay khi có Booster nhận đơn!`,
            type: 'ORDER_UPDATE',
            variant: 'success',
            link: `/orders/${newOrder._id}`,
          })
          .catch(() => {});

        this.userModel
          .find({
            role: UserRole.BOOSTER,
            _id: { $ne: user._id },
            'booster_info.isReady': { $ne: false },
          })
          .select('_id booster_info.service_settings.selectedGames')
          .lean()
          .then(async (boosters) => {
            const normTarget = gameCodeUpper === 'LMHT' ? 'LOL' : gameCodeUpper === 'LIENQUAN' ? 'AOV' : gameCodeUpper;
            const eligibleIds = boosters
              .filter((b: any) => {
                const selected: string[] = b.booster_info?.service_settings?.selectedGames || [];
                if (!Array.isArray(selected) || selected.length === 0) return true;
                return selected.some((g: any) => {
                  const c = (typeof g === 'string' ? g : g?.gameCode || '').toUpperCase().trim();
                  const nc = c === 'LMHT' ? 'LOL' : c === 'LIENQUAN' ? 'AOV' : c;
                  return nc === normTarget;
                });
              })
              .map((b: any) => b._id);

            if (eligibleIds.length > 0) {
              await this.notificationsService.notifyUsers(eligibleIds, {
                title: 'Có đơn hàng mới đang chờ nhận!',
                message: `Đơn #${orderCodeDisplay} - ${gameDisplay}${routeText} đang chờ trên Sàn Việc Làm. Vào nhận đơn ngay!`,
                type: 'ORDER_UPDATE',
                variant: 'info',
                link: '/booster/jobs',
              });
            }
            this.chatGateway.broadcastBoosterJobsUpdated();
          })
          .catch(() => {});
      }

      // Bắn thông báo đơn mới về Discord Admin
      this.discordService.notifyNewOrder({
        orderCode: orderCodeDisplay,
        customerName: user.username,
        game: gameDisplay,
        serviceName: serviceType + routeText,
        totalAmount,
        depositAmount: amountToDeduct,
      }).catch(() => {});

      return {
        success: true,
        message: 'Đặt đơn hàng thành công!',
        order: newOrder,
      };
    } catch (error) {
      await session.abortTransaction();
      throw error;
    } finally {
      session.endSession();
    }
  }

  async listCustomerOrders(userId: string) {
    const orders = await this.orderModel
      .find({ customerId: new Types.ObjectId(userId) })
      .populate('boosterId', 'username profile')
      .sort({ createdAt: -1 })
      .lean();

    return { success: true, orders };
  }

  async getOrderDetails(orderId: string, userId: string, userRole?: string) {
    let filter: any;
    if (Types.ObjectId.isValid(orderId)) {
      filter = { $or: [{ _id: new Types.ObjectId(orderId) }, { orderCode: orderId }] };
    } else {
      filter = { orderCode: orderId.trim().toUpperCase() };
    }

    const order = await this.orderModel
      .findOne(filter)
      .populate('customerId', 'username profile email')
      .populate('boosterId', 'username profile email phoneNumber booster_info')
      .lean();

    if (!order) throw new NotFoundException('Không tìm thấy đơn hàng');

    const customerIdStr = (order.customerId as any)?._id?.toString() || order.customerId?.toString();
    const boosterIdStr = (order.boosterId as any)?._id?.toString() || order.boosterId?.toString();
    const uid = userId?.toString();

    const isCustomer = Boolean(customerIdStr && uid && customerIdStr === uid);
    const isBooster = Boolean(boosterIdStr && uid && boosterIdStr === uid);
    const isAdmin = userRole === UserRole.ADMIN || userRole === UserRole.STAFF;

    // KIỂM TRA PHÂN QUYỀN TRUY CẬP (ACCESS CONTROL):
    if (!isCustomer && !isBooster && !isAdmin) {
      // Nếu là đơn hàng ở trạng thái mở trong Chợ đơn hàng (chưa có booster nhận) và user là BOOSTER
      const isAvailableInMarket = !boosterIdStr && ['PAID', 'PENDING_CONFIRM'].includes(order.status);
      if (isAvailableInMarket && userRole === UserRole.BOOSTER) {
        // Booster vãng lai xem đơn trong chợ: Ẩn thông tin tài khoản đăng nhập
        if (order.details?.account_credentials) {
          order.details.account_credentials = {
            ...order.details.account_credentials,
            password: '******',
          };
        }
        if (order.details?.account_info) {
          order.details.account_info = {
            ...order.details.account_info,
            password: '******',
          };
        }
      } else {
        throw new ForbiddenException(
          'Bạn không có quyền truy cập đơn hàng này. Đơn hàng này thuộc về Khách hàng và Booster khác!'
        );
      }
    }

    let boosterProfile = null;
    if (order.boosterId && (order.boosterId as any)._id) {
      boosterProfile = await this.boosterProfileModel
        .findOne({ userId: (order.boosterId as any)._id })
        .lean();
    }

    return { 
      success: true, 
      order, 
      boosterProfile,
      viewerPermissions: {
        isCustomer,
        isBooster,
        isAdmin,
      }
    };
  }

  async cancelOrder(orderId: string, userId: string, reason?: string) {
    let filter: any;
    if (Types.ObjectId.isValid(orderId)) {
      filter = { $or: [{ _id: new Types.ObjectId(orderId) }, { orderCode: orderId }] };
    } else {
      filter = { orderCode: orderId.trim().toUpperCase() };
    }

    const order = await this.orderModel.findOne(filter);
    if (!order) throw new NotFoundException('Không tìm thấy đơn hàng');

    if (order.customerId.toString() !== userId) {
      throw new ForbiddenException('Bạn không có quyền hủy đơn hàng này');
    }

    // Xác định xem đơn có đang bị Booster báo sự cố trước khi cày trận nào hay không
    const boosterIdStr = (order.boosterId as any)?._id?.toString() || order.boosterId?.toString();
    const lastDisputeEntry = Array.isArray(order.timeline)
      ? [...order.timeline].reverse().find((t: any) => t.status === OrderStatus.DISPUTED)
      : null;
    const disputeOpenedByBooster =
      order.dispute?.openedByRole === 'BOOSTER' ||
      (boosterIdStr && order.dispute?.openedBy?.toString() === boosterIdStr) ||
      (boosterIdStr && lastDisputeEntry?.actor?.toString() === boosterIdStr);
    const hasPlayedAnyMatch = Array.isArray(order.match_history) && order.match_history.length > 0;
    const wasCompletedOrPaidToBooster =
      order.dispute?.previousStatus === OrderStatus.COMPLETED ||
      Boolean(order.payment?.booster_released) ||
      Boolean(order.payment?.booster_received_pending);

    const canCancelDuringBoosterDispute =
      order.status === OrderStatus.DISPUTED &&
      disputeOpenedByBooster &&
      !hasPlayedAnyMatch &&
      !wasCompletedOrPaidToBooster;

    if (!['PENDING_PAYMENT', 'PAID'].includes(order.status) && !canCancelDuringBoosterDispute) {
      throw new BadRequestException(
        order.status === OrderStatus.DISPUTED
          ? 'Đơn hàng đã phát sinh trận đấu hoặc đang tranh chấp từ phía khách hàng, vui lòng chờ Admin phân xử.'
          : 'Chỉ có thể hủy đơn hàng khi chưa có Booster nhận việc',
      );
    }

    const user = await this.userModel.findById(userId);
    if (!user) throw new NotFoundException('Không tìm thấy người dùng');

    const refundAmount = Number(order.pricing?.deposit_amount ?? order.pricing?.total_amount ?? 0);
    const shouldRefund =
      refundAmount > 0 &&
      (order.status === OrderStatus.PAID || canCancelDuringBoosterDispute);

    // Hoàn lại tiền vào ví khách hàng
    if (shouldRefund) {
      user.wallet_balance = (user.wallet_balance || 0) + refundAmount;
      await user.save();

      await this.transactionModel.create({
        userId: user._id,
        orderId: order._id,
        type: TransactionType.REFUND,
        amount: refundAmount,
        balanceAfter: user.wallet_balance,
        status: TransactionStatus.SUCCESS,
        description: canCancelDuringBoosterDispute
          ? `Hoàn tiền 100% đơn hàng #${order.orderCode || order._id.toString().slice(-6)} do khách hủy khi Booster báo sự cố tài khoản (chưa cày)`
          : `Hoàn tiền 100% đơn hàng ${order.orderCode || order._id} do khách hủy trước khi nhận việc`,
        metadata: {
          orderId: order._id,
          orderCode: order.orderCode,
          reason: reason || 'Khách hàng tự hủy đơn',
        },
      });
    }

    order.status = OrderStatus.CANCELLED;
    if (order.pricing) {
      order.pricing.settlement_status = SettlementStatus.REFUNDED;
    }
    if (canCancelDuringBoosterDispute && order.dispute) {
      order.dispute.status = 'RESOLVED';
      order.dispute.adminNote =
        (order.dispute.adminNote ? order.dispute.adminNote + ' | ' : '') +
        'Khách hàng chủ động hủy đơn & nhận hoàn tiền 100% (đơn chưa cày trận nào)';
    }
    if (!order.timeline) order.timeline = [];
    order.timeline.push({
      status: OrderStatus.CANCELLED,
      timestamp: new Date(),
      actor: new Types.ObjectId(userId),
      note: canCancelDuringBoosterDispute
        ? `Khách hàng chủ động hủy đơn sau báo cáo sự cố tài khoản từ Booster${reason ? `: ${reason}` : ''} — Đã hoàn 100% tiền về ví.`
        : reason
          ? `Khách hàng hủy đơn: ${reason}`
          : 'Khách hàng đã hủy đơn và nhận lại 100% tiền thanh toán vào ví',
    });

    await order.save();

    if (canCancelDuringBoosterDispute && order.boosterId) {
      const orderCodeDisplay = order.orderCode || order._id.toString().slice(-6).toUpperCase();
      this.notificationsService
        .notifyUser({
          userId: order.boosterId,
          title: `Đơn #${orderCodeDisplay} đã được khách hủy`,
          message: `Khách hàng đã chủ động hủy đơn hàng #${orderCodeDisplay} sau báo cáo sự cố tài khoản của bạn. Khiếu nại đã được đóng tự động.`,
          type: 'ORDER_UPDATE',
          variant: 'info',
          link: `/orders/${order._id}`,
        })
        .catch(() => {});
    }

    return {
      success: true,
      message: 'Hủy đơn hàng thành công. 100% số tiền đã thanh toán đã được hoàn về ví của bạn.',
      balance: user.wallet_balance,
    };
  }

  async updateOrderAccount(orderId: string, userId: string, accountData: any) {
    let filter: any;
    if (Types.ObjectId.isValid(orderId)) {
      filter = { $or: [{ _id: new Types.ObjectId(orderId) }, { orderCode: orderId }] };
    } else {
      filter = { orderCode: orderId.trim().toUpperCase() };
    }

    const order = await this.orderModel.findOne(filter);
    if (!order) throw new NotFoundException('Không tìm thấy đơn hàng');

    if (order.customerId.toString() !== userId) {
      throw new ForbiddenException('Bạn không có quyền sửa thông tin đơn hàng này');
    }

    // Cho phép cập nhật tài khoản khi đơn chưa nhận (PENDING_PAYMENT/PAID),
    // khi đơn mới được nhận nhưng chưa bắt đầu cày (APPROVED),
    // hoặc khi đơn đang DISPUTED (ví dụ: Booster báo sai mật khẩu / 2FA)
    const canEditAccount = ['PENDING_PAYMENT', 'PAID', 'APPROVED', 'DISPUTED'].includes(order.status);
    if (!canEditAccount) {
      throw new BadRequestException('Không thể cập nhật thông tin tài khoản ở trạng thái hiện tại của đơn hàng');
    }

    order.details = order.details || {};
    order.details.account_info = {
      platform: accountData.platform || order.details.account_info?.platform || 'Riot',
      username: accountData.username !== undefined ? accountData.username : order.details.account_info?.username,
      password: accountData.password !== undefined ? accountData.password : order.details.account_info?.password,
    };
    if (accountData.server) order.details.server = accountData.server;
    if (accountData.note !== undefined) order.details.note = accountData.note;

    const isDuringDispute = order.status === OrderStatus.DISPUTED;
    if (isDuringDispute && order.dispute) {
      order.dispute.customerUpdatedAccountAt = new Date();
      order.markModified('dispute');
    }

    if (!order.timeline) order.timeline = [];
    if (isDuringDispute || order.status === OrderStatus.APPROVED) {
      order.timeline.push({
        status: order.status,
        timestamp: new Date(),
        actor: new Types.ObjectId(userId),
        note: isDuringDispute
          ? 'Khách hàng đã cập nhật lại thông tin Tài khoản / Mật khẩu game mới để Booster kiểm tra đăng nhập.'
          : 'Khách hàng đã cập nhật lại thông tin tài khoản game.',
      });
    }

    order.markModified('details');
    await order.save();

    // Thông báo ngay cho Booster khi khách vừa cập nhật lại tài khoản trong lúc đơn đang gặp sự cố
    if (isDuringDispute && order.boosterId) {
      const orderCodeDisplay = order.orderCode || order._id.toString().slice(-6).toUpperCase();
      this.notificationsService
        .notifyUser({
          userId: order.boosterId,
          title: `Khách đã cập nhật lại tài khoản - Đơn #${orderCodeDisplay}`,
          message: `Khách hàng vừa cập nhật lại Tài khoản / Mật khẩu mới cho đơn #${orderCodeDisplay}. Vui lòng kiểm tra đăng nhập và bấm "Rút báo cáo & Tiếp tục cày" nếu đã vào game thành công!`,
          type: 'ORDER_UPDATE',
          variant: 'success',
          link: `/orders/${order._id}`,
        })
        .catch(() => {});
    }

    return {
      success: true,
      message: isDuringDispute
        ? 'Đã cập nhật tài khoản mới và gửi thông báo cho Booster kiểm tra!'
        : 'Cập nhật thông tin tài khoản game thành công!',
      account_info: order.details.account_info,
      customerUpdatedAccountAt: order.dispute?.customerUpdatedAccountAt || null,
    };
  }

  async confirmOrder(orderId: string, boosterId: string) {
    const order = await this.orderModel.findById(orderId);
    if (!order) throw new NotFoundException('Không tìm thấy đơn hàng');

    if (order.status !== OrderStatus.PAID) {
      throw new BadRequestException('Đơn hàng này không ở trạng thái chờ nhận');
    }

    if (order.boosterId && order.boosterId.toString() !== boosterId) {
      throw new BadRequestException('Đơn hàng này đã được chỉ định hoặc đã có Booster khác nhận');
    }

    const boosterUser = await this.userModel.findById(boosterId).lean();
    if (boosterUser?.debt_info?.is_in_debt || (boosterUser?.wallet_balance ?? 0) < 0) {
      const debtDisplay = Math.abs(Math.min(0, boosterUser?.wallet_balance ?? 0)).toLocaleString('vi-VN');
      throw new BadRequestException(
        `Tài khoản Booster đang có khoản công nợ chưa thanh toán (${debtDisplay} đ). Vui lòng nạp tiền tất toán công nợ để tiếp tục nhận đơn mới.`,
      );
    }

    // Nếu nhận đơn công khai, kiểm tra Booster có đang bật dịch vụ này hay không
    if (!order.boosterId) {
      const serviceSettings = boosterUser?.booster_info?.service_settings || {};
      const customServices: any[] = Array.isArray(serviceSettings.customServices)
        ? serviceSettings.customServices
        : [];
      const selectedGames: string[] = Array.isArray(serviceSettings.selectedGames)
        ? serviceSettings.selectedGames.map((g: any) => {
            const c = (typeof g === 'string' ? g : g.gameCode || '').toUpperCase().trim();
            return (c === 'LMHT' || c === 'LOL') ? 'LOL' : c;
          })
        : [];

      const normalizeService = (t?: string) => (t || '').toLowerCase().trim().replace(/[\s_-]+/g, '');
      const normalizeGame = (c?: string) => {
        const code = (c || '').toUpperCase().trim();
        return (code === 'LMHT' || code === 'LOL') ? 'LOL' : code;
      };

      const jobGame = normalizeGame(order.snapshot?.gameCode || order.details?.game || 'LOL');
      const jobService = normalizeService(order.serviceType || order.snapshot?.serviceSlug || '');

      if (selectedGames.length > 0 && !selectedGames.includes(jobGame)) {
        throw new BadRequestException('Bạn chưa đăng ký tựa game này trong mục Quản lý Dịch vụ.');
      }

      if (customServices.length > 0) {
        const gameServices = customServices.filter(
          (s: any) => normalizeGame(s.gameCode) === jobGame,
        );
        const matchingActiveService = gameServices.find((s: any) => {
          if (s.isActive === false) return false;
          const sType = normalizeService(s.serviceType || s.slug || s.name || s.id);
          return sType === jobService || jobService.includes(sType) || sType.includes(jobService);
        });
        if (!matchingActiveService) {
          throw new BadRequestException(
            'Dịch vụ này đang bị tắt hoặc chưa được kích hoạt trong mục Quản lý Dịch vụ của bạn.',
          );
        }
      }
    }

    order.boosterId = new Types.ObjectId(boosterId);
    order.status = OrderStatus.APPROVED;
    if (!order.timeline) order.timeline = [];
    order.timeline.push({
      status: OrderStatus.APPROVED,
      timestamp: new Date(),
      actor: new Types.ObjectId(boosterId),
      note: 'Booster đã nhận đơn',
    });

    await order.save();

    // Thông báo realtime cho Customer khi Booster đã nhận đơn + đồng bộ badge số đơn chờ
    const orderCodeDisplay = order.orderCode || order._id.toString().slice(-6).toUpperCase();
    this.userModel
      .findById(boosterId)
      .select('username')
      .lean()
      .then(async (booster) => {
        await this.notificationsService.notifyUser({
          userId: order.customerId,
          title: 'Đơn hàng của bạn đã được nhận!',
          message: `Booster @${booster?.username || 'Booster'} đã xác nhận nhận đơn hàng #${orderCodeDisplay} của bạn và sẽ sớm tiến hành cày.`,
          type: 'ORDER_UPDATE',
          variant: 'success',
          link: `/orders/${order._id}`,
        });
      })
      .catch(() => {});
    this.chatGateway.broadcastBoosterJobsUpdated();

    return { success: true, message: 'Nhận đơn thành công!', order };
  }

  async respondOrder(orderId: string, boosterId: string, action: 'approve' | 'reject', reason?: string) {
    if (action === 'approve') {
      return this.confirmOrder(orderId, boosterId);
    }

    if (action === 'reject') {
      const order = await this.orderModel.findById(orderId);
      if (!order) throw new NotFoundException('Không tìm thấy đơn hàng');
      if (order.boosterId && order.boosterId.toString() === boosterId) {
        await this.orderModel.findByIdAndUpdate(orderId, {
          $unset: { boosterId: 1 },
          $set: { status: OrderStatus.PAID },
          $push: {
            timeline: {
              status: OrderStatus.PAID,
              timestamp: new Date(),
              actor: new Types.ObjectId(boosterId),
              note: `Booster từ chối nhận đơn (Lý do: ${reason || 'Bận việc cá nhân'}). Đơn được tự động chuyển giao về Sàn việc làm công khai để các Booster khác tiếp nhận.`,
            },
          },
        });
      }
      return { 
        success: true, 
        message: 'Đã từ chối đơn hàng thành công. Đơn đã được tự động chuyển giao lên Sàn việc làm công khai cho các Booster khác tiếp nhận!' 
      };
    }

    throw new BadRequestException('Hành động không hợp lệ');
  }

  async handoverOrder(orderId: string, boosterId: string, reason: string, currentProgress?: string) {
    const order = await this.orderModel.findOne({
      _id: orderId,
      boosterId: new Types.ObjectId(boosterId),
    });
    if (!order) throw new NotFoundException('Không tìm thấy đơn hàng đang thực hiện');

    if (!['APPROVED', 'IN_PROGRESS'].includes(order.status)) {
      throw new BadRequestException('Chỉ có thể chuyển giao đơn hàng khi đang trong tiến trình nhận cày');
    }

    // Chuyển giao đơn: gỡ boosterId hiện tại, đưa đơn trở lại Sàn việc làm với ghi chú tiến độ
    order.boosterId = undefined;
    order.status = OrderStatus.PAID; // Chuyển về trạng thái chờ Booster mới
    if (!order.timeline) order.timeline = [];
    order.timeline.push({
      status: OrderStatus.PAID,
      timestamp: new Date(),
      actor: new Types.ObjectId(boosterId),
      note: `Booster yêu cầu bàn giao lại đơn (Lý do: ${reason}). Tiến độ hiện tại: ${currentProgress || 'Giữ nguyên'}. Đơn đã được chuyển giao lên Sàn để Booster khác cày tiếp.`,
    });

    await order.save();

    return {
      success: true,
      message: 'Đã bàn giao đơn hàng thành công! Đơn đã được đưa trở lại Sàn việc làm cho Booster khác nhận tiếp.',
      order,
    };
  }

  async updateOrderStatus(orderId: string, boosterId: string, status: OrderStatus, userRole?: string) {
    let filter: any;
    if (Types.ObjectId.isValid(orderId)) {
      filter = { $or: [{ _id: new Types.ObjectId(orderId) }, { orderCode: orderId }] };
    } else {
      filter = { orderCode: orderId.trim().toUpperCase() };
    }

    const order = await this.orderModel.findOne(filter);
    if (!order) throw new NotFoundException('Không tìm thấy đơn hàng');

    const assignedBoosterId = order.boosterId?._id?.toString() || order.boosterId?.toString();
    const isAdmin = userRole === UserRole.ADMIN || userRole === UserRole.STAFF;
    if (!isAdmin && (!assignedBoosterId || assignedBoosterId !== boosterId.toString())) {
      throw new ForbiddenException('Bạn không phải là Booster phụ trách đơn hàng này');
    }

    order.status = status;
    if (!order.timeline) order.timeline = [];
    order.timeline.push({
      status,
      timestamp: new Date(),
      actor: new Types.ObjectId(boosterId),
      note: `Booster chuyển trạng thái sang ${status}`,
    });

    await order.save();
    return { success: true, order };
  }

  async completeOrder(orderId: string, boosterId: string, resultData?: any, userRole?: string) {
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

      const assignedBoosterId = order.boosterId?._id?.toString() || order.boosterId?.toString();
      const isAdmin = userRole === UserRole.ADMIN || userRole === UserRole.STAFF;
      if (!isAdmin && (!assignedBoosterId || assignedBoosterId !== boosterId.toString())) {
        throw new ForbiddenException('Bạn không phải là Booster phụ trách đơn hàng này');
      }

      if (order.status !== OrderStatus.IN_PROGRESS && order.status !== OrderStatus.APPROVED) {
        throw new BadRequestException('Đơn hàng chưa ở trạng thái có thể báo cáo hoàn thành');
      }

      if (order.details?.booster_completion_reported && !order.payment?.final_paid) {
        throw new BadRequestException(
          'Bạn đã gửi báo cáo hoàn thành trước đó. Vui lòng chờ Khách hàng thanh toán nốt phần còn lại.'
        );
      }

      let actualTotal = order.pricing.total_amount;
      let escrowRefundAmount = 0;
      let boosterPenaltyAmount = 0;

      // 1. Áp dụng Pricing Engine tính toán Settlement chính xác theo Snapshot
      if (order.snapshot) {
        const rawReportedLp =
          resultData?.actualLP !== undefined
            ? parseInt(resultData.actualLP)
            : parseInt(order.details?.current_lp || order.details?.target_lp);

        // Chống lạm dụng cày thêm sau khi đã chạm mốc 100%:
        // Chỉ cho phép tính tràn (Single-Match Spillover) của ĐÚNG trận đầu tiên đẩy tiến độ từ < target lên >= target (và chặn trần tối đa maxOverTargetUnits).
        let effectiveSettledLp = rawReportedLp;
        const initialSnapLp = Number(order.snapshot.initialState?.lp ?? 0);
        const targetSnapLp = Number(order.snapshot.targetState?.lp ?? 0);
        const targetSnapDelta = Math.max(1, targetSnapLp - initialSnapLp);
        const historyArr = Array.isArray(order.match_history) ? order.match_history : [];

        if (
          String(order.snapshot.pricingModel || '').toUpperCase() === 'UNIT_BASED' &&
          historyArr.length > 0 &&
          targetSnapDelta > 0
        ) {
          let runningDelta = 0;
          let firstCrossedDelta: number | null = null;
          for (const m of historyArr) {
            const lpDelta = Number((m as any)?.lp_change) || 0;
            runningDelta += lpDelta;
            if (firstCrossedDelta === null && runningDelta >= targetSnapDelta) {
              firstCrossedDelta = runningDelta;
            }
          }
          if (firstCrossedDelta !== null && runningDelta > firstCrossedDelta) {
            // Booster đã cố tình đánh thêm trận sau khi chạm mốc 100% -> khóa tối đa tại trận chốt đầu tiên
            effectiveSettledLp = initialSnapLp + Math.min(runningDelta, firstCrossedDelta);
          }
        }

        const actualState = {
          rankId: resultData?.actualRank || order.details?.current_rank,
          lp: effectiveSettledLp,
          reportedAt: new Date(),
          note: resultData?.note,
        };

        const settlement = this.pricingEngine.calculateSettlement({
          snapshot: order.snapshot,
          actualState,
          customerApprovedOverTarget: Boolean(
            order.snapshot.overTargetPolicySnapshot?.allowOverTarget ?? order.details?.allowOverTarget
          ),
        });

        order.snapshot.actualState = actualState;
        order.snapshot.actualAmount = settlement.actualAmount;
        order.snapshot.actualBoosterEarnings = settlement.actualBoosterEarnings;
        order.snapshot.actualPlatformFee = settlement.actualPlatformFee;
        order.snapshot.refundAmount = settlement.refundAmount;
        order.snapshot.additionalPayment = settlement.additionalPayment;
        order.snapshot.boosterPenaltyAmount = settlement.boosterPenaltyAmount || 0;
        order.markModified('snapshot');

        escrowRefundAmount = settlement.refundAmount || 0;
        boosterPenaltyAmount = settlement.boosterPenaltyAmount || 0;

        order.pricing.final_amount = settlement.actualAmount;
        order.pricing.remaining_amount = settlement.additionalPayment;
        if (typeof settlement.actualPlatformFee === 'number' && (order.snapshot.platformFeePercent || 0) > 0) {
          order.pricing.service_fee = settlement.actualPlatformFee;
          order.pricing.platform_fee = settlement.actualPlatformFee;
        }
        order.pricing.settlement_status = settlement.settlementStatus;
        actualTotal = settlement.actualAmount;
      } else if (order.serviceType === 'NET_WINS' && order.details) {
        // Fallback tương thích ngược
        const { start_lp, current_lp, target_lp, unit_price_per_lp, calc_mode } = order.details;
        let actualBasePrice = order.pricing.base_price;

        if (calc_mode === 'BY_LP' || calc_mode === 'BY_RR') {
          const start = parseInt(start_lp) || 0;
          const current = parseInt(current_lp) || 0;
          const target = parseInt(target_lp) || start;
          const delta = current - start;
          const gained = Math.max(0, delta);
          const unitPrice = Number(unit_price_per_lp) || 0;
          actualBasePrice = gained * unitPrice;

          if (delta < 0 && unitPrice > 0) {
            const targetDelta = Math.max(1, target - start);
            const maxPenaltyCap = Math.round(order.pricing.base_price || targetDelta * unitPrice);
            boosterPenaltyAmount = Math.min(maxPenaltyCap, Math.round(Math.abs(delta) * unitPrice));
          }
        }

        const originalBase = order.pricing.base_price;
        const originalTotal = order.pricing.total_amount;
        if (originalBase > 0) {
          actualTotal = Math.round((actualBasePrice / originalBase) * originalTotal);
        }

        order.pricing.final_amount = actualTotal;
        const paid = order.pricing.deposit_amount;
        const diff = actualTotal - paid;

        if (diff > 0) {
          order.pricing.remaining_amount = diff;
          order.pricing.settlement_status = SettlementStatus.CUSTOMER_OWES;
          order.payment.final_paid = false;
        } else if (diff < 0) {
          order.pricing.remaining_amount = 0;
          order.pricing.settlement_status = SettlementStatus.REFUND_NEEDED;
          escrowRefundAmount = Math.min(paid, Math.abs(diff));
        } else {
          order.pricing.remaining_amount = 0;
          order.pricing.settlement_status = SettlementStatus.SETTLED;
          order.payment.final_paid = true;
        }
      }

      // Thu nhập thực tế của Booster (tính theo giá trị thực tế sau quyết toán, hỗ trợ cả cày thiếu lẫn vượt RR trong trần)
      const baseBoosterValue = Number(order.pricing.booster_order_value)
        || (order.pricing.service_fee > 0 ? Math.max(0, order.pricing.total_amount - order.pricing.service_fee) : 0)
        || (order.pricing.total_amount > 0 ? Math.round(order.pricing.total_amount / 1.02) : 0)
        || order.pricing.booster_earnings
        || actualTotal;

      let boosterEarnings = baseBoosterValue;
      if (typeof order.snapshot?.actualBoosterEarnings === 'number' && order.snapshot.pricingModel === 'UNIT_BASED') {
        const boosterDisc = Number(order.pricing.booster_discount || 0);
        boosterEarnings = Math.max(0, order.snapshot.actualBoosterEarnings - boosterDisc);
      } else if (order.pricing.total_amount > 0 && actualTotal !== order.pricing.total_amount) {
        boosterEarnings = Math.round((actualTotal / order.pricing.total_amount) * baseBoosterValue);
      }
      order.pricing.booster_earnings = boosterEarnings;

      const orderCodeDisplay = order.orderCode || order._id.toString().slice(-6).toUpperCase();
      let boosterDebtTriggered = false;
      let boosterBalanceAfterPenalty = 0;
      let boosterBanDeadline: Date | undefined;

      // Xử lý tự động hoàn tiền cọc Escrow và bồi thường tụt điểm từ Booster (Mô hình B)
      const customerForSettlement =
        escrowRefundAmount > 0 || boosterPenaltyAmount > 0
          ? await this.userModel.findById(order.customerId).session(session)
          : null;

      if (escrowRefundAmount > 0 && customerForSettlement) {
        customerForSettlement.wallet_balance += escrowRefundAmount;
        await customerForSettlement.save({ session });

        await this.transactionModel.create(
          [
            {
              userId: customerForSettlement._id,
              orderId: order._id,
              type: TransactionType.REFUND,
              amount: escrowRefundAmount,
              balanceAfter: customerForSettlement.wallet_balance,
              status: TransactionStatus.SUCCESS,
              description: `Hoàn tiền cọc Escrow đơn cày thuê #${orderCodeDisplay}`,
            },
          ],
          { session },
        );
      }

      if (boosterPenaltyAmount > 0 && order.boosterId) {
        const boosterDoc = await this.userModel.findById(order.boosterId).session(session);
        if (boosterDoc) {
          boosterDoc.wallet_balance -= boosterPenaltyAmount;
          boosterBalanceAfterPenalty = boosterDoc.wallet_balance;

          if (boosterDoc.wallet_balance < 0) {
            boosterDebtTriggered = true;
            boosterDoc.debt_info = boosterDoc.debt_info || { is_in_debt: false, reminder_count: 0 };
            const sevenDaysFromNow = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
            if (!boosterDoc.debt_info.is_in_debt || !boosterDoc.debt_info.ban_deadline) {
              boosterDoc.debt_info.reminder_count = 0;
              boosterDoc.debt_info.ban_deadline = sevenDaysFromNow;
            }
            boosterDoc.debt_info.is_in_debt = true;
            boosterBanDeadline = boosterDoc.debt_info.ban_deadline;
            boosterDoc.markModified('debt_info');
          }
          await boosterDoc.save({ session });

          await this.transactionModel.create(
            [
              {
                userId: boosterDoc._id,
                orderId: order._id,
                type: TransactionType.DISPUTE_PENALTY,
                amount: -boosterPenaltyAmount,
                balanceAfter: boosterDoc.wallet_balance,
                status: TransactionStatus.SUCCESS,
                description: `Bồi thường cày tụt điểm đơn #${orderCodeDisplay}`,
                metadata: {
                  orderCode: orderCodeDisplay,
                  boosterPenaltyAmount,
                  isNegativeProgressPenalty: true,
                },
              },
            ],
            { session },
          );
        }

        if (customerForSettlement) {
          customerForSettlement.wallet_balance += boosterPenaltyAmount;
          await customerForSettlement.save({ session });

          await this.transactionModel.create(
            [
              {
                userId: customerForSettlement._id,
                orderId: order._id,
                type: TransactionType.REFUND,
                amount: boosterPenaltyAmount,
                balanceAfter: customerForSettlement.wallet_balance,
                status: TransactionStatus.SUCCESS,
                description: `Nhận bồi thường cày tụt điểm từ Booster đơn #${orderCodeDisplay}`,
                metadata: {
                  orderCode: orderCodeDisplay,
                  boosterPenaltyAmount,
                  isNegativeProgressCompensation: true,
                },
              },
            ],
            { session },
          );
        }
      }

      // Kiểm tra đã thanh toán đủ 100% theo actualTotal hay khách còn cần thanh toán thêm
      const remainingDue = Math.max(0, actualTotal - (order.pricing.deposit_amount || 0));
      const isFullyPaid = remainingDue === 0 && (Boolean(order.payment?.final_paid) || (order.pricing.deposit_amount || 0) >= actualTotal);

      if (isFullyPaid) {
        // TRƯỜNG HỢP 1: Đã thanh toán 100% -> Tạm giữ tiền công cho Booster vào pending_balance trong 24h đối soát Escrow
        const holdUntil = new Date(Date.now() + 24 * 60 * 60 * 1000);
        if (!order.payment.booster_received_pending && boosterEarnings > 0) {
          order.payment.booster_received_pending = true;
          order.payment.booster_released = false;
          order.payment.booster_hold_until = holdUntil;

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
                description: `Tạm giữ tiền công đơn #${order.orderCode || order._id.toString().slice(-6)} (Escrow 24h chờ đối soát/nghiệm thu)`,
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

        order.status = OrderStatus.COMPLETED;
        (order as any).completedAt = new Date();
        order.pricing.settlement_status = SettlementStatus.SETTLED;
        order.timeline = order.timeline || [];
        order.timeline.push({
          status: OrderStatus.COMPLETED,
          timestamp: new Date(),
          actor: new Types.ObjectId(boosterId),
          note:
            boosterPenaltyAmount > 0
              ? `Đơn hàng quyết toán ở mức tụt điểm. Hoàn 100% cọc Escrow (${escrowRefundAmount.toLocaleString('vi-VN')} đ) và trích bồi thường từ Booster (${boosterPenaltyAmount.toLocaleString('vi-VN')} đ) về ví khách hàng.`
              : `Booster báo cáo hoàn thành đơn hàng. Tiền công đang được tạm giữ 24h đối soát Escrow. Đã quyết toán: ${actualTotal.toLocaleString('vi-VN')} đ`,
        });

        await order.save({ session });

        // Cộng điểm tích lũy cho Customer khi đơn hàng hoàn thành có phát sinh giá trị thực tế (1.000đ = 1 điểm)
        if (actualTotal > 0) {
          await this.loyaltyService.awardOrderPoints(
            order.customerId.toString(),
            order._id as Types.ObjectId,
            order.orderCode || order._id.toString().slice(-6),
            actualTotal,
            session,
          );
        }
      } else {
        // TRƯỜNG HỢP 2: Khách mới đặt cọc (ví dụ 40%), còn thiếu phần còn lại (60%)
        // Ký quỹ Escrow giữ an toàn, KHÔNG giải ngân trước từ tiền túi sàn!
        const remainingAmount = Math.max(0, order.pricing.total_amount - order.pricing.deposit_amount);
        order.pricing.remaining_amount = remainingAmount;
        order.pricing.settlement_status = SettlementStatus.CUSTOMER_OWES;
        order.payment.is_locked = true;

        if (!order.details) order.details = {};
        order.details.booster_completion_reported = true;
        order.details.booster_completion_at = new Date();
        order.markModified('details');

        order.timeline = order.timeline || [];
        order.timeline.push({
          status: OrderStatus.IN_PROGRESS,
          timestamp: new Date(),
          actor: new Types.ObjectId(boosterId),
          note: `Booster đã báo cáo hoàn thành đơn hàng. Đang chờ khách hàng thanh toán số tiền còn lại (${remainingAmount.toLocaleString('vi-VN')} đ) để quyết toán hoàn tất.`,
        });

        await order.save({ session });

        // Gửi thông báo cho Customer yêu cầu thanh toán phần còn lại
        const orderCodeDisplay = order.orderCode || order._id.toString().slice(-6).toUpperCase();
        this.notificationsService
          .notifyUser({
            userId: order.customerId,
            title: `🎯 Booster đã hoàn thành đơn #${orderCodeDisplay}!`,
            message: `Booster đã hoàn thành mục tiêu cày thuê. Vui lòng thanh toán số tiền còn lại (${remainingAmount.toLocaleString('vi-VN')} đ) để hoàn tất đơn hàng và nhận tài khoản!`,
            type: 'ORDER_UPDATE',
            variant: 'info',
            link: `/orders/${order._id}`,
          })
          .catch(() => {});
      }

      await session.commitTransaction();

      // Thông báo cho Customer khi đơn hàng thực sự hoàn thành (Case 1).
      // Lưu ý: Case 2 (đang chờ khách thanh toán nốt) đã gửi thông báo riêng ở trên và chưa đổi sang COMPLETED.
      const completedCode = order.orderCode || order._id.toString().slice(-6).toUpperCase();
      if (order.status === OrderStatus.COMPLETED) {
        if (boosterPenaltyAmount > 0) {
          const totalReturned = escrowRefundAmount + boosterPenaltyAmount;
          this.notificationsService
            .notifyUser({
              userId: order.customerId,
              title: `Hoàn cọc & bồi thường tụt điểm đơn #${completedCode}`,
              message: `Đơn #${completedCode} kết thúc với tiến độ âm. Hệ thống đã tự động hoàn ${escrowRefundAmount.toLocaleString('vi-VN')} đ tiền cọc Escrow và cộng ${boosterPenaltyAmount.toLocaleString('vi-VN')} đ bồi thường từ Booster (Tổng: ${totalReturned.toLocaleString('vi-VN')} đ) vào ví của bạn.`,
              type: 'ORDER_UPDATE',
              variant: 'info',
              link: `/orders/${order._id}`,
            })
            .catch(() => {});

          if (order.boosterId) {
            const debtNotice = boosterDebtTriggered
              ? ` Số dư ví hiện âm (${boosterBalanceAfterPenalty.toLocaleString('vi-VN')} đ) — chức năng rút tiền và nhận đơn mới tạm khóa. Vui lòng nạp bù trước ${boosterBanDeadline ? boosterBanDeadline.toLocaleDateString('vi-VN') : '7 ngày tới'} để tránh bị khóa tài khoản.`
              : '';
            this.notificationsService
              .notifyUser({
                userId: order.boosterId,
                title: `Trích bồi thường tụt điểm đơn #${completedCode}`,
                message: `Đơn #${completedCode} quyết toán với tiến độ âm. Hệ thống đã trừ ${boosterPenaltyAmount.toLocaleString('vi-VN')} đ từ ví để bồi thường cho khách hàng.${debtNotice}`,
                type: 'PAYMENT',
                variant: boosterDebtTriggered ? 'error' : 'warning',
                link: `/orders/${order._id}`,
              })
              .catch(() => {});
          }
        } else {
          this.notificationsService
            .notifyUser({
              userId: order.customerId,
              title: 'Đơn hàng của bạn đã hoàn thành!',
              message: `Booster đã báo cáo hoàn thành đơn hàng #${completedCode}. Vui lòng kiểm tra kết quả và đánh giá Booster!`,
              type: 'ORDER_UPDATE',
              variant: 'success',
              link: `/orders/${order._id}`,
            })
            .catch(() => {});
        }
      }

      // Đồng bộ số đơn hoàn thành cho Booster
      try {
        if (order.boosterId) {
          const completedCount = await this.orderModel.countDocuments({
            boosterId: order.boosterId,
            status: OrderStatus.COMPLETED,
          });
          await this.userModel.collection.updateOne(
            { _id: order.boosterId },
            { $set: { 'booster_info.completed_orders': completedCount } },
          );
          await this.boosterProfileModel.updateOne(
            { userId: order.boosterId },
            { $set: { completedOrders: completedCount } },
            { upsert: true },
          );
        }
      } catch (countErr) {
        // Non-blocking
      }

      return { success: true, order };
    } catch (err) {
      await session.abortTransaction();
      throw err;
    } finally {
      session.endSession();
    }
  }

  async rateBooster(orderId: string, customerId: string, rating: { stars?: number; rating?: number; comment?: string }) {
    const order = await this.orderModel.findOne({
      _id: orderId,
      customerId: new Types.ObjectId(customerId),
    });

    if (!order) throw new NotFoundException('Không tìm thấy đơn hàng của bạn');

    // Chỉ khóa đánh giá nếu đơn đã được Admin phán quyết cuối cùng PAY_BOOSTER (tránh đánh giá 1 sao trả thù)
    const disputeResolution = String((order.dispute as any)?.resolution || '').toUpperCase();
    const disputeStatus = String((order.dispute as any)?.status || '').toUpperCase();
    const isFinalAdminPayBooster =
      disputeResolution === 'ADMIN_PAY_BOOSTER' ||
      (!disputeResolution && disputeStatus === 'REJECTED' && Boolean(order.payment?.booster_released));
    if (isFinalAdminPayBooster) {
      throw new BadRequestException(
        'Đơn hàng đã được Ban Quản Trị phân xử tranh chấp dứt điểm nên không áp dụng đánh giá.',
      );
    }

    const stars = Number(rating.stars ?? rating.rating ?? (rating as any).score) || 5;

    (order as any).rating = {
      stars,
      comment: rating.comment || '',
      createdAt: new Date(),
    };
    await order.save();

    // Recalculate booster rating
    if (order.boosterId) {
      const allRatings = await this.orderModel.aggregate([
        { $match: { boosterId: order.boosterId, status: OrderStatus.COMPLETED, 'rating.stars': { $gt: 0 } } },
        { $group: { _id: null, avgStars: { $avg: '$rating.stars' }, count: { $sum: 1 } } },
      ]);

      const completedOrdersCount = await this.orderModel.countDocuments({
        boosterId: order.boosterId,
        status: OrderStatus.COMPLETED,
      });

      if (allRatings.length > 0) {
        const avg = Math.round(allRatings[0].avgStars * 10) / 10;
        await this.userModel.collection.updateOne(
          { _id: order.boosterId },
          { $set: { 'booster_info.rating': avg, 'booster_info.completed_orders': completedOrdersCount } },
        );
        await this.boosterProfileModel.updateOne(
          { userId: order.boosterId },
          { $set: { rating: avg, completedOrders: completedOrdersCount } },
          { upsert: true },
        );
      }

      // TỰ ĐỘNG GIẢI NGÂN TIỀN CÔNG TỪ PENDING SANG VÍ KHẢ DỤNG KHI KHÁCH ĐÃ NGHIỆM THU & ĐÁNH GIÁ
      if (order.status === OrderStatus.COMPLETED && order.payment?.booster_received_pending && !order.payment?.booster_released) {
        const baseBoosterValue = Number(order.pricing?.booster_order_value)
          || Number(order.pricing?.booster_earnings)
          || (order.pricing?.service_fee > 0 ? Math.max(0, (order.pricing?.total_amount || 0) - order.pricing.service_fee) : 0)
          || (order.pricing?.total_amount || 0);

        if (baseBoosterValue > 0) {
          order.payment.booster_released = true;
          await order.save();

          const booster = await this.userModel.findById(order.boosterId);
          if (booster) {
            booster.pending_balance = Math.max(0, (booster.pending_balance || 0) - baseBoosterValue);
            booster.wallet_balance = (booster.wallet_balance || 0) + baseBoosterValue;
            await booster.save();

            await this.transactionModel.create({
              userId: booster._id,
              orderId: order._id,
              type: TransactionType.PAYMENT_RELEASE,
              amount: baseBoosterValue,
              balanceAfter: booster.wallet_balance,
              status: TransactionStatus.SUCCESS,
              description: `Giải ngân tiền công đơn hàng #${order.orderCode || order._id.toString().slice(-6)} (Khách hàng đã nghiệm thu & đánh giá)`,
              metadata: {
                boosterEarnings: baseBoosterValue,
                orderCode: order.orderCode,
                releasedVia: 'CUSTOMER_RATING',
              },
            });

            const orderCodeDisplay = order.orderCode || order._id.toString().slice(-6).toUpperCase();
            this.notificationsService.notifyUser({
              userId: order.boosterId.toString(),
              title: `🎉 Khách hàng đã đánh giá & nghiệm thu đơn #${orderCodeDisplay}`,
              message: `Khách hàng đã đánh giá ${stars} sao cho bạn. Số tiền công (${baseBoosterValue.toLocaleString('vi-VN')} đ) đã được giải phóng vào số dư khả dụng!`,
            }).catch(() => {});
          }
        }
      }
    }

    return { success: true, message: 'Đánh giá Booster thành công!' };
  }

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
      const TWENTY_FOUR_HOURS_MS = 24 * 60 * 60 * 1000;
      if (Date.now() - completedAt.getTime() > TWENTY_FOUR_HOURS_MS) {
        throw new BadRequestException(
          'Đã quá thời hạn 24 giờ khiếu nại kể từ khi đơn hàng hoàn thành. Toàn bộ số tiền đã thuộc về Booster.',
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

  async updateOrderDetails(
    orderId: string,
    userId: string,
    updateData: any,
    userRole?: string,
  ) {
    let filter: any;
    if (Types.ObjectId.isValid(orderId)) {
      filter = { $or: [{ _id: new Types.ObjectId(orderId) }, { orderCode: orderId }] };
    } else {
      filter = { orderCode: orderId.trim().toUpperCase() };
    }

    const order = await this.orderModel.findOne(filter);
    if (!order) throw new NotFoundException('Không tìm thấy đơn hàng');

    const isCustomer = String(order.customerId) === String(userId);
    const isBooster = order.boosterId && String(order.boosterId) === String(userId);
    const isAdmin = userRole === UserRole.ADMIN || userRole === UserRole.STAFF;

    if (!isCustomer && !isBooster && !isAdmin) {
      throw new ForbiddenException('Bạn không có quyền cập nhật chi tiết đơn hàng này');
    }

    const currentDetails = order.details || {};

    // BẢO VỆ TÊN INGAME: Nếu là Booster và đơn đã có Ingame, Booster KHÔNG ĐƯỢC PHÉP đổi sang account khác
    if (isBooster && !isAdmin && !isCustomer) {
      const existingIngame = (currentDetails.ingame_name || '').trim().toLowerCase();
      const newIngame = (updateData.ingame_name || '').trim().toLowerCase();
      if (existingIngame && newIngame && existingIngame !== newIngame) {
        throw new ForbiddenException('Booster không được phép thay đổi tên Ingame đã đăng ký của khách hàng');
      }
    }

    // Bảo toàn mốc khởi điểm ban đầu
    const preservedStartRank = currentDetails.start_rank || order.snapshot?.initialState?.rankLabel || currentDetails.current_rank;

    order.details = {
      ...currentDetails,
      ...updateData,
      ...(preservedStartRank ? { start_rank: preservedStartRank } : {}),
    };
    order.markModified('details');

    // Đồng bộ sang order.options nếu có chỉnh sửa tùy chọn mở rộng (roles, champions, schedule)
    if (updateData.options) {
      order.options = {
        ...(order.options || {}),
        ...updateData.options,
      };
      order.markModified('options');
    }
    if (
      updateData.roles ||
      updateData.selectedRoles ||
      updateData.champions ||
      updateData.selectedChampions ||
      updateData.scheduleDetails
    ) {
      if (!order.options) order.options = {};
      if (updateData.roles || updateData.selectedRoles) {
        order.options.roles = updateData.roles || updateData.selectedRoles;
        order.options.selectedRoles = updateData.selectedRoles || updateData.roles;
        if (updateData.rolesDisplay) order.options.rolesDisplay = updateData.rolesDisplay;
      }
      if (updateData.champions || updateData.selectedChampions) {
        order.options.champions = updateData.champions || updateData.selectedChampions;
        order.options.selectedChampions = updateData.selectedChampions || updateData.champions;
      }
      if (updateData.scheduleDetails) {
        order.options.scheduleDetails = updateData.scheduleDetails;
      }
      order.markModified('options');
    }

    await order.save();

    return {
      success: true,
      details: order.details,
      order,
    };
  }

  async addOrderMatch(orderId: string, userId: string, body: any, userRole?: string) {
    let filter: any;
    if (Types.ObjectId.isValid(orderId)) {
      filter = { $or: [{ _id: new Types.ObjectId(orderId) }, { orderCode: orderId }] };
    } else {
      filter = { orderCode: orderId.trim().toUpperCase() };
    }

    const order = await this.orderModel.findOne(filter);
    if (!order) throw new NotFoundException('Không tìm thấy đơn hàng');

    const isBooster = order.boosterId && String(order.boosterId) === String(userId);
    const isAdmin = userRole === UserRole.ADMIN || userRole === UserRole.STAFF;
    if (!isBooster && !isAdmin) {
      throw new ForbiddenException('Chỉ Booster phụ trách hoặc Quản trị viên mới được thêm trận đấu');
    }

    const isLevelingService = order.serviceType === 'LEVELING' || Boolean(order.details?.is_leveling);
    const orderQueue = (order.details?.queue_type || order.details?.queueType || 'SOLO_DUO').toUpperCase();
    const isSoloDuo = !isLevelingService && ['SOLO', 'SOLO_DUO', 'RANKED_SOLO_5X5', 'RANK_SOLO'].includes(orderQueue);
    const isFlex = !isLevelingService && ['FLEX', 'RANKED_FLEX_SR', 'RANK_FLEX'].includes(orderQueue);

    if (!isLevelingService && body.detail?.info?.queueId) {
      const qId = Number(body.detail.info.queueId);
      if (isSoloDuo && qId !== 420) {
        throw new BadRequestException('Vui lòng điền đúng ID trận đấu thuộc Chế độ Đơn / Đôi (Trận đấu này thuộc Chế độ Linh hoạt hoặc Đấu thường)');
      }
      if (isFlex && qId !== 440) {
        throw new BadRequestException('Vui lòng điền đúng ID trận đấu thuộc Chế độ Linh hoạt (Trận đấu này không phải Chế độ Linh hoạt)');
      }
    }

    if (!Array.isArray(order.match_history)) {
      order.match_history = [];
    }

    const orderGameCode = (order.details?.game || order.snapshot?.gameCode || '').toUpperCase();
    const pointUnit = orderGameCode.includes('VAL') ? 'RR' : 'LP';
    const incomingResult = String(body.result || 'WIN').toUpperCase();
    const incomingLpChange = Number(body.lp_change) || 0;

    if (incomingResult === 'WIN' && incomingLpChange < 0) {
      throw new BadRequestException(
        `Trận đấu Thắng (WIN) không thể có giá trị ${pointUnit} âm (${incomingLpChange} ${pointUnit})!`,
      );
    }

    const incomingRiotId = String(
      body.riotMatchId || body.detail?.metadata?.matchid || body.detail?.metadata?.matchId || '',
    ).trim();

    if (incomingRiotId) {
      const isDuplicate = order.match_history.some((m: any) => {
        const ids = [
          m?.riotMatchId,
          m?.matchId,
          m?.detail?.metadata?.matchid,
          m?.detail?.metadata?.matchId,
        ]
          .filter(Boolean)
          .map((v: any) => String(v).trim());
        return ids.includes(incomingRiotId);
      });
      if (isDuplicate) {
        throw new BadRequestException(
          'Trận đấu này đã tồn tại trong danh sách Tiến độ & Trận đấu. Không thể thêm 2 trận trùng nhau!',
        );
      }
    } else if (body.reason && String(body.reason).trim()) {
      const normChamp = String(body.champion || '').trim().toLowerCase();
      const normReason = String(body.reason || '').trim().toLowerCase();
      const isDupManual = order.match_history.some(
        (m: any) =>
          String(m?.champion || '').trim().toLowerCase() === normChamp &&
          String(m?.result || '').toUpperCase() === incomingResult &&
          Number(m?.lp_change || 0) === incomingLpChange &&
          String(m?.reason || '').trim().toLowerCase() === normReason,
      );
      if (isDupManual) {
        throw new BadRequestException(
          'Trận đấu này bị trùng với một trận đã có trong danh sách Tiến độ & Trận đấu!',
        );
      }
    }

    // Giới hạn số trận đấu đối với Cày Theo Số Trận Thắng (tính theo trận Thắng) hoặc Phân Hạng Đầu Mùa (tính tổng trận)
    const isMatchesService = order.serviceType === 'MATCHES' || order.details?.is_matches;
    const isPlacementsService = order.serviceType === 'PLACEMENTS' || order.details?.is_placements;
    if (isMatchesService || isPlacementsService) {
      const maxAllowed = Number(
        order.details?.match_count ||
        order.details?.placement_matches ||
        order.details?.matches ||
        order.details?.steps_count ||
        order.details?.num_games ||
        (isMatchesService ? 10 : 5)
      );
      if (isMatchesService) {
        const currentWins = order.match_history.filter((m: any) => m.result === 'WIN').length;
        if (currentWins >= maxAllowed) {
          throw new BadRequestException(`Đơn hàng đã đạt đủ ${currentWins}/${maxAllowed} trận thắng theo cam kết. Bạn có thể báo cáo hoàn thành!`);
        }
      } else if (order.match_history.length >= maxAllowed) {
        throw new BadRequestException(`Đơn hàng đã cập nhật đủ ${order.match_history.length}/${maxAllowed} trận theo yêu cầu. Không thể thêm trận vượt quá số lượng!`);
      }
    }

    const newMatch: any = {
      match_id: new Types.ObjectId().toString(),
      mode: body.mode || 'Rank Đơn/Đôi',
      champion: body.champion || '',
      result: body.result || 'WIN',
      lp_change: Number(body.lp_change) || 0,
      reason: body.reason || '',
      riotMatchId: body.riotMatchId || '',
      detail: this.sanitizeMatchDetail(body.detail),
      timestamp: new Date(),
    };

    order.match_history.unshift(newMatch);

    if (body.leagueInfo) {
      const details = order.details || {};
      order.details = {
        ...details,
        current_rank: `${body.leagueInfo.tier} ${body.leagueInfo.rank}`,
        current_lp: body.leagueInfo.leaguePoints,
      };
      order.markModified('details');
    }

    order.markModified('match_history');
    await order.save();

    return {
      success: true,
      match_history: order.match_history,
      details: order.details,
    };
  }

  async addOrderMatchesBatch(orderId: string, userId: string, matches: any[], userRole?: string) {
    if (!Array.isArray(matches) || matches.length === 0) {
      throw new BadRequestException('Danh sách trận đấu không hợp lệ hoặc đang trống');
    }

    let filter: any;
    if (Types.ObjectId.isValid(orderId)) {
      filter = { $or: [{ _id: new Types.ObjectId(orderId) }, { orderCode: orderId }] };
    } else {
      filter = { orderCode: orderId.trim().toUpperCase() };
    }

    const order = await this.orderModel.findOne(filter);
    if (!order) throw new NotFoundException('Không tìm thấy đơn hàng');

    const isBooster = order.boosterId && String(order.boosterId) === String(userId);
    const isAdmin = userRole === UserRole.ADMIN || userRole === UserRole.STAFF;
    if (!isBooster && !isAdmin) {
      throw new ForbiddenException('Chỉ Booster phụ trách hoặc Quản trị viên mới được thêm trận đấu');
    }

    const isLevelingService = order.serviceType === 'LEVELING' || Boolean(order.details?.is_leveling);
    const orderQueue = (order.details?.queue_type || order.details?.queueType || 'SOLO_DUO').toUpperCase();
    const isSoloDuo = !isLevelingService && ['SOLO', 'SOLO_DUO', 'RANKED_SOLO_5X5', 'RANK_SOLO'].includes(orderQueue);
    const isFlex = !isLevelingService && ['FLEX', 'RANKED_FLEX_SR', 'RANK_FLEX'].includes(orderQueue);

    if (!Array.isArray(order.match_history)) {
      order.match_history = [];
    }

    // Giới hạn số trận đấu đối với Cày Theo Số Trận Thắng (tính theo trận Thắng) hoặc Phân Hạng Đầu Mùa (tính tổng trận)
    const isMatchesService = order.serviceType === 'MATCHES' || order.details?.is_matches;
    const isPlacementsService = order.serviceType === 'PLACEMENTS' || order.details?.is_placements;
    if (isMatchesService || isPlacementsService) {
      const maxAllowed = Number(
        order.details?.match_count ||
        order.details?.placement_matches ||
        order.details?.matches ||
        order.details?.steps_count ||
        order.details?.num_games ||
        (isMatchesService ? 10 : 5)
      );
      if (isMatchesService) {
        const currentWins = order.match_history.filter((m: any) => m.result === 'WIN').length;
        if (currentWins >= maxAllowed) {
          throw new BadRequestException(`Đơn hàng đã đạt đủ ${currentWins}/${maxAllowed} trận thắng theo cam kết. Bạn có thể báo cáo hoàn thành!`);
        }
      } else if (order.match_history.length >= maxAllowed) {
        throw new BadRequestException(`Đơn hàng đã cập nhật đủ ${order.match_history.length}/${maxAllowed} trận theo yêu cầu. Không thể thêm trận vượt quá số lượng!`);
      }
    }

    const orderGameCode = (order.details?.game || order.snapshot?.gameCode || '').toUpperCase();
    const pointUnit = orderGameCode.includes('VAL') ? 'RR' : 'LP';

    const existingRiotIds = new Set(
      order.match_history
        .flatMap((m: any) => [
          m?.riotMatchId,
          m?.matchId,
          m?.detail?.metadata?.matchid,
          m?.detail?.metadata?.matchId,
        ])
        .filter(Boolean)
        .map((v: any) => String(v).trim()),
    );

    const newMatchesToAdd: any[] = [];
    const seenBatchRiotIds = new Set<string>();
    let netLpChange = 0;

    for (const m of matches) {
      const riotId = String(
        m.riotMatchId || m.matchId || m.detail?.metadata?.matchid || m.detail?.metadata?.matchId || '',
      ).trim();
      if (riotId) {
        if (existingRiotIds.has(riotId) || seenBatchRiotIds.has(riotId)) {
          throw new BadRequestException(
            `Trận đấu ${riotId} bị trùng lặp với danh sách hiện có. Không thể thêm 2 trận trùng nhau!`,
          );
        }
        seenBatchRiotIds.add(riotId);
      }

      if (!isLevelingService && m.detail?.info?.queueId) {
        const qId = Number(m.detail.info.queueId);
        if (isSoloDuo && qId !== 420) {
          throw new BadRequestException(`Trận đấu ${riotId} không thuộc Chế độ Đơn / Đôi. Vui lòng chỉ thêm các trận Đơn / Đôi.`);
        }
        if (isFlex && qId !== 440) {
          throw new BadRequestException(`Trận đấu ${riotId} không thuộc Chế độ Linh hoạt. Vui lòng chỉ thêm các trận Linh hoạt.`);
        }
      }

      const lp = Number(m.lp_change) || 0;
      const declaredResult = String(m.result || '').toUpperCase();
      if (declaredResult === 'WIN' && lp < 0) {
        throw new BadRequestException(
          `Trận đấu Thắng (${riotId || m.champion || 'WIN'}) không thể có giá trị ${pointUnit} âm (${lp} ${pointUnit})!`,
        );
      }
      netLpChange += lp;

      const newMatch: any = {
        match_id: new Types.ObjectId().toString(),
        mode: m.mode || (isLevelingService ? 'Cày cấp độ' : 'Rank Đơn/Đôi'),
        champion: m.champion || 'League Champion',
        result: m.result === 'LOSS' || lp < 0 ? 'LOSS' : 'WIN',
        lp_change: lp,
        reason: m.reason || (riotId ? `Match: ${riotId}` : ''),
        riotMatchId: riotId,
        detail: this.sanitizeMatchDetail(m.detail),
        timestamp: m.timestamp ? new Date(m.timestamp) : new Date(),
      };

      newMatchesToAdd.push(newMatch);
    }

    if (newMatchesToAdd.length === 0) {
      return {
        success: true,
        message: 'Các trận đấu này đã có sẵn trong lịch sử đơn hàng',
        match_history: order.match_history,
        addedCount: 0,
      };
    }

    if (isMatchesService || isPlacementsService) {
      const maxAllowed = Number(
        order.details?.match_count ||
        order.details?.placement_matches ||
        order.details?.matches ||
        order.details?.steps_count ||
        order.details?.num_games ||
        (isMatchesService ? 10 : 5)
      );
      if (isMatchesService) {
        const currentWins = order.match_history.filter((m: any) => m.result === 'WIN').length;
        const newWins = newMatchesToAdd.filter((m: any) => m.result === 'WIN').length;
        const remainingWins = Math.max(0, maxAllowed - currentWins);
        if (remainingWins === 0) {
          throw new BadRequestException(
            `Đơn hàng đã đạt đủ ${currentWins}/${maxAllowed} trận thắng theo cam kết. Bạn có thể báo cáo hoàn thành!`
          );
        }
        if (newWins > remainingWins) {
          throw new BadRequestException(
            `Đơn hàng chỉ còn thiếu ${remainingWins} trận thắng nữa là đủ ${maxAllowed} trận thắng theo yêu cầu (bạn đang chọn thêm ${newWins} trận thắng).`
          );
        }
      } else {
        const remainingAllowed = Math.max(0, maxAllowed - order.match_history.length);
        if (remainingAllowed === 0) {
          throw new BadRequestException(
            `Đơn hàng đã đủ ${maxAllowed}/${maxAllowed} trận phân hạng theo yêu cầu.`
          );
        }
        if (newMatchesToAdd.length > remainingAllowed) {
          throw new BadRequestException(
            `Đơn hàng chỉ còn thiếu ${remainingAllowed} trận phân hạng nữa là hoàn thành ${maxAllowed} trận theo yêu cầu (bạn đang chọn thêm ${newMatchesToAdd.length} trận).`
          );
        }
      }
    }

    order.match_history.unshift(...newMatchesToAdd);

    if (order.details && typeof order.details === 'object') {
      const currentLp = parseInt(order.details.current_lp || '0', 10);
      if (!isNaN(currentLp)) {
        order.details.current_lp = Math.max(0, currentLp + netLpChange);
        order.markModified('details');
      }
    }

    order.markModified('match_history');
    await order.save();

    return {
      success: true,
      message: `Đã thêm thành công ${newMatchesToAdd.length} trận đấu`,
      match_history: order.match_history,
      addedCount: newMatchesToAdd.length,
      details: order.details,
    };
  }

  async updateOrderMatch(orderId: string, userId: string, body: any, userRole?: string) {
    let filter: any;
    if (Types.ObjectId.isValid(orderId)) {
      filter = { $or: [{ _id: new Types.ObjectId(orderId) }, { orderCode: orderId }] };
    } else {
      filter = { orderCode: orderId.trim().toUpperCase() };
    }

    const order = await this.orderModel.findOne(filter);
    if (!order) throw new NotFoundException('Không tìm thấy đơn hàng');

    const isBooster = order.boosterId && String(order.boosterId) === String(userId);
    const isAdmin = userRole === UserRole.ADMIN || userRole === UserRole.STAFF;
    if (!isBooster && !isAdmin) {
      throw new ForbiddenException('Chỉ Booster phụ trách hoặc Quản trị viên mới được sửa trận đấu');
    }

    if (Array.isArray(order.match_history)) {
      const targetId = String(body.matchId);
      const match = order.match_history.find(
        (m: any) => String((m as any)._id) === targetId || m.match_id === targetId,
      );
      if (match) {
        const orderGameCode = (order.details?.game || order.snapshot?.gameCode || '').toUpperCase();
        const pointUnit = orderGameCode.includes('VAL') ? 'RR' : 'LP';
        const nextResult = String(body.result || match.result || 'WIN').toUpperCase();
        const nextLp = body.lp_change !== undefined ? (Number(body.lp_change) || 0) : (Number(match.lp_change) || 0);

        if (nextResult === 'WIN' && nextLp < 0) {
          throw new BadRequestException(
            `Trận đấu Thắng (WIN) không thể có giá trị ${pointUnit} âm (${nextLp} ${pointUnit})!`,
          );
        }

        if (body.mode) match.mode = body.mode;
        if (body.champion) match.champion = body.champion;
        if (body.result) match.result = body.result;
        if (body.lp_change !== undefined) match.lp_change = nextLp;
        if (body.reason !== undefined) match.reason = body.reason;
        if (body.riotMatchId !== undefined) match.riotMatchId = body.riotMatchId;
        if (body.detail !== undefined) match.detail = body.detail;

        order.markModified('match_history');
        await order.save();
      }
    }

    return {
      success: true,
      match_history: order.match_history,
      details: order.details,
    };
  }

  async deleteOrderMatch(orderId: string, userId: string, matchId: string, userRole?: string) {
    let filter: any;
    if (Types.ObjectId.isValid(orderId)) {
      filter = { $or: [{ _id: new Types.ObjectId(orderId) }, { orderCode: orderId }] };
    } else {
      filter = { orderCode: orderId.trim().toUpperCase() };
    }

    const order = await this.orderModel.findOne(filter);
    if (!order) throw new NotFoundException('Không tìm thấy đơn hàng');

    const isBooster = order.boosterId && String(order.boosterId) === String(userId);
    const isAdmin = userRole === UserRole.ADMIN || userRole === UserRole.STAFF;
    if (!isBooster && !isAdmin) {
      throw new ForbiddenException('Chỉ Booster phụ trách hoặc Quản trị viên mới được xóa trận đấu');
    }

    if (Array.isArray(order.match_history)) {
      if (String(matchId || '').trim().toUpperCase() === 'ALL') {
        order.match_history = [];
        if (order.details && order.details.start_lp !== undefined) {
          order.details.current_lp = order.details.start_lp;
          order.markModified('details');
        }
      } else {
        order.match_history = order.match_history.filter(
          (m: any) => String((m as any)._id) !== String(matchId) && m.match_id !== String(matchId),
        );
      }
      order.markModified('match_history');
      await order.save();
    }

    return {
      success: true,
      match_history: order.match_history,
    };
  }

  async updateOrderSchedule(orderId: string, userId: string, schedule: any[], userRole?: string) {
    let filter: any;
    if (Types.ObjectId.isValid(orderId)) {
      filter = { $or: [{ _id: new Types.ObjectId(orderId) }, { orderCode: orderId }] };
    } else {
      filter = { orderCode: orderId.trim().toUpperCase() };
    }

    const order = await this.orderModel.findOne(filter);
    if (!order) throw new NotFoundException('Không tìm thấy đơn hàng');

    const isCustomer = String(order.customerId) === String(userId);
    const isBooster = order.boosterId && String(order.boosterId) === String(userId);
    const isAdmin = userRole === UserRole.ADMIN || userRole === UserRole.STAFF;
    if (!isCustomer && !isBooster && !isAdmin) {
      throw new ForbiddenException('Bạn không có quyền cập nhật lịch buổi học');
    }

    const details = order.details || {};
    order.details = { ...details, schedule };
    order.markModified('details');
    await order.save();

    return {
      success: true,
      schedule,
      details: order.details,
    };
  }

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

      if (customer.wallet_balance < remainingAmount) {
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
      const holdUntil = new Date(Date.now() + 24 * 60 * 60 * 1000);

      if (order.boosterId && !order.payment.booster_received_pending && boosterEarnings > 0) {
        order.payment.booster_received_pending = true;
        order.payment.booster_released = false;
        order.payment.booster_hold_until = holdUntil;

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
      if (order.boosterId) {
        this.notificationsService
          .notifyUser({
            userId: order.boosterId,
            title: `💰 Đơn hàng #${orderCodeDisplay} đã được quyết toán!`,
            message: `Khách hàng đã thanh toán nốt phần còn lại. Thu nhập ${boosterEarnings.toLocaleString('vi-VN')} đ đã được cộng vào ví của bạn.`,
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
      const holdUntil = new Date(Date.now() + 24 * 60 * 60 * 1000);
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

  private sanitizeMatchDetail(detail: any): any {
    if (!detail || typeof detail !== 'object') return null;
    try {
      // League of Legends Riot Match v5: Loại bỏ challenges và các trường đồ sộ không dùng đến
      if (detail.info && Array.isArray(detail.info.participants)) {
        return {
          metadata: detail.metadata || null,
          info: {
            gameCreation: detail.info.gameCreation,
            gameDuration: detail.info.gameDuration,
            gameEndTimestamp: detail.info.gameEndTimestamp,
            gameId: detail.info.gameId,
            gameMode: detail.info.gameMode,
            gameType: detail.info.gameType,
            gameVersion: detail.info.gameVersion,
            mapId: detail.info.mapId,
            queueId: detail.info.queueId,
            teams: detail.info.teams,
            participants: detail.info.participants.map((p: any) => {
              const { challenges, PlayerBehavior, ...cleanP } = p;
              delete cleanP.missions;
              delete cleanP.PlayerScore0;
              delete cleanP.PlayerScore1;
              delete cleanP.PlayerScore2;
              delete cleanP.PlayerScore3;
              delete cleanP.PlayerScore4;
              delete cleanP.PlayerScore5;
              delete cleanP.PlayerScore6;
              delete cleanP.PlayerScore7;
              delete cleanP.PlayerScore8;
              delete cleanP.PlayerScore9;
              delete cleanP.PlayerScore10;
              delete cleanP.PlayerScore11;
              return cleanP;
            }),
          },
        };
      }
      return detail;
    } catch {
      return detail;
    }
  }

  /**
   * Booster kiểm tra tài khoản thực tế và báo cáo sai lệch Rank (Khai khống rank)
   */
  async verifyRankMismatch(
    orderId: string,
    boosterId: string,
    payload: {
      verifiedRank: string;
      proofImage: string;
      note?: string;
      proposedPrice?: number;
    },
  ) {
    const order = await this.orderModel.findById(orderId);
    if (!order) {
      throw new NotFoundException('Đơn hàng không tồn tại');
    }

    // Kiểm tra quyền: Booster được gán hoặc Admin
    if (order.boosterId?.toString() !== boosterId) {
      const user = await this.userModel.findById(boosterId).select('role').lean();
      if (user?.role !== UserRole.ADMIN) {
        throw new ForbiddenException('Bạn không có quyền báo sai lệch rank cho đơn hàng này');
      }
    }

    const allowedMismatchStatuses = [
      OrderStatus.PAID,
      OrderStatus.APPROVED,
      OrderStatus.IN_PROGRESS,
    ];
    if (!allowedMismatchStatuses.includes(order.status)) {
      throw new BadRequestException(
        'Chỉ có thể báo sai lệch rank khi đơn đang ở trạng thái PAID, APPROVED hoặc IN_PROGRESS',
      );
    }

    const declaredRank =
      order.details?.current_rank ||
      order.details?.currentRank ||
      order.snapshot?.initialState?.rankId ||
      order.details?.rank_start ||
      'Không rõ';

    const targetRank =
      order.details?.desired_rank ||
      order.details?.desiredRank ||
      order.snapshot?.targetState?.rankId ||
      order.details?.rank_target ||
      '';

    let isTargetExceeded = false;
    let recalculatedPrice = 0;
    let newBasePrice = 0;
    let newOptionFees = 0;
    let newServiceAmount = 0;
    let platformFee = 0;
    let newOrderTotal = 0;
    let newClimbingStars: number | undefined = undefined;

    // Xác định chính xác % phí sàn, giá gốc, phí tùy chọn và tỷ lệ thanh toán từ đơn ban đầu
    const oldTotal = Number(order.pricing?.total_amount || 0);
    const oldPlatformFee = Number(order.pricing?.platform_fee ?? order.pricing?.service_fee ?? 0);
    const oldBasePrice = Number(order.pricing?.base_price || 0);
    const oldOptionFees = Number(order.pricing?.option_fees ?? order.pricing?.addons_cost ?? 0);
    const oldServiceTotal =
      Number(order.pricing?.service_amount || 0) ||
      (oldBasePrice + oldOptionFees) ||
      Math.max(0, oldTotal - oldPlatformFee);

    const derivedFeePct =
      oldServiceTotal > 0 && oldPlatformFee > 0
        ? Math.round((oldPlatformFee / oldServiceTotal) * 1000) / 10
        : 0;
    const storedFeePct =
      typeof order.pricing?.platform_fee_percent === 'number'
        ? order.pricing.platform_fee_percent
        : typeof order.snapshot?.platformFeePercent === 'number'
          ? order.snapshot.platformFeePercent
          : null;
    const platformFeePercent =
      derivedFeePct > 0 && (storedFeePct === null || Math.abs(storedFeePct - derivedFeePct) > 0.5)
        ? derivedFeePct
        : storedFeePct !== null
          ? storedFeePct
          : derivedFeePct;

    // Tách phí tùy chọn cố định (Livestream) và phí tùy chọn tính theo % giá gốc để scale chính xác khi đổi rank
    const hasLivestreamAddon = Boolean(
      (order as any).options?.livestream ||
        (order as any).options?.streaming ||
        order.details?.addons?.livestream ||
        order.details?.addons?.streaming,
    );
    let flatAddonFee = 0;
    if (hasLivestreamAddon && oldOptionFees > 0) {
      let livestreamUnitFee = 349000;
      if (order.boosterId) {
        const boosterDoc = await this.userModel
          .findById(order.boosterId)
          .select('booster_info.service_settings.addonsConfig.livestream')
          .lean();
        const cfgFee = Number(
          (boosterDoc as any)?.booster_info?.service_settings?.addonsConfig?.livestream?.fee,
        );
        if (Number.isFinite(cfgFee) && cfgFee > 0) {
          livestreamUnitFee = cfgFee;
        }
      }
      flatAddonFee = Math.min(oldOptionFees, livestreamUnitFee);
    }
    const oldPercentAddonFee = Math.max(0, oldOptionFees - flatAddonFee);

    const computeRecalculatedTotals = (basePriceVal: number) => {
      const cleanBase = Math.max(0, Math.round(basePriceVal));
      const scaledPercentAddons =
        oldBasePrice > 0 && oldPercentAddonFee > 0
          ? Math.round(oldPercentAddonFee * (cleanBase / oldBasePrice))
          : oldPercentAddonFee;
      const calcOptionFees = flatAddonFee + scaledPercentAddons;
      const calcServiceTotal = cleanBase + calcOptionFees;
      const calcPlatformFee = Math.round(calcServiceTotal * (platformFeePercent / 100));
      const calcOrderTotal = calcServiceTotal + calcPlatformFee;
      return {
        cleanBase,
        calcOptionFees,
        calcServiceTotal,
        calcPlatformFee,
        calcOrderTotal,
      };
    };

    const game = String(
      order.details?.game ||
      order.snapshot?.gameCode ||
      order.details?.gameCode ||
      order.game ||
      order.serviceType ||
      ''
    ).toUpperCase();

    const isRiotGame =
      ['VALORANT', 'VAL', 'LOL', 'LMHT', 'TFT', 'WILDRIFT'].includes(game) ||
      game.includes('LOL') ||
      game.includes('VALORANT') ||
      game.includes('LMHT') ||
      game.includes('TFT') ||
      game.includes('LIÊN MINH') ||
      (order.serviceType || '').toUpperCase().startsWith('LOL_') ||
      (order.serviceType || '').toUpperCase().startsWith('VALORANT_');

    if (isRiotGame) {
      throw new BadRequestException(
        'Tựa game này đã tích hợp API xác thực Rank tự động từ Riot Games nên không áp dụng báo cáo sai lệch rank.',
      );
    }

    const isAov =
      game === 'AOV' ||
      game === 'LIENQUAN' ||
      game.includes('LIÊN QUÂN') ||
      (order.serviceType || '').toLowerCase().includes('lienquan');

    // Trích xuất đơn giá theo bậc của Booster từ star_breakdown hiện có (nếu đơn có tùy chỉnh giá)
    const existingAovTierRates: Record<string, number> = {};
    if (Array.isArray(order.details?.star_breakdown)) {
      for (const seg of order.details.star_breakdown) {
        if (seg?.tierId && Number(seg?.ratePerStar || seg?.rate) > 0) {
          existingAovTierRates[seg.tierId] = Number(seg.ratePerStar || seg.rate);
        }
      }
    }
    const tierRatesArg = Object.keys(existingAovTierRates).length > 0 ? existingAovTierRates : undefined;
    let aovStarDiff: ReturnType<typeof calculateAovStarDifferencePricing> | null = null;

    // 1. Nếu Booster/Admin truyền proposedPrice hợp lệ (> 0)
    // Lưu ý: proposedPrice là GIÁ GỐC DỊCH VỤ CÀY mới (chưa bao gồm tùy chọn thêm & phí sàn)
    if (payload.proposedPrice && payload.proposedPrice > 0) {
      const totals = computeRecalculatedTotals(payload.proposedPrice);
      newBasePrice = totals.cleanBase;
      newOptionFees = totals.calcOptionFees;
      newServiceAmount = totals.calcServiceTotal;
      platformFee = totals.calcPlatformFee;
      newOrderTotal = totals.calcOrderTotal;

      // Bổ sung tính toán số sao khoảng cách mới cho Liên Quân (AOV) để hiển thị badge minh bạch
      if (isAov && targetRank && payload.verifiedRank) {
        aovStarDiff = calculateAovStarDifferencePricing(payload.verifiedRank, targetRank, tierRatesArg);
        newClimbingStars = aovStarDiff.totalStars;
      }
    } else {
      // 2. Tự động tính nếu là Liên Quân (AOV)
      if (isAov) {
        // Kiểm tra xem Rank thực tế đã đạt hoặc vượt mốc mục tiêu ban đầu hay chưa (Trường hợp 3 & 4)
        if (isAovRankExceeded(payload.verifiedRank, targetRank)) {
          isTargetExceeded = true;
          newClimbingStars = 0;
          newBasePrice = 0;
          newOptionFees = 0;
          newServiceAmount = 0;
          platformFee = 0;
          newOrderTotal = order.pricing?.total_amount || 0;
        } else {
          const isNetWins =
            order.serviceType === 'NET_WINS' ||
            order.serviceType === 'net-wins' ||
            (order.serviceType || '').toLowerCase().includes('net') ||
            (order.serviceType || '').toLowerCase().includes('thắng') ||
            (order.serviceType || '').toLowerCase().includes('sao') ||
            order.snapshot?.pricingModel === 'UNIT_BASED';

          if (isNetWins) {
            // AOV Net Wins / Cày theo sao: Tính chuẩn xác theo số sao lũy tiến
            aovStarDiff = calculateAovStarDifferencePricing(
              payload.verifiedRank,
              targetRank,
              tierRatesArg,
            );
            newClimbingStars = aovStarDiff.totalStars;
            const totals = computeRecalculatedTotals(aovStarDiff.totalPrice);
            newBasePrice = totals.cleanBase;
            newOptionFees = totals.calcOptionFees;
            newServiceAmount = totals.calcServiceTotal;
            platformFee = totals.calcPlatformFee;
            newOrderTotal = totals.calcOrderTotal;
          } else {
            // AOV Rank Boost: Tính theo thang bậc đoàn AOV_RANK_LADDER
            const fromIdx = matchAovLadderIndex(payload.verifiedRank);
            const toIdx = matchAovLadderIndex(targetRank);

            if (fromIdx !== -1 && toIdx !== -1 && toIdx > fromIdx) {
              let ladderTotal = 0;
              for (let i = fromIdx; i < toIdx; i++) {
                ladderTotal += AOV_RANK_LADDER[i].stepPrice;
              }
              const totals = computeRecalculatedTotals(ladderTotal);
              newBasePrice = totals.cleanBase;
              newOptionFees = totals.calcOptionFees;
              newServiceAmount = totals.calcServiceTotal;
              platformFee = totals.calcPlatformFee;
              newOrderTotal = totals.calcOrderTotal;
            }
          }
        }
      }

      // Fallback: chỉ chạy khi KHÔNG phải là trường hợp vượt mục tiêu và không tính được giá
      if (!isTargetExceeded && (!newOrderTotal || newOrderTotal <= 0)) {
        const fallbackBase = Math.round((oldBasePrice || oldServiceTotal || oldTotal) * 1.3);
        const totals = computeRecalculatedTotals(fallbackBase);
        newBasePrice = totals.cleanBase;
        newOptionFees = totals.calcOptionFees;
        newServiceAmount = totals.calcServiceTotal;
        platformFee = totals.calcPlatformFee;
        newOrderTotal = totals.calcOrderTotal;
      }
    }

    recalculatedPrice = newOrderTotal;
    const totalPaidAmount = Number(order.pricing?.deposit_amount ?? order.pricing?.total_amount ?? 0);
    const isFullPayOrder =
      order.serviceType === 'RANK_BOOST' ||
      Boolean(order.payment?.final_paid) ||
      (oldTotal > 0 && totalPaidAmount >= oldTotal);
    const depositPercentNum = isFullPayOrder ? 100 : Number(order.pricing?.deposit_percent || 40);
    const depositPercentage = depositPercentNum / 100;

    // Khi rank đã vượt mục tiêu (Trường hợp 3 & 4):
    // Tiền cọc yêu cầu giữ đúng số tiền đã trả, khoản bù thêm = 0, hoàn lại = 0, còn lại = 0
    const requiredDeposit = isTargetExceeded
      ? totalPaidAmount
      : Math.round(newOrderTotal * depositPercentage);
    const additionalPayment = isTargetExceeded ? 0 : Math.max(0, requiredDeposit - totalPaidAmount);
    const refundAmount = isTargetExceeded ? 0 : Math.max(0, totalPaidAmount - requiredDeposit);
    const remainingPayment = isTargetExceeded ? 0 : Math.max(0, newOrderTotal - requiredDeposit);

    order.status = OrderStatus.RANK_MISMATCH;
    order.mismatch_info = {
      declaredRank,
      verifiedRank: payload.verifiedRank,
      targetRank,
      isTargetExceeded,
      newClimbingStars,
      starBreakdown: aovStarDiff?.breakdown,
      startStars: aovStarDiff?.startStars,
      targetStars: aovStarDiff?.targetStars,
      effectiveUnitPrice: aovStarDiff?.effectiveUnitPrice,
      isProgressive: aovStarDiff?.isProgressive,
      newBasePrice,
      newOptionFees,
      newServiceAmount,
      platformFee,
      platformFeePercent,
      newOrderTotal,
      recalculatedPrice: newOrderTotal,
      depositPercent: depositPercentNum,
      requiredDeposit,
      alreadyPaid: totalPaidAmount,
      additionalDepositNeeded: additionalPayment,
      extraAmountNeeded: additionalPayment,
      refundAmount,
      remainingPayment,
      proofImage: payload.proofImage,
      note: payload.note,
      reportedBy: new Types.ObjectId(boosterId),
      reportedAt: new Date(),
      status: 'WAITING_CUSTOMER_CONFIRMATION',
    };
    order.markModified('mismatch_info');

    if (!order.timeline) order.timeline = [];
    order.timeline.push({
      status: OrderStatus.RANK_MISMATCH,
      timestamp: new Date(),
      actor: new Types.ObjectId(boosterId),
      note: isTargetExceeded
        ? `Booster phát hiện Rank thực tế (${payload.verifiedRank}) đã đạt/vượt mốc Rank mục tiêu cũ (${targetRank}). Đơn hàng tạm dừng: Khách có thể hủy đơn nhận lại 100% tiền (${totalPaidAmount.toLocaleString('vi-VN')} đ) hoặc gửi tài khoản game khác đúng rank ban đầu.`
        : `Booster phát hiện Rank thực tế (${payload.verifiedRank}) khác với Rank khai (${declaredRank}).${
            newClimbingStars !== undefined ? ` Số sao mới: ${newClimbingStars} sao.` : ''
          } Tổng đơn mới: ${newOrderTotal.toLocaleString('vi-VN')} đ (Thanh toán ${depositPercentNum}%: ${requiredDeposit.toLocaleString('vi-VN')} đ${
            refundAmount > 0
              ? `, hoàn lại khách: ${refundAmount.toLocaleString('vi-VN')} đ`
              : `, cần bù thêm: ${additionalPayment.toLocaleString('vi-VN')} đ`
          }).`,
    });

    await order.save();

    // Bắn thông báo đến khách hàng
    const orderCodeDisplay = order.orderCode || order._id.toString().slice(-6).toUpperCase();
    const notifMessage = isTargetExceeded
      ? `Tài khoản của bạn có Rank thực tế là "${payload.verifiedRank}", đã đạt/vượt mục tiêu (${targetRank}). Bạn có thể hủy đơn để nhận lại 100% tiền (${totalPaidAmount.toLocaleString('vi-VN')} đ) hoặc gửi lại tài khoản khác đúng rank.`
      : refundAmount > 0
        ? `Tài khoản của bạn có Rank thực tế là "${payload.verifiedRank}" (cao hơn "${declaredRank}" đã khai). Tổng đơn giảm còn ${newOrderTotal.toLocaleString('vi-VN')} đ — xác nhận để nhận hoàn ngay ${refundAmount.toLocaleString('vi-VN')} đ về ví!`
        : `Tài khoản của bạn có Rank thực tế là "${payload.verifiedRank}" (khác với "${declaredRank}" đã khai). Vui lòng xác nhận thanh toán bổ sung ${additionalPayment.toLocaleString('vi-VN')} đ hoặc yêu cầu hủy đơn.`;

    this.notificationsService
      .notifyUser({
        userId: order.customerId,
        title: `⚠️ Phát hiện sai lệch Rank - Đơn #${orderCodeDisplay}`,
        message: notifMessage,
        type: 'ORDER_UPDATE',
        variant: 'warning',
        link: `/orders/${order._id}`,
      })
      .catch(() => {});

    // Bắn thông báo về Discord Admin
    this.userModel
      .findById(order.customerId)
      .select('username')
      .lean()
      .then((customer) => {
        this.discordService.notifyRankMismatch({
          orderCode: orderCodeDisplay,
          boosterName: 'Booster',
          customerName: customer?.username || 'Khách hàng',
          declaredRank,
          verifiedRank: payload.verifiedRank,
          depositTopUpNeeded: additionalPayment,
        }).catch(() => {});
      })
      .catch(() => {});

    this.chatGateway.broadcastBoosterJobsUpdated();

    return {
      success: true,
      message: 'Đã báo cáo sai lệch Rank và gửi báo giá mới cho khách hàng',
      order,
    };
  }

  /**
   * Khách hàng chấp nhận báo giá mới do sai lệch rank, thanh toán phần tiền chênh lệch
   * và xác nhận / gửi lại thông tin tài khoản game đúng mức rank cho Booster
   */
  async confirmRequote(
    orderId: string,
    customerId: string,
    payload?: {
      account_info?: {
        username?: string;
        password?: string;
        platform?: string;
      };
      server?: string;
      note?: string;
    },
  ) {
    const order = await this.orderModel.findById(orderId);
    if (!order) {
      throw new NotFoundException('Đơn hàng không tồn tại');
    }

    if (order.customerId?.toString() !== customerId) {
      throw new ForbiddenException('Bạn không phải là chủ sở hữu đơn hàng này');
    }

    if (order.status !== OrderStatus.RANK_MISMATCH) {
      throw new BadRequestException('Đơn hàng không ở trạng thái sai lệch rank (RANK_MISMATCH)');
    }

    const mismatch = order.mismatch_info;
    const extraAmount = mismatch?.isTargetExceeded
      ? 0
      : Number(mismatch?.additionalDepositNeeded ?? (mismatch?.extraAmountNeeded || 0));
    const alreadyPaidForRefund = Number(
      mismatch?.alreadyPaid ?? order.pricing?.deposit_amount ?? order.pricing?.total_amount ?? 0,
    );
    const requiredDepositForRefund = Number(
      mismatch?.requiredDeposit ?? alreadyPaidForRefund,
    );
    const refundAmount = mismatch?.isTargetExceeded
      ? 0
      : Math.max(
          0,
          Number(
            mismatch?.refundAmount ?? Math.max(0, alreadyPaidForRefund - requiredDepositForRefund),
          ),
        );

    const customer = await this.userModel.findById(customerId);
    if (!customer) {
      throw new NotFoundException('Khách hàng không tồn tại');
    }

    if (extraAmount > 0) {
      if (customer.wallet_balance < extraAmount) {
        throw new BadRequestException(
          `Số dư ví (${customer.wallet_balance.toLocaleString('vi-VN')} đ) không đủ để thanh toán phần chênh lệch bổ sung (${extraAmount.toLocaleString('vi-VN')} đ). Vui lòng nạp thêm tiền vào ví.`,
        );
      }

      // Trừ tiền ví khách
      customer.wallet_balance -= extraAmount;
      await customer.save();

      // Ghi nhận transaction trừ tiền
      await this.transactionModel.create({
        userId: customer._id,
        orderId: order._id,
        type: TransactionType.PAYMENT_HOLD,
        amount: -extraAmount,
        balanceAfter: customer.wallet_balance,
        status: TransactionStatus.SUCCESS,
        description: `Thanh toán bổ sung do sai lệch Rank cho đơn hàng #${order.orderCode || order._id.toString().slice(-6)}`,
      });

      this.chatGateway.broadcastBalanceUpdate(
        customer._id.toString(),
        customer.wallet_balance,
        `Trừ ${extraAmount.toLocaleString('vi-VN')} đ bổ sung sai lệch rank đơn #${order.orderCode || order._id.toString().slice(-6)}`,
      );
    } else if (refundAmount > 0) {
      // Rank thực tế cao hơn rank khai -> Giá mới thấp hơn -> Tự động hoàn chênh lệch về ví Khách ngay lập tức!
      customer.wallet_balance += refundAmount;
      await customer.save();

      await this.transactionModel.create({
        userId: customer._id,
        orderId: order._id,
        type: TransactionType.REFUND,
        amount: refundAmount,
        balanceAfter: customer.wallet_balance,
        status: TransactionStatus.SUCCESS,
        description: `Hoàn tiền chênh lệch do điều chỉnh lại mức Rank thực tế đơn #${order.orderCode || order._id.toString().slice(-6)}`,
        metadata: {
          orderCode: order.orderCode,
          refundReason: 'RANK_MISMATCH_LOWER_PRICE',
          oldPaidAmount: alreadyPaidForRefund,
          newRequiredAmount: requiredDepositForRefund,
        },
      });

      this.chatGateway.broadcastBalanceUpdate(
        customer._id.toString(),
        customer.wallet_balance,
        `Hoàn +${refundAmount.toLocaleString('vi-VN')} đ chênh lệch điều chỉnh Rank đơn #${order.orderCode || order._id.toString().slice(-6)}`,
      );
    }

    // Cập nhật giá mới cho đơn hàng chuẩn hóa tài chính (bảo toàn đầy đủ option_fees, phí sàn thực tế và 100% cọc nếu full-pay)
    if (mismatch?.isTargetExceeded) {
      // Trường hợp 3 & 4 (vượt mục tiêu và khách gửi tài khoản khác đúng rank khai):
      // Giữ nguyên giá trị đơn gốc, không thay đổi pricing
    } else if (mismatch?.newOrderTotal) {
      const updatedBase = Number(mismatch.newBasePrice ?? mismatch.newServiceAmount);
      const updatedOptions = Number(mismatch.newOptionFees ?? order.pricing.option_fees ?? 0);
      const updatedServiceTotal = Number(mismatch.newServiceAmount);
      const updatedPlatformFee = Number(mismatch.platformFee || 0);

      order.pricing.base_price = updatedBase;
      order.pricing.option_fees = updatedOptions;
      order.pricing.addons_cost = updatedOptions;
      order.pricing.service_amount = updatedServiceTotal;
      order.pricing.platform_fee = updatedPlatformFee;
      order.pricing.service_fee = updatedPlatformFee;
      if (typeof mismatch.platformFeePercent === 'number') {
        order.pricing.platform_fee_percent = mismatch.platformFeePercent;
      }
      order.pricing.total_amount = mismatch.newOrderTotal;
      order.pricing.deposit_amount = mismatch.requiredDeposit;
      if (typeof mismatch.depositPercent === 'number') {
        order.pricing.deposit_percent = mismatch.depositPercent;
      }
      order.pricing.remaining_amount = mismatch.remainingPayment;
      order.pricing.booster_earnings = updatedServiceTotal;
      order.pricing.booster_order_value = updatedServiceTotal;
      if (mismatch.remainingPayment <= 0) {
        order.payment = order.payment || ({} as any);
        order.payment.final_paid = true;
        order.pricing.settlement_status = SettlementStatus.SETTLED;
      }
      order.markModified('pricing');
    } else {
      order.pricing.total_amount = (order.pricing.total_amount || 0) + extraAmount;
      order.pricing.deposit_amount = (order.pricing.deposit_amount || 0) + extraAmount;
      order.pricing.base_price = (order.pricing.base_price || 0) + extraAmount;
      const addedEarnings = Math.round(extraAmount * 0.85);
      order.pricing.booster_earnings = (order.pricing.booster_earnings || 0) + addedEarnings;
      order.pricing.booster_order_value =
        (order.pricing.booster_order_value || order.pricing.base_price || 0) + addedEarnings;
      order.markModified('pricing');
    }

    // Cập nhật Rank thực tế & đồng bộ toàn bộ thông số sao/điểm/lộ trình vào order.details
    if (!order.details) order.details = {};
    if (!mismatch?.isTargetExceeded && order.mismatch_info?.verifiedRank) {
      const verifiedRankStr = order.mismatch_info.verifiedRank;
      const targetRankStr =
        order.mismatch_info.targetRank ||
        order.details.desired_rank ||
        order.details.desiredRank ||
        '';

      order.details.current_rank = verifiedRankStr;
      order.details.currentRank = verifiedRankStr;

      if (order.snapshot?.initialState) {
        order.snapshot.initialState.rankLabel = verifiedRankStr;
        order.snapshot.initialState.rankId = verifiedRankStr;
        order.snapshot.estimatedAmount = order.pricing.total_amount;
        order.snapshot.depositAmount = order.pricing.deposit_amount;
        order.markModified('snapshot');
      }

      // Đồng bộ toàn bộ thông số số sao / bảng đơn giá lũy tiến cho đơn Liên Quân (AOV)
      const orderGame = String(
        order.details?.game ||
          order.snapshot?.gameCode ||
          order.details?.gameCode ||
          order.game ||
          order.serviceType ||
          '',
      ).toUpperCase();
      const isAovOrder =
        orderGame === 'AOV' ||
        orderGame === 'LIENQUAN' ||
        orderGame.includes('LIÊN QUÂN') ||
        (order.serviceType || '').toLowerCase().includes('lienquan');
      const isStarOrPointOrder = Boolean(
        order.serviceType === 'NET_WINS' ||
          order.details?.is_point_boost ||
          order.details?.is_odd_star ||
          order.details?.calc_mode === 'BY_LP' ||
          order.details?.calc_mode === 'BY_STAR' ||
          order.details?.segment ||
          order.snapshot?.pricingModel === 'UNIT_BASED',
      );

      if (isAovOrder && isStarOrPointOrder && targetRankStr) {
        const existingRates: Record<string, number> = {};
        if (Array.isArray(order.details?.star_breakdown)) {
          for (const seg of order.details.star_breakdown) {
            if (seg?.tierId && Number(seg?.ratePerStar || seg?.rate) > 0) {
              existingRates[seg.tierId] = Number(seg.ratePerStar || seg.rate);
            }
          }
        }
        const starDiff = calculateAovStarDifferencePricing(
          verifiedRankStr,
          targetRankStr,
          Object.keys(existingRates).length > 0 ? existingRates : undefined,
        );

        if (starDiff.totalStars > 0) {
          const fromIdx = matchAovLadderIndex(verifiedRankStr);
          const fromStep = fromIdx >= 0 ? AOV_RANK_LADDER[fromIdx] : null;
          const isOddStar = Boolean(fromStep && !fromStep.isHighRank);

          order.details.start_lp = starDiff.startStars;
          order.details.current_lp = starDiff.startStars;
          order.details.current_points = starDiff.startStars;
          order.details.target_lp = starDiff.targetStars;
          order.details.desired_points = starDiff.targetStars;
          order.details.target_points = starDiff.totalStars;
          order.details.gained_points = starDiff.totalStars;
          order.details.num_games = starDiff.totalStars;
          order.details.star_breakdown = starDiff.breakdown;
          order.details.is_progressive_star = starDiff.isProgressive;
          order.details.is_odd_star = isOddStar;

          // Nếu Booster tự đề xuất giá thủ công, lấy đơn giá bình quân theo giá mới
          const finalServiceAmount = Number(mismatch?.newServiceAmount || starDiff.totalPrice);
          const effectiveUnit =
            finalServiceAmount > 0
              ? Math.round(finalServiceAmount / starDiff.totalStars)
              : starDiff.effectiveUnitPrice;
          order.details.unit_price_per_lp = effectiveUnit;
          order.details.unitPrice = effectiveUnit;
          order.details.rate = effectiveUnit;

          if (order.snapshot) {
            if (order.snapshot.initialState) {
              order.snapshot.initialState.lp = starDiff.startStars;
            }
            if (order.snapshot.targetState) {
              order.snapshot.targetState.lp = starDiff.targetStars;
            }
            order.snapshot.unitPrice = effectiveUnit;
            order.snapshot.estimatedAmount = order.pricing.total_amount;
            order.snapshot.depositAmount = order.pricing.deposit_amount;
            order.markModified('snapshot');
          }

          if (isOddStar && fromStep) {
            order.details.odd_star_details = {
              ...(order.details.odd_star_details || {}),
              startStepId: fromStep.id,
              startStepLabel: fromStep.label,
              currentStarsInDiv: starDiff.startStars,
              starsToAdd: starDiff.totalStars,
              targetStepLabel: targetRankStr,
              summaryText: `Từ ${verifiedRankStr} ➔ ${targetRankStr}`,
            };
          }
        }
      }
    }

    let accountUpdated = false;
    if (payload?.account_info) {
      const prevAcc = order.details.account_info || {};
      const nextUsername =
        payload.account_info.username !== undefined
          ? payload.account_info.username.trim()
          : prevAcc.username;
      const nextPassword =
        payload.account_info.password !== undefined
          ? payload.account_info.password.trim()
          : prevAcc.password;
      const nextPlatform =
        payload.account_info.platform !== undefined && payload.account_info.platform.trim()
          ? payload.account_info.platform.trim()
          : prevAcc.platform || 'Riot';

      if (
        nextUsername !== prevAcc.username ||
        nextPassword !== prevAcc.password ||
        nextPlatform !== prevAcc.platform
      ) {
        accountUpdated = true;
      }

      order.details.account_info = {
        ...prevAcc,
        platform: nextPlatform,
        username: nextUsername,
        password: nextPassword,
      };
    }

    if (payload?.server !== undefined && payload.server.trim()) {
      order.details.server = payload.server.trim();
    }
    if (payload?.note !== undefined && payload.note.trim()) {
      order.details.note = payload.note.trim();
    }

    order.markModified('details');

    order.status = OrderStatus.IN_PROGRESS;
    if (order.mismatch_info) {
      order.mismatch_info.resolvedAt = new Date();
      order.mismatch_info.resolutionAction = 'CONFIRMED';
      order.mismatch_info.status = 'CONFIRMED';
      order.markModified('mismatch_info');
    }

    if (!order.timeline) order.timeline = [];
    order.timeline.push({
      status: OrderStatus.IN_PROGRESS,
      timestamp: new Date(),
      actor: new Types.ObjectId(customerId),
      note: `Khách hàng đã chấp thuận báo giá mới, thanh toán phần chênh lệch ${extraAmount.toLocaleString('vi-VN')} đ${
        accountUpdated ? ' và gửi lại thông tin tài khoản game đúng mức Rank' : ''
      }. Đơn hàng tiếp tục cày.`,
    });

    await order.save();

    // Thông báo cho Booster
    if (order.boosterId) {
      const orderCodeDisplay = order.orderCode || order._id.toString().slice(-6).toUpperCase();
      this.notificationsService
        .notifyUser({
          userId: order.boosterId,
          title: accountUpdated
            ? '🎉 Khách đã bù phí & gửi lại tài khoản game!'
            : '🎉 Khách hàng đã thanh toán chênh lệch Rank!',
          message: accountUpdated
            ? `Khách hàng đơn #${orderCodeDisplay} đã bù ${extraAmount.toLocaleString('vi-VN')} đ và cập nhật lại thông tin đăng nhập tài khoản đúng Rank. Vui lòng kiểm tra thông tin mới và tiến hành cày ngay!`
            : `Khách hàng đơn #${orderCodeDisplay} đã bù ${extraAmount.toLocaleString('vi-VN')} đ cho Rank thực tế. Bạn có thể tiếp tục tiến hành cày ngay!`,
          type: 'ORDER_UPDATE',
          variant: 'success',
          link: `/orders/${order._id}`,
        })
        .catch(() => {});
    }

    this.chatGateway.broadcastBoosterJobsUpdated();

    return {
      success: true,
      message: accountUpdated
        ? 'Đã thanh toán chênh lệch và cập nhật lại tài khoản game cho Booster!'
        : 'Đã xác nhận báo giá mới và thanh toán phần chênh lệch thành công!',
      order,
    };
  }

  /**
   * Khách hàng hoặc Admin hủy đơn do sai lệch rank
   */
  async cancelMismatchOrder(orderId: string, userId: string, reason?: string) {
    const order = await this.orderModel.findById(orderId);
    if (!order) {
      throw new NotFoundException('Đơn hàng không tồn tại');
    }

    const user = await this.userModel.findById(userId).select('role').lean();
    const isCustomer = order.customerId?.toString() === userId;
    const isAdmin = user?.role === UserRole.ADMIN;

    if (!isCustomer && !isAdmin) {
      throw new ForbiddenException('Chỉ khách hàng hoặc Quản trị viên mới có thể hủy đơn sai lệch rank');
    }

    if (order.status !== OrderStatus.RANK_MISMATCH) {
      throw new BadRequestException('Đơn hàng không ở trạng thái sai lệch rank');
    }

    // Hoàn tiền cọc về ví cho khách
    const refundAmount = order.pricing?.deposit_amount || order.pricing?.total_amount || 0;
    if (refundAmount > 0) {
      const customer = await this.userModel.findById(order.customerId);
      if (customer) {
        customer.wallet_balance += refundAmount;
        await customer.save();

        await this.transactionModel.create({
          userId: customer._id,
          orderId: order._id,
          type: TransactionType.REFUND,
          amount: refundAmount,
          balanceAfter: customer.wallet_balance,
          status: TransactionStatus.SUCCESS,
          description: `Hoàn tiền cọc hủy đơn do sai lệch rank #${order.orderCode || order._id.toString().slice(-6)}: ${reason || 'Khách từ chối giá mới'}`,
        });
      }
    }

    order.status = OrderStatus.CANCELLED;
    if (order.mismatch_info) {
      order.mismatch_info.resolvedAt = new Date();
      order.mismatch_info.resolutionAction = 'CANCELLED';
      order.mismatch_info.status = 'CANCELLED';
      if (reason) {
        order.mismatch_info.note =
          (order.mismatch_info.note ? order.mismatch_info.note + ' | ' : '') + `Lý do hủy: ${reason}`;
      }
      order.markModified('mismatch_info');
    }

    if (!order.timeline) order.timeline = [];
    order.timeline.push({
      status: OrderStatus.CANCELLED,
      timestamp: new Date(),
      actor: new Types.ObjectId(userId),
      note: `Hủy đơn do sai lệch rank: ${reason || 'Khách hàng không đồng ý báo giá mới'}. Đã hoàn ${refundAmount.toLocaleString('vi-VN')} đ về ví khách.`,
    });

    await order.save();

    // Thông báo cho Booster
    if (order.boosterId) {
      const orderCodeDisplay = order.orderCode || order._id.toString().slice(-6).toUpperCase();
      this.notificationsService
        .notifyUser({
          userId: order.boosterId,
          title: 'Đơn hàng đã bị hủy do sai lệch rank',
          message: `Đơn hàng #${orderCodeDisplay} đã được hủy và hoàn tiền lại cho khách hàng.`,
          type: 'ORDER_UPDATE',
          variant: 'info',
          link: `/orders/${order._id}`,
        })
        .catch(() => {});
    }

    this.chatGateway.broadcastBoosterJobsUpdated();

    return {
      success: true,
      message: 'Đã hủy đơn hàng và hoàn lại tiền cọc về ví',
      order,
    };
  }
}
