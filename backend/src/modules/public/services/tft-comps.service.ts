import {
  Injectable,
  BadGatewayException,
  Logger,
  OnModuleInit,
  OnModuleDestroy,
} from '@nestjs/common';
import { encodeDynamicEnvelope } from '../../../common/utils/dynamic-envelope.util';

const CACHE_TTL_MS = 30 * 60 * 1000;
const PREWARM_INTERVAL_MS = 25 * 60 * 1000;

interface CacheEntry<T> {
  data: T;
  expiresAt: number;
}

interface ParsedLookup {
  unitMap: Map<
    string,
    {
      name: string;
      cost: number;
      code: string;
      isUnlockable: boolean;
      unlockCondition: string;
    }
  >;
  traitMap: Map<string, string>;
  itemMap: Map<string, string>;
}

interface BaseCompsCacheValue {
  tftSet: string;
  clusterGroupId: string | number | null;
  totalMatches: number;
  updatedAt: string;
  comps: any[];
}

const VALID_RANKS = new Set([
  'UNRANKED',
  'IRON',
  'BRONZE',
  'SILVER',
  'GOLD',
  'PLATINUM',
  'EMERALD',
  'DIAMOND',
  'MASTER',
  'GRANDMASTER',
  'CHALLENGER',
]);

const RANK_FILTER_MAP: Record<string, string> = {
  ALL: '',
  PLATINUM_PLUS: 'PLATINUM,EMERALD,DIAMOND,MASTER,GRANDMASTER,CHALLENGER',
  EMERALD_PLUS: 'EMERALD,DIAMOND,MASTER,GRANDMASTER,CHALLENGER',
  DIAMOND_PLUS: 'DIAMOND,MASTER,GRANDMASTER,CHALLENGER',
  MASTER_PLUS: 'MASTER,GRANDMASTER,CHALLENGER',
};

