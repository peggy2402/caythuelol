import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { JwtService } from '@nestjs/jwt';

import { IUser, UserRole } from '../../../database/schemas/User';
import { IBoosterProfile } from '../../../database/schemas/BoosterProfile';
import { IBoosterApplication } from '../../../database/schemas/BoosterApplication';
import { IOrder, OrderStatus } from '../../../database/schemas/Order';
import { ITransaction, TransactionType, TransactionStatus } from '../../../database/schemas/Transaction';
import { DEFAULT_AOV_STAR_RATES } from '../../../common/aov.config';
import { AOV_TOP_BADGES_MAP } from '../../../common/aov-top-badges';
import { NotificationsService } from '../../notifications/notifications.service';
import { ChatGateway } from '../../chat/chat.gateway';
import { DEFAULT_SERVICE_SETTINGS } from './booster-constants';

@Injectable()
export class BoosterWorkspaceService {
  constructor(
    @InjectModel('User') private userModel: Model<IUser>,
    @InjectModel('BoosterProfile') private boosterProfileModel: Model<IBoosterProfile>,
    @InjectModel('BoosterApplication') private boosterAppModel: Model<IBoosterApplication>,
    @InjectModel('Order') private orderModel: Model<IOrder>,
    @InjectModel('Transaction') private transactionModel: Model<ITransaction>,
    private jwtService: JwtService,
    private notificationsService: NotificationsService,
    private chatGateway: ChatGateway,
  ) {}

  async toggleAvailability(userId: string, isReady: boolean) {
    const user = await this.userModel.findById(userId);
    if (!user) throw new NotFoundException('Không tìm thấy người dùng');

    if (!user.booster_info) user.booster_info = {};
    user.booster_info.isReady = isReady;
    await this.userModel.collection.updateOne(
      { _id: user._id },
      { $set: { 'booster_info.isReady': isReady } },
    );

    return { success: true, isReady };
  }

  private isJobEligibleForBooster(job: any, serviceSettings: any): boolean {
    const normalizeGameCode = (c?: string) => {
      const code = (c || '').toUpperCase().trim();
      if (code === 'LMHT' || code === 'LOL') return 'LOL';
      if (code === 'DTCL' || code === 'TFT') return 'TFT';
      if (code === 'LIENQUAN' || code === 'AOV') return 'AOV';
      if (code === 'TOCCHIEN' || code === 'WILDRIFT') return 'WILDRIFT';
      if (code === 'FCO' || code === 'FCONLINE') return 'FCONLINE';
      if (code === 'VALORANT' || code === 'VAL') return 'VALORANT';
      return code;
    };

    const normalizeServiceType = (t?: string) => {
      return (t || '').toLowerCase().trim().replace(/[\s_-]+/g, '');
    };

    const selectedGames: string[] = Array.isArray(serviceSettings?.selectedGames)
      ? serviceSettings.selectedGames.map((g: any) =>
        normalizeGameCode(typeof g === 'string' ? g : g.gameCode),
      )
      : [];

    const customServices: any[] = Array.isArray(serviceSettings?.customServices)
      ? serviceSettings.customServices
      : [];

    const jobGame = normalizeGameCode(
      job.snapshot?.gameCode || job.details?.game || 'LOL',
    );
    const jobService = normalizeServiceType(
      job.serviceType || job.snapshot?.serviceSlug || '',
    );

    // 1. Kiểm tra tựa game: Nếu booster đã có danh sách game được chọn, game đơn hàng phải thuộc danh sách đó
    if (selectedGames.length > 0 && !selectedGames.includes(jobGame)) {
      return false;
    }

    // 2. Kiểm tra dịch vụ cụ thể:
    if (customServices.length > 0) {
      const gameServices = customServices.filter(
        (s: any) => normalizeGameCode(s.gameCode) === jobGame,
      );

      // Nếu booster có cấu hình cho tựa game này:
      // Phải có ít nhất một dịch vụ tương ứng và đang được BẬT (isActive !== false)
      if (gameServices.length > 0) {
        const matchingActiveService = gameServices.find((s: any) => {
          if (s.isActive === false) return false;
          const sType = normalizeServiceType(s.serviceType || s.slug || s.name || s.id);
          return (
            sType === jobService ||
            jobService.includes(sType) ||
            sType.includes(jobService)
          );
        });
        return !!matchingActiveService;
      }

      // Nếu trong customServices không có dịch vụ nào cho tựa game này -> không đủ điều kiện
      return false;
    }

    // 3. Fallback cho enabledServices (nếu chưa dùng customServices)
    if (Array.isArray(serviceSettings?.enabledServices) && serviceSettings.enabledServices.length > 0) {
      const hasActive = serviceSettings.enabledServices.some((s: string) => {
        const sType = normalizeServiceType(s);
        return sType === jobService || jobService.includes(sType) || sType.includes(jobService);
      });
      return hasActive;
    }

    // Mặc định: Nếu chưa cấu hình hoặc đã tắt hết dịch vụ -> không nhận đơn công khai
    return false;
  }

