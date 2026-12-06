// src/app/(dashboard)/orders/[id]/components/matchCardHelpers.ts
import { resolveLolChampionId } from '@/components/orders/ChampionOrAgentBadge';

const LOL_SPELL_MAP: Record<number, { key: string; name: string }> = {
  1: { key: 'SummonerBoost', name: 'Thanh Tẩy' },
  3: { key: 'SummonerExhaust', name: 'Kiệt Sức' },
  4: { key: 'SummonerFlash', name: 'Tốc Biến' },
  6: { key: 'SummonerHaste', name: 'Tốc Hành' },
  7: { key: 'SummonerHeal', name: 'Hồi Máu' },
  11: { key: 'SummonerSmite', name: 'Trừng Phạt' },
  12: { key: 'SummonerTeleport', name: 'Dịch Chuyển' },
  13: { key: 'SummonerMana', name: 'Minh Mẫn' },
  14: { key: 'SummonerDot', name: 'Thiêu Đốt' },
  21: { key: 'SummonerBarrier', name: 'Lá Chắn' },
  32: { key: 'SummonerSnowball', name: 'Đánh Dấu' },
};

const LOL_KEYSTONE_PATH_MAP: Record<number, { path: string; name: string }> = {
  // Precision (8000)
  8005: { path: 'Precision/PressTheAttack/PressTheAttack.png', name: 'Sẵn Sàng Tấn Công' },
  8008: { path: 'Precision/LethalTempo/LethalTempoTemp.png', name: 'Nhịp Độ Chết Người' },
  8021: { path: 'Precision/FleetFootwork/FleetFootwork.png', name: 'Bước Chân Thần Tốc' },
  8010: { path: 'Precision/Conqueror/Conqueror.png', name: 'Chinh Phục' },
  // Domination (8100)
  8112: { path: 'Domination/Electrocute/Electrocute.png', name: 'Sốc Điện' },
  8124: { path: 'Domination/Predator/Predator.png', name: 'Thú Săn Mồi' },
  8128: { path: 'Domination/DarkHarvest/DarkHarvest.png', name: 'Thu Thập Hắc Ám' },
  9923: { path: 'Domination/HailOfBlades/HailOfBlades.png', name: 'Mưa Kiếm' },
  // Sorcery (8200)
  8214: { path: 'Sorcery/SummonAery/SummonAery.png', name: 'Triệu Hồi Aery' },
  8229: { path: 'Sorcery/ArcaneComet/ArcaneComet.png', name: 'Thiên Thạch Bí Ẩn' },
  8230: { path: 'Sorcery/PhaseRush/PhaseRush.png', name: 'Tăng Tốc Pha' },
  // Resolve (8400)
  8437: { path: 'Resolve/GraspOfTheUndying/GraspOfTheUndying.png', name: 'Quyền Năng Bất Diệt' },
  8439: { path: 'Resolve/VeteranAftershock/VeteranAftershock.png', name: 'Dư Chấn' },
  8465: { path: 'Resolve/Guardian/Guardian.png', name: 'Hộ Vệ' },
  // Inspiration (8300)
  8351: { path: 'Inspiration/GlacialAugment/GlacialAugment.png', name: 'Nâng Cấp Băng Giá' },
  8360: { path: 'Inspiration/UnsealedSpellbook/UnsealedSpellbook.png', name: 'Sách Phép' },
  8369: { path: 'Inspiration/FirstStrike/FirstStrike.png', name: 'Đòn Phủ Đầu' },
};

const LOL_RUNE_STYLE_PATH_MAP: Record<number, { path: string; name: string }> = {
  8000: { path: '7201_Precision.png', name: 'Chuẩn Xác' },
  8100: { path: '7200_Domination.png', name: 'Áp Đảo' },
  8200: { path: '7202_Sorcery.png', name: 'Pháp Thuật' },
  8300: { path: '7203_Whimsy.png', name: 'Cảm Hứng' },
  8400: { path: '7204_Resolve.png', name: 'Kiên Định' },
};

