import {
  Injectable,
  Logger,
  BadRequestException,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Cron } from '@nestjs/schedule';
import { Model, Types } from 'mongoose';

import { IUser, UserRole } from '../../../database/schemas/User';
import { IOrder, OrderStatus } from '../../../database/schemas/Order';
import { IBoosterProfile } from '../../../database/schemas/BoosterProfile';
import { ISystemSetting } from '../../../database/schemas/SystemSetting';
import { NotificationsService } from '../../notifications/notifications.service';
import { MailService } from '../../../common/mail.service';
import { ChatGateway } from '../../chat/chat.gateway';
import { invalidateActiveSessionCache } from '../../../common/utils/session-cache.util';
import { isSandboxedAppEnv } from '../../../config/environment-guard';

export const BOOSTER_INACTIVITY_CONFIG_KEY = 'booster_inactivity_warning_config';
export const BOOSTER_INACTIVITY_LAST_SCAN_KEY = 'booster_inactivity_last_scan';

export type InactivityUnit = 'DAYS' | 'MONTHS';
export type BoosterInactivityStatus =
  | 'ACTIVE'
  | 'OVERDUE'
  | 'WARNED'
  | 'LOCK_DUE'
  | 'TEMP_LOCKED';

export interface BoosterInactivityConfig {
  /** Mặc định TẮT — Admin chủ động bật trong /admin/auto-dispatch */
  enabled: boolean;
  /** Số lượng thời gian không hoạt động (VD: 1 tháng hoặc 30 ngày) */
  inactivityValue: number;
  /** Đơn vị thời gian không hoạt động: MONTHS (1 tháng = 30 ngày) hoặc DAYS */
  inactivityUnit: InactivityUnit;
  /** Số ngày chờ Booster phản hồi sau khi đã gửi cảnh báo */
  responseWindowDays: number;
  /** Tự động khóa tạm thời tài khoản Booster khi quá hạn không phản hồi */
  autoLockOnNoResponse: boolean;
  /** Thời hạn khóa tạm (ngày); 0 = khóa tạm cho đến khi Admin mở khóa */
  tempLockDurationDays: number;
  /** Gửi thông báo trong hệ thống LeoRank + Push */
  notifyInApp: boolean;
  /** Gửi email cảnh báo & thông báo khóa tạm về email Booster */
  notifyEmail: boolean;
  /** Gửi thông báo tổng hợp cho Admin khi có Booster bị khóa tạm */
  notifyAdminsOnLock: boolean;
}

export interface BoosterInactivityItem {
  boosterId: string;
  username: string;
  displayName: string;
  email: string;
  avatar: string;
  games: string[];
  isReady: boolean;
  isBanned: boolean;
  isTestAccount: boolean;
  hasActiveOrder: boolean;
  activeOrdersCount: number;
  completedOrders: number;
  lastOrderAt: string | null;
  hasNeverTakenOrder: boolean;
  daysInactive: number;
  status: BoosterInactivityStatus;
  warnCount: number;
  warnedAt: string | null;
  responseDeadlineAt: string | null;
  hoursUntilLock: number | null;
  acknowledgedAt: string | null;
  lockedAt: string | null;
  bannedUntil: string | null;
  lockReason: string | null;
}

const DAY_MS = 24 * 60 * 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;

const VALID_ACCEPTED_ORDER_STATUSES = [
  OrderStatus.APPROVED,
  OrderStatus.IN_PROGRESS,
  OrderStatus.COMPLETED,
  OrderStatus.DISPUTED,
  OrderStatus.RANK_MISMATCH,
];

const ACTIVE_WORKING_ORDER_STATUSES = [
  OrderStatus.APPROVED,
  OrderStatus.IN_PROGRESS,
  OrderStatus.DISPUTED,
  OrderStatus.RANK_MISMATCH,
];

// ==================== PURE DOMAIN FUNCTIONS ====================

export function createDefaultInactivityConfig(): BoosterInactivityConfig {
  return {
    enabled: false, // Mặc định TẮT theo yêu cầu Admin
    inactivityValue: 1,
    inactivityUnit: 'MONTHS',
    responseWindowDays: 3,
    autoLockOnNoResponse: true,
    tempLockDurationDays: 0, // 0 = Khóa tạm cho đến khi Admin mở khóa
    notifyInApp: true,
    notifyEmail: true,
    notifyAdminsOnLock: true,
  };
}

export function getInactivityThresholdDays(
  config: Pick<BoosterInactivityConfig, 'inactivityValue' | 'inactivityUnit'>,
): number {
  const val = Math.max(1, Math.floor(Number(config.inactivityValue) || 1));
  return config.inactivityUnit === 'MONTHS' ? val * 30 : val;
}

export function formatInactivityThresholdLabel(
  config: Pick<BoosterInactivityConfig, 'inactivityValue' | 'inactivityUnit'>,
): string {
  const val = Math.max(1, Math.floor(Number(config.inactivityValue) || 1));
  if (config.inactivityUnit === 'MONTHS') {
    return `${val} tháng (${val * 30} ngày)`;
  }
  return `${val} ngày`;
}

