import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import mongoose, { Connection, Model } from 'mongoose';
import { IOrder, OrderStatus } from '../../../database/schemas/Order';
import { IUser } from '../../../database/schemas/User';
import { IBoosterProfile } from '../../../database/schemas/BoosterProfile';
import {
  AutoDispatchConfig,
  DEFAULT_AUTO_DISPATCH_CONFIG,
  DispatchBoosterCandidate,
  DispatchOrderCandidate,
  RejectionKpiEvent,
  calculateRejectionKpi,
  checkBoosterSlotAvailability,
  isBoosterEligibleForOrder,
  selectNextBoosterForOrder,
} from './auto-dispatch-engine';

const CONFIG_KEY = 'auto_dispatch_config';

@Injectable()
export class AutoDispatchService {
  private readonly logger = new Logger(AutoDispatchService.name);

  constructor(
    @InjectModel('Order') private readonly orderModel: Model<IOrder>,
    @InjectModel('User') private readonly userModel: Model<IUser>,
    @InjectModel('BoosterProfile') private readonly boosterProfileModel: Model<IBoosterProfile>,
    @InjectConnection() private readonly connection: Connection,
  ) {}

  async getConfig(): Promise<AutoDispatchConfig> {
    const doc = await this.connection.db
      ?.collection('systemsettings')
      .findOne({ key: CONFIG_KEY });
    if (!doc?.value) return { ...DEFAULT_AUTO_DISPATCH_CONFIG };
    return {
      ...DEFAULT_AUTO_DISPATCH_CONFIG,
      ...doc.value,
      bonusTiers:
        Array.isArray(doc.value.bonusTiers) && doc.value.bonusTiers.length > 0
          ? doc.value.bonusTiers
          : DEFAULT_AUTO_DISPATCH_CONFIG.bonusTiers,
    };
  }

  async updateConfig(patch: Partial<AutoDispatchConfig>): Promise<AutoDispatchConfig> {
    const current = await this.getConfig();
    const next: AutoDispatchConfig = {
      ...current,
      ...patch,
      queueProgressThresholdPercent: Math.max(
        50,
        Math.min(100, Number(patch.queueProgressThresholdPercent ?? current.queueProgressThresholdPercent)),
      ),
      offerCountdownSeconds: Math.max(
        30,
        Math.min(600, Number(patch.offerCountdownSeconds ?? current.offerCountdownSeconds)),
      ),
      kpiWindowDays: Math.max(
        7,
        Math.min(90, Number(patch.kpiWindowDays ?? current.kpiWindowDays)),
      ),
      kpiMinOrders: Math.max(
        1,
        Math.min(50, Number(patch.kpiMinOrders ?? current.kpiMinOrders)),
      ),
      maxActiveOrders: 1,
      maxQueuedOrders: 1,
    };

    await this.connection.db?.collection('systemsettings').updateOne(
      { key: CONFIG_KEY },
      {
        $set: {
          key: CONFIG_KEY,
          value: next,
          description: 'Cấu hình hệ thống Tự Động Nhận Đơn (Auto-Dispatch) & KPI Thưởng Booster',
          updatedAt: new Date(),
        },
      },
      { upsert: true },
    );

    return next;
  }

