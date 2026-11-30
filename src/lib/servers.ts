export interface GameServer {
  name: string;
  code: string;
  platformId: string;
  region: string;
  flag: string;
}

export const GAME_SERVERS: GameServer[] = [
  { name: 'Vietnam', code: 'VN', platformId: 'VN2', region: 'Vietnam', flag: '🇻🇳' },
  { name: 'Southeast Asia', code: 'SEA', platformId: 'SG2', region: 'Southeast Asia', flag: '🌏' },
  { name: 'North America', code: 'NA', platformId: 'NA1', region: 'North America', flag: '🇺🇸' },
  { name: 'Europe West', code: 'EUW', platformId: 'EUW1', region: 'Europe', flag: '🇪🇺' },
  { name: 'Europe Nordic & East', code: 'EUNE', platformId: 'EUN1', region: 'Europe', flag: '🇪🇺' },
  { name: 'Korea', code: 'KR', platformId: 'KR', region: 'Asia', flag: '🇰🇷' },
  { name: 'Japan', code: 'JP', platformId: 'JP1', region: 'Asia', flag: '🇯🇵' },
  { name: 'Taiwan', code: 'TW', platformId: 'TW2', region: 'Asia', flag: '🇹🇼' },
  { name: 'Oceania', code: 'OCE', platformId: 'OC1', region: 'Oceania', flag: '🇦🇺' },
  { name: 'Brazil', code: 'BR', platformId: 'BR1', region: 'Americas', flag: '🇧🇷' },
  { name: 'Latin America North', code: 'LAN', platformId: 'LA1', region: 'Americas', flag: '🇲🇽' },
  { name: 'Latin America South', code: 'LAS', platformId: 'LA2', region: 'Americas', flag: '🇨🇱' },
  { name: 'Türkiye', code: 'TR', platformId: 'TR1', region: 'Europe', flag: '🇹🇷' },
  { name: 'Russia', code: 'RU', platformId: 'RU', region: 'Europe', flag: '🇷🇺' },
  { name: 'Middle East', code: 'ME', platformId: 'ME1', region: 'Middle East', flag: '🇦🇪' },
  { name: 'Public Beta Environment', code: 'PBE', platformId: 'PBE', region: 'Americas', flag: '🧪' },
];

// Danh sách máy chủ (Shards) chính thức của VALORANT (Riot Games)
export const VALORANT_SERVERS: GameServer[] = [
  { name: 'Vietnam (VNG)', code: 'VN', platformId: 'AP', region: 'Asia-Pacific', flag: '🇻🇳' },
  { name: 'Asia-Pacific (SEA / HK / JP / OCE)', code: 'AP', platformId: 'AP', region: 'Asia-Pacific', flag: '🌏' },
  { name: 'Korea', code: 'KR', platformId: 'KR', region: 'Asia-Pacific', flag: '🇰🇷' },
  { name: 'North America', code: 'NA', platformId: 'NA', region: 'Americas', flag: '🇺🇸' },
  { name: 'Europe (EMEA / TR / ME)', code: 'EU', platformId: 'EU', region: 'Europe', flag: '🇪🇺' },
  { name: 'Brazil', code: 'BR', platformId: 'BR', region: 'Americas', flag: '🇧🇷' },
  { name: 'Latin America', code: 'LATAM', platformId: 'LATAM', region: 'Americas', flag: '🌎' },
];

export const AOV_SERVERS: GameServer[] = [
  { name: 'Vietnam', code: 'VN', platformId: 'VN', region: 'Vietnam', flag: '🇻🇳' },
  { name: 'Taiwan', code: 'TW', platformId: 'TW', region: 'Asia', flag: '🇹🇼' },
  { name: 'Southeast Asia', code: 'SEA', platformId: 'SEA', region: 'Southeast Asia', flag: '🌏' },
];

export function isValorantGame(game?: string): boolean {
  const g = (game || '').trim().toUpperCase();
  return g === 'VALORANT' || g === 'VAL';
}

export function isAovGame(game?: string): boolean {
  const g = (game || '').trim().toUpperCase();
  return ['AOV', 'LIENQUAN', 'LQM', 'ARENA_OF_VALOR'].includes(g);
}

export function getServersForGame(game?: string): GameServer[] {
  if (isValorantGame(game)) return VALORANT_SERVERS;
  if (isAovGame(game)) return AOV_SERVERS;
  return GAME_SERVERS;
}

export function getServerByCode(code?: string, game?: string): GameServer | undefined {
  if (!code) return undefined;
  const upper = code.trim().toUpperCase();
  const primaryList = game ? getServersForGame(game) : GAME_SERVERS;
  const match = primaryList.find((s) => s.code.toUpperCase() === upper || s.name.toUpperCase() === upper);
  if (match) return match;
  return [...VALORANT_SERVERS, ...GAME_SERVERS].find(
    (s) => s.code.toUpperCase() === upper || s.name.toUpperCase() === upper
  );
}
