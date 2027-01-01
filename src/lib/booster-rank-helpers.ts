import { GAMES_CATALOG } from '@/lib/games';
import { getAovRankImageByInput } from '@/lib/aov';
import { getValorantRankBadgeImage } from '@/app/(dashboard)/orders/[id]/components/orderHelpers';

export const DEFAULT_RANK_LOGO = '/logo-rank-default.png';

export function isValidRankValue(val?: string | null): boolean {
  if (!val || typeof val !== 'string') return false;
  const trimmed = val.trim();
  return trimmed.length > 0 && trimmed.toUpperCase() !== 'N/A';
}

export function normalizeRankGameCode(code?: string | null): string {
  const g = (code || '').toUpperCase().trim();
  if (['LOL', 'LMHT', 'LEAGUE'].includes(g)) return 'LOL';
  if (['VALORANT', 'VAL'].includes(g)) return 'VALORANT';
  if (['VALMOBILE', 'VALORANT_MOBILE'].includes(g)) return 'VALMOBILE';
  if (['AOV', 'LIENQUAN', 'LQM', 'ARENA_OF_VALOR'].includes(g)) return 'AOV';
  if (['TFT', 'DTCL'].includes(g)) return 'TFT';
  if (['WILDRIFT', 'WILD_RIFT', 'TOCCHIEN'].includes(g)) return 'WILDRIFT';
  return g || 'LOL';
}

/**
 * Single Source of Truth cho ảnh huy hiệu Rank trên cả /profile (preview) & /b/[username]
 */
export function getGameRankIcon(
  gameCode: string,
  rankName: string,
  isHighest = false,
): string {
  const g = normalizeRankGameCode(gameCode);
  const r = (rankName || '').toLowerCase().trim();

  if (!gameCode || g === 'DEFAULT') {
    if (!r || r === 'chưa nhập' || r === 'chưa cập nhật') {
      return DEFAULT_RANK_LOGO;
    }
    if (
      r.includes('chiến thần') ||
      r.includes('chiến tướng') ||
      r.includes('tinh anh') ||
      r.includes('huyền thoại') ||
      r.includes('sao')
    ) {
      return getAovRankImageByInput(rankName);
    }
    if (r.includes('radiant') || r.includes('immortal') || r.includes('ascendant')) {
      return getValorantRankBadgeImage(rankName);
    }
    if (r.includes('challenger') || r.includes('thách đấu') || r.includes('sovereign') || r.includes('tối cao')) {
      return '/images/ranks/challenger.png';
    }
    if (r.includes('grandmaster') || r.includes('đại cao thủ')) return '/images/ranks/grandmaster.png';
    if (r.includes('master') || r.includes('cao thủ')) return '/images/ranks/master.png';
    if (r.includes('diamond') || r.includes('kim cương')) return '/images/ranks/diamond.png';
    if (r.includes('emerald') || r.includes('lục bảo')) return '/images/ranks/emerald.png';
    if (r.includes('platinum') || r.includes('bạch kim')) return '/images/ranks/platinum.png';
    if (r.includes('gold') || r.includes('vàng')) return '/images/ranks/gold.png';
    if (r.includes('silver') || r.includes('bạc')) return '/images/ranks/silver.png';
    if (r.includes('bronze') || r.includes('đồng')) return '/images/ranks/bronze.png';
    if (r.includes('iron') || r.includes('sắt')) return '/images/ranks/iron.png';
    return DEFAULT_RANK_LOGO;
  }

  // 1. VALORANT / VALORANT MOBILE
  if (g === 'VALORANT' || g === 'VALMOBILE') {
    if (!r || r === 'chưa nhập' || r === 'chưa cập nhật') {
      return getValorantRankBadgeImage(isHighest ? 'Radiant' : 'Immortal 3');
    }
    return getValorantRankBadgeImage(rankName);
  }

  // 2. LIÊN QUÂN MOBILE (AOV)
  if (g === 'AOV') {
    if (r && r !== 'chưa nhập' && r !== 'chưa cập nhật') {
      return getAovRankImageByInput(rankName);
    }
    return isHighest ? '/images/aov/Legend.png' : '/images/aov/Master.png';
  }

  // 3. LMHT / TFT / TỐC CHIẾN (cùng hệ thống bậc Challenger -> Iron)
  if (g === 'LOL' || g === 'TFT' || g === 'WILDRIFT') {
    if (r.includes('challenger') || r.includes('thách đấu') || r.includes('sovereign') || r.includes('tối cao')) {
      return '/images/ranks/challenger.png';
    }
    if (r.includes('grandmaster') || r.includes('đại cao thủ')) return '/images/ranks/grandmaster.png';
    if (r.includes('master') || r.includes('cao thủ')) return '/images/ranks/master.png';
    if (r.includes('diamond') || r.includes('kim cương')) return '/images/ranks/diamond.png';
    if (r.includes('emerald') || r.includes('lục bảo')) return '/images/ranks/emerald.png';
    if (r.includes('platinum') || r.includes('bạch kim')) return '/images/ranks/platinum.png';
    if (r.includes('gold') || r.includes('vàng')) return '/images/ranks/gold.png';
    if (r.includes('silver') || r.includes('bạc')) return '/images/ranks/silver.png';
    if (r.includes('bronze') || r.includes('đồng')) return '/images/ranks/bronze.png';
    if (r.includes('iron') || r.includes('sắt')) return '/images/ranks/iron.png';
    return DEFAULT_RANK_LOGO;
  }

  return DEFAULT_RANK_LOGO;
}