  private async buildBoosterCandidate(
    user: any,
    profile: any,
    config: AutoDispatchConfig,
  ): Promise<DispatchBoosterCandidate> {
    const boosterId = String(user._id);
    const activeDocs = await this.orderModel.find({
      boosterId: user._id,
      status: { $in: [OrderStatus.IN_PROGRESS, OrderStatus.APPROVED] },
      'details.dispatchSlot': { $ne: 'QUEUED' },
    })
      .select('_id details')
      .lean<any[]>();

    const queuedDocs = await this.orderModel.find({
      boosterId: user._id,
      status: { $in: [OrderStatus.APPROVED, OrderStatus.PAID] },
      'details.dispatchSlot': 'QUEUED',
    })
      .select('_id')
      .lean<any[]>();

    const heartbeatCutoff = Date.now() - config.onlineHeartbeatMinutes * 60 * 1000;
    const lastOnline = user.booster_info?.lastOnlineAt
      ? new Date(user.booster_info.lastOnlineAt).getTime()
      : 0;
    const isOnline =
      Boolean(user.booster_info?.isReady ?? true) &&
      (lastOnline >= heartbeatCutoff || Boolean(user.booster_info?.autoAcceptEnabled));

    const games = Array.isArray(profile?.games) ? profile.games : [];
    const selectedGames: string[] = Array.isArray(user.booster_info?.service_settings?.selectedGames)
      ? user.booster_info.service_settings.selectedGames
      : [];

    const capabilities = (games.length > 0 ? games : selectedGames.map((g) => ({ gameCode: g }))).map(
      (g: any) => ({
        gameCode: String(g.gameCode || 'LOL').toUpperCase(),
        approved: true,
        maxApprovedRankIndex: typeof g.maxRankIndex === 'number' ? g.maxRankIndex : 30,
        servers: Array.isArray(g.servers) && g.servers.length > 0 ? g.servers : ['VN'],
        serviceSlugs: Array.isArray(g.services) ? g.services : [],
        roles: Array.isArray(g.roles) ? g.roles : [],
      }),
    );

    return {
      boosterId,
      isOnline,
      isBanned: Boolean(user.isBanned),
      autoAcceptEnabled: Boolean((user.booster_info as any)?.autoAcceptEnabled),
      capabilities,
      activeOrders: activeDocs.map((o) => ({
        id: String(o._id),
        progressPercent: Number(o.details?.progressPercent || 0),
      })),
      queuedOrderIds: queuedDocs.map((o) => String(o._id)),
      lastOrderAssignedAt: user.booster_info?.lastOrderAssignedAt
        ? new Date(user.booster_info.lastOrderAssignedAt)
        : null,
      rating: Number(profile?.rating || 5),
      successRate: Number(profile?.successRate || 100),
    };
  }

  private toOrderCandidate(order: any): DispatchOrderCandidate {
    return {
      id: String(order._id),
      gameCode: String(
        order.snapshot?.gameCode || order.details?.gameCode || order.details?.game || 'LOL',
      ).toUpperCase(),
      serviceSlug: String(order.snapshot?.serviceSlug || order.serviceType || 'rank-boost'),
      server: order.details?.server || 'VN',
      requiredRole: order.details?.requiredRole || undefined,
      currentRankIndex: Number(order.details?.currentRankIndex || 0),
      targetRankIndex: Number(order.details?.targetRankIndex || 0),
      rejectedByBoosterIds: Array.isArray(order.details?.rejectedByBoosterIds)
        ? order.details.rejectedByBoosterIds.map(String)
        : [],
    };
  }