export function sanitizeInactivityConfig(
  raw: any,
  fallback: BoosterInactivityConfig = createDefaultInactivityConfig(),
): BoosterInactivityConfig {
  const unit: InactivityUnit =
    raw?.inactivityUnit === 'DAYS'
      ? 'DAYS'
      : raw?.inactivityUnit === 'MONTHS'
        ? 'MONTHS'
        : fallback.inactivityUnit;

  const inactivityValue = Math.floor(Number(raw?.inactivityValue ?? fallback.inactivityValue));
  const responseWindowDays = Math.floor(
    Number(raw?.responseWindowDays ?? fallback.responseWindowDays),
  );
  const tempLockDurationDays = Math.floor(
    Number(raw?.tempLockDurationDays ?? fallback.tempLockDurationDays),
  );

  if (unit === 'MONTHS') {
    if (!Number.isFinite(inactivityValue) || inactivityValue < 1 || inactivityValue > 12) {
      throw new BadRequestException(
        'Khoảng thời gian không hoạt động theo tháng phải từ 1 đến 12 tháng.',
      );
    }
  } else {
    if (!Number.isFinite(inactivityValue) || inactivityValue < 1 || inactivityValue > 365) {
      throw new BadRequestException(
        'Khoảng thời gian không hoạt động theo ngày phải từ 1 đến 365 ngày.',
      );
    }
  }

  if (!Number.isFinite(responseWindowDays) || responseWindowDays < 1 || responseWindowDays > 30) {
    throw new BadRequestException(
      'Thời gian chờ phản hồi sau cảnh báo phải nằm trong khoảng 1 đến 30 ngày.',
    );
  }

  if (
    !Number.isFinite(tempLockDurationDays) ||
    tempLockDurationDays < 0 ||
    tempLockDurationDays > 365
  ) {
    throw new BadRequestException(
      'Thời hạn khóa tạm thời phải từ 0 (đến khi Admin mở) đến 365 ngày.',
    );
  }

  return {
    enabled: typeof raw?.enabled === 'boolean' ? raw.enabled : fallback.enabled,
    inactivityValue,
    inactivityUnit: unit,
    responseWindowDays,
    autoLockOnNoResponse:
      typeof raw?.autoLockOnNoResponse === 'boolean'
        ? raw.autoLockOnNoResponse
        : fallback.autoLockOnNoResponse,
    tempLockDurationDays,
    notifyInApp: typeof raw?.notifyInApp === 'boolean' ? raw.notifyInApp : fallback.notifyInApp,
    notifyEmail: typeof raw?.notifyEmail === 'boolean' ? raw.notifyEmail : fallback.notifyEmail,
    notifyAdminsOnLock:
      typeof raw?.notifyAdminsOnLock === 'boolean'
        ? raw.notifyAdminsOnLock
        : fallback.notifyAdminsOnLock,
  };
}

/**
 * Đánh giá trạng thái không hoạt động 2 giai đoạn (Cảnh báo -> Chờ phản hồi -> Khóa tạm thời):
 * 1. Đang bị khóa tạm do inactivity => TEMP_LOCKED.
 * 2. Đang có đơn dở dang => luôn ACTIVE (không bao giờ phạt oan Booster đang cày).
 * 3. Mốc hoạt động gần nhất = max(lastOrderAt, acknowledgedAt, profileCreatedAt).
 * 4. Nếu đang ở trạng thái WARNED (chưa phản hồi sau mốc warnedAt):
 *    - now >= responseDeadlineAt => LOCK_DUE (đủ điều kiện khóa tạm thời).
 *    - now < responseDeadlineAt => WARNED (đang đếm ngược chờ phản hồi).
 * 5. Nếu daysInactive >= thresholdDays => OVERDUE (cần gửi cảnh báo).
 * 6. Ngược lại => ACTIVE.
 */
