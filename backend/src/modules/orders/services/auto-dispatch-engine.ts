/**
 * Pure Domain Engine cho hệ thống Tự Động Nhận Đơn (Auto-Dispatch kiểu Be) & KPI Thưởng Booster.
 * Tách biệt hoàn toàn khỏi DB để kiểm thử 100% deterministic theo chuẩn TDD.
 */

export interface BonusTierRule {
  maxRejectionPercent: number; // VD: 10, 20, 30
  bonusPercent: number; // VD: 100, 70, 40
}

export interface AutoDispatchConfig {
  queueProgressThresholdPercent: number; // Mặc định: 80 (%)
  offerCountdownSeconds: number; // Mặc định: 120 (2 phút)
  kpiWindowDays: number; // Mặc định: 30 ngày
  kpiMinOrders: number; // Mặc định: 10 đơn
  maxActiveOrders: number; // Mặc định: 1
  maxQueuedOrders: number; // Mặc định: 1
  onlineHeartbeatMinutes: number; // Mặc định: 5 phút
  defaultSlaHours: number; // Mặc định: 48 giờ
  bonusTiers: BonusTierRule[];
}

export const DEFAULT_AUTO_DISPATCH_CONFIG: AutoDispatchConfig = {
  queueProgressThresholdPercent: 80,
  offerCountdownSeconds: 120,
  kpiWindowDays: 30,
  kpiMinOrders: 10,
  maxActiveOrders: 1,
  maxQueuedOrders: 1,
  onlineHeartbeatMinutes: 5,
  defaultSlaHours: 48,
  bonusTiers: [
    { maxRejectionPercent: 10, bonusPercent: 100 },
    { maxRejectionPercent: 20, bonusPercent: 70 },
    { maxRejectionPercent: 30, bonusPercent: 40 },
  ],
};

export interface DispatchOrderCandidate {
  id: string;
  gameCode: string;
  serviceSlug: string;
  server?: string;
  requiredRole?: string;
  currentRankIndex: number;
  targetRankIndex: number;
  rejectedByBoosterIds: string[];
}

export interface BoosterGameCapability {
  gameCode: string;
  approved: boolean;
  maxApprovedRankIndex: number;
  servers: string[];
  serviceSlugs: string[];
  roles?: string[];
}

export interface ActiveOrderSummary {
  id: string;
  progressPercent: number;
  isOverdueSla?: boolean;
}

export interface DispatchBoosterCandidate {
  boosterId: string;
  isOnline: boolean;
  isBanned: boolean;
  autoAcceptEnabled: boolean;
  capabilities: BoosterGameCapability[];
  activeOrders: ActiveOrderSummary[];
  queuedOrderIds: string[];
  lastOrderAssignedAt: Date | null; // null = chưa từng nhận đơn (chờ lâu nhất)
  rating: number; // 0..5
  successRate: number; // 0..100
}

export interface EligibilityResult {
  eligible: boolean;
  reason?: string;
  slotType?: 'ACTIVE' | 'QUEUED';
}

export function checkBoosterSlotAvailability(
  activeOrders: ActiveOrderSummary[],
  queuedOrderIds: string[],
  config: AutoDispatchConfig = DEFAULT_AUTO_DISPATCH_CONFIG,
): { allowed: boolean; slotType?: 'ACTIVE' | 'QUEUED'; reason?: string } {
  if (activeOrders.length === 0) {
    if (queuedOrderIds.length >= config.maxQueuedOrders && config.maxActiveOrders <= 0) {
      return { allowed: false, reason: 'NO_ACTIVE_SLOT' };
    }
    return { allowed: true, slotType: 'ACTIVE' };
  }

  if (activeOrders.length > config.maxActiveOrders) {
    return { allowed: false, reason: 'EXCEEDS_MAX_ACTIVE_ORDERS' };
  }

  if (queuedOrderIds.length >= config.maxQueuedOrders) {
    return { allowed: false, reason: 'MAX_QUEUED_ORDERS_REACHED' };
  }

  const currentOrder = activeOrders[0];
  if (currentOrder.progressPercent < config.queueProgressThresholdPercent) {
    return {
      allowed: false,
      reason: `ACTIVE_ORDER_PROGRESS_BELOW_${config.queueProgressThresholdPercent}`,
    };
  }

  return { allowed: true, slotType: 'QUEUED' };
}

