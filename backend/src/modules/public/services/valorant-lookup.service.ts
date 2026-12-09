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
export class ValorantLookupService {
  private readonly logger = new Logger(ValorantLookupService.name);
  private valorantLeaderboardCache = new Map<
    string,
    { top1RR: number; top1Player?: string; source: 'live' | 'fallback'; expiresAt: number }
  >();
  private readonly VALORANT_LEADERBOARD_TTL_MS = 30 * 60 * 1000; // 30 phút
  private championCache: Map<string, { data: any[]; timestamp: number }> = new Map();

  constructor(
    @InjectModel('SystemSetting') private settingModel: Model<ISystemSetting>,
  ) {}

  async getValorantAgents(lang?: string) {
    const isEn = (lang || '').toLowerCase().startsWith('en');
    const valorantLang = isEn ? 'en-US' : 'vi-VN';
    const cacheKey = `valorant_agents_${valorantLang}`;
    const now = Date.now();

    const cached = this.championCache.get(cacheKey);
    if (cached && now - cached.timestamp < 24 * 3600 * 1000) {
      return cached.data;
    }

    try {
      const url = `https://valorant-api.com/v1/agents?isPlayableCharacter=true&language=${valorantLang}`;
      const res = await axios.get(url, { timeout: 8000 });
      if (res.data?.status === 200 && Array.isArray(res.data?.data)) {
        const list = res.data.data
          .filter((a: any) => a.isPlayableCharacter !== false)
          .map((a: any) => ({
            id: a.displayName,
            uuid: a.uuid,
            name: a.displayName,
            title: a.role?.displayName || 'Đặc vụ',
            imageUrl: a.displayIconSmall || a.displayIcon,
            displayIcon: a.displayIcon,
            fullPortrait: a.fullPortrait || a.bustPortrait,
            tags: [a.role?.displayName || 'Đặc vụ'],
            role: a.role ? { name: a.role.displayName, description: a.role.description } : null,
            description: a.description,
            info: {
              difficulty: a.role?.displayName === 'Đối đầu' ? 7 : 5,
              attack: a.role?.displayName === 'Đối đầu' ? 9 : 6,
              magic: a.role?.displayName === 'Khởi tranh' ? 8 : 4,
              defense: a.role?.displayName === 'Hộ vệ' ? 9 : 5,
            },
          }));

        this.championCache.set(cacheKey, { data: list, timestamp: now });
        return list;
      }
    } catch (err: any) {
      this.logger.warn(`Failed to fetch Valorant agents from valorant-api.com: ${err?.message}`);
      const stale = this.championCache.get(cacheKey);
      if (stale) return stale.data;
    }

    // Fallback nếu API ngoài gặp sự cố hoặc timeout
    return [
      { id: 'Jett', name: 'Jett', title: 'Đối đầu', imageUrl: 'https://media.valorant-api.com/agents/add6443a-41bd-e414-f6ad-e58d267f4e95/displayicon.png', tags: ['Đối đầu'] },
      { id: 'Reyna', name: 'Reyna', title: 'Đối đầu', imageUrl: 'https://media.valorant-api.com/agents/a3bfb854-4341-bb38-a779-d904e1b4a7e6/displayicon.png', tags: ['Đối đầu'] },
      { id: 'Raze', name: 'Raze', title: 'Đối đầu', imageUrl: 'https://media.valorant-api.com/agents/f94c3b30-42be-e959-889c-5aa313dba261/displayicon.png', tags: ['Đối đầu'] },
      { id: 'Phoenix', name: 'Phoenix', title: 'Đối đầu', imageUrl: 'https://media.valorant-api.com/agents/eb9333ab-405b-71b9-7e78-0f4016dd24c3/displayicon.png', tags: ['Đối đầu'] },
      { id: 'Yoru', name: 'Yoru', title: 'Đối đầu', imageUrl: 'https://media.valorant-api.com/agents/7f94d92c-4234-0a36-9646-3a87eb8b5c89/displayicon.png', tags: ['Đối đầu'] },
      { id: 'Neon', name: 'Neon', title: 'Đối đầu', imageUrl: 'https://media.valorant-api.com/agents/bb2a4828-46eb-8cd1-e765-15848195d73a/displayicon.png', tags: ['Đối đầu'] },
      { id: 'Iso', name: 'Iso', title: 'Đối đầu', imageUrl: 'https://media.valorant-api.com/agents/0e38b510-41a8-5780-5e8f-568b2a4f2d6c/displayicon.png', tags: ['Đối đầu'] },
      { id: 'Omen', name: 'Omen', title: 'Kiểm soát', imageUrl: 'https://media.valorant-api.com/agents/8e252d0a-4ee6-4ae8-a45b-49e40c50ca6e/displayicon.png', tags: ['Kiểm soát'] },
      { id: 'Brimstone', name: 'Brimstone', title: 'Kiểm soát', imageUrl: 'https://media.valorant-api.com/agents/9f0d8ba9-42c0-b18e-7521-bd08b783aac1/displayicon.png', tags: ['Kiểm soát'] },
      { id: 'Viper', name: 'Viper', title: 'Kiểm soát', imageUrl: 'https://media.valorant-api.com/agents/707eab51-4836-f488-046a-cda6bf494859/displayicon.png', tags: ['Kiểm soát'] },
      { id: 'Clove', name: 'Clove', title: 'Kiểm soát', imageUrl: 'https://media.valorant-api.com/agents/1dbf2edd-4729-0984-3115-ffb5dde52212/displayicon.png', tags: ['Kiểm soát'] },
      { id: 'Astra', name: 'Astra', title: 'Kiểm soát', imageUrl: 'https://media.valorant-api.com/agents/41fb69c4-4152-4e11-807e-399a0ed3514e/displayicon.png', tags: ['Kiểm soát'] },
      { id: 'Harbor', name: 'Harbor', title: 'Kiểm soát', imageUrl: 'https://media.valorant-api.com/agents/95b78d77-474e-98e4-20f3-618256e88918/displayicon.png', tags: ['Kiểm soát'] },
      { id: 'Sova', name: 'Sova', title: 'Khởi tranh', imageUrl: 'https://media.valorant-api.com/agents/320745e4-4ed9-8888-4441-f09b4e02b785/displayicon.png', tags: ['Khởi tranh'] },
      { id: 'Fade', name: 'Fade', title: 'Khởi tranh', imageUrl: 'https://media.valorant-api.com/agents/dade69b4-4f5a-8528-247b-219e5a1facd6/displayicon.png', tags: ['Khởi tranh'] },
      { id: 'Breach', name: 'Breach', title: 'Khởi tranh', imageUrl: 'https://media.valorant-api.com/agents/5f8d3a7f-467b-97f3-062c-13acf203c006/displayicon.png', tags: ['Khởi tranh'] },
      { id: 'Skye', name: 'Skye', title: 'Khởi tranh', imageUrl: 'https://media.valorant-api.com/agents/6f2a04ca-43e0-be17-7f36-b3908627744d/displayicon.png', tags: ['Khởi tranh'] },
      { id: 'KAY/O', name: 'KAY/O', title: 'Khởi tranh', imageUrl: 'https://media.valorant-api.com/agents/601db835-4377-804b-8ac4-e492df96330d/displayicon.png', tags: ['Khởi tranh'] },
      { id: 'Gekko', name: 'Gekko', title: 'Khởi tranh', imageUrl: 'https://media.valorant-api.com/agents/e370fa57-4757-3604-3648-499e1f642d3f/displayicon.png', tags: ['Khởi tranh'] },
      { id: 'Sage', name: 'Sage', title: 'Hộ vệ', imageUrl: 'https://media.valorant-api.com/agents/569fdd95-4d10-43ab-ca70-79becc718b46/displayicon.png', tags: ['Hộ vệ'] },
      { id: 'Killjoy', name: 'Killjoy', title: 'Hộ vệ', imageUrl: 'https://media.valorant-api.com/agents/1e58de9c-4950-5125-93e9-a0aee9f98746/displayicon.png', tags: ['Hộ vệ'] },
      { id: 'Cypher', name: 'Cypher', title: 'Hộ vệ', imageUrl: 'https://media.valorant-api.com/agents/117ed9e3-49f3-6512-3ccf-0cada7e3823b/displayicon.png', tags: ['Hộ vệ'] },
      { id: 'Chamber', name: 'Chamber', title: 'Hộ vệ', imageUrl: 'https://media.valorant-api.com/agents/22697a3d-45bf-8dd7-4fec-84a9e28c69d7/displayicon.png', tags: ['Hộ vệ'] },
      { id: 'Deadlock', name: 'Deadlock', title: 'Hộ vệ', imageUrl: 'https://media.valorant-api.com/agents/cc8b64c8-4b25-4ff9-6e7f-37b4da43d235/displayicon.png', tags: ['Hộ vệ'] },
      { id: 'Vyse', name: 'Vyse', title: 'Hộ vệ', imageUrl: 'https://media.valorant-api.com/agents/efba5359-4016-a1e5-7626-b1ae76895940/displayicon.png', tags: ['Hộ vệ'] },
    ];
  }


