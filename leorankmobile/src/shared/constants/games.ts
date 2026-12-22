import type { SemanticTone } from '../types/common.types';

export type GameCode =
  | 'LOL'
  | 'VALORANT'
  | 'TFT'
  | 'WILDRIFT'
  | 'AOV'
  | 'VALMOBILE'
  | 'CS2'
  | 'DOTA2'
  | 'OVERWATCH2'
  | 'PUBGMOBILE'
  | 'PUBG'
  | 'FREEFIRE'
  | 'CODM'
  | 'DELTAFORCE'
  | 'MARVELRIVALS'
  | 'POE2'
  | 'NARAKA'
  | 'TRUYKICH2';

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
    badgeBorder: 'rgba(200, 155, 60, 0.45)',
  },
  {
    code: 'VALORANT',
    shortName: 'VALORANT',
    displayName: 'VALORANT',
    pointUnit: 'RR',
    characterTerm: 'Đặc vụ',
    accentColor: '#F43F5E',
    badgeBg: 'rgba(244, 63, 94, 0.14)',
    badgeBorder: 'rgba(255, 70, 85, 0.45)',
  },
  {
    code: 'TFT',
    shortName: 'ĐTCL',
    displayName: 'Đấu Trường Chân Lý',
    pointUnit: 'LP',
    characterTerm: 'Đội hình',
    accentColor: '#F59E0B',
    badgeBg: 'rgba(245, 158, 11, 0.14)',
    badgeBorder: 'rgba(251, 191, 36, 0.35)',
  },
  {
    code: 'WILDRIFT',
    shortName: 'Tốc Chiến',
    displayName: 'LMHT: Tốc Chiến',
    pointUnit: 'Sao',
    characterTerm: 'Tướng',
    accentColor: '#38BDF8',
    badgeBg: 'rgba(56, 189, 248, 0.14)',
    badgeBorder: 'rgba(56, 189, 248, 0.35)',
  },
  {
    code: 'AOV',
    shortName: 'Liên Quân',
    displayName: 'Liên Quân Mobile',
    pointUnit: 'Sao',
    characterTerm: 'Tướng',
    accentColor: '#A855F7',
    badgeBg: 'rgba(168, 85, 247, 0.14)',
    badgeBorder: 'rgba(245, 158, 11, 0.35)',
  },
  {
    code: 'VALMOBILE',
    shortName: 'Val Mobile',
    displayName: 'Valorant Mobile',
    pointUnit: 'RR',
    characterTerm: 'Đặc vụ',
    accentColor: '#FB7185',
    badgeBg: 'rgba(251, 113, 133, 0.14)',
    badgeBorder: 'rgba(255, 70, 85, 0.45)',
  },
  {
    code: 'CS2',
    shortName: 'CS2',
    displayName: 'Counter-Strike 2',
    pointUnit: 'Rating',
    characterTerm: 'Vũ khí',
    accentColor: '#FB923C',
    badgeBg: 'rgba(251, 146, 60, 0.14)',
    badgeBorder: 'rgba(251, 146, 60, 0.40)',
  },
  {
    code: 'DOTA2',
    shortName: 'Dota 2',
    displayName: 'Dota 2',
    pointUnit: 'MMR',
    characterTerm: 'Hero',
    accentColor: '#F87171',
    badgeBg: 'rgba(228, 67, 45, 0.14)',
    badgeBorder: 'rgba(228, 67, 45, 0.45)',
  },
  {
    code: 'PUBGMOBILE',
    shortName: 'PUBG Mobile',
    displayName: 'PUBG Mobile',
    pointUnit: 'Điểm',
    characterTerm: 'Lối chơi',
    accentColor: '#FACC15',
    badgeBg: 'rgba(250, 204, 21, 0.14)',
    badgeBorder: 'rgba(245, 158, 11, 0.35)',
  },
  {
    code: 'FREEFIRE',
    shortName: 'Free Fire',
    displayName: 'Free Fire',
    pointUnit: 'Sao',
    characterTerm: 'Nhân vật',
    accentColor: '#FB923C',
    badgeBg: 'rgba(249, 115, 22, 0.14)',
    badgeBorder: 'rgba(249, 115, 22, 0.35)',
  },
  {
    code: 'CODM',
    shortName: 'CODM VN',
    displayName: 'Call of Duty: Mobile',
    pointUnit: 'Điểm',
    characterTerm: 'Loadout',
    accentColor: '#EAB308',
    badgeBg: 'rgba(234, 179, 8, 0.14)',
    badgeBorder: 'rgba(234, 179, 8, 0.35)',
  },
  {
    code: 'DELTAFORCE',
    shortName: 'Delta Force',
    displayName: 'Delta Force',
    pointUnit: 'Điểm',
    characterTerm: 'Operator',
    accentColor: '#34D399',
    badgeBg: 'rgba(16, 185, 129, 0.14)',
    badgeBorder: 'rgba(16, 185, 129, 0.35)',
  },
  {
    code: 'MARVELRIVALS',
    shortName: 'Marvel Rivals',
    displayName: 'Marvel Rivals',
    pointUnit: 'Điểm',
    characterTerm: 'Hero',
    accentColor: '#C084FC',
    badgeBg: 'rgba(192, 132, 252, 0.14)',
    badgeBorder: 'rgba(244, 63, 94, 0.35)',
  },
  {
    code: 'OVERWATCH2',
    shortName: 'Overwatch 2',
    displayName: 'Overwatch 2',
    pointUnit: 'Tier',
    characterTerm: 'Hero',
    accentColor: '#F97316',
    badgeBg: 'rgba(249, 158, 26, 0.14)',
    badgeBorder: 'rgba(249, 158, 26, 0.45)',
  },
  {
    code: 'PUBG',
    shortName: 'PUBG PC',
    displayName: 'PUBG: BATTLEGROUNDS',
    pointUnit: 'RP',
    characterTerm: 'Lối chơi',
    accentColor: '#F59E0B',
    badgeBg: 'rgba(245, 158, 11, 0.14)',
    badgeBorder: 'rgba(245, 158, 11, 0.35)',
  },
  {
    code: 'POE2',
    shortName: 'POE 2',
    displayName: 'Path of Exile 2',
    pointUnit: 'Cấp',
    characterTerm: 'Class',
    accentColor: '#D97706',
    badgeBg: 'rgba(217, 119, 6, 0.14)',
    badgeBorder: 'rgba(217, 119, 6, 0.35)',
  },
  {
    code: 'NARAKA',
    shortName: 'NARAKA',
    displayName: 'NARAKA: BLADEPOINT',
    pointUnit: 'Điểm',
    characterTerm: 'Tướng',
    accentColor: '#EF4444',
    badgeBg: 'rgba(239, 68, 68, 0.14)',
    badgeBorder: 'rgba(239, 68, 68, 0.40)',
  },
  {
    code: 'TRUYKICH2',
    shortName: 'Truy Kích 2',
    displayName: 'Truy Kích 2',
    pointUnit: 'Điểm',
    characterTerm: 'Vũ khí',
    accentColor: '#22D3EE',
    badgeBg: 'rgba(6, 182, 212, 0.14)',
    badgeBorder: 'rgba(6, 182, 212, 0.35)',
  },
];