export function isBoosterEligibleForOrder(
  booster: DispatchBoosterCandidate,
  order: DispatchOrderCandidate,
  mode: 'AUTO' | 'MANUAL',
  config: AutoDispatchConfig = DEFAULT_AUTO_DISPATCH_CONFIG,
): EligibilityResult {
  if (booster.isBanned) {
    return { eligible: false, reason: 'BOOSTER_BANNED' };
  }

  if (mode === 'AUTO') {
    if (!booster.autoAcceptEnabled) {
      return { eligible: false, reason: 'AUTO_ACCEPT_DISABLED' };
    }
    if (!booster.isOnline) {
      return { eligible: false, reason: 'BOOSTER_OFFLINE' };
    }
    if (order.rejectedByBoosterIds.includes(booster.boosterId)) {
      return { eligible: false, reason: 'PREVIOUSLY_REJECTED' };
    }
  }

  const normalizedGame = order.gameCode.trim().toUpperCase();
  const cap = booster.capabilities.find(
    (c) => c.gameCode.trim().toUpperCase() === normalizedGame && c.approved,
  );
  if (!cap) {
    return { eligible: false, reason: 'GAME_NOT_APPROVED' };
  }

  const requiredMaxRank = Math.max(order.currentRankIndex, order.targetRankIndex);
  if (cap.maxApprovedRankIndex < requiredMaxRank) {
    return { eligible: false, reason: 'RANK_NOT_QUALIFIED' };
  }

  if (order.server && cap.servers.length > 0) {
    const serverMatch = cap.servers.some(
      (s) => s.trim().toUpperCase() === order.server!.trim().toUpperCase(),
    );
    if (!serverMatch) {
      return { eligible: false, reason: 'SERVER_MISMATCH' };
    }
  }

  if (order.serviceSlug && cap.serviceSlugs.length > 0) {
    const serviceMatch = cap.serviceSlugs.some(
      (s) => s.trim().toLowerCase() === order.serviceSlug.trim().toLowerCase(),
    );
    if (!serviceMatch) {
      return { eligible: false, reason: 'SERVICE_MISMATCH' };
    }
  }

  if (order.requiredRole) {
    const roles = cap.roles || [];
    const roleMatch = roles.some(
      (r) => r.trim().toLowerCase() === order.requiredRole!.trim().toLowerCase(),
    );
    if (!roleMatch) {
      return { eligible: false, reason: 'ROLE_MISMATCH' };
    }
  }

  const slot = checkBoosterSlotAvailability(
    booster.activeOrders,
    booster.queuedOrderIds,
    config,
  );
  if (!slot.allowed) {
    return { eligible: false, reason: slot.reason };
  }

  return { eligible: true, slotType: slot.slotType };
}

/**
 * Ưu tiên: Chờ đơn lâu nhất -> Đánh giá cao nhất -> Tỷ lệ hoàn thành cao nhất
 */
export function rankEligibleBoosters(
  boosters: DispatchBoosterCandidate[],
): DispatchBoosterCandidate[] {
  return [...boosters].sort((a, b) => {
    const timeA = a.lastOrderAssignedAt ? a.lastOrderAssignedAt.getTime() : 0;
    const timeB = b.lastOrderAssignedAt ? b.lastOrderAssignedAt.getTime() : 0;
    if (timeA !== timeB) return timeA - timeB; // nhỏ hơn = chờ lâu hơn

    if (b.rating !== a.rating) return b.rating - a.rating;
    return b.successRate - a.successRate;
  });
}

