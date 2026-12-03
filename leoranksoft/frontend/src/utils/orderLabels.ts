import type { Locale } from '@/types/desktop';

export type BadgeTone = 'neutral' | 'cyan' | 'emerald' | 'amber' | 'rose' | 'blue' | 'purple';

export interface GameDisplayInfo {
  code: string;
  label: string;
  tone: BadgeTone;
}

const GAME_META_VI: Record<string, { label: string; tone: BadgeTone }> = {
  LOL: { label: 'Liên Minh', tone: 'cyan' },
  LEAGUE: { label: 'Liên Minh', tone: 'cyan' },
  VALORANT: { label: 'VALORANT', tone: 'rose' },
  VAL: { label: 'VALORANT', tone: 'rose' },
  TFT: { label: 'ĐTCL (TFT)', tone: 'amber' },
  AOV: { label: 'Liên Quân', tone: 'purple' },
  WILDRIFT: { label: 'Tốc Chiến', tone: 'blue' },
};

const GAME_META_EN: Record<string, { label: string; tone: BadgeTone }> = {
  LOL: { label: 'League of Legends', tone: 'cyan' },
  LEAGUE: { label: 'League of Legends', tone: 'cyan' },
  VALORANT: { label: 'VALORANT', tone: 'rose' },
  VAL: { label: 'VALORANT', tone: 'rose' },
  TFT: { label: 'TFT', tone: 'amber' },
  AOV: { label: 'Arena of Valor', tone: 'purple' },
  WILDRIFT: { label: 'Wild Rift', tone: 'blue' },
};

export function getGameDisplay(gameCode: string, locale: Locale): GameDisplayInfo {
  const key = gameCode.trim().toUpperCase();
  const table = locale === 'vi' ? GAME_META_VI : GAME_META_EN;
  const hit = table[key];
  return {
    code: key,
    label: hit?.label ?? key,
    tone: hit?.tone ?? 'cyan',
  };
}

const SERVICE_LABELS_VI: Record<string, string> = {
  RANK_BOOST: 'Cày Rank / Leo Hạng',
  NET_WINS: 'Cày Trận Thắng',
  MATCHES: 'Cày Trận / Đấu Thường',
  NORMAL_MATCHES: 'Cày Trận / Đấu Thường',
  PLACEMENTS: 'Đấu Phân Hạng',
  COACHING: 'Huấn Luyện 1-1',
  DUO_BOOST: 'Cày Duo Cùng Booster',
  MASTERY: 'Cày Thông Thạo',
  LEVELING: 'Cày Cấp Độ',
  ON_TOP: 'Đua Top Thách Đấu',
};

const SERVICE_LABELS_EN: Record<string, string> = {
  RANK_BOOST: 'Rank Boost',
  NET_WINS: 'Net Wins',
  MATCHES: 'Matches Boost',
  NORMAL_MATCHES: 'Normal Matches',
  PLACEMENTS: 'Placement Matches',
  COACHING: '1-on-1 Coaching',
  DUO_BOOST: 'Duo Boost',
  MASTERY: 'Champion Mastery',
  LEVELING: 'Account Leveling',
  ON_TOP: 'Challenger Race',
};

export function getServiceDisplay(serviceType: string, locale: Locale): string {
  const key = serviceType.trim().toUpperCase();
  const table = locale === 'vi' ? SERVICE_LABELS_VI : SERVICE_LABELS_EN;
  return table[key] ?? serviceType.replace(/_/g, ' ');
}

export interface OrderStatusDisplay {
  label: string;
  tone: BadgeTone;
  isTerminal: boolean;
}

export function getOrderStatusDisplay(status: string, locale: Locale): OrderStatusDisplay {
  const key = status.trim().toUpperCase();
  const vi = locale === 'vi';

  switch (key) {
    case 'IN_PROGRESS':
      return { label: vi ? 'Đang thực hiện' : 'In Progress', tone: 'cyan', isTerminal: false };
    case 'COMPLETED':
    case 'SETTLED':
      return { label: vi ? 'Hoàn thành' : 'Completed', tone: 'emerald', isTerminal: true };
    case 'PAID':
    case 'APPROVED':
    case 'WAITING_ACCEPTANCE':
      return { label: vi ? 'Chờ nhận đơn' : 'Waiting Booster', tone: 'amber', isTerminal: false };
    case 'PENDING_PAYMENT':
      return { label: vi ? 'Chờ thanh toán' : 'Pending Payment', tone: 'neutral', isTerminal: false };
    case 'DISPUTED':
      return { label: vi ? 'Đang khiếu nại' : 'Disputed', tone: 'rose', isTerminal: false };
    case 'CANCELLED':
    case 'REJECTED':
    case 'REFUNDED':
      return { label: vi ? 'Đã hủy' : 'Cancelled', tone: 'rose', isTerminal: true };
    default:
      return { label: status.replace(/_/g, ' '), tone: 'neutral', isTerminal: false };
  }
}

const vndFormatter = new Intl.NumberFormat('vi-VN');

export function formatVndPrice(amount?: number | null): string | null {
  if (typeof amount !== 'number' || !Number.isFinite(amount) || amount <= 0) {
    return null;
  }
  return `${vndFormatter.format(Math.round(amount))} đ`;
}
