import {
  asIsoDate,
  asNumber,
  asOptionalString,
  asRecord,
  asString,
} from '@/core/api/types/api.types';
import { normalizeGameCode } from '@/shared/constants/games';
import type { BoosterStatsSummary, MobileOrder } from '../types/order.types';

export function mapMobileOrder(raw: unknown): MobileOrder {
  const data = asRecord(raw);
  const snapshot = asRecord(data.snapshot);
  const details = asRecord(data.details);
  const pricing = asRecord(data.pricing);
  const customer = asRecord(data.customerId ?? data.customer);
  const booster = asRecord(data.boosterId ?? data.booster);

  const id = asString(data._id ?? data.id);
  const gameRaw = asString(
    snapshot.gameCode ?? data.gameCode ?? data.game ?? details.game,
    'LOL'
  );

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
    currentRank: asOptionalString(
      details.current_rank ?? details.currentRank ?? data.currentRank
    ),
    targetRank: asOptionalString(
      details.desired_rank ?? details.target_rank ?? details.targetRank ?? data.targetRank
    ),
    ingameName: asOptionalString(details.ingame_name ?? data.ingameName),
    server: asOptionalString(details.server ?? data.server),
    customerName: asOptionalString(customer.username ?? data.customerName),
    boosterName: asOptionalString(booster.username ?? data.boosterName),
    createdAt: asIsoDate(data.createdAt),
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