export function evaluateBoosterInactivityState(params: {
  now: Date;
  hasActiveOrder: boolean;
  isBanned: boolean;
  lastOrderAt?: Date | null;
  profileCreatedAt?: Date | null;
  warningMeta?: {
    status?: 'NONE' | 'WARNED' | 'TEMP_LOCKED' | string | null;
    warnedAt?: Date | null;
    responseDeadlineAt?: Date | null;
    acknowledgedAt?: Date | null;
    lockedAt?: Date | null;
  } | null;
  config: Pick<BoosterInactivityConfig, 'inactivityValue' | 'inactivityUnit' | 'responseWindowDays'>;
}): {
  status: BoosterInactivityStatus;
  daysInactive: number;
  hasNeverTakenOrder: boolean;
  hoursUntilLock: number | null;
} {
  const thresholdDays = getInactivityThresholdDays(params.config);
  const hasNeverTakenOrder = !params.lastOrderAt;
  const meta = params.warningMeta || {};

  // Tính mốc hoạt động thực tế gần nhất (có tính cả lần xác nhận phản hồi gần nhất)
  const candidateTimes = [
    params.lastOrderAt ? new Date(params.lastOrderAt).getTime() : 0,
    meta.acknowledgedAt ? new Date(meta.acknowledgedAt).getTime() : 0,
    params.profileCreatedAt ? new Date(params.profileCreatedAt).getTime() : 0,
  ].filter((t) => t > 0);
  const latestActivityMs = candidateTimes.length > 0 ? Math.max(...candidateTimes) : params.now.getTime();
  const daysInactive = params.hasActiveOrder
    ? 0
    : Math.max(0, Math.floor((params.now.getTime() - latestActivityMs) / DAY_MS));

  if (params.isBanned && meta.status === 'TEMP_LOCKED') {
    return {
      status: 'TEMP_LOCKED',
      daysInactive,
      hasNeverTakenOrder,
      hoursUntilLock: 0,
    };
  }

  if (params.hasActiveOrder) {
    return {
      status: 'ACTIVE',
      daysInactive: 0,
      hasNeverTakenOrder,
      hoursUntilLock: null,
    };
  }

  // Kiểm tra cảnh báo đang chờ phản hồi
  if (meta.status === 'WARNED' && meta.warnedAt) {
    const warnedAtMs = new Date(meta.warnedAt).getTime();
    const hasRespondedAfterWarn =
      (meta.acknowledgedAt && new Date(meta.acknowledgedAt).getTime() >= warnedAtMs) ||
      (params.lastOrderAt && new Date(params.lastOrderAt).getTime() >= warnedAtMs);

    if (!hasRespondedAfterWarn) {
      const deadlineMs = meta.responseDeadlineAt
        ? new Date(meta.responseDeadlineAt).getTime()
        : warnedAtMs + params.config.responseWindowDays * DAY_MS;

      if (params.now.getTime() >= deadlineMs) {
        return {
          status: 'LOCK_DUE',
          daysInactive,
          hasNeverTakenOrder,
          hoursUntilLock: 0,
        };
      }

      const remainingHours = Math.max(1, Math.ceil((deadlineMs - params.now.getTime()) / HOUR_MS));
      return {
        status: 'WARNED',
        daysInactive,
        hasNeverTakenOrder,
        hoursUntilLock: remainingHours,
      };
    }
  }

  if (daysInactive >= thresholdDays) {
    return {
      status: 'OVERDUE',
      daysInactive,
      hasNeverTakenOrder,
      hoursUntilLock: null,
    };
  }

  return {
    status: 'ACTIVE',
    daysInactive,
    hasNeverTakenOrder,
    hoursUntilLock: null,
  };
}

// ==================== NESTJS SERVICE ====================

@Injectable()
export class AdminBoosterInactivityService {
  private readonly logger = new Logger(AdminBoosterInactivityService.name);
  private isScanning = false;

  constructor(
    @InjectModel('User') private readonly userModel: Model<IUser>,
    @InjectModel('Order') private readonly orderModel: Model<IOrder>,
    @InjectModel('BoosterProfile')
    private readonly boosterProfileModel: Model<IBoosterProfile>,
    @InjectModel('SystemSetting')
    private readonly settingModel: Model<ISystemSetting>,
    private readonly notificationsService: NotificationsService,
    private readonly mailService: MailService,
    @Optional() private readonly chatGateway?: ChatGateway,
  ) {}

  async getConfig(): Promise<BoosterInactivityConfig> {
    const doc = await this.settingModel
      .findOne({ key: BOOSTER_INACTIVITY_CONFIG_KEY })
      .lean();
    if (!doc?.value || typeof doc.value !== 'object') {
      return createDefaultInactivityConfig();
    }
    try {
      // Nếu bản ghi cũ trong DB chưa có inactivityValue -> migrate mềm về cấu hình mới (enabled: false)
      if ((doc.value as any).inactivityValue === undefined) {
        return createDefaultInactivityConfig();
      }
      return sanitizeInactivityConfig(doc.value);
    } catch {
      return createDefaultInactivityConfig();
    }
  }

  async updateConfig(body: any) {
    const current = await this.getConfig();
    const next = sanitizeInactivityConfig(body, current);
    await this.settingModel.findOneAndUpdate(
      { key: BOOSTER_INACTIVITY_CONFIG_KEY },
      {
        $set: {
          key: BOOSTER_INACTIVITY_CONFIG_KEY,
          value: next,
          description: 'Cấu hình cảnh báo & khóa tạm thời Booster không hoạt động',
          updatedAt: new Date(),
        },
      },
      { upsert: true, new: true },
    );
    return {
      success: true,
      message: next.enabled
        ? 'Đã lưu và BẬT cơ chế cảnh báo & khóa tạm thời Booster không hoạt động.'
        : 'Đã lưu cấu hình (hiện đang TẮT cơ chế tự động).',
      config: next,
    };
  }

