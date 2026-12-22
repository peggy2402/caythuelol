// src/lib/games.ts

export type GameBadge = 'HOT' | 'Mới' | 'Phổ Biến' | 'Đề xuất' | 'Xu hướng';

export interface GameMetrics {
  totalOrders: number; // Tổng số đơn đã thực hiện
  recentOrders: number; // Số đơn đặt gần đây (7-30 ngày qua)
  activeBoosters: number; // Số lượng Booster đang sẵn sàng nhận kèo
  averageRating: number; // Điểm đánh giá trung bình (1.0 - 5.0)
  totalReviews: number; // Tổng lượt đánh giá từ khách hàng
  isNew?: boolean; // Đánh dấu game mới thêm
  createdAt?: string; // Ngày phát hành / ngày đưa lên hệ thống (ISO string)
}

export interface CalculatedBadgeResult {
  badge: GameBadge | null;
  reason: string;
  isAuto: boolean;
}

export interface GameDefinition {
  id: string;
  name: string;
  shortName: string;
  desc: string;
  iconName: string;
  gradient: string;
  accentColor: string;
  banner: string; // Fallback local image path (e.g. /images/games/lol-card.jpg)
  bannerUrl?: string; // Online image URL (CDN, Imgur, Cloudinary...)
  badge?: GameBadge; // Nhãn fallback hoặc gán thủ công: HOT, Mới, Phổ Biến, Đề xuất, Xu hướng
  badgeMode?: 'AUTO' | 'MANUAL'; // Chế độ tính nhãn: AUTO (tự động theo metrics) hoặc MANUAL (chỉ định cứng)
  metrics?: GameMetrics; // Số liệu thống kê vận hành thực tế
  active: boolean;
  standardRanks: string[];
  standardServers: { code: string; name: string }[];
  defaultServices: {
    slug: string;
    name: string;
    desc: string;
    iconName: string;
    pricingType: 'FIXED' | 'PER_UNIT' | 'TIER_MATRIX';
    defaultPrice: number;
    unitName?: string;
    depositPercent: number;
    requiredFields: string[];
  }[];
}

export interface BadgeResolveContext {
  maxOrders?: number;
}

/**
 * Thuật toán tính toán "Badge" tự động dựa trên chất lượng & số liệu thực tế nền tảng LEORANK:
 * - "HOT": Dẫn đầu đơn hàng toàn sàn (>= 2 đơn) hoặc đạt ngưỡng quy mô lớn (>= 20 đơn, >= 3 boosters, rating >= 4.7)
 * - "Đề xuất": Chất lượng cao (rating >= 4.8 và có đánh giá) hoặc đội ngũ Booster uy tín
 * - "Xu hướng": Có đơn phát sinh gần đây trong 30 ngày
 * - "Phổ Biến": Có đơn tích lũy hoặc >= 2 Booster sẵn sàng
 * - "Mới": Tựa game mới ra mắt / mới thêm vào sàn
 * - Chỉ giữ nhãn thủ công nếu Staff chủ động bật badgeMode === 'MANUAL'.
 */
export function resolveGameBadge(
  game: GameDefinition,
  context?: BadgeResolveContext,
): CalculatedBadgeResult {
  // 1. Nếu Staff chủ động chọn MANUAL Override
  if (game.badgeMode === 'MANUAL' && game.badge) {
    return {
      badge: game.badge,
      reason: 'Gán thủ công bởi Staff (Manual Override)',
      isAuto: false,
    };
  }

  const m = game.metrics;
  if (!m) {
    return {
      badge: null,
      reason: 'Chưa có số liệu thực tế',
      isAuto: true,
    };
  }

  const isNewlyAdded =
    m.isNew ||
    (m.createdAt && Date.now() - new Date(m.createdAt).getTime() < 45 * 24 * 60 * 60 * 1000);

  const maxOrders = Number(context?.maxOrders || 0);
  const isTopOrderedGame =
    maxOrders >= 2 && (m.totalOrders >= maxOrders || m.recentOrders >= maxOrders);

  // 2. "HOT": Đạt quy mô lớn HOẶC đang dẫn đầu đơn hàng thực tế trên sàn (>= 2 đơn)
  if (
    (m.totalOrders >= 20 && m.activeBoosters >= 3 && m.averageRating >= 4.7) ||
    (isTopOrderedGame && m.totalOrders >= 2)
  ) {
    const ratingPart = m.totalReviews > 0 ? ` • ${m.averageRating.toFixed(1)}★ (${m.totalReviews} đánh giá)` : '';
    return {
      badge: 'HOT',
      reason: `Dẫn đầu đơn thực tế (${m.totalOrders} đơn${m.activeBoosters > 0 ? ` • ${m.activeBoosters} boosters` : ''}${ratingPart})`,
      isAuto: true,
    };
  }

  // 3. "Đề xuất": Chất lượng cao (uy tín), tỉ lệ vote cao
  if (
    (m.averageRating >= 4.8 && m.totalReviews >= 1) ||
    (m.activeBoosters >= 2 && m.averageRating >= 4.7)
  ) {
    return {
      badge: 'Đề xuất',
      reason: `Chất lượng cao (${m.averageRating.toFixed(1)}★), ${m.totalReviews} lượt đánh giá uy tín`,
      isAuto: true,
    };
  }

  // 4. "Xu hướng": Có đơn phát sinh gần đây trong 30 ngày
  if (m.recentOrders >= 1) {
    return {
      badge: 'Xu hướng',
      reason: `Có ${m.recentOrders} đơn phát sinh trong 30 ngày qua`,
      isAuto: true,
    };
  }

  // 5. "Phổ Biến": Có đơn tích lũy hoặc nhiều Booster sẵn sàng
  if (m.totalOrders >= 1 || m.activeBoosters >= 2) {
    return {
      badge: 'Phổ Biến',
      reason:
        m.totalOrders >= 1
          ? `Đã có ${m.totalOrders} đơn đặt hàng`
          : `Có ${m.activeBoosters} Booster sẵn sàng nhận đơn`,
      isAuto: true,
    };
  }

  // 6. "Mới": Game mới ra mắt
  if (isNewlyAdded) {
    return {
      badge: 'Mới',
      reason: 'Tựa game mới đưa lên hệ thống LEORANK',
      isAuto: true,
    };
  }

  return {
    badge: null,
    reason: 'Chưa có đơn hàng hoặc số liệu nổi bật',
    isAuto: true,
  };
}

export function getMaxOrdersFromGames(games: GameDefinition[]): number {
  return games.reduce((max, g) => Math.max(max, g.metrics?.totalOrders || 0), 0);
}