  async getBoosterDashboard(boosterUserId: string) {
    const config = await this.getConfig();
    const [user, profile] = await Promise.all([
      this.userModel.findById(boosterUserId).lean(),
      this.boosterProfileModel.findOne({ userId: boosterUserId }).lean<any>(),
    ]);
    if (!user) throw new NotFoundException('Không tìm thấy tài khoản Booster.');

    const [activeOrder, queuedOrder, pendingOffer, recentHistoryOrders] = await Promise.all([
      this.orderModel.findOne({
        boosterId: boosterUserId,
        status: { $in: [OrderStatus.IN_PROGRESS, OrderStatus.APPROVED] },
        'details.dispatchSlot': { $ne: 'QUEUED' },
        'details.offerStatus': { $ne: 'PENDING_CONFIRM' },
      })
        .sort({ updatedAt: -1 })
        .lean<any>(),
      this.orderModel.findOne({
        boosterId: boosterUserId,
        status: { $in: [OrderStatus.APPROVED, OrderStatus.PAID] },
        'details.dispatchSlot': 'QUEUED',
      })
        .sort({ createdAt: 1 })
        .lean<any>(),
      this.orderModel.findOne({
        boosterId: boosterUserId,
        'details.offerStatus': 'PENDING_CONFIRM',
      })
        .sort({ updatedAt: -1 })
        .lean<any>(),
      this.orderModel.find({
        $or: [
          { boosterId: boosterUserId },
          { 'details.dispatchHistory.boosterId': boosterUserId },
        ],
        createdAt: {
          $gte: new Date(Date.now() - config.kpiWindowDays * 24 * 60 * 60 * 1000),
        },
      })
        .select('_id details status createdAt')
        .lean<any[]>(),
    ]);

    const kpiEvents: RejectionKpiEvent[] = [];
    for (const o of recentHistoryOrders) {
      const history = Array.isArray(o.details?.dispatchHistory) ? o.details.dispatchHistory : [];
      const mine = history.filter((h: any) => String(h.boosterId) === String(boosterUserId));
      if (mine.length > 0) {
        for (const h of mine) {
          kpiEvents.push({
            orderId: String(o._id),
            outcome: h.excused
              ? 'EXCUSED'
              : h.action === 'REJECTED'
              ? 'REJECTED'
              : h.action === 'CANCELLED_BY_BOOSTER'
              ? 'CANCELLED_BY_BOOSTER'
              : 'ACCEPTED',
            at: new Date(h.at || o.createdAt),
          });
        }
      } else if (String(o.boosterId) === String(boosterUserId)) {
        kpiEvents.push({
          orderId: String(o._id),
          outcome: 'ACCEPTED',
          at: new Date(o.createdAt),
        });
      }
    }

    const kpi = calculateRejectionKpi(kpiEvents, config);

    return {
      autoAcceptEnabled: Boolean((user.booster_info as any)?.autoAcceptEnabled),
      config,
      activeOrder: activeOrder
        ? {
            _id: activeOrder._id,
            orderCode: activeOrder.orderCode,
            gameCode: activeOrder.snapshot?.gameCode || activeOrder.details?.game || 'LOL',
            serviceType: activeOrder.serviceType,
            progressPercent: Number(activeOrder.details?.progressPercent || 0),
            status: activeOrder.status,
            totalAmount: activeOrder.pricing?.total_amount || 0,
          }
        : null,
      queuedOrder: queuedOrder
        ? {
            _id: queuedOrder._id,
            orderCode: queuedOrder.orderCode,
            gameCode: queuedOrder.snapshot?.gameCode || queuedOrder.details?.game || 'LOL',
            serviceType: queuedOrder.serviceType,
            totalAmount: queuedOrder.pricing?.total_amount || 0,
          }
        : null,
      pendingOffer: pendingOffer
        ? {
            _id: pendingOffer._id,
            orderCode: pendingOffer.orderCode,
            gameCode: pendingOffer.snapshot?.gameCode || pendingOffer.details?.game || 'LOL',
            serviceType: pendingOffer.serviceType,
            totalAmount: pendingOffer.pricing?.total_amount || 0,
            offerExpiresAt: pendingOffer.details?.offerExpiresAt,
            dispatchSlot: pendingOffer.details?.dispatchSlot || 'ACTIVE',
          }
        : null,
      kpi,
    };
  }

  async toggleAutoAccept(boosterUserId: string, enabled: boolean) {
    await this.userModel.findByIdAndUpdate(boosterUserId, {
      $set: {
        'booster_info.autoAcceptEnabled': Boolean(enabled),
        'booster_info.lastOnlineAt': new Date(),
      },
    });
    return { success: true, autoAcceptEnabled: Boolean(enabled) };
  }

  async recordHeartbeat(boosterUserId: string) {
    await this.userModel.findByIdAndUpdate(boosterUserId, {
      $set: { 'booster_info.lastOnlineAt': new Date() },
    });
    return { success: true, timestamp: new Date().toISOString() };
  }

