import { format } from 'date-fns';

export type AdminBoostersTabKey = 'applications' | 'list' | 'recent-form';

export interface BoosterApplication {
  _id: string;
  fullName: string;
  phoneNumber: string;
  facebookUrl: string;
  discordTag: string;
  primaryGame?: string;
  customGameName?: string;
  currentRank: string;
  highestRank: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
  opggLink: string;
  rankImageUrl: string;
  billImageUrl?: string;
  contractUrl?: string;
  depositStatus: 'unpaid' | 'paid' | 'refunded';
  depositAmount?: number;
  paymentCode?: string;
  paymentStatus?: 'UNPAID' | 'PAID' | 'UNDERPAID' | 'OVERPAID' | 'EXPIRED';
  applicationStatus?: 'DRAFT' | 'PENDING_PAYMENT' | 'PENDING_REVIEW' | 'APPROVED' | 'REJECTED' | 'EXPIRED';
  paidAmount?: number;
  paidAt?: string;
  bankName: string;
  bankAccountName: string;
  bankAccountNumber: string;
  userId?: { username?: string; email?: string; profile?: { avatar?: string } } | null;
  note?: string;
  agreementSigned_name?: string;
  agreementSigned_at?: string;
}

export interface AdminBoosterGame {
  gameCode: string;
  ranks?: string[];
  servers?: string[];
  isActive?: boolean;
}

export interface AdminBooster {
  _id: string;
  username: string;
  email: string;
  wallet_balance: number;
  isBanned?: boolean;
  isTestAccount?: boolean;
  profile?: { avatar?: string; full_name?: string };
  boosterProfile?: {
    displayName?: string;
    bio?: string;
    rating?: number;
    completedOrders?: number;
    games?: AdminBoosterGame[];
  } | null;
  booster_info?: {
    rating?: number;
    completed_orders?: number;
    ranks?: string[];
  };
  createdAt: string;
}

export interface RecentFormOverviewItem {
  boosterId: string;
  username: string;
  displayName?: string;
  avatar?: string;
  overallTier?: string | null;
  overallScore?: number | null;
  trend: 'IMPROVING' | 'STABLE' | 'DECLINING';
  trendLabel: string;
  trendScore: number;
  completedOrders: number;
  prevCompletedOrders: number;
  successRate?: number | null;
  customerRating?: number | null;
  onTimeRate?: number | null;
  complaintRate?: number | null;
  cancellationRate?: number | null;
}

export interface RecentFormSummary {
  total: number;
  improving: number;
  stable: number;
  declining: number;
}

export interface GameOption {
  code: string;
  shortLabel: string;
  fullLabel: string;
  trackerLabel: string;
  ranks: Array<{ value: string; label: string }>;
}

export const GAME_OPTIONS: GameOption[] = [
  {
    code: 'LOL',
    shortLabel: 'LMHT',
    fullLabel: 'Liên Minh Huyền Thoại (LMHT)',
    trackerLabel: 'OP.GG / Riot ID',
    ranks: [
      { value: 'CHALLENGER', label: 'Thách Đấu (Challenger)' },
      { value: 'GRANDMASTER', label: 'Đại Cao Thủ (Grandmaster)' },
      { value: 'MASTER', label: 'Cao Thủ (Master)' },
      { value: 'DIAMOND', label: 'Kim Cương (Diamond)' },
    ],
  },
  {
    code: 'VALORANT',
    shortLabel: 'VALORANT',
    fullLabel: 'VALORANT',
    trackerLabel: 'Tracker.gg / Riot ID',
    ranks: [
      { value: 'Radiant', label: 'Radiant' },
      { value: 'Immortal 3', label: 'Immortal 3' },
      { value: 'Immortal 2', label: 'Immortal 2' },
      { value: 'Immortal 1', label: 'Immortal 1' },
      { value: 'Ascendant 3', label: 'Ascendant 3' },
    ],
  },
  {
    code: 'AOV',
    shortLabel: 'Liên Quân',
    fullLabel: 'Liên Quân Mobile (AOV)',
    trackerLabel: 'Tên Ingame / OpenID',
    ranks: [
      { value: 'Thách Đấu', label: 'Thách Đấu' },
      { value: 'Chiến Tướng', label: 'Chiến Tướng' },
      { value: 'Cao Thủ', label: 'Cao Thủ' },
      { value: 'Tinh Anh', label: 'Tinh Anh' },
    ],
  },
  {
    code: 'TFT',
    shortLabel: 'TFT',
    fullLabel: 'Đấu Trường Chân Lý (TFT)',
    trackerLabel: 'Tactics.tools / Riot ID',
    ranks: [
      { value: 'CHALLENGER', label: 'Thách Đấu (Challenger)' },
      { value: 'GRANDMASTER', label: 'Đại Cao Thủ (Grandmaster)' },
      { value: 'MASTER', label: 'Cao Thủ (Master)' },
      { value: 'DIAMOND', label: 'Kim Cương (Diamond)' },
    ],
  },
  {
    code: 'WILDRIFT',
    shortLabel: 'Tốc Chiến',
    fullLabel: 'Liên Minh: Tốc Chiến (Wild Rift)',
    trackerLabel: 'Riot ID / Ingame Profile',
    ranks: [
      { value: 'SOVEREIGN', label: 'Tối Cao (Sovereign)' },
      { value: 'CHALLENGER', label: 'Thách Đấu (Challenger)' },
      { value: 'GRANDMASTER', label: 'Đại Cao Thủ (Grandmaster)' },
      { value: 'MASTER', label: 'Cao Thủ (Master)' },
    ],
  },
  {
    code: 'CS2',
    shortLabel: 'CS2',
    fullLabel: 'Counter-Strike 2 (CS2)',
    trackerLabel: 'Steam / FACEIT Profile',
    ranks: [
      { value: 'Global Elite / 25k+', label: 'Global Elite / 25k+ Premier' },
      { value: 'FACEIT Level 10', label: 'FACEIT Level 10' },
      { value: '20k+ Premier', label: '20k+ Premier' },
    ],
  },
  {
    code: 'DOTA2',
    shortLabel: 'Dota 2',
    fullLabel: 'Dota 2',
    trackerLabel: 'Dotabuff / Steam ID',
    ranks: [
      { value: 'Immortal Top 1000', label: 'Immortal Top 1000' },
      { value: 'Immortal', label: 'Immortal' },
      { value: 'Divine 5', label: 'Divine 5' },
    ],
  },
  {
    code: 'OVERWATCH2',
    shortLabel: 'OW2',
    fullLabel: 'Overwatch 2',
    trackerLabel: 'BattleTag Profile',
    ranks: [
      { value: 'Champion', label: 'Champion' },
      { value: 'Grandmaster', label: 'Grandmaster' },
      { value: 'Master', label: 'Master' },
    ],
  },
];