@Injectable()
export class TftCompsService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(TftCompsService.name);
  private readonly rawCache = new Map<string, CacheEntry<any>>();
  private readonly lookupCache = new Map<string, CacheEntry<ParsedLookup>>();
  private readonly baseCompsCache = new Map<string, CacheEntry<BaseCompsCacheValue>>();
  private readonly inFlight = new Map<string, Promise<any>>();
  private prewarmTimer: NodeJS.Timeout | null = null;

  onModuleInit() {
    // Pre-warm ngầm ngay khi server khởi động để người dùng đầu tiên load tức thì
    setTimeout(() => {
      void this.warmDefaultCache();
    }, 1000).unref();

    this.prewarmTimer = setInterval(() => {
      void this.warmDefaultCache();
    }, PREWARM_INTERVAL_MS);
    this.prewarmTimer.unref();
  }

  onModuleDestroy() {
    if (this.prewarmTimer) {
      clearInterval(this.prewarmTimer);
      this.prewarmTimer = null;
    }
  }

  private async warmDefaultCache() {
    try {
      await this.getBaseComps({
        queue: '1100',
        patch: '19.2b',
        days: 3,
        rankParam: '',
        forceRefresh: true,
      });
      this.logger.log('Pre-warmed TFT meta comps cache successfully');
    } catch (err: any) {
      this.logger.warn(`TFT pre-warm skipped: ${err?.message || err}`);
    }
  }

  private async fetchWithDedup<T>(
    key: string,
    cacheMap: Map<string, CacheEntry<T>>,
    fetcher: () => Promise<T>,
    forceRefresh = false,
  ): Promise<T> {
    const existing = cacheMap.get(key);
    const now = Date.now();

    if (existing && !forceRefresh) {
      if (now <= existing.expiresAt) {
        return existing.data;
      }
      // Stale-While-Revalidate: trả về ngay dữ liệu cũ, làm mới ngầm ở background
      if (!this.inFlight.has(key)) {
        const bg = fetcher()
          .then((fresh) => {
            cacheMap.set(key, { data: fresh, expiresAt: Date.now() + CACHE_TTL_MS });
            return fresh;
          })
          .catch(() => existing.data)
          .finally(() => this.inFlight.delete(key));
        this.inFlight.set(key, bg);
      }
      return existing.data;
    }

    const running = this.inFlight.get(key);
    if (running) return running as Promise<T>;

    const promise = fetcher()
      .then((fresh) => {
        cacheMap.set(key, { data: fresh, expiresAt: Date.now() + CACHE_TTL_MS });
        return fresh;
      })
      .finally(() => this.inFlight.delete(key));

    this.inFlight.set(key, promise);
    return promise;
  }

  private async fetchUpstreamJson<T>(url: string): Promise<T> {
    const res = await fetch(url, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) {
      throw new Error(`MetaTFT upstream error: ${res.status}`);
    }
    return (await res.json()) as T;
  }

  private async getParsedLookup(
    tftSet: string,
    forceRefresh = false,
  ): Promise<ParsedLookup> {
    const key = `lookup:${tftSet}:vi_vn`;
    return this.fetchWithDedup(
      key,
      this.lookupCache,
      async () => {
        const unitMap = new Map<
          string,
          {
            name: string;
            cost: number;
            code: string;
            isUnlockable: boolean;
            unlockCondition: string;
          }
        >();
        const traitMap = new Map<string, string>();
        const itemMap = new Map<string, string>();
        try {
          const viLookup = await this.fetchUpstreamJson<any>(
            `https://data.metatft.com/lookups/${tftSet}_latest_vi_vn.json`,
          );
          for (const u of viLookup.units || []) {
            const k = u.apiName || u.characterName;
            if (k) {
              const hexCode =
                typeof u.code === 'string' && u.code.trim()
                  ? u.code.trim().toLowerCase().padStart(3, '0').slice(-3)
                  : typeof u.codeValue === 'number' && u.codeValue > 0
                    ? u.codeValue.toString(16).padStart(3, '0').slice(-3)
                    : '';
              unitMap.set(k, {
                name: u.name || k,
                cost: typeof u.cost === 'number' ? u.cost : 1,
                code: hexCode,
                isUnlockable: Boolean(u.unlock),
                unlockCondition: String(u.unlock?.manual_conditions || ''),
              });
            }
          }
          for (const t of viLookup.traits || []) {
            if (t.apiName) traitMap.set(t.apiName, t.name || t.apiName);
          }
          for (const it of viLookup.items || []) {
            if (it.apiName) itemMap.set(it.apiName, it.name || it.apiName);
          }
        } catch {
          // Fallback nếu CDN lookup tạm gián đoạn
        }
        return { unitMap, traitMap, itemMap };
      },
      forceRefresh,
    );
  }

  private translateLevelling(raw?: string): string {
    if (!raw) return 'Cơ bản';
    const lower = raw.toLowerCase().trim();
    if (lower === 'standard') return 'Cơ bản';
    if (lower.startsWith('lvl ')) return raw.replace(/^lvl\s+/i, 'Cấp ');
    return raw;
  }

  private translateDifficulty(diff?: number): {
    label: string;
    key: 'easy' | 'medium' | 'hard';
  } {
    const val = typeof diff === 'number' ? diff : 0;
    if (val <= 0) return { label: 'Dễ', key: 'easy' };
    if (val <= 0.12) return { label: 'Trung Bình', key: 'medium' };
    return { label: 'Khó', key: 'hard' };
  }

  private computeTier(avg: number, pickRate: number): 'S' | 'A' | 'B' | 'C' {
    if (avg <= 4.32 && pickRate >= 0.15) return 'S';
    if (avg <= 4.48) return 'A';
    if (avg <= 4.72) return 'B';
    return 'C';
  }

  private async getBaseComps(params: {
    queue: string;
    patch: string;
    days: number;
    rankParam: string;
    server?: string;
    forceRefresh?: boolean;
  }): Promise<BaseCompsCacheValue> {
    const { queue, patch, days, rankParam, server = 'ALL', forceRefresh = false } = params;
    const baseKey = `${queue}::${patch}::${days}::${rankParam || 'ALL'}::${server}`;

    return this.fetchWithDedup(
      baseKey,
      this.baseCompsCache,
      async () => {
        const compsDataUrl = `https://api-hc.metatft.com/tft-comps-api/comps_data?queue=${queue}`;
        const statsParams = new URLSearchParams({ queue, days: String(days) });
        if (patch && patch !== 'ALL') statsParams.set('patch', patch);
        if (rankParam) statsParams.set('rank', rankParam);
        if (server && server !== 'ALL') statsParams.set('server', server);
        const compsStatsUrl = `https://api-hc.metatft.com/tft-comps-api/comps_stats?${statsParams.toString()}`;

        const [compsData, compsStats] = await Promise.all([
          this.fetchWithDedup(
            `comps_data:${queue}`,
            this.rawCache,
            () => this.fetchUpstreamJson<any>(compsDataUrl),
            forceRefresh,
          ),
          this.fetchWithDedup(
            `comps_stats:${statsParams.toString()}`,
            this.rawCache,
            () => this.fetchUpstreamJson<any>(compsStatsUrl),
            forceRefresh,
          ),
        ]);

        const tftSet: string = compsData?.results?.data?.tft_set || 'TFTSet19';
        const clusterDetails: Record<string, any> =
          compsData?.results?.data?.cluster_details || {};
        const { unitMap, traitMap, itemMap } = await this.getParsedLookup(
          tftSet,
          forceRefresh,
        );

        const statsRows: any[] = Array.isArray(compsStats?.results)
          ? compsStats.results
          : [];
        const totalMatches = Number(
          statsRows.find((r) => r.cluster === '')?.places?.[0] || 0,
        );
        const statsByCluster = new Map<string, any>();
        for (const row of statsRows) {
          if (row.cluster) statsByCluster.set(String(row.cluster), row);
        }

        const comps = Object.entries(clusterDetails).map(([clusterId, detail]) => {
          const stat = statsByCluster.get(clusterId);
          const places: number[] = Array.isArray(stat?.places) ? stat.places : [];
          const count = Number(stat?.count || detail?.overall?.count || 0);

          let avg = Number(detail?.overall?.avg || 4.5);
          let winRate = 0;
          let top4Rate = 0;
          let top2Rate = 0;
          let winShare = 0;
          let top4Share = 0;
          if (places.length >= 8 && count > 0) {
            const weighted = places
              .slice(0, 8)
              .reduce((acc, p, idx) => acc + (idx + 1) * Number(p || 0), 0);
            avg = Number((weighted / count).toFixed(2));
            const p1 = Number(places[0] || 0);
            const p2 = Number(places[1] || 0);
            winRate = Number(((p1 / count) * 100).toFixed(1));
            top2Rate = Number((((p1 + p2) / count) * 100).toFixed(1));
            const top4Sum =
              p1 + p2 + Number(places[2] || 0) + Number(places[3] || 0);
            top4Rate = Number(((top4Sum / count) * 100).toFixed(1));
            if (totalMatches > 0) {
              winShare = Number(((p1 / totalMatches) * 100).toFixed(3));
              top4Share = Number(((top4Sum / totalMatches) * 100).toFixed(3));
            }
          } else {
            avg = Number(avg.toFixed(2));
          }
          const diffPlace = Number(Number(detail?.diff_place || 0).toFixed(2));

          const pickRate =
            totalMatches > 0 && count > 0
              ? Number(((count / totalMatches) * 8).toFixed(2))
              : Number(
                  ((Array.isArray(detail?.trends) &&
                    detail.trends[detail.trends.length - 1]?.pick) ||
                    0) * 8,
                );

          const nameParts: string[] = [];
          if (Array.isArray(detail?.name)) {
            const unitPart = detail.name.find((n: any) => n.type === 'unit');
            const traitPart = detail.name.find((n: any) => n.type === 'trait');
            if (unitPart?.name) {
              nameParts.push(
                unitMap.get(unitPart.name)?.name ||
                  unitPart.name.replace(/^DA_|\d+$/g, ''),
              );
            }
            if (traitPart?.name) {
              nameParts.push(
                traitMap.get(traitPart.name) ||
                  traitPart.name.replace(/^DA_|\d+$/g, ''),
              );
            }
          }
          const compName =
            nameParts.length > 0
              ? nameParts.join(' ')
              : String(detail?.name_string || clusterId).replace(/DA_|19/g, '');

          const starSet = new Set<string>(
            Array.isArray(detail?.stars) ? detail.stars : [],
          );
          const buildsByUnit = new Map<string, string[]>();
          if (Array.isArray(detail?.builds)) {
            for (const b of detail.builds) {
              if (b?.unit && Array.isArray(b.buildName) && !buildsByUnit.has(b.unit)) {
                buildsByUnit.set(b.unit, b.buildName);
              }
            }
          }

          const unitIds = String(detail?.units_string || '')
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean);

          const units = unitIds
            .map((id) => {
              const meta = unitMap.get(id);
              const itemIds = buildsByUnit.get(id) || [];
              return {
                id,
                name: meta?.name || id.replace(/^DA_|\d+(_\w+)?$/g, ''),
                cost: meta?.cost ?? 1,
                icon: `https://cdn.metatft.com/file/metatft/champions/${id.toLowerCase()}.png`,
                isStar: starSet.has(id),
                isUnlockable: meta?.isUnlockable ?? false,
                unlockCondition: meta?.unlockCondition || '',
                hasBuild: itemIds.length > 0,
                items: itemIds.map((itId) => ({
                  id: itId,
                  name: itemMap.get(itId) || itId.replace(/^DA_/g, ''),
                  icon: `https://cdn.metatft.com/file/metatft/items/${itId.toLowerCase()}.png`,
                })),
              };
            })
            .sort((a, b) => {
              if (a.hasBuild !== b.hasBuild) return a.hasBuild ? -1 : 1;
              return b.cost - a.cost;
            });

          const traits = String(detail?.traits_string || '')
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
            .map((raw) => {
              const lastUnderscore = raw.lastIndexOf('_');
              const traitId = lastUnderscore > 0 ? raw.slice(0, lastUnderscore) : raw;
              const level =
                lastUnderscore > 0 ? Number(raw.slice(lastUnderscore + 1)) || 1 : 1;
              return {
                id: traitId,
                name: traitMap.get(traitId) || traitId.replace(/^DA_|\d+$/g, ''),
                level,
                icon: `https://cdn.metatft.com/file/metatft/traits/${traitId.toLowerCase()}.png`,
              };
            })
            .sort((a, b) => b.level - a.level);

          const topItems = (
            Array.isArray(detail?.top_itemNames) ? detail.top_itemNames : []
          )
            .slice(0, 6)
            .map((it: any) => ({
              id: it.itemNames,
              name:
                itemMap.get(it.itemNames) ||
                String(it.itemNames || '').replace(/^DA_/g, ''),
              icon: `https://cdn.metatft.com/file/metatft/items/${String(
                it.itemNames || '',
              ).toLowerCase()}.png`,
              avg: Number(Number(it.avg || 0).toFixed(2)),
            }));

          const difficulty = this.translateDifficulty(detail?.difficulty);

          const plannerCodes = units
            .map((u) => unitMap.get(u.id)?.code || '')
            .filter((c) => c.length === 3)
            .slice(0, 10);
          const teamCode =
            plannerCodes.length > 0
              ? `02${plannerCodes.concat(Array(10 - plannerCodes.length).fill('000')).join('')}${tftSet}`
              : '';

          return {
            id: clusterId,
            name: compName,
            teamCode,
            tier: this.computeTier(avg, pickRate),
            levelling: this.translateLevelling(detail?.levelling),
            difficulty: difficulty.label,
            difficultyKey: difficulty.key,
            avg,
            pickRate,
            winRate,
            top4Rate,
            top2Rate,
            winShare,
            top4Share,
            diffPlace,
            count,
            units,
            traits,
            topItems,
          };
        });

        return {
          tftSet,
          clusterGroupId: compsData?.results?.data?.cluster_id ?? null,
          totalMatches,
          updatedAt: new Date().toISOString(),
          comps,
        };
      },
      forceRefresh,
    );
  }

  async getTopComps(query: {
    queue?: string;
    patch?: string;
    days?: string | number;
    rank?: string;
    server?: string;
    sort?: string;
    sortDir?: string;
    search?: string;
    limit?: string | number;
  }) {
    try {
      const queue = query.queue === '1160' ? '1160' : '1100';
      const patch = (query.patch || '').trim();
      const daysRaw = Number(query.days || 3);
      const days =
        Number.isFinite(daysRaw) && daysRaw >= 1 && daysRaw <= 7
          ? Math.floor(daysRaw)
          : 3;
      const validServers = new Set(['ALL', 'VN2', 'KR', 'NA1', 'EUW1', 'TW2']);
      const serverRaw = String(query.server || 'ALL').toUpperCase().trim();
      const server = validServers.has(serverRaw) ? serverRaw : 'ALL';
      const rankKey = (query.rank || 'ALL').toUpperCase().trim();
      let rankParam = '';
      if (RANK_FILTER_MAP[rankKey] !== undefined) {
        rankParam = RANK_FILTER_MAP[rankKey];
      } else {
        const picked = rankKey
          .split(',')
          .map((r) => r.trim())
          .filter((r) => VALID_RANKS.has(r));
        rankParam =
          picked.length > 0 && picked.length < VALID_RANKS.size
            ? picked.join(',')
            : '';
      }
      const sort = (query.sort || 'avg').toLowerCase();
      const sortDir =
        query.sortDir === 'asc' || query.sortDir === 'desc'
          ? query.sortDir
          : sort === 'avg' || sort === 'diffplace'
            ? 'asc'
            : 'desc';
      const search = (query.search || '').trim().toLowerCase();
      const limitRaw = Number(query.limit || 100);
      const limit =
        Number.isFinite(limitRaw) && limitRaw > 0
          ? Math.min(120, Math.floor(limitRaw))
          : 100;

      const base = await this.getBaseComps({
        queue,
        patch,
        days,
        rankParam,
        server,
      });

      let comps = base.comps;
      if (search) {
        comps = comps.filter(
          (c) =>
            c.name.toLowerCase().includes(search) ||
            c.units.some((u: any) => u.name.toLowerCase().includes(search)) ||
            c.traits.some((t: any) => t.name.toLowerCase().includes(search)),
        );
      } else {
        comps = [...comps];
      }

      comps.sort((a, b) => {
        let diff = 0;
        if (sort === 'pick') diff = a.pickRate - b.pickRate;
        else if (sort === 'win') diff = a.winRate - b.winRate;
        else if (sort === 'top4') diff = a.top4Rate - b.top4Rate;
        else if (sort === 'top4share') diff = a.top4Share - b.top4Share;
        else if (sort === 'winshare') diff = a.winShare - b.winShare;
        else if (sort === 'top2') diff = a.top2Rate - b.top2Rate;
        else if (sort === 'diffplace') diff = a.diffPlace - b.diffPlace;
        else diff = a.avg - b.avg;
        return sortDir === 'asc' ? diff : -diff;
      });

      const payload = {
        success: true,
        tftSet: base.tftSet,
        clusterGroupId: base.clusterGroupId,
        queue,
        server,
        patch: patch || 'ALL',
        days,
        rank: rankKey,
        totalMatches: base.totalMatches,
        updatedAt: base.updatedAt,
        totalComps: comps.length,
        data: comps.slice(0, limit),
      };

      return encodeDynamicEnvelope(payload);
    } catch (err: any) {
      this.logger.warn(`TftCompsService failed: ${err?.message || err}`);
      throw new BadGatewayException(
        'Không thể tải dữ liệu đội hình ĐTCL lúc này. Vui lòng thử lại sau.',
      );
    }
  }
}