export const GAMES_CATALOG: GameDefinition[] = [
  // 1. LEAGUE OF LEGENDS
  {
    id: 'lol',
    name: 'League of Legends',
    shortName: 'LMHT',
    desc: 'Dịch vụ leo rank, cày điểm LP Cao Thủ/Thách Đấu, chuỗi thăng hạng và phân hạng đầu mùa.',
    iconName: 'Swords',
    gradient: 'from-blue-600 to-cyan-600',
    accentColor: 'text-blue-400',
    banner: '/images/games/lol-card.jpg',
    badgeMode: 'AUTO',
    active: true,
    standardRanks: [
      'Iron',
      'Bronze',
      'Silver',
      'Gold',
      'Platinum',
      'Emerald',
      'Diamond',
      'Master',
      'Grandmaster',
      'Challenger',
    ],
    standardServers: [
      { code: 'VN', name: 'Việt Nam' },
      { code: 'KR', name: 'Hàn Quốc' },
      { code: 'JP', name: 'Nhật Bản' },
      { code: 'NA', name: 'Bắc Mỹ' },
      { code: 'EUW', name: 'Tây Âu' },
      { code: 'SEA', name: 'Đông Nam Á' },
    ],
    defaultServices: [],
  },

  // 2. TEAMFIGHT TACTICS
  {
    id: 'tft',
    name: 'Teamfight Tactics',
    shortName: 'ĐTCL',
    desc: 'Leo rank Đấu Trường Chân Lý, cày Top 4 bền vững, hướng dẫn giáo án meta chuyên sâu.',
    iconName: 'Gamepad2',
    gradient: 'from-amber-600 to-orange-600',
    accentColor: 'text-amber-400',
    banner: '/images/games/tft-card.jpg',
    badgeMode: 'AUTO',
    active: true,
    standardRanks: [
      'Iron',
      'Bronze',
      'Silver',
      'Gold',
      'Platinum',
      'Emerald',
      'Diamond',
      'Master',
      'Grandmaster',
      'Challenger',
    ],
    standardServers: [
      { code: 'VN', name: 'Việt Nam' },
      { code: 'KR', name: 'Hàn Quốc' },
      { code: 'NA', name: 'Bắc Mỹ' },
      { code: 'SEA', name: 'Đông Nam Á' },
    ],
    defaultServices: [],
  },

  // 3. VALORANT
  {
    id: 'valorant',
    name: 'Valorant',
    shortName: 'Valorant',
    desc: 'Cày Rank Valorant, Duo cùng Booster Immortal/Radiant, cày chuỗi thắng an toàn.',
    iconName: 'Crosshair',
    gradient: 'from-rose-600 to-red-600',
    accentColor: 'text-rose-400',
    banner: '/images/games/val-card.jpg',
    badgeMode: 'AUTO',
    active: true,
    standardRanks: [
      'Iron',
      'Bronze',
      'Silver',
      'Gold',
      'Platinum',
      'Diamond',
      'Ascendant',
      'Immortal',
      'Radiant',
    ],
    standardServers: [
      { code: 'AP', name: 'Châu Á - TBD (Việt Nam)' },
      { code: 'NA', name: 'Bắc Mỹ' },
      { code: 'EU', name: 'Châu Âu' },
    ],
    defaultServices: [],
  },

  // 4. COUNTER-STRIKE 2 (CS2)
  {
    id: 'cs2',
    name: 'Counter-Strike 2',
    shortName: 'CS2',
    desc: 'Cày Elo Premier Rating, nâng bậc xếp hạng Competitive và Faceit Level 10.',
    iconName: 'Crosshair',
    gradient: 'from-amber-500 to-yellow-600',
    accentColor: 'text-amber-400',
    banner: '/images/games/cs2-card.jpg',
    badgeMode: 'AUTO',
    active: true,
    standardRanks: [
      'Silver I - Elite',
      'Gold Nova I - Master',
      'Master Guardian',
      'DMG',
      'LE / LEM',
      'Supreme',
      'Global Elite',
      'Premier 15k - 30k+',
    ],
    standardServers: [
      { code: 'VN', name: 'Việt Nam / SEA' },
      { code: 'ASIA', name: 'Châu Á' },
      { code: 'EU', name: 'Châu Âu' },
    ],
    defaultServices: [],
  },

  // 5. DOTA 2
  {
    id: 'dota2',
    name: 'Dota 2',
    shortName: 'Dota 2',
    desc: 'Dịch vụ kéo rank MMR Dota 2 từ Herald đến Immortal, cày chuỗi thắng Calibration.',
    iconName: 'Swords',
    gradient: 'from-red-600 to-rose-700',
    accentColor: 'text-red-400',
    banner: '/images/games/dota2-card.jpg',
    active: true,
    standardRanks: [
      'Herald',
      'Guardian',
      'Crusader',
      'Archon',
      'Legend',
      'Ancient',
      'Divine',
      'Immortal',
    ],
    standardServers: [
      { code: 'SEA', name: 'Đông Nam Á (SEA)' },
      { code: 'JP', name: 'Nhật Bản' },
      { code: 'EU', name: 'Châu Âu' },
    ],
    defaultServices: [],
  },

  // 6. ARENA OF VALOR (LIÊN QUÂN MOBILE)
  {
    id: 'aov',
    name: 'Arena of Valor',
    shortName: 'Liên Quân',
    desc: 'Leo rank Cao Thủ, Chiến Tướng, cày chuỗi thắng và điểm chiến lực tướng.',
    iconName: 'Shield',
    gradient: 'from-amber-600 to-red-600',
    accentColor: 'text-amber-400',
    banner: '/images/games/aov-card.jpg',
    active: true,
    standardRanks: [
      'Đồng',
      'Bạc',
      'Vàng',
      'Bạch Kim',
      'Kim Cương',
      'Tinh Anh',
      'Cao Thủ',
      'Đại Cao Thủ',
      'Chiến Tướng',
      'Huyền Thoại',
    ],
    standardServers: [
      { code: 'VN', name: 'Mặt Trời (Việt Nam)' },
      { code: 'TH', name: 'Thái Lan' },
      { code: 'TW', name: 'Đài Loan' },
    ],
    defaultServices: [],
  },

  // 7. WILD RIFT (TỐC CHIẾN)
  {
    id: 'wildrift',
    name: 'Wild Rift',
    shortName: 'Tốc Chiến',
    desc: 'Dịch vụ leo rank Tốc Chiến từ Sắt đến Thách Đấu, Đại Cao Thủ trên Mobile.',
    iconName: 'Flame',
    gradient: 'from-cyan-600 to-blue-700',
    accentColor: 'text-cyan-400',
    banner: '/images/games/wildrift-card.jpg',
    active: true,
    standardRanks: [
      'Iron',
      'Bronze',
      'Silver',
      'Gold',
      'Platinum',
      'Emerald',
      'Diamond',
      'Master',
      'Grandmaster',
      'Challenger',
    ],
    standardServers: [
      { code: 'VN', name: 'Việt Nam' },
      { code: 'SEA', name: 'Đông Nam Á' },
    ],
    defaultServices: [],
  },

  // 8. VALORANT MOBILE
  {
    id: 'valmobile',
    name: 'Valorant Mobile',
    shortName: 'Val Mobile',
    desc: 'Dịch vụ leo rank Valorant Mobile, tối ưu chuỗi thắng và thử nghiệm sớm.',
    iconName: 'Crosshair',
    gradient: 'from-rose-500 to-orange-500',
    accentColor: 'text-rose-400',
    banner: '/images/games/valmobile-card.jpg',
    active: true,
    standardRanks: [
      'Iron',
      'Bronze',
      'Silver',
      'Gold',
      'Platinum',
      'Diamond',
      'Immortal',
    ],
    standardServers: [
      { code: 'ASIA', name: 'Châu Á' },
      { code: 'CN', name: 'Trung Quốc' },
    ],
    defaultServices: [],
  },

  // 9. DELTA FORCE
  {
    id: 'deltaforce',
    name: 'Delta Force',
    shortName: 'Delta Force',
    desc: 'Cày rank Warfare, Operation Hazard, nâng cấp vũ khí và kéo extraction an toàn.',
    iconName: 'Crosshair',
    gradient: 'from-emerald-600 to-teal-700',
    accentColor: 'text-emerald-400',
    banner: '/images/games/deltaforce-card.jpg',
    badgeMode: 'AUTO',
    active: true,
    standardRanks: [
      'Bronze',
      'Silver',
      'Gold',
      'Platinum',
      'Diamond',
      'Pinnacle',
    ],
    standardServers: [
      { code: 'ASIA', name: 'Châu Á (SEA)' },
      { code: 'GLOBAL', name: 'Toàn Cầu' },
    ],
    defaultServices: [],
  },

  // 10. MARVEL RIVALS
  {
    id: 'marvelrivals',
    name: 'Marvel Rivals',
    shortName: 'Marvel Rivals',
    desc: 'Leo rank Competitive Siêu Anh Hùng 6v6, kéo bậc Eternity và One Above All.',
    iconName: 'Zap',
    gradient: 'from-purple-600 to-pink-600',
    accentColor: 'text-purple-400',
    banner: '/images/games/marvelrivals-card.jpg',
    badgeMode: 'AUTO',
    active: true,
    standardRanks: [
      'Bronze',
      'Silver',
      'Gold',
      'Platinum',
      'Diamond',
      'Grandmaster',
      'Eternity',
      'One Above All',
    ],
    standardServers: [
      { code: 'ASIA', name: 'Châu Á' },
      { code: 'NA', name: 'Bắc Mỹ' },
      { code: 'EU', name: 'Châu Âu' },
    ],
    defaultServices: [],
  },

  // 11. PATH OF EXILE 2 (POE 2)
  {
    id: 'poe2',
    name: 'Path of Exile 2',
    shortName: 'POE 2',
    desc: 'Cày cấp cốt truyện Campaign, cày Maps Endgame, Farm Boss và build đồ tối thượng.',
    iconName: 'Shield',
    gradient: 'from-stone-700 to-amber-900',
    accentColor: 'text-amber-500',
    banner: '/images/games/poe2-card.jpg',
    badgeMode: 'AUTO',
    active: true,
    standardRanks: [
      'Act 1-6 Campaign',
      'White Maps',
      'Yellow Maps',
      'Red Maps (T16)',
      'Pinnacle Bosses',
    ],
    standardServers: [
      { code: 'SG', name: 'Singapore (SEA)' },
      { code: 'JP', name: 'Nhật Bản' },
      { code: 'US', name: 'Bắc Mỹ' },
    ],
    defaultServices: [],
  },

  // 12. FREE FIRE
  {
    id: 'freefire',
    name: 'Free Fire',
    shortName: 'Free Fire',
    desc: 'Cày Rank Tử Chiến (CS), Sinh Tồn (BR) lên Huyền Thoại và Thách Đấu.',
    iconName: 'Flame',
    gradient: 'from-amber-500 to-red-600',
    accentColor: 'text-amber-400',
    banner: '/images/games/freefire-card.jpg',
    active: true,
    standardRanks: [
      'Đồng',
      'Bạc',
      'Vàng',
      'Bạch Kim',
      'Kim Cương',
      'Huyền Thoại',
      'Thách Đấu',
    ],
    standardServers: [{ code: 'VN', name: 'Việt Nam' }],
    defaultServices: [],
  },

  // 13. PUBG MOBILE
  {
    id: 'pubgmobile',
    name: 'PUBG Mobile',
    shortName: 'PUBG Mobile',
    desc: 'Cày rank Chí Tôn (Conqueror), Vương Giả (Ace), KD cao và chuỗi Top 1 an toàn.',
    iconName: 'Crosshair',
    gradient: 'from-yellow-600 to-amber-700',
    accentColor: 'text-yellow-400',
    banner: '/images/games/pubgmobile-card.jpg',
    active: true,
    standardRanks: [
      'Đồng',
      'Bạc',
      'Vàng',
      'Bạch Kim',
      'Kim Cương',
      'Cao Thủ (Crown)',
      'Vương Giả (Ace)',
      'Chí Tôn (Conqueror)',
    ],
    standardServers: [
      { code: 'VN', name: 'VNG (Việt Nam)' },
      { code: 'ASIA', name: 'Châu Á' },
    ],
    defaultServices: [],
  },

  // 14. PUBG PC (BATTLEGROUNDS)
  {
    id: 'pubg',
    name: 'PUBG: BATTLEGROUNDS',
    shortName: 'PUBG PC',
    desc: 'Cày Ranked RP PUBG PC từ Bronze lên Master, Duo cùng pro player có mic call.',
    iconName: 'Crosshair',
    gradient: 'from-orange-600 to-amber-600',
    accentColor: 'text-orange-400',
    banner: '/images/games/pubg-card.jpg',
    active: true,
    standardRanks: [
      'Bronze',
      'Silver',
      'Gold',
      'Platinum',
      'Diamond',
      'Master',
    ],
    standardServers: [
      { code: 'SEA', name: 'Đông Nam Á (SEA)' },
      { code: 'KRJP', name: 'Hàn Quốc / Nhật Bản' },
    ],
    defaultServices: [],
  },

  // 15. CALL OF DUTY: MOBILE VN (CODM)
  {
    id: 'codm',
    name: 'Call of Duty: Mobile VN',
    shortName: 'CODM VN',
    desc: 'Cày Huyền Thoại MP & BR, mở camo Kim Cương/Damascus siêu tốc.',
    iconName: 'Crosshair',
    gradient: 'from-zinc-700 to-stone-900',
    accentColor: 'text-yellow-400',
    banner: '/images/games/codm-card.jpg',
    active: true,
    standardRanks: [
      'Tân Binh',
      'Tinh Anh',
      'Chuyên Nghiệp',
      'Bậc Thầy',
      'Đại Kiện Tướng',
      'Huyền Thoại (Legendary)',
    ],
    standardServers: [{ code: 'VN', name: 'VNG (Việt Nam)' }],
    defaultServices: [],
  },

  // 16. NARAKA: BLADEPOINT
  {
    id: 'naraka',
    name: 'NARAKA: BLADEPOINT',
    shortName: 'NARAKA',
    desc: 'Leo rank Asura, Unrivaled Asura, cày điểm chiến lực võ khí và tướng độc quyền.',
    iconName: 'Swords',
    gradient: 'from-red-700 to-amber-700',
    accentColor: 'text-red-400',
    banner: '/images/games/naraka-card.jpg',
    active: true,
    standardRanks: [
      'Bronze',
      'Silver',
      'Gold',
      'Platinum',
      'Solar',
      'Empyrean',
      'Astral',
      'Asura',
    ],
    standardServers: [
      { code: 'SEA', name: 'Đông Nam Á (SEA)' },
      { code: 'AS', name: 'Châu Á' },
    ],
    defaultServices: [],
  },

  // 17. TRUY KÍCH 2 (BATTLE TEAMS 2)
  {
    id: 'truykich2',
    name: 'Truy Kích 2',
    shortName: 'Truy Kích 2',
    desc: 'Cày rank Đặt Bom, Sinh Tồn, nâng cấp vũ khí và hoàn thành Battle Pass nhanh.',
    iconName: 'Crosshair',
    gradient: 'from-blue-700 to-indigo-800',
    accentColor: 'text-blue-400',
    banner: '/images/games/truykich2-card.jpg',
    active: true,
    standardRanks: [
      'Học Viên',
      'Binh Nhì',
      'Hạ Sĩ',
      'Trung Sĩ',
      'Thượng Sĩ',
      'Thiếu Úy',
      'Đại Úy',
      'Tướng Quân',
    ],
    standardServers: [{ code: 'VN', name: 'VTC (Việt Nam)' }],
    defaultServices: [],
  },

  // 18. OVERWATCH 2
  {
    id: 'overwatch2',
    name: 'Overwatch 2',
    shortName: 'Overwatch 2',
    desc: 'Dịch vụ leo rank Competitive 2.0 Overwatch từ Bronze lên Champion.',
    iconName: 'Zap',
    gradient: 'from-orange-500 to-sky-600',
    accentColor: 'text-orange-400',
    banner: '/images/games/overwatch2-card.jpg',
    active: true,
    standardRanks: [
      'Bronze',
      'Silver',
      'Gold',
      'Platinum',
      'Diamond',
      'Master',
      'Grandmaster',
      'Champion',
    ],
    standardServers: [
      { code: 'ASIA', name: 'Châu Á' },
      { code: 'AMERICAS', name: 'Châu Mỹ' },
      { code: 'EU', name: 'Châu Âu' },
    ],
    defaultServices: [],
  },
];

