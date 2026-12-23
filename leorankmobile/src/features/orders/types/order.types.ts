import type { GameCode } from '@/shared/constants/games';

export interface MobileOrder {
  id: string;
  orderCode: string;
  gameCode: GameCode;
  serviceType: string;
  status: string;
  totalPrice: number;
  boosterPayout: number;
  currentRank: string | null;
  targetRank: string | null;
  ingameName: string | null;
  server: string | null;
  customerName: string | null;
  boosterName: string | null;
  isDirectOrder?: boolean;
  createdAt: string;
}

export interface OrderMatchItem {
  id: string;
  mode: string;
  champion: string;
  result: 'WIN' | 'LOSS';
  lpChange: number;
  reason: string;
  riotMatchId: string;
  timestamp: string;
}

export interface OrderAccountInfo {
  platform: string;
  username: string;
  password: string;
}

export interface OrderDisputeInfo {
  status: string;
  reason: string;
  category: string | null;
  openedByRole: string | null;
  resolution: string | null;
  adminNote: string | null;
  isActive: boolean;
  isAdminResumed: boolean;
}

export interface OrderRatingInfo {
  stars: number;
  comment: string;
  createdAt: string | null;
}

export interface OrderTimelineEntry {
  status: string;
  note: string;
  timestamp: string;
}

export interface OrderAddonsSummary {
  express: boolean;
  duo: boolean;
  streaming: boolean;
  specificChamps: boolean;
  schedule: boolean;
}

export interface OrderScheduleDetails {
  startDate: string | null;
  timeWindow: string | null;
  customStartTime: string | null;
  customEndTime: string | null;
  timezone: string;
  customerNote: string | null;
}

export interface OrderBoosterGameSummary {
  gameCode: GameCode;
  servers: string[];
  services: string[];
}

export interface OrderBoosterDetail {
  id: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  isReady: boolean | null;
  rating: number;
  completedOrders: number;
  ingameName: string | null;
  bio: string | null;
  games: OrderBoosterGameSummary[];
}

export interface OrderTransactionItem {
  id: string;
  type: string;
  amount: number;
  title: string;
  createdAt: string;
}

export interface MobileOrderDetail extends MobileOrder {
  customerId: string | null;
  boosterId: string | null;
  startRank: string | null;
  currentLp: number;
  targetLp: number;
  matchCount: number;
  currentLevel: number;
  targetLevel: number;
  serviceAmount: number;
  platformFee: number;
  platformFeePercent: number;
  depositAmount: number;
  depositPercent: number;
  remainingAmount: number;
  isFullyPaid: boolean;
  discountAmount: number;
  couponCode: string | null;
  note: string | null;
  queueType: string | null;
  settlementStatus: string | null;
  roles: string[];
  champions: string[];
  scheduleDetails: OrderScheduleDetails | null;
  addons: OrderAddonsSummary;
  accountInfo: OrderAccountInfo | null;
  boosterDetail: OrderBoosterDetail | null;
  transactions: OrderTransactionItem[];
  matchHistory: OrderMatchItem[];
  timeline: OrderTimelineEntry[];
  dispute: OrderDisputeInfo | null;
  rating: OrderRatingInfo | null;
}

export interface OrderProgressInfo {
  percent: number;
  label: string;
  detailText: string;
  winsCount: number;
  lossesCount: number;
  netPointsDelta: number;
}

export interface BoosterStatsSummary {
  totalOrders: number;
  activeOrders: number;
  completedOrders: number;
  totalEarnings: number;
  rating: number;
}
