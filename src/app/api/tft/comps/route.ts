import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic'; // Đọc query động từ request.url; CDN cache qua Cache-Control (s-maxage=1800)

const CACHE_TTL_MS = 30 * 60 * 1000;

interface CacheEntry<T> {
  data: T;
  expiresAt: number;
}

const memoryCache = new Map<string, CacheEntry<any>>();
const lookupCache = new Map<string, CacheEntry<any>>();

const RANK_FILTER_MAP: Record<string, string> = {
  ALL: '',
  PLATINUM_PLUS: 'PLATINUM,EMERALD,DIAMOND,MASTER,GRANDMASTER,CHALLENGER',
  EMERALD_PLUS: 'EMERALD,DIAMOND,MASTER,GRANDMASTER,CHALLENGER',
  DIAMOND_PLUS: 'DIAMOND,MASTER,GRANDMASTER,CHALLENGER',
  MASTER_PLUS: 'MASTER,GRANDMASTER,CHALLENGER',
};

function getCached<T>(map: Map<string, CacheEntry<T>>, key: string): T | null {
  const entry = map.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    map.delete(key);
    return null;
  }
  return entry.data;
}

function setCached<T>(map: Map<string, CacheEntry<T>>, key: string, data: T) {
  map.set(key, { data, expiresAt: Date.now() + CACHE_TTL_MS });
}

function translateLevelling(raw?: string): string {
  if (!raw) return 'Cơ bản';
  const lower = raw.toLowerCase().trim();
  if (lower === 'standard') return 'Cơ bản';
  if (lower.startsWith('lvl ')) return `Cấp ${lower.replace('lvl ', '').trim()}`;
  return raw;
}

function translateDifficulty(diff?: number): { label: string; key: 'easy' | 'medium' | 'hard' } {
  const v = Number(diff ?? 0);
  if (v <= -0.02) return { label: 'Dễ', key: 'easy' };
  if (v >= 0.04) return { label: 'Khó', key: 'hard' };
  return { label: 'Trung bình', key: 'medium' };
}

function computeTier(avg: number, pickRate: number): 'S' | 'A' | 'B' | 'C' {
  // Điểm tổng hợp ưu tiên hạng TB thấp và tỷ lệ chọn ổn định
  const score = avg - Math.min(0.18, pickRate * 0.25);
  if (score <= 4.28) return 'S';
  if (score <= 4.46) return 'A';
  if (score <= 4.66) return 'B';
  return 'C';
}

function unitIconUrl(id: string): string {
  return `https://cdn.metatft.com/file/metatft/champions/${id.toLowerCase()}.png`;
}

function traitIconUrl(id: string): string {
  return `https://cdn.metatft.com/file/metatft/traits/${id.toLowerCase()}.png`;
}

function itemIconUrl(id: string): string {
  return `https://cdn.metatft.com/file/metatft/items/${id.toLowerCase()}.png`;
}