const CUSTOM_GAME_PRESETS: Record<string, string[]> = {
  LOL: ['Thách Đấu', 'Đại Cao Thủ', 'Cao Thủ', 'Kim Cương I', 'Lục Bảo I'],
  TFT: ['Thách Đấu', 'Đại Cao Thủ', 'Cao Thủ', 'Kim Cương I', 'Lục Bảo I'],
  VALORANT: ['Radiant', 'Immortal 3', 'Immortal 2', 'Immortal 1', 'Ascendant 3'],
  VALMOBILE: ['Immortal', 'Diamond 3', 'Platinum 3', 'Gold 3'],
  AOV: ['Thách Đấu', 'Chiến Tướng', 'Đại Cao Thủ', 'Cao Thủ', 'Tinh Anh'],
  WILDRIFT: ['Tối Cao', 'Thách Đấu', 'Đại Cao Thủ', 'Cao Thủ', 'Kim Cương'],
  CS2: ['Global Elite', 'FACEIT Lv10', 'Premier 25k+', 'Premier 20k+', 'Supreme'],
  DOTA2: ['Immortal Top 1000', 'Immortal', 'Divine 5', 'Ancient 5'],
  OVERWATCH2: ['Champion', 'Grandmaster', 'Master', 'Diamond'],
  MARVELRIVALS: ['One Above All', 'Eternity', 'Grandmaster', 'Diamond'],
  DELTAFORCE: ['Pinnacle', 'Diamond', 'Platinum', 'Gold'],
  FREEFIRE: ['Thách Đấu', 'Huyền Thoại', 'Kim Cương', 'Bạch Kim'],
  PUBGMOBILE: ['Chí Tôn (Conqueror)', 'Vương Giả (Ace)', 'Cao Thủ (Crown)', 'Kim Cương'],
  PUBG: ['Master', 'Diamond', 'Platinum', 'Gold'],
  CODM: ['Huyền Thoại (Legendary)', 'Đại Kiện Tướng', 'Bậc Thầy', 'Chuyên Nghiệp'],
  NARAKA: ['Asura', 'Astral', 'Empyrean', 'Solar'],
  POE2: ['Pinnacle Bosses', 'Red Maps (T16)', 'Yellow Maps', 'White Maps'],
  TRUYKICH2: ['Tướng Quân', 'Đại Úy', 'Thiếu Úy', 'Thượng Sĩ'],
};

/**
 * Gợi ý bậc Rank cao phổ biến theo đúng tựa game để Booster chọn nhanh 1 chạm
 */
