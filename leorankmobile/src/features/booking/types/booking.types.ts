import type { GameCode } from '@/shared/constants/games';

export type BookingServiceType =
  | 'RANK_BOOST'
  | 'NET_WINS'
  | 'PLACEMENTS'
  | 'MATCHES'
  | 'LEVELING';

export interface RankLadderStep {
  id: string;
  tier: string;
  label: string;
  stepPrice: number;
}

export interface BoosterMarketplaceItem {
  id: string;
  username: string;
  avatarUrl: string | null;
  rating: number;
  completedOrders: number;
  isReady: boolean;
  games: GameCode[];
  currentRank: string | null;
  peakRank: string | null;
  bio: string | null;
}

export interface BookingQuoteSummary {
  basePrice: number;
  addonsCost: number;
  totalPrice: number;
  depositAmount: number;
  stepsCount: number;
}

export interface CouponValidationResult {
  valid: boolean;
  code: string;
  discountAmount: number;
  message: string;
}

export interface CheckoutOrderPayload {
  serviceType: BookingServiceType;
  boosterId?: string;
  game: GameCode;
  details: {
    game: GameCode;
    current_rank?: string;
    desired_rank?: string;
    current_rank_id?: string;
    desired_rank_id?: string;
    current_lp?: number;
    num_games?: number;
    match_count?: number;
    placement_matches?: number;
    current_level?: number;
    target_level?: number;
    server: string;
    ingame_name: string;
    note?: string;
    account_info?: {
      platform: string;
      username: string;
      password: string;
    };
  };
  options: {
    express: boolean;
    duo: boolean;
    streaming: boolean;
    specific_champs: boolean;
    schedule: boolean;
  };
  pricing: {
    basePrice: number;
    optionFees: number;
    discount_amount: number;
    total_amount: number;
    deposit_amount: number;
    deposit_percent: number;
    coupon_code?: string;
  };
}
