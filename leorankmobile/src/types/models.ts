import type { GameCode } from '@/constants/games';

export type UserRole = 'CUSTOMER' | 'BOOSTER' | 'STAFF' | 'ADMIN';

export interface MobileUser {
  id: string;
  username: string;
  email: string;
  role: UserRole;
  isEmailVerified: boolean;
  walletBalance: number;
  pendingBalance: number;
  avatarUrl: string | null;
}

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

export interface ChatMessageItem {
  id: string;
  orderId: string;
  senderId: string;
  senderName: string;
  senderRole: string;
  content: string;
  type: 'TEXT' | 'IMAGE' | 'SYSTEM' | string;
  imageUrl?: string | null;
  createdAt: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  type: string;
  isRead: boolean;
  link?: string | null;
  orderId?: string | null;
  createdAt: string;
}

export interface WalletTransactionItem {
  id: string;
  type: string;
  amount: number;
  status: string;
  description: string;
  createdAt: string;
}

export interface WalletSummary {
  balance: number;
  pendingBalance: number;
  transactions: WalletTransactionItem[];
}

export interface BoosterStatsSummary {
  totalOrders: number;
  activeOrders: number;
  completedOrders: number;
  totalEarnings: number;
  rating: number;
}