export function normalizeGameCode(raw?: string | null): GameCode {
  const g = String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/[\s_-]+/g, '');
  if (!g) return 'LOL';
  if (g === 'lol' || g === 'lmht' || g === 'league' || g.includes('leagueoflegends')) return 'LOL';
  if (g === 'valmobile' || g.includes('valorantmobile')) return 'VALMOBILE';
  if (g === 'valorant' || g === 'val') return 'VALORANT';
  if (
    g === 'aov' ||
    g === 'lq' ||
    g === 'lqm' ||
    g.includes('lienquan') ||
    g.includes('liênquân') ||
    g.includes('arenaofvalor')
  ) {
    return 'AOV';
  }
  if (g === 'tft' || g === 'dtcl' || g.includes('đtcl') || g.includes('teamfighttactics')) {
    return 'TFT';
  }
  if (g === 'wildrift' || g === 'wr' || g.includes('tocchien') || g.includes('tốcchiến')) {
    return 'WILDRIFT';
  }
  if (g === 'cs2' || g === 'csgo' || g.includes('counterstrike')) return 'CS2';
  if (g === 'dota2' || g === 'dota') return 'DOTA2';
  if (g === 'overwatch2' || g === 'ow2' || g.includes('overwatch')) return 'OVERWATCH2';
  if (g === 'pubgmobile' || g === 'pubgm') return 'PUBGMOBILE';
  if (g === 'pubg' || g === 'pubgpc') return 'PUBG';
  if (g === 'freefire' || g === 'ff') return 'FREEFIRE';
  if (g === 'codm' || g === 'codmvn' || g.includes('callofduty')) return 'CODM';
  if (g === 'deltaforce' || g === 'df') return 'DELTAFORCE';
  if (g === 'marvelrivals' || g === 'mr') return 'MARVELRIVALS';
  if (g === 'poe2' || g.includes('pathofexile')) return 'POE2';
  if (g === 'naraka') return 'NARAKA';
  if (g === 'truykich2' || g === 'tk2') return 'TRUYKICH2';
  return 'LOL';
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
