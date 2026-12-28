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
  vipTier: string | null;
  vipIsActive: boolean;
  totalPointsEarned: number;
  totalSpent: number;
}

export interface LoginResult {
  token: string;
  refreshToken: string | null;
  user: MobileUser;
}

export interface DeviceOtpChallenge {
  challengeToken: string;
  deviceUuid: string;
  deliveryChannel: 'DEVICE' | 'EMAIL';
  oldDeviceLabel: string;
  newDeviceLabel: string;
  maskedEmail: string;
  expiresAt: string;
  message: string;
  rememberMe: boolean;
}

export interface EmailVerificationChallenge {
  email: string;
  message: string;
}

export interface RegisterAccountInput {
  username: string;
  email: string;
  phoneNumber: string;
  password: string;
}

export interface RegisterAccountResult {
  email: string;
  message: string;
}

export type PasswordLoginOutcome =
  | { kind: 'AUTHENTICATED'; session: LoginResult }
  | { kind: 'DEVICE_OTP'; challenge: DeviceOtpChallenge }
  | { kind: 'EMAIL_VERIFICATION'; challenge: EmailVerificationChallenge };

export interface ResendDeviceOtpResult {
  deliveryChannel: 'DEVICE' | 'EMAIL';
  maskedEmail: string;
  expiresAt: string;
  message: string;
}

export interface IncomingDeviceOtpRequest {
  challengeToken: string;
  otp: string;
  deviceLabel: string;
  ip: string;
  requestedAt: string;
  expiresAt: string;
}

export interface SessionRevokedPayload {
  reason?: string;
  newDeviceLabel?: string;
  message?: string;
}

export interface GoogleAuthStartResult {
  authUrl: string;
  expiresAt: string;
}

export interface GoogleAuthExchangeResult {
  status: 'PENDING' | 'COMPLETED' | 'FAILED';
  message: string | null;
  token: string | null;
  refreshToken: string | null;
  user: MobileUser | null;
}