  private analyzeValorantMmrHistory(historyItems: any[]) {
    const valid = Array.isArray(historyItems) ? historyItems : [];
    const winGains: number[] = [];
    const lossDrops: number[] = [];

    for (const item of valid) {
      const change = Number(item?.mmr_change_to_last_game ?? item?.rr_change ?? 0);
      if (!Number.isFinite(change) || change === 0) continue;
      if (change > 0 && winGains.length < 10) {
        winGains.push(change);
      } else if (change < 0 && lossDrops.length < 10) {
        lossDrops.push(Math.abs(change));
      }
    }

    if (winGains.length === 0) {
      return {
        recommendedGainId: '20_24' as const,
        lockMode: 'STRICT' as const,
        source: 'valorant_fallback' as const,
        sampleSize: 0,
        recentWinGains: [] as number[],
        summary: 'Chưa có lịch sử trận thắng Competitive gần đây — áp dụng mức tiêu chuẩn 20–24 RR (0%).',
      };
    }

    const sortedWins = [...winGains].sort((a, b) => a - b);
    const mid = Math.floor(sortedWins.length / 2);
    const medianWinGain = Math.round(
      sortedWins.length % 2 !== 0
        ? sortedWins[mid]
        : (sortedWins[mid - 1] + sortedWins[mid]) / 2,
    );
    const avgLossDrop =
      lossDrops.length > 0
        ? Math.round(lossDrops.reduce((sum, v) => sum + v, 0) / lossDrops.length)
        : undefined;

    let recommendedGainId: '25_PLUS' | '20_24' | '15_19' | 'UNDER_15';
    if (medianWinGain >= 25) {
      recommendedGainId = '25_PLUS';
    } else if (medianWinGain >= 20) {
      recommendedGainId = '20_24';
    } else if (medianWinGain >= 15) {
      recommendedGainId = '15_19';
    } else {
      recommendedGainId = 'UNDER_15';
    }

    // Cảnh báo Hell Elo bất đối xứng: thắng cộng thấp (<= 17 RR) nhưng thua trừ nặng hơn thắng >= 8 RR
    const isAsymmetricHellElo = Boolean(
      avgLossDrop && medianWinGain <= 17 && avgLossDrop - medianWinGain >= 8,
    );
    if (isAsymmetricHellElo && recommendedGainId === '15_19') {
      recommendedGainId = 'UNDER_15';
    }

    const lossNote = avgLossDrop ? ` · Thua TB -${avgLossDrop} RR` : '';
    const asymNote = isAsymmetricHellElo ? ' (Lệch MMR âm nặng)' : '';

    return {
      recommendedGainId,
      lockMode: 'STRICT' as const,
      source: 'valorant_mmr_history' as const,
      sampleSize: winGains.length,
      medianWinGain,
      avgLossDrop,
      recentWinGains: winGains.slice(0, 6),
      summary: `Xác thực từ ${winGains.length} trận thắng gần nhất: Trung vị +${medianWinGain} RR/ván${lossNote}${asymNote}.`,
    };
  }