export const GAMES_CATALOG_STORAGE_KEY = 'leorank_staff_games_catalog';

/**
 * Lấy danh sách Game Catalog (hỗ trợ đọc từ localStorage / cache được cấu hình bởi Staff)
 * Fallback về GAMES_CATALOG mặc định nếu chưa có cấu hình tùy chỉnh
 */
export function getStoredGamesCatalog(): GameDefinition[] {
  if (typeof window === 'undefined') {
    return GAMES_CATALOG;
  }
  try {
    const raw = localStorage.getItem(GAMES_CATALOG_STORAGE_KEY);
    if (!raw) return GAMES_CATALOG;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      // Merge với GAMES_CATALOG để luôn đảm bảo có banner local chuẩn
      return GAMES_CATALOG.map((defaultGame) => {
        const stored = parsed.find((p: any) => p.id === defaultGame.id);
        if (!stored) return defaultGame;
        return {
          ...defaultGame,
          ...stored,
          banner: stored.banner || defaultGame.banner,
          bannerUrl: stored.bannerUrl || stored.banner || defaultGame.banner,
        };
      });
    }
  } catch {
    // Ignore storage parse error
  }
  return GAMES_CATALOG;
}

/**
 * Lưu danh sách Game Catalog tùy chỉnh vào localStorage
 */
