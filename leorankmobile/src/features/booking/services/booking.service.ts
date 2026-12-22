import {
  apiClient,
  asArray,
  asNumber,
  asOptionalString,
  asRecord,
  asString,
} from '@/core/api';
import { normalizeGameCode, type GameCode } from '@/shared/constants/games';
import { resolveAvatarUrl } from '@/shared/utils/media-url';
import type {
  BookingQuoteSummary,
  BoosterMarketplaceItem,
  CheckoutOrderPayload,
  CouponValidationResult,
  RankLadderStep,
} from '../types/booking.types';

export function mapBoosterItem(raw: unknown): BoosterMarketplaceItem {
  const b = asRecord(raw);
  const profile = asRecord(b.profile);
  const info = asRecord(b.booster_info ?? b.boosterInfo);
  const rawGames = asArray(info.main_games ?? b.games ?? info.service_settings);

  const parsedGames: GameCode[] = [];
  for (const g of rawGames) {
    if (typeof g === 'string') {
      const code = normalizeGameCode(g);
      if (!parsedGames.includes(code)) parsedGames.push(code);
    } else if (g && typeof g === 'object') {
      const rec = asRecord(g);
      const code = normalizeGameCode(asString(rec.gameCode ?? rec.code));
      if (!parsedGames.includes(code)) parsedGames.push(code);
    }
  }
  if (parsedGames.length === 0) parsedGames.push('LOL');

  return {
    id: asString(b._id ?? b.id),
    username: asString(b.username, 'LeoRank Pro'),
    avatarUrl: resolveAvatarUrl(asOptionalString(profile.avatar ?? b.avatar)),
    rating: asNumber(info.rating ?? b.rating, 5),
    completedOrders: asNumber(info.completed_orders ?? b.completedOrders, 0),
    isReady: info.isReady !== false,
    games: parsedGames,
    currentRank: asOptionalString(info.current_rank ?? b.currentRank),
    peakRank: asOptionalString(info.peak_rank ?? info.highest_rank ?? b.peakRank),
    bio: asOptionalString(info.bio ?? profile.bio),
  };
}

export const bookingService = {
  async listBoosters(params?: {
    game?: GameCode | 'ALL';
    search?: string;
    limit?: number;
  }): Promise<BoosterMarketplaceItem[]> {
    const queryParts: string[] = [`limit=${params?.limit ?? 30}`];
    if (params?.game && params.game !== 'ALL') {
      queryParts.push(`game=${encodeURIComponent(params.game)}`);
    }
    if (params?.search?.trim()) {
      queryParts.push(`search=${encodeURIComponent(params.search.trim())}`);
    }
    const raw = await apiClient.get(`/boosters?${queryParts.join('&')}`);
    const obj = asRecord(raw);
    const list = Array.isArray(raw) ? raw : asArray(obj.boosters ?? obj.data ?? obj.items);
    return list.map(mapBoosterItem);
  },

  async requestRankBoostQuote(input: {
    ladderSteps: RankLadderStep[];
    fromId: string;
    toId: string;
    selectedAddons: {
      slug: string;
      name: string;
      pricingType: 'PERCENTAGE';
      price: number;
      calculationBase: 'BASE_PRICE';
      isEnabled: boolean;
    }[];
  }): Promise<BookingQuoteSummary> {
    const raw = asRecord(
      await apiClient.post('/pricing/quote', {
        pricingModel: 'FIXED_TRANSITION',
        initialState: { rankId: input.fromId },
        targetState: { rankId: input.toId },
        ladderSteps: input.ladderSteps,
        selectedAddons: input.selectedAddons,
        depositPercent: 100,
      })
    );
    const quote = asRecord(raw.quote ?? raw.data ?? raw);
    return {
      basePrice: asNumber(quote.basePrice, 0),
      addonsCost: asNumber(quote.addonsCost, 0),
      totalPrice: asNumber(quote.totalPrice, 0),
      depositAmount: asNumber(quote.depositAmount ?? quote.totalPrice, 0),
      stepsCount: asNumber(quote.stepsCount, 1),
    };
  },

  async validateCoupon(input: {
    code: string;
    orderAmount: number;
    boosterId?: string;
  }): Promise<CouponValidationResult> {
    const normalizedCode = input.code.trim().toUpperCase();

    // 1. Nếu đã chọn Booster cụ thể -> kiểm tra mã giảm giá của Booster trước (/coupons/validate)
    if (input.boosterId) {
      try {
        const raw = asRecord(
          await apiClient.post('/coupons/validate', {
            code: normalizedCode,
            boosterId: input.boosterId,
          })
        );
        const coupon = asRecord(raw.coupon);
        const val = asNumber(coupon.value, 0);
        const type = asString(coupon.type, 'PERCENTAGE').toUpperCase();
        const computedDiscount =
          val > 0
            ? type === 'FIXED' || type === 'FIXED_AMOUNT'
              ? Math.min(input.orderAmount, Math.round(val))
              : Math.round((input.orderAmount * val) / 100)
            : asNumber(raw.discountAmount ?? raw.discount_amount, 0);

        if (raw.success !== false && computedDiscount > 0) {
          return {
            valid: true,
            code: normalizedCode,
            discountAmount: computedDiscount,
            message: asString(raw.message, `Áp dụng mã ${normalizedCode} thành công!`),
          };
        }
      } catch {
        // Fallback sang voucher khách hàng bên dưới
      }
    }

    // 2. Kiểm tra Voucher điểm thưởng / tài khoản khách hàng (/loyalty/vouchers/validate)
    const raw = asRecord(
      await apiClient.post('/loyalty/vouchers/validate', {
        code: normalizedCode,
        orderAmount: input.orderAmount,
      })
    );
    const discountAmount = asNumber(
      raw.discountAmount ?? raw.discount_amount ?? raw.discount,
      0
    );
    return {
      valid: raw.valid !== false && discountAmount > 0,
      code: normalizedCode,
      discountAmount,
      message: asString(raw.message, 'Áp dụng mã giảm giá thành công!'),
    };
  },

  async checkoutOrder(
    payload: CheckoutOrderPayload
  ): Promise<{ orderId: string; orderCode: string; message: string }> {
    const raw = asRecord(await apiClient.post('/orders/checkout', payload));
    const orderObj = asRecord(raw.order ?? raw.data);
    return {
      orderId: asString(orderObj._id ?? orderObj.id ?? raw.orderId),
      orderCode: asString(orderObj.orderCode ?? raw.orderCode, ''),
      message: asString(raw.message, 'Đặt đơn hàng thành công!'),
    };
  },
};
