import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

const CACHE_TTL_MS = 30 * 60 * 1000;
const memoryCache = new Map<string, { data: any; expiresAt: number }>();

const FETCH_HEADERS: HeadersInit = {
  Accept: 'application/json',
  'User-Agent':
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
};

async function fetchJsonCached<T>(url: string, key: string): Promise<T | null> {
  const hit = memoryCache.get(key);
  if (hit && Date.now() < hit.expiresAt) {
    return hit.data as T;
  }
  try {
    const res = await fetch(url, {
      headers: FETCH_HEADERS,
      next: { revalidate: 1800 },
    });
    if (!res.ok) return null;
    const json = (await res.json()) as T;
    memoryCache.set(key, { data: json, expiresAt: Date.now() + CACHE_TTL_MS });
    return json;
  } catch {
    return null;
  }
}

function toArray(raw: any, keys: string[]): any[] {
  if (Array.isArray(raw)) return raw;
  if (!raw || typeof raw !== 'object') return [];
  for (const k of keys) {
    if (Array.isArray(raw[k])) return raw[k];
  }
  return [];
}

function champIconUrl(apiName: string): string {
  return `https://cdn.metatft.com/file/metatft/champions/${String(apiName || '').toLowerCase()}.png`;
}

function itemIconUrl(apiName: string): string {
  return `https://cdn.metatft.com/file/metatft/items/${String(apiName || '').toLowerCase()}.png`;
}

function augmentIconUrl(apiName: string): string {
  return `https://cdn.metatft.com/file/metatft/augments/${String(apiName || '').toLowerCase()}.png`;
}

function traitIconUrl(apiName: string): string {
  return `https://cdn.metatft.com/file/metatft/traits/${String(apiName || '').toLowerCase()}.png`;
}