export function getLolSpellInfo(spellId?: number, dDragonVersion = '16.5.1') {
  if (!spellId || !LOL_SPELL_MAP[spellId]) return null;
  const info = LOL_SPELL_MAP[spellId];
  return {
    name: info.name,
    url: `https://ddragon.leagueoflegends.com/cdn/${dDragonVersion}/img/spell/${info.key}.png`,
  };
}

export function getLolKeystoneInfo(perkId?: number) {
  if (!perkId || !LOL_KEYSTONE_PATH_MAP[perkId]) return null;
  const info = LOL_KEYSTONE_PATH_MAP[perkId];
  return {
    name: info.name,
    url: `https://ddragon.leagueoflegends.com/cdn/img/perk-images/Styles/${info.path}`,
  };
}

export function getLolSubStyleInfo(styleId?: number) {
  if (!styleId || !LOL_RUNE_STYLE_PATH_MAP[styleId]) return null;
  const info = LOL_RUNE_STYLE_PATH_MAP[styleId];
  return {
    name: info.name,
    url: `https://ddragon.leagueoflegends.com/cdn/img/perk-images/Styles/${info.path}`,
  };
}

export function getLolQueueLabel(queueId?: number, fallbackMode?: string): string {
  if (queueId === 420) return 'Xếp hạng Đơn/Đôi';
  if (queueId === 440) return 'Xếp hạng Linh Hoạt';
  if (queueId === 450) return 'ARAM';
  if (queueId === 400 || queueId === 430) return 'Đấu Thường';
  if (fallbackMode) return fallbackMode;
  return 'Xếp hạng Đơn/Đôi';
}

export function getMultiKillLabel(largestMultiKill?: number): string | null {
  if (largestMultiKill === 5) return 'Penta Kill';
  if (largestMultiKill === 4) return 'Quadra Kill';
  if (largestMultiKill === 3) return 'Triple Kill';
  if (largestMultiKill === 2) return 'Double Kill';
  return null;
}

export function formatRelativeTimeVi(timestamp?: string | number | Date): string {
  if (!timestamp) return '';
  const ts = new Date(timestamp).getTime();
  if (!Number.isFinite(ts)) return '';
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return 'Vừa xong';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} phút trước`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `${diffHours} giờ trước`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 30) return `${diffDays} ngày trước`;
  return new Date(ts).toLocaleDateString('vi-VN');
}

export function formatDurationCompact(seconds?: number): string | null {
  if (!seconds || !Number.isFinite(seconds) || seconds <= 0) return null;
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}p ${secs < 10 ? '0' : ''}${secs}s`;
}

function normalizeName(str?: string): string {
  return String(str || '')
    .toLowerCase()
    .replace(/\s+/g, '')
    .trim();
}

export interface LolMatchCardSummary {
  isWin: boolean;
  queueLabel: string;
  relativeTime: string;
  durationText: string | null;
  championName: string;
  championIconUrl: string;
  champLevel: number | null;
  spell1: { name: string; url: string } | null;
  spell2: { name: string; url: string } | null;
  keystone: { name: string; url: string } | null;
  subStyle: { name: string; url: string } | null;
  kills: number | null;
  deaths: number | null;
  assists: number | null;
  kdaRatioText: string | null;
  items: number[];
  trinket: number | null;
  kpPercent: number | null;
  csTotal: number | null;
  csPerMin: string | null;
  multiKillLabel: string | null;
  mvpBadge: 'MVP' | 'ACE' | null;
  lpChange: number;
  hasRichDetail: boolean;
  fallbackNote?: string;
}

