import { GAMES_CATALOG, GameDefinition, getServiceMeta } from '@/lib/games';
import { formatServiceNameVi } from '@/lib/orderStatus';

// Helper lấy metadata tựa game
export function getGameMeta(gameCode?: string) {
  const code = (gameCode || 'LOL').toUpperCase();
  const game = GAMES_CATALOG.find((g: GameDefinition) => g.id.toUpperCase() === code);
  if (game) {
    return {
      name: game.name,
      shortName: game.shortName,
      accentColor: game.accentColor || '#06b6d4',
    };
  }
  return {
    name: code,
    shortName: code,
    accentColor: '#3b82f6',
  };
}

/**
 * Trích xuất chuẩn xác mã Game (gameCode) từ Order bất kể cấu trúc dữ liệu lưu ở đâu
 */
export function getOrderGameCode(order?: any): string {
  if (!order) return 'LOL';

  const candidates = [
    order.snapshot?.gameCode,
    order.details?.game,
    order.details?.gameCode,
    order.game,
    order.gameCode,
    order.service_id?.game,
    order.serviceType,
  ];

  for (const c of candidates) {
    if (!c) continue;
    const str = String(c).toUpperCase().trim();
    if (str.includes('VAL')) return 'VALORANT';
    if (str.includes('LOL') || str.includes('LMHT') || str.includes('LEAGUE')) return 'LOL';
    if (str.includes('AOV') || str.includes('LIENQUAN') || str.includes('LQM')) return 'AOV';
    if (str.includes('TFT')) return 'TFT';
    if (str.includes('WR') || str.includes('WILDRIFT')) return 'WILDRIFT';
  }

  // Fallback: Kiểm tra các chuỗi Rank trong details hoặc snapshot
  const rankStr = [
    order.details?.desired_rank,
    order.details?.current_rank,
    order.details?.start_rank,
    order.snapshot?.targetState?.rankLabel,
    order.snapshot?.initialState?.rankLabel,
    order.snapshot?.targetState?.rankId,
    order.snapshot?.initialState?.rankId,
  ]
    .filter(Boolean)
    .join(' ')
    .toUpperCase();

  if (
    rankStr.includes('ASCENDANT') ||
    rankStr.includes('RADIANT') ||
    rankStr.includes('IMMORTAL') ||
    rankStr.includes('RR')
  ) {
    return 'VALORANT';
  }
  if (
    rankStr.includes('TINH ANH') ||
    rankStr.includes('CHIẾN TƯỚNG') ||
    rankStr.includes('CHIEN TUONG') ||
    rankStr.includes('SAO')
  ) {
    return 'AOV';
  }

  const firstValid = candidates.find(Boolean);
  return firstValid ? String(firstValid).toUpperCase() : 'LOL';
}

// Helper format tên dịch vụ thân thiện
export function formatServiceName(serviceType?: string, details?: any) {
  return formatServiceNameVi(serviceType, details);
}

/**
 * Lấy đúng đường dẫn ảnh Rank của Valorant theo Bậc và Đoàn (1, 2, 3)
 * Hỗ trợ mọi định dạng: "Diamond 3", "Diamond_3", "Kim Cương 3", "DIAMOND III", { tier: 'DIAMOND', rank: '3' }
 */
