import type { GameCode } from '@/shared/constants/games';
import type { BookingServiceType, RankLadderStep } from '../types/booking.types';

export const BOOKING_SERVICES: readonly {
  type: BookingServiceType;
  label: string;
  shortDesc: string;
}[] = [
  { type: 'RANK_BOOST', label: 'Cày Rank / Leo Hạng', shortDesc: 'Leo từ bậc hiện tại lên bậc mong muốn' },
  { type: 'NET_WINS', label: 'Cày Trận Thắng', shortDesc: 'Cam kết số trận thắng ròng (1–10 trận)' },
  { type: 'PLACEMENTS', label: 'Đấu Phân Hạng', shortDesc: 'Đánh chuỗi phân hạng đầu mùa (1–5 trận)' },
  { type: 'MATCHES', label: 'Cày Số Trận', shortDesc: 'Cày đủ số trận yêu cầu theo mục tiêu' },
  { type: 'LEVELING', label: 'Cày Cấp Độ', shortDesc: 'Nâng cấp tài khoản nhanh chóng' },
];

export const GAME_SERVERS: Record<GameCode, readonly string[]> = {
  LOL: ['VN', 'KR', 'SG', 'JP', 'NA', 'EUW'],
  VALORANT: ['AP (VN/SG)', 'HK', 'JP', 'KR', 'NA', 'EU'],
  TFT: ['VN', 'KR', 'SG', 'NA', 'EUW'],
  WILDRIFT: ['SEA / VN', 'KR', 'JP', 'NA'],
  AOV: ['VN (Mặt Trời)', 'TH', 'TW'],
  VALMOBILE: ['SEA / VN', 'CN', 'Global'],
  CS2: ['SEA / SG', 'HK', 'EU', 'NA'],
  DOTA2: ['SEA', 'JP', 'EUW', 'NA'],
  OVERWATCH2: ['Asia', 'Americas', 'Europe'],
  PUBGMOBILE: ['VN (VNG)', 'Asia', 'KRJP'],
  PUBG: ['SEA', 'AS', 'KR', 'EU'],
  FREEFIRE: ['VN', 'SG', 'TH'],
  CODM: ['VN (VNG)', 'Garena SEA'],
  DELTAFORCE: ['SEA / Global', 'CN'],
  MARVELRIVALS: ['Asia / SG', 'Tokyo', 'NA', 'EU'],
  POE2: ['Singapore', 'Japan', 'EU', 'NA'],
  NARAKA: ['SEA', 'AS', 'NA', 'EU'],
  TRUYKICH2: ['VN (Miền Bắc)', 'VN (Miền Nam)'],
};

export const GAME_ACCOUNT_PLATFORMS: Record<GameCode, string> = {
  LOL: 'Riot',
  VALORANT: 'Riot',
  TFT: 'Riot',
  WILDRIFT: 'Riot',
  AOV: 'Garena',
  VALMOBILE: 'Riot / QQ',
  CS2: 'Steam',
  DOTA2: 'Steam',
  OVERWATCH2: 'Battle.net',
  PUBGMOBILE: 'VNG / Facebook',
  PUBG: 'Steam',
  FREEFIRE: 'Garena / Facebook',
  CODM: 'VNG / Garena',
  DELTAFORCE: 'Level Infinite / Steam',
  MARVELRIVALS: 'Steam / NetEase',
  POE2: 'Steam / GGG',
  NARAKA: 'Steam / Epic',
  TRUYKICH2: 'VTC / Truy Kích 2',
};