const GAME_MAP = new Map<string, GameOption>(
  GAME_OPTIONS.map((g) => [g.code.toUpperCase(), g]),
);

export function getGameShortLabel(gameCode?: string, customName?: string): string {
  if (!gameCode) return 'Chưa rõ';
  const upper = gameCode.toUpperCase();
  if (upper === 'OTHER') return customName?.trim() || 'Game khác';
  return GAME_MAP.get(upper)?.shortLabel || upper;
}

export function getGameDisplayName(gameCode?: string, customName?: string): string {
  if (!gameCode) return 'Chưa chọn';
  const upper = gameCode.toUpperCase();
  if (upper === 'OTHER') return customName?.trim() || 'Tựa game khác';
  return GAME_MAP.get(upper)?.fullLabel || gameCode;
}

export function getTrackerLabel(gameCode?: string): string {
  if (!gameCode) return 'Link / ID Check Rank';
  return GAME_MAP.get(gameCode.toUpperCase())?.trackerLabel || 'Link / ID Check Rank';
}

export function getRankOptionsForGame(gameCode: string): Array<{ value: string; label: string }> {
  return GAME_MAP.get(gameCode.toUpperCase())?.ranks || GAME_OPTIONS[0].ranks;
}

export function isSafeHttpUrl(url?: string | null): boolean {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  return /^https?:\/\/[^\s]+$/i.test(trimmed);
}

export function isSafeImageSrc(url?: string | null): boolean {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  return /^https?:\/\/[^\s]+$/i.test(trimmed) || (trimmed.startsWith('/') && !trimmed.startsWith('//'));
}

export function formatSafeDate(dateInput?: string | Date | null, pattern = 'dd/MM/yyyy'): string {
  if (!dateInput) return 'N/A';
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(d.getTime())) return 'N/A';
  try {
    return format(d, pattern);
  } catch {
    return 'N/A';
  }
}

export function formatVnd(amount?: number | null): string {
  const num = Number(amount ?? 0);
  if (!Number.isFinite(num)) return '0 đ';
  return `${Math.round(num).toLocaleString('vi-VN')} đ`;
}

export function normalizeContractProxyUrl(url: string): string {
  return url.replace('https://res.cloudinary.com/dgepbbgpb/', '/media/');
}

export function isApplicationPaid(app: Pick<BoosterApplication, 'paymentStatus' | 'depositStatus'>): boolean {
  return app.paymentStatus === 'PAID' || app.depositStatus === 'paid';
}

export function getApplicationFeeAmount(app: Pick<BoosterApplication, 'paidAmount' | 'depositAmount'>): number {
  const paid = Number(app.paidAmount ?? 0);
  if (Number.isFinite(paid) && paid > 0) return paid;
  const deposit = Number(app.depositAmount ?? 0);
  if (Number.isFinite(deposit) && deposit > 0) return deposit;
  return 0;
}

export function getAuthHeaders(): Record<string, string> {
  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}