  async getJobMarket(userId: string, countOnly = false) {
    const user = await this.userModel
      .findById(userId)
      .select('booster_info.service_settings isTestAccount')
      .lean();
    const serviceSettings = user?.booster_info?.service_settings || {};
    const testScopeFilter = user?.isTestAccount
      ? { isTest: true }
      : { isTest: { $ne: true } };

    if (countOnly) {
      const [directCount, rawPublicSlim] = await Promise.all([
        this.orderModel.countDocuments({
          ...testScopeFilter,
          status: { $in: [OrderStatus.PAID, OrderStatus.AWAITING_QUOTE] },
          boosterId: new Types.ObjectId(userId),
        }),
        this.orderModel
          .find({
            ...testScopeFilter,
            status: { $in: [OrderStatus.PAID, OrderStatus.AWAITING_QUOTE] },
            $or: [{ boosterId: null }, { boosterId: { $exists: false } }],
          })
          .select('serviceType snapshot.gameCode details.game details.gameCode')
          .lean(),
      ]);

      const publicCount = rawPublicSlim.filter((job) =>
        this.isJobEligibleForBooster(job, serviceSettings),
      ).length;

      return {
        success: true,
        count: directCount + publicCount,
        directCount,
        publicCount,
      };
    }

    const [rawDirectRequests, rawPublicJobs] = await Promise.all([
      this.orderModel
        .find({
          ...testScopeFilter,
          status: { $in: [OrderStatus.PAID, OrderStatus.AWAITING_QUOTE] },
          boosterId: new Types.ObjectId(userId),
        })
        .select('-match_history -timeline -details.account_info -details.account_password -details.account_username')
        .populate('customerId', 'username profile.avatar')
        .sort({ createdAt: -1 })
        .lean(),
      this.orderModel
        .find({
          ...testScopeFilter,
          status: { $in: [OrderStatus.PAID, OrderStatus.AWAITING_QUOTE] },
          $or: [{ boosterId: null }, { boosterId: { $exists: false } }],
        })
        .select('-match_history -timeline -details.account_info -details.account_password -details.account_username')
        .populate('customerId', 'username profile.avatar')
        .sort({ createdAt: -1 })
        .lean(),
    ]);

    // Lọc đơn công khai: CHỈ hiển thị các đơn thuộc tựa game và dịch vụ mà booster đang BẬT (isActive = true)
    const eligiblePublicJobs = rawPublicJobs.filter((job) =>
      this.isJobEligibleForBooster(job, serviceSettings),
    );

    // Bảo mật: Ẩn thông tin tài khoản game (username, password) cho đến khi Booster thực sự nhận đơn
    const sanitizeJob = (job: any) => {
      const sanitized = { ...job };
      if (sanitized.pricing) {
        const total = Number(sanitized.pricing.total_amount || 0);
        let serviceFee = Number(sanitized.pricing.service_fee || 0);
        let netOrderValue = Number(sanitized.pricing.booster_order_value || 0);

        if (!netOrderValue) {
          if (serviceFee > 0) {
            netOrderValue = Math.max(0, total - serviceFee);
          } else if (sanitized.pricing.original_price && Number(sanitized.pricing.original_price) < total) {
            netOrderValue = Number(sanitized.pricing.original_price) - Number(sanitized.pricing.discount_amount || 0);
            serviceFee = total - netOrderValue;
          } else if (sanitized.pricing.booster_earnings && Number(sanitized.pricing.booster_earnings) > 0) {
            const candidateFromEarnings = Math.round(Number(sanitized.pricing.booster_earnings) / 0.85);
            if (candidateFromEarnings < total && Math.abs(Math.round(candidateFromEarnings * 0.85) - Number(sanitized.pricing.booster_earnings)) <= 5) {
              netOrderValue = candidateFromEarnings;
              serviceFee = total - netOrderValue;
            }
          }

          if (!netOrderValue) {
            const basePrice = Number(sanitized.pricing.base_price || 0);
            const optionFees = Number(sanitized.pricing.option_fees || sanitized.pricing.addons_cost || 0);
            if (basePrice > 0 && basePrice + optionFees > 0 && basePrice + optionFees < total) {
              netOrderValue = basePrice + optionFees;
              serviceFee = total - netOrderValue;
            }
          }

          if (!netOrderValue && sanitized.pricing.platform_fee_percent && sanitized.pricing.platform_fee_percent > 0) {
            netOrderValue = Math.round(total / (1 + Number(sanitized.pricing.platform_fee_percent) / 100));
            serviceFee = total - netOrderValue;
          }

          if (!netOrderValue && total > 0) {
            const candidate = Math.round(total / 1.02);
            if (Math.abs(total - Math.round(candidate * 1.02)) <= 2) {
              netOrderValue = candidate;
              serviceFee = total - candidate;
            } else {
              netOrderValue = total;
            }
          }
        }

        sanitized.pricing = {
          ...sanitized.pricing,
          service_fee: serviceFee,
          booster_order_value: netOrderValue,
          booster_earnings: Number(sanitized.pricing.booster_order_value || netOrderValue),
        };
      }
      if (sanitized.details) {
        sanitized.details = { ...sanitized.details };
        if (sanitized.details.account_info) {
          sanitized.details.account_info = {
            platform: sanitized.details.account_info.platform || 'Riot',
            username: '*** (Nhận đơn để xem)',
            password: '••••••••',
          };
        }
        delete sanitized.details.account_username;
        delete sanitized.details.account_password;
      }
      delete sanitized.account_credentials;
      return sanitized;
    };

    const directRequests = rawDirectRequests.map(sanitizeJob);
    const publicJobs = eligiblePublicJobs.map(sanitizeJob);

    return {
      success: true,
      directRequests,
      publicJobs,
      orders: publicJobs,
    };
  }

