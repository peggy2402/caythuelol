import { Injectable, BadRequestException, NotFoundException, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { v2 as cloudinary } from 'cloudinary';
import axios from 'axios';

import { ISystemSetting } from '../../../database/schemas/SystemSetting';
import { IBoosterProfile } from '../../../database/schemas/BoosterProfile';
import { decryptSecret } from '../../../common/utils/crypto.util';
import aovHeroesData from '../../../common/data/aov_heroes.json';
import {
  RiotPlayerLookupDto,
  RiotMatchLookupDto,
  ValorantPlayerLookupDto,
  ValorantMatchLookupDto,
} from '../dto/riot.dto';

@Injectable()
export class RiotLookupService {
  private readonly logger = new Logger(RiotLookupService.name);
  private cachedDDragonVersion: string | null = null;
  private lastVersionFetchTime = 0;
  private championCache: Map<string, { data: any[]; timestamp: number }> = new Map();

  constructor(
    @InjectModel('SystemSetting') private settingModel: Model<ISystemSetting>,
  ) {}

  async getLatestDDragonVersion(): Promise<string> {
    const now = Date.now();
    // Cache version trong 6 giờ
    if (this.cachedDDragonVersion && now - this.lastVersionFetchTime < 6 * 3600 * 1000) {
      return this.cachedDDragonVersion;
    }

    try {
      const res = await axios.get('https://ddragon.leagueoflegends.com/api/versions.json', {
        timeout: 5000,
      });
      if (Array.isArray(res.data) && res.data.length > 0 && typeof res.data[0] === 'string') {
        this.cachedDDragonVersion = res.data[0];
        this.lastVersionFetchTime = now;
        return this.cachedDDragonVersion;
      }
    } catch (err: any) {
      // Fallback nếu Riot DDragon API tạm thời không phản hồi
    }

    return this.cachedDDragonVersion || '16.23.1';
  }

  async getDDragonVersions(): Promise<string[]> {
    try {
      const res = await axios.get('https://ddragon.leagueoflegends.com/api/versions.json', {
        timeout: 5000,
      });
      if (Array.isArray(res.data) && res.data.length > 0) {
        if (typeof res.data[0] === 'string') {
          this.cachedDDragonVersion = res.data[0];
          this.lastVersionFetchTime = Date.now();
        }
        return res.data;
      }
    } catch {
      // Fallback
    }
    return [this.cachedDDragonVersion || '16.23.1'];
  }

  async getChampions(lang?: string, customVersion?: string) {
    // Chuẩn hoá ngôn ngữ: hỗ trợ 'vi_VN', 'en_US', 'vi', 'en', mặc định ưu tiên 'vi_VN'
    let normalizedLang = 'vi_VN';
    if (lang) {
      const lower = lang.toLowerCase();
      if (lower.startsWith('en')) {
        normalizedLang = 'en_US';
      } else if (lower.startsWith('vi') || lower.startsWith('vn')) {
        normalizedLang = 'vi_VN';
      } else {
        normalizedLang = lang;
      }
    }

    const version = customVersion?.trim() || (await this.getLatestDDragonVersion());
    const cacheKey = `${version}_${normalizedLang}`;
    const now = Date.now();

    // Check in-memory cache (TTL: 6 giờ)
    const cached = this.championCache.get(cacheKey);
    if (cached && now - cached.timestamp < 6 * 3600 * 1000) {
      return cached.data;
    }

    try {
      // Tải danh sách tướng động theo phiên bản Riot mới nhất và ngôn ngữ
      const url = `https://ddragon.leagueoflegends.com/cdn/${version}/data/${normalizedLang}/champion.json`;
      let res;
      try {
        res = await axios.get(url, { timeout: 8000 });
      } catch (fetchErr) {
        // Nếu fetch bản tiếng Việt vi_VN lỗi (ví dụ patch mới chưa kịp có locale vi), tự động fallback sang en_US
        if (normalizedLang !== 'en_US') {
          const fallbackUrl = `https://ddragon.leagueoflegends.com/cdn/${version}/data/en_US/champion.json`;
          res = await axios.get(fallbackUrl, { timeout: 8000 });
        } else {
          throw fetchErr;
        }
      }

      const raw = res.data;
      const dataObj = raw?.data || {};
      const activeVersion = raw?.version || version;

      const list = Object.values(dataObj).map((c: any) => ({
        ...c,
        version: activeVersion,
        imageUrl: `https://ddragon.leagueoflegends.com/cdn/${activeVersion}/img/champion/${c.image?.full || c.id + '.png'}`,
      }));

      // Lưu vào cache
      this.championCache.set(cacheKey, { data: list, timestamp: now });
      return list;
    } catch (err: any) {
      // Nếu có cache cũ thì trả về tránh gián đoạn UI
      const stale = this.championCache.get(cacheKey);
      if (stale) return stale.data;
      return [];
    }
  }


  private estimateLolLeagueGain(league: any) {
    const wins = Math.max(0, Number(league?.wins ?? 0));
    const losses = Math.max(0, Number(league?.losses ?? 0));
    const totalGames = wins + losses;
    const winRate = totalGames > 0 ? Math.round((wins / totalGames) * 1000) / 10 : 50;
    const isVeteran = Boolean(league?.veteran);
    const isHotStreak = Boolean(league?.hotStreak);

    let recommendedGainId: '25_PLUS' | '20_24' | '15_19' | 'UNDER_15' = '20_24';
    let summary = '';

    if (totalGames < 10) {
      recommendedGainId = '20_24';
      summary =
        totalGames > 0
          ? `Mới đánh ${totalGames} trận (${wins}W/${losses}L) — áp dụng mức tiêu chuẩn 20–24 LP (không tự chiết khấu -10%).`
          : 'Chưa có lịch sử xếp hạng mùa này — áp dụng mức tiêu chuẩn 20–24 LP.';
    } else if ((totalGames >= 60 && winRate < 45) || (isVeteran && winRate < 46)) {
      recommendedGainId = 'UNDER_15';
      summary = `Cảnh báo Hell Elo (${wins}W/${losses}L · ${winRate}% WR${isVeteran ? ' · Kẹt bậc >100 trận' : ''}) — khóa tối đa mức < 15 LP.`;
    } else if ((totalGames >= 40 && winRate < 49) || (isVeteran && winRate < 50)) {
      recommendedGainId = '15_19';
      summary = `MMR dưới chuẩn (${wins}W/${losses}L · ${winRate}% WR${isVeteran ? ' · Veteran' : ''}) — khóa tối đa mức 15–19 LP.`;
    } else if ((winRate >= 58 && totalGames >= 12) || (isHotStreak && winRate >= 54 && totalGames >= 15)) {
      recommendedGainId = '25_PLUS';
      summary = `MMR cao (${wins}W/${losses}L · ${winRate}% WR${isHotStreak ? ' · Chuỗi thắng' : ''}) — đủ điều kiện mức ≥ 25 LP (-10%).`;
    } else {
      recommendedGainId = '20_24';
      summary = `MMR tiêu chuẩn (${wins}W/${losses}L · ${winRate}% WR) — khóa tối đa mức 20–24 LP.`;
    }

    return {
      recommendedGainId,
      lockMode: 'FLOOR' as const,
      source: totalGames > 0 ? ('lol_league_stats' as const) : ('lol_default' as const),
      sampleSize: totalGames,
      winRate,
      totalGames,
      isVeteran,
      isHotStreak,
      summary,
    };
  }

  /**
   * Phân tích mức RR Gain thực tế từ HenrikDev v1/mmr-history (20 trận Competitive gần nhất).
   * Dùng Trung vị (Median) RR thắng để tránh nhiễu 1 trận Performance Bonus.
   * Chế độ khóa cứng (STRICT): Tự động áp dụng mức RR thực tế, triệt tiêu 100% gian lận Hell Elo.
   */

  async getRiotPlayer(dto: any) {
    const server = dto.server || 'VN';
    let gameName = dto.gameName || '';
    let tagLine = dto.tagLine || '';

    if (dto.name) {
      const parts = String(dto.name).split('#');
      gameName = parts[0]?.trim() || '';
      tagLine = parts[1]?.trim() || '';
    }

    const SERVER_TO_PLATFORM: Record<string, string> = {
      VN: 'VN2', KR: 'KR', JP: 'JP1', NA: 'NA1', EUW: 'EUW1', EUNE: 'EUN1', OC: 'OC1',
      BR: 'BR1', LAS: 'LA2', LAN: 'LA1', RU: 'RU', TR: 'TR1', PH: 'PH2', SG: 'SG2',
      TH: 'TH2', TW: 'TW2',
    };

    const PLATFORM_TO_ACCOUNT_REGION: Record<string, string> = {
      VN2: 'asia', SG2: 'asia', PH2: 'asia', TH2: 'asia', TW2: 'asia', KR: 'asia', JP1: 'asia',
      NA1: 'americas', BR1: 'americas', LA1: 'americas', LA2: 'americas', OC1: 'americas',
      EUW1: 'europe', EUN1: 'europe', TR1: 'europe', RU: 'europe',
    };

    const platformId = SERVER_TO_PLATFORM[server.toUpperCase()] || 'VN2';
    const accountRegion = PLATFORM_TO_ACCOUNT_REGION[platformId] || 'asia';
    if (!tagLine) tagLine = platformId === 'VN2' ? 'VN2' : 'RIOT';

    const riotKeySettings = await this.settingModel.find({
      key: { $in: ['RIOT_API_KEY', 'riot_api_key'] },
    }).lean();

    let apiKey = '';
    for (const s of riotKeySettings) {
      const val = typeof s?.value === 'string' ? s.value.trim() : '';
      if (val) {
        apiKey = val;
        break;
      }
    }
    if (!apiKey) {
      apiKey = (process.env.RIOT_API_KEY || '').trim();
    }
    apiKey = decryptSecret(apiKey);

    let mockReason = 'Hệ thống đang bận. Vui lòng thử lại sau!';

    if (apiKey) {
      try {
        const headers = { 'X-Riot-Token': apiKey };
        const accountUrl = `https://${accountRegion}.api.riotgames.com/riot/account/v1/accounts/by-riot-id/${encodeURIComponent(
          gameName,
        )}/${encodeURIComponent(tagLine)}?api_key=${apiKey}`;
        const accountRes = await axios.get(accountUrl, { headers });
        const accountData = accountRes.data;

        if (accountData?.puuid) {
          const leagueUrl = `https://${platformId.toLowerCase()}.api.riotgames.com/lol/league/v4/entries/by-puuid/${accountData.puuid}?api_key=${apiKey}`;
          const summonerUrl = `https://${platformId.toLowerCase()}.api.riotgames.com/lol/summoner/v4/summoners/by-puuid/${accountData.puuid}?api_key=${apiKey}`;

          const PLATFORM_TO_MATCH_REGION: Record<string, string> = {
            VN2: 'sea', SG2: 'sea', PH2: 'sea', TH2: 'sea', TW2: 'sea', OC1: 'sea',
            KR: 'asia', JP1: 'asia',
            NA1: 'americas', BR1: 'americas', LA1: 'americas', LA2: 'americas',
            EUW1: 'europe', EUN1: 'europe', TR1: 'europe', RU: 'europe',
          };
          const matchRegion = PLATFORM_TO_MATCH_REGION[platformId] || 'sea';

          const targetQueue = (dto.queueType || dto.queue_type || '').toUpperCase();
          let queueQuery = '';
          if (targetQueue === 'ALL') {
            queueQuery = '';
          } else if (['SOLO', 'SOLO_DUO', 'RANKED_SOLO_5X5', 'RANK_SOLO'].includes(targetQueue)) {
            queueQuery = '&queue=420';
          } else if (['FLEX', 'RANKED_FLEX_SR', 'RANK_FLEX'].includes(targetQueue)) {
            queueQuery = '&queue=440';
          } else {
            queueQuery = '&type=ranked';
          }
          const matchHistoryUrl = `https://${matchRegion}.api.riotgames.com/lol/match/v5/matches/by-puuid/${accountData.puuid}/ids?start=0&count=20${queueQuery}&api_key=${apiKey}`;

          let activeServer = server.toUpperCase();
          let activePlatformId = platformId;
          let activeMatchRegion = matchRegion;
          let serverAutoDetected = false;

          // Gọi song song League-V4, Summoner-V4 (lấy summonerLevel) & Match-V5
          let summonerNotFound = false;
          let [leagueRes, summonerSettled, matchHistorySettled] = await Promise.all([
            axios.get(leagueUrl, { headers }).catch(() => ({ data: [] })),
            axios.get(summonerUrl, { headers }).catch((sErr: any) => {
              if (sErr?.response?.status === 404) {
                summonerNotFound = true;
              }
              return null;
            }),
            axios.get(matchHistoryUrl, { headers }).catch((mErr: any) => {
              console.warn('[Riot Match History Error]:', mErr.message);
              return null;
            }),
          ]);

          // Tự động dò sang các cụm máy chủ LMHT phổ biến khác nếu server đang chọn trả về 404
          if (summonerNotFound) {
            const PROBE_SERVERS: Array<{ code: string; platform: string }> = [
              { code: 'VN', platform: 'VN2' },
              { code: 'TW', platform: 'TW2' },
              { code: 'SG', platform: 'SG2' },
              { code: 'KR', platform: 'KR' },
              { code: 'JP', platform: 'JP1' },
              { code: 'NA', platform: 'NA1' },
              { code: 'EUW', platform: 'EUW1' },
              { code: 'OC', platform: 'OC1' },
              { code: 'TH', platform: 'TH2' },
              { code: 'PH', platform: 'PH2' },
            ].filter((s) => s.platform !== platformId);

            const probeResults = await Promise.allSettled(
              PROBE_SERVERS.map((s) =>
                axios
                  .get(
                    `https://${s.platform.toLowerCase()}.api.riotgames.com/lol/summoner/v4/summoners/by-puuid/${accountData.puuid}?api_key=${apiKey}`,
                    { headers, timeout: 3000 },
                  )
                  .then((res) => ({ ...s, res })),
              ),
            );

            const matchedProbe = probeResults.find(
              (r): r is PromiseFulfilledResult<{ code: string; platform: string; res: any }> =>
                r.status === 'fulfilled' &&
                typeof r.value?.res?.data?.summonerLevel === 'number',
            );

            if (matchedProbe) {
              activeServer = matchedProbe.value.code;
              activePlatformId = matchedProbe.value.platform;
              activeMatchRegion = PLATFORM_TO_MATCH_REGION[activePlatformId] || 'sea';
              summonerSettled = matchedProbe.value.res;
              serverAutoDetected = true;

              const retryLeagueUrl = `https://${activePlatformId.toLowerCase()}.api.riotgames.com/lol/league/v4/entries/by-puuid/${accountData.puuid}?api_key=${apiKey}`;
              const retryMatchUrl = `https://${activeMatchRegion}.api.riotgames.com/lol/match/v5/matches/by-puuid/${accountData.puuid}/ids?start=0&count=20${queueQuery}&api_key=${apiKey}`;
              const [retryLeagueRes, retryMatchRes] = await Promise.all([
                axios.get(retryLeagueUrl, { headers }).catch(() => ({ data: [] })),
                axios.get(retryMatchUrl, { headers }).catch(() => null),
              ]);
              leagueRes = retryLeagueRes;
              matchHistorySettled = retryMatchRes;
            } else {
              const msg = `Tài khoản Riot "${accountData.gameName}#${accountData.tagLine}" chưa từng tạo hồ sơ Liên Minh Huyền Thoại trên bất kỳ máy chủ nào (tài khoản này chỉ chơi Valorant hoặc tựa game Riot khác).`;
              return {
                success: false,
                isMock: false,
                code: 'LOL_PROFILE_NOT_FOUND',
                message: msg,
                mockReason: msg,
              };
            }
          }

          const rawLeagues = leagueRes.data || [];
          const baseLeagues = rawLeagues.length > 0 ? rawLeagues : [
            {
              queueType: 'RANKED_SOLO_5x5',
              tier: 'UNRANKED',
              rank: '',
              leaguePoints: 0,
              wins: 0,
              losses: 0,
            },
          ];
          const leagues = baseLeagues.map((l: any) => ({
            ...l,
            gainAnalysis: this.estimateLolLeagueGain(l),
          }));

          const recentMatches: string[] = Array.isArray(matchHistorySettled?.data)
            ? matchHistorySettled.data
            : [];

          // Nếu caller yêu cầu chi tiết trận (VD: modal Cập nhật trận đấu của Booster), lấy song song 10 trận gần nhất
          let recentMatchDetails: any[] = [];
          if (dto.includeMatchDetails && recentMatches.length > 0) {
            const topIds = recentMatches.slice(0, 10);
            const detailResults = await Promise.allSettled(
              topIds.map((mId) =>
                axios.get(
                  `https://${activeMatchRegion}.api.riotgames.com/lol/match/v5/matches/${encodeURIComponent(mId)}?api_key=${apiKey}`,
                  { headers, timeout: 6000 },
                ),
              ),
            );
            recentMatchDetails = detailResults
              .map((res, idx) => {
                if (res.status !== 'fulfilled' || !res.value?.data?.info) return null;
                const matchData = res.value.data;
                const info = matchData.info;
                const participants: any[] = Array.isArray(info.participants) ? info.participants : [];
                const p = participants.find((item: any) => item?.puuid === accountData.puuid);
                if (!p) return null;
                const matchId = matchData.metadata?.matchId || topIds[idx];
                const kills = Number(p.kills || 0);
                const deaths = Number(p.deaths || 0);
                const assists = Number(p.assists || 0);
                const cs = Number(p.totalMinionsKilled || 0) + Number(p.neutralMinionsKilled || 0);
                const qId = Number(info.queueId || 0);
                const QUEUE_LABEL_MAP: Record<number, string> = {
                  420: 'Đơn / Đôi',
                  440: 'Linh Hoạt',
                  450: 'ARAM',
                  400: 'Đấu Thường',
                  430: 'Đấu Thường',
                  490: 'Đấu Nhanh',
                  1700: 'Võ Đài',
                  900: 'ARURF',
                  1900: 'URF',
                  830: 'Đấu với Máy',
                  840: 'Đấu với Máy',
                  850: 'Đấu với Máy',
                  870: 'Đấu với Máy',
                  880: 'Đấu với Máy',
                  890: 'Đấu với Máy',
                };
                const queueName = QUEUE_LABEL_MAP[qId] || (info.gameMode === 'ARAM' ? 'ARAM' : 'Đấu Thường');
                return {
                  matchId,
                  champion: p.championName || 'Champion',
                  agent: p.championName || 'Champion',
                  result: p.win ? 'WIN' : 'LOSS',
                  kda: `${kills}/${deaths}/${assists}`,
                  kills,
                  deaths,
                  assists,
                  cs,
                  durationMinutes: Math.round(Number(info.gameDuration || 0) / 60),
                  gameStart: new Date(info.gameStartTimestamp || info.gameCreation || Date.now()).toISOString(),
                  queueId: qId,
                  map: queueName,
                  score: `${cs} CS`,
                  detail: matchData,
                };
              })
              .filter(Boolean);
          }

          const rawSummonerLevel = summonerSettled?.data?.summonerLevel;
          const accountLevel =
            typeof rawSummonerLevel === 'number' && Number.isFinite(rawSummonerLevel)
              ? rawSummonerLevel
              : null;

          const reqQueueKey = (dto.queueType || dto.queue_type || '').toUpperCase().includes('FLEX')
            ? 'RANKED_FLEX_SR'
            : 'RANKED_SOLO_5x5';
          const primaryLeague =
            leagues.find((l: any) => l.queueType === reqQueueKey) || leagues[0];

          return {
            success: true,
            isMock: false,
            leagues,
            gainAnalysis: primaryLeague?.gainAnalysis || this.estimateLolLeagueGain(null),
            accountLevel,
            minRankedLevel: 30,
            detectedServer: activeServer,
            serverAutoDetected,
            puuid: accountData.puuid,
            gameName: accountData.gameName,
            tagLine: accountData.tagLine,
            recentMatches,
            recentMatchDetails,
          };
        }
      } catch (err: any) {
        const status = err.response?.status;
        console.error(`[Riot API Player Error]: HTTP ${status}`, err.response?.data || err.message);
        if (status === 401 || status === 403) {
          mockReason = 'Hệ thống đang bận. Vui lòng thử lại sau!';
        } else if (status === 404) {
          mockReason = `Không tìm thấy người chơi "${gameName}#${tagLine}" trên Riot Server ${server}.`;
        } else {
          mockReason = 'Hệ thống đang bận. Vui lòng thử lại sau!';
        }

        return {
          success: false,
          isMock: false,
          code: status === 404 ? 'PLAYER_NOT_FOUND' : 'LOOKUP_UNAVAILABLE',
          message: mockReason,
          mockReason,
        };
      }
    }

    // Fallback thông minh: Giả lập dữ liệu rank hợp lệ để trải nghiệm người dùng không bị tắc nghẽn
    return {
      success: true,
      isMock: true,
      mockReason,
      puuid: 'mock_puuid_' + Date.now(),
      gameName: gameName || 'Mary Tái Lâm',
      tagLine: tagLine || '2003',
      recentMatches: [
        'VN2_1640656388',
        'VN2_1640608730',
        'VN2_1640571634',
        'VN2_1640492570',
        'VN2_1640449961',
      ],
      leagues: [
        {
          queueType: 'RANKED_SOLO_5x5',
          tier: 'EMERALD',
          rank: 'II',
          leaguePoints: 45,
          wins: 38,
          losses: 22,
        },
        {
          queueType: 'RANKED_FLEX_SR',
          tier: 'PLATINUM',
          rank: 'I',
          leaguePoints: 65,
          wins: 25,
          losses: 15,
        },
      ],
    };
  }

  async getRiotMatch(dto: any) {
    const matchId = typeof dto === 'string' ? dto : dto?.matchId;
    const server = dto?.server;
    const targetName = dto?.targetName;

    if (!matchId) throw new BadRequestException('Vui lòng cung cấp ID trận đấu');

    const SERVER_TO_PLATFORM: Record<string, string> = {
      VN: 'VN2', KR: 'KR', JP: 'JP1', NA: 'NA1', EUW: 'EUW1', EUNE: 'EUN1', OC: 'OC1',
      BR: 'BR1', LAS: 'LA2', LAN: 'LA1', RU: 'RU', TR: 'TR1', PH: 'PH2', SG: 'SG2',
      TH: 'TH2', TW: 'TW2',
    };

    const PLATFORM_TO_MATCH_REGION: Record<string, string> = {
      VN2: 'sea', SG2: 'sea', PH2: 'sea', TH2: 'sea', TW2: 'sea', OC1: 'sea',
      KR: 'asia', JP1: 'asia',
      NA1: 'americas', BR1: 'americas', LA1: 'americas', LA2: 'americas',
      EUW1: 'europe', EUN1: 'europe', TR1: 'europe', RU: 'europe',
    };

    const riotKeySettings = await this.settingModel.find({
      key: { $in: ['RIOT_API_KEY', 'riot_api_key'] },
    }).lean();

    let apiKey = '';
    for (const s of riotKeySettings) {
      const val = typeof s?.value === 'string' ? s.value.trim() : '';
      if (val) {
        apiKey = val;
        break;
      }
    }
    if (!apiKey) {
      apiKey = (process.env.RIOT_API_KEY || '').trim();
    }
    apiKey = decryptSecret(apiKey);

    let platformId = 'VN2';
    if (server && SERVER_TO_PLATFORM[server.toUpperCase()]) {
      platformId = SERVER_TO_PLATFORM[server.toUpperCase()];
    } else if (matchId.includes('_')) {
      platformId = matchId.split('_')[0].toUpperCase();
    }

    const matchRegion = PLATFORM_TO_MATCH_REGION[platformId] || 'sea';
    const formattedMatchId = matchId.includes('_') ? matchId.trim() : `${platformId}_${matchId.trim()}`;

    if (!apiKey) {
      // Mock fallback nếu chưa có Riot API Key
      return {
        success: true,
        isMock: true,
        match: {
          matchId: formattedMatchId,
          gameMode: 'CLASSIC',
          gameDuration: 1845,
          win: true,
        },
        participant: {
          championName: 'Lee Sin',
          win: true,
          kills: 7,
          deaths: 2,
          assists: 8,
          riotIdGameName: targetName || 'Player',
          riotIdTagline: 'VN2',
        },
        leagueInfo: {
          queueType: 'RANKED_SOLO_5x5',
          tier: 'PLATINUM',
          rank: 'I',
          leaguePoints: 85,
        },
      };
    }

    try {
      const headers = { 'X-Riot-Token': apiKey };
      const matchUrl = `https://${matchRegion}.api.riotgames.com/lol/match/v5/matches/${formattedMatchId}?api_key=${apiKey}`;
      const matchRes = await axios.get(matchUrl, { headers });
      const data = matchRes.data;

      let leagueInfo = null;
      let participant = null;

      if (data.info?.participants) {
        if (targetName) {
          const cleanTarget = targetName.toLowerCase().replace(/\s/g, '').replace('#', '');
          participant = data.info.participants.find((p: any) => {
            const pName = (p.riotIdGameName || p.summonerName || '').toLowerCase().replace(/\s/g, '');
            const pTag = (p.riotIdTagline || '').toLowerCase();
            const fullName = pName + pTag;
            return fullName.includes(cleanTarget) || cleanTarget.includes(pName);
          });
        }

        // Nếu không truyền targetName hoặc tìm không ra, nhưng có danh sách -> lấy người chơi đầu tiên hoặc giữ null
        if (participant && participant.puuid) {
          try {
            const leagueUrl = `https://${platformId.toLowerCase()}.api.riotgames.com/lol/league/v4/entries/by-puuid/${participant.puuid}?api_key=${apiKey}`;
            const leagueRes = await axios.get(leagueUrl, { headers });
            const leagues = leagueRes.data || [];

            const isFlex = data.info.queueId === 440;
            const primaryQueue = isFlex ? 'RANKED_FLEX_SR' : 'RANKED_SOLO_5x5';
            const fallbackQueue = isFlex ? 'RANKED_SOLO_5x5' : 'RANKED_FLEX_SR';

            leagueInfo =
              leagues.find((l: any) => l.queueType === primaryQueue) ||
              leagues.find((l: any) => l.queueType === fallbackQueue);
          } catch (leagueErr: any) {
            console.warn('[Riot League V4 Error]:', leagueErr.message);
          }
        }
      }

      return {
        success: true,
        match: data,
        leagueInfo,
        participant: participant
          ? {
              championName: participant.championName,
              win: participant.win,
              kills: participant.kills,
              deaths: participant.deaths,
              assists: participant.assists,
              riotIdGameName: participant.riotIdGameName,
              riotIdTagline: participant.riotIdTagline,
            }
          : null,
      };
    } catch (err: any) {
      const status = err.response?.status;
      console.error(`[Riot Match Error]: HTTP ${status}`, err.response?.data || err.message);
      if (status === 404) {
        throw new NotFoundException(`Không tìm thấy trận đấu "${formattedMatchId}" trên máy chủ Riot ${matchRegion.toUpperCase()}.`);
      } else {
        throw new BadRequestException('Hệ thống đang bận. Vui lòng thử lại sau!');
      }
    }
  }

  // Helper lấy Valorant API Key từ DB hoặc .env
}