  private async evaluateAllBoosters(
    config: BoosterInactivityConfig,
    options?: { includeTestAccounts?: boolean; boosterIds?: Types.ObjectId[] },
  ): Promise<BoosterInactivityItem[]> {
    const userFilter: Record<string, any> = {
      role: UserRole.BOOSTER,
    };
    if (!options?.includeTestAccounts) {
      userFilter.isTestAccount = { $ne: true };
    }
    if (options?.boosterIds && options.boosterIds.length > 0) {
      userFilter._id = { $in: options.boosterIds };
    }

    const boosters = await this.userModel
      .find(userFilter)
      .select('username email profile booster_info isBanned banned_until ban_reason isTestAccount createdAt')
      .lean();

    if (boosters.length === 0) return [];

    const boosterObjectIds = boosters.map((b: any) => new Types.ObjectId(String(b._id)));

    const [profiles, orderStats] = await Promise.all([
      this.boosterProfileModel
        .find({ userId: { $in: boosterObjectIds } })
        .select('userId displayName avatar games completedOrders inactivityWarning createdAt')
        .lean(),
      this.orderModel.aggregate([
        {
          $match: {
            boosterId: { $in: boosterObjectIds },
            status: { $in: VALID_ACCEPTED_ORDER_STATUSES },
          },
        },
        {
          $group: {
            _id: '$boosterId',
            lastOrderAt: { $max: '$createdAt' },
            activeOrdersCount: {
              $sum: {
                $cond: [{ $in: ['$status', ACTIVE_WORKING_ORDER_STATUSES] }, 1, 0],
              },
            },
            completedCount: {
              $sum: {
                $cond: [{ $eq: ['$status', OrderStatus.COMPLETED] }, 1, 0],
              },
            },
          },
        },
      ]),
    ]);

    const profileMap = new Map<string, any>();
    for (const p of profiles) {
      profileMap.set(String(p.userId), p);
    }

    const orderStatMap = new Map<string, any>();
    for (const s of orderStats) {
      orderStatMap.set(String(s._id), s);
    }

    const now = new Date();
    const items: BoosterInactivityItem[] = [];

    for (const u of boosters as any[]) {
      const uid = String(u._id);
      const profile = profileMap.get(uid);
      const warnMeta = profile?.inactivityWarning || {};
      const isTempLockedByInactivity = Boolean(u.isBanned && warnMeta.status === 'TEMP_LOCKED');

      // Bỏ qua các tài khoản bị khóa vì lý do vi phạm khác (không thuộc luồng khóa tạm inactivity)
      if (u.isBanned && !isTempLockedByInactivity) {
        continue;
      }

      const stat = orderStatMap.get(uid);
      const activeOrdersCount = Number(stat?.activeOrdersCount || 0);
      const hasActiveOrder = activeOrdersCount > 0;
      const lastOrderAt: Date | null = stat?.lastOrderAt ? new Date(stat.lastOrderAt) : null;
      const baselineCreatedAt: Date = profile?.createdAt
        ? new Date(profile.createdAt)
        : u.createdAt
          ? new Date(u.createdAt)
          : now;

      const evalRes = evaluateBoosterInactivityState({
        now,
        hasActiveOrder,
        isBanned: Boolean(u.isBanned),
        lastOrderAt,
        profileCreatedAt: baselineCreatedAt,
        warningMeta: {
          status: warnMeta.status || 'NONE',
          warnedAt: warnMeta.warnedAt ? new Date(warnMeta.warnedAt) : null,
          responseDeadlineAt: warnMeta.responseDeadlineAt
            ? new Date(warnMeta.responseDeadlineAt)
            : null,
          acknowledgedAt: warnMeta.acknowledgedAt ? new Date(warnMeta.acknowledgedAt) : null,
          lockedAt: warnMeta.lockedAt ? new Date(warnMeta.lockedAt) : null,
        },
        config,
      });

      const games: string[] = Array.isArray(profile?.games)
        ? Array.from(
            new Set(
              profile.games
                .map((g: any) => String(g?.gameCode || '').trim().toUpperCase())
                .filter(Boolean),
            ),
          )
        : [];

      items.push({
        boosterId: uid,
        username: u.username,
        displayName: profile?.displayName || u.username,
        email: u.email,
        avatar: profile?.avatar || u.profile?.avatar || '/default-avatar.png',
        games,
        isReady: u.booster_info?.isReady !== false,
        isBanned: Boolean(u.isBanned),
        isTestAccount: Boolean(u.isTestAccount),
        hasActiveOrder,
        activeOrdersCount,
        completedOrders: Number(stat?.completedCount ?? profile?.completedOrders ?? 0),
        lastOrderAt: lastOrderAt ? lastOrderAt.toISOString() : null,
        hasNeverTakenOrder: evalRes.hasNeverTakenOrder,
        daysInactive: evalRes.daysInactive,
        status: evalRes.status,
        warnCount: Number(warnMeta.warnCount || 0),
        warnedAt: warnMeta.warnedAt ? new Date(warnMeta.warnedAt).toISOString() : null,
        responseDeadlineAt: warnMeta.responseDeadlineAt
          ? new Date(warnMeta.responseDeadlineAt).toISOString()
          : null,
        hoursUntilLock: evalRes.hoursUntilLock,
        acknowledgedAt: warnMeta.acknowledgedAt
          ? new Date(warnMeta.acknowledgedAt).toISOString()
          : null,
        lockedAt: warnMeta.lockedAt ? new Date(warnMeta.lockedAt).toISOString() : null,
        bannedUntil: u.banned_until ? new Date(u.banned_until).toISOString() : null,
        lockReason: warnMeta.lockReason || u.ban_reason || null,
      });
    }

    const orderPriority: Record<BoosterInactivityStatus, number> = {
      LOCK_DUE: 0,
      TEMP_LOCKED: 1,
      WARNED: 2,
      OVERDUE: 3,
      ACTIVE: 4,
    };
    items.sort((a, b) => {
      if (orderPriority[a.status] !== orderPriority[b.status]) {
        return orderPriority[a.status] - orderPriority[b.status];
      }
      return b.daysInactive - a.daysInactive;
    });

    return items;
  }