export function saveStoredGamesCatalog(games: GameDefinition[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(GAMES_CATALOG_STORAGE_KEY, JSON.stringify(games));
    // Phát event cho các component cùng tab hoặc khác tab cập nhật
    window.dispatchEvent(new Event('games-catalog-updated'));
  } catch (err) {
    console.error('Failed to save games catalog:', err);
  }
}

/**
 * Khôi phục lại danh sách Game Catalog mặc định
 */
export function resetStoredGamesCatalog(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(GAMES_CATALOG_STORAGE_KEY);
    window.dispatchEvent(new Event('games-catalog-updated'));
  } catch (err) {
    console.error('Failed to reset games catalog:', err);
  }
}

/**
 * Tải danh sách Game Catalog kèm metrics thực tế từ Public API (/api/public/games-overview)
 * để mọi trang công khai (Trang chủ, /services) hiển thị Badge 100% Data-Driven.
 */
export async function fetchPublicGamesCatalog(): Promise<GameDefinition[]> {
  const baseCatalog = getStoredGamesCatalog();
  if (typeof window === 'undefined') return baseCatalog;

  try {
    const res = await fetch('/api/games-overview', { cache: 'no-store' });
    if (!res.ok) return baseCatalog;
    const data = await res.json();
    const metricsMap: Record<string, GameMetrics> = data?.metrics || {};
    const overrides: any[] = Array.isArray(data?.catalogOverrides) ? data.catalogOverrides : [];

    // Gộp theo thứ tự override của Admin (nếu có), sau đó bổ sung game mới trong GAMES_CATALOG
    const overrideMap = new Map(overrides.map((o) => [String(o.id).toLowerCase(), o]));
    const orderedIds = [
      ...overrides.map((o) => String(o.id).toLowerCase()),
      ...GAMES_CATALOG.map((g) => g.id.toLowerCase()).filter((id) => !overrideMap.has(id)),
    ];

    const merged: GameDefinition[] = [];
    for (const id of orderedIds) {
      const def = GAMES_CATALOG.find((g) => g.id.toLowerCase() === id);
      if (!def) continue;
      const ov = overrideMap.get(id);
      const keys = [def.id, def.shortName].filter(Boolean).map((k) => String(k).toUpperCase());
      const dbKey = keys.find((k) => metricsMap[k] !== undefined);
      const m = dbKey
        ? {
            totalOrders: metricsMap[dbKey].totalOrders || 0,
            recentOrders: metricsMap[dbKey].recentOrders || 0,
            activeBoosters: metricsMap[dbKey].activeBoosters || 0,
            averageRating: metricsMap[dbKey].averageRating || 0,
            totalReviews: metricsMap[dbKey].totalReviews || 0,
            isNew: Boolean(ov?.isNew),
          }
        : {
            totalOrders: 0,
            recentOrders: 0,
            activeBoosters: 0,
            averageRating: 0,
            totalReviews: 0,
            isNew: Boolean(ov?.isNew),
          };

      merged.push({
        ...def,
        ...(ov?.name ? { name: ov.name } : {}),
        ...(ov?.shortName ? { shortName: ov.shortName } : {}),
        ...(ov?.desc ? { desc: ov.desc } : {}),
        ...(ov?.bannerUrl ? { bannerUrl: ov.bannerUrl } : {}),
        ...(ov?.banner ? { banner: ov.banner } : {}),
        active: ov ? ov.active !== false : def.active,
        badgeMode: ov?.badgeMode === 'MANUAL' && ov?.badge ? 'MANUAL' : 'AUTO',
        badge: ov?.badgeMode === 'MANUAL' ? ov?.badge : undefined,
        metrics: m,
      });
    }
    return merged.length > 0 ? merged : baseCatalog;
  } catch {
    return baseCatalog;
  }
}

export const GAME_ALIASES: Record<string, string> = {
  // Valorant
  val: 'valorant',
  vlt: 'valorant',
  valorant: 'valorant',
  valmobile: 'valmobile',
  valorantmobile: 'valmobile',
  // League of Legends
  lol: 'lol',
  lmht: 'lol',
  league: 'lol',
  leagueoflegends: 'lol',
  // Teamfight Tactics
  tft: 'tft',
  dtcl: 'tft',
  dautruongchanly: 'tft',
  // Counter-Strike 2
  cs: 'cs2',
  csgo: 'cs2',
  cs2: 'cs2',
  // Dota 2
  dota: 'dota2',
  dota2: 'dota2',
  // Arena of Valor / Lien Quan
  aov: 'aov',
  lienquan: 'aov',
  lqm: 'aov',
  // Wild Rift
  wildrift: 'wildrift',
  tocchien: 'wildrift',
  wr: 'wildrift',
  // FC Online
  fco: 'fco',
  fconline: 'fco',
  fifa: 'fco',
  fifaonline4: 'fco',
  fo4: 'fco',
  // Apex Legends
  apex: 'apex',
  apexlegends: 'apex',
  // Overwatch 2
  ow: 'overwatch2',
  ow2: 'overwatch2',
  overwatch: 'overwatch2',
  overwatch2: 'overwatch2',
  // Naraka
  naraka: 'naraka',
  bladepoint: 'naraka',
  // PUBG
  pubg: 'pubg',
  pubgpc: 'pubg',
  pubgm: 'pubgm',
  pubgmobile: 'pubgm',
  // Free Fire
  ff: 'freefire',
  freefire: 'freefire',
  // Call of Duty Mobile
  codm: 'codm',
  codmobile: 'codm',
  callofduty: 'codm',
  // POE 2
  poe2: 'poe2',
  poe: 'poe2',
  // Delta Force
  deltaforce: 'deltaforce',
  df: 'deltaforce',
  // Marvel Rivals
  marvelrivals: 'marvelrivals',
  marvel: 'marvelrivals',
  // Truy Kich 2
  truykich2: 'truykich2',
  truykich: 'truykich2',
};

export function getGameById(gameId: string): GameDefinition | undefined {
  if (!gameId) return undefined;
  const raw = gameId.trim().toLowerCase();
  const resolvedId = GAME_ALIASES[raw] || raw;

  const catalog = typeof window !== 'undefined' ? getStoredGamesCatalog() : GAMES_CATALOG;
  return (
    catalog.find(
      (g) =>
        g.id.toLowerCase() === resolvedId ||
        g.id.toLowerCase() === raw ||
        g.shortName.toLowerCase() === raw ||
        g.shortName.toLowerCase() === resolvedId
    ) ||
    GAMES_CATALOG.find(
      (g) =>
        g.id.toLowerCase() === resolvedId ||
        g.id.toLowerCase() === raw ||
        g.shortName.toLowerCase() === raw ||
        g.shortName.toLowerCase() === resolvedId
    )
  );
}

import type { CustomServiceConfig } from './service-slug';