  private async getValorantApiKey(): Promise<string> {
    const valKeySettings = await this.settingModel.find({
      key: { $in: ['VALORANT_API_KEY', 'HENRIKDEV_API_KEY', 'valorant_api_key', 'henrikdev_api_key'] },
    }).lean();

    for (const s of valKeySettings) {
      const val = typeof s?.value === 'string' ? s.value.trim() : '';
      if (val) return decryptSecret(val);
    }
    const envKey = (process.env.HENRIKDEV_API_KEY || process.env.VALORANT_API_KEY || '').trim();
    return decryptSecret(envKey);
  }

  private resolveValorantRegion(server?: string): string {
    const s = (server || 'ap').toLowerCase().trim();
    if (['ap', 'na', 'eu', 'kr', 'latam', 'br'].includes(s)) return s;
    if (['vn', 'sea', 'jp', 'tw', 'sg', 'th', 'ph', 'oc'].includes(s)) return 'ap';
    return 'ap';
  }

  /**
   * Lấy mức RR của Top 1 Leaderboard Valorant theo khu vực (cache 30 phút).
   * Dùng làm giới hạn maxRR động cho gói Cày Điểm RR (Immortal 3 -> Radiant).
   * Fallback an toàn về 2000 RR nếu API không phản hồi.
   */
  async getValorantLeaderboardTopRR(server?: string): Promise<{
    region: string;
    top1RR: number;
    maxRR: number;
    top1Player?: string;
    source: 'live' | 'fallback';
  }> {
    const region = this.resolveValorantRegion(server);
    const cached = this.valorantLeaderboardCache.get(region);
    if (cached && Date.now() < cached.expiresAt) {
      return {
        region,
        top1RR: cached.top1RR,
        maxRR: Math.max(550, cached.top1RR),
        top1Player: cached.top1Player,
        source: cached.source,
      };
    }

    const FALLBACK_RR = 2000;
    const apiKey = await this.getValorantApiKey();
    if (!apiKey) {
      return { region, top1RR: FALLBACK_RR, maxRR: FALLBACK_RR, source: 'fallback' };
    }

    const headers: Record<string, string> = {
      Authorization: apiKey,
      Accept: 'application/json',
    };

    let top1RR = 0;
    let top1Player: string | undefined;

    // Ưu tiên HenrikDev v3 leaderboard (có param size=1 nhẹ và nhanh)
    try {
      const v3Url = `https://api.henrikdev.xyz/valorant/v3/leaderboard/${region}/pc?size=1`;
      const res = await axios.get(v3Url, { headers, timeout: 6000 });
      const players = res.data?.data?.players || res.data?.players || [];
      const top1 = Array.isArray(players) ? players[0] : null;
      const rr = Number(top1?.rr ?? top1?.rankedRating ?? top1?.ranked_rating ?? 0);
      if (Number.isFinite(rr) && rr > 0) {
        top1RR = Math.round(rr);
        if (top1?.name) {
          top1Player = top1?.tag ? `${top1.name}#${top1.tag}` : top1.name;
        }
      }
    } catch {
      // Fallback sang v2 bên dưới
    }

    // Fallback sang HenrikDev v2 leaderboard nếu v3 không trả về
    if (!top1RR) {
      try {
        const v2Url = `https://api.henrikdev.xyz/valorant/v2/leaderboard/${region}`;
        const res = await axios.get(v2Url, { headers, timeout: 8000 });
        const players = Array.isArray(res.data)
          ? res.data
          : res.data?.players || res.data?.data?.players || [];
        const top1 = Array.isArray(players) ? players[0] : null;
        const rr = Number(top1?.rankedRating ?? top1?.rr ?? top1?.ranked_rating ?? 0);
        if (Number.isFinite(rr) && rr > 0) {
          top1RR = Math.round(rr);
          if (top1?.gameName) {
            top1Player = top1?.tagLine ? `${top1.gameName}#${top1.tagLine}` : top1.gameName;
          }
        }
      } catch {
        // Dùng fallback 2000 RR
      }
    }

    const finalTop1 = top1RR > 0 ? top1RR : FALLBACK_RR;
    const source: 'live' | 'fallback' = top1RR > 0 ? 'live' : 'fallback';

    this.valorantLeaderboardCache.set(region, {
      top1RR: finalTop1,
      top1Player,
      source,
      expiresAt: Date.now() + this.VALORANT_LEADERBOARD_TTL_MS,
    });

    return {
      region,
      top1RR: finalTop1,
      maxRR: Math.max(550, finalTop1),
      top1Player,
      source,
    };
  }

