import type { SemanticTone } from '../types/common.types';

export type GameCode = 'LOL' | 'VALORANT' | 'TFT' | 'WILDRIFT' | 'AOV';

export interface GameMeta {
  code: GameCode;
  shortName: string;
  displayName: string;
  pointUnit: string;
  characterTerm: string;
  accentColor: string;
  badgeBg: string;
  badgeBorder: string;
}

export const SUPPORTED_GAMES: readonly GameMeta[] = [
  {
    code: 'LOL',
    shortName: 'LMHT',
    displayName: 'Liên Minh Huyền Thoại',
    pointUnit: 'LP',
    characterTerm: 'Tướng',
    accentColor: '#22D3EE',
    badgeBg: 'rgba(34, 211, 238, 0.12)',
    badgeBorder: 'rgba(34, 211, 238, 0.35)',
  },
  {
    code: 'VALORANT',
    shortName: 'VALORANT',
    displayName: 'VALORANT',
    pointUnit: 'RR',
    characterTerm: 'Đặc vụ',
    accentColor: '#F43F5E',
    badgeBg: 'rgba(244, 63, 94, 0.14)',
    badgeBorder: 'rgba(244, 63, 94, 0.35)',
  },
  {
    code: 'TFT',
    shortName: 'ĐTCL',
    displayName: 'Đấu Trường Chân Lý',
    pointUnit: 'LP',
    characterTerm: 'Đội hình',
    accentColor: '#F59E0B',
    badgeBg: 'rgba(245, 158, 11, 0.14)',
    badgeBorder: 'rgba(245, 158, 11, 0.35)',
  },
  {
    code: 'WILDRIFT',
    shortName: 'Tốc Chiến',
    displayName: 'LMHT: Tốc Chiến',
    pointUnit: 'Sao',
    characterTerm: 'Tướng',
    accentColor: '#3B82F6',
    badgeBg: 'rgba(59, 130, 246, 0.14)',
    badgeBorder: 'rgba(59, 130, 246, 0.35)',
  },
  {
    code: 'AOV',
    shortName: 'Liên Quân',
    displayName: 'Liên Quân Mobile',
    pointUnit: 'Sao',
    characterTerm: 'Tướng',
    accentColor: '#A855F7',
    badgeBg: 'rgba(168, 85, 247, 0.14)',
    badgeBorder: 'rgba(168, 85, 247, 0.35)',
  },
];

const GAME_ALIAS_MAP: Record<string, GameCode> = {
  LOL: 'LOL',
  LEAGUE: 'LOL',
  LMHT: 'LOL',
  VAL: 'VALORANT',
  VALORANT: 'VALORANT',
  TFT: 'TFT',
  DTCL: 'TFT',
  WILDRIFT: 'WILDRIFT',
  WR: 'WILDRIFT',
  AOV: 'AOV',
  LQ: 'AOV',
};

export function normalizeGameCode(raw?: string | null): GameCode {
  const key = String(raw || 'LOL')
    .trim()
    .toUpperCase();
  return GAME_ALIAS_MAP[key] || 'LOL';
}

export function getGameMeta(raw?: string | null): GameMeta {
  const code = normalizeGameCode(raw);
  return SUPPORTED_GAMES.find((g) => g.code === code) || SUPPORTED_GAMES[0];
}

export const SERVICE_TYPE_LABELS: Record<string, string> = {
  RANK_BOOST: 'Cày Rank / Leo Hạng',
  NET_WINS: 'Cày Trận Thắng',
  MATCHES: 'Cày Trận / Đấu Thường',
  PLACEMENTS: 'Đấu Phân Hạng',
  COACHING: 'Huấn Luyện 1-1',
  DUO_BOOST: 'Cày Duo Cùng Booster',
  MASTERY: 'Cày Thông Thạo',
  LEVELING: 'Cày Cấp Độ',
  ON_TOP: 'Đua Top Thách Đấu',
};

export function formatServiceLabel(serviceType?: string | null): string {
  if (!serviceType) return 'Dịch vụ cày thuê';
  const key = serviceType.trim().toUpperCase();
  return SERVICE_TYPE_LABELS[key] || serviceType.replace(/_/g, ' ');
}

export interface OrderStatusMeta {
  label: string;
  tone: SemanticTone;
}

export function getOrderStatusMeta(status?: string | null): OrderStatusMeta {
  switch (String(status || '').toUpperCase()) {
    case 'IN_PROGRESS':
      return { label: 'Đang thực hiện', tone: 'cyan' };
    case 'COMPLETED':
    case 'SETTLED':
      return { label: 'Hoàn thành', tone: 'emerald' };
    case 'PAID':
    case 'APPROVED':
    case 'WAITING_ACCEPTANCE':
      return { label: 'Chờ nhận đơn', tone: 'amber' };
    case 'PENDING_PAYMENT':
      return { label: 'Chờ thanh toán', tone: 'zinc' };
    case 'DISPUTED':
      return { label: 'Đang khiếu nại', tone: 'rose' };
    case 'CANCELLED':
    case 'REJECTED':
    case 'REFUNDED':
      return { label: 'Đã hủy', tone: 'rose' };
    default:
      return { label: status || 'Đang xử lý', tone: 'zinc' };
  }
}