  async getManualEligibleOrders(boosterUserId: string) {
    const config = await this.getConfig();
    const [user, profile, openOrders] = await Promise.all([
      this.userModel.findById(boosterUserId).lean(),
      this.boosterProfileModel.findOne({ userId: boosterUserId }).lean<any>(),
      this.orderModel.find({
        status: OrderStatus.PAID,
        boosterId: { $exists: false },
      })
        .sort({ createdAt: 1 })
        .limit(50)
        .lean<any[]>(),
    ]);
    if (!user) throw new NotFoundException('Không tìm thấy tài khoản Booster.');

    const candidate = await this.buildBoosterCandidate(user, profile, config);
    const isTestBooster = Boolean((user as any).isTestAccount);
    const eligibleOrders = openOrders.filter((o) => {
      const isTestOrder = Boolean(o.isTest || o.details?.isTest || o.details?.is_test);
      if (isTestOrder !== isTestBooster) return false;
      const check = isBoosterEligibleForOrder(
        candidate,
        this.toOrderCandidate(o),
        'MANUAL',
        config,
      );
      return check.eligible;
    });

    return { orders: eligibleOrders, slotCheck: checkBoosterSlotAvailability(candidate.activeOrders, candidate.queuedOrderIds, config) };
  }

  async claimOrderManually(boosterUserId: string, orderId: string) {
    const config = await this.getConfig();
    const [user, profile, order] = await Promise.all([
      this.userModel.findById(boosterUserId).lean(),
      this.boosterProfileModel.findOne({ userId: boosterUserId }).lean<any>(),
      this.orderModel.findById(orderId).lean<any>(),
    ]);

    if (!user) throw new NotFoundException('Không tìm thấy tài khoản Booster.');
    if (!order) throw new NotFoundException('Không tìm thấy đơn hàng.');

    const isTestBooster = Boolean((user as any).isTestAccount);
    const isTestOrder = Boolean(order.isTest || order.details?.isTest || order.details?.is_test);
    if (isTestBooster !== isTestOrder) {
      throw new BadRequestException('Đơn hàng không thuộc môi trường hợp lệ của tài khoản này.');
    }

    const candidate = await this.buildBoosterCandidate(user, profile, config);
    const check = isBoosterEligibleForOrder(
      candidate,
      this.toOrderCandidate(order),
      'MANUAL',
      config,
    );
    if (!check.eligible) {
      throw new BadRequestException(`Không đủ điều kiện nhận đơn: ${check.reason}`);
    }

    // Atomic claim: đảm bảo không bao giờ 2 Booster nhận cùng 1 đơn
    const claimed = await this.orderModel.findOneAndUpdate(
      {
        _id: orderId,
        status: OrderStatus.PAID,
        $or: [{ boosterId: null }, { boosterId: { $exists: false } }],
      },
      {
        $set: {
          boosterId: new mongoose.Types.ObjectId(boosterUserId),
          status: check.slotType === 'ACTIVE' ? OrderStatus.IN_PROGRESS : OrderStatus.APPROVED,
          'details.dispatchSlot': check.slotType,
          'details.offerStatus': 'ACCEPTED',
          'details.dispatchMode': 'MANUAL_MARKET',
        },
        $push: {
          'details.dispatchHistory': {
            boosterId: boosterUserId,
            action: 'ACCEPTED',
            at: new Date(),
          },
        },
      },
      { new: true },
    );

    if (!claimed) {
      throw new ConflictException('Đơn hàng này vừa được Booster khác nhận.');
    }

    await this.userModel.findByIdAndUpdate(boosterUserId, {
      $set: { 'booster_info.lastOrderAssignedAt': new Date() },
    });

    return { success: true, order: claimed, slotType: check.slotType };
  }