  /**
   * Tổng quan cho tab Quản trị trong `/admin/auto-dispatch`.
   */
  async getOverview(query?: {
    status?: string;
    search?: string;
    game?: string;
    includeTest?: string;
  }) {
    const [config, lastScanDoc] = await Promise.all([
      this.getConfig(),
      this.settingModel.findOne({ key: BOOSTER_INACTIVITY_LAST_SCAN_KEY }).lean(),
    ]);

    const includeTestAccounts = query?.includeTest === 'true' || query?.includeTest === '1';
    const allItems = await this.evaluateAllBoosters(config, { includeTestAccounts });

    const summary = {
      totalBoosters: allItems.length,
      activeCount: allItems.filter((i) => i.status === 'ACTIVE').length,
      overdueCount: allItems.filter((i) => i.status === 'OVERDUE').length,
      warnedCount: allItems.filter((i) => i.status === 'WARNED').length,
      lockDueCount: allItems.filter((i) => i.status === 'LOCK_DUE').length,
      tempLockedCount: allItems.filter((i) => i.status === 'TEMP_LOCKED').length,
      thresholdDays: getInactivityThresholdDays(config),
      thresholdLabel: formatInactivityThresholdLabel(config),
      lastScanAt: (lastScanDoc?.value as any)?.scannedAt || null,
      lastScanTrigger: (lastScanDoc?.value as any)?.trigger || null,
      lastScanWarnedCount: Number((lastScanDoc?.value as any)?.warnedCount || 0),
      lastScanLockedCount: Number((lastScanDoc?.value as any)?.lockedCount || 0),
    };

    const availableGames = Array.from(
      new Set(allItems.flatMap((i) => i.games).filter(Boolean)),
    ).sort();

    let filtered = allItems;
    const statusFilter = String(query?.status || 'ALL').toUpperCase();
    if (['ACTIVE', 'OVERDUE', 'WARNED', 'LOCK_DUE', 'TEMP_LOCKED'].includes(statusFilter)) {
      filtered = filtered.filter((i) => i.status === statusFilter);
    } else if (statusFilter === 'AT_RISK') {
      filtered = filtered.filter((i) => i.status !== 'ACTIVE');
    }

    const gameFilter = String(query?.game || '').trim().toUpperCase();
    if (gameFilter && gameFilter !== 'ALL') {
      filtered = filtered.filter((i) => i.games.includes(gameFilter));
    }

    const search = String(query?.search || '').trim().toLowerCase();
    if (search) {
      filtered = filtered.filter(
        (i) =>
          i.username.toLowerCase().includes(search) ||
          i.displayName.toLowerCase().includes(search) ||
          i.email.toLowerCase().includes(search),
      );
    }

    return {
      success: true,
      config,
      summary,
      availableGames,
      boosters: filtered,
    };
  }

  /**
   * Trạng thái cảnh báo trực tiếp của Booster đang đăng nhập (`GET /boosters/inactivity-status`).
   */
  async getMyInactivityStatus(boosterUserId: string) {
    if (!Types.ObjectId.isValid(boosterUserId)) {
      throw new BadRequestException('ID Booster không hợp lệ.');
    }
    const config = await this.getConfig();
    if (!config.enabled) {
      return {
        success: true,
        enabled: false,
        status: null,
        config: {
          enabled: false,
          inactivityThresholdLabel: formatInactivityThresholdLabel(config),
          responseWindowDays: config.responseWindowDays,
        },
      };
    }

    const list = await this.evaluateAllBoosters(config, {
      includeTestAccounts: true,
      boosterIds: [new Types.ObjectId(boosterUserId)],
    });
    const item = list[0] || null;

    // Nếu Booster đã quay lại hoạt động (ACTIVE) -> xóa trạng thái cảnh báo cũ
    if (item && item.status === 'ACTIVE' && item.warnedAt) {
      await this.boosterProfileModel
        .updateOne(
          { userId: new Types.ObjectId(boosterUserId) },
          {
            $set: {
              'inactivityWarning.status': 'NONE',
              'inactivityWarning.daysInactive': 0,
              'inactivityWarning.warnedAt': null,
              'inactivityWarning.responseDeadlineAt': null,
            },
          },
        )
        .catch(() => undefined);
    }

    return {
      success: true,
      enabled: true,
      status: item,
      config: {
        enabled: config.enabled,
        inactivityThresholdLabel: formatInactivityThresholdLabel(config),
        responseWindowDays: config.responseWindowDays,
      },
    };
  }

