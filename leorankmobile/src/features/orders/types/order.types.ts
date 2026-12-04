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
  createdAt: string;
}

export interface BoosterStatsSummary {
  totalOrders: number;
  activeOrders: number;
  completedOrders: number;
  totalEarnings: number;
  rating: number;
}