  async claimJob(
    orderId: string,
    boosterId: string,
    quoteAmount?: number,
    proposedTargetBadge?: string,
    quoteNote?: string,
  ) {
    let filter: any;
    if (Types.ObjectId.isValid(orderId)) {
      filter = { $or: [{ _id: new Types.ObjectId(orderId) }, { orderCode: orderId }] };
    } else {
      filter = { orderCode: orderId.trim().toUpperCase() };
    }

    const order = await this.orderModel.findOne(filter);
    if (!order) throw new NotFoundException('Không tìm thấy đơn hàng');

    const isQuoteOrder = order.status === OrderStatus.AWAITING_QUOTE;
    if (order.status !== OrderStatus.PAID && !isQuoteOrder) {
      throw new BadRequestException('Đơn hàng này không ở trạng thái chờ nhận');
    }

    if (order.boosterId && order.boosterId.toString() !== boosterId) {
      throw new BadRequestException('Đơn hàng này đã được chỉ định hoặc đã có Booster khác nhận');
    }

    const boosterUser = await this.userModel.findById(boosterId).lean();
    if (Boolean(boosterUser?.isTestAccount) !== Boolean(order.isTest)) {
      throw new BadRequestException(
        'Đơn hàng Sandbox (Test) và Production được tách biệt hoàn toàn — không thể nhận chéo!',
      );
    }
    if (boosterUser?.debt_info?.is_in_debt || (boosterUser?.wallet_balance ?? 0) < 0) {
      const debtDisplay = Math.abs(Math.min(0, boosterUser?.wallet_balance ?? 0)).toLocaleString('vi-VN');
      throw new BadRequestException(
        `Tài khoản Booster đang có khoản công nợ chưa thanh toán (${debtDisplay} đ). Vui lòng nạp tiền tất toán công nợ để tiếp tục nhận đơn mới.`,
      );
    }

    // Nếu đơn hàng là đơn công khai, kiểm tra Booster có đang bật dịch vụ này hay không
    if (!order.boosterId) {
      const serviceSettings = boosterUser?.booster_info?.service_settings || {};
      if (!this.isJobEligibleForBooster(order, serviceSettings)) {
        throw new BadRequestException(
          'Dịch vụ này đang bị tắt hoặc bạn chưa kích hoạt trong mục Quản lý Dịch vụ.',
        );
      }
    }

    if (isQuoteOrder) {
      const parsedQuote = Math.round(Number(quoteAmount || 0));
      if (!Number.isFinite(parsedQuote) || parsedQuote < 10000) {
        throw new BadRequestException('Vui lòng nhập báo giá hợp lệ (tối thiểu 10.000 đ).');
      }

      const [feeDoc, expiryDoc] = await Promise.all([
        this.orderModel.db.collection('systemsettings').findOne({ key: 'PLATFORM_FEE' }),
        this.orderModel.db.collection('systemsettings').findOne({ key: 'QUOTE_EXPIRY_HOURS' }),
      ]);
      const platformFeePercent = Math.max(0, Number(feeDoc?.value ?? 10));
      const quoteExpiryHours = Math.max(1, Math.min(168, Number(expiryDoc?.value ?? 24)));
      const now = new Date();
      const quoteExpiresAt = new Date(now.getTime() + quoteExpiryHours * 3600 * 1000);
      const serviceFee = Math.round((parsedQuote * platformFeePercent) / 100);
      const totalAmount = parsedQuote + serviceFee;

      const cleanProposedBadge =
        typeof proposedTargetBadge === 'string' ? proposedTargetBadge.trim() : '';
      const cleanQuoteNote = typeof quoteNote === 'string' ? quoteNote.trim() : '';
      const proposedBadgeInfo =
        cleanProposedBadge && cleanProposedBadge !== order.details?.target_badge
          ? AOV_TOP_BADGES_MAP[cleanProposedBadge]
          : undefined;

      order.boosterId = new Types.ObjectId(boosterId);
      order.status = OrderStatus.QUOTE_SUBMITTED;
      order.details = {
        ...(order.details || {}),
        quote_revision_requested: false,
        quote_revision_reason: undefined,
        quote_revision_by: undefined,
        quote_reminder_sent: false,
        ...(proposedBadgeInfo
          ? {
              proposed_target_badge: proposedBadgeInfo.id,
              proposed_target_badge_label: proposedBadgeInfo.label,
              proposed_target_badge_image: proposedBadgeInfo.image,
            }
          : {}),
        ...(cleanQuoteNote ? { quote_note: cleanQuoteNote } : {}),
      };
      order.pricing = {
        ...(order.pricing || {}),
        option_fees: Number(order.pricing?.option_fees || 0),
        pricing_mode: 'QUOTE',
        base_price: parsedQuote,
        booster_order_value: parsedQuote,
        booster_earnings: parsedQuote,
        quote_amount: parsedQuote,
        quoted_at: now,
        quote_expires_at: quoteExpiresAt,
        quote_expiry_hours: quoteExpiryHours,
        quote_expired: false,
        platform_fee_percent: platformFeePercent,
        service_fee: serviceFee,
        platform_fee: serviceFee,
        total_amount: totalAmount,
        final_amount: totalAmount,
        deposit_amount: 0,
        remaining_amount: totalAmount,
      };
      if (!order.timeline) order.timeline = [];
      const proposalText = proposedBadgeInfo
        ? ` (Đề xuất đổi Cục Top: ${order.details?.target_badge_label || order.details?.target_badge} ➔ ${proposedBadgeInfo.label})`
        : '';
      order.timeline.push({
        status: OrderStatus.QUOTE_SUBMITTED,
        timestamp: new Date(),
        actor: new Types.ObjectId(boosterId),
        note: `Booster đã gửi báo giá ${parsedQuote.toLocaleString('vi-VN')} đ (+ ${platformFeePercent}% phí sàn = ${totalAmount.toLocaleString('vi-VN')} đ)${proposalText}${cleanQuoteNote ? ` — Ghi chú: ${cleanQuoteNote}` : ''} — chờ Khách hàng xác nhận`,
      });
      order.markModified('details');
      order.markModified('pricing');
      await order.save();

      const orderCodeDisplay = order.orderCode || order._id.toString().slice(-6).toUpperCase();
      this.userModel
        .findById(boosterId)
        .select('username')
        .lean()
        .then(async (booster) => {
          await this.notificationsService.notifyUser({
            userId: order.customerId,
            title: `Đã có báo giá cho đơn #${orderCodeDisplay}!`,
            message: `Booster @${booster?.username || 'Booster'} báo giá ${totalAmount.toLocaleString('vi-VN')} đ (đã gồm ${platformFeePercent}% phí sàn)${proposedBadgeInfo ? ` và đề xuất đổi mục tiêu sang ${proposedBadgeInfo.label}` : ''}. Vui lòng xác nhận & thanh toán hoặc từ chối.`,
            type: 'ORDER_UPDATE',
            variant: 'info',
            link: `/orders/${order._id}`,
          });
        })
        .catch(() => {});
      this.chatGateway.broadcastBoosterJobsUpdated();

      return {
        success: true,
        quoteSubmitted: true,
        message: 'Đã gửi báo giá! Chờ Khách hàng xác nhận và thanh toán.',
        order,
      };
    }

    order.boosterId = new Types.ObjectId(boosterId);
    order.status = OrderStatus.APPROVED;
    if (!order.timeline) order.timeline = [];
    order.timeline.push({
      status: OrderStatus.APPROVED,
      timestamp: new Date(),
      actor: new Types.ObjectId(boosterId),
      note: 'Booster đã nhận đơn thành công từ Sàn việc làm công khai',
    });

    await order.save();

    // Thông báo realtime cho Customer khi Booster đã nhận đơn từ Sàn việc làm + đồng bộ badge số đơn chờ
    const orderCodeDisplay = order.orderCode || order._id.toString().slice(-6).toUpperCase();
    this.userModel
      .findById(boosterId)
      .select('username')
      .lean()
      .then(async (booster) => {
        await this.notificationsService.notifyUser({
          userId: order.customerId,
          title: 'Đơn hàng của bạn đã được nhận!',
          message: `Booster @${booster?.username || 'Booster'} đã nhận đơn hàng #${orderCodeDisplay} của bạn từ Sàn Việc Làm và sẽ sớm tiến hành cày.`,
          type: 'ORDER_UPDATE',
          variant: 'success',
          link: `/orders/${order._id}`,
        });
      })
      .catch(() => {});
    this.chatGateway.broadcastBoosterJobsUpdated();

    return { success: true, message: 'Nhận đơn thành công!', order };
  }

