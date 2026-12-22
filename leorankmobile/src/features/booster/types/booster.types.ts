import type { GameCode } from '@/shared/constants/games';

export interface BoosterServiceEntry {
  id: string;
  gameCode: GameCode;
  serviceType: string;
  slug: string;
  name: string;
  isActive: boolean;
  unitPrice: number;
  depositPercent: number;
  raw: Record<string, unknown>;
}

export interface BoosterWorkingHours {
  start: string;
  end: string;
  note: string;
}

export interface BoosterCouponConfig {
  enabled: boolean;
  code: string;
  discountPercent: number;
}

export interface BoosterServiceSettingsState {
  selectedGames: GameCode[];
  customServices: BoosterServiceEntry[];
  workingHours: BoosterWorkingHours;
  coupon: BoosterCouponConfig;
  currentRank: string;
  peakRank: string;
  rawSettings: Record<string, unknown>;
}

export interface BoosterInactivityStatus {
  hasWarning: boolean;
  isSuspended: boolean;
  daysInactive: number;
  daysRemaining: number;
  message: string;
}
