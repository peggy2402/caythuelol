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
export function getValorantTrackerUrl(ingameName?: string): string {
  if (!ingameName) return 'https://tracker.gg/valorant';
  const parts = ingameName.trim().split('#');
  const name = parts[0]?.trim() || '';
  const tag = parts[1]?.trim() || '';
  if (!tag) {
    return `https://tracker.gg/valorant/profile/riot/${encodeURIComponent(name)}/overview`;
  }
  return `https://tracker.gg/valorant/profile/riot/${encodeURIComponent(name)}%23${encodeURIComponent(tag)}/overview`;
}

// Helper tạo link OP.GG chuẩn cho LMHT
export function getLolOpggUrl(ingameName?: string): string {
  if (!ingameName) return 'https://www.op.gg';
  const parts = ingameName.trim().split('#');
  const name = parts[0]?.trim() || '';
  const tag = parts[1]?.trim() || '';
  if (!tag) {
    return `https://www.op.gg/summoners/vn/${encodeURIComponent(name)}`;
  }
  return `https://www.op.gg/summoners/vn/${encodeURIComponent(name)}-${encodeURIComponent(tag)}`;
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