  async requestQuoteRevision(orderId: string, boosterId: string, reason?: string) {
    const cleanReason = typeof reason === 'string' ? reason.trim() : '';
    if (cleanReason.length < 5) {
      throw new BadRequestException(
        'Vui lòng nhập lý do rõ ràng (tối thiểu 5 ký tự) để Khách hàng biết cần sửa thông số nào.',
      );
    }

    let filter: any;
    if (Types.ObjectId.isValid(orderId)) {
      filter = { $or: [{ _id: new Types.ObjectId(orderId) }, { orderCode: orderId }] };
    } else {
      filter = { orderCode: orderId.trim().toUpperCase() };
    }

    const order = await this.orderModel.findOne(filter);
    if (!order) throw new NotFoundException('Không tìm thấy đơn hàng');

    if (order.status !== OrderStatus.AWAITING_QUOTE) {
      throw new BadRequestException('Chỉ có thể yêu cầu sửa thông tin khi đơn đang ở trạng thái Chờ báo giá');
    }

    if (order.boosterId && order.boosterId.toString() !== boosterId) {
      throw new BadRequestException('Đơn hàng này đã được chỉ định cho Booster khác');
    }

    const boosterUser = await this.userModel.findById(boosterId).select('username isTestAccount').lean();
    if (Boolean(boosterUser?.isTestAccount) !== Boolean(order.isTest)) {
      throw new BadRequestException(
        'Đơn hàng Sandbox (Test) và Production được tách biệt hoàn toàn!',
      );
    }
    const boosterName = boosterUser?.username || 'Booster';

    order.details = {
      ...(order.details || {}),
      quote_revision_requested: true,
      quote_revision_reason: cleanReason,
      quote_revision_by: boosterName,
      quote_revision_at: new Date().toISOString(),
    };

    if (!order.timeline) order.timeline = [];
    order.timeline.push({
      status: OrderStatus.AWAITING_QUOTE,
      timestamp: new Date(),
      actor: new Types.ObjectId(boosterId),
      note: `Booster @${boosterName} yêu cầu Khách hàng kiểm tra & sửa lại thông số: ${cleanReason}`,
    });
    order.markModified('details');
    await order.save();

    const orderCodeDisplay = order.orderCode || order._id.toString().slice(-6).toUpperCase();
    this.notificationsService
      .notifyUser({
        userId: order.customerId,
        title: `Đơn #${orderCodeDisplay} cần chỉnh sửa thông tin`,
        message: `Booster @${boosterName} đề nghị bạn kiểm tra lại thông số trước khi báo giá: "${cleanReason}"`,
        type: 'ORDER_UPDATE',
        variant: 'warning',
        link: `/orders/${order._id}`,
      })
      .catch(() => {});

    this.chatGateway.broadcastBoosterJobsUpdated();

    return {
      success: true,
      message: 'Đã gửi yêu cầu chỉnh sửa thông số tới Khách hàng!',
      order,
    };
  }