  /**
   * Bóc tách số trận Thắng/Thua của Act/Season gần nhất từ mmrData.by_season (khớp Tracker.gg).
   * Tránh cộng dồn toàn bộ lịch sử nhiều mùa và không hardcode losses = 0.
   */
  private extractLatestValorantSeasonStats(
    bySeason: Record<string, any> | undefined,
    recentMatchDetails: Array<{ result?: string }>,
  ): { wins: number; losses: number; totalGames: number; seasonKey: string | null; lastSeasonRank: string | null } {
    if (bySeason && typeof bySeason === 'object') {
      const entries = Object.entries(bySeason)
        .map(([key, val], idx) => ({ key, val, idx }))
        .filter(({ val }) => {
          if (!val || typeof val !== 'object' || val.error) return false;
          const games = Number(val.number_of_games ?? 0);
          const wins = Number(val.wins ?? 0);
          return games > 0 || wins > 0;
        });

      if (entries.length > 0) {
        const parseScore = (key: string, idx: number): number => {
          // Hỗ trợ cả format cũ e1a1..e10a6 và format mới v25a1..v26a6
          const match = key.match(/^([ev])(\d+)a(\d+)$/i);
          if (match) {
            const prefixBoost = match[1].toLowerCase() === 'v' ? 100_000 : 0;
            const ep = parseInt(match[2], 10);
            const act = parseInt(match[3], 10);
            return prefixBoost + ep * 100 + act;
          }
          return idx;
        };

        entries.sort((a, b) => parseScore(b.key, b.idx) - parseScore(a.key, a.idx));
        const latest = entries[0];
        const wins = Math.max(0, Number(latest.val.wins ?? 0));
        const totalGames = Math.max(wins, Number(latest.val.number_of_games ?? wins));
        const losses = Math.max(0, totalGames - wins);
        const lastSeasonRank =
          typeof latest.val.final_rank_patched === 'string' && latest.val.final_rank_patched.trim()
            ? latest.val.final_rank_patched.trim()
            : null;

        return { wins, losses, totalGames, seasonKey: latest.key, lastSeasonRank };
      }
    }

    // Fallback: đếm từ danh sách trận gần nhất nếu by_season chưa có dữ liệu
    if (Array.isArray(recentMatchDetails) && recentMatchDetails.length > 0) {
      const wins = recentMatchDetails.filter((m) => m.result === 'WIN').length;
      const losses = recentMatchDetails.filter((m) => m.result === 'LOSS').length;
      return { wins, losses, totalGames: wins + losses, seasonKey: null, lastSeasonRank: null };
    }

    return { wins: 0, losses: 0, totalGames: 0, seasonKey: null, lastSeasonRank: null };
  }

