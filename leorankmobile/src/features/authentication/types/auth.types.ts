import type { UserRole } from '@/shared/types/common.types';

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

export interface LoginResult {
  token: string;
  user: MobileUser;
}

export interface GoogleAuthStartResult {
  authUrl: string;
  expiresAt: string;
}

export interface GoogleAuthExchangeResult {
  status: 'PENDING' | 'COMPLETED' | 'FAILED';
  message: string | null;
  token: string | null;
  user: MobileUser | null;
}
