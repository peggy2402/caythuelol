export const TIER_VI_MAP: Record<string, string> = {
  IRON: 'Sắt',
  BRONZE: 'Đồng',
  SILVER: 'Bạc',
  GOLD: 'Vàng',
  PLATINUM: 'Bạch Kim',
  EMERALD: 'Lục Bảo',
  DIAMOND: 'Kim Cương',
  MASTER: 'Cao Thủ',
  GRANDMASTER: 'Đại Cao Thủ',
  CHALLENGER: 'Thách Đấu',
  ASCENDANT: 'Ascendant', // Chuẩn Valorant (tuyệt đối không để Tinh Anh của Liên Quân)
  IMMORTAL: 'Bất Tử',
  RADIANT: 'Radiant',     // Chuẩn Valorant
  VETERAN: 'Tinh Anh',    // Chuẩn Liên Quân Mobile (AOV)
  COMMANDER: 'Chiến Tướng',
  CONQUEROR: 'Chiến Tướng',
  UNRANKED: 'Chưa xếp hạng',
  UNRATED: 'Chưa xếp hạng',
};

export const getTierVi = (tier: string): string => {
  if (!tier) return '';
  return TIER_VI_MAP[tier.toUpperCase()] || tier;
};

export const VALORANT_EN_MAP: Record<string, string> = {
  'KIM CƯƠNG': 'Diamond',
  'BẠCH KIM': 'Platinum',
  'VÀNG': 'Gold',
  'BẠC': 'Silver',
  'ĐỒNG': 'Bronze',
  'SẮT': 'Iron',
  'BẤT TỬ': 'Immortal',
  'XUẤT SẮC': 'Ascendant',
  'HUYỀN THOẠI': 'Ascendant',
  'TINH ANH': 'Ascendant',
  'RẠNG NGỜI': 'Radiant',
  'THẦN THOẠI': 'Radiant',
  'CHƯA XẾP HẠNG': 'Unrated',
};

export const formatRankDisplayVi = (rankStr?: string, gameCode?: string): string => {
  if (!rankStr) return 'Khởi điểm';
  let str = rankStr.trim();
  const isVal = gameCode && (gameCode.toUpperCase().includes('VAL') || gameCode.toUpperCase().includes('VALORANT'));

  // ĐỐI VỚI TỰA GAME VALORANT: Chuẩn hóa 100% sang tiếng Anh game thủ quen dùng (Diamond 3, Ascendant 1...)
  if (isVal) {
    // Xóa tiền tố/hậu tố thừa
    str = str.replace(/\b(Ascendant|Radiant|Immortal|Diamond|Platinum|Gold|Silver|Bronze|Iron)\s+I\b/gi, (match, tier) => {
      // Ascendant 1, 2, 3 thì giữ số
      return match;
    });

    for (const [vi, en] of Object.entries(VALORANT_EN_MAP)) {
      const reg = new RegExp(`\\b${vi}\\b`, 'gi');
      if (reg.test(str)) {
        str = str.replace(reg, en);
      }
    }

    // Viết hoa chữ cái đầu (VD: diamond 3 -> Diamond 3)
    str = str.replace(/\b(iron|bronze|silver|gold|platinum|diamond|ascendant|immortal|radiant)\b/gi, (match) => {
      return match.charAt(0).toUpperCase() + match.slice(1).toLowerCase();
    });

    return str;
  }

  // Xóa số La Mã I ở các bậc đơn nhánh: Cao Thủ, Đại Cao Thủ, Thách Đấu, Radiant
  str = str.replace(/\b(MASTER|GRANDMASTER|CHALLENGER|RADIANT|Cao Thủ|Đại Cao Thủ|Thách Đấu|Thần Thoại)\s+I\b/gi, '$1');

  // Chuẩn hóa và chuyển đổi các thuật ngữ tiếng Anh sang tiếng Việt, xử lý trường hợp cặp song ngữ
  for (const [en, vi] of Object.entries(TIER_VI_MAP)) {
    const pairRegex = new RegExp(`${vi}\\s*\\(${en}\\)|${en}\\s*\\(${vi}\\)`, 'gi');
    if (pairRegex.test(str)) {
      str = str.replace(pairRegex, vi);
    } else {
      const reg = new RegExp(`\\b${en}\\b`, 'i');
      if (reg.test(str)) {
        str = str.replace(reg, vi);
      }
    }
  }

  // Dọn dẹp hoàn toàn hiện tượng lặp lại như "Cao Thủ (Cao Thủ)" -> "Cao Thủ"
  str = str.replace(/(Cao Thủ|Đại Cao Thủ|Thách Đấu|Kim Cương|Bạch Kim|Lục Bảo|Vàng|Bạc|Đồng|Sắt|Thần Thoại|Bất Tử|Tinh Anh|Ascendant|Radiant)\s*\(\1\)/gi, '$1');

  return str;
};

export interface VerifiedRankInfo {
  tier: string;
  tierVi: string;
  rank: string;
  lp: number;
  queueName: string;
  gameName: string;
  tagLine: string;
}

export const LOL_QUEUE_NAMES: Record<number, string> = {
  420: 'Chế độ Đơn / Đôi',
  440: 'Chế độ Linh hoạt (Flex)',
  400: 'Chế độ Đấu thường (Cấm/Chọn)',
  430: 'Chế độ Đấu thường (Chọn ẩn)',
  450: 'Chế độ ARAM',
  490: 'Chế độ Đấu nhanh (Quickplay)',
  700: 'Chế độ Clash',
  1700: 'Chế độ Võ Đài (Arena)',
};

export const getLolQueueName = (queueId?: number | string): string => {
  if (!queueId) return 'Không xác định';
  const id = Number(queueId);
  return LOL_QUEUE_NAMES[id] || `Queue ID: ${id}`;
};

export const LOL_RANKS_ORDER = [
  'IRON_IV', 'IRON_III', 'IRON_II', 'IRON_I',
  'BRONZE_IV', 'BRONZE_III', 'BRONZE_II', 'BRONZE_I',
  'SILVER_IV', 'SILVER_III', 'SILVER_II', 'SILVER_I',
  'GOLD_IV', 'GOLD_III', 'GOLD_II', 'GOLD_I',
  'PLATINUM_IV', 'PLATINUM_III', 'PLATINUM_II', 'PLATINUM_I',
  'EMERALD_IV', 'EMERALD_III', 'EMERALD_II', 'EMERALD_I',
  'DIAMOND_IV', 'DIAMOND_III', 'DIAMOND_II', 'DIAMOND_I',
  'MASTER_NA', 'GRANDMASTER_NA', 'CHALLENGER_NA',
];

