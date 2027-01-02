import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
  Logger,
  OnModuleInit,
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
import { DiscordVoiceTrackerService } from '../../../common/discord-voice-tracker.service';
import { findCoachingScheduleConflict } from '../../../common/utils/coaching-schedule.util';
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
import { AOV_TOP_BADGES_MAP } from '../../../common/aov-top-badges';

@Injectable()
export class OrderLifecycleService implements OnModuleInit {
  private readonly logger = new Logger(OrderLifecycleService.name);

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
    private discordVoiceTrackerService: DiscordVoiceTrackerService,
    private financeV2Service: FinanceV2Service,
  ) {}

  onModuleInit() {
    this.discordVoiceTrackerService.registerRateOrderHandler((orderId, customerId, rating) =>
      this.rateBooster(orderId, customerId, rating),
    );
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

    // Chống trùng lịch Coaching khi Booster nhận đơn (đơn chỉ định hoặc đơn công khai)
    if ((order.serviceType === 'COACHING' || order.details?.is_coaching) && order.details?.scheduled_start_at) {
      const requestedStart = new Date(order.details.scheduled_start_at);
      const requestedHours = Number(order.details.hours || order.details.steps_count || 1);
      const conflict = await findCoachingScheduleConflict({
        orderModel: this.orderModel,
        boosterId,
        startAt: requestedStart,
        hours: requestedHours,
        excludeOrderId: order._id as Types.ObjectId,
      });
      if (conflict) {
        throw new BadRequestException(conflict.message);
      }
    }

    const boosterUser = await this.userModel.findById(boosterId).lean();
    if (boosterUser?.debt_info?.is_in_debt || (boosterUser?.wallet_balance ?? 0) < 0) {
      const debtDisplay = Math.abs(Math.min(0, boosterUser?.wallet_balance ?? 0)).toLocaleString('vi-VN');
      throw new BadRequestException(
        `Tài khoản Booster đang có khoản công nợ chưa thanh toán (${debtDisplay} đ). Vui lòng nạp tiền tất toán công nợ để tiếp tục nhận đơn mới.`,
      );
    }

    // Với đơn Coaching: bắt buộc Coach/Booster đã liên kết Discord 1 lần trong /profile để nhận DM nhắc lịch & tự mở phòng Voice
    if (
      (order.serviceType === 'COACHING' || order.details?.is_coaching) &&
      !boosterUser?.profile?.discord_oauth?.discord_user_id
    ) {
      throw new BadRequestException(
        'Bạn cần vào mục Hồ sơ (/profile) bấm "Kết nối Discord" 1 lần duy nhất trước khi nhận đơn Coaching 1-1 để nhận thông báo nhắc lịch tự động.',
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

  async getTransferCandidates(orderId: string, userId: string, userRole?: string) {
    let filter: any;
    if (Types.ObjectId.isValid(orderId)) {
      filter = { $or: [{ _id: new Types.ObjectId(orderId) }, { orderCode: orderId }] };
    } else {
      filter = { orderCode: orderId.trim().toUpperCase() };
    }

    const order = await this.orderModel.findOne(filter).lean();
    if (!order) throw new NotFoundException('Không tìm thấy đơn hàng');

    const isAdmin = userRole === UserRole.ADMIN || userRole === UserRole.STAFF;
    const assignedBoosterId = order.boosterId ? String(order.boosterId) : null;
    if (!isAdmin && assignedBoosterId !== String(userId)) {
      throw new ForbiddenException('Bạn không có quyền xem danh sách chuyển đơn này');
    }

    const orderGame = String(
      order.snapshot?.gameCode || (order.details as any)?.game || (order.details as any)?.gameCode || 'LOL',
    )
      .toUpperCase()
      .trim();

    const normalizeSvc = (s?: string) =>
      String(s || '')
        .toLowerCase()
        .trim()
        .replace(/[\s_-]+/g, '');
    const orderServiceNorm = normalizeSvc(
      (order.details as any)?.service_slug ||
        order.snapshot?.serviceSlug ||
        order.serviceType ||
        '',
    );

    const excludeIds = [new Types.ObjectId(String(userId))];
    if (order.customerId) excludeIds.push(new Types.ObjectId(String(order.customerId)));
    if (assignedBoosterId && Types.ObjectId.isValid(assignedBoosterId)) {
      excludeIds.push(new Types.ObjectId(assignedBoosterId));
    }

    const testScopeFilter = (order as any).isTest
      ? { isTestAccount: true }
      : { isTestAccount: { $ne: true } };

    const activeBoosters = await this.userModel
      .find({
        role: UserRole.BOOSTER,
        isBanned: { $ne: true },
        _id: { $nin: excludeIds },
        'debt_info.is_in_debt': { $ne: true },
        ...testScopeFilter,
      })
      .select('username profile.avatar booster_info')
      .lean();

    const boosterIds = activeBoosters.map((b) => b._id);
    const profiles = await this.boosterProfileModel
      .find({ userId: { $in: boosterIds } })
      .select('userId displayName avatar rating completedOrders games isReady')
      .lean();
    const profileMap = new Map(profiles.map((p: any) => [String(p.userId), p]));

    const allMapped = activeBoosters.map((u: any) => {
      const prof: any = profileMap.get(String(u._id));
      const settings = u.booster_info?.service_settings || {};
      const gameCfg = settings[orderGame];
      const customServices: any[] = Array.isArray(settings?.customServices)
        ? settings.customServices
        : [];
      const selectedGames: string[] = Array.isArray(settings?.selectedGames)
        ? settings.selectedGames.map((g: any) =>
            String(typeof g === 'string' ? g : g?.gameCode || '')
              .toUpperCase()
              .trim(),
          )
        : [];

      const gameMatchesInCustom = customServices.some(
        (s: any) => String(s?.gameCode || '').toUpperCase().trim() === orderGame && s?.isActive !== false,
      );

      const supportsGame = Boolean(
        gameCfg?.isActive ||
          gameMatchesInCustom ||
          selectedGames.includes(orderGame) ||
          (Array.isArray(prof?.games) &&
            prof.games.map((g: string) => String(g || '').toUpperCase().trim()).includes(orderGame)),
      );

      let supportsService = false;
      if (supportsGame && orderServiceNorm) {
        const matchedCustom = customServices.find((s: any) => {
          if (s?.isActive === false) return false;
          if (String(s?.gameCode || '').toUpperCase().trim() !== orderGame) return false;
          const sNorm = normalizeSvc(s?.slug || s?.serviceType || s?.name || s?.id);
          return Boolean(
            sNorm &&
              (sNorm === orderServiceNorm ||
                orderServiceNorm.includes(sNorm) ||
                sNorm.includes(orderServiceNorm)),
          );
        });
        if (matchedCustom) {
          supportsService = true;
        } else {
          const perGameEnabled: string[] | undefined = Array.isArray(gameCfg?.enabledServices)
            ? gameCfg.enabledServices
            : Array.isArray(settings?.enabledServices)
              ? settings.enabledServices
              : undefined;
          if (perGameEnabled) {
            supportsService = perGameEnabled.some((s: string) => {
              const sNorm = normalizeSvc(s);
              return Boolean(
                sNorm &&
                  (sNorm === orderServiceNorm ||
                    orderServiceNorm.includes(sNorm) ||
                    sNorm.includes(orderServiceNorm)),
              );
            });
          }
        }
      }

      return {
        _id: String(u._id),
        username: u.username,
        displayName: prof?.displayName || u.username,
        avatar: prof?.avatar || u.profile?.avatar || '',
        rating: Number(prof?.rating || u.booster_info?.rating || 5),
        completedOrders: Number(prof?.completedOrders || u.booster_info?.completed_orders || 0),
        isReady: Boolean(u.booster_info?.isReady ?? prof?.isReady ?? true),
        supportsGame,
        supportsService,
      };
    });

    const serviceMatches = allMapped.filter((c) => c.supportsGame && c.supportsService);
    const gameMatches = allMapped.filter((c) => c.supportsGame);
    const pool = serviceMatches.length > 0 ? serviceMatches : gameMatches;

    const candidates = pool.sort((a, b) => {
      if (a.supportsService !== b.supportsService) return a.supportsService ? -1 : 1;
      if (a.supportsGame !== b.supportsGame) return a.supportsGame ? -1 : 1;
      if (a.isReady !== b.isReady) return a.isReady ? -1 : 1;
      return b.completedOrders - a.completedOrders;
    });

    return { success: true, candidates };
  }

  async handoverOrder(
    orderId: string,
    boosterId: string,
    reason: string,
    currentProgress?: string,
    targetBoosterId?: string,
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

    const isAdmin = userRole === UserRole.ADMIN || userRole === UserRole.STAFF;
    const assignedBoosterId = order.boosterId ? String(order.boosterId) : null;
    if (!isAdmin && assignedBoosterId !== String(boosterId)) {
      throw new ForbiddenException('Bạn không phải là Booster phụ trách đơn hàng này');
    }

    if (!['PAID', 'AWAITING_QUOTE', 'APPROVED', 'IN_PROGRESS'].includes(order.status)) {
      throw new BadRequestException('Chỉ có thể chuyển đơn khi đơn đang chờ nhận hoặc đang cày');
    }

    const cleanReason = String(reason || '').trim();
    if (!cleanReason) {
      throw new BadRequestException('Vui lòng nhập lý do chuyển đơn!');
    }

    const fromBooster = await this.userModel.findById(boosterId).select('username').lean();
    const actorLabel = isAdmin
      ? `Admin @${fromBooster?.username || 'Admin'}`
      : `Booster @${fromBooster?.username || 'Booster'}`;
    const previousBoosterId = order.boosterId ? String(order.boosterId) : null;
    const orderCodeDisplay = order.orderCode || order._id.toString().slice(-6).toUpperCase();
    const nextStatus =
      order.status === OrderStatus.AWAITING_QUOTE ? OrderStatus.AWAITING_QUOTE : OrderStatus.PAID;

    if (targetBoosterId && targetBoosterId.trim()) {
      if (!Types.ObjectId.isValid(targetBoosterId)) {
        throw new BadRequestException('ID Booster nhận chuyển giao không hợp lệ');
      }
      if (String(targetBoosterId) === String(boosterId)) {
        throw new BadRequestException('Không thể tự chuyển đơn cho chính mình');
      }
      const targetBooster = await this.userModel
        .findById(targetBoosterId)
        .select('username role isBanned debt_info')
        .lean();
      if (!targetBooster || targetBooster.role !== UserRole.BOOSTER || targetBooster.isBanned) {
        throw new BadRequestException('Booster được chọn không hợp lệ hoặc đang bị khóa');
      }
      if (targetBooster.debt_info?.is_in_debt) {
        throw new BadRequestException('Booster được chọn đang có công nợ chưa tất toán');
      }

      order.boosterId = new Types.ObjectId(targetBoosterId);
      order.status = nextStatus;
      order.details = {
        ...(order.details || {}),
        direct_assigned_at: new Date(),
      };
      order.markModified('details');
      if (!order.timeline) order.timeline = [];
      order.timeline.push({
        status: nextStatus,
        timestamp: new Date(),
        actor: new Types.ObjectId(boosterId),
        note: `${actorLabel} đã chuyển giao đơn cho Booster @${targetBooster.username} (Lý do: ${cleanReason})${currentProgress ? `. Tiến độ: ${currentProgress}` : ''}.`,
      });
      await order.save();

      this.notificationsService
        .notifyUser({
          userId: targetBoosterId,
          title: `Bạn được chuyển giao đơn #${orderCodeDisplay}`,
          message: `${actorLabel} đã chuyển giao đơn #${orderCodeDisplay} cho bạn (Lý do: ${cleanReason}). Vui lòng kiểm tra Sàn việc làm để nhận đơn!`,
          type: 'ORDER_UPDATE',
          variant: 'info',
          link: '/booster/jobs',
        })
        .catch(() => {});

      this.notificationsService
        .notifyUser({
          userId: order.customerId,
          title: `Đơn #${orderCodeDisplay} đã được chuyển sang Booster mới`,
          message: `${actorLabel} đã chuyển giao đơn hàng sang cho Booster @${targetBooster.username} tiếp nhận và xử lý.`,
          type: 'ORDER_UPDATE',
          variant: 'info',
          link: `/orders/${order._id}`,
        })
        .catch(() => {});

      this.chatGateway.broadcastBoosterJobsUpdated(targetBoosterId);
      if (previousBoosterId && previousBoosterId !== String(targetBoosterId)) {
        this.chatGateway.broadcastBoosterJobsUpdated(previousBoosterId);
      }

      return {
        success: true,
        transferredTo: targetBooster.username,
        message: `Đã chuyển đơn #${orderCodeDisplay} sang Booster @${targetBooster.username} thành công!`,
        order,
      };
    }

    // Chuyển giao ra Sàn việc làm công khai
    order.boosterId = undefined;
    order.status = nextStatus;
    if (!order.timeline) order.timeline = [];
    order.timeline.push({
      status: nextStatus,
      timestamp: new Date(),
      actor: new Types.ObjectId(boosterId),
      note: `Booster @${fromBooster?.username || 'Booster'} đã chuyển đơn lên Sàn việc làm công khai (Lý do: ${cleanReason}). Tiến độ hiện tại: ${currentProgress || 'Giữ nguyên'}.`,
    });

    await order.save();
    this.chatGateway.broadcastBoosterJobsUpdated();

    return {
      success: true,
      message: 'Đã chuyển đơn lên Sàn việc làm công khai thành công!',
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

    const isCoachingOrder =
      order.serviceType === 'COACHING' || Boolean((order.details as any)?.is_coaching);
    let isMakeupLateStart = false;

    if (isCoachingOrder && status === OrderStatus.IN_PROGRESS) {
      const details: any = order.details || {};
      if (!isAdmin && details.schedule_status !== 'CONFIRMED') {
        throw new BadRequestException(
          'Vui lòng xác nhận chốt lịch Coaching trước khi bắt đầu buổi học!'
        );
      }
      const scheduledMs = details.scheduled_start_at
        ? new Date(details.scheduled_start_at).getTime()
        : NaN;
      isMakeupLateStart =
        !Number.isNaN(scheduledMs) && Date.now() - scheduledMs > 2 * 60 * 60 * 1000;

      details.coaching_state = 'IN_PROGRESS';
      if (isMakeupLateStart && !details.makeup_started_at) {
        details.makeup_started_at = new Date().toISOString();
      }
      order.details = details;
      order.markModified('details');
    }

    order.status = status;
    if (!order.timeline) order.timeline = [];
    order.timeline.push({
      status,
      timestamp: new Date(),
      actor: new Types.ObjectId(boosterId),
      note:
        isCoachingOrder && status === OrderStatus.IN_PROGRESS
          ? isMakeupLateStart
            ? 'Coach bắt đầu buổi Coaching học bù (sau giờ hẹn ban đầu > 2 giờ)'
            : 'Coach bắt đầu buổi huấn luyện Coaching 1-1'
          : `Booster chuyển trạng thái sang ${status}`,
    });

    await order.save();

    // Khi Coach bắt đầu buổi Coaching (đặc biệt là học bù sau giờ hẹn), gọi ngay Học viên bằng Push Alarm + Bell + Discord DM
    if (isCoachingOrder && status === OrderStatus.IN_PROGRESS) {
      const details: any = order.details || {};
      const orderCode = order.orderCode || order._id.toString().slice(-6).toUpperCase();
      const customerIdStr =
        (order.customerId as any)?._id?.toString() || order.customerId?.toString();
      const voiceLink =
        details.discord_deep_link ||
        details.discord_invite_url ||
        `https://www.leorankgg.vn/orders/${orderCode}`;

      if (customerIdStr) {
        this.notificationsService
          .notifyUser({
            userId: customerIdStr,
            title: isMakeupLateStart
              ? `Coach vừa mở phòng Coaching học bù #${orderCode}!`
              : `Buổi Coaching #${orderCode} đã bắt đầu!`,
            message: isMakeupLateStart
              ? `Coach vừa mở phòng Voice Discord để học bù đơn #${orderCode}. Hãy bấm vào phòng ngay hoặc liên hệ Chat nếu cần đổi sang khung giờ khác.`
              : `Coach đã bắt đầu buổi học #${orderCode}. Hãy vào phòng Voice Discord ngay để hệ thống ghi nhận thời lượng!`,
            type: 'ORDER_UPDATE',
            variant: isMakeupLateStart ? 'warning' : 'success',
            link: `/orders/${order._id}`,
            push: {
              priority: 'high',
              channelId: 'coaching-alarm',
              discordVoiceUrl: details.discord_deep_link || details.discord_invite_url,
              orderId: order._id.toString(),
            },
          })
          .catch(() => {});

        const customerUser = await this.userModel
          .findById(customerIdStr)
          .select('profile.discord_oauth.discord_user_id')
          .lean()
          .catch(() => null);
        const customerDiscordId =
          details.customer_discord_user_id ||
          (customerUser as any)?.profile?.discord_oauth?.discord_user_id;
        if (customerDiscordId) {
          this.discordService
            .sendCoachingScheduleDm(customerDiscordId, {
              event: isMakeupLateStart ? 'MAKEUP_STARTED' : 'STARTED',
              orderCode,
              gameName: (order as any).gameCode || 'LOL',
              startAt: details.scheduled_start_at || new Date(),
              hours: Number(details.hours || 1),
              voiceUrl: details.discord_deep_link || details.discord_invite_url,
              orderUrl: `https://www.leorankgg.vn/orders/${orderCode}`,
            })
            .catch(() => {});
        }
      }
    }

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

      const isCoachingOrder =
        String(order.serviceType || '').toUpperCase() === 'COACHING' ||
        Boolean(order.details?.is_coaching);
      if (!isAdmin && !isCoachingOrder) {
        const matchCount = Array.isArray(order.match_history) ? order.match_history.length : 0;
        const isLevelingOrder =
          String(order.serviceType || '').toUpperCase() === 'LEVELING' ||
          Boolean(order.details?.is_leveling);
        const hasLevelProgress =
          isLevelingOrder &&
          Number(resultData?.actualLevel ?? order.details?.actual_level ?? 0) >
            Number(order.details?.current_level ?? 1);
        if (matchCount === 0 && !hasLevelProgress) {
          throw new BadRequestException(
            'Đơn hàng chưa có trận đấu nào được cập nhật (0 trận). Vui lòng thêm lịch sử trận đấu / tiến độ thực tế trước khi báo cáo hoàn thành, hoặc dùng chức năng Trả đơn / Báo sự cố nếu không thể thực hiện.',
          );
        }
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

      // Chống lỗ hổng chốt hoàn thành 0 tiến độ (Booster quên cập nhật trận đấu / chỉ số thực tế):
      // Tuyệt đối không cho phép đánh dấu COMPLETED và tự động hoàn 100% tiền cọc về ví khách khi actualTotal <= 0!
      if (actualTotal <= 0) {
        throw new BadRequestException(
          'Đơn hàng hiện đang ở 0 tiến độ (chưa có trận đấu hoặc chỉ số hoàn thành nào được ghi nhận). Vui lòng cập nhật lịch sử trận đấu / chỉ số thực tế trước khi báo cáo hoàn thành, hoặc dùng chức năng Trả đơn / Báo sự cố nếu không thể thực hiện.',
        );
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

      const isV2Complete = await this.financeV2Service.isV2Enabled();

      // Xử lý tự động hoàn tiền cọc Escrow và bồi thường tụt điểm từ Booster (Mô hình B)
      const customerForSettlement =
        escrowRefundAmount > 0 || boosterPenaltyAmount > 0
          ? await this.userModel.findById(order.customerId).session(session)
          : null;

      if (escrowRefundAmount > 0 && customerForSettlement) {
        if (isV2Complete) {
          await this.financeV2Service.createSystemRefundRecord({
            orderId: order._id.toString(),
            customerId: customerForSettlement._id.toString(),
            refundAmount: escrowRefundAmount,
            reason: `Hoàn tiền chênh lệch nghiệm thu đơn #${orderCodeDisplay}`,
            isTest: Boolean(order.isTest),
          });
        } else {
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
        // TRƯỜNG HỢP 1: Đã thanh toán 100% -> Tạm giữ tiền công cho Booster vào pending_balance theo cấu hình WITHDRAWAL_LOCK_HOURS
        const holdMs = await getEscrowHoldMs(this.orderModel.db);
        const holdUntil = new Date(Date.now() + holdMs);
        if (!order.payment.booster_received_pending && boosterEarnings > 0) {
          order.payment.booster_received_pending = true;
          order.payment.booster_released = false;
          order.payment.booster_hold_until = holdUntil;

          if (isV2Complete) {
            await this.financeV2Service.accrueContractorEarning({
              orderId: order._id.toString(),
              boosterId: order.boosterId.toString(),
              grossOrderAmount: actualTotal,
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

        // Chốt sổ (đóng băng) bảng chấm công phòng Voice Discord trước khi lưu & xóa phòng
        if (order.details?.voice_attendance) {
          const finalizeNow = Date.now();
          const finalizeIso = new Date(finalizeNow).toISOString();
          const va: any = { ...order.details.voice_attendance };
          const participants: Record<string, any> = { ...(va.participants || {}) };
          for (const key of Object.keys(participants)) {
            const p = { ...participants[key] };
            if (p.inVoice && p.joinedAt) {
              const joinedMs = new Date(p.joinedAt).getTime();
              if (Number.isFinite(joinedMs) && joinedMs > 0) {
                p.totalSeconds = Number(p.totalSeconds || 0) + Math.max(0, Math.round((finalizeNow - joinedMs) / 1000));
              }
            }
            if (p.isMuted && p.mutedAt) {
              const mMs = new Date(p.mutedAt).getTime();
              if (Number.isFinite(mMs) && mMs > 0) {
                p.mutedSeconds = Number(p.mutedSeconds || 0) + Math.max(0, Math.round((finalizeNow - mMs) / 1000));
              }
            }
            if (p.isDeafened && p.deafenedAt) {
              const dMs = new Date(p.deafenedAt).getTime();
              if (Number.isFinite(dMs) && dMs > 0) {
                p.deafenedSeconds = Number(p.deafenedSeconds || 0) + Math.max(0, Math.round((finalizeNow - dMs) / 1000));
              }
            }
            if (p.isStreaming && p.streamingStartedAt) {
              const sMs = new Date(p.streamingStartedAt).getTime();
              if (Number.isFinite(sMs) && sMs > 0) {
                p.streamingSeconds = Number(p.streamingSeconds || 0) + Math.max(0, Math.round((finalizeNow - sMs) / 1000));
              }
            }
            p.inVoice = false;
            p.joinedAt = null;
            p.isMuted = false;
            p.mutedAt = null;
            p.isDeafened = false;
            p.deafenedAt = null;
            p.isStreaming = false;
            p.streamingStartedAt = null;
            participants[key] = p;
          }
          let overlapSeconds = Number(va.overlapSeconds || 0);
          if (va.overlapStartedAt) {
            const ovMs = new Date(va.overlapStartedAt).getTime();
            if (Number.isFinite(ovMs) && ovMs > 0) {
              overlapSeconds += Math.max(0, Math.round((finalizeNow - ovMs) / 1000));
            }
          }
          order.details.voice_attendance = {
            ...va,
            participants,
            overlapSeconds,
            overlapStartedAt: null,
            finalizedAt: finalizeIso,
            updatedAt: finalizeIso,
          };
          order.details.coaching_state = 'COMPLETED';
          order.markModified('details');
        }

        await order.save({ session });

        // Tự động dọn dẹp phòng Voice Discord & Scheduled Event nếu là đơn Coaching đã tạo phòng
        if (order.details?.discord_voice_channel_id) {
          this.discordService
            .deleteCoachingRoom(order.details.discord_voice_channel_id)
            .catch(() => {});
        }
        if (order.details?.discord_event_id) {
          this.discordService
            .deleteCoachingScheduledEvent(order.details.discord_event_id)
            .catch(() => {});
        }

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

        // Chốt sổ (đóng băng) bảng chấm công phòng Voice Discord trước khi lưu & xóa phòng
        if (order.details?.voice_attendance) {
          const finalizeNow = Date.now();
          const finalizeIso = new Date(finalizeNow).toISOString();
          const va: any = { ...order.details.voice_attendance };
          const participants: Record<string, any> = { ...(va.participants || {}) };
          for (const key of Object.keys(participants)) {
            const p = { ...participants[key] };
            if (p.inVoice && p.joinedAt) {
              const joinedMs = new Date(p.joinedAt).getTime();
              if (Number.isFinite(joinedMs) && joinedMs > 0) {
                p.totalSeconds = Number(p.totalSeconds || 0) + Math.max(0, Math.round((finalizeNow - joinedMs) / 1000));
              }
            }
            if (p.isMuted && p.mutedAt) {
              const mMs = new Date(p.mutedAt).getTime();
              if (Number.isFinite(mMs) && mMs > 0) {
                p.mutedSeconds = Number(p.mutedSeconds || 0) + Math.max(0, Math.round((finalizeNow - mMs) / 1000));
              }
            }
            if (p.isDeafened && p.deafenedAt) {
              const dMs = new Date(p.deafenedAt).getTime();
              if (Number.isFinite(dMs) && dMs > 0) {
                p.deafenedSeconds = Number(p.deafenedSeconds || 0) + Math.max(0, Math.round((finalizeNow - dMs) / 1000));
              }
            }
            if (p.isStreaming && p.streamingStartedAt) {
              const sMs = new Date(p.streamingStartedAt).getTime();
              if (Number.isFinite(sMs) && sMs > 0) {
                p.streamingSeconds = Number(p.streamingSeconds || 0) + Math.max(0, Math.round((finalizeNow - sMs) / 1000));
              }
            }
            p.inVoice = false;
            p.joinedAt = null;
            p.isMuted = false;
            p.mutedAt = null;
            p.isDeafened = false;
            p.deafenedAt = null;
            p.isStreaming = false;
            p.streamingStartedAt = null;
            participants[key] = p;
          }
          let overlapSeconds = Number(va.overlapSeconds || 0);
          if (va.overlapStartedAt) {
            const ovMs = new Date(va.overlapStartedAt).getTime();
            if (Number.isFinite(ovMs) && ovMs > 0) {
              overlapSeconds += Math.max(0, Math.round((finalizeNow - ovMs) / 1000));
            }
          }
          order.details.voice_attendance = {
            ...va,
            participants,
            overlapSeconds,
            overlapStartedAt: null,
            finalizedAt: finalizeIso,
            updatedAt: finalizeIso,
          };
          order.details.coaching_state = 'COMPLETED';
          order.markModified('details');
        }

        await order.save({ session });

        // Tự động dọn dẹp phòng Voice Discord & Scheduled Event nếu là đơn Coaching đã tạo phòng
        if (order.details?.discord_voice_channel_id) {
          this.discordService
            .deleteCoachingRoom(order.details.discord_voice_channel_id)
            .catch(() => {});
        }
        if (order.details?.discord_event_id) {
          this.discordService
            .deleteCoachingScheduledEvent(order.details.discord_event_id)
            .catch(() => {});
        }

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

      // Với đơn Coaching hoàn thành: gửi Bot DM mời đánh giá 1-5 sao cho Học viên & thông báo hoàn tất cho Coach
      if (order.status === OrderStatus.COMPLETED && (order.serviceType === 'COACHING' || order.details?.is_coaching)) {
        const orderLink = `https://www.leorankgg.vn/orders/${order.orderCode || order._id}`;
        const customerDiscordId = order.details?.customer_discord_user_id;
        const boosterDiscordId = order.details?.booster_discord_user_id;
        if (customerDiscordId) {
          this.discordService
            .sendDirectMessage(customerDiscordId, {
              content: `✅ **Buổi Coaching #${completedCode} đã hoàn thành!**\nBấm chọn số sao bên dưới để đánh giá Coach ngay tại Discord (hoặc xem chi tiết trên web: ${orderLink}):`,
              components: [
                {
                  type: 1, // ActionRow
                  components: [
                    { type: 2, style: 2, label: '1 ★', custom_id: `rate_order:${order._id}:1` },
                    { type: 2, style: 2, label: '2 ★', custom_id: `rate_order:${order._id}:2` },
                    { type: 2, style: 2, label: '3 ★', custom_id: `rate_order:${order._id}:3` },
                    { type: 2, style: 1, label: '4 ★', custom_id: `rate_order:${order._id}:4` },
                    { type: 2, style: 3, label: '5 ★', custom_id: `rate_order:${order._id}:5` },
                  ],
                },
              ],
            })
            .catch(() => {});
        }
        if (boosterDiscordId) {
          this.discordService
            .sendDirectMessage(boosterDiscordId, {
              content: `🎉 **Buổi Coaching #${completedCode} đã được ghi nhận hoàn thành!**\nPhòng Voice & sự kiện Discord đã tự động dọn dẹp. Tiền công sẽ được giải ngân vào ví sau kỳ đối soát Escrow:\n${orderLink}`,
            })
            .catch(() => {});
        }
      }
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

          const isV2 = await this.financeV2Service.isV2Enabled();
          const orderCodeDisplay = order.orderCode || order._id.toString().slice(-6).toUpperCase();

          if (isV2) {
            await this.financeV2Service.releaseContractorEarning(
              order._id.toString(),
              order.boosterId.toString(),
            );
            this.notificationsService.notifyUser({
              userId: order.boosterId.toString(),
              title: `Khách hàng đã đánh giá & nghiệm thu đơn #${orderCodeDisplay}`,
              message: `Khách hàng đã đánh giá ${stars} sao cho bạn. Thù lao (${baseBoosterValue.toLocaleString('vi-VN')} đ) đã chuyển sang trạng thái khả dụng để gửi yêu cầu chi trả.`,
            }).catch(() => {});
          } else {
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

              this.notificationsService.notifyUser({
                userId: order.boosterId.toString(),
                title: `Khách hàng đã đánh giá & nghiệm thu đơn #${orderCodeDisplay}`,
                message: `Khách hàng đã đánh giá ${stars} sao cho bạn. Số tiền công (${baseBoosterValue.toLocaleString('vi-VN')} đ) đã được giải phóng vào số dư khả dụng!`,
              }).catch(() => {});
            }
          }
        }
      }
    }

    return { success: true, message: 'Đánh giá Booster thành công!' };
  }

  async updateQuoteDetails(orderId: string, customerId: string, body: any) {
    let filter: any;
    if (Types.ObjectId.isValid(orderId)) {
      filter = { $or: [{ _id: new Types.ObjectId(orderId) }, { orderCode: orderId }] };
    } else {
      filter = { orderCode: orderId.trim().toUpperCase() };
    }

    const order = await this.orderModel.findOne(filter);
    if (!order) throw new NotFoundException('Không tìm thấy đơn hàng');

    if (String(order.customerId) !== String(customerId)) {
      throw new ForbiddenException('Bạn không phải là chủ sở hữu đơn hàng này');
    }

    if (order.status !== OrderStatus.AWAITING_QUOTE) {
      throw new BadRequestException('Chỉ có thể chỉnh sửa thông số khi đơn đang ở trạng thái Chờ báo giá');
    }

    const nextDetails = { ...(order.details || {}) };

    if (typeof body?.current_rank === 'string' && body.current_rank.trim()) {
      nextDetails.current_rank = body.current_rank.trim();
    }
    if (body?.current_power !== undefined && body?.current_power !== null) {
      const powerNum = Number(body.current_power);
      if (Number.isFinite(powerNum) && powerNum >= 0) {
        nextDetails.current_power = Math.round(powerNum);
      }
    }
    if (typeof body?.target_badge === 'string' && body.target_badge.trim()) {
      const badgeInfo = AOV_TOP_BADGES_MAP[body.target_badge.trim()];
      if (!badgeInfo) {
        throw new BadRequestException('Cục Top mục tiêu không hợp lệ');
      }
      nextDetails.target_badge = badgeInfo.id;
      nextDetails.target_badge_label = badgeInfo.label;
      nextDetails.target_badge_image = badgeInfo.image;
    }
    if (typeof body?.proof_image === 'string' && body.proof_image.trim()) {
      nextDetails.proof_image = body.proof_image.trim();
    }

    nextDetails.quote_revision_requested = false;
    nextDetails.quote_revision_reason = undefined;
    nextDetails.quote_revision_by = undefined;
    nextDetails.quote_revision_resolved_at = new Date().toISOString();

    order.details = nextDetails;
    if (!order.timeline) order.timeline = [];
    order.timeline.push({
      status: OrderStatus.AWAITING_QUOTE,
      timestamp: new Date(),
      actor: new Types.ObjectId(customerId),
      note: `Khách hàng đã cập nhật lại thông số yêu cầu (${nextDetails.current_rank || ''}${nextDetails.current_power ? ` • ${Number(nextDetails.current_power).toLocaleString('vi-VN')} lực chiến` : ''} • ${nextDetails.target_badge_label || nextDetails.target_badge || ''})`,
    });
    order.markModified('details');
    await order.save();

    this.chatGateway.broadcastBoosterJobsUpdated();

    return {
      success: true,
      message: 'Đã cập nhật lại thông số đơn hàng! Booster có thể kiểm tra và báo giá lại.',
      order,
    };
  }

  async rejectQuote(orderId: string, customerId: string) {
    let filter: any;
    if (Types.ObjectId.isValid(orderId)) {
      filter = { $or: [{ _id: new Types.ObjectId(orderId) }, { orderCode: orderId }] };
    } else {
      filter = { orderCode: orderId.trim().toUpperCase() };
    }

    const order = await this.orderModel.findOne(filter);
    if (!order) throw new NotFoundException('Không tìm thấy đơn hàng');

    if (String(order.customerId) !== String(customerId)) {
      throw new ForbiddenException('Bạn không phải là chủ sở hữu đơn hàng này');
    }

    if (order.status !== OrderStatus.QUOTE_SUBMITTED) {
      throw new BadRequestException('Đơn hàng không ở trạng thái chờ duyệt báo giá');
    }

    const previousBoosterId = order.boosterId ? order.boosterId.toString() : null;
    order.status = OrderStatus.QUOTE_REJECTED;
    if (!order.timeline) order.timeline = [];
    order.timeline.push({
      status: OrderStatus.QUOTE_REJECTED,
      timestamp: new Date(),
      actor: new Types.ObjectId(customerId),
      note: 'Khách hàng đã từ chối báo giá của Booster',
    });
    await order.save();

    if (previousBoosterId) {
      const orderCodeDisplay = order.orderCode || order._id.toString().slice(-6).toUpperCase();
      this.notificationsService
        .notifyUser({
          userId: previousBoosterId,
          title: `Khách hàng đã từ chối báo giá đơn #${orderCodeDisplay}`,
          message: `Khách hàng không đồng ý với mức báo giá cho đơn #${orderCodeDisplay}. Đơn đã được đóng.`,
          type: 'ORDER_UPDATE',
          variant: 'warning',
        })
        .catch(() => {});
    }

    this.chatGateway.broadcastBoosterJobsUpdated();
    return {
      success: true,
      message: 'Đã từ chối báo giá. Bạn có thể đặt lại yêu cầu mới bất cứ lúc nào!',
    };
  }

}