export function extractLolMatchSummary(
  match: any,
  order: any,
  dDragonVersion: string
): LolMatchCardSummary {
  const isWin = match.result === 'WIN';
  const lpChange = Number(match.lp_change || 0);
  const detail = match.detail;
  const participants: any[] = Array.isArray(detail?.info?.participants)
    ? detail.info.participants
    : [];

  let player: any = null;
  if (participants.length > 0) {
    const ingameRaw = String(order?.details?.ingame_name || '');
    const [targetName, targetTag] = ingameRaw.split('#');
    const normTargetName = normalizeName(targetName);
    const normTargetTag = normalizeName(targetTag);
    const normChamp = normalizeName(match.champion);

    player =
      participants.find((p) => {
        const pName = normalizeName(p.riotIdGameName || p.summonerName);
        const pTag = normalizeName(p.riotIdTagline);
        if (normTargetName && pName === normTargetName) {
          return !normTargetTag || !pTag || pTag === normTargetTag;
        }
        return false;
      }) ||
      participants.find((p) => normChamp && normalizeName(p.championName) === normChamp) ||
      null;
  }

  const championName = player?.championName || match.champion || 'Unknown';
  const championIconUrl = player?.championName
    ? `https://ddragon.leagueoflegends.com/cdn/${dDragonVersion}/img/champion/${player.championName}.png`
    : championName && championName !== 'Unknown'
      ? `https://ddragon.leagueoflegends.com/cdn/${dDragonVersion}/img/champion/${resolveLolChampionId(championName)}.png`
      : '';

  const gameDuration = Number(detail?.info?.gameDuration || 0);
  const timestamp = detail?.info?.gameEndTimestamp || match.timestamp;

  if (!player) {
    // Parse KDA from match.reason if present (e.g., "KDA: 12/3/8")
    const kdaMatch = String(match.reason || '').match(/(\d+)\s*\/\s*(\d+)\s*\/\s*(\d+)/);
    const k = kdaMatch ? Number(kdaMatch[1]) : null;
    const d = kdaMatch ? Number(kdaMatch[2]) : null;
    const a = kdaMatch ? Number(kdaMatch[3]) : null;
    const kdaRatioText =
      k !== null && d !== null && a !== null
        ? d === 0
          ? 'Perfect KDA'
          : `${((k + a) / d).toFixed(2)}:1 KDA`
        : null;

    return {
      isWin,
      queueLabel: getLolQueueLabel(detail?.info?.queueId, match.mode),
      relativeTime: formatRelativeTimeVi(timestamp),
      durationText: formatDurationCompact(gameDuration),
      championName,
      championIconUrl,
      champLevel: null,
      spell1: null,
      spell2: null,
      keystone: null,
      subStyle: null,
      kills: k,
      deaths: d,
      assists: a,
      kdaRatioText,
      items: [],
      trinket: null,
      kpPercent: null,
      csTotal: null,
      csPerMin: null,
      multiKillLabel: null,
      mvpBadge: null,
      lpChange,
      hasRichDetail: false,
      fallbackNote: match.reason,
    };
  }

  const kills = Number(player.kills ?? 0);
  const deaths = Number(player.deaths ?? 0);
  const assists = Number(player.assists ?? 0);
  const kdaRatioText =
    deaths === 0 ? 'Perfect KDA' : `${((kills + assists) / deaths).toFixed(2)}:1 KDA`;

  const teamParticipants = participants.filter((p) => p.teamId === player.teamId);
  const totalTeamKills = teamParticipants.reduce((sum, p) => sum + Number(p.kills || 0), 0);
  const kpPercent =
    totalTeamKills > 0 ? Math.min(100, Math.round(((kills + assists) / totalTeamKills) * 100)) : 0;

  const csTotal = Number(player.totalMinionsKilled || 0) + Number(player.neutralMinionsKilled || 0);
  const csPerMin = gameDuration > 60 ? (csTotal / (gameDuration / 60)).toFixed(1) : null;

  // Lightweight performance score to detect MVP (best on winning team) / ACE (best on losing team)
  const scoreOf = (p: any) => {
    const pk = Number(p.kills || 0);
    const pd = Math.max(1, Number(p.deaths || 0));
    const pa = Number(p.assists || 0);
    const dmg = Number(p.totalDamageDealtToChampions || 0) / 5000;
    const cs = (Number(p.totalMinionsKilled || 0) + Number(p.neutralMinionsKilled || 0)) / 100;
    return (pk * 2 + pa) / pd + dmg + cs * 0.5;
  };
  let mvpBadge: 'MVP' | 'ACE' | null = null;
  if (teamParticipants.length >= 2) {
    const sortedTeam = [...teamParticipants].sort((a, b) => scoreOf(b) - scoreOf(a));
    if (sortedTeam[0] === player) {
      mvpBadge = isWin ? 'MVP' : 'ACE';
    }
  }

  const primaryPerkId = player.perks?.styles?.[0]?.selections?.[0]?.perk;
  const subStyleId = player.perks?.styles?.[1]?.style;

  return {
    isWin,
    queueLabel: getLolQueueLabel(detail?.info?.queueId, match.mode),
    relativeTime: formatRelativeTimeVi(timestamp),
    durationText: formatDurationCompact(gameDuration),
    championName,
    championIconUrl,
    champLevel: typeof player.champLevel === 'number' ? player.champLevel : null,
    spell1: getLolSpellInfo(player.summoner1Id, dDragonVersion),
    spell2: getLolSpellInfo(player.summoner2Id, dDragonVersion),
    keystone: getLolKeystoneInfo(primaryPerkId),
    subStyle: getLolSubStyleInfo(subStyleId),
    kills,
    deaths,
    assists,
    kdaRatioText,
    items: [
      Number(player.item0 || 0),
      Number(player.item1 || 0),
      Number(player.item2 || 0),
      Number(player.item3 || 0),
      Number(player.item4 || 0),
      Number(player.item5 || 0),
    ],
    trinket: Number(player.item6 || 0) > 0 ? Number(player.item6) : null,
    kpPercent,
    csTotal,
    csPerMin,
    multiKillLabel: getMultiKillLabel(player.largestMultiKill),
    mvpBadge,
    lpChange,
    hasRichDetail: true,
  };
}