  async withdrawQuote(orderId: string, boosterId: string) {
    let filter: any;
    if (Types.ObjectId.isValid(orderId)) {
      filter = { $or: [{ _id: new Types.ObjectId(orderId) }, { orderCode: orderId }] };
    } else {
      filter = { orderCode: orderId.trim().toUpperCase() };
    }

    const order = await this.orderModel.findOne(filter);
    if (!order) throw new NotFoundException('Không tìm thấy đơn hàng');

    if (order.status !== OrderStatus.QUOTE_SUBMITTED) {
      throw new BadRequestException('Chỉ có thể thu hồi báo giá khi đơn đang ở trạng thái Chờ khách duyệt giá');
    }

    if (!order.boosterId || order.boosterId.toString() !== boosterId) {
      throw new BadRequestException('Bạn không phải Booster đã gửi báo giá cho đơn hàng này');
    }

    const boosterUser = await this.userModel.findById(boosterId).select('username isTestAccount').lean();
    if (Boolean(boosterUser?.isTestAccount) !== Boolean(order.isTest)) {
      throw new BadRequestException(
        'Đơn hàng Sandbox (Test) và Production được tách biệt hoàn toàn!',
      );
    }
    const boosterName = boosterUser?.username || 'Booster';

    order.boosterId = undefined as any;
    order.status = OrderStatus.AWAITING_QUOTE;
    const nextDetails = { ...(order.details || {}) };
    delete nextDetails.proposed_target_badge;
    delete nextDetails.proposed_target_badge_label;
    delete nextDetails.proposed_target_badge_image;
    delete nextDetails.quote_note;
    delete nextDetails.quote_reminder_sent;
    order.details = nextDetails;

    order.pricing = {
      ...(order.pricing || {}),
      option_fees: Number(order.pricing?.option_fees || 0),
      pricing_mode: 'QUOTE',
      base_price: 0,
      booster_order_value: 0,
      booster_earnings: 0,
      quote_amount: 0,
      service_fee: 0,
      platform_fee: 0,
      total_amount: 0,
      final_amount: 0,
      deposit_amount: 0,
      remaining_amount: 0,
      quoted_at: undefined,
      quote_expires_at: undefined,
      quote_expired: false,
    };

    if (!order.timeline) order.timeline = [];
    order.timeline.push({
      status: OrderStatus.AWAITING_QUOTE,
      timestamp: new Date(),
      actor: new Types.ObjectId(boosterId),
      note: `Booster @${boosterName} đã thu hồi báo giá — đơn quay lại Sàn việc làm để nhận báo giá mới`,
    });

    order.markModified('details');
    order.markModified('pricing');
    await order.save();

    const orderCodeDisplay = order.orderCode || order._id.toString().slice(-6).toUpperCase();
    this.notificationsService
      .notifyUser({
        userId: order.customerId,
        title: `Báo giá đơn #${orderCodeDisplay} đã được thu hồi`,
        message: `Booster @${boosterName} đã thu hồi báo giá cũ. Đơn hàng đã quay lại Sàn việc làm để Booster khác báo giá mới cho bạn.`,
        type: 'ORDER_UPDATE',
        variant: 'info',
        link: `/orders/${order._id}`,
      })
      .catch(() => {});

    this.chatGateway.broadcastBoosterJobsUpdated();

    return {
      success: true,
      message: 'Đã thu hồi báo giá thành công! Đơn hàng đã quay lại Sàn việc làm.',
      order,
    };
  }

