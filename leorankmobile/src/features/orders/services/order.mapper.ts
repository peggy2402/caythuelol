import {
  asArray,
  asIsoDate,
  asNumber,
  asOptionalString,
  asRecord,
  asString,
} from '@/core/api/types/api.types';
import { getGameMeta, normalizeGameCode } from '@/shared/constants/games';
import type {
  BoosterStatsSummary,
  MobileOrder,
  MobileOrderDetail,
  OrderAccountInfo,
  OrderDisputeInfo,
  OrderMatchItem,
  OrderProgressInfo,
  OrderRatingInfo,
  OrderTimelineEntry,
} from '../types/order.types';

export function mapMobileOrder(raw: unknown): MobileOrder {
  const data = asRecord(raw);
  const snapshot = asRecord(data.snapshot);
  const details = asRecord(data.details);
  const pricing = asRecord(data.pricing);
  const customer = asRecord(data.customerId ?? data.customer);
  const booster = asRecord(data.boosterId ?? data.booster);

  const id = asString(data._id ?? data.id);
  const gameRaw = asString(snapshot.gameCode ?? data.gameCode ?? data.game ?? details.game, 'LOL');

  return {
    id,
    orderCode: asString(data.orderCode, id.slice(-6).toUpperCase()),
    gameCode: normalizeGameCode(gameRaw),
    serviceType: asString(data.serviceType, 'RANK_BOOST'),
    status: asString(data.status, 'PENDING_PAYMENT'),
    totalPrice: asNumber(pricing.total_amount ?? data.totalPrice ?? data.price, 0),
    boosterPayout: asNumber(
      pricing.booster_earnings ?? pricing.booster_payout ?? data.boosterPayout,
      0
    ),
    currentRank: asOptionalString(details.current_rank ?? details.currentRank ?? data.currentRank),
    targetRank: asOptionalString(
      details.desired_rank ?? details.target_rank ?? details.targetRank ?? data.targetRank
    ),
    ingameName: asOptionalString(details.ingame_name ?? data.ingameName),
    server: asOptionalString(details.server ?? data.server),
    customerName: asOptionalString(customer.username ?? data.customerName),
    boosterName: asOptionalString(booster.username ?? data.boosterName),
    isDirectOrder: Boolean(data.boosterId && data.status === 'PAID'),
    createdAt: asIsoDate(data.createdAt),
  };
}

function mapMatchItem(raw: unknown, idx: number): OrderMatchItem {
  const m = asRecord(raw);
  const rawResult = asString(m.result, 'WIN').toUpperCase();
  return {
    id: asString(m.match_id ?? m._id ?? m.id, `match-${idx}`),
    mode: asString(m.mode, 'Xếp hạng'),
    champion: asString(m.champion, 'Chưa rõ'),
    result: rawResult === 'LOSS' ? 'LOSS' : 'WIN',
    lpChange: asNumber(m.lp_change ?? m.lpChange, 0),
    reason: asString(m.reason ?? m.note, ''),
    riotMatchId: asString(m.riotMatchId ?? m.matchId, ''),
    timestamp: asIsoDate(m.timestamp ?? m.createdAt),
  };
}

function mapTimelineItem(raw: unknown): OrderTimelineEntry {
  const t = asRecord(raw);
  return {
    status: asString(t.status, 'UPDATED'),
    note: asString(t.note, ''),
    timestamp: asIsoDate(t.timestamp ?? t.createdAt),
  };
}