  async dispatchOrderAutomatically(orderId: string) {
    const config = await this.getConfig();
    const order = await this.orderModel.findById(orderId).lean<any>();
    if (!order || order.status !== OrderStatus.PAID || order.boosterId) {
      return { dispatched: false, reason: 'ORDER_NOT_DISPATCHABLE' };
    }

    const isTestOrder = Boolean(order.isTest || order.details?.isTest || order.details?.is_test);
    const boosterUsers = await this.userModel.find({
      role: 'BOOSTER',
      isBanned: { $ne: true },
      'booster_info.autoAcceptEnabled': true,
      isTestAccount: isTestOrder ? true : { $ne: true },
    }).lean();

    const profiles = await this.boosterProfileModel.find({
      userId: { $in: boosterUsers.map((u) => u._id) },
    }).lean();
    const profileMap = new Map(profiles.map((p) => [String(p.userId), p]));

    const candidates: DispatchBoosterCandidate[] = [];
    for (const u of boosterUsers) {
      candidates.push(
        await this.buildBoosterCandidate(u, profileMap.get(String(u._id)), config),
      );
    }

    const selected = selectNextBoosterForOrder(
      candidates,
      this.toOrderCandidate(order),
      config,
    );
    if (!selected) {
      await this.orderModel.findByIdAndUpdate(orderId, {
        $set: { 'details.waitingAdminQueue': true },
      });
      return { dispatched: false, reason: 'NO_ELIGIBLE_BOOSTER_QUEUED_FOR_ADMIN' };
    }

    const expiresAt = new Date(Date.now() + config.offerCountdownSeconds * 1000);
    const assigned = await this.orderModel.findOneAndUpdate(
      {
        _id: orderId,
        status: OrderStatus.PAID,
        $or: [{ boosterId: null }, { boosterId: { $exists: false } }],
      },
      {
        $set: {
          boosterId: new mongoose.Types.ObjectId(selected.booster.boosterId),
          status: OrderStatus.APPROVED,
          'details.dispatchSlot': selected.slotType,
          'details.offerStatus': 'PENDING_CONFIRM',
          'details.offerExpiresAt': expiresAt,
          'details.waitingAdminQueue': false,
          'details.dispatchMode': 'AUTO_DISPATCH',
        },
      },
      { new: true },
    );

    if (!assigned) {
      return { dispatched: false, reason: 'CONCURRENT_CLAIM_DETECTED' };
    }

    await this.userModel.findByIdAndUpdate(selected.booster.boosterId, {
      $set: { 'booster_info.lastOrderAssignedAt': new Date() },
    });

    return {
      dispatched: true,
      boosterId: selected.booster.boosterId,
      slotType: selected.slotType,
      offerExpiresAt: expiresAt,
    };
  }

  async respondToOffer(
    boosterUserId: string,
    orderId: string,
    action: 'ACCEPT' | 'REJECT',
    reason?: string,
  ) {
    const order = await this.orderModel.findOne({
      _id: orderId,
      boosterId: boosterUserId,
      'details.offerStatus': 'PENDING_CONFIRM',
    });
    if (!order) {
      throw new NotFoundException('Không tìm thấy lời mời đơn hàng đang chờ xác nhận.');
    }

    if (action === 'ACCEPT') {
      const slot = order.details?.dispatchSlot || 'ACTIVE';
      await this.orderModel.findByIdAndUpdate(orderId, {
        $set: {
          status: slot === 'ACTIVE' ? OrderStatus.IN_PROGRESS : OrderStatus.APPROVED,
          'details.offerStatus': 'ACCEPTED',
        },
        $push: {
          'details.dispatchHistory': {
            boosterId: boosterUserId,
            action: 'ACCEPTED',
            at: new Date(),
          },
        },
      });
      return { success: true, action: 'ACCEPTED' };
    }

    // REJECT: trả đơn về hàng chờ, lưu boosterId vào danh sách không nổ lại, và nổ ngay cho người tiếp theo
    await this.orderModel.findByIdAndUpdate(orderId, {
      $unset: { boosterId: '' },
      $set: {
        status: OrderStatus.PAID,
        'details.offerStatus': 'REJECTED',
      },
      $addToSet: {
        'details.rejectedByBoosterIds': boosterUserId,
      },
      $push: {
        'details.dispatchHistory': {
          boosterId: boosterUserId,
          action: 'REJECTED',
          reason: (reason || 'Từ chối nhận đơn tự động').trim(),
          excused: false,
          at: new Date(),
        },
      },
    });

    const redispatch = await this.dispatchOrderAutomatically(orderId);
    return { success: true, action: 'REJECTED', redispatch };
  }

