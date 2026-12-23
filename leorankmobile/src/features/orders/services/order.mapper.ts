import {
  asArray,
  asIsoDate,
  asNumber,
  asOptionalString,
  asRecord,
  asString,
} from '@/core/api/types/api.types';
import { formatServiceLabel, getGameMeta, normalizeGameCode } from '@/shared/constants/games';
import { resolveAvatarUrl } from '@/shared/utils/media-url';
import type {
  BoosterStatsSummary,
  MobileOrder,
  MobileOrderDetail,
  OrderAccountInfo,
  OrderBoosterDetail,
  OrderBoosterGameSummary,
  OrderDisputeInfo,
  OrderMatchItem,
  OrderProgressInfo,
  OrderRatingInfo,
  OrderScheduleDetails,
  OrderTimelineEntry,
  OrderTransactionItem,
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

function extractStringList(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    return raw.map((v) => String(v || '').trim()).filter(Boolean);
  }
  if (typeof raw === 'string' && raw.trim()) {
    return raw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return [];
}

function mapOrderTransaction(raw: unknown, idx: number, depositPercent: number): OrderTransactionItem {
  const tx = asRecord(raw);
  const meta = asRecord(tx.metadata);
  const type = asString(tx.type, 'TRANSACTION').toUpperCase();
  const rawDesc = asString(tx.description, '');
  let title = rawDesc;

  if (type === 'PAYMENT_HOLD') {
    title = depositPercent < 100 ? `Đặt cọc đơn (${depositPercent}%)` : 'Thanh toán đơn (Escrow)';
  } else if (type === 'PAYMENT_RELEASE') {
    title = 'Giải ngân / Thanh toán';
  } else if (type === 'REFUND') {
    title = meta.isNegativeProgressCompensation ? 'Bồi thường tụt điểm' : 'Hoàn tiền về ví';
  } else if (type === 'DISPUTE_PENALTY') {
    title = 'Trích bồi thường tụt điểm';
  } else if (type === 'TIP_SENT') {
    title = 'Gửi tiền Tip cho Booster';
  } else if (type === 'TIP_RECEIVED') {
    title = 'Nhận tiền Tip từ khách';
  } else if (!title || title.startsWith('BankAPINotify')) {
    title = type === 'DEPOSIT' ? 'Nạp tiền vào ví' : type;
  }

  return {
    id: asString(tx._id ?? tx.id, `tx-${idx}`),
    type,
    amount: asNumber(tx.amount, 0),
    title,
    createdAt: asIsoDate(tx.createdAt),
  };
}

function mapBoosterDetail(
  boosterRaw: unknown,
  boosterProfileRaw: unknown,
  fallbackGameCode: MobileOrder['gameCode'],
  fallbackServer: string | null,
  fallbackServiceType: string
): OrderBoosterDetail | null {
  const b = asRecord(boosterRaw);
  const bp = asRecord(boosterProfileRaw);
  const bInfo = asRecord(b.booster_info);
  const bProfile = asRecord(b.profile);
  const svcSettings = asRecord(bInfo.service_settings);

  const id = asString(b._id ?? b.id ?? bp.userId);
  const username = asString(b.username ?? bp.username);
  if (!id && !username) return null;

  const displayName = asString(bp.displayName ?? b.username, username || 'Booster LeoRank');
  const avatarUrl = resolveAvatarUrl(
    asOptionalString(bProfile.avatar ?? bp.avatar ?? b.avatar)
  );
  const isReady =
    typeof bInfo.isReady === 'boolean' ? bInfo.isReady : null;
  const rating = asNumber(bp.rating ?? bInfo.rating, 5);
  const completedOrders = asNumber(bp.completedOrders ?? bInfo.completed_orders, 0);

  const games: OrderBoosterGameSummary[] = [];
  const rawProfileGames = asArray(bp.games);
  const rawCustomServices = asArray(svcSettings.customServices);
  const rawSelectedGames = asArray(svcSettings.selectedGames);

  if (rawProfileGames.length > 0) {
    for (const item of rawProfileGames) {
      const rec = asRecord(item);
      const code = normalizeGameCode(asString(rec.gameCode ?? rec.code ?? item, fallbackGameCode));
      const servers = extractStringList(rec.servers);
      const services = asArray(rec.services)
        .map((s) => {
          if (typeof s === 'string') return formatServiceLabel(s);
          const sRec = asRecord(s);
          return asString(sRec.name, formatServiceLabel(asString(sRec.slug ?? sRec.serviceType)));
        })
        .filter(Boolean);
      games.push({
        gameCode: code,
        servers: servers.length > 0 ? servers : [fallbackServer || 'VN'],
        services: services.length > 0 ? services : [formatServiceLabel(fallbackServiceType)],
      });
    }
  } else if (rawSelectedGames.length > 0) {
    for (const g of rawSelectedGames) {
      const code = normalizeGameCode(asString(g, fallbackGameCode));
      const matchedServices = rawCustomServices
        .filter((s) => {
          const sRec = asRecord(s);
          return (
            sRec.isActive !== false &&
            normalizeGameCode(asString(sRec.gameCode, fallbackGameCode)) === code
          );
        })
        .map((s) => {
          const sRec = asRecord(s);
          return asString(sRec.name, formatServiceLabel(asString(sRec.serviceType ?? sRec.slug)));
        });
      games.push({
        gameCode: code,
        servers: [fallbackServer || 'VN'],
        services:
          matchedServices.length > 0 ? matchedServices : [formatServiceLabel(fallbackServiceType)],
      });
    }
  } else {
    games.push({
      gameCode: fallbackGameCode,
      servers: [fallbackServer || 'VN'],
      services: [formatServiceLabel(fallbackServiceType)],
    });
  }

  return {
    id,
    username: username || displayName,
    displayName,
    avatarUrl,
    isReady,
    rating,
    completedOrders,
    ingameName: asOptionalString(bInfo.ingame_name),
    bio: asOptionalString(bp.bio ?? bInfo.bio),
    games,
  };
}

export interface MapOrderDetailContext {
  boosterProfile?: unknown;
  transactions?: unknown[];
}

export function mapMobileOrderDetail(
  raw: unknown,
  ctx?: MapOrderDetailContext
): MobileOrderDetail {
  const base = mapMobileOrder(raw);
  const data = asRecord(raw);
  const details = asRecord(data.details);
  const detailsAddons = asRecord(details.addons);
  const serviceData = asRecord(details.service_data);
  const pricing = asRecord(data.pricing);
  const payment = asRecord(data.payment);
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
  const rawCreds = asRecord(data.account_credentials);
  const accountUsername = asString(
    rawAccount.username ?? details.account_username ?? rawCreds.username,
    ''
  );
  const accountPassword = asString(
    rawAccount.password ?? details.account_password ?? rawCreds.password,
    ''
  );
  const accountPlatform = asString(
    rawAccount.platform ?? details.account_type ?? rawCreds.platform,
    base.gameCode === 'AOV' ? 'Garena' : 'Riot'
  );
  const accountInfo: OrderAccountInfo | null =
    accountUsername || accountPassword
      ? {
          platform: accountPlatform,
          username: accountUsername,
          password: accountPassword,
        }
      : null;

  const rawDispute = asRecord(data.dispute);
  const upperStatus = base.status.toUpperCase();
  const disputeResolution = asOptionalString(rawDispute.resolution);
  const isDisputeActive = upperStatus === 'DISPUTED';
  const isAdminResumed =
    ['APPROVED', 'IN_PROGRESS'].includes(upperStatus) &&
    String(disputeResolution || '').toUpperCase() === 'ADMIN_RESUMED';

  const dispute: OrderDisputeInfo | null =
    isDisputeActive || isAdminResumed || Boolean(rawDispute.reason)
      ? {
          status: asString(rawDispute.status, isDisputeActive ? 'OPEN' : 'RESOLVED'),
          reason: asString(rawDispute.reason, 'Đơn hàng đang có khiếu nại'),
          category: asOptionalString(rawDispute.category),
          openedByRole: asOptionalString(rawDispute.openedByRole ?? rawDispute.createdByRole),
          resolution: disputeResolution,
          adminNote: asOptionalString(rawDispute.adminNote),
          isActive: isDisputeActive,
          isAdminResumed,
        }
      : null;

  const rawRating = asRecord(data.rating);
  const stars = asNumber(rawRating.stars ?? rawRating.rating, 0);
  const rating: OrderRatingInfo | null =
    stars > 0
      ? {
          stars,
          comment: asString(rawRating.comment ?? data.review, ''),
          createdAt: asOptionalString(rawRating.createdAt),
        }
      : null;

  // Đối soát tài chính chuẩn theo OrderPaymentCard.tsx trên Web
  const totalAmount = base.totalPrice;
  const explicitFeePercent =
    typeof pricing.platform_fee_percent === 'number'
      ? pricing.platform_fee_percent
      : typeof snapshot.platformFeePercent === 'number'
        ? snapshot.platformFeePercent
        : null;
  const explicitPlatformFee =
    pricing.platform_fee !== undefined && pricing.platform_fee !== null
      ? asNumber(pricing.platform_fee, 0)
      : pricing.service_fee !== undefined && pricing.service_fee !== null
        ? asNumber(pricing.service_fee, 0)
        : null;
  const basePlusAddons =
    asNumber(pricing.base_price, 0) +
    asNumber(pricing.option_fees ?? pricing.addons_cost, 0);
  const serviceAmount = asNumber(
    pricing.service_amount,
    basePlusAddons > 0
      ? basePlusAddons
      : explicitPlatformFee !== null
        ? Math.max(0, totalAmount - explicitPlatformFee)
        : explicitFeePercent !== null && totalAmount > 0
          ? Math.round(totalAmount / (1 + explicitFeePercent / 100))
          : totalAmount
  );
  const platformFee =
    explicitPlatformFee !== null
      ? Math.max(0, explicitPlatformFee)
      : Math.max(0, totalAmount - serviceAmount);
  const feeBase = totalAmount > platformFee ? totalAmount - platformFee : serviceAmount;
  const derivedFeePercent =
    feeBase > 0 && platformFee > 0 ? Math.round((platformFee / feeBase) * 1000) / 10 : 0;
  const platformFeePercent =
    derivedFeePercent > 0 &&
    (explicitFeePercent === null || Math.abs(explicitFeePercent - derivedFeePercent) > 0.5)
      ? derivedFeePercent
      : explicitFeePercent !== null
        ? explicitFeePercent
        : derivedFeePercent;

  const depositAmount = asNumber(
    pricing.deposit_amount ?? snapshot.depositAmount,
    totalAmount
  );
  const depositPercent = asNumber(
    pricing.deposit_percent ?? snapshot.depositPercent,
    totalAmount > 0 && depositAmount < totalAmount
      ? Math.round((depositAmount / totalAmount) * 100)
      : 100
  );
  const isSettled =
    upperStatus === 'SETTLED' ||
    asString(data.settlement_status ?? pricing.settlement_status, '').toUpperCase() === 'SETTLED';
  const isFullyPaid = Boolean(
    payment.final_paid || isSettled || (totalAmount > 0 && depositAmount >= totalAmount)
  );
  const remainingAmount = isFullyPaid ? 0 : Math.max(0, totalAmount - depositAmount);

  const roles = extractStringList(
    options.roles ??
      options.selectedRoles ??
      details.roles ??
      details.selectedRoles ??
      detailsAddons.roles ??
      detailsAddons.selectedRoles ??
      serviceData.roles
  );
  const champions = extractStringList(
    options.champions ??
      options.selectedChampions ??
      details.champions ??
      details.selectedChampions ??
      detailsAddons.champions ??
      detailsAddons.selectedChampions ??
      serviceData.champions
  );

  const rawSchedule = asRecord(
    options.scheduleDetails ??
      details.scheduleDetails ??
      detailsAddons.scheduleDetails ??
      serviceData.scheduleDetails
  );
  const hasScheduleFlag = Boolean(
    options.schedule || detailsAddons.schedule || details.schedule || Object.keys(rawSchedule).length > 0
  );
  const scheduleDetails: OrderScheduleDetails | null = hasScheduleFlag
    ? {
        startDate: asOptionalString(rawSchedule.startDate),
        timeWindow: asOptionalString(rawSchedule.timeWindow),
        customStartTime: asOptionalString(rawSchedule.customStartTime),
        customEndTime: asOptionalString(rawSchedule.customEndTime),
        timezone: asString(rawSchedule.timezone, 'GMT+7'),
        customerNote: asOptionalString(rawSchedule.customerNote),
      }
    : null;

  const matchHistory = asArray(data.match_history).map((m, idx) => mapMatchItem(m, idx));
  const timeline = asArray(data.timeline).map(mapTimelineItem);
  const transactions = asArray(ctx?.transactions ?? data.transactions).map((tx, idx) =>
    mapOrderTransaction(tx, idx, depositPercent)
  );
  const boosterDetail = mapBoosterDetail(
    data.boosterId,
    ctx?.boosterProfile ?? data.boosterProfile,
    base.gameCode,
    base.server,
    base.serviceType
  );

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
    serviceAmount,
    platformFee,
    platformFeePercent,
    depositAmount,
    depositPercent,
    remainingAmount,
    isFullyPaid,
    discountAmount: asNumber(pricing.discount_amount ?? snapshot.discountAmount, 0),
    couponCode: asOptionalString(pricing.coupon_code),
    note: asOptionalString(details.note),
    queueType: asOptionalString(details.queue_type ?? details.queueType),
    settlementStatus: asOptionalString(data.settlement_status ?? pricing.settlement_status),
    roles,
    champions,
    scheduleDetails,
    addons: {
      express: Boolean(options.express || options.flash || detailsAddons.express),
      duo: Boolean(options.duo || detailsAddons.duo),
      streaming: Boolean(options.streaming || options.livestream || detailsAddons.streaming || detailsAddons.livestream),
      specificChamps: Boolean(
        options.specific_champs || options.specificChamps || detailsAddons.specificChamps || champions.length > 0
      ),
      schedule: hasScheduleFlag,
    },
    accountInfo,
    boosterDetail,
    transactions,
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
