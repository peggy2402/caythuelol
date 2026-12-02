// src/lib/lanes.ts

export type RoleAccentColor = 'emerald' | 'blue' | 'purple' | 'amber' | 'cyan';

export interface LaneMeta {
  id: string; // MOBA: 'top' | 'jungle' | 'mid' | 'adc' | 'sp' | 'random' ; Valorant: 'duelist' | 'initiator' | 'controller' | 'sentinel'
  name: string;
  shortName: string;
  subtitle?: string;
  image: string;
  description: string;
  accentColor?: RoleAccentColor;
  /** Giá trị tag dùng để đồng bộ bộ lọc trong ChampionModal (VD: Valorant 'Đối đầu' | 'Khởi tranh' | 'Kiểm soát' | 'Hộ vệ') */
  agentFilterTag?: string;
  aliases?: string[];
}

export const VALORANT_ROLES: LaneMeta[] = [
  {
    id: 'duelist',
    name: 'Đối đầu (Duelist)',
    shortName: 'Duelist',
    subtitle: 'Đối đầu',
    image: '/images/valorant/role-val/Duelist.png',
    description: 'Tiên phong giao tranh, mở site và tạo đột biến hạ gục (Jett, Reyna, Raze, Neon...)',
    accentColor: 'emerald',
    agentFilterTag: 'Đối đầu',
    aliases: ['duelist', 'đối đầu', 'doi dau', 'entry'],
  },
  {
    id: 'initiator',
    name: 'Khởi tranh (Initiator)',
    shortName: 'Initiator',
    subtitle: 'Khởi tranh',
    image: '/images/valorant/role-val/Initiator.png',
    description: 'Kiểm tra thông tin, flash và mở góc hỗ trợ đồng đội tiến công (Sova, Fade, Skye, Gekko...)',
    accentColor: 'blue',
    agentFilterTag: 'Khởi tranh',
    aliases: ['initiator', 'khởi tranh', 'khoi tranh'],
  },
  {
    id: 'controller',
    name: 'Kiểm soát (Controller)',
    shortName: 'Controller',
    subtitle: 'Kiểm soát',
    image: '/images/valorant/role-val/Controller.png',
    description: 'Chia cắt bản đồ bằng smoke và kiểm soát nhịp trận đấu (Omen, Clove, Viper, Brimstone...)',
    accentColor: 'purple',
    agentFilterTag: 'Kiểm soát',
    aliases: ['controller', 'kiểm soát', 'kiem soat', 'smoke'],
  },
  {
    id: 'sentinel',
    name: 'Hộ vệ (Sentinel)',
    shortName: 'Sentinel',
    subtitle: 'Hộ vệ',
    image: '/images/valorant/role-val/Sentinel.png',
    description: 'Phòng thủ site vững chắc, canh flank và khóa khu vực (Cypher, Killjoy, Chamber, Sage...)',
    accentColor: 'amber',
    agentFilterTag: 'Hộ vệ',
    aliases: ['sentinel', 'hộ vệ', 'ho ve'],
  },
];

export const MOBA_LANES_AOV: LaneMeta[] = [
  {
    id: 'top',
    name: 'Đường Caesar',
    shortName: 'Caesar',
    image: '/images/lane-aov/top.png',
    description: 'Đấu sĩ, đỡ đòn đường Tà thần Caesar',
  },
  {
    id: 'jungle',
    name: 'Đi Rừng',
    shortName: 'Rừng',
    image: '/images/lane-aov/jungle.png',
    description: 'Sát thủ, đấu sĩ kiểm soát rừng và mục tiêu lớn',
  },
  {
    id: 'mid',
    name: 'Đường Giữa',
    shortName: 'Mid',
    image: '/images/lane-aov/mid.png',
    description: 'Pháp sư kiểm soát khu vực trung tâm bản đồ',
  },
  {
    id: 'adc',
    name: 'Đường Rồng',
    shortName: 'Xạ Thủ',
    image: '/images/lane-aov/adc.png',
    description: 'Xạ thủ sát thương vật lý chủ lực đường Rồng Ánh Sáng',
  },
  {
    id: 'sp',
    name: 'Trợ Thủ',
    shortName: 'Trợ Thủ',
    image: '/images/lane-aov/sp.png',
    description: 'Đỡ đòn, hỗ trợ mở giao tranh và bảo kê chủ lực',
  },
  {
    id: 'random',
    name: 'Đường Bất Kỳ',
    shortName: 'Bất Kỳ',
    image: '/images/lane-aov/random-lane.png',
    description: 'Booster tự chọn vị trí tối ưu theo từng trận',
  },
];

export const MOBA_LANES_LOL: LaneMeta[] = [
  {
    id: 'jungle',
    name: 'Đi Rừng (Jungle)',
    shortName: 'Đi Rừng',
    image: '/images/lane-lol/jungle.png',
    description: 'Kiểm soát rừng và can thiệp các đường',
  },
  {
    id: 'top',
    name: 'Đường Trên (Top)',
    shortName: 'Đường Trên',
    image: '/images/lane-lol/top.png',
    description: 'Đấu sĩ, đỡ đòn đường trên',
  },
  {
    id: 'mid',
    name: 'Đường Giữa (Mid)',
    shortName: 'Đường Giữa',
    image: '/images/lane-lol/mid.png',
    description: 'Pháp sư, sát thủ đường giữa',
  },
  {
    id: 'adc',
    name: 'Đường Dưới (ADC)',
    shortName: 'Đường Dưới',
    image: '/images/lane-lol/adc.png',
    description: 'Xạ thủ đường dưới',
  },
  {
    id: 'sp',
    name: 'Hỗ Trợ (Support)',
    shortName: 'Hỗ Trợ',
    image: '/images/lane-lol/sp.png',
    description: 'Hỗ trợ kiểm soát tầm nhìn và giao tranh',
  },
];

