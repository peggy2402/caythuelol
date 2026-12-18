export interface BoosterCosmeticsState {
  avatarFrame?: string;
  equippedTitle?: string;
  equippedTags?: string[];
}

export interface AvatarFrameDef {
  id: string;
  name: string;
  desc: string;
  ringClass: string;
  glowClass: string;
  badgeText?: string;
  accentHex: string;
  /** Link ảnh khung .webp/.png nền trong suốt (Cloudinary) — nếu có sẽ phủ đè lên viền avatar */
  frameImageUrl?: string;
}

export interface BoosterTitleDef {
  id: string;
  label: string;
  desc: string;
  badgeClass: string;
  iconName: 'crown' | 'flame' | 'zap' | 'shield' | 'sparkles' | 'award' | 'swords' | 'trophy';
}

export interface BoosterTagDef {
  id: string;
  label: string;
  badgeClass: string;
  iconName: 'zap' | 'shield' | 'flame' | 'swords' | 'sparkles' | 'award' | 'moon' | 'target';
}

export const AVATAR_FRAMES: AvatarFrameDef[] = [
  {
    id: 'cyber_cyan',
    name: 'Cyber Cyan',
    desc: 'Viền xanh dương – ngọc lam chuẩn LeoRank',
    ringClass: 'bg-gradient-to-br from-cyan-400 via-blue-500 to-emerald-400',
    glowClass: 'shadow-[0_0_22px_rgba(6,182,212,0.35)]',
    accentHex: '#22d3ee',
    frameImageUrl: 'https://ik.imagekit.io/dvigw8k6mw/cyber_cyan.png',
  },
  {
    id: 'golden_warlord',
    name: 'Hoàng Kim Chiến Tướng',
    desc: 'Ánh vàng kim loại sang trọng, nổi bật',
    ringClass: 'bg-gradient-to-br from-amber-300 via-yellow-500 to-orange-500',
    glowClass: 'shadow-[0_0_25px_rgba(245,158,11,0.45)]',
    badgeText: 'GOLD',
    accentHex: '#f59e0b',
    frameImageUrl: 'https://ik.imagekit.io/dvigw8k6mw/golden_warlord.png',
  },
  {
    id: 'mythic_thunder',
    name: 'Lôi Đình Thần Thoại',
    desc: 'Tím Neon kết hợp sắc chàm huyền bí',
    ringClass: 'bg-gradient-to-br from-fuchsia-400 via-purple-500 to-indigo-500',
    glowClass: 'shadow-[0_0_25px_rgba(168,85,247,0.45)]',
    badgeText: 'MYTHIC',
    accentHex: '#c084fc',
    frameImageUrl: 'https://ik.imagekit.io/dvigw8k6mw/mythic_thunder.png',
  },
  {
    id: 'crimson_dragon',
    name: 'Huyết Long Rực Lửa',
    desc: 'Sắc đỏ ruby pha cam rực đầy uy lực',
    ringClass: 'bg-gradient-to-br from-rose-400 via-red-500 to-amber-500',
    glowClass: 'shadow-[0_0_25px_rgba(244,63,94,0.45)]',
    badgeText: 'CRIMSON',
    accentHex: '#fb7185',
    frameImageUrl: 'https://ik.imagekit.io/dvigw8k6mw/crimson_dragon.png',
  },
  {
    id: 'frost_diamond',
    name: 'Băng Giá Pha Lê',
    desc: 'Tông xanh băng sắc lạnh tinh khiết',
    ringClass: 'bg-gradient-to-br from-sky-200 via-cyan-400 to-indigo-500',
    glowClass: 'shadow-[0_0_24px_rgba(56,189,248,0.45)]',
    badgeText: 'FROST',
    accentHex: '#7dd3fc',
    frameImageUrl: 'https://ik.imagekit.io/dvigw8k6mw/frost_diamond.png',
  },
  {
    id: 'emerald_master',
    name: 'Ngọc Lục Bảo',
    desc: 'Năng lượng xanh ngọc lục bảo tươi sáng',
    ringClass: 'bg-gradient-to-br from-emerald-300 via-teal-400 to-cyan-500',
    glowClass: 'shadow-[0_0_24px_rgba(16,185,129,0.4)]',
    badgeText: 'EMERALD',
    accentHex: '#34d399',
    frameImageUrl: 'https://ik.imagekit.io/dvigw8k6mw/emerald_master.png',
  },
  {
    id: 'radiant_prism',
    name: 'Hào Quang Radiant',
    desc: 'Khung đa sắc chuyển mượt phong cách Esports',
    ringClass: 'bg-[conic-gradient(from_0deg,#22d3ee,#a855f7,#f59e0b,#10b981,#22d3ee)]',
    glowClass: 'shadow-[0_0_28px_rgba(56,189,248,0.5)]',
    badgeText: 'PRISM',
    accentHex: '#38bdf8',
    frameImageUrl: 'https://ik.imagekit.io/dvigw8k6mw/radiant_prism.png',
  },
  {
    id: 'shadow_assassin',
    name: 'Sát Thủ Bóng Đêm',
    desc: 'Tông đen tím khói ma mị phong cách Assassin',
    ringClass: 'bg-gradient-to-br from-violet-500 via-zinc-800 to-fuchsia-600',
    glowClass: 'shadow-[0_0_24px_rgba(139,92,246,0.45)]',
    badgeText: 'SHADOW',
    accentHex: '#a78bfa',
    frameImageUrl: 'https://ik.imagekit.io/dvigw8k6mw/shadow_assassin.png',
  },
  {
    id: 'mecha_neon',
    name: 'Chiến Giáp Mecha',
    desc: 'Viền công nghệ cơ khí Cyber Neon sắc cạnh',
    ringClass: 'bg-gradient-to-br from-lime-400 via-cyan-500 to-blue-600',
    glowClass: 'shadow-[0_0_24px_rgba(132,204,22,0.4)]',
    badgeText: 'MECHA',
    accentHex: '#84cc16',
    frameImageUrl: 'https://ik.imagekit.io/dvigw8k6mw/mecha_neon.png',
  },
  {
    id: 'imperial_crown',
    name: 'Vương Miện Tối Thượng',
    desc: 'Khung hoàng gia kết hợp vương miện và ánh kim',
    ringClass: 'bg-gradient-to-br from-yellow-300 via-amber-500 to-rose-500',
    glowClass: 'shadow-[0_0_28px_rgba(251,191,36,0.5)]',
    badgeText: 'ROYAL',
    accentHex: '#fbbf24',
    frameImageUrl: 'https://ik.imagekit.io/dvigw8k6mw/imperial_crown.png',
  },
];