export function getValorantRankBadgeImage(input: any, explicitDiv?: string | number): string {
  if (!input) return '/images/valorant/Iron_1_Rank.png';

  let rawStr = '';
  let divCandidate = explicitDiv !== undefined && explicitDiv !== null ? String(explicitDiv).trim() : '';

  if (typeof input === 'object') {
    rawStr = String(input.tier || input.rankLabel || input.rank || '');
    if (!divCandidate) {
      divCandidate = String(input.rank || input.division || '');
    }
  } else {
    rawStr = String(input).trim();
  }

  const strLower = rawStr.toLowerCase();

  // 1. Radiant (Bậc tối cao, không có số đoàn)
  if (
    strLower.includes('radiant') ||
    /\brad\b/i.test(strLower) ||
    strLower.includes('rạng ngời') ||
    strLower.includes('thần thoại')
  ) {
    return '/images/valorant/Radiant_Rank.png';
  }

  // 2. Xác định Tier (hỗ trợ cả tên đầy đủ lẫn viết tắt phổ biến: Imt, Immo, Asc, Dia, Plat...)
  let capTier = 'Iron';
  if (
    strLower.includes('immortal') ||
    /\b(imt|immo|imm)\b/i.test(strLower) ||
    strLower.includes('bất tử')
  ) {
    capTier = 'Immortal';
  } else if (
    strLower.includes('ascendant') ||
    /\basc\b/i.test(strLower) ||
    strLower.includes('xuất sắc') ||
    strLower.includes('huyền thoại') ||
    strLower.includes('tinh anh')
  ) {
    capTier = 'Ascendant';
  } else if (
    strLower.includes('diamond') ||
    /\bdia\b/i.test(strLower) ||
    strLower.includes('kim cương')
  ) {
    capTier = 'Diamond';
  } else if (
    strLower.includes('platinum') ||
    /\bplat\b/i.test(strLower) ||
    strLower.includes('bạch kim')
  ) {
    capTier = 'Platinum';
  } else if (strLower.includes('gold') || strLower.includes('vàng')) {
    capTier = 'Gold';
  } else if (strLower.includes('silver') || strLower.includes('bạc')) {
    capTier = 'Silver';
  } else if (strLower.includes('bronze') || strLower.includes('đồng')) {
    capTier = 'Bronze';
  }
  else if (strLower.includes('iron') || strLower.includes('sắt')) capTier = 'Iron';

  // 3. Xác định Division (1, 2, 3)
  let divNum = '1';
  const romanMap: Record<string, string> = {
    III: '3',
    II: '2',
    I: '1',
    '3': '3',
    '2': '2',
    '1': '1',
  };

  if (divCandidate && romanMap[divCandidate.toUpperCase()]) {
    divNum = romanMap[divCandidate.toUpperCase()];
  } else {
    // Trích xuất số đoàn từ chuỗi (VD: "Diamond 3", "Diamond_3", "Kim Cương III", "Ascendant 1")
    const match =
      rawStr.match(/(?:_|#|\s)+(III|II|I|[1-3])\b/i) ||
      rawStr.match(/\b([1-3])\b/);
    if (match) {
      const found = match[1].toUpperCase();
      divNum = romanMap[found] || found;
    }
  }

  if (!['1', '2', '3'].includes(divNum)) {
    divNum = '1';
  }

  return `/images/valorant/${capTier}_${divNum}_Rank.png`;
}

/**
 * Lấy huy hiệu Rank tổng quát cho mọi tựa game (Valorant, LOL, ...)
 */
export function getRankBadgeImage(input: any, gameCode?: string, explicitDiv?: string | number): string {
  const g = (gameCode || 'LOL').toUpperCase();
  if (g.includes('VAL')) {
    return getValorantRankBadgeImage(input, explicitDiv);
  }
  const rawTier = typeof input === 'object' ? input.tier || input.rankLabel : input;
  const key = String(rawTier || 'iron').toLowerCase().split(/[\s_]+/)[0];
  return `/images/ranks/${key || 'iron'}.png`;
}

/**
 * Kiểm tra xem đơn hàng có thuộc các tựa game có API tra cứu/xác thực Rank tự động (Riot Games: LOL, Valorant, TFT...) hay không.
 * Với các tựa game này:
 * - Khách hàng bắt buộc phải kiểm tra thông tin Riot API (Ingame + Tagline) khi đặt đơn.
 * - Rank khởi đầu đã được lấy chính xác 100% từ Riot API và khóa cứng.
 * - Do đó, KHÔNG áp dụng tính năng "Báo cáo sai lệch rank" (vốn chỉ dành cho game không có API công khai như Liên Quân Mobile).
 */
export function isApiVerifiedGame(order?: any): boolean {
  if (!order) return false;
  const rawCandidates = [
    order.snapshot?.gameCode,
    order.details?.game,
    order.details?.gameCode,
    order.game,
    order.service_id?.game,
    order.serviceType,
  ]
    .filter(Boolean)
    .map((v) => String(v).toUpperCase().trim());

  const riotTokens = ['VALORANT', 'VAL', 'LOL', 'LMHT', 'TFT', 'WILDRIFT', 'LIÊN MINH', 'LEAGUE'];

  return rawCandidates.some((cand) =>
    riotTokens.some((token) => cand === token || cand.includes(token))
  );
}

// Helper tính KDA
export const calculateKDA = (k: number, d: number, a: number): string => {
  return ((k + a) / Math.max(1, d)).toFixed(1);
};

// Helper tạo link Tracker.gg chuẩn cho Valorant (tránh lỗi double encoding %2523)
export function getValorantTrackerUrl(ingameName?: string, tab: 'overview' | 'matches' = 'overview'): string {
  if (!ingameName) return 'https://tracker.gg/valorant';
  const parts = ingameName.trim().split('#');
  const name = parts[0]?.trim() || '';
  const tag = parts[1]?.trim() || '';
  const targetTab = tab === 'matches' ? 'matches' : 'overview';
  if (!tag) {
    return `https://tracker.gg/valorant/profile/riot/${encodeURIComponent(name)}/${targetTab}`;
  }
  return `https://tracker.gg/valorant/profile/riot/${encodeURIComponent(name)}%23${encodeURIComponent(tag)}/${targetTab}`;
}

// Server mapping chuẩn cho OP.GG LMHT
const LOL_SERVER_OPGG_MAP: Record<string, string> = {
  VN: 'vn', VN2: 'vn',
  KR: 'kr',
  JP: 'jp', JP1: 'jp',
  NA: 'na', NA1: 'na',
  EUW: 'euw', EUW1: 'euw',
  EUNE: 'eune', EUN1: 'eune',
  SG: 'sg', SG2: 'sg',
  TW: 'tw', TW2: 'tw',
  TH: 'th', TH2: 'th',
  PH: 'ph', PH2: 'ph',
  OCE: 'oce', OC1: 'oce',
  BR: 'br', BR1: 'br',
  LAS: 'las', LA2: 'las',
  LAN: 'lan', LA1: 'lan',
};

// Helper tạo link OP.GG chuẩn cho LMHT (Hỗ trợ tách bạch Đơn/Đôi: SOLORANKED và Linh Hoạt: FLEXRANKED)
export function getLolOpggUrl(
  ingameName?: string,
  queueType?: string | null,
  server?: string | null
): string {
  if (!ingameName) return 'https://op.gg/lol';
  const parts = ingameName.trim().split('#');
  const name = parts[0]?.trim() || '';
  const tag = parts[1]?.trim() || '';

  const rawServer = String(server || '').toUpperCase().trim();
  const cleanRegion = LOL_SERVER_OPGG_MAP[rawServer] || 'vn';

  // Xác định queue_type cho OP.GG:
  // - Linh Hoạt -> FLEXRANKED
  // - Đơn / Đôi hoặc mặc định -> SOLORANKED
  const rawQueue = String(queueType || '').toUpperCase().trim();
  const isFlex = rawQueue.includes('FLEX') || rawQueue.includes('LINH');
  const queueParam = isFlex ? '?queue_type=FLEXRANKED' : '?queue_type=SOLORANKED';

  const encodedName = encodeURIComponent(name);
  if (!tag) {
    return `https://op.gg/lol/summoners/${cleanRegion}/${encodedName}${queueParam}`;
  }
  const encodedTag = encodeURIComponent(tag);
  return `https://op.gg/lol/summoners/${cleanRegion}/${encodedName}-${encodedTag}${queueParam}`;
}

// Helper tính Team KDA
export const calculateTeamStats = (participants: any[]) => {
  const teams: Record<number, { kills: number; deaths: number; assists: number }> = {
    100: { kills: 0, deaths: 0, assists: 0 },
    200: { kills: 0, deaths: 0, assists: 0 },
  };
  participants.forEach((p) => {
    if (teams[p.teamId]) {
      teams[p.teamId].kills += p.kills || 0;
      teams[p.teamId].deaths += p.deaths || 0;
      teams[p.teamId].assists += p.assists || 0;
    }
  });
  return teams;
};

export function sanitizeMatchDetailClient(detail: any) {
  if (!detail || typeof detail !== 'object') return null;
  try {
    if (detail.info && Array.isArray(detail.info.participants)) {
      return {
        metadata: detail.metadata || null,
        info: {
          gameCreation: detail.info.gameCreation,
          gameDuration: detail.info.gameDuration,
          gameEndTimestamp: detail.info.gameEndTimestamp,
          gameId: detail.info.gameId,
          gameMode: detail.info.gameMode,
          gameType: detail.info.gameType,
          gameVersion: detail.info.gameVersion,
          mapId: detail.info.mapId,
          queueId: detail.info.queueId,
          teams: detail.info.teams,
          participants: detail.info.participants.map((p: any) => ({
            puuid: p.puuid,
            teamId: p.teamId,
            participantId: p.participantId,
            summonerName: p.summonerName,
            riotIdGameName: p.riotIdGameName,
            riotIdTagline: p.riotIdTagline,
            championId: p.championId,
            championName: p.championName,
            kills: p.kills,
            deaths: p.deaths,
            assists: p.assists,
            win: p.win,
            champLevel: p.champLevel,
            summoner1Id: p.summoner1Id,
            summoner2Id: p.summoner2Id,
            largestMultiKill: p.largestMultiKill,
            perks: p.perks?.styles
              ? {
                  styles: p.perks.styles.slice(0, 2).map((s: any) => ({
                    style: s.style,
                    selections: Array.isArray(s.selections)
                      ? s.selections.slice(0, 1).map((sel: any) => ({ perk: sel.perk }))
                      : [],
                  })),
                }
              : undefined,
            item0: p.item0,
            item1: p.item1,
            item2: p.item2,
            item3: p.item3,
            item4: p.item4,
            item5: p.item5,
            item6: p.item6,
            totalDamageDealtToChampions: p.totalDamageDealtToChampions,
            goldEarned: p.goldEarned,
            totalMinionsKilled: p.totalMinionsKilled,
            neutralMinionsKilled: p.neutralMinionsKilled,
          })),
        },
      };
    }

    // Valorant (HenrikDev API): loại bỏ rounds, kills, economy, assets, behavior... giảm ~95% dung lượng payload
    if (detail.metadata && detail.players && Array.isArray(detail.players.all_players)) {
      return {
        metadata: {
          matchid: detail.metadata.matchid,
          map: detail.metadata.map,
          mode: detail.metadata.mode,
          mode_id: detail.metadata.mode_id,
          rounds_played: detail.metadata.rounds_played,
          game_length: detail.metadata.game_length,
          game_start: detail.metadata.game_start,
          region: detail.metadata.region,
        },
        teams: detail.teams || null,
        players: {
          all_players: detail.players.all_players.map((p: any) => ({
            puuid: p.puuid,
            name: p.name,
            tag: p.tag,
            team: p.team,
            character: p.character,
            currenttier: p.currenttier,
            currenttier_patched: p.currenttier_patched,
            stats: p.stats
              ? {
                  score: p.stats.score,
                  kills: p.stats.kills,
                  deaths: p.stats.deaths,
                  assists: p.stats.assists,
                  headshots: p.stats.headshots,
                }
              : undefined,
          })),
        },
      };
    }

    return detail;
  } catch {
    return detail;
  }
}

// Trả về style màu sắc cho badge Game
export const getBoosterGameBadgeStyle = (gameCode: string): string => {
  const code = (gameCode || '').toUpperCase();
  if (code.includes('LOL') || code.includes('LMHT')) return 'bg-blue-500/15 text-blue-400 border-blue-500/30';
  if (code.includes('AOV') || code.includes('LIENQUAN')) return 'bg-orange-500/15 text-orange-400 border-orange-500/30';
  if (code.includes('VAL')) return 'bg-rose-500/15 text-rose-400 border-rose-500/30';
  if (code.includes('TFT') || code.includes('DTCL')) return 'bg-amber-500/15 text-amber-400 border-amber-500/30';
  if (code.includes('CS2') || code.includes('CS')) return 'bg-yellow-500/15 text-yellow-400 border-yellow-500/30';
  return 'bg-cyan-500/15 text-cyan-400 border-cyan-500/30';
};

// Định dạng tên dịch vụ tiếng Việt chuẩn chỉ, gọn gàng theo từng tựa game
export const formatBoosterServiceLabel = (gameCode: string, slug: string, customName?: string): string => {
  const normGame = (gameCode || 'LOL').toUpperCase();
  const cleanSlug = (slug || '').toLowerCase().replace(/_/g, '-');

  if (normGame === 'LOL' || normGame === 'LMHT') {
    if (cleanSlug.includes('rank')) return 'Cày Rank / Elo';
    if (cleanSlug.includes('net-win') || cleanSlug.includes('win') || cleanSlug.includes('lp')) return 'Cày Điểm Cao Thủ / Thách Đấu';
    if (cleanSlug.includes('match')) return 'Cày Số Trận Thắng';
    if (cleanSlug.includes('placement')) return 'Phân Hạng Đầu Mùa';
    if (cleanSlug.includes('promo')) return 'Chuỗi Thăng Hạng';
    if (cleanSlug.includes('level')) return 'Cày Cấp Độ 1-30';
    if (cleanSlug.includes('mastery')) return 'Cày Thông Thạo Tướng';
    if (cleanSlug.includes('coach')) return 'Huấn Luyện Coaching';
  }

  if (normGame === 'AOV' || normGame === 'LIENQUAN') {
    if (cleanSlug.includes('rank')) return 'Cày Rank Bậc';
    if (cleanSlug.includes('net-win') || cleanSlug.includes('win') || cleanSlug.includes('sao') || cleanSlug.includes('star')) return 'Cày Rank Theo Số Sao';
    if (cleanSlug.includes('match')) return 'Cày Số Trận Thắng';
    if (cleanSlug.includes('placement')) return 'Phân Hạng Đầu Mùa';
    if (cleanSlug.includes('promo')) return 'Chuỗi Thăng Hạng';
    if (cleanSlug.includes('coach')) return 'Huấn Luyện Coaching';
  }

  if (normGame === 'VALORANT' || normGame === 'VAL') {
    if (cleanSlug.includes('rank')) return 'Cày Rank / Elo';
    if (cleanSlug.includes('placement')) return 'Cày Phân Hạng';
    if (cleanSlug.includes('net-win') || cleanSlug.includes('win') || cleanSlug.includes('rr')) return 'Cày Điểm RR';
    if (cleanSlug.includes('match')) return 'Cày Số Trận Thắng';
    if (cleanSlug.includes('level')) return 'Cày Cấp 20';
    if (cleanSlug.includes('coach')) return 'Huấn Luyện Coaching';
  }

  if (normGame === 'TFT' || normGame === 'DTCL') {
    if (cleanSlug.includes('rank')) return 'Cày Rank / Top ĐTCL';
    if (cleanSlug.includes('net-win') || cleanSlug.includes('win') || cleanSlug.includes('lp')) return 'Cày Điểm LP ĐTCL';
    if (cleanSlug.includes('match')) return 'Cày Số Trận ĐTCL';
    if (cleanSlug.includes('placement')) return 'Phân Hạng ĐTCL';
    if (cleanSlug.includes('coach')) return 'Huấn Luyện Coaching';
  }

  if (normGame === 'CS2') {
    if (cleanSlug.includes('rank')) return 'Cày Premier / Competitive';
    if (cleanSlug.includes('net-win') || cleanSlug.includes('win') || cleanSlug.includes('rating')) return 'Cày Điểm Rating CS2';
    if (cleanSlug.includes('match')) return 'Cày Số Trận CS2';
    if (cleanSlug.includes('coach')) return 'Huấn Luyện Coaching';
  }

  if (customName && customName !== slug && !customName.includes('-')) {
    return customName;
  }

  const meta = getServiceMeta(normGame, cleanSlug);
  if (meta?.name) return meta.name;

  return cleanSlug.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
};
