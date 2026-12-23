import { Injectable, BadGatewayException, Logger } from '@nestjs/common';

const CACHE_TTL_MS = 30 * 60 * 1000;

interface CacheEntry<T> {
  data: T;
  expiresAt: number;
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
export class TftCompsService {
  private readonly logger = new Logger(TftCompsService.name);
  private readonly memoryCache = new Map<string, CacheEntry<any>>();
  private readonly lookupCache = new Map<string, CacheEntry<any>>();

  private getCached<T>(map: Map<string, CacheEntry<T>>, key: string): T | null {
    const entry = map.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
      map.delete(key);
      return null;
    }
    return entry.data;
  }

  private setCached<T>(map: Map<string, CacheEntry<T>>, key: string, data: T) {
    map.set(key, { data, expiresAt: Date.now() + CACHE_TTL_MS });
  }

  private async fetchJsonCached<T>(
    url: string,
    map: Map<string, CacheEntry<T>>,
    key: string,
  ): Promise<T> {
    const cached = this.getCached(map, key);
    if (cached) return cached;

    const res = await fetch(url, {
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) {
      throw new Error(`MetaTFT upstream error: ${res.status}`);
    }
    const json = (await res.json()) as T;
    this.setCached(map, key, json);
    return json;
  }

  private translateLevelling(raw?: string): string {
    if (!raw) return 'Cơ bản';
    const lower = raw.toLowerCase().trim();
    if (lower === 'standard') return 'Cơ bản';
    if (lower.startsWith('lvl ')) return `Cấp ${lower.replace('lvl ', '').trim()}`;
    return raw;
  }

  private translateDifficulty(diff?: number): {
    label: string;
    key: 'easy' | 'medium' | 'hard';
  } {
    const v = Number(diff ?? 0);
    if (v <= -0.02) return { label: 'Dễ', key: 'easy' };
    if (v >= 0.04) return { label: 'Khó', key: 'hard' };
    return { label: 'Trung bình', key: 'medium' };
  }

  private computeTier(avg: number, pickRate: number): 'S' | 'A' | 'B' | 'C' {
    const score = avg - Math.min(0.18, pickRate * 0.25);
    if (score <= 4.28) return 'S';
    if (score <= 4.46) return 'A';
    if (score <= 4.66) return 'B';
    return 'C';
  }

  async getTopComps(query: {
    queue?: string;
    patch?: string;
    days?: string | number;
    rank?: string;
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

      const cacheKey = `${queue}::${patch}::${days}::${rankParam || 'ALL'}::${sort}::${sortDir}::${search}::${limit}`;
      const hit = this.getCached(this.memoryCache, cacheKey);
      if (hit) return hit;

      const compsDataUrl = `https://api-hc.metatft.com/tft-comps-api/comps_data?queue=${queue}`;
      const statsParams = new URLSearchParams({ queue, days: String(days) });
      if (patch && patch !== 'ALL') statsParams.set('patch', patch);
      if (rankParam) statsParams.set('rank', rankParam);
      const compsStatsUrl = `https://api-hc.metatft.com/tft-comps-api/comps_stats?${statsParams.toString()}`;

      const [compsData, compsStats] = await Promise.all([
        this.fetchJsonCached<any>(compsDataUrl, this.memoryCache, `comps_data:${queue}`),
        this.fetchJsonCached<any>(
          compsStatsUrl,
          this.memoryCache,
          `comps_stats:${statsParams.toString()}`,
        ),
      ]);

      const tftSet: string = compsData?.results?.data?.tft_set || 'TFTSet19';
      const clusterDetails: Record<string, any> =
        compsData?.results?.data?.cluster_details || {};

      let viLookup: any = { units: [], traits: [], items: [] };
      try {
        viLookup = await this.fetchJsonCached<any>(
          `https://data.metatft.com/lookups/${tftSet}_latest_vi_vn.json`,
          this.lookupCache,
          `lookup:${tftSet}:vi_vn`,
        );
      } catch {
        // Fallback nếu CDN lookup tạm gián đoạn
      }

      const unitMap = new Map<
        string,
        { name: string; cost: number; isUnlockable: boolean; unlockCondition: string }
      >();
      for (const u of viLookup.units || []) {
        const key = u.apiName || u.characterName;
        if (key) {
          unitMap.set(key, {
            name: u.name || key,
            cost: typeof u.cost === 'number' ? u.cost : 1,
            isUnlockable: Boolean(u.unlock),
            unlockCondition: String(u.unlock?.manual_conditions || ''),
          });
        }
      }

      const traitMap = new Map<string, string>();
      for (const t of viLookup.traits || []) {
        if (t.apiName) traitMap.set(t.apiName, t.name || t.apiName);
      }

      const itemMap = new Map<string, string>();
      for (const it of viLookup.items || []) {
        if (it.apiName) itemMap.set(it.apiName, it.name || it.apiName);
      }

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

      let comps = Object.entries(clusterDetails).map(([clusterId, detail]) => {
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

        return {
          id: clusterId,
          name: compName,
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

      if (search) {
        comps = comps.filter(
          (c) =>
            c.name.toLowerCase().includes(search) ||
            c.units.some((u) => u.name.toLowerCase().includes(search)) ||
            c.traits.some((t) => t.name.toLowerCase().includes(search)),
        );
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
        tftSet,
        queue,
        patch: patch || 'ALL',
        days,
        rank: rankKey,
        totalMatches,
        updatedAt: new Date().toISOString(),
        totalComps: comps.length,
        data: comps.slice(0, limit),
      };

      this.setCached(this.memoryCache, cacheKey, payload);
      return payload;
    } catch (err: any) {
      this.logger.warn(`TftCompsService failed: ${err?.message || err}`);
      throw new BadGatewayException(
        'Không thể tải dữ liệu đội hình ĐTCL lúc này. Vui lòng thử lại sau.',
      );
    }
  }
}