  // Tra cứu thông tin Rank và Match History Valorant (qua HenrikDev)
  async lookupValorantPlayer(input: ValorantPlayerLookupDto) {
    let gameName = (input.gameName || '').trim();
    let tagLine = (input.tagLine || '').trim();

    if (input.name && input.name.includes('#')) {
      const parts = input.name.split('#');
      gameName = parts[0].trim();
      tagLine = parts.slice(1).join('#').trim();
    } else if (!gameName && input.name) {
      gameName = input.name.trim();
    }

    if (!gameName) {
      return {
        success: false,
        code: 'INVALID_INPUT',
        message: 'Vui lòng nhập đầy đủ Tên ingame và #Tag (Ví dụ: TenZ#NA1).',
      };
    }

    if (!tagLine) tagLine = 'RIOT';

    let region = this.resolveValorantRegion(input.server);

    const apiKey = await this.getValorantApiKey();
    if (!apiKey) {
      this.logger.warn('[Valorant Lookup] Missing Valorant API key configuration');
      return {
        success: false,
        code: 'SERVICE_UNAVAILABLE',
        message: 'Hệ thống tra cứu tài khoản Valorant đang tạm bảo trì. Vui lòng thử lại sau ít phút!',
      };
    }

    try {
      const headers: Record<string, string> = {
        'Authorization': apiKey,
        'Accept': 'application/json',
      };

      // 1. Tự động nhận diện đúng khu vực tài khoản (region: ap/na/eu/kr/br/latam) & Level từ Riot ID (không cần khách chọn server tay)
      const accountUrl = `https://api.henrikdev.xyz/valorant/v1/account/${encodeURIComponent(gameName)}/${encodeURIComponent(tagLine)}`;
      const accountRes = await axios.get(accountUrl, { headers, timeout: 6000 }).catch((err) => {
        if (err.response?.status === 404) return null;
        return null;
      });
      const accountData = accountRes?.data?.data || null;
      const detectedRegionRaw = String(accountData?.region || '').toLowerCase().trim();
      if (['ap', 'na', 'eu', 'kr', 'latam', 'br'].includes(detectedRegionRaw)) {
        region = detectedRegionRaw;
      }

      const canonicalName = accountData?.name || gameName;
      const canonicalTag = accountData?.tag || tagLine;
      const rawAccountLevel = accountData?.account_level;
      const accountLevel =
        typeof rawAccountLevel === 'number' && Number.isFinite(rawAccountLevel)
          ? rawAccountLevel
          : null;

      // 2. Gọi song song MMR (v2/mmr), Trận gần nhất (v3/matches), Lịch sử RR (v1/mmr-history) & Top 1 BXH theo đúng region vừa nhận diện
      const mmrUrl = `https://api.henrikdev.xyz/valorant/v2/mmr/${region}/${encodeURIComponent(canonicalName)}/${encodeURIComponent(canonicalTag)}`;
      const matchesUrl = `https://api.henrikdev.xyz/valorant/v3/matches/${region}/${encodeURIComponent(canonicalName)}/${encodeURIComponent(canonicalTag)}?mode=competitive&size=20`;
      const mmrHistoryUrl = `https://api.henrikdev.xyz/valorant/v1/mmr-history/${region}/${encodeURIComponent(canonicalName)}/${encodeURIComponent(canonicalTag)}`;

      const [mmrSettled, matchesSettled, mmrHistorySettled, leaderboardSettled] = await Promise.allSettled([
        axios.get(mmrUrl, { headers, timeout: 10000 }),
        axios.get(matchesUrl, { headers, timeout: 10000 }),
        axios.get(mmrHistoryUrl, { headers, timeout: 8000 }),
        this.getValorantLeaderboardTopRR(region),
      ]);

      if (mmrSettled.status === 'rejected') {
        const err: any = mmrSettled.reason;
        if (err?.response?.status !== 404) {
          throw err;
        }
        // Nếu cả account lẫn mmr đều 404 -> trả về response sạch, không throw 400/lộ provider
        if (!accountData) {
          return {
            success: false,
            code: 'PLAYER_NOT_FOUND',
            message: `Không tìm thấy tài khoản Valorant "${gameName}#${tagLine}". Vui lòng kiểm tra lại đúng Tên ingame và #Tag!`,
          };
        }
      }

      const mmrData = mmrSettled.status === 'fulfilled' ? mmrSettled.value?.data?.data : null;
      const currentTierPatched = mmrData?.current_data?.currenttierpatched || 'Unrated';
      const currentLp = mmrData?.current_data?.ranking_in_tier ?? 0;
      const elo = mmrData?.current_data?.elo ?? 0;

      // Tách "Platinum 1" -> tier: "PLATINUM", rank: "1" (Radiant / Unrated -> rank: "")
      const tierParts = currentTierPatched.trim().split(/\s+/);
      const parsedTier = (tierParts[0] || 'UNRATED').toUpperCase();
      const parsedRank = tierParts.length > 1 ? tierParts[1] : '';

      let recentMatches: string[] = [];
      const recentMatchDetails: any[] = [];

      if (matchesSettled.status === 'fulfilled' && Array.isArray(matchesSettled.value.data?.data)) {
        const targetPuuid = mmrData?.puuid || accountData?.puuid || '';
        const cleanGameName = (canonicalName || '').toLowerCase().replace(/\s/g, '');
        const cleanTag = (canonicalTag || '').toLowerCase().replace(/\s/g, '');

        for (const m of matchesSettled.value.data.data) {
          const matchId = m.metadata?.matchid;
          if (!matchId) continue;
          recentMatches.push(matchId);

          const allPlayers = m.players?.all_players || [];
          let p = null;
          if (targetPuuid) {
            p = allPlayers.find((x: any) => x.puuid === targetPuuid);
          }
          if (!p) {
            p = allPlayers.find((x: any) => {
              const xName = (x.name || '').toLowerCase().replace(/\s/g, '');
              const xTag = (x.tag || '').toLowerCase().replace(/\s/g, '');
              return xName === cleanGameName && (!cleanTag || xTag === cleanTag);
            });
          }

          const teamKey = (p?.team || '').toLowerCase(); // 'blue' | 'red'
          const teamData = m.teams?.[teamKey];
          const isWin = teamData ? Boolean(teamData.has_won) : false;
          const roundsWon = teamData?.rounds_won ?? 0;
          const roundsLost = teamData?.rounds_lost ?? 0;

          const kills = p?.stats?.kills ?? 0;
          const deaths = p?.stats?.deaths ?? 0;
          const assists = p?.stats?.assists ?? 0;

          recentMatchDetails.push({
            matchId,
            map: m.metadata?.map || 'Valorant',
            agent: p?.character || 'Unknown',
            agentIcon: p?.assets?.agent?.small || null,
            result: isWin ? 'WIN' : 'LOSS',
            score: `${roundsWon} - ${roundsLost}`,
            kda: `${kills}/${deaths}/${assists}`,
            kills,
            deaths,
            assists,
            scoreNum: p?.stats?.score ?? 0,
            tier: p?.currenttier_patched || 'Unrated',
            gameStart: m.metadata?.game_start ? m.metadata.game_start * 1000 : null,
            durationMinutes: Math.round((m.metadata?.game_length || 0) / 60),
          });
        }
      }

      const mmrHistoryList =
        mmrHistorySettled.status === 'fulfilled' && Array.isArray(mmrHistorySettled.value.data?.data)
          ? mmrHistorySettled.value.data.data
          : [];
      const gainAnalysis = this.analyzeValorantMmrHistory(mmrHistoryList);

      // Tính W/L chuẩn theo Act gần nhất (khớp Tracker.gg) & mốc Top 1 Leaderboard RR (cached 30p)
      const seasonStats = this.extractLatestValorantSeasonStats(mmrData?.by_season, recentMatchDetails);
      const leaderboardTop =
        leaderboardSettled.status === 'fulfilled'
          ? leaderboardSettled.value
          : { region, top1RR: 2000, maxRR: 2000, source: 'fallback' as const };

      return {
        success: true,
        game: 'VALORANT',
        region: region.toUpperCase(),
        gameName: mmrData?.name || canonicalName,
        tagLine: mmrData?.tag || canonicalTag,
        puuid: mmrData?.puuid || accountData?.puuid || '',
        accountLevel,
        minRankedLevel: 20,
        currentTier: currentTierPatched,
        currentLp,
        elo,
        tierImage: mmrData?.current_data?.images?.large || null,
        seasonKey: seasonStats.seasonKey,
        lastSeasonRank: seasonStats.lastSeasonRank,
        leaderboardTop1RR: leaderboardTop.maxRR,
        leaderboardSource: leaderboardTop.source,
        gainAnalysis,
        leagues: [
          {
            queueType: 'COMPETITIVE',
            tier: parsedTier,
            rank: parsedRank,
            leaguePoints: currentLp,
            wins: seasonStats.wins,
            losses: seasonStats.losses,
            gainAnalysis,
          },
        ],
        recentMatches,
        recentMatchDetails,
      };
    } catch (err: any) {
      const status = err?.response?.status;
      this.logger.warn(
        `[Valorant Lookup] Failed for "${gameName}#${tagLine}" (region=${region}, status=${status || 'unknown'}): ${err?.response?.data?.message || err?.message || 'Unknown error'}`,
      );
      if (status === 404) {
        return {
          success: false,
          code: 'PLAYER_NOT_FOUND',
          message: `Không tìm thấy tài khoản Valorant "${gameName}#${tagLine}". Vui lòng kiểm tra lại đúng Tên ingame và #Tag!`,
        };
      }
      if (status === 429) {
        return {
          success: false,
          code: 'RATE_LIMITED',
          message: 'Hệ thống tra cứu đang có nhiều yêu cầu. Vui lòng thử lại sau vài giây!',
        };
      }
      return {
        success: false,
        code: 'LOOKUP_UNAVAILABLE',
        message: 'Hệ thống tra cứu tài khoản đang tạm bận. Vui lòng thử lại sau ít phút!',
      };
    }
  }