export function getMobaLanes(gameId?: string): LaneMeta[] {
  const g = (gameId || '').toLowerCase();
  if (g.includes('val')) {
    return VALORANT_ROLES;
  }
  if (g.includes('aov') || g.includes('lienquan') || g.includes('lqm') || g.includes('arena_of_valor')) {
    return MOBA_LANES_AOV;
  }
  // Mặc định cho LMHT (LOL, LEAGUE) hoặc các tựa game MOBA khác
  return MOBA_LANES_LOL;
}

/**
 * Quy đổi danh sách Role/Vị trí đã chọn sang danh sách tag lọc tương ứng trong ChampionModal.
 * VD Valorant: ['duelist', 'controller'] -> ['Đối đầu', 'Kiểm soát'].
 */
export function mapSelectedRolesToFilterTags(selectedRoles: string[], gameId?: string): string[] {
  if (!Array.isArray(selectedRoles) || selectedRoles.length === 0) return [];
  const lanes = getMobaLanes(gameId);
  const tags: string[] = [];

  for (const roleId of selectedRoles) {
    const key = String(roleId || '').toLowerCase().trim();
    const matched = lanes.find(
      (l) =>
        l.id.toLowerCase() === key ||
        l.shortName.toLowerCase() === key ||
        l.name.toLowerCase() === key ||
        (l.aliases || []).some((a) => a.toLowerCase() === key)
    );
    if (matched?.agentFilterTag && !tags.includes(matched.agentFilterTag)) {
      tags.push(matched.agentFilterTag);
    }
  }
  return tags;
}

export function isMobaGame(gameId?: string): boolean {
  const g = (gameId || '').toLowerCase();
  return (
    g.includes('aov') ||
    g.includes('lienquan') ||
    g.includes('lol') ||
    g.includes('league') ||
    g.includes('wild_rift')
  );
}

export function getLaneMeta(laneId: string, gameId?: string): LaneMeta {
  const g = (gameId || '').toLowerCase();
  const isVal = g.includes('val');
  const lanes = getMobaLanes(gameId);
  const key = (laneId || '').toLowerCase().trim();

  const direct = lanes.find(
    (l) =>
      l.id.toLowerCase() === key ||
      l.name.toLowerCase() === key ||
      l.shortName.toLowerCase() === key ||
      (l.subtitle || '').toLowerCase() === key ||
      (l.aliases || []).some((a) => a.toLowerCase() === key),
  );
  if (direct) return direct;

  if (isVal) {
    if (key.includes('duelist') || key.includes('đối đầu') || key.includes('doi dau')) {
      return VALORANT_ROLES.find((l) => l.id === 'duelist') || VALORANT_ROLES[0];
    }
    if (key.includes('initiator') || key.includes('khởi tranh') || key.includes('khoi tranh')) {
      return VALORANT_ROLES.find((l) => l.id === 'initiator') || VALORANT_ROLES[1];
    }
    if (key.includes('controller') || key.includes('kiểm soát') || key.includes('kiem soat')) {
      return VALORANT_ROLES.find((l) => l.id === 'controller') || VALORANT_ROLES[2];
    }
    if (key.includes('sentinel') || key.includes('hộ vệ') || key.includes('ho ve')) {
      return VALORANT_ROLES.find((l) => l.id === 'sentinel') || VALORANT_ROLES[3];
    }
    return {
      id: laneId,
      name: laneId,
      shortName: laneId,
      image: '/images/valorant/role-val/Duelist.png',
      description: 'Vai trò Đặc vụ chỉ định',
      accentColor: 'emerald',
    };
  }

  if (key.includes('jungle') || key.includes('rừng') || key.includes('jg'))
    return lanes.find((l) => l.id === 'jungle') || lanes[0];
  if (key.includes('top') || key.includes('caesar') || key.includes('trên'))
    return lanes.find((l) => l.id === 'top') || lanes[0];
  if (key.includes('mid') || key.includes('middle') || key.includes('giữa'))
    return lanes.find((l) => l.id === 'mid') || lanes[0];
  if (
    key.includes('adc') ||
    key.includes('rồng') ||
    key.includes('bot') ||
    key.includes('dưới') ||
    key.includes('xạ thủ')
  )
    return lanes.find((l) => l.id === 'adc') || lanes[0];
  if (
    key.includes('sp') ||
    key.includes('trợ thủ') ||
    key.includes('hỗ trợ') ||
    key.includes('sup') ||
    key.includes('support')
  )
    return lanes.find((l) => l.id === 'sp') || lanes[0];
  if (
    key.includes('random') ||
    key.includes('bất kỳ') ||
    key.includes('fill') ||
    key.includes('any')
  )
    return lanes.find((l) => l.id === 'random') || lanes[0];

  const isAov = g.includes('aov') || g.includes('lienquan');
  return {
    id: laneId,
    name: laneId,
    shortName: laneId,
    image: isAov ? '/images/lane-aov/random-lane.png' : '/images/lane-lol/mid.png',
    description: 'Vị trí chỉ định',
  };
}