export interface ValorantMatchCardSummary {
  isWin: boolean;
  mapName: string;
  modeLabel: string;
  relativeTime: string;
  agentName: string;
  agentIconUrl: string;
  myRounds: number | null;
  enemyRounds: number | null;
  kills: number | null;
  deaths: number | null;
  assists: number | null;
  kdRatio: number | null;
  hsPercent: number | null;
  acs: number | null;
  ddDelta: number | null;
  placementLabel: string | null;
  isMvp: boolean;
  rrChange: number;
  hasRichDetail: boolean;
  fallbackNote?: string;
}

function formatPlacement(rank: number): string {
  if (rank === 1) return 'MVP';
  if (rank === 2) return '2nd';
  if (rank === 3) return '3rd';
  return `${rank}th`;
}

export function extractValorantMatchSummary(
  match: any,
  order: any
): ValorantMatchCardSummary {
  const isWin = match.result === 'WIN';
  const rrChange = Number(match.lp_change || 0);
  const detail = match.detail;
  const allPlayers: any[] = Array.isArray(detail?.players?.all_players)
    ? detail.players.all_players
    : [];

  let player: any = null;
  if (allPlayers.length > 0) {
    const ingameRaw = String(order?.details?.ingame_name || '');
    const [targetName, targetTag] = ingameRaw.split('#');
    const normTargetName = normalizeName(targetName);
    const normTargetTag = normalizeName(targetTag);
    const normAgent = normalizeName(match.champion);

    player =
      allPlayers.find((p) => {
        const pName = normalizeName(p.name);
        const pTag = normalizeName(p.tag);
        if (normTargetName && pName === normTargetName) {
          return !normTargetTag || !pTag || pTag === normTargetTag;
        }
        return false;
      }) ||
      allPlayers.find((p) => normAgent && normalizeName(p.character) === normAgent) ||
      null;
  }

  // Fallback parsing from match.reason (e.g., "Lotus (13-9) • KDA: 24/18/8")
  const reasonStr = String(match.reason || '');
  const mapScoreMatch = reasonStr.match(/^([^(•]+?)\s*\((\d+)\s*[-:]\s*(\d+)\)/);
  const kdaMatch = reasonStr.match(/(\d+)\s*\/\s*(\d+)\s*\/\s*(\d+)/);

  const agentName = player?.character || match.champion || 'Agent';
  const agentIconUrl =
    player?.assets?.agent?.small ||
    player?.assets?.agent?.bust ||
    '';

  const mapName =
    detail?.metadata?.map ||
    (mapScoreMatch ? mapScoreMatch[1].trim() : '') ||
    'Competitive';
  const modeLabel = detail?.metadata?.mode || match.mode || 'Competitive';
  const timestamp = detail?.metadata?.game_start
    ? detail.metadata.game_start * 1000
    : match.timestamp;

  if (!player) {
    const k = kdaMatch ? Number(kdaMatch[1]) : null;
    const d = kdaMatch ? Number(kdaMatch[2]) : null;
    const a = kdaMatch ? Number(kdaMatch[3]) : null;
    const kdRatio = k !== null && d !== null ? (d === 0 ? k : Number((k / d).toFixed(1))) : null;

    return {
      isWin,
      mapName,
      modeLabel,
      relativeTime: formatRelativeTimeVi(timestamp),
      agentName,
      agentIconUrl,
      myRounds: mapScoreMatch ? Number(mapScoreMatch[2]) : null,
      enemyRounds: mapScoreMatch ? Number(mapScoreMatch[3]) : null,
      kills: k,
      deaths: d,
      assists: a,
      kdRatio,
      hsPercent: null,
      acs: null,
      ddDelta: null,
      placementLabel: null,
      isMvp: false,
      rrChange,
      hasRichDetail: false,
      fallbackNote: match.reason,
    };
  }

  const teamKey = String(player.team || '').toLowerCase();
  const blueWon = detail?.teams?.blue?.rounds_won ?? null;
  const redWon = detail?.teams?.red?.rounds_won ?? null;
  const myRounds = teamKey === 'red' ? redWon : blueWon;
  const enemyRounds = teamKey === 'red' ? blueWon : redWon;
  const totalRounds = Math.max(
    1,
    Number(detail?.metadata?.rounds_played || ((blueWon || 0) + (redWon || 0)) || 1)
  );

  const kills = Number(player.stats?.kills ?? 0);
  const deaths = Number(player.stats?.deaths ?? 0);
  const assists = Number(player.stats?.assists ?? 0);
  const kdRatio = deaths === 0 ? kills : Number((kills / deaths).toFixed(1));

  const headshots = Number(player.stats?.headshots ?? 0);
  const bodyshots = Number(player.stats?.bodyshots ?? 0);
  const legshots = Number(player.stats?.legshots ?? 0);
  const totalShots = headshots + bodyshots + legshots;
  const hsPercent = totalShots > 0 ? Math.round((headshots / totalShots) * 100) : null;

  const score = Number(player.stats?.score ?? 0);
  const acs = score > 0 ? Math.round(score / totalRounds) : null;

  const dmgMade = typeof player.damage_made === 'number' ? player.damage_made : null;
  const dmgRec = typeof player.damage_received === 'number' ? player.damage_received : null;
  const ddDelta =
    dmgMade !== null && dmgRec !== null ? Math.round((dmgMade - dmgRec) / totalRounds) : null;

  // Placement among all 10 players by score (ACS)
  const sortedByScore = [...allPlayers].sort(
    (a, b) => Number(b.stats?.score || 0) - Number(a.stats?.score || 0)
  );
  const rankIdx = sortedByScore.findIndex((p) => p === player);
  const placementLabel = rankIdx >= 0 ? formatPlacement(rankIdx + 1) : null;

  return {
    isWin,
    mapName,
    modeLabel,
    relativeTime: formatRelativeTimeVi(timestamp),
    agentName,
    agentIconUrl,
    myRounds,
    enemyRounds,
    kills,
    deaths,
    assists,
    kdRatio,
    hsPercent,
    acs,
    ddDelta,
    placementLabel,
    isMvp: rankIdx === 0,
    rrChange,
    hasRichDetail: true,
  };
}