export function mapMobileOrderDetail(raw: unknown): MobileOrderDetail {
  const base = mapMobileOrder(raw);
  const data = asRecord(raw);
  const details = asRecord(data.details);
  const pricing = asRecord(data.pricing);
  const options = asRecord(data.options);
  const snapshot = asRecord(data.snapshot);
  const initialState = asRecord(snapshot.initialState);
  const targetState = asRecord(snapshot.targetState);

  const customerObj = asRecord(data.customerId);
  const boosterObj = asRecord(data.boosterId);
  const customerId =
    typeof data.customerId === 'string'
      ? data.customerId
      : asOptionalString(customerObj._id ?? customerObj.id);
  const boosterId =
    typeof data.boosterId === 'string'
      ? data.boosterId
      : asOptionalString(boosterObj._id ?? boosterObj.id);

  const rawAccount = asRecord(details.account_info);
  const accountUsername = asString(
    rawAccount.username ?? details.account_username,
    ''
  );
  const accountPassword = asString(
    rawAccount.password ?? details.account_password,
    ''
  );
  const accountInfo: OrderAccountInfo | null =
    accountUsername || accountPassword
      ? {
          platform: asString(rawAccount.platform, 'Riot'),
          username: accountUsername,
          password: accountPassword,
        }
      : null;

  const rawDispute = asRecord(data.dispute);
  const dispute: OrderDisputeInfo | null =
    rawDispute.reason || rawDispute.status || base.status === 'DISPUTED'
      ? {
          status: asString(rawDispute.status, base.status === 'DISPUTED' ? 'OPEN' : 'RESOLVED'),
          reason: asString(rawDispute.reason, 'Đơn hàng đang có khiếu nại'),
          category: asOptionalString(rawDispute.category),
          openedByRole: asOptionalString(rawDispute.openedByRole ?? rawDispute.createdByRole),
          resolution: asOptionalString(rawDispute.resolution),
          adminNote: asOptionalString(rawDispute.adminNote),
        }
      : null;

  const rawRating = asRecord(data.rating);
  const stars = asNumber(rawRating.stars ?? rawRating.rating, 0);
  const rating: OrderRatingInfo | null =
    stars > 0
      ? {
          stars,
          comment: asString(rawRating.comment, ''),
          createdAt: asOptionalString(rawRating.createdAt),
        }
      : null;

  const depositAmount = asNumber(
    pricing.deposit_amount ?? snapshot.depositAmount,
    base.totalPrice
  );
  const depositPercent = asNumber(
    pricing.deposit_percent ?? snapshot.depositPercent,
    base.totalPrice > 0 && depositAmount < base.totalPrice
      ? Math.round((depositAmount / base.totalPrice) * 100)
      : 100
  );
  const isSettled =
    base.status === 'SETTLED' ||
    asString(data.settlement_status ?? pricing.settlement_status, '').toUpperCase() === 'SETTLED';
  const remainingAmount = isSettled ? 0 : Math.max(0, base.totalPrice - depositAmount);

  const matchHistory = asArray(data.match_history).map((m, idx) => mapMatchItem(m, idx));
  const timeline = asArray(data.timeline).map(mapTimelineItem);

  return {
    ...base,
    customerId,
    boosterId,
    startRank: asOptionalString(
      details.start_rank ?? initialState.rankLabel ?? details.current_rank
    ),
    currentLp: asNumber(details.current_lp ?? details.start_lp ?? initialState.lp, 0),
    targetLp: asNumber(details.target_lp ?? details.desired_points ?? targetState.lp, 0),
    matchCount: asNumber(
      details.match_count ??
        details.placement_matches ??
        details.num_games ??
        details.matches ??
        details.steps_count,
      0
    ),
    currentLevel: asNumber(details.current_level, 0),
    targetLevel: asNumber(details.target_level, 0),
    depositAmount,
    depositPercent,
    remainingAmount,
    discountAmount: asNumber(pricing.discount_amount ?? snapshot.discountAmount, 0),
    couponCode: asOptionalString(pricing.coupon_code),
    note: asOptionalString(details.note),
    queueType: asOptionalString(details.queue_type ?? details.queueType),
    settlementStatus: asOptionalString(data.settlement_status ?? pricing.settlement_status),
    addons: {
      express: Boolean(options.express),
      duo: Boolean(options.duo),
      streaming: Boolean(options.streaming),
      specificChamps: Boolean(options.specific_champs || options.specificChamps),
      schedule: Boolean(options.schedule),
    },
    accountInfo,
    matchHistory,
    timeline,
    dispute,
    rating,
  };
}