const LOL_LADDER: RankLadderStep[] = [
  { id: 'IRON_4', tier: 'IRON', label: 'Sắt IV', stepPrice: 20000 },
  { id: 'IRON_3', tier: 'IRON', label: 'Sắt III', stepPrice: 20000 },
  { id: 'IRON_2', tier: 'IRON', label: 'Sắt II', stepPrice: 20000 },
  { id: 'IRON_1', tier: 'IRON', label: 'Sắt I', stepPrice: 25000 },
  { id: 'BRONZE_4', tier: 'BRONZE', label: 'Đồng IV', stepPrice: 25000 },
  { id: 'BRONZE_3', tier: 'BRONZE', label: 'Đồng III', stepPrice: 25000 },
  { id: 'BRONZE_2', tier: 'BRONZE', label: 'Đồng II', stepPrice: 25000 },
  { id: 'BRONZE_1', tier: 'BRONZE', label: 'Đồng I', stepPrice: 30000 },
  { id: 'SILVER_4', tier: 'SILVER', label: 'Bạc IV', stepPrice: 35000 },
  { id: 'SILVER_3', tier: 'SILVER', label: 'Bạc III', stepPrice: 35000 },
  { id: 'SILVER_2', tier: 'SILVER', label: 'Bạc II', stepPrice: 35000 },
  { id: 'SILVER_1', tier: 'SILVER', label: 'Bạc I', stepPrice: 40000 },
  { id: 'GOLD_4', tier: 'GOLD', label: 'Vàng IV', stepPrice: 45000 },
  { id: 'GOLD_3', tier: 'GOLD', label: 'Vàng III', stepPrice: 45000 },
  { id: 'GOLD_2', tier: 'GOLD', label: 'Vàng II', stepPrice: 50000 },
  { id: 'GOLD_1', tier: 'GOLD', label: 'Vàng I', stepPrice: 55000 },
  { id: 'PLATINUM_4', tier: 'PLATINUM', label: 'Bạch Kim IV', stepPrice: 65000 },
  { id: 'PLATINUM_3', tier: 'PLATINUM', label: 'Bạch Kim III', stepPrice: 70000 },
  { id: 'PLATINUM_2', tier: 'PLATINUM', label: 'Bạch Kim II', stepPrice: 75000 },
  { id: 'PLATINUM_1', tier: 'PLATINUM', label: 'Bạch Kim I', stepPrice: 85000 },
  { id: 'EMERALD_4', tier: 'EMERALD', label: 'Lục Bảo IV', stepPrice: 100000 },
  { id: 'EMERALD_3', tier: 'EMERALD', label: 'Lục Bảo III', stepPrice: 110000 },
  { id: 'EMERALD_2', tier: 'EMERALD', label: 'Lục Bảo II', stepPrice: 120000 },
  { id: 'EMERALD_1', tier: 'EMERALD', label: 'Lục Bảo I', stepPrice: 140000 },
  { id: 'DIAMOND_4', tier: 'DIAMOND', label: 'Kim Cương IV', stepPrice: 180000 },
  { id: 'DIAMOND_3', tier: 'DIAMOND', label: 'Kim Cương III', stepPrice: 220000 },
  { id: 'DIAMOND_2', tier: 'DIAMOND', label: 'Kim Cương II', stepPrice: 280000 },
  { id: 'DIAMOND_1', tier: 'DIAMOND', label: 'Kim Cương I', stepPrice: 350000 },
  { id: 'MASTER', tier: 'MASTER', label: 'Cao Thủ', stepPrice: 450000 },
];

const VALORANT_LADDER: RankLadderStep[] = [
  { id: 'IRON_1', tier: 'IRON', label: 'Iron 1', stepPrice: 30000 },
  { id: 'IRON_2', tier: 'IRON', label: 'Iron 2', stepPrice: 30000 },
  { id: 'IRON_3', tier: 'IRON', label: 'Iron 3', stepPrice: 35000 },
  { id: 'BRONZE_1', tier: 'BRONZE', label: 'Bronze 1', stepPrice: 35000 },
  { id: 'BRONZE_2', tier: 'BRONZE', label: 'Bronze 2', stepPrice: 40000 },
  { id: 'BRONZE_3', tier: 'BRONZE', label: 'Bronze 3', stepPrice: 45000 },
  { id: 'SILVER_1', tier: 'SILVER', label: 'Silver 1', stepPrice: 50000 },
  { id: 'SILVER_2', tier: 'SILVER', label: 'Silver 2', stepPrice: 55000 },
  { id: 'SILVER_3', tier: 'SILVER', label: 'Silver 3', stepPrice: 60000 },
  { id: 'GOLD_1', tier: 'GOLD', label: 'Gold 1', stepPrice: 70000 },
  { id: 'GOLD_2', tier: 'GOLD', label: 'Gold 2', stepPrice: 80000 },
  { id: 'GOLD_3', tier: 'GOLD', label: 'Gold 3', stepPrice: 90000 },
  { id: 'PLATINUM_1', tier: 'PLATINUM', label: 'Platinum 1', stepPrice: 110000 },
  { id: 'PLATINUM_2', tier: 'PLATINUM', label: 'Platinum 2', stepPrice: 120000 },
  { id: 'PLATINUM_3', tier: 'PLATINUM', label: 'Platinum 3', stepPrice: 135000 },
  { id: 'DIAMOND_1', tier: 'DIAMOND', label: 'Diamond 1', stepPrice: 165000 },
  { id: 'DIAMOND_2', tier: 'DIAMOND', label: 'Diamond 2', stepPrice: 190000 },
  { id: 'DIAMOND_3', tier: 'DIAMOND', label: 'Diamond 3', stepPrice: 220000 },
  { id: 'ASCENDANT_1', tier: 'ASCENDANT', label: 'Ascendant 1', stepPrice: 280000 },
  { id: 'ASCENDANT_2', tier: 'ASCENDANT', label: 'Ascendant 2', stepPrice: 340000 },
  { id: 'ASCENDANT_3', tier: 'ASCENDANT', label: 'Ascendant 3', stepPrice: 420000 },
  { id: 'IMMORTAL_1', tier: 'IMMORTAL', label: 'Immortal 1', stepPrice: 550000 },
  { id: 'IMMORTAL_2', tier: 'IMMORTAL', label: 'Immortal 2', stepPrice: 750000 },
  { id: 'IMMORTAL_3', tier: 'IMMORTAL', label: 'Immortal 3', stepPrice: 1100000 },
  { id: 'RADIANT', tier: 'RADIANT', label: 'Radiant', stepPrice: 1600000 },
];