  async getMyOrders(userId: string, status?: string) {
    const filter: any = { boosterId: new Types.ObjectId(userId) };
    if (status && status !== 'ALL') {
      filter.status = status;
    }
    // Tối ưu hiệu năng cực mạnh: loại bỏ hoàn toàn mảng match_history (chứa full raw JSON Riot/HenrikDev nặng hàng chục MB),
    // timeline và thông tin đăng nhập nhạy cảm không dùng trên màn hình danh sách đơn.
    const rawOrders = await this.orderModel
      .find(filter)
      .select(
        '-match_history -timeline -details.account_info -details.account_password -details.account_username',
      )
      .populate('customerId', 'username')
      .sort({ createdAt: -1 })
      .lean();

    const orders = rawOrders.map((o: any) => {
      const order = { ...o };
      if (order.pricing) {
        const total = Number(order.pricing.total_amount || 0);
        let serviceFee = Number(order.pricing.service_fee || 0);
        let netOrderValue = Number(order.pricing.booster_order_value || 0);
        if (!netOrderValue) {
          if (serviceFee > 0) {
            netOrderValue = Math.max(0, total - serviceFee);
          } else if (order.pricing.original_price && Number(order.pricing.original_price) < total) {
            netOrderValue = Number(order.pricing.original_price) - Number(order.pricing.discount_amount || 0);
            serviceFee = total - netOrderValue;
          } else if (order.pricing.booster_earnings && Number(order.pricing.booster_earnings) > 0) {
            const candidateFromEarnings = Math.round(Number(order.pricing.booster_earnings) / 0.85);
            if (candidateFromEarnings < total && Math.abs(Math.round(candidateFromEarnings * 0.85) - Number(order.pricing.booster_earnings)) <= 5) {
              netOrderValue = candidateFromEarnings;
              serviceFee = total - netOrderValue;
            }
          }
          if (!netOrderValue && total > 0) {
            const candidate = Math.round(total / 1.02);
            if (Math.abs(total - Math.round(candidate * 1.02)) <= 2) {
              netOrderValue = candidate;
              serviceFee = total - candidate;
            } else {
              netOrderValue = total;
            }
          }
        }
        order.pricing = {
          ...order.pricing,
          service_fee: serviceFee,
          booster_order_value: netOrderValue,
          booster_earnings: Number(order.pricing.booster_order_value || netOrderValue),
        };
      }
      return order;
    });

    return { success: true, orders };
  }

  async getServiceSettings(userId: string) {
    const user = await this.userModel.findById(userId);
    if (!user) throw new NotFoundException('Không tìm thấy người dùng');

    const profile = await this.boosterProfileModel.findOne({ userId });
    return {
      success: true,
      settings: user.booster_info?.service_settings || {},
      profile: profile || null,
    };
  }