export function getGameRankPresets(gameCode: string): string[] {
  const code = normalizeRankGameCode(gameCode);
  if (CUSTOM_GAME_PRESETS[code]) return CUSTOM_GAME_PRESETS[code];

  const cat = GAMES_CATALOG.find((g) => g.id.toUpperCase() === code);
  if (cat?.standardRanks?.length) {
    return [...cat.standardRanks].reverse().slice(0, 6);
  }
  return ['Thách Đấu', 'Đại Cao Thủ', 'Cao Thủ', 'Kim Cương'];
}

export interface GameTrackerMeta {
  label: string;
  placeholder: string;
  peakPlaceholder: string;
  currentPlaceholder: string;
}

export function getGameTrackerMeta(gameCode: string): GameTrackerMeta {
  const code = normalizeRankGameCode(gameCode);
  switch (code) {
    case 'LOL':
      return {
        label: 'Link OP.GG / Riot ID',
        placeholder: 'https://www.op.gg/summoners/vn/...',
        peakPlaceholder: 'VD: Thách Đấu 1100 LP',
        currentPlaceholder: 'VD: Cao Thủ 450 LP',
      };
    case 'VALORANT':
      return {
        label: 'Link Tracker.gg / Riot ID',
        placeholder: 'https://tracker.gg/valorant/profile/riot/...',
        peakPlaceholder: 'VD: Radiant / Immortal 3',
        currentPlaceholder: 'VD: Immortal 3 (320 RR)',
      };
    case 'TFT':
      return {
        label: 'Link Tactics.tools / Lolchess',
        placeholder: 'https://tactics.tools/player/vn/...',
        peakPlaceholder: 'VD: Thách Đấu ĐTCL',
        currentPlaceholder: 'VD: Đại Cao Thủ 600 LP',
      };
    case 'CS2':
      return {
        label: 'Link FACEIT / Steam Profile',
        placeholder: 'https://www.faceit.com/en/players/...',
        peakPlaceholder: 'VD: FACEIT Lv10 / Premier 25k+',
        currentPlaceholder: 'VD: Premier 22.000',
      };
    case 'DOTA2':
      return {
        label: 'Link Dotabuff / OpenDota',
        placeholder: 'https://www.dotabuff.com/players/...',
        peakPlaceholder: 'VD: Immortal Top 500 (9500 MMR)',
        currentPlaceholder: 'VD: Immortal 8500 MMR',
      };
    case 'AOV':
      return {
        label: 'Tên Ingame / OpenID Liên Quân',
        placeholder: 'Nhập tên Ingame hoặc link hồ sơ...',
        peakPlaceholder: 'VD: Thách Đấu 120 Sao',
        currentPlaceholder: 'VD: Chiến Tướng 65 Sao',
      };
    case 'WILDRIFT':
      return {
        label: 'Riot ID / Hồ sơ Tốc Chiến',
        placeholder: 'VD: PlayerName#VN2',
        peakPlaceholder: 'VD: Tối Cao / Thách Đấu',
        currentPlaceholder: 'VD: Đại Cao Thủ 40 Dấu',
      };
    case 'OVERWATCH2':
      return {
        label: 'BattleTag / Link Overbuff',
        placeholder: 'VD: Player#1234 hoặc link Overbuff',
        peakPlaceholder: 'VD: Champion 3 / Grandmaster 1',
        currentPlaceholder: 'VD: Grandmaster 4',
      };
    default: {
      const presets = getGameRankPresets(code);
      return {
        label: 'Link hồ sơ / Tên Ingame đối soát',
        placeholder: 'Nhập link Tracker hoặc tên nhân vật Ingame...',
        peakPlaceholder: `VD: ${presets[0] || 'Rank cao nhất'}`,
        currentPlaceholder: `VD: ${presets[1] || presets[0] || 'Rank hiện tại'}`,
      };
    }
  }
}

export function isSafeHttpUrl(url?: string | null): boolean {
  if (!url || typeof url !== 'string') return false;
  return /^https?:\/\/[^\s]+$/i.test(url.trim());
}