export const BOOSTER_TITLES: BoosterTitleDef[] = [
  {
    id: 'auto',
    label: 'Tự động theo Game & Rank',
    desc: 'Hiển thị danh hiệu chuẩn theo tựa game chính của bạn',
    badgeClass: 'bg-amber-950/60 border-amber-500/40 text-amber-300',
    iconName: 'crown',
  },
  {
    id: 'warlord_aov',
    label: 'Chiến Tướng Liên Quân',
    desc: 'Danh hiệu dành cho cao thủ Liên Quân Mobile',
    badgeClass: 'bg-amber-500/15 border-amber-400/40 text-amber-300',
    iconName: 'swords',
  },
  {
    id: 'radiant_sharpshooter',
    label: 'Radiant Tay To',
    desc: 'Danh hiệu dành cho cao thủ FPS / Valorant',
    badgeClass: 'bg-rose-500/15 border-rose-400/40 text-rose-300',
    iconName: 'flame',
  },
  {
    id: 'challenger_ace',
    label: 'Thách Đấu LMHT',
    desc: 'Danh hiệu cao thủ Liên Minh Huyền Thoại',
    badgeClass: 'bg-cyan-500/15 border-cyan-400/40 text-cyan-300',
    iconName: 'trophy',
  },
  {
    id: 'tft_tactician',
    label: 'Kỳ Thủ ĐTCL',
    desc: 'Bậc thầy chiến thuật Đấu Trường Chân Lý',
    badgeClass: 'bg-indigo-500/15 border-indigo-400/40 text-indigo-300',
    iconName: 'sparkles',
  },
  {
    id: 'five_star_legend',
    label: 'Huyền Thoại 5 Sao',
    desc: 'Uy tín hàng đầu, được khách hàng đánh giá cao',
    badgeClass: 'bg-yellow-500/15 border-yellow-400/40 text-yellow-300',
    iconName: 'award',
  },
  {
    id: 'lightning_booster',
    label: 'Tốc Độ Ánh Sáng',
    desc: 'Hoàn thành đơn hàng siêu tốc đúng tiến độ',
    badgeClass: 'bg-sky-500/15 border-sky-400/40 text-sky-300',
    iconName: 'zap',
  },
  {
    id: 'win_streak_king',
    label: 'Vua Chuỗi Thắng',
    desc: 'Tỷ lệ thắng ấn tượng qua từng chặng leo rank',
    badgeClass: 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300',
    iconName: 'shield',
  },
];