  async saveServiceSettings(userId: string, settings: any) {
    const normalizeGameCode = (c?: string) => {
      const code = (c || '').toUpperCase().trim();
      if (code === 'LMHT' || code === 'LOL') return 'LOL';
      if (code === 'DTCL' || code === 'TFT') return 'TFT';
      if (code === 'LIENQUAN' || code === 'AOV') return 'AOV';
      if (code === 'TOCCHIEN' || code === 'WILDRIFT') return 'WILDRIFT';
      if (code === 'FCO' || code === 'FCONLINE') return 'FCONLINE';
      return code;
    };

    const normalizedSelectedGames = Array.isArray(settings.selectedGames)
      ? settings.selectedGames.map((g: any) => normalizeGameCode(typeof g === 'string' ? g : g.gameCode))
      : [];

    // Ngăn chặn và loại bỏ các dịch vụ trùng lặp trong cùng 1 tựa game (deduplication)
    if (Array.isArray(settings.customServices)) {
      const seenServiceKeys = new Set<string>();
      const dedupedServices: any[] = [];
      for (const s of settings.customServices) {
        if (!s) continue;
        const sGame = normalizeGameCode(s.gameCode);
        const sSlug = (s.slug || s.serviceType || '').toLowerCase().trim();
        if (['battle-pass', 'duo-stack-team', 'duo-boost'].includes(sSlug)) continue;
        const sName = (s.name || '').toLowerCase().trim();
        const key =
          sSlug && sSlug !== 'custom'
            ? `${sGame}::SLUG::${sSlug}`
            : `${sGame}::CUSTOM::${sName || s.id || dedupedServices.length}`;
        if (!seenServiceKeys.has(key)) {
          seenServiceKeys.add(key);
          dedupedServices.push(s);
        }
      }
      settings.customServices = dedupedServices;
    }

    // Tự động vô hiệu hóa (isActive = false) các dịch vụ thuộc tựa game mà booster đã bỏ chọn
    if (Array.isArray(settings.customServices) && normalizedSelectedGames.length > 0) {
      settings.customServices = settings.customServices.map((s: any) => {
        const sGame = normalizeGameCode(s.gameCode);
        const isGameSelected = normalizedSelectedGames.includes(sGame);
        return {
          ...s,
          isActive: isGameSelected ? s.isActive !== false : false,
        };
      });
    }

    // Cập nhật enabledServices chỉ bao gồm các dịch vụ active của tựa game được chọn
    if (Array.isArray(settings.customServices)) {
      settings.enabledServices = settings.customServices
        .filter((s: any) => s.isActive === true)
        .map((s: any) => s.slug || s.serviceType || s.id);
    }

    const userUpdate: any = {
      'booster_info.service_settings': settings,
    };
    if (normalizedSelectedGames.length > 0) {
      userUpdate['booster_info.main_games'] = normalizedSelectedGames.map((g) => g.toLowerCase());
    }

    await this.userModel.collection.updateOne(
      { _id: new Types.ObjectId(userId) },
      { $set: userUpdate },
    );

    const updateDoc: any = {};
    if (settings.enabledServices) {
      updateDoc.services = settings.enabledServices;
    } else if (Array.isArray(settings.customServices)) {
      updateDoc.services = settings.customServices
        .filter((s: any) => s.isActive !== false)
        .map((s: any) => s.slug || s.name || s.id);
    }

    if (Array.isArray(settings.selectedGames)) {
      updateDoc.games = settings.selectedGames.map((g: string) => ({
        gameCode: typeof g === 'string' ? g.toUpperCase() : (g as any).gameCode || 'LOL',
        ranks: [],
        servers: settings.servers || ['VN'],
      }));
    }

    if (Object.keys(updateDoc).length > 0) {
      await this.boosterProfileModel.findOneAndUpdate(
        { userId: new Types.ObjectId(userId) },
        { $set: updateDoc },
        { upsert: true },
      );
    }

    return { success: true, message: 'Đã lưu cấu hình dịch vụ thành công' };
  }

  async updateCosmetics(
    userId: string,
    dto: { avatarFrame?: string; equippedTitle?: string; equippedTags?: string[] },
  ) {
    const ALLOWED_FRAMES = new Set([
      'cyber_cyan',
      'golden_warlord',
      'mythic_thunder',
      'crimson_dragon',
      'frost_diamond',
      'emerald_master',
      'radiant_prism',
      'shadow_assassin',
      'mecha_neon',
      'imperial_crown',
    ]);
    const ALLOWED_TITLES = new Set([
      'auto',
      'challenger_ace',
      'warlord_aov',
      'radiant_sharpshooter',
      'tft_tactician',
      'five_star_legend',
      'lightning_booster',
      'win_streak_king',
    ]);
    const ALLOWED_TAGS = new Set([
      'carry_100',
      'speed_247',
      'duo_friendly',
      'mvp_server',
      'one_champ_pro',
      'strict_security',
      'night_owl',
      'clutch_master',
    ]);

    const rawFrame = String(dto?.avatarFrame || 'cyber_cyan').trim();
    const rawTitle = String(dto?.equippedTitle || 'auto').trim();
    const rawTags = Array.isArray(dto?.equippedTags) ? dto.equippedTags : [];

    const avatarFrame = ALLOWED_FRAMES.has(rawFrame) ? rawFrame : 'cyber_cyan';
    const equippedTitle = ALLOWED_TITLES.has(rawTitle) ? rawTitle : 'auto';
    const equippedTags = Array.from(
      new Set(rawTags.map((t) => String(t || '').trim()).filter((t) => ALLOWED_TAGS.has(t))),
    ).slice(0, 2);

    const cosmetics = { avatarFrame, equippedTitle, equippedTags };

    await Promise.all([
      this.boosterProfileModel.findOneAndUpdate(
        { userId: new Types.ObjectId(userId) },
        { $set: { cosmetics } },
        { upsert: true },
      ),
      this.userModel.collection.updateOne(
        { _id: new Types.ObjectId(userId) },
        { $set: { 'booster_info.cosmetics': cosmetics } },
      ),
    ]);

    return {
      success: true,
      cosmetics,
      message: 'Đã lưu Khung Avatar & Danh hiệu Booster thành công!',
    };
  }