function cleanDisplayName(apiName: string): string {
  return String(apiName || '')
    .replace(/^TFT\d+_/i, '')
    .replace(/^TFT_Item_/i, '')
    .replace(/^TFT\d+_Item_/i, '')
    .replace(/^TFT\d+_Augment_/i, '')
    .replace(/^TFT_Augment_/i, '')
    .replace(/_/g, ' ')
    .trim();
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const setRaw = Number(searchParams.get('set') || 19);
    const setNum = Number.isFinite(setRaw) && setRaw >= 10 && setRaw <= 30 ? Math.floor(setRaw) : 19;

    const responseCacheKey = `academy:full:set:${setNum}`;
    const cachedFull = memoryCache.get(responseCacheKey);
    if (cachedFull && Date.now() < cachedFull.expiresAt) {
      return NextResponse.json(cachedFull.data, {
        headers: { 'Cache-Control': 'public, s-maxage=1800, stale-while-revalidate=3600' },
      });
    }

    const base = 'https://tftacademy.com/api';
    const [
      compsRaw,
      itemsTierRaw,
      augmentsTierRaw,
      champsAssetRaw,
      itemsAssetRaw,
      augmentsAssetRaw,
      traitsAssetRaw,
      layoutDataRaw,
    ] = await Promise.all([
      fetchJsonCached<any>(`${base}/tierlist/comps?set=${setNum}`, `academy:comps:${setNum}`),
      fetchJsonCached<any>(`${base}/tierlist/items?set=${setNum}`, `academy:items_tier:${setNum}`),
      fetchJsonCached<any>(`${base}/tierlist/augments?set=${setNum}`, `academy:augments_tier:${setNum}`),
      fetchJsonCached<any>(`${base}/assets/champions?set=${setNum}`, `academy:assets_champs:${setNum}`),
      fetchJsonCached<any>(`${base}/assets/items?set=${setNum}`, `academy:assets_items:${setNum}`),
      fetchJsonCached<any>(`${base}/assets/augments?set=${setNum}`, `academy:assets_augments:${setNum}`),
      fetchJsonCached<any>(`${base}/assets/traits?set=${setNum}`, `academy:assets_traits:${setNum}`),
      fetchJsonCached<any>('https://tftacademy.com/tierlist/comps/__data.json', 'academy:patch'),
    ]);

    if (!compsRaw) {
      return NextResponse.json(
        { success: false, message: 'Không thể kết nối dữ liệu TFTAcademy lúc này' },
        { status: 502 },
      );
    }

    const champMap = new Map<string, { name: string; cost: number; icon?: string }>();
    for (const c of toArray(champsAssetRaw, ['champions', 'units', 'data'])) {
      const key = c?.apiName || c?.id;
      if (key) {
        champMap.set(String(key), {
          name: c.name || cleanDisplayName(key),
          cost: Number(c.cost || 1),
          icon: c.icon || c.image || champIconUrl(key),
        });
      }
    }

    const itemMap = new Map<string, { name: string; description?: string; icon?: string }>();
    for (const it of toArray(itemsAssetRaw, ['items', 'data'])) {
      const key = it?.apiName || it?.id;
      if (key) {
        itemMap.set(String(key), {
          name: it.name || cleanDisplayName(key),
          description: it.description || '',
          icon: it.icon || it.image || itemIconUrl(key),
        });
      }
    }

    const augmentMap = new Map<string, { name: string; description?: string; tier?: number; icon?: string }>();
    for (const aug of toArray(augmentsAssetRaw, ['augments', 'data'])) {
      const key = aug?.apiName || aug?.id;
      if (key) {
        augmentMap.set(String(key), {
          name: aug.name || cleanDisplayName(key),
          description: aug.description || '',
          tier: typeof aug.tier === 'number' ? aug.tier : undefined,
          icon: aug.icon || aug.image || augmentIconUrl(key),
        });
      }
    }

    const traitMap = new Map<string, { name: string; icon?: string }>();
    for (const tr of toArray(traitsAssetRaw, ['traits', 'data'])) {
      const key = tr?.apiName || tr?.id;
      if (key) {
        traitMap.set(String(key), {
          name: tr.name || cleanDisplayName(key),
          icon: tr.icon || tr.image || traitIconUrl(key),
        });
      }
    }

    const mapUnit = (u: any) => {
      const apiName = String(u?.apiName || '');
      const meta = champMap.get(apiName);
      const items = Array.isArray(u?.items)
        ? u.items.map((itemApi: string) => {
            const im = itemMap.get(String(itemApi));
            return {
              apiName: String(itemApi),
              name: im?.name || cleanDisplayName(itemApi),
              icon: im?.icon || itemIconUrl(itemApi),
            };
          })
        : [];
      return {
        apiName,
        name: meta?.name || cleanDisplayName(apiName),
        cost: Number(u?.cost || meta?.cost || 1),
        stars: Number(u?.stars || 2),
        boardIndex: typeof u?.boardIndex === 'number' ? u.boardIndex : undefined,
        trait: u?.trait ? traitMap.get(String(u.trait))?.name || cleanDisplayName(u.trait) : undefined,
        icon: meta?.icon || champIconUrl(apiName),
        items,
      };
    };

    const guidesRaw = toArray(compsRaw, ['guides', 'comps', 'data']);
    const guides = guidesRaw
      .filter((g: any) => g && g.isPublic !== false)
      .map((g: any) => {
        const mainApi = String(g.mainChampion?.apiName || g.finalComp?.[0]?.apiName || '');
        const mainMeta = champMap.get(mainApi);
        const mainItemApi = String(g.mainItem?.apiName || '');
        const mainItemMeta = mainItemApi ? itemMap.get(mainItemApi) : undefined;
        const mainTraitApi = String(g.mainTrait || '');
        const mainTraitMeta = mainTraitApi ? traitMap.get(mainTraitApi) : undefined;

        return {
          id: String(g.id || g.compSlug || Math.random()),
          compSlug: String(g.compSlug || ''),
          title: String(g.title || g.metaTitle || 'Đội hình Set 19'),
          metaTitle: String(g.metaTitle || g.title || ''),
          tier: String(g.tier || 'B').toUpperCase(),
          style: String(g.style || 'Standard'),
          difficulty: String(g.difficulty || 'Medium'),
          set: Number(g.set || setNum),
          displayIndex: Number(g.displayIndex ?? 999),
          sticker: g.sticker || null,
          updated: g.updated || null,
          mainChampion: {
            apiName: mainApi,
            name: mainMeta?.name || cleanDisplayName(mainApi),
            cost: Number(g.mainChampion?.cost || mainMeta?.cost || 1),
            icon: mainMeta?.icon || champIconUrl(mainApi),
          },
          mainItem: mainItemApi
            ? {
                apiName: mainItemApi,
                name: mainItemMeta?.name || cleanDisplayName(mainItemApi),
                icon: mainItemMeta?.icon || itemIconUrl(mainItemApi),
              }
            : null,
          mainTrait: mainTraitApi
            ? {
                apiName: mainTraitApi,
                name: mainTraitMeta?.name || cleanDisplayName(mainTraitApi),
                icon: mainTraitMeta?.icon || traitIconUrl(mainTraitApi),
              }
            : null,
          earlyComp: Array.isArray(g.earlyComp) ? g.earlyComp.map(mapUnit) : [],
          finalComp: Array.isArray(g.finalComp) ? g.finalComp.map(mapUnit) : [],
          augments: Array.isArray(g.augments)
            ? g.augments.map((a: any) => {
                const api = String(a?.apiName || a || '');
                const am = augmentMap.get(api);
                return {
                  apiName: api,
                  name: am?.name || cleanDisplayName(api),
                  description: am?.description || '',
                  icon: am?.icon || augmentIconUrl(api),
                  disabled: Boolean(a?.disabled),
                };
              })
            : [],
          augmentTypes: Array.isArray(g.augmentTypes) ? g.augmentTypes : [],
          augmentsTip: String(g.augmentsTip || ''),
          carousel: Array.isArray(g.carousel)
            ? g.carousel.map((c: any) => {
                const api = String(c?.apiName || c || '');
                const im = itemMap.get(api);
                return {
                  apiName: api,
                  name: im?.name || cleanDisplayName(api),
                  icon: im?.icon || itemIconUrl(api),
                };
              })
            : [],
          tips: Array.isArray(g.tips)
            ? g.tips.map((t: any) => ({
                stage: String(t?.stage || ''),
                tip: String(t?.tip || ''),
              }))
            : [],
        };
      });

    // Chuẩn hóa Items Tierlist
    const itemsTierlist = toArray(itemsTierRaw, ['items_tierlists', 'data']).map((cat: any) => {
      const tiers: Record<string, Array<{ apiName: string; name: string; icon: string }>> = {};
      for (const tierKey of ['S', 'A', 'B', 'C']) {
        const arr = Array.isArray(cat?.tier?.[tierKey]) ? cat.tier[tierKey] : [];
        tiers[tierKey] = arr.map((api: string) => {
          const im = itemMap.get(String(api));
          return {
            apiName: String(api),
            name: im?.name || cleanDisplayName(api),
            icon: im?.icon || itemIconUrl(api),
          };
        });
      }
      return {
        id: String(cat.id || cat.type || ''),
        type: String(cat.type || 'craftables'),
        tiers,
      };
    });

    // Chuẩn hóa Augments Tierlist
    const augmentsTierlist = toArray(augmentsTierRaw, ['augments_tierlists', 'augments', 'data']).map((cat: any) => {
      const tiers: Record<string, Array<{ apiName: string; name: string; icon: string }>> = {};
      for (const tierKey of ['S', 'A', 'B', 'C']) {
        const arr = Array.isArray(cat?.tier?.[tierKey]) ? cat.tier[tierKey] : [];
        tiers[tierKey] = arr.map((api: string) => {
          const am = augmentMap.get(String(api));
          return {
            apiName: String(api),
            name: am?.name || cleanDisplayName(api),
            icon: am?.icon || augmentIconUrl(api),
          };
        });
      }
      return {
        id: String(cat.id || cat.type || ''),
        type: String(cat.type || 'augments'),
        tiers,
      };
    });

    // Trích patch từ __data.json của SvelteKit (nếu có)
    let patch = '19.2b';
    try {
      const nodes = layoutDataRaw?.nodes;
      if (Array.isArray(nodes)) {
        for (const node of nodes) {
          const dataArr = node?.data;
          if (Array.isArray(dataArr)) {
            const patchStr = dataArr.find((v: any) => typeof v === 'string' && /^\d+\.\d+[a-z]?$/i.test(v));
            if (patchStr) {
              patch = patchStr;
              break;
            }
          }
        }
      }
    } catch {
      // Giữ mặc định
    }

    const payload = {
      success: true,
      source: 'TFTAcademy',
      set: setNum,
      patch,
      totalComps: guides.length,
      guides,
      itemsTierlist,
      augmentsTierlist,
    };

    memoryCache.set(responseCacheKey, { data: payload, expiresAt: Date.now() + CACHE_TTL_MS });
    return NextResponse.json(payload, {
      headers: { 'Cache-Control': 'public, s-maxage=1800, stale-while-revalidate=3600' },
    });
  } catch (err: any) {
    console.error('[GET /api/tft/academy] Error:', err?.message || err);
    return NextResponse.json(
      { success: false, message: 'Không thể tải dữ liệu TFTAcademy' },
      { status: 502 },
    );
  }
}