  // Tra cứu chi tiết 1 trận đấu Valorant
  async lookupValorantMatch(input: ValorantMatchLookupDto) {
    const rawMatchId = (input.matchId || '').trim();
    if (!rawMatchId) {
      return {
        success: false,
        code: 'INVALID_INPUT',
        message: 'Vui lòng cung cấp mã trận đấu (Match ID).',
      };
    }

    const apiKey = await this.getValorantApiKey();
    if (!apiKey) {
      this.logger.warn('[Valorant Match Lookup] Missing Valorant API key configuration');
      return {
        success: false,
        code: 'SERVICE_UNAVAILABLE',
        message: 'Hệ thống tra cứu trận đấu Valorant đang tạm bảo trì. Vui lòng thử lại sau ít phút!',
      };
    }

    try {
      const headers: Record<string, string> = {
        'Authorization': apiKey,
        'Accept': 'application/json',
      };

      const matchUrl = `https://api.henrikdev.xyz/valorant/v2/match/${rawMatchId}`;
      const res = await axios.get(matchUrl, { headers });
      const matchData = res.data?.data;

      if (!matchData) {
        return {
          success: false,
          code: 'MATCH_NOT_FOUND',
          message: `Không tìm thấy dữ liệu trận đấu Valorant với mã "${rawMatchId}".`,
        };
      }

      const allPlayers = matchData.players?.all_players || [];
      const cleanTarget = (input.targetName || '').toLowerCase().replace(/\s/g, '');
      const cleanTargetNameOnly = cleanTarget.includes('#') ? cleanTarget.split('#')[0] : cleanTarget;

      let participant = null;
      if (cleanTarget) {
        participant = allPlayers.find((p: any) => {
          const pFullName = `${p.name}#${p.tag}`.toLowerCase().replace(/\s/g, '');
          const pName = (p.name || '').toLowerCase().replace(/\s/g, '');
          return pFullName === cleanTarget || pName === cleanTargetNameOnly;
        });
      }

      if (!participant && allPlayers.length > 0) {
        participant = allPlayers[0];
      }

      const playerTeam = (participant?.team || '').toLowerCase(); // 'blue' or 'red'
      const isWin = playerTeam === 'blue' ? matchData.teams?.blue?.has_won : matchData.teams?.red?.has_won;

      return {
        success: true,
        game: 'VALORANT',
        match: {
          ...matchData,
          isValorant: true,
          matchId: matchData.metadata?.matchid || rawMatchId,
        },
        participant: participant ? {
          puuid: participant.puuid,
          gameName: participant.name,
          tagLine: participant.tag,
          championName: participant.character, // Agent name: e.g. Sova, Jett
          kills: participant.stats?.kills ?? 0,
          deaths: participant.stats?.deaths ?? 0,
          assists: participant.stats?.assists ?? 0,
          score: participant.stats?.score ?? 0,
          currentTier: participant.currenttier_patched || 'Unrated',
          win: !!isWin,
        } : null,
        leagueInfo: participant ? {
          queueType: 'COMPETITIVE',
          tier: (participant.currenttier_patched || 'Unrated').toUpperCase(),
          rank: '',
          leaguePoints: 0,
        } : null,
      };
    } catch (err: any) {
      const status = err?.response?.status;
      this.logger.warn(
        `[Valorant Match Lookup] Failed for matchId="${rawMatchId}" (status=${status || 'unknown'}): ${err?.response?.data?.message || err?.message || 'Unknown error'}`,
      );
      if (status === 404) {
        return {
          success: false,
          code: 'MATCH_NOT_FOUND',
          message: `Không tìm thấy trận đấu Valorant với mã "${rawMatchId}". Vui lòng kiểm tra lại Match ID!`,
        };
      }
      if (status === 429) {
        return {
          success: false,
          code: 'RATE_LIMITED',
          message: 'Hệ thống tra cứu đang có nhiều yêu cầu. Vui lòng thử lại sau vài giây!',
        };
      }
      return {
        success: false,
        code: 'LOOKUP_UNAVAILABLE',
        message: 'Hệ thống tra cứu trận đấu đang tạm bận. Vui lòng thử lại sau ít phút!',
      };
    }
  }

}