export const BOOSTER_TAGS: BoosterTagDef[] = [
  {
    id: 'carry_100',
    label: 'Gánh Team 100%',
    badgeClass: 'bg-amber-500/15 border-amber-500/35 text-amber-300',
    iconName: 'swords',
  },
  {
    id: 'speed_247',
    label: 'Siêu Tốc 24/7',
    badgeClass: 'bg-cyan-500/15 border-cyan-500/35 text-cyan-300',
    iconName: 'zap',
  },
  {
    id: 'duo_friendly',
    label: 'Duo Thân Thiện',
    badgeClass: 'bg-purple-500/15 border-purple-500/35 text-purple-300',
    iconName: 'sparkles',
  },
  {
    id: 'mvp_server',
    label: 'MVP Máy Chủ',
    badgeClass: 'bg-rose-500/15 border-rose-500/35 text-rose-300',
    iconName: 'flame',
  },
  {
    id: 'one_champ_pro',
    label: 'One-Champ Đỉnh Cao',
    badgeClass: 'bg-indigo-500/15 border-indigo-500/35 text-indigo-300',
    iconName: 'target',
  },
  {
    id: 'strict_security',
    label: 'Bảo Mật Tuyệt Đối',
    badgeClass: 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300',
    iconName: 'shield',
  },
  {
    id: 'night_owl',
    label: 'Cày Đêm Xuyên Màn',
    badgeClass: 'bg-sky-500/15 border-sky-500/35 text-sky-300',
    iconName: 'moon',
  },
  {
    id: 'clutch_master',
    label: 'Lật Kèo Đỉnh Cao',
    badgeClass: 'bg-orange-500/15 border-orange-500/35 text-orange-300',
    iconName: 'award',
  },
];

export function getAvatarFrame(frameId?: string): AvatarFrameDef {
  return AVATAR_FRAMES.find((f) => f.id === frameId) || AVATAR_FRAMES[0];
}

export function resolveBoosterTitleLabel(params: {
  equippedTitle?: string;
  mainGames?: string[];
  selectedGames?: string[];
}): BoosterTitleDef {
  const equipped = params.equippedTitle;
  if (equipped && equipped !== 'auto') {
    const found = BOOSTER_TITLES.find((t) => t.id === equipped);
    if (found) return found;
  }

  const rawGames = [
    ...(Array.isArray(params.selectedGames) ? params.selectedGames : []),
    ...(Array.isArray(params.mainGames) ? params.mainGames : []),
  ].map((g) => String(g || '').toUpperCase().trim());

  const primary = rawGames[0] || '';
  if (primary === 'AOV' || primary === 'LIENQUAN' || primary === 'LQM') {
    return BOOSTER_TITLES.find((t) => t.id === 'warlord_aov')!;
  }
  if (primary === 'VALORANT' || primary === 'VAL') {
    return BOOSTER_TITLES.find((t) => t.id === 'radiant_sharpshooter')!;
  }
  if (primary === 'TFT' || primary === 'DTCL') {
    return BOOSTER_TITLES.find((t) => t.id === 'tft_tactician')!;
  }
  if (primary === 'LOL' || primary === 'LMHT') {
    return BOOSTER_TITLES.find((t) => t.id === 'challenger_ace')!;
  }

  return {
    id: 'auto',
    label: 'Booster Chính Thức',
    desc: 'Booster đã xác minh trên hệ thống LeoRank',
    badgeClass: 'bg-cyan-500/15 border-cyan-500/35 text-cyan-300',
    iconName: 'shield',
  };
}

export function getEquippedTags(tagIds?: string[]): BoosterTagDef[] {
  if (!Array.isArray(tagIds)) return [];
  return tagIds
    .map((id) => BOOSTER_TAGS.find((t) => t.id === id))
    .filter((t): t is BoosterTagDef => Boolean(t))
    .slice(0, 2);
}