  /**
   * Booster phản hồi xác nhận vẫn đang hoạt động -> hủy đếm ngược khóa tạm thời & làm mới chu kỳ!
   */
  async acknowledgeWarning(boosterUserId: string, resumeReady = true) {
    if (!Types.ObjectId.isValid(boosterUserId)) {
      throw new BadRequestException('ID Booster không hợp lệ.');
    }
    const uid = new Types.ObjectId(boosterUserId);
    const now = new Date();

    await this.boosterProfileModel.updateOne(
      { userId: uid },
      {
        $set: {
          'inactivityWarning.status': 'NONE',
          'inactivityWarning.daysInactive': 0,
          'inactivityWarning.warnedAt': null,
          'inactivityWarning.responseDeadlineAt': null,
          'inactivityWarning.acknowledgedAt': now,
        },
      },
      { upsert: true },
    );

    if (resumeReady) {
      await this.userModel.updateOne(
        { _id: uid, role: UserRole.BOOSTER, isBanned: { $ne: true } },
        { $set: { 'booster_info.isReady': true } },
      );
    }

    return {
      success: true,
      message: 'Đã xác nhận phản hồi hoạt động thành công! Cảnh báo khóa tạm thời đã được gỡ bỏ.',
    };
  }

  /**
   * Giai đoạn 1: Gửi cảnh báo (In-App + Push + Email) và bắt đầu đếm ngược thời gian phản hồi.
   */
  async warnSingleBooster(
    boosterUserId: string,
    options?: {
      force?: boolean;
      customNote?: string;
      precomputedItem?: BoosterInactivityItem;
      config?: BoosterInactivityConfig;
    },
  ): Promise<{
    sent: boolean;
    responseDeadlineAt: string | null;
    daysInactive: number;
    message: string;
  }> {
    if (!Types.ObjectId.isValid(boosterUserId)) {
      throw new BadRequestException('ID Booster không hợp lệ.');
    }

    const config = options?.config || (await this.getConfig());
    let item = options?.precomputedItem;
    if (!item) {
      const evaluated = await this.evaluateAllBoosters(config, {
        includeTestAccounts: true,
        boosterIds: [new Types.ObjectId(boosterUserId)],
      });
      item = evaluated[0];
    }
    if (!item) {
      throw new NotFoundException('Không tìm thấy tài khoản Booster.');
    }
    if (item.status === 'TEMP_LOCKED') {
      throw new BadRequestException('Tài khoản Booster này hiện đang bị khóa tạm thời.');
    }
    if (item.status === 'ACTIVE' && !options?.force) {
      return {
        sent: false,
        responseDeadlineAt: null,
        daysInactive: item.daysInactive,
        message: 'Booster hiện đang hoạt động bình thường.',
      };
    }

    const now = new Date();
    const responseDeadlineAt = new Date(now.getTime() + config.responseWindowDays * DAY_MS);
    const thresholdLabel = formatInactivityThresholdLabel(config);
    const customNote = String(options?.customNote || '').trim().slice(0, 300);
    const uid = new Types.ObjectId(boosterUserId);

    await this.boosterProfileModel.updateOne(
      { userId: uid },
      {
        $set: {
          'inactivityWarning.status': 'WARNED',
          'inactivityWarning.daysInactive': item.daysInactive,
          'inactivityWarning.lastOrderAt': item.lastOrderAt ? new Date(item.lastOrderAt) : null,
          'inactivityWarning.warnedAt': now,
          'inactivityWarning.responseDeadlineAt': responseDeadlineAt,
          'inactivityWarning.acknowledgedAt': null,
        },
        $inc: {
          'inactivityWarning.warnCount': 1,
        },
      },
      { upsert: true },
    );

    const deadlineStr = responseDeadlineAt.toLocaleString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      timeZone: 'Asia/Ho_Chi_Minh',
    });

    const title = `Cảnh báo không hoạt động: Phản hồi trong ${config.responseWindowDays} ngày`;
    const notePart = customNote ? ` Lời nhắn Admin: "${customNote}".` : '';
    const message = `Tài khoản Booster của bạn đã ${item.daysInactive} ngày không hoạt động (vượt mốc ${thresholdLabel}). Vui lòng xác nhận hoạt động hoặc nhận đơn trước ${deadlineStr}, nếu không tài khoản sẽ bị khóa tạm thời.${notePart}`;

    if (config.notifyInApp || options?.force) {
      await this.notificationsService.notifyUser({
        userId: boosterUserId,
        title,
        message,
        type: 'SYSTEM',
        variant: 'warning',
        link: '/booster/jobs',
      });
    }

    if (config.notifyEmail && item.email && !item.isTestAccount) {
      this.mailService
        .sendBoosterInactivityWarningEmail({
          to: item.email,
          username: item.username,
          daysInactive: item.daysInactive,
          inactivityThresholdLabel: thresholdLabel,
          responseWindowDays: config.responseWindowDays,
          responseDeadlineAt,
          lastOrderAt: item.lastOrderAt ? new Date(item.lastOrderAt) : null,
          customNote: customNote || undefined,
        })
        .catch((err) => {
          this.logger.error(`[BoosterInactivity] Warning email failed for ${item.username}:`, err);
        });
    }

    return {
      sent: true,
      responseDeadlineAt: responseDeadlineAt.toISOString(),
      daysInactive: item.daysInactive,
      message: `Đã gửi cảnh báo (In-App & Email) tới @${item.username}. Hạn phản hồi: ${deadlineStr}.`,
    };
  }

  /**
   * Giai đoạn 2: Khóa tạm thời tài khoản Booster khi quá hạn không phản hồi cảnh báo.
   */
  async lockBoosterTemporarily(
    boosterUserId: string,
    options?: {
      customReason?: string;
      precomputedItem?: BoosterInactivityItem;
      config?: BoosterInactivityConfig;
    },
  ): Promise<{ locked: boolean; bannedUntil: string | null; message: string }> {
    if (!Types.ObjectId.isValid(boosterUserId)) {
      throw new BadRequestException('ID Booster không hợp lệ.');
    }

    const config = options?.config || (await this.getConfig());
    let item = options?.precomputedItem;
    if (!item) {
      const evaluated = await this.evaluateAllBoosters(config, {
        includeTestAccounts: true,
        boosterIds: [new Types.ObjectId(boosterUserId)],
      });
      item = evaluated[0];
    }
    if (!item) {
      throw new NotFoundException('Không tìm thấy tài khoản Booster.');
    }
    if (item.status === 'TEMP_LOCKED') {
      return {
        locked: false,
        bannedUntil: item.bannedUntil,
        message: `Tài khoản @${item.username} hiện đã bị khóa tạm thời.`,
      };
    }

    const now = new Date();
    const bannedUntil =
      config.tempLockDurationDays > 0
        ? new Date(now.getTime() + config.tempLockDurationDays * DAY_MS)
        : null;
    const thresholdLabel = formatInactivityThresholdLabel(config);
    const reason =
      String(options?.customReason || '').trim().slice(0, 300) ||
      `Tài khoản Booster bị khóa tạm thời do không hoạt động vượt ${thresholdLabel} và không phản hồi cảnh báo trong vòng ${config.responseWindowDays} ngày.`;

    const uid = new Types.ObjectId(boosterUserId);

    await this.userModel.updateOne(
      { _id: uid, role: UserRole.BOOSTER },
      {
        $set: {
          isBanned: true,
          banned_at: now,
          banned_until: bannedUntil,
          ban_reason: reason,
          'booster_info.isReady': false,
          active_session_id: null,
        },
      },
    );

    invalidateActiveSessionCache(boosterUserId);
    this.chatGateway?.emitForceLogout(boosterUserId, null, {
      reason: 'BOOSTER_TEMP_LOCKED',
      message: reason,
    });

    await this.boosterProfileModel.updateOne(
      { userId: uid },
      {
        $set: {
          'inactivityWarning.status': 'TEMP_LOCKED',
          'inactivityWarning.daysInactive': item.daysInactive,
          'inactivityWarning.lockedAt': now,
          'inactivityWarning.lockReason': reason,
        },
      },
      { upsert: true },
    );

    if (config.notifyInApp) {
      await this.notificationsService.notifyUser({
        userId: boosterUserId,
        title: 'Tài khoản Booster đã bị khóa tạm thời',
        message: reason,
        type: 'SYSTEM',
        variant: 'error',
        link: '/contact',
      });
    }

    if (config.notifyEmail && item.email && !item.isTestAccount) {
      this.mailService
        .sendBoosterTempLockedEmail({
          to: item.email,
          username: item.username,
          daysInactive: item.daysInactive,
          responseWindowDays: config.responseWindowDays,
          bannedUntil,
          reason,
        })
        .catch((err) => {
          this.logger.error(`[BoosterInactivity] Lock email failed for ${item.username}:`, err);
        });
    }

    return {
      locked: true,
      bannedUntil: bannedUntil ? bannedUntil.toISOString() : null,
      message: `Đã khóa tạm thời tài khoản Booster @${item.username}.`,
    };
  }

  /**
   * Mở khóa tạm thời tài khoản Booster (1-click từ Admin) & cấp lại chu kỳ hoạt động mới.
   */
  async unlockBooster(boosterUserId: string) {
    if (!Types.ObjectId.isValid(boosterUserId)) {
      throw new BadRequestException('ID Booster không hợp lệ.');
    }

    const uid = new Types.ObjectId(boosterUserId);
    const user: any = await this.userModel
      .findById(uid)
      .select('username email role isBanned isTestAccount')
      .lean();
    if (!user || user.role !== UserRole.BOOSTER) {
      throw new NotFoundException('Không tìm thấy tài khoản Booster.');
    }

    const now = new Date();
    await Promise.all([
      this.userModel.updateOne(
        { _id: uid },
        {
          $set: {
            isBanned: false,
            banned_at: null,
            banned_until: null,
            ban_reason: null,
            'booster_info.isReady': true,
          },
        },
      ),
      this.boosterProfileModel.updateOne(
        { userId: uid },
        {
          $set: {
            'inactivityWarning.status': 'NONE',
            'inactivityWarning.daysInactive': 0,
            'inactivityWarning.warnedAt': null,
            'inactivityWarning.responseDeadlineAt': null,
            'inactivityWarning.lockedAt': null,
            'inactivityWarning.lockReason': null,
            'inactivityWarning.acknowledgedAt': now,
          },
        },
        { upsert: true },
      ),
    ]);

    const config = await this.getConfig();
    if (config.notifyInApp) {
      await this.notificationsService.notifyUser({
        userId: boosterUserId,
        title: 'Tài khoản Booster đã được mở khóa',
        message: 'Quản trị viên đã mở khóa tạm thời tài khoản của bạn. Bạn có thể đăng nhập và tiếp tục nhận đơn ngay bây giờ.',
        type: 'SYSTEM',
        variant: 'success',
        link: '/booster/jobs',
      });
    }

    if (config.notifyEmail && user.email && !user.isTestAccount) {
      this.mailService
        .sendBoosterUnlockedEmail({ to: user.email, username: user.username })
        .catch(() => undefined);
    }

    return {
      success: true,
      message: `Đã mở khóa tạm thời cho Booster @${user.username}.`,
    };
  }

  /**
   * Quét toàn bộ Booster:
   * - Nếu status === OVERDUE => Gửi cảnh báo (In-App + Email) & đặt hạn phản hồi.
   * - Nếu status === LOCK_DUE và autoLockOnNoResponse === true => Tự động khóa tạm thời + gửi Email.
   * - Nếu status === ACTIVE nhưng còn cờ cũ => tự động làm sạch.
   */
  async runInactivityScan(trigger: 'CRON' | 'MANUAL' = 'MANUAL') {
    if (this.isScanning) {
      return {
        success: false,
        message: 'Hệ thống đang chạy quét cảnh báo Booster. Vui lòng thử lại sau vài giây.',
      };
    }

    this.isScanning = true;
    try {
      const config = await this.getConfig();
      if (!config.enabled) {
        return {
          success: trigger === 'CRON',
          skipped: true,
          warnedCount: 0,
          lockedCount: 0,
          totalScanned: 0,
          message:
            'Tính năng Cảnh báo & Khóa tạm Booster hiện đang TẮT. Hãy bật công tắc kích hoạt trước khi chạy quét.',
        };
      }

      const items = await this.evaluateAllBoosters(config, { includeTestAccounts: false });
      let warnedCount = 0;
      let lockedCount = 0;

      for (const item of items) {
        if (item.status === 'ACTIVE') {
          if (item.warnedAt || item.lockedAt) {
            await this.boosterProfileModel
              .updateOne(
                { userId: new Types.ObjectId(item.boosterId) },
                {
                  $set: {
                    'inactivityWarning.status': 'NONE',
                    'inactivityWarning.daysInactive': 0,
                    'inactivityWarning.warnedAt': null,
                    'inactivityWarning.responseDeadlineAt': null,
                  },
                },
              )
              .catch(() => undefined);
          }
          continue;
        }

        if (item.status === 'OVERDUE') {
          const res = await this.warnSingleBooster(item.boosterId, {
            precomputedItem: item,
            config,
          });
          if (res.sent) warnedCount += 1;
          continue;
        }

        if (item.status === 'LOCK_DUE' && config.autoLockOnNoResponse) {
          const res = await this.lockBoosterTemporarily(item.boosterId, {
            precomputedItem: item,
            config,
          });
          if (res.locked) lockedCount += 1;
        }
      }

      if (config.notifyAdminsOnLock && (lockedCount > 0 || warnedCount > 0)) {
        const admins = await this.userModel
          .find({ role: UserRole.ADMIN, isBanned: { $ne: true } })
          .select('_id')
          .lean();
        const adminIds = admins.map((a: any) => String(a._id));
        if (adminIds.length > 0 && lockedCount > 0) {
          await this.notificationsService.notifyUsers(adminIds, {
            title: `Đã khóa tạm thời ${lockedCount} Booster quá hạn phản hồi`,
            message: `Hệ thống vừa gửi cảnh báo ${warnedCount} Booster và tự động khóa tạm ${lockedCount} Booster không phản hồi sau ${config.responseWindowDays} ngày. Nhấn để quản lý.`,
            type: 'SYSTEM',
            variant: 'warning',
            link: '/admin/auto-dispatch?tab=inactivity',
          });
        }
      }

      const scannedAt = new Date().toISOString();
      await this.settingModel.findOneAndUpdate(
        { key: BOOSTER_INACTIVITY_LAST_SCAN_KEY },
        {
          $set: {
            key: BOOSTER_INACTIVITY_LAST_SCAN_KEY,
            value: {
              scannedAt,
              trigger,
              totalScanned: items.length,
              warnedCount,
              lockedCount,
            },
            updatedAt: new Date(),
          },
        },
        { upsert: true },
      );

      this.logger.log(
        `[BoosterInactivity ${trigger}] Scanned ${items.length} boosters -> warned ${warnedCount}, temp-locked ${lockedCount}.`,
      );

      return {
        success: true,
        scannedAt,
        totalScanned: items.length,
        warnedCount,
        lockedCount,
        message:
          warnedCount > 0 || lockedCount > 0
            ? `Đã quét ${items.length} Booster: gửi cảnh báo ${warnedCount} và khóa tạm ${lockedCount} tài khoản.`
            : `Đã quét ${items.length} Booster — hiện không có tài khoản mới nào cần cảnh báo hoặc khóa tạm.`,
      };
    } finally {
      this.isScanning = false;
    }
  }

  /**
   * Cron kiểm tra mỗi giờ (chỉ chạy khi Admin đã BẬT tính năng enabled = true).
   */
  @Cron('0 * * * *')
  async handleHourlyInactivityCron() {
    if (process.env.ENABLE_CRON === 'false') return;
    if (isSandboxedAppEnv()) return;
    try {
      await this.runInactivityScan('CRON');
    } catch (err: any) {
      this.logger.error(`[BoosterInactivity Cron] Error: ${err?.message || err}`);
    }
  }
}
