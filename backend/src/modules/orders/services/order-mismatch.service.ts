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
export class OrderMismatchService {
  private readonly logger = new Logger(OrderMismatchService.name);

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