  async getAdminOverview() {
    const config = await this.getConfig();
    const [waitingQueue, recentDispatched] = await Promise.all([
      this.orderModel.find({
        status: OrderStatus.PAID,
        $or: [{ boosterId: null }, { boosterId: { $exists: false } }],
      })
        .sort({ createdAt: 1 })
        .limit(50)
        .lean<any[]>(),
      this.orderModel.find({
        'details.dispatchHistory.0': { $exists: true },
      })
        .sort({ updatedAt: -1 })
        .limit(50)
        .select('_id orderCode serviceType status boosterId details pricing updatedAt')
        .lean<any[]>(),
    ]);

    const pendingExcuses: Array<{
      orderId: string;
      orderCode: string;
      boosterId: string;
      reason: string;
      at: Date;
    }> = [];

    for (const o of recentDispatched) {
      const hist = Array.isArray(o.details?.dispatchHistory) ? o.details.dispatchHistory : [];
      for (const h of hist) {
        if ((h.action === 'REJECTED' || h.action === 'CANCELLED_BY_BOOSTER') && !h.excused) {
          pendingExcuses.push({
            orderId: String(o._id),
            orderCode: o.orderCode || String(o._id).slice(-6),
            boosterId: String(h.boosterId),
            reason: h.reason || 'Không ghi lý do',
            at: h.at,
          });
        }
      }
    }

    return { config, waitingQueue, pendingExcuses, recentDispatched };
  }

  async adminManualAssign(orderId: string, boosterUserId: string) {
    const updated = await this.orderModel.findOneAndUpdate(
      { _id: orderId, status: OrderStatus.PAID },
      {
        $set: {
          boosterId: new mongoose.Types.ObjectId(boosterUserId),
          status: OrderStatus.IN_PROGRESS,
          'details.dispatchSlot': 'ACTIVE',
          'details.offerStatus': 'ACCEPTED',
          'details.waitingAdminQueue': false,
          'details.dispatchMode': 'ADMIN_MANUAL',
        },
        $push: {
          'details.dispatchHistory': {
            boosterId: boosterUserId,
            action: 'ACCEPTED',
            reason: 'Admin gán thủ công',
            at: new Date(),
          },
        },
      },
      { new: true },
    );
    if (!updated) throw new BadRequestException('Đơn hàng không còn ở trạng thái chờ gán.');
    return { success: true, order: updated };
  }

  async adminApproveExcuse(orderId: string, boosterUserId: string, adminUserId: string) {
    const order = await this.orderModel.findById(orderId);
    if (!order) throw new NotFoundException('Không tìm thấy đơn hàng.');

    const hist = Array.isArray(order.details?.dispatchHistory)
      ? order.details.dispatchHistory
      : [];
    let modified = false;
    for (const item of hist) {
      if (
        String(item.boosterId) === String(boosterUserId) &&
        (item.action === 'REJECTED' || item.action === 'CANCELLED_BY_BOOSTER') &&
        !item.excused
      ) {
        item.excused = true;
        item.excusedBy = adminUserId;
        item.excusedAt = new Date();
        modified = true;
      }
    }

    if (!modified) {
      throw new BadRequestException('Không tìm thấy lượt từ chối chưa duyệt của Booster này.');
    }

    order.markModified('details');
    await order.save();
    return { success: true };
  }

  /**
   * Cron mỗi 15 giây: Tự động chốt nhận đơn quá hạn 2 phút (không phụ thuộc Frontend).
   */
  @Cron('*/15 * * * * *')
  async processExpiredOffers() {
    try {
      const now = new Date();
      const expired = await this.orderModel.find({
        'details.offerStatus': 'PENDING_CONFIRM',
        'details.offerExpiresAt': { $lte: now },
      })
        .select('_id boosterId details')
        .lean<any[]>();

      for (const o of expired) {
        const slot = o.details?.dispatchSlot || 'ACTIVE';
        await this.orderModel.findOneAndUpdate(
          { _id: o._id, 'details.offerStatus': 'PENDING_CONFIRM' },
          {
            $set: {
              status: slot === 'ACTIVE' ? OrderStatus.IN_PROGRESS : OrderStatus.APPROVED,
              'details.offerStatus': 'EXPIRED_AUTO_ACCEPTED',
            },
            $push: {
              'details.dispatchHistory': {
                boosterId: String(o.boosterId),
                action: 'ACCEPTED',
                reason: 'Hết 2 phút tự động xác nhận nhận đơn',
                at: now,
              },
            },
          },
        );
      }
    } catch (err: any) {
      this.logger.warn(`processExpiredOffers error: ${err?.message}`);
    }
  }
}