async function fetchJsonCached<T>(url: string, map: Map<string, CacheEntry<T>>, key: string): Promise<T> {
  const cached = getCached(map, key);
  if (cached) return cached;

  const res = await fetch(url, {
    next: { revalidate: 1800 },
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) {
    throw new Error(`MetaTFT upstream error: ${res.status} (${url})`);
  }
  const json = (await res.json()) as T;
  setCached(map, key, json);
  return json;
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const queue = searchParams.get('queue') === '1160' ? '1160' : '1100';
    const patch = (searchParams.get('patch') || '').trim();
    const daysRaw = Number(searchParams.get('days') || 3);
    const days = Number.isFinite(daysRaw) && daysRaw >= 1 && daysRaw <= 7 ? Math.floor(daysRaw) : 3;
    const rankKey = (searchParams.get('rank') || 'ALL').toUpperCase();
    const rankParam = RANK_FILTER_MAP[rankKey] ?? '';
    const sort = (searchParams.get('sort') || 'avg').toLowerCase();
    const search = (searchParams.get('search') || '').trim().toLowerCase();
    const limitRaw = Number(searchParams.get('limit') || 30);
    const limit = Number.isFinite(limitRaw) && limitRaw > 0 ? Math.min(60, Math.floor(limitRaw)) : 30;

    const cacheKey = `${queue}::${patch}::${days}::${rankKey}::${sort}::${search}::${limit}`;
    const hit = getCached(memoryCache, cacheKey);
    if (hit) {
      return NextResponse.json(hit, {
        headers: { 'Cache-Control': 'public, s-maxage=1800, stale-while-revalidate=3600' },
      });
    }

    const compsDataUrl = `https://api-hc.metatft.com/tft-comps-api/comps_data?queue=${queue}`;
    const statsParams = new URLSearchParams({ queue, days: String(days) });
    if (patch && patch !== 'ALL') statsParams.set('patch', patch);
    if (rankParam) statsParams.set('rank', rankParam);
    const compsStatsUrl = `https://api-hc.metatft.com/tft-comps-api/comps_stats?${statsParams.toString()}`;

    const [compsData, compsStats] = await Promise.all([
      fetchJsonCached<any>(compsDataUrl, memoryCache, `comps_data:${queue}`),
      fetchJsonCached<any>(compsStatsUrl, memoryCache, `comps_stats:${statsParams.toString()}`),
    ]);

    const tftSet: string = compsData?.results?.data?.tft_set || 'TFTSet19';
    const clusterDetails: Record<string, any> = compsData?.results?.data?.cluster_details || {};

    let viLookup: any = { units: [], traits: [], items: [] };
    try {
      viLookup = await fetchJsonCached<any>(
        `https://data.metatft.com/lookups/${tftSet}_latest_vi_vn.json`,
        lookupCache,
        `lookup:${tftSet}:vi_vn`
      );
    } catch {
      // Fallback sang tên rút gọn nếu lookup tạm lỗi
    }

    const unitMap = new Map<string, { name: string; cost: number; code: string }>();
    for (const u of viLookup.units || []) {
      const key = u.apiName || u.characterName;
      if (key) {
        const hexCode =
          typeof u.code === 'string' && u.code.trim()
            ? u.code.trim().toLowerCase().padStart(3, '0').slice(-3)
            : typeof u.codeValue === 'number' && u.codeValue > 0
              ? u.codeValue.toString(16).padStart(3, '0').slice(-3)
              : '';
        unitMap.set(key, {
          name: u.name || key,
          cost: typeof u.cost === 'number' ? u.cost : 1,
          code: hexCode,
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

    const statsRows: any[] = Array.isArray(compsStats?.results) ? compsStats.results : [];
    const totalMatches = Number(statsRows.find((r) => r.cluster === '')?.places?.[0] || 0);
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
      if (places.length >= 8 && count > 0) {
        const weighted = places.slice(0, 8).reduce((acc, p, idx) => acc + (idx + 1) * Number(p || 0), 0);
        avg = Number((weighted / count).toFixed(2));
        winRate = Number(((Number(places[0] || 0) / count) * 100).toFixed(1));
        const top4Sum =
          Number(places[0] || 0) +
          Number(places[1] || 0) +
          Number(places[2] || 0) +
          Number(places[3] || 0);
        top4Rate = Number(((top4Sum / count) * 100).toFixed(1));
      } else {
        avg = Number(avg.toFixed(2));
      }

      const pickRate =
        totalMatches > 0 && count > 0
          ? Number(((count / totalMatches) * 8).toFixed(2))
          : Number(
              ((Array.isArray(detail?.trends) && detail.trends[detail.trends.length - 1]?.pick) || 0) *
                8
            );

      // Tên đội hình Tiếng Việt từ mảng `name` (unit + trait)
      const nameParts: string[] = [];
      if (Array.isArray(detail?.name)) {
        const unitPart = detail.name.find((n: any) => n.type === 'unit');
        const traitPart = detail.name.find((n: any) => n.type === 'trait');
        if (unitPart?.name) {
          nameParts.push(unitMap.get(unitPart.name)?.name || unitPart.name.replace(/^DA_|\d+$/g, ''));
        }
        if (traitPart?.name) {
          nameParts.push(traitMap.get(traitPart.name) || traitPart.name.replace(/^DA_|\d+$/g, ''));
        }
      }
      const compName =
        nameParts.length > 0
          ? nameParts.join(' ')
          : String(detail?.name_string || clusterId).replace(/DA_|19/g, '');

      const starSet = new Set<string>(Array.isArray(detail?.stars) ? detail.stars.slice(0, 4) : []);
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
            icon: unitIconUrl(id),
            isStar: starSet.has(id),
            hasBuild: itemIds.length > 0,
            items: itemIds.map((itId) => ({
              id: itId,
              name: itemMap.get(itId) || itId.replace(/^DA_/g, ''),
              icon: itemIconUrl(itId),
            })),
          };
        })
        .sort((a, b) => {
          if (a.hasBuild !== b.hasBuild) return a.hasBuild ? -1 : 1;
          return b.cost - a.cost;
        });

      const traitEntries = String(detail?.traits_string || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .map((raw) => {
          const lastUnderscore = raw.lastIndexOf('_');
          const traitId = lastUnderscore > 0 ? raw.slice(0, lastUnderscore) : raw;
          const level = lastUnderscore > 0 ? Number(raw.slice(lastUnderscore + 1)) || 1 : 1;
          return {
            id: traitId,
            name: traitMap.get(traitId) || traitId.replace(/^DA_|\d+$/g, ''),
            level,
            icon: traitIconUrl(traitId),
          };
        })
        .sort((a, b) => b.level - a.level);

      const topItems = (Array.isArray(detail?.top_itemNames) ? detail.top_itemNames : [])
        .slice(0, 6)
        .map((it: any) => ({
          id: it.itemNames,
          name: itemMap.get(it.itemNames) || String(it.itemNames || '').replace(/^DA_/g, ''),
          icon: itemIconUrl(it.itemNames),
          avg: Number(Number(it.avg || 0).toFixed(2)),
        }));

      const difficulty = translateDifficulty(detail?.difficulty);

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
        tier: computeTier(avg, pickRate),
        levelling: translateLevelling(detail?.levelling),
        difficulty: difficulty.label,
        difficultyKey: difficulty.key,
        avg,
        pickRate,
        winRate,
        top4Rate,
        count,
        units,
        traits: traitEntries,
        topItems,
      };
    });

    if (search) {
      comps = comps.filter(
        (c) =>
          c.name.toLowerCase().includes(search) ||
          c.units.some((u) => u.name.toLowerCase().includes(search)) ||
          c.traits.some((t) => t.name.toLowerCase().includes(search))
      );
    }

    comps.sort((a, b) => {
      if (sort === 'pick') return b.pickRate - a.pickRate;
      if (sort === 'win') return b.winRate - a.winRate;
      if (sort === 'top4') return b.top4Rate - a.top4Rate;
      return a.avg - b.avg;
    });

    const payload = {
      success: true,
      tftSet,
      clusterGroupId: compsData?.results?.data?.cluster_id ?? null,
      queue,
      patch: patch || 'ALL',
      days,
      rank: rankKey,
      totalMatches,
      updatedAt: new Date().toISOString(),
      totalComps: comps.length,
      data: comps.slice(0, limit),
    };

    setCached(memoryCache, cacheKey, payload);

    return NextResponse.json(payload, {
      headers: { 'Cache-Control': 'public, s-maxage=1800, stale-while-revalidate=3600' },
    });
  } catch (error: any) {
    console.error('[GET /api/tft/comps] Error:', error?.message || error);
    return NextResponse.json(
      {
        success: false,
        message: 'Không thể tải dữ liệu đội hình ĐTCL lúc này. Vui lòng thử lại sau.',
        data: [],
      },
      { status: 502 }
    );
  }
}