export function selectNextBoosterForOrder(
  boosters: DispatchBoosterCandidate[],
  order: DispatchOrderCandidate,
  config: AutoDispatchConfig = DEFAULT_AUTO_DISPATCH_CONFIG,
): { booster: DispatchBoosterCandidate; slotType: 'ACTIVE' | 'QUEUED' } | null {
  const eligiblePairs: Array<{
    booster: DispatchBoosterCandidate;
    slotType: 'ACTIVE' | 'QUEUED';
  }> = [];

  for (const booster of boosters) {
    const check = isBoosterEligibleForOrder(booster, order, 'AUTO', config);
    if (check.eligible && check.slotType) {
      eligiblePairs.push({ booster, slotType: check.slotType });
    }
  }

  if (eligiblePairs.length === 0) return null;

  const ranked = rankEligibleBoosters(eligiblePairs.map((p) => p.booster));
  const winner = ranked[0];
  const pair = eligiblePairs.find((p) => p.booster.boosterId === winner.boosterId)!;
  return pair;
}

export function calculateOrderProgressPercent(params: {
  startValue: number;
  currentValue: number;
  targetValue: number;
}): number {
  const { startValue, currentValue, targetValue } = params;
  const totalDelta = targetValue - startValue;
  if (totalDelta <= 0) return 0;
  const achieved = Math.max(0, currentValue - startValue);
  const raw = (achieved / totalDelta) * 100;
  return Math.max(0, Math.min(100, Math.round(raw * 10) / 10));
}

export interface RejectionKpiEvent {
  orderId: string;
  outcome: 'ACCEPTED' | 'REJECTED' | 'CANCELLED_BY_BOOSTER' | 'EXCUSED';
  at: Date;
}

export interface RejectionKpiReport {
  windowDays: number;
  totalCountedOrders: number;
  rejectedCount: number;
  rejectionRatePercent: number;
  bonusPercent: number;
  penaltyApplied: boolean;
  nearDropWarning: boolean;
  nextDropThresholdPercent: number | null;
}

export function calculateRejectionKpi(
  events: RejectionKpiEvent[],
  config: AutoDispatchConfig = DEFAULT_AUTO_DISPATCH_CONFIG,
  now: Date = new Date(),
): RejectionKpiReport {
  const cutoffMs = now.getTime() - config.kpiWindowDays * 24 * 60 * 60 * 1000;
  const inWindow = events.filter(
    (e) => e.at.getTime() >= cutoffMs && e.outcome !== 'EXCUSED',
  );

  const totalCountedOrders = inWindow.length;
  const rejectedCount = inWindow.filter(
    (e) => e.outcome === 'REJECTED' || e.outcome === 'CANCELLED_BY_BOOSTER',
  ).length;

  const rejectionRatePercent =
    totalCountedOrders > 0
      ? Math.round((rejectedCount / totalCountedOrders) * 1000) / 10
      : 0;

  // Chỉ áp dụng mức phạt khi có từ kpiMinOrders (mặc định 10 đơn)
  if (totalCountedOrders < config.kpiMinOrders) {
    return {
      windowDays: config.kpiWindowDays,
      totalCountedOrders,
      rejectedCount,
      rejectionRatePercent,
      bonusPercent: 100,
      penaltyApplied: false,
      nearDropWarning: false,
      nextDropThresholdPercent: null,
    };
  }

  const sortedTiers = [...config.bonusTiers].sort(
    (a, b) => a.maxRejectionPercent - b.maxRejectionPercent,
  );

  let bonusPercent = 0;
  let nextDropThresholdPercent: number | null = null;

  for (const tier of sortedTiers) {
    if (rejectionRatePercent <= tier.maxRejectionPercent) {
      bonusPercent = tier.bonusPercent;
      nextDropThresholdPercent = tier.maxRejectionPercent;
      break;
    }
  }

  const nearDropWarning =
    nextDropThresholdPercent !== null &&
    nextDropThresholdPercent - rejectionRatePercent <= 3 &&
    rejectionRatePercent > 0;

  return {
    windowDays: config.kpiWindowDays,
    totalCountedOrders,
    rejectedCount,
    rejectionRatePercent,
    bonusPercent,
    penaltyApplied: true,
    nearDropWarning,
    nextDropThresholdPercent,
  };
}