const AOV_LADDER: RankLadderStep[] = [
  { id: 'BRONZE', tier: 'BRONZE', label: 'Đồng', stepPrice: 25000 },
  { id: 'SILVER', tier: 'SILVER', label: 'Bạc', stepPrice: 35000 },
  { id: 'GOLD', tier: 'GOLD', label: 'Vàng', stepPrice: 45000 },
  { id: 'PLATINUM', tier: 'PLATINUM', label: 'Bạch Kim', stepPrice: 65000 },
  { id: 'DIAMOND', tier: 'DIAMOND', label: 'Kim Cương', stepPrice: 95000 },
  { id: 'VETERAN', tier: 'VETERAN', label: 'Tinh Anh', stepPrice: 140000 },
  { id: 'MASTER', tier: 'MASTER', label: 'Cao Thủ', stepPrice: 220000 },
  { id: 'CONQUEROR', tier: 'CONQUEROR', label: 'Chiến Tướng (50 Sao)', stepPrice: 450000 },
];

const WILDRIFT_LADDER: RankLadderStep[] = [
  { id: 'IRON', tier: 'IRON', label: 'Sắt', stepPrice: 30000 },
  { id: 'BRONZE', tier: 'BRONZE', label: 'Đồng', stepPrice: 40000 },
  { id: 'SILVER', tier: 'SILVER', label: 'Bạc', stepPrice: 55000 },
  { id: 'GOLD', tier: 'GOLD', label: 'Vàng', stepPrice: 70000 },
  { id: 'PLATINUM', tier: 'PLATINUM', label: 'Bạch Kim', stepPrice: 95000 },
  { id: 'EMERALD', tier: 'EMERALD', label: 'Lục Bảo', stepPrice: 130000 },
  { id: 'DIAMOND', tier: 'DIAMOND', label: 'Kim Cương', stepPrice: 210000 },
  { id: 'MASTER', tier: 'MASTER', label: 'Cao Thủ', stepPrice: 350000 },
  { id: 'GRANDMASTER', tier: 'GRANDMASTER', label: 'Đại Cao Thủ', stepPrice: 550000 },
];

const GENERIC_SHOOTER_LADDER: RankLadderStep[] = [
  { id: 'BRONZE', tier: 'BRONZE', label: 'Đồng / Bronze', stepPrice: 40000 },
  { id: 'SILVER', tier: 'SILVER', label: 'Bạc / Silver', stepPrice: 55000 },
  { id: 'GOLD', tier: 'GOLD', label: 'Vàng / Gold', stepPrice: 75000 },
  { id: 'PLATINUM', tier: 'PLATINUM', label: 'Bạch Kim / Platinum', stepPrice: 110000 },
  { id: 'DIAMOND', tier: 'DIAMOND', label: 'Kim Cương / Diamond', stepPrice: 170000 },
  { id: 'MASTER', tier: 'MASTER', label: 'Cao Thủ / Master', stepPrice: 280000 },
  { id: 'GRANDMASTER', tier: 'GRANDMASTER', label: 'Đại Cao Thủ / Apex', stepPrice: 450000 },
];

export function getRankLadderForGame(game: GameCode): RankLadderStep[] {
  switch (game) {
    case 'VALORANT':
    case 'VALMOBILE':
      return VALORANT_LADDER;
    case 'AOV':
      return AOV_LADDER;
    case 'WILDRIFT':
      return WILDRIFT_LADDER;
    case 'TFT':
    case 'LOL':
      return LOL_LADDER;
    default:
      return GENERIC_SHOOTER_LADDER;
  }
}

export function getDefaultUnitPriceForService(
  game: GameCode,
  serviceType: BookingServiceType
): number {
  if (serviceType === 'LEVELING') return 15000;
  if (serviceType === 'PLACEMENTS') {
    return game === 'VALORANT' || game === 'VALMOBILE' ? 45000 : 35000;
  }
  if (serviceType === 'NET_WINS') {
    return game === 'VALORANT' || game === 'VALMOBILE' ? 50000 : 40000;
  }
  return 30000;
}

export const ADDON_RATES = {
  express: { label: 'Cày siêu tốc ưu tiên', percent: 25 },
  duo: { label: 'Chơi cùng Booster (Duo)', percent: 35 },
  streaming: { label: 'Livestream theo dõi', percent: 15 },
  specificChamps: { label: 'Tùy chọn sở trường', percent: 10 },
} as const;