  async generateCouponCode(userId: string) {
    const user = await this.userModel.findById(userId);
    if (!user) throw new NotFoundException('Không tìm thấy thông tin booster');

    const rawUsername = (user.username || 'PRO').replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
    const prefix = rawUsername.length >= 3 ? rawUsername.slice(0, 4) : 'LEO';

    const chars = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
    let generatedCode = '';
    let isUnique = false;
    let attempts = 0;

    while (!isUnique && attempts < 25) {
      attempts++;
      let randomStr = '';
      for (let i = 0; i < 4; i++) {
        randomStr += chars.charAt(Math.floor(Math.random() * chars.length));
      }
      generatedCode = `${prefix}${randomStr}`;

      const existingUser = await this.userModel.findOne({
        'booster_info.service_settings.coupon.code': generatedCode,
      });

      const existingProfile = await this.boosterProfileModel.findOne({
        'games.metadata.coupons.code': generatedCode,
      });

      if (!existingUser && !existingProfile) {
        isUnique = true;
      }
    }

    if (!isUnique) {
      generatedCode = `${prefix}${Date.now().toString().slice(-4)}`;
    }

    return {
      success: true,
      code: generatedCode,
    };
  }

  async getStats(userId: string) {
    const objId = new Types.ObjectId(userId);

    const [earningsResult, ordersStats, ratingAgg, activeOrdersList, userDoc] = await Promise.all([
      this.transactionModel.aggregate([
        {
          $match: {
            userId: objId,
            type: TransactionType.PAYMENT_RELEASE,
            status: TransactionStatus.SUCCESS,
          },
        },
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]),
      this.orderModel.aggregate([
        { $match: { boosterId: objId } },
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 },
          },
        },
      ]),
      this.orderModel.aggregate([
        {
          $match: {
            boosterId: objId,
            status: OrderStatus.COMPLETED,
            'rating.stars': { $gt: 0 },
          },
        },
        { $group: { _id: null, avgStars: { $avg: '$rating.stars' }, count: { $sum: 1 } } },
      ]),
      this.orderModel
        .find({
          boosterId: objId,
          status: { $in: [OrderStatus.APPROVED, OrderStatus.IN_PROGRESS] },
        })
        .populate('customerId', 'username avatar profile.avatar')
        .sort({ updatedAt: -1 })
        .limit(10)
        .lean(),
      this.userModel.findById(objId).select('booster_info'),
    ]);

    const totalEarnings = earningsResult[0]?.total || 0;
    const stats: Record<string, number> = {};
    ordersStats.forEach((s) => {
      stats[s._id] = s.count;
    });

    const inProgressOrders = stats[OrderStatus.IN_PROGRESS] || 0;
    const approvedOrders = stats[OrderStatus.APPROVED] || 0;
    const activeOrders = inProgressOrders + approvedOrders;
    const completedOrders = stats[OrderStatus.COMPLETED] || 0;

    // Tính rating thực tế từ các đơn COMPLETED đã có đánh giá (> 0 sao) và tự đồng bộ lại DB nếu bị lệch
    const ratingCount = ratingAgg[0]?.count || 0;
    const rating = ratingCount > 0 ? Math.round(ratingAgg[0].avgStars * 10) / 10 : 0;

    const storedRating = userDoc?.booster_info?.rating ?? 0;
    if (storedRating !== rating) {
      Promise.all([
        this.userModel.collection.updateOne(
          { _id: objId },
          { $set: { 'booster_info.rating': rating, 'booster_info.completed_orders': completedOrders } },
        ),
        this.boosterProfileModel.updateOne(
          { userId: objId },
          { $set: { rating, completedOrders } },
        ),
      ]).catch(() => {});
    }

    return {
      success: true,
      stats: {
        totalEarnings,
        totalIncome: totalEarnings,
        activeOrders,
        completedOrders,
        inProgressOrders,
        approvedOrders,
        rating,
        ratingCount,
      },
      activeOrdersList,
    };
  }

}