export function computeOrderProgress(order: MobileOrderDetail): OrderProgressInfo {
  const game = getGameMeta(order.gameCode);
  const winsCount = order.matchHistory.filter((m) => m.result === 'WIN').length;
  const lossesCount = order.matchHistory.filter((m) => m.result === 'LOSS').length;
  const netPointsDelta = order.matchHistory.reduce((sum, m) => sum + (m.lpChange || 0), 0);
  const status = order.status.toUpperCase();
  const svc = order.serviceType.toUpperCase();

  if (status === 'COMPLETED' || status === 'SETTLED') {
    return {
      percent: 100,
      label: 'Hoàn thành 100%',
      detailText: `${winsCount} Thắng · ${lossesCount} Thua (${netPointsDelta >= 0 ? '+' : ''}${netPointsDelta} ${game.pointUnit})`,
      winsCount,
      lossesCount,
      netPointsDelta,
    };
  }

  if (status === 'CANCELLED' || status === 'REFUNDED' || status === 'REJECTED') {
    return {
      percent: 0,
      label: 'Đơn đã dừng / hủy',
      detailText: 'Không còn chạy tiến độ',
      winsCount,
      lossesCount,
      netPointsDelta,
    };
  }

  if ((svc === 'MATCHES' || svc === 'NET_WINS') && order.matchCount > 0) {
    const done = svc === 'NET_WINS' ? Math.max(0, winsCount - lossesCount) : winsCount;
    const pct = Math.min(100, Math.round((done / order.matchCount) * 100));
    return {
      percent: pct,
      label: `${done}/${order.matchCount} trận thắng (${pct}%)`,
      detailText: `Đã đánh ${order.matchHistory.length} trận · ${winsCount}W-${lossesCount}L`,
      winsCount,
      lossesCount,
      netPointsDelta,
    };
  }

  if (svc === 'PLACEMENTS' && order.matchCount > 0) {
    const played = order.matchHistory.length;
    const pct = Math.min(100, Math.round((played / order.matchCount) * 100));
    return {
      percent: pct,
      label: `${played}/${order.matchCount} trận phân hạng (${pct}%)`,
      detailText: `${winsCount} Thắng · ${lossesCount} Thua`,
      winsCount,
      lossesCount,
      netPointsDelta,
    };
  }

  if (svc === 'LEVELING' && order.targetLevel > order.currentLevel && order.targetLevel > 0) {
    const basePct = status === 'IN_PROGRESS' ? Math.min(95, 15 + order.matchHistory.length * 10) : 5;
    return {
      percent: basePct,
      label: `Cấp ${order.currentLevel} -> Cấp ${order.targetLevel}`,
      detailText: `Đã ghi nhận ${order.matchHistory.length} trận`,
      winsCount,
      lossesCount,
      netPointsDelta,
    };
  }

  if (order.targetLp > order.currentLp && order.targetLp > 0) {
    const gained = Math.max(0, netPointsDelta);
    const needed = Math.max(1, order.targetLp - order.currentLp);
    const pct = Math.min(99, Math.round((gained / needed) * 100));
    return {
      percent: status === 'IN_PROGRESS' ? Math.max(5, pct) : pct,
      label: `${order.currentLp + gained}/${order.targetLp} ${game.pointUnit}`,
      detailText: `${winsCount}W-${lossesCount}L (${netPointsDelta >= 0 ? '+' : ''}${netPointsDelta} ${game.pointUnit})`,
      winsCount,
      lossesCount,
      netPointsDelta,
    };
  }

  if (status === 'IN_PROGRESS') {
    const heuristic =
      order.matchHistory.length > 0
        ? Math.min(92, 18 + winsCount * 14)
        : 15;
    return {
      percent: heuristic,
      label: `Đang cày (${heuristic}%)`,
      detailText:
        order.matchHistory.length > 0
          ? `${winsCount}W-${lossesCount}L · ${netPointsDelta >= 0 ? '+' : ''}${netPointsDelta} ${game.pointUnit}`
          : 'Booster đã bắt đầu xử lý đơn hàng',
      winsCount,
      lossesCount,
      netPointsDelta,
    };
  }

  return {
    percent: status === 'APPROVED' ? 10 : 5,
    label: status === 'APPROVED' ? 'Booster đã nhận · Chờ bắt đầu' : 'Đang chờ tiếp nhận',
    detailText: 'Tiến độ sẽ tự động cập nhật ngay khi Booster bắt đầu đánh',
    winsCount,
    lossesCount,
    netPointsDelta,
  };
}

export function mapBoosterStats(raw: unknown): BoosterStatsSummary {
  const root = asRecord(raw);
  const s = asRecord(root.stats ?? root.data ?? root);
  return {
    totalOrders: asNumber(s.totalOrders, 0),
    activeOrders: asNumber(s.activeOrders ?? s.inProgressOrders, 0),
    completedOrders: asNumber(s.completedOrders, 0),
    totalEarnings: asNumber(s.totalEarnings ?? s.earnings, 0),
    rating: asNumber(s.rating, 5),
  };
}