export interface ServiceTemplate {
  slug: string;
  serviceType?: string;
  name: string;
  desc: string;
  pricingType: 'FIXED' | 'PER_UNIT' | 'TIER_MATRIX' | 'TIER_PER_POINT';
  defaultPrice: number;
  unitName?: string;
  depositPercent: number;
  iconName: string;
  requiresRankSteps?: boolean;
  tierRates?: Record<string, number>;
  customConfig?: CustomServiceConfig;
}

export interface MasteryStep {
  id: string;
  from: number;
  to: number;
  label: string;
  pointsReq: string;
  marksReq: string;
  defaultPrice: number;
}

export const LOL_MASTERY_STEPS: MasteryStep[] = [
  { id: 'm1_2', from: 1, to: 2, label: 'Cấp 1 ➔ Cấp 2', pointsReq: '1.800 Điểm', marksReq: 'Không có', defaultPrice: 20000 },
  { id: 'm2_3', from: 2, to: 3, label: 'Cấp 2 ➔ Cấp 3', pointsReq: '4.200 Điểm', marksReq: 'Không có', defaultPrice: 30000 },
  { id: 'm3_4', from: 3, to: 4, label: 'Cấp 3 ➔ Cấp 4', pointsReq: '6.600 Điểm', marksReq: 'Không có', defaultPrice: 40000 },
  { id: 'm4_5', from: 4, to: 5, label: 'Cấp 4 ➔ Cấp 5', pointsReq: '9.000 Điểm', marksReq: '1 Dấu Ấn', defaultPrice: 50000 },
  { id: 'm5_6', from: 5, to: 6, label: 'Cấp 5 ➔ Cấp 6', pointsReq: '10.000 Điểm', marksReq: '1 Dấu Ấn', defaultPrice: 60000 },
  { id: 'm6_7', from: 6, to: 7, label: 'Cấp 6 ➔ Cấp 7', pointsReq: '11.000 Điểm', marksReq: '1 Dấu Ấn', defaultPrice: 70000 },
  { id: 'm7_8', from: 7, to: 8, label: 'Cấp 7 ➔ Cấp 8', pointsReq: '11.000 Điểm', marksReq: '1 Dấu Ấn', defaultPrice: 80000 },
  { id: 'm8_9', from: 8, to: 9, label: 'Cấp 8 ➔ Cấp 9', pointsReq: '11.000 Điểm', marksReq: '1 Dấu Ấn', defaultPrice: 90000 },
  { id: 'm9_10', from: 9, to: 10, label: 'Cấp 9 ➔ Cấp 10+ (Danh Hiệu)', pointsReq: '11.000 Điểm', marksReq: '2 Dấu Ấn', defaultPrice: 120000 },
];

export interface PromotionTierItem {
  id: string;
  fromTier: string;
  fromDivision: string;
  fromLabel: string;
  toTier: string;
  toDivision: string;
  toLabel: string;
  icon: string;
  targetIcon: string;
  defaultPrice: number;
}

export const LOL_PROMOTION_SERIES: PromotionTierItem[] = [
  {
    id: 'promo_iron_1',
    fromTier: 'IRON',
    fromDivision: 'I',
    fromLabel: 'Sắt I',
    toTier: 'BRONZE',
    toDivision: 'IV',
    toLabel: 'Đồng IV',
    icon: '/images/ranks/iron.png',
    targetIcon: '/images/ranks/bronze.png',
    defaultPrice: 40000,
  },
  {
    id: 'promo_bronze_1',
    fromTier: 'BRONZE',
    fromDivision: 'I',
    fromLabel: 'Đồng I',
    toTier: 'SILVER',
    toDivision: 'IV',
    toLabel: 'Bạc IV',
    icon: '/images/ranks/bronze.png',
    targetIcon: '/images/ranks/silver.png',
    defaultPrice: 50000,
  },
  {
    id: 'promo_silver_1',
    fromTier: 'SILVER',
    fromDivision: 'I',
    fromLabel: 'Bạc I',
    toTier: 'GOLD',
    toDivision: 'IV',
    toLabel: 'Vàng IV',
    icon: '/images/ranks/silver.png',
    targetIcon: '/images/ranks/gold.png',
    defaultPrice: 60000,
  },
  {
    id: 'promo_gold_1',
    fromTier: 'GOLD',
    fromDivision: 'I',
    fromLabel: 'Vàng I',
    toTier: 'PLATINUM',
    toDivision: 'IV',
    toLabel: 'Bạch Kim IV',
    icon: '/images/ranks/gold.png',
    targetIcon: '/images/ranks/platinum.png',
    defaultPrice: 80000,
  },
  {
    id: 'promo_platinum_1',
    fromTier: 'PLATINUM',
    fromDivision: 'I',
    fromLabel: 'Bạch Kim I',
    toTier: 'EMERALD',
    toDivision: 'IV',
    toLabel: 'Lục Bảo IV',
    icon: '/images/ranks/platinum.png',
    targetIcon: '/images/ranks/emerald.png',
    defaultPrice: 110000,
  },
  {
    id: 'promo_emerald_1',
    fromTier: 'EMERALD',
    fromDivision: 'I',
    fromLabel: 'Lục Bảo I',
    toTier: 'DIAMOND',
    toDivision: 'IV',
    toLabel: 'Kim Cương IV',
    icon: '/images/ranks/emerald.png',
    targetIcon: '/images/ranks/diamond.png',
    defaultPrice: 150000,
  },
  {
    id: 'promo_diamond_1',
    fromTier: 'DIAMOND',
    fromDivision: 'I',
    fromLabel: 'Kim Cương I',
    toTier: 'MASTER',
    toDivision: '',
    toLabel: 'Cao Thủ',
    icon: '/images/ranks/diamond.png',
    targetIcon: '/images/ranks/master.png',
    defaultPrice: 220000,
  },
];

export interface PlacementTierItem {
  id: string; // 'IRON', 'BRONZE', 'SILVER', 'GOLD', 'PLATINUM', 'EMERALD', 'DIAMOND', 'MASTER'
  name: string; // 'Sắt', 'Đồng', 'Bạc', 'Vàng', 'Bạch Kim', 'Lục Bảo', 'Kim Cương', 'Cao Thủ'
  icon: string;
  defaultPrice: number;
  multiplier: number;
}

export const LOL_PLACEMENT_TIERS: PlacementTierItem[] = [
  {
    id: 'UNRANKED',
    name: 'Chưa có Rank (Acc mới)',
    icon: '',
    defaultPrice: 30000,
    multiplier: 1.0,
  },
  {
    id: 'IRON',
    name: 'Sắt',
    icon: '/images/ranks/iron.png',
    defaultPrice: 30000,
    multiplier: 1.0,
  },
  {
    id: 'BRONZE',
    name: 'Đồng',
    icon: '/images/ranks/bronze.png',
    defaultPrice: 30000,
    multiplier: 1.0,
  },
  {
    id: 'SILVER',
    name: 'Bạc',
    icon: '/images/ranks/silver.png',
    defaultPrice: 32000,
    multiplier: 1.05,
  },
  {
    id: 'GOLD',
    name: 'Vàng',
    icon: '/images/ranks/gold.png',
    defaultPrice: 35000,
    multiplier: 1.15,
  },
  {
    id: 'PLATINUM',
    name: 'Bạch Kim',
    icon: '/images/ranks/platinum.png',
    defaultPrice: 40000,
    multiplier: 1.3,
  },
  {
    id: 'EMERALD',
    name: 'Lục Bảo',
    icon: '/images/ranks/emerald.png',
    defaultPrice: 45000,
    multiplier: 1.5,
  },
  {
    id: 'DIAMOND',
    name: 'Kim Cương',
    icon: '/images/ranks/diamond.png',
    defaultPrice: 55000,
    multiplier: 1.8,
  },
  {
    id: 'MASTER',
    name: 'Cao Thủ',
    icon: '/images/ranks/master.png',
    defaultPrice: 70000,
    multiplier: 2.2,
  },
];

