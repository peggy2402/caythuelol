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
import { IUser, UserRole } from '../../../database/schemas/User';
import {
  ITransaction,
  TransactionType,
  TransactionStatus,
} from '../../../database/schemas/Transaction';
import { MailService } from '../../../common/mail.service';
import { DiscordService } from '../../../common/discord.service';
import { findCoachingScheduleConflict } from '../../../common/utils/coaching-schedule.util';
import { EventBudgetService } from '../../../common/event-budget.service';
import { MarketingBotService } from '../../marketing/marketing-bot.service';
import { FinanceV2Service } from '../../finance-v2/finance-v2.service';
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
export class OrderCheckoutService {
  private readonly logger = new Logger(OrderCheckoutService.name);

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
    private eventBudgetService: EventBudgetService,
    private marketingBotService: MarketingBotService,
    private financeV2Service: FinanceV2Service,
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

    const isQuoteOrder = Boolean(
      rawPricing.pricing_mode === 'QUOTE' ||
        details?.pricing_mode === 'QUOTE' ||
        (String(serviceType || '').toLowerCase().includes('top-tuong') && totalAmount <= 0),
    );

    if (!serviceType || !details || (!isQuoteOrder && totalAmount <= 0)) {
      throw new BadRequestException('Vui lòng cung cấp đầy đủ thông tin đơn hàng');
    }

    if (isQuoteOrder) {
      if (!details?.selected_champion?.name || !details?.target_badge || !details?.current_rank) {
        throw new BadRequestException(
          'Vui lòng chọn đầy đủ Rank hiện tại, Lực chiến, Tướng và Cục Top mong muốn!',
        );
      }
      if (!details?.proof_image || typeof details.proof_image !== 'string' || !details.proof_image.trim()) {
        throw new BadRequestException(
          'Vui lòng tải ảnh chụp màn hình Tướng trong game (hiển thị Rank & Chiến lực) để Booster xác minh báo giá!',
        );
      }
    }

    if (boosterId && boosterId === userId) {
      throw new BadRequestException('Bạn không thể tự thuê chính mình!');
    }

    const session = await this.connection.startSession();
    session.startTransaction();

