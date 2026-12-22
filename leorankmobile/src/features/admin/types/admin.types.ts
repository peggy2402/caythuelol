import type { GameCode } from '@/shared/constants/games';

export type AdminTabKey = 'overview' | 'orders' | 'disputes' | 'withdrawals' | 'users';

export interface AdminOverviewStats {
  totalRevenue: number;
  netProfit: number;
  activeEscrow: number;
  totalUserBalance: number;
  totalOrders: number;
  activeOrders: number;
  completedOrders: number;
  disputedOrders: number;
  pendingWithdrawals: number;
  totalUsers: number;
  totalBoosters: number;
}

export interface AdminDisputeItem {
  id: string;
  orderCode: string;
  gameCode: GameCode;
  customerName: string;
  boosterName: string;
  amount: number;
  reason: string;
  category: string | null;
  status: string;
  updatedAt: string;
}

export interface AdminWithdrawalItem {
  id: string;
  username: string;
  amount: number;
  fee: number;
  netAmount: number;
  bankName: string;
  accountNumber: string;
  accountHolder: string;
  status: string;
  createdAt: string;
}

export interface AdminBoosterAppItem {
  id: string;
  username: string;
  email: string;
  games: string[];
  currentRank: string;
  status: string;
  createdAt: string;
}

export interface AdminUserItem {
  id: string;
  username: string;
  email: string;
  role: string;
  walletBalance: number;
  isBanned: boolean;
  createdAt: string;
}