export const VALORANT_PLACEMENT_TIERS: PlacementTierItem[] = [
  {
    id: 'UNRANKED',
    name: 'Unrated (Acc mới Lv.20)',
    icon: '',
    defaultPrice: 35000,
    multiplier: 1.0,
  },
  {
    id: 'IRON',
    name: 'Iron',
    icon: '/images/valorant/Iron_1_Rank.png',
    defaultPrice: 35000,
    multiplier: 1.0,
  },
  {
    id: 'BRONZE',
    name: 'Bronze',
    icon: '/images/valorant/Bronze_1_Rank.png',
    defaultPrice: 35000,
    multiplier: 1.0,
  },
  {
    id: 'SILVER',
    name: 'Silver',
    icon: '/images/valorant/Silver_1_Rank.png',
    defaultPrice: 40000,
    multiplier: 1.1,
  },
  {
    id: 'GOLD',
    name: 'Gold',
    icon: '/images/valorant/Gold_1_Rank.png',
    defaultPrice: 45000,
    multiplier: 1.25,
  },
  {
    id: 'PLATINUM',
    name: 'Platinum',
    icon: '/images/valorant/Platinum_1_Rank.png',
    defaultPrice: 55000,
    multiplier: 1.45,
  },
  {
    id: 'DIAMOND',
    name: 'Diamond',
    icon: '/images/valorant/Diamond_1_Rank.png',
    defaultPrice: 70000,
    multiplier: 1.8,
  },
  {
    id: 'ASCENDANT',
    name: 'Ascendant',
    icon: '/images/valorant/Ascendant_1_Rank.png',
    defaultPrice: 90000,
    multiplier: 2.2,
  },
  {
    id: 'IMMORTAL',
    name: 'Immortal',
    icon: '/images/valorant/Immortal_1_Rank.png',
    defaultPrice: 120000,
    multiplier: 2.8,
  },
];

export function getPlacementTiers(gameCode?: string): PlacementTierItem[] {
  const code = (gameCode || 'LOL').toUpperCase();
  if (code.includes('VAL')) return VALORANT_PLACEMENT_TIERS;
  return LOL_PLACEMENT_TIERS;
}