    try {
      const user = await this.userModel.findById(userId).session(session);
      if (!user) throw new NotFoundException('Không tìm thấy người dùng');

      if (user.role === UserRole.BOOSTER) {
        throw new ForbiddenException(
          'Tài khoản Booster không thể đặt đơn dịch vụ cày thuê (kể cả tự đặt hoặc thuê Booster khác). Vui lòng dùng tài khoản Khách hàng!',
        );
      }

      const basePriceEarly = Number(pricing.basePrice || pricing.base_price || 0);
      const optionFeesEarly = Number(pricing.optionFees || pricing.option_fees || pricing.addons_cost || 0);
      const listedPriceEarly = Number(
        pricing.listed_price || pricing.original_price || (basePriceEarly + optionFeesEarly) || totalAmount,
      );
      const existingDiscountEarly = Number(pricing.discount_amount || 0);
      const rawCouponEarly = String(pricing.coupon_code || body.coupon_applied || '').trim().toUpperCase();

      // Áp dụng & trích ngân sách sự kiện hệ thống (Giờ Vàng / Voucher sự kiện) nếu khách đã tham gia sự kiện
      const eventBenefit = await this.eventBudgetService.applyOrderEventBenefits({
        userId,
        listEventJoined: Array.isArray((user as any).listEventJoined)
          ? (user as any).listEventJoined
          : [],
        listedPrice: listedPriceEarly,
        couponCode: rawCouponEarly || undefined,
        existingCouponDiscount: existingDiscountEarly,
        session,
      });

      // Tự động áp dụng chiết khấu hội viên VIP còn hạn (Sàn tài trợ 100%, giữ nguyên thu nhập Booster)
      const vipNow = new Date();
      const isVipActive = Boolean(
        (user as any).vip_info?.is_vip &&
          (user as any).vip_info?.end_date &&
          new Date((user as any).vip_info.end_date) > vipNow,
      );
      const vipDiscountPercent = isVipActive
        ? Math.min(20, Math.max(0, Number((user as any).vip_info?.discount_percent || 10)))
        : 0;
      const priceAfterEvent = Math.max(0, totalAmount - eventBenefit.eventDiscountAmount);
      const vipDiscountAmount =
        vipDiscountPercent > 0
          ? Math.min(priceAfterEvent, Math.round((listedPriceEarly * vipDiscountPercent) / 100))
          : 0;
      const totalPlatformAutoDiscount = eventBenefit.eventDiscountAmount + vipDiscountAmount;

      const effectiveTotalAmount = Math.max(0, totalAmount - totalPlatformAutoDiscount);
      const rawAmountToDeduct = pricing.deposit_amount || pricing.total_amount;
      const isFullPaymentOrder = rawAmountToDeduct >= totalAmount;
      const depositPercentNormalized = isFullPaymentOrder
        ? 100
        : Math.max(1, Math.min(100, Number(pricing.deposit_percent) || 30));
      const amountToDeduct = isFullPaymentOrder
        ? effectiveTotalAmount
        : Math.min(
            effectiveTotalAmount,
            Math.max(0, Math.round((effectiveTotalAmount * depositPercentNormalized) / 100)),
          );

      const isV2 = await this.financeV2Service.isV2Enabled();

      if (isV2 && !(user as any).isTestAccount) {
        const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
        const pendingPaymentCount = await this.orderModel
          .countDocuments({
            customerId: user._id,
            status: OrderStatus.PENDING_PAYMENT,
            createdAt: { $gte: oneHourAgo },
          })
          .session(session);
        if (pendingPaymentCount >= 2) {
          throw new BadRequestException(
            'Bạn đang có 2 đơn hàng chờ thanh toán chưa hoàn tất. Vui lòng quét mã thanh toán hoặc hủy đơn cũ tại mục Đơn hàng trước khi đặt thêm.',
          );
        }
      }

      if (!isV2 && user.wallet_balance < amountToDeduct) {
        throw new BadRequestException({
          statusCode: 400,
          message: 'Số dư ví không đủ để thanh toán. Vui lòng nạp thêm tiền.',
          insufficientBalance: true,
          requiredAmount: amountToDeduct,
          currentBalance: user.wallet_balance,
          missingAmount: amountToDeduct - user.wallet_balance,
        });
      }

      const isCoachingOrder =
        String(serviceType || '').toUpperCase() === 'COACHING' || Boolean(details?.is_coaching);
      if (isCoachingOrder) {
        const verifiedDiscordId = user.profile?.discord_oauth?.discord_user_id;
        if (details && typeof details === 'object') {
          if (verifiedDiscordId) {
            details.customer_discord_user_id = verifiedDiscordId;
          }
          if (!details.discord_id && user.profile?.discord_oauth?.username) {
            details.discord_id = user.profile.discord_oauth.username;
          }
        }
        // Chống trùng lịch Coaching (chạy trực tiếp trong MongoDB Transaction để chống Race Condition)
        if (boosterId && details?.scheduled_start_at) {
          const requestedStart = new Date(details.scheduled_start_at);
          const requestedHours = Number(details.hours || details.steps_count || 1);
          const conflict = await findCoachingScheduleConflict({
            orderModel: this.orderModel,
            boosterId,
            startAt: requestedStart,
            hours: requestedHours,
            session,
          });
          if (conflict) {
            throw new BadRequestException(conflict.message);
          }
        }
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
        discountAmount: Number(pricing.discount_amount || 0) + eventBenefit.eventDiscountAmount,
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
        depositPercent: depositPercentNormalized,
        estimatedAmount: effectiveTotalAmount,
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

      const selectedBoosterDoc = validBoosterId
        ? await this.userModel
            .findById(validBoosterId)
            .select('isTestAccount')
            .session(session)
            .lean()
        : null;
      const isTestOrder = Boolean(
        (user as any).isTestAccount ||
          (selectedBoosterDoc as any)?.isTestAccount ||
          details?.isTest ||
          details?.is_test,
      );

      const basePrice = Number(pricing.basePrice || pricing.base_price || 0);
      const optionFees = Number(pricing.optionFees || pricing.option_fees || pricing.addons_cost || 0);
      const listedPrice = Number(pricing.listed_price || pricing.original_price || (basePrice + optionFees) || totalAmount);
      const discountAmount = Number(pricing.discount_amount || 0) + totalPlatformAutoDiscount;
      let serviceFee = Number(pricing.service_fee || 0);

      // Phân bổ tài chính & chống lỗ hổng tài trợ Voucher (SERVER-AUTHORITATIVE):
      // TUYỆT ĐỐI không tin pricing.funding_source từ client.
      // Chỉ các nguồn do Sàn xác thực trên server (LRV-* tích điểm, Sự kiện/Voucher sàn, VIP) mới được tính là PLATFORM.
      // Mọi mã giảm giá riêng của Booster (VD: VIXIBTRH) BẮT BUỘC trừ trực tiếp vào thu nhập của Booster!
      const rawCoupon = String(pricing.coupon_code || body.coupon_applied || '').trim().toUpperCase();
      const clientCouponDiscount = Math.max(0, Math.round(Number(pricing.discount_amount || 0)));
      const isServerVerifiedPlatformCoupon =
        Boolean(rawCoupon && rawCoupon.startsWith('LRV-')) ||
        Boolean(eventBenefit.voucherEventId);

      let fundingSource: 'PLATFORM' | 'BOOSTER' | 'SHARED' | null = null;
      let platformSubsidy = 0;
      let boosterDiscount = 0;
      let boosterEarnings = 0;

      if (discountAmount > 0 || rawCoupon) {
        if (isServerVerifiedPlatformCoupon) {
          platformSubsidy = discountAmount;
          boosterDiscount = 0;
          fundingSource = 'PLATFORM';
        } else if (clientCouponDiscount > 0) {
          // Mã giảm giá riêng của Booster -> Booster tự chịu 100% khoản giảm giá này
          boosterDiscount = clientCouponDiscount;
          platformSubsidy = totalPlatformAutoDiscount;
          fundingSource = platformSubsidy > 0 ? 'SHARED' : 'BOOSTER';
        } else if (totalPlatformAutoDiscount > 0) {
          platformSubsidy = totalPlatformAutoDiscount;
          boosterDiscount = 0;
          fundingSource = 'PLATFORM';
        }

        // Bất biến kế toán:
        // - Sàn bù 100% (PLATFORM): Booster nhận đủ giá niêm yết (listedPrice)
        // - Booster tự giảm (BOOSTER / SHARED): Khấu trừ boosterDiscount trực tiếp vào thu nhập Booster
        boosterEarnings = Math.max(
          0,
          (listedPrice > 0 ? listedPrice : Math.max(0, effectiveTotalAmount - serviceFee + discountAmount)) -
            boosterDiscount,
        );
      } else {
        // Đơn không áp voucher / sự kiện
        fundingSource = null;
        platformSubsidy = 0;
        boosterDiscount = 0;
        if (serviceFee > 0) {
          boosterEarnings = Math.max(0, effectiveTotalAmount - serviceFee);
        } else {
          boosterEarnings = listedPrice > 0 ? listedPrice : effectiveTotalAmount;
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
        status: isQuoteOrder
          ? OrderStatus.AWAITING_QUOTE
          : isV2
            ? OrderStatus.PENDING_PAYMENT
            : OrderStatus.PAID,
        isTest: isTestOrder,
        pricing: isQuoteOrder
          ? {
              pricing_mode: 'QUOTE',
              base_price: 0,
              option_fees: 0,
              addons_cost: 0,
              service_amount: 0,
              service_fee: 0,
              platform_fee: 0,
              platform_fee_percent: resolvedPlatformFeePercent,
              original_price: 0,
              listed_price: 0,
              total_amount: 0,
              final_amount: 0,
              deposit_amount: 0,
              remaining_amount: 0,
              discount_amount: 0,
              booster_order_value: 0,
              booster_earnings: 0,
              settlement_status: SettlementStatus.NOT_SETTLED,
            }
          : {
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
              total_amount: effectiveTotalAmount,
              final_amount: effectiveTotalAmount,
              deposit_amount: amountToDeduct,
              remaining_amount: Math.max(0, effectiveTotalAmount - amountToDeduct),
              discount_amount: discountAmount,
              funding_source: fundingSource,
              platform_subsidy: platformSubsidy,
              event_subsidy_id: eventBenefit.eventId,
              event_subsidy_amount: eventBenefit.eventDiscountAmount,
              event_voucher_event_id: eventBenefit.voucherEventId,
              event_voucher_amount: eventBenefit.voucherEventAmount,
              booster_discount: boosterDiscount,
              booster_order_value: boosterOrderValue,
              booster_earnings: boosterEarnings,
              settlement_status: isV2
                ? SettlementStatus.NOT_SETTLED
                : amountToDeduct >= effectiveTotalAmount
                  ? SettlementStatus.SETTLED
                  : SettlementStatus.DEPOSIT_HELD,
            },
        payment: isQuoteOrder || isV2
          ? {
              is_locked: false,
              deposit_paid: false,
              final_paid: false,
              booster_received_pending: false,
            }
          : {
              is_locked: true,
              deposit_paid: true,
              final_paid: amountToDeduct >= effectiveTotalAmount,
              booster_received_pending: false,
            },
        snapshot: orderSnapshot,
        details,
        options,
        timeline: [
          {
            status: isQuoteOrder
              ? OrderStatus.AWAITING_QUOTE
              : isV2
                ? OrderStatus.PENDING_PAYMENT
                : OrderStatus.PAID,
            timestamp: new Date(),
            actor: user._id,
            note: isQuoteOrder
              ? 'Khách hàng đã gửi yêu cầu báo giá dịch vụ Cày Top Tướng — đang chờ Booster báo giá'
              : isV2
                ? 'Đơn hàng được khởi tạo — chờ khách hàng thanh toán trực tiếp theo mã đơn (Model B)'
                : eventBenefit.eventDiscountAmount > 0
                  ? `Khách hàng thanh toán qua Escrow Hold (Trợ giá sự kiện "${eventBenefit.eventTitle}": -${eventBenefit.eventDiscountAmount.toLocaleString('vi-VN')} đ trích từ ngân sách hệ thống)`
                  : 'Khách hàng thanh toán đặt cọc đơn hàng thành công qua Escrow Hold',
          },
        ],
      });

      await newOrder.save({ session });

      if (!isQuoteOrder && pricing.coupon_code && String(pricing.coupon_code).toUpperCase().startsWith('LRV-')) {
        await this.loyaltyService.markVoucherUsed(
          userId,
          pricing.coupon_code,
          newOrder._id as Types.ObjectId,
          session,
        );
      }

      if (!isQuoteOrder && !isV2) {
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
              isTest: isTestOrder,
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
      }

      await session.commitTransaction();

      if (isQuoteOrder) {
        this.chatGateway.broadcastBoosterJobsUpdated();
        return {
          success: true,
          isQuoteRequest: true,
          message: 'Đã gửi yêu cầu nhận báo giá! Booster sẽ sớm xem xét và báo giá cho bạn.',
          order: newOrder,
        };
      }

      if (isV2) {
        const paymentIntent = await this.financeV2Service.createOrderPaymentIntent(
          newOrder._id.toString(),
          user._id.toString(),
        );
        return {
          success: true,
          requiresDirectPayment: true,
          message: 'Đơn hàng đã được khởi tạo. Vui lòng quét mã VietQR để hoàn tất thanh toán.',
          payment: paymentIntent.payment,
          bankInfo: (paymentIntent as any).bankInfo || null,
          order: newOrder,
        };
      }

      // Loại 1 (Realtime): Bắn thông báo đơn hàng mới ngay lập tức qua Marketing Bot (Telegram)
      if (!isTestOrder) {
        void this.marketingBotService.notifyNewOrderRealtime({
          gameCode: (orderSnapshot.gameCode || 'LOL').toUpperCase(),
          customerUsername: user.username,
          serviceName: String(body.serviceName || serviceType || 'Cày Rank Cấp Bậc'),
        });
      }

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
            isTestAccount: isTestOrder ? true : { $ne: true },
          })
          .select('_id username email booster_info.service_settings.selectedGames')
          .lean()
          .then(async (boosters) => {
            const normTarget = gameCodeUpper === 'LMHT' ? 'LOL' : gameCodeUpper === 'LIENQUAN' ? 'AOV' : gameCodeUpper;
            const eligibleBoosters = boosters.filter((b: any) => {
              const selected: string[] = b.booster_info?.service_settings?.selectedGames || [];
              if (!Array.isArray(selected) || selected.length === 0) return true;
              return selected.some((g: any) => {
                const c = (typeof g === 'string' ? g : g?.gameCode || '').toUpperCase().trim();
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

              // Gửi Email bất đồng bộ theo từng batch 5 Booster để không nghẽn SMTP và không làm chậm checkout
              const emailTargets = eligibleBoosters.filter((b: any) => Boolean(b.email));
              const serviceDisplay = String(body.serviceName || serviceType || 'Cày thuê')
                .replace(/_/g, ' ')
                .replace(/-/g, ' ');
              const earningsAmount = newOrder.pricing?.booster_earnings || 0;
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
            this.chatGateway.broadcastBoosterJobsUpdated();
          })
          .catch(() => {});
      }

      // Bắn thông báo đơn mới về Discord Admin (bỏ qua nếu là đơn Test/Sandbox)
      if (!isTestOrder) {
        this.discordService.notifyNewOrder({
          orderCode: orderCodeDisplay,
          customerName: user.username,
          game: gameDisplay,
          serviceName: serviceType + routeText,
          totalAmount,
          depositAmount: amountToDeduct,
        }).catch(() => {});
      }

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
      .select('-match_history.detail')
      .populate('customerId', 'username profile.avatar email')
      .populate(
        'boosterId',
        'username profile.avatar booster_info.ingame_name booster_info.tier booster_info.tierName booster_info.rating booster_info.completed_orders booster_info.isReady booster_info.currentRank booster_info.highestRank',
      )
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
        .select('displayName avatar tier tierName rating completedOrders currentRank highestRank performanceScore globalRank')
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

  async cancelOrder(
    orderId: string,
    userId: string,
    reason?: string,
    customerBankInfo?: { bankName?: string; accountNumber?: string; accountHolder?: string },
  ) {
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

    // Cho phép Khách hàng hủy đơn Coaching & hoàn 100% nếu đã quá giờ hẹn >= 24h mà chưa bắt đầu & chưa có thời lượng học chung
    const isCoachingOrder =
      order.serviceType === 'COACHING' || Boolean((order.details as any)?.is_coaching);
    const scheduledStartMs = (order.details as any)?.scheduled_start_at
      ? new Date((order.details as any).scheduled_start_at).getTime()
      : NaN;
    const voiceOverlapSeconds = Number((order.details as any)?.voice_attendance?.overlapSeconds || 0);
    const isCoachingOverdue24h =
      !Number.isNaN(scheduledStartMs) && Date.now() - scheduledStartMs >= 24 * 60 * 60 * 1000;
    const canCancelOverdueCoaching =
      isCoachingOrder &&
      order.status === OrderStatus.APPROVED &&
      (Boolean((order.details as any)?.customer_can_cancel_overdue) || isCoachingOverdue24h) &&
      voiceOverlapSeconds < 60 &&
      !wasCompletedOrPaidToBooster;

    if (
      !['PENDING_PAYMENT', 'PAID'].includes(order.status) &&
      !canCancelDuringBoosterDispute &&
      !canCancelOverdueCoaching
    ) {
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
      (order.status === OrderStatus.PAID || canCancelDuringBoosterDispute || canCancelOverdueCoaching);

    const isV2Cancel = await this.financeV2Service.isV2Enabled();

    // Hoàn lại tiền vào ví khách hàng (V1) hoặc tạo yêu cầu hoàn tiền về TK gốc (V2)
    if (shouldRefund) {
      const cancelDesc = canCancelOverdueCoaching
        ? `Hoàn tiền 100% đơn Coaching #${order.orderCode || order._id.toString().slice(-6)} do quá hạn 24 giờ chưa bắt đầu`
        : canCancelDuringBoosterDispute
          ? `Hoàn tiền 100% đơn hàng #${order.orderCode || order._id.toString().slice(-6)} do khách hủy khi Booster báo sự cố tài khoản (chưa cày)`
          : `Hoàn tiền 100% đơn hàng ${order.orderCode || order._id} do khách hủy trước khi nhận việc`;

      if (isV2Cancel) {
        const cleanBank = {
          bankName: String(
            customerBankInfo?.bankName || user.profile?.bank_info?.bankName || '',
          ).trim(),
          accountNumber: String(
            customerBankInfo?.accountNumber || user.profile?.bank_info?.accountNumber || '',
          ).trim(),
          accountHolder: String(
            customerBankInfo?.accountHolder || user.profile?.bank_info?.accountHolder || '',
          ).trim(),
        };

        if (!cleanBank.bankName || !cleanBank.accountNumber || !cleanBank.accountHolder) {
          throw new BadRequestException({
            statusCode: 400,
            requiresBankInfo: true,
            message:
              'Vui lòng nhập đầy đủ thông tin tài khoản ngân hàng (Tên ngân hàng, Số tài khoản, Tên chủ tài khoản) để Admin chuyển khoản hoàn tiền!',
          });
        }

        // Lưu lại vào hồ sơ user nếu chưa có hoặc khách vừa cập nhật STK mới
        if (
          customerBankInfo?.bankName &&
          customerBankInfo?.accountNumber &&
          customerBankInfo?.accountHolder
        ) {
          if (!user.profile) (user as any).profile = {};
          user.profile.bank_info = cleanBank;
          user.markModified('profile');
          await user.save();
        }

        await this.financeV2Service.createSystemRefundRecord({
          orderId: order._id.toString(),
          customerId: user._id.toString(),
          refundAmount,
          reason: cancelDesc,
          isTest: Boolean(order.isTest),
          customerBankInfo: cleanBank,
        });
      } else {
        user.wallet_balance = (user.wallet_balance || 0) + refundAmount;
        await user.save();

        await this.transactionModel.create({
          userId: user._id,
          orderId: order._id,
          type: TransactionType.REFUND,
          amount: refundAmount,
          balanceAfter: user.wallet_balance,
          status: TransactionStatus.SUCCESS,
          description: cancelDesc,
          metadata: {
            orderId: order._id,
            orderCode: order.orderCode,
            reason: reason || (canCancelOverdueCoaching ? 'Đơn Coaching quá hạn 24h chưa bắt đầu' : 'Khách hàng tự hủy đơn'),
          },
        });
      }
    }

    order.status = OrderStatus.CANCELLED;
    if (order.pricing) {
      order.pricing.settlement_status = shouldRefund && isV2Cancel ? SettlementStatus.REFUND_NEEDED : SettlementStatus.REFUNDED;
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
      note: canCancelOverdueCoaching
        ? `Khách hàng hủy đơn Coaching quá hạn 24 giờ chưa bắt đầu${reason ? `: ${reason}` : ''} — Đã hoàn 100% tiền về ví.`
        : canCancelDuringBoosterDispute
          ? `Khách hàng chủ động hủy đơn sau báo cáo sự cố tài khoản từ Booster${reason ? `: ${reason}` : ''} — Đã hoàn 100% tiền về ví.`
          : reason
            ? `Khách hàng hủy đơn: ${reason}`
            : 'Khách hàng đã hủy đơn và nhận lại 100% tiền thanh toán vào ví',
    });

    await order.save();

    // Dọn phòng Voice & Discord Event nếu hủy đơn Coaching
    if (isCoachingOrder) {
      const voiceChannelId = (order.details as any)?.discord_voice_channel_id;
      const eventId = (order.details as any)?.discord_event_id;
      if (eventId) {
        this.discordService.deleteCoachingScheduledEvent(eventId).catch(() => {});
      }
      if (voiceChannelId) {
        this.discordService.deleteCoachingRoom(voiceChannelId).catch(() => {});
      }
    }

    if ((canCancelDuringBoosterDispute || canCancelOverdueCoaching) && order.boosterId) {
      const orderCodeDisplay = order.orderCode || order._id.toString().slice(-6).toUpperCase();
      this.notificationsService
        .notifyUser({
          userId: order.boosterId,
          title: canCancelOverdueCoaching
            ? `Đơn Coaching #${orderCodeDisplay} đã bị hủy (quá hạn 24h)`
            : `Đơn #${orderCodeDisplay} đã được khách hủy`,
          message: canCancelOverdueCoaching
            ? `Khách hàng đã hủy đơn Coaching #${orderCodeDisplay} do quá 24 giờ so với giờ hẹn nhưng buổi học chưa được bắt đầu.`
            : `Khách hàng đã chủ động hủy đơn hàng #${orderCodeDisplay} sau báo cáo sự cố tài khoản của bạn. Khiếu nại đã được đóng tự động.`,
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

}