export const STANDARD_SERVICE_TEMPLATES: Record<string, ServiceTemplate[]> = {
  LOL: [
    {
      slug: 'rank-boost',
      name: 'Cày Rank / Elo Siêu Tốc',
      desc: 'Leo rank bước nhảy từ Sắt IV đến Cao Thủ với tỷ lệ thắng cao và hoàn thành nhanh chóng.',
      pricingType: 'TIER_MATRIX',
      defaultPrice: 0,
      depositPercent: 100,
      iconName: 'Trophy',
    },
    {
      slug: 'net-wins',
      name: 'Cày Trận Thắng & LP Cao Thủ',
      desc: 'Đảm bảo số trận thắng ròng hoặc cày điểm LP Cao Thủ/Thách Đấu tính theo điểm.',
      pricingType: 'PER_UNIT',
      defaultPrice: 1500,
      unitName: 'Điểm LP',
      depositPercent: 30,
      iconName: 'TrendingUp',
    },
    {
      slug: 'matches',
      name: 'Cày Theo Số Trận Thắng',
      desc: 'Cam kết hoàn thành đủ số trận Thắng theo yêu cầu — phát sinh trận thua sẽ được Booster đánh bù miễn phí.',
      pricingType: 'PER_UNIT',
      defaultPrice: 35000,
      unitName: 'Trận thắng',
      depositPercent: 100,
      iconName: 'Gamepad2',
    },
    {
      slug: 'placements',
      name: 'Phân Hạng Đầu Mùa (Tối đa 5 Trận)',
      desc: 'Đảm bảo kết quả các trận phân hạng mở màn mùa giải thuận lợi nhất (Tối đa 5 trận).',
      pricingType: 'PER_UNIT',
      defaultPrice: 30000,
      unitName: 'Trận',
      depositPercent: 100,
      iconName: 'Medal',
    },
    {
      slug: 'promotion',
      name: 'Chuỗi Thăng Hạng',
      desc: 'Vượt chuỗi thăng hạng từ Bậc I lên Bậc tiếp theo an toàn, tỷ lệ thắng cao.',
      pricingType: 'TIER_MATRIX',
      defaultPrice: 80000,
      depositPercent: 100,
      iconName: 'Zap',
    },
    {
      slug: 'leveling',
      name: 'Cày Cấp Độ 1-30',
      desc: 'Cày cấp tài khoản theo số cấp độ mong muốn (Từ cấp này sang cấp khác), tối đa Tinh Hoa Lam.',
      pricingType: 'PER_UNIT',
      defaultPrice: 10000,
      unitName: 'Cấp độ',
      depositPercent: 100,
      iconName: 'Users',
    },
    {
      slug: 'coaching',
      name: 'Huấn Luyện Coaching',
      desc: 'Dạy kèm 1-1, phân tích replay, hướng dẫn meta và nâng cao kỹ năng tư duy.',
      pricingType: 'PER_UNIT',
      defaultPrice: 100000,
      unitName: 'Giờ',
      depositPercent: 100,
      iconName: 'Target',
    },
    {
      slug: 'mastery',
      name: 'Cày Thông Thạo Tướng (Cấp 1-10+)',
      desc: 'Cày điểm thông thạo & dấu ấn nâng cấp từ Cấp 1 đến Cấp 10+ mở khóa vĩnh viễn Danh hiệu tướng.',
      pricingType: 'PER_UNIT',
      defaultPrice: 50000,
      unitName: 'Cấp thông thạo',
      depositPercent: 100,
      iconName: 'Swords',
    },
    {
      slug: 'keo-rank',
      serviceType: 'keo-rank',
      name: 'Kéo Rank (Chơi Cùng Không Cần Mật Khẩu)',
      desc: 'Chơi cùng Booster theo Số trận hoặc theo Giờ (tối đa 24h) — chỉ cần điền Ingame & Check Rank, không cần giao mật khẩu.',
      pricingType: 'PER_UNIT',
      defaultPrice: 10000,
      unitName: 'Trận',
      depositPercent: 100,
      iconName: 'Users',
      customConfig: {
        playMode: 'DUO_INGAME',
        unitKind: 'MATCH',
        pricePerMatch: 10000,
        pricePerHour: 25000,
        minQuantity: 1,
        maxQuantity: 30,
        requireChampionSelect: false,
        allowDiscordOptional: true,
        showQueueType: true,
        allowSchedule: true,
      },
    },
  ],
  VALORANT: [
    {
      slug: 'rank-boost',
      name: 'Cày Rank Valorant (Iron ➔ Radiant)',
      desc: 'Leo rank từ Iron đến Radiant với aim sắc bén, tỷ lệ thắng cao và hoàn thành siêu tốc.',
      pricingType: 'TIER_MATRIX',
      defaultPrice: 0,
      depositPercent: 100,
      iconName: 'Trophy',
    },
    {
      slug: 'net-wins',
      name: 'Cày Điểm RR (Immortal / Radiant)',
      desc: 'Cày điểm xếp hạng Rank Rating (RR) bậc Immortal và Radiant theo điểm số hoặc chuỗi trận.',
      pricingType: 'TIER_PER_POINT',
      defaultPrice: 5000,
      unitName: 'Điểm RR',
      depositPercent: 40,
      iconName: 'TrendingUp',
    },
    {
      slug: 'matches',
      name: 'Cày Theo Số Trận Thắng',
      desc: 'Cam kết hoàn thành đủ số trận Thắng theo yêu cầu — phát sinh trận thua sẽ được Booster đánh bù miễn phí.',
      pricingType: 'PER_UNIT',
      defaultPrice: 35000,
      unitName: 'Trận thắng',
      depositPercent: 100,
      iconName: 'Gamepad2',
    },
    {
      slug: 'placements',
      name: 'Phân Hạng Valorant (Tối đa 5 Trận)',
      desc: 'Đảm bảo kết quả các trận phân hạng đạt Rank khởi đầu cao nhất trong Episode/Act mới (Tối đa 5 trận).',
      pricingType: 'PER_UNIT',
      defaultPrice: 35000,
      unitName: 'Trận',
      depositPercent: 100,
      iconName: 'Medal',
    },
    {
      slug: 'leveling',
      name: 'Cày Cấp 20 Mở Khóa Đấu Xếp Hạng',
      desc: 'Cày cấp tài khoản lên Level 20 để mở khóa chế độ Competitive (Đấu Xếp Hạng) nhanh chóng.',
      pricingType: 'PER_UNIT',
      defaultPrice: 15000,
      unitName: 'Cấp độ',
      depositPercent: 100,
      iconName: 'Users',
    },
    {
      slug: 'coaching',
      name: 'Huấn Luyện Coaching 1-1 (Aim & Lineup)',
      desc: 'Hướng dẫn kê tâm, setup góc bắn, lineup kỹ năng và đọc map cùng Booster Radiant.',
      pricingType: 'PER_UNIT',
      defaultPrice: 120000,
      unitName: 'Giờ',
      depositPercent: 100,
      iconName: 'Target',
    },
    {
      slug: 'battle-pass',
      name: 'Cày Battle Pass / Hợp Đồng Đặc Vụ',
      desc: 'Cầm acc cày XP hoàn thành Battle Pass (Cấp 1–50) hoặc mở khóa Đặc vụ / phụ kiện Agent Gear — thanh toán trọn gói.',
      pricingType: 'FIXED',
      defaultPrice: 140000,
      depositPercent: 100,
      iconName: 'Zap',
    },
    {
      slug: 'keo-rank',
      serviceType: 'keo-rank',
      name: 'Kéo Rank Valorant (Chơi Cùng Không Cần Mật Khẩu)',
      desc: 'Chơi cùng Booster theo Số trận hoặc theo Giờ (tối đa 24h) — chỉ cần điền Riot ID & Check Rank, không cần giao mật khẩu.',
      pricingType: 'PER_UNIT',
      defaultPrice: 15000,
      unitName: 'Trận',
      depositPercent: 100,
      iconName: 'Users',
      customConfig: {
        playMode: 'DUO_INGAME',
        unitKind: 'MATCH',
        pricePerMatch: 15000,
        pricePerHour: 35000,
        minQuantity: 1,
        maxQuantity: 30,
        requireChampionSelect: false,
        allowDiscordOptional: true,
        showQueueType: true,
        allowSchedule: true,
      },
    },
  ],
  TFT: [
    {
      slug: 'rank-boost',
      name: 'Cày Rank ĐTCL (Sắt ➔ Thách Đấu)',
      desc: 'Leo rank cờ ĐTCL chuẩn meta, tối ưu kinh tế và bài đấu lên Thách Đấu.',
      pricingType: 'TIER_MATRIX',
      defaultPrice: 0,
      depositPercent: 100,
      iconName: 'Trophy',
    },
    {
      slug: 'net-wins',
      name: 'Cày Top 1-4 & LP Thách Đấu',
      desc: 'Đảm bảo tỷ lệ vào Top 4 và cày điểm LP bậc Cao Thủ / Thách Đấu ĐTCL.',
      pricingType: 'PER_UNIT',
      defaultPrice: 2000,
      unitName: 'Điểm LP',
      depositPercent: 30,
      iconName: 'TrendingUp',
    },
    {
      slug: 'placements',
      name: 'Phân Hạng Đầu Mùa ĐTCL (5 Trận)',
      desc: 'Bắn chuỗi phân hạng khởi đầu mùa giải đạt vị trí cao nhất.',
      pricingType: 'FIXED',
      defaultPrice: 140000,
      depositPercent: 100,
      iconName: 'Medal',
    },
    {
      slug: 'coaching',
      name: 'Huấn Luyện Xoay Bài & Eco 1-1',
      desc: 'Kèm 1-1 trực tiếp trong trận, hướng dẫn quản lý vàng, xoay bài linh hoạt theo roll.',
      pricingType: 'PER_UNIT',
      defaultPrice: 100000,
      unitName: 'Giờ học',
      depositPercent: 50,
      iconName: 'Target',
    },
  ],
  CS2: [
    {
      slug: 'rank-boost',
      name: 'Cày Điểm CS Rating Premier',
      desc: 'Tăng điểm CS Rating từ 5.000 đến 25.000+ điểm Premier chuyên nghiệp.',
      pricingType: 'PER_UNIT',
      defaultPrice: 25000,
      unitName: '1.000 Điểm',
      depositPercent: 30,
      iconName: 'TrendingUp',
    },
    {
      slug: 'net-wins',
      name: 'Cày Thắng Trận Competitive',
      desc: 'Cày số trận thắng đảm bảo từng bản đồ (Dust II, Mirage, Inferno...).',
      pricingType: 'PER_UNIT',
      defaultPrice: 35000,
      unitName: 'Trận thắng',
      depositPercent: 50,
      iconName: 'Trophy',
    },
    {
      slug: 'placements',
      name: 'Bắn 10 Trận Mở Xếp Hạng Premier',
      desc: 'Đảm bảo 10 trận thắng đầu tiên để mở mốc xếp hạng CS Rating cao nhất.',
      pricingType: 'FIXED',
      defaultPrice: 200000,
      depositPercent: 100,
      iconName: 'Medal',
    },
    {
      slug: 'coaching',
      name: 'Huấn Luyện Aim & Nades 1-1',
      desc: 'Dạy line-up smoke, flash, molly và chỉnh crosshair placement.',
      pricingType: 'PER_UNIT',
      defaultPrice: 120000,
      unitName: 'Giờ học',
      depositPercent: 50,
      iconName: 'Target',
    },
  ],
  DOTA2: [
    {
      slug: 'rank-boost',
      name: 'Cày Điểm MMR Dota 2',
      desc: 'Leo điểm MMR từ Herald đến Immortal cùng Booster top bảng xếp hạng.',
      pricingType: 'PER_UNIT',
      defaultPrice: 30000,
      unitName: '100 MMR',
      depositPercent: 40,
      iconName: 'TrendingUp',
    },
    {
      slug: 'net-wins',
      name: 'Cày Trận Thắng Dota 2',
      desc: 'Đảm bảo thắng ròng các trận đấu xếp hạng.',
      pricingType: 'PER_UNIT',
      defaultPrice: 40000,
      unitName: 'Trận thắng',
      depositPercent: 50,
      iconName: 'Trophy',
    },
    {
      slug: 'placements',
      name: 'Phân Hạng Calibration (10 Trận)',
      desc: 'Phân hạng điểm khởi đầu mùa giải cao nhất có thể.',
      pricingType: 'FIXED',
      defaultPrice: 220000,
      depositPercent: 100,
      iconName: 'Medal',
    },
    {
      slug: 'coaching',
      name: 'Coaching 1-1 Dota 2',
      desc: 'Phân tích replay, kiểm soát laning phase, macro game.',
      pricingType: 'PER_UNIT',
      defaultPrice: 120000,
      unitName: 'Giờ học',
      depositPercent: 50,
      iconName: 'Target',
    },
  ],
  OVERWATCH2: [
    {
      slug: 'rank-boost',
      name: 'Cày Rank Overwatch 2 (Bronze ➔ Grandmaster)',
      desc: 'Leo rank theo bậc từ Bronze đến Grandmaster / Top 500.',
      pricingType: 'TIER_MATRIX',
      defaultPrice: 0,
      depositPercent: 100,
      iconName: 'Trophy',
    },
    {
      slug: 'net-wins',
      name: 'Cày Trận Thắng Overwatch 2',
      desc: 'Đảm bảo chuỗi trận thắng ròng các vị trí Tank / Damage / Support.',
      pricingType: 'PER_UNIT',
      defaultPrice: 35000,
      unitName: 'Trận thắng',
      depositPercent: 50,
      iconName: 'TrendingUp',
    },
    {
      slug: 'placements',
      name: 'Phân Hạng Mùa Giải (5 Trận)',
      desc: 'Đảm bảo kết quả 5 trận phân hạng cao nhất.',
      pricingType: 'FIXED',
      defaultPrice: 180000,
      depositPercent: 100,
      iconName: 'Medal',
    },
    {
      slug: 'coaching',
      name: 'Huấn Luyện Coaching 1-1',
      desc: 'Hướng dẫn định vị trí, phối hợp combo chiêu cuối và aim.',
      pricingType: 'PER_UNIT',
      defaultPrice: 120000,
      unitName: 'Giờ học',
      depositPercent: 50,
      iconName: 'Target',
    },
  ],
  AOV: [
    {
      slug: 'rank-boost',
      serviceType: 'rank-boost',
      name: 'Cày Rank Liên Quân (Theo Bậc)',
      desc: 'Leo rank từ Đồng đến Cao Thủ (25k–160k/bậc) & tùy chỉnh từ Cao Thủ lên Đại Cao Thủ, Chiến Tướng, Huyền Thoại.',
      pricingType: 'TIER_MATRIX',
      defaultPrice: 0,
      depositPercent: 100,
      iconName: 'Trophy',
      requiresRankSteps: true,
    },
    {
      slug: 'net-wins',
      serviceType: 'net-wins',
      name: 'Cày Theo Số Sao (Đồng ➔ Chiến Tướng 99★+)',
      desc: 'Tính tiền theo từng Sao (5k–30k+/sao) từ Đồng–Kim Cương, Tinh Anh, Cao Thủ, Đại Cao Thủ đến Chiến Tướng.',
      pricingType: 'TIER_PER_POINT',
      defaultPrice: 5000,
      unitName: 'Sao',
      depositPercent: 40,
      iconName: 'Flame',
      tierRates: {
        bronze_diamond: 5000,
        diamond_veteran: 6000,
        veteran_master: 10000,
        master_0_19: 13000,
        gm_20_49: 20000,
        conqueror_50_99: 30000,
        legend_100_plus: 45000,
      },
    },
    {
      slug: 'matches',
      name: 'Cày Theo Số Trận Thắng Liên Quân',
      desc: 'Cam kết hoàn thành đủ số trận Thắng xếp hạng / đấu thường — nếu thua Booster sẽ đánh bù miễn phí.',
      pricingType: 'PER_UNIT',
      defaultPrice: 15000,
      unitName: 'Trận thắng',
      depositPercent: 100,
      iconName: 'Gamepad2',
    },
    {
      slug: 'slot-cam-acc',
      serviceType: 'slot-cam-acc',
      name: 'Slot Cầm Acc (Theo Giờ / Trận)',
      desc: 'Booster trực tiếp cầm acc khách leo rank hoặc đánh thường, tính phí linh hoạt theo Giờ (tối đa 24h) hoặc Số trận.',
      pricingType: 'PER_UNIT',
      defaultPrice: 15000,
      unitName: 'Trận',
      depositPercent: 100,
      iconName: 'Shield',
      customConfig: {
        playMode: 'ACCOUNT_SHARE',
        unitKind: 'MATCH',
        pricePerMatch: 15000,
        pricePerHour: 30000,
        minQuantity: 1,
        maxQuantity: 30,
        requireChampionSelect: false,
        allowDiscordOptional: false,
        showQueueType: true,
        allowSchedule: true,
      },
    },
    {
      slug: 'slot-cung',
      serviceType: 'slot-cung',
      name: 'Slot Cứng (Chơi Cùng Booster)',
      desc: 'Khách vào tổ đội chơi chung trực tiếp với Booster theo Giờ (tối đa 24h) hoặc Số trận — chỉ cần Ingame, không cần giao mật khẩu.',
      pricingType: 'PER_UNIT',
      defaultPrice: 20000,
      unitName: 'Trận',
      depositPercent: 100,
      iconName: 'Users',
      customConfig: {
        playMode: 'DUO_INGAME',
        unitKind: 'MATCH',
        pricePerMatch: 20000,
        pricePerHour: 40000,
        minQuantity: 1,
        maxQuantity: 30,
        requireChampionSelect: false,
        allowDiscordOptional: true,
        showQueueType: true,
        allowSchedule: true,
      },
    },
    {
      slug: 'top-tuong',
      serviceType: 'top-tuong',
      name: 'Cày Top Tướng (Lên Cục Top)',
      desc: 'Booster cầm acc đánh lên cục Top tướng khách yêu cầu (tích lũy dư điểm trước ngày reset). Khách hàng chọn tướng cần cày.',
      pricingType: 'FIXED',
      defaultPrice: 250000,
      unitName: 'Gói',
      depositPercent: 100,
      iconName: 'Crown',
      customConfig: {
        playMode: 'ACCOUNT_SHARE',
        unitKind: 'CUSTOM',
        minQuantity: 1,
        maxQuantity: 10,
        requireChampionSelect: true,
        allowDiscordOptional: false,
        showQueueType: true,
        allowSchedule: true,
      },
    },
  ],
  UNIVERSAL: [
    {
      slug: 'rank-boost',
      name: 'Cày Rank Xếp Hạng Siêu Tốc',
      desc: 'Leo rank thăng hạng nhanh chóng với tỷ lệ thắng vượt trội.',
      pricingType: 'TIER_MATRIX',
      defaultPrice: 0,
      depositPercent: 100,
      iconName: 'Trophy',
    },
    {
      slug: 'net-wins',
      name: 'Cày Rank Cao Cấp',
      desc: 'Đảm bảo kết quả cày rank hoặc cày điểm/sao cao cấp theo yêu cầu.',
      pricingType: 'PER_UNIT',
      defaultPrice: 30000,
      unitName: 'Trận thắng',
      depositPercent: 40,
      iconName: 'TrendingUp',
    },
    {
      slug: 'matches',
      name: 'Cày Theo Số Trận Thắng',
      desc: 'Cam kết hoàn thành đủ số trận Thắng theo yêu cầu — phát sinh trận thua sẽ được Booster đánh bù miễn phí.',
      pricingType: 'PER_UNIT',
      defaultPrice: 35000,
      unitName: 'Trận thắng',
      depositPercent: 100,
      iconName: 'Gamepad2',
    },
    {
      slug: 'placements',
      name: 'Cày Trận Phân Hạng Đầu Mùa (Tối đa 5 Trận)',
      desc: 'Đảm bảo kết quả tối đa các trận phân hạng mở màn mùa giải mới.',
      pricingType: 'PER_UNIT',
      defaultPrice: 35000,
      unitName: 'Trận',
      depositPercent: 100,
      iconName: 'Medal',
    },
    {
      slug: 'coaching',
      name: 'Huấn Luyện Coaching 1-1',
      desc: 'Dạy kèm 1-1, phân tích replay, hướng dẫn kỹ năng nâng cao cùng Booster.',
      pricingType: 'PER_UNIT',
      defaultPrice: 100000,
      unitName: 'Giờ',
      depositPercent: 100,
      iconName: 'Target',
    },
  ],
};

export function getServiceMeta(gameCode: string, slug: string): ServiceTemplate | undefined {
  const code = (gameCode || 'LOL').toUpperCase();
  const list = STANDARD_SERVICE_TEMPLATES[code] || STANDARD_SERVICE_TEMPLATES['UNIVERSAL'] || STANDARD_SERVICE_TEMPLATES['LOL'];
  return list.find((s) => s.slug === slug);
}

