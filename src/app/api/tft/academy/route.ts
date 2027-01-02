import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';

export const dynamic = 'force-dynamic';

function isValidJwtRequest(req: NextRequest): boolean {
  const authHeader = req.headers.get('authorization') || '';
  const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const cookieToken = req.cookies.get('token')?.value?.trim() || '';
  const token = bearerToken || cookieToken;
  if (!token) return false;

  const parts = token.split('.');
  if (parts.length !== 3) return false;

  try {
    const payloadJson = Buffer.from(parts[1], 'base64url').toString('utf8');
    const payload = JSON.parse(payloadJson);
    if (!payload?.userId) return false;
    if (typeof payload.exp === 'number' && payload.exp * 1000 < Date.now()) {
      return false;
    }

    const secret = process.env.JWT_SECRET;
    if (secret) {
      const expectedSig = crypto
        .createHmac('sha256', secret)
        .update(`${parts[0]}.${parts[1]}`)
        .digest('base64url');
      if (expectedSig !== parts[2]) return false;
    }
    return true;
  } catch {
    return false;
  }
}

const CACHE_TTL_MS = 30 * 60 * 1000;
const memoryCache = new Map<string, { data: any; expiresAt: number }>();
const translationCache = new Map<string, string>();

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

async function translateEnToVi(text: string): Promise<string> {
  const clean = String(text || '').trim();
  if (!clean) return '';
  const hit = translationCache.get(clean);
  if (hit) return hit;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=vi&dt=t&q=${encodeURIComponent(clean)}`;
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) return clean;
    const data = await res.json();
    if (Array.isArray(data?.[0])) {
      const translated = data[0]
        .map((seg: any) => (Array.isArray(seg) ? String(seg[0] || '') : ''))
        .join('')
        .trim();
      if (translated) {
        translationCache.set(clean, translated);
        return translated;
      }
    }
  } catch {
    // Fallback sang tiếng Anh nếu dịch timeout
  }
  return clean;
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

const DIFFICULTY_VI: Record<string, string> = {
  EASY: 'Dễ',
  MEDIUM: 'Trung bình',
  HARD: 'Khó',
};

const AUGMENT_TYPE_VI: Record<string, string> = {
  ITEMS: 'Trang bị',
  ECON: 'Kinh tế',
  COMBAT: 'Giao tranh',
  EMBLEM: 'Ấn tộc/hệ',
};

export async function GET(req: NextRequest) {
  try {
    if (!isValidJwtRequest(req)) {
      return NextResponse.json(
        { success: false, message: 'Vui lòng đăng nhập để sử dụng tính năng ĐTCL' },
        { status: 401 },
      );
    }

    const { searchParams } = new URL(req.url);
    const setRaw = Number(searchParams.get('set') || 19);
    const setNum = Number.isFinite(setRaw) && setRaw >= 10 && setRaw <= 30 ? Math.floor(setRaw) : 19;
    const slugFilter = (searchParams.get('slug') || '').trim().toLowerCase();
    const includeAssets = searchParams.get('includeAssets') === '1';

    const responseCacheKey = slugFilter
      ? `v5:academy:detail:set:${setNum}:${slugFilter}:assets:${includeAssets ? 1 : 0}`
      : `v5:academy:full:set:${setNum}:assets:${includeAssets ? 1 : 0}`;
    const cachedFull = memoryCache.get(responseCacheKey);
    if (cachedFull && Date.now() < cachedFull.expiresAt) {
      return NextResponse.json(cachedFull.data, {
        headers: { 'Cache-Control': 'private, no-store' },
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

    const champMap = new Map<string, { apiName: string; name: string; cost: number; icon?: string; traits?: string[]; hexIndex?: string }>();
    const allChampionsList: Array<{ apiName: string; name: string; cost: number; icon: string; traits: string[]; hexIndex: string }> = [];
    for (const c of toArray(champsAssetRaw, ['champions', 'units', 'data'])) {
      const apiName = String(c?.apiName || c?.id || '').trim();
      if (!apiName) continue;
      const rawHex = String(c.hexIndex || c.code || '').trim().toLowerCase();
      const hexIndex = rawHex && /^[0-9a-f]{1,4}$/.test(rawHex) ? rawHex.padStart(3, '0').slice(-3) : '';
      const contribKeys =
        c?.traitContributions && typeof c.traitContributions === 'object'
          ? Object.keys(c.traitContributions)
          : [];
      const traitsArr =
        contribKeys.length > 0
          ? contribKeys
          : Array.isArray(c.traits)
            ? c.traits.map(String)
            : [];
      const entry = {
        apiName,
        name: c.name || cleanDisplayName(apiName),
        cost: Number(c.cost || 1),
        icon: c.icon || c.image || champIconUrl(apiName),
        traits: traitsArr,
        hexIndex,
      };
      champMap.set(apiName, entry);
      if (c?.id) champMap.set(String(c.id), entry);

      // Chỉ đưa tướng thật chơi được (có hexIndex và có ít nhất 1 Tộc/Hệ) vào kho tướng Builder
      if (hexIndex && traitsArr.length > 0 && entry.cost >= 1) {
        allChampionsList.push({
          apiName: entry.apiName,
          name: entry.name,
          cost: entry.cost,
          icon: entry.icon,
          traits: entry.traits,
          hexIndex: entry.hexIndex,
        });
      }
    }

    const itemMap = new Map<string, { apiName: string; name: string; description?: string; icon?: string; composition?: string[]; tags?: string[] }>();
    const allItemsList: Array<{ apiName: string; name: string; icon: string; composition: string[]; tags: string[]; category: 'craftable' | 'radiant' | 'artifact' | 'other' }> = [];
    for (const it of toArray(itemsAssetRaw, ['items', 'data'])) {
      const apiName = String(it?.apiName || it?.id || '').trim();
      if (!apiName) continue;
      const entry = {
        apiName,
        name: it.name || cleanDisplayName(apiName),
        description: it.description || '',
        icon: it.icon || it.image || itemIconUrl(apiName),
        composition: Array.isArray(it.composition) ? it.composition.map(String) : [],
        tags: Array.isArray(it.tags) ? it.tags.map(String) : [],
      };
      itemMap.set(apiName, entry);
      if (it?.id) itemMap.set(String(it.id), entry);
      if (!/debug|emptybag|blankslot/i.test(apiName)) {
        const low = apiName.toLowerCase();
        const category: 'craftable' | 'radiant' | 'artifact' | 'other' = low.includes('radiant')
          ? 'radiant'
          : low.includes('ornn') || low.includes('artifact')
            ? 'artifact'
            : !low.includes('emblem') && entry.composition.length === 2
              ? 'craftable'
              : 'other';
        allItemsList.push({
          apiName: entry.apiName,
          name: entry.name,
          icon: entry.icon,
          composition: entry.composition,
          tags: entry.tags,
          category,
        });
      }
    }
    const catRank: Record<string, number> = { craftable: 0, radiant: 1, artifact: 2, other: 3 };
    allItemsList.sort((a, b) => catRank[a.category] - catRank[b.category]);

    const augmentMap = new Map<string, { apiName: string; name: string; description?: string; tier?: number; stages?: string[]; icon?: string }>();
    const allAugmentsList: Array<{ apiName: string; name: string; description: string; tier: number; stages: string[]; icon: string }> = [];
    const seenAugKeys = new Set<string>();
    for (const aug of toArray(augmentsAssetRaw, ['augments', 'data'])) {
      const apiName = String(aug?.apiName || aug?.id || '').trim();
      if (!apiName || aug?.disabled === true) continue;
      const entry = {
        apiName,
        name: aug.name || cleanDisplayName(apiName),
        description: String(aug.description || '').replace(/<[^>]+>/g, ''),
        tier: typeof aug.tier === 'number' ? aug.tier : 2,
        stages: Array.isArray(aug.stages) ? aug.stages.map(String) : [],
        icon: aug.icon || aug.image || augmentIconUrl(apiName),
      };
      augmentMap.set(apiName, entry);
      if (aug?.id) augmentMap.set(String(aug.id), entry);
      const dedupeKey = `${entry.name.toLowerCase()}::${entry.tier}`;
      if (!seenAugKeys.has(dedupeKey)) {
        seenAugKeys.add(dedupeKey);
        allAugmentsList.push(entry);
      }
    }

    const traitMap = new Map<string, { apiName: string; name: string; icon?: string }>();
    const allTraitsList: Array<{ id?: string; apiName: string; name: string; icon: string }> = [];
    for (const tr of toArray(traitsAssetRaw, ['traits', 'data'])) {
      const apiName = String(tr?.apiName || tr?.id || '').trim();
      if (!apiName) continue;
      const entry = {
        apiName,
        name: tr.name || cleanDisplayName(apiName),
        icon: tr.icon || tr.image || traitIconUrl(apiName),
      };
      traitMap.set(apiName, entry);
      if (tr?.id) traitMap.set(String(tr.id), entry);
      allTraitsList.push({
        ...(tr?.id ? { id: String(tr.id) } : {}),
        apiName: entry.apiName,
        name: entry.name,
        icon: entry.icon,
      });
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

    const guidesRaw = toArray(compsRaw, ['guides', 'comps', 'data']).filter(
      (g: any) => g && g.isPublic !== false,
    );

    const targetGuides = slugFilter
      ? guidesRaw.filter(
          (g: any) =>
            String(g.compSlug || '').toLowerCase() === slugFilter ||
            String(g.id || '').toLowerCase() === slugFilter,
        )
      : guidesRaw;

    const guides = await Promise.all(
      targetGuides.map(async (g: any) => {
        const mainApi = String(g.mainChampion?.apiName || g.finalComp?.[0]?.apiName || '');
        const mainMeta = champMap.get(mainApi);
        const mainItemApi = String(g.mainItem?.apiName || '');
        const mainItemMeta = mainItemApi ? itemMap.get(mainItemApi) : undefined;
        const mainTraitApi = String(g.mainTrait || '');
        const mainTraitMeta = mainTraitApi ? traitMap.get(mainTraitApi) : undefined;

        const finalComp = Array.isArray(g.finalComp) ? g.finalComp.map(mapUnit) : [];
        const maxCapUnits = Array.isArray(g.maxCap) ? g.maxCap.map(mapUnit) : [];

        // Tạo Riot TFT Team Planner Code chuẩn từ hexIndex của các tướng trong đội hình
        const plannerCodes: string[] = [];
        for (const u of [...finalComp, ...maxCapUnits]) {
          const hex = champMap.get(u.apiName)?.hexIndex || '';
          if (hex.length === 3 && !plannerCodes.includes(hex)) {
            plannerCodes.push(hex);
          }
          if (plannerCodes.length >= 10) break;
        }
        const teamCode =
          plannerCodes.length > 0
            ? `02${plannerCodes.concat(Array(10 - plannerCodes.length).fill('000')).join('')}TFTSet${setNum}`
            : '';

        // Tính tổng Tộc/Hệ từ finalComp
        const traitCounter = new Map<string, number>();
        const seenChamps = new Set<string>();
        for (const unit of finalComp) {
          if (!unit.apiName || seenChamps.has(unit.apiName)) continue;
          seenChamps.add(unit.apiName);
          const meta = champMap.get(unit.apiName);
          for (const t of meta?.traits || []) {
            traitCounter.set(t, (traitCounter.get(t) || 0) + 1);
          }
        }
        const traitsSummary = Array.from(traitCounter.entries())
          .sort((a, b) => b[1] - a[1])
          .slice(0, 6)
          .map(([tKey, count]) => {
            const tm = traitMap.get(tKey);
            const resolvedApi = tm?.apiName || tKey;
            return {
              apiName: resolvedApi,
              name: tm?.name || cleanDisplayName(resolvedApi),
              icon: tm?.icon || traitIconUrl(resolvedApi),
              count,
            };
          });

        const rawDiff = String(g.difficulty || 'Medium');
        const diffVi = DIFFICULTY_VI[rawDiff.toUpperCase()] || rawDiff;

        const rawAugTypes: string[] = Array.isArray(g.augmentTypes) ? g.augmentTypes : [];
        const augTypesVi = rawAugTypes.map(
          (t) => AUGMENT_TYPE_VI[String(t).toUpperCase()] || String(t),
        );

        const rawTips: Array<{ stage: string; tip: string }> = Array.isArray(g.tips)
          ? g.tips.map((t: any) => ({
              stage: String(t?.stage || ''),
              tip: String(t?.tip || ''),
            }))
          : [];

        // Chỉ dịch tự động khi ở chế độ xem chi tiết (?slug=...) để danh sách tải cực nhanh
        let generalTipVi = String(g.generalTips || g.augmentsTip || '');
        let translatedTips = rawTips;
        if (slugFilter) {
          const [genTrans, ...tipTrans] = await Promise.all([
            generalTipVi ? translateEnToVi(generalTipVi) : Promise.resolve(''),
            ...rawTips.map((t) => translateEnToVi(t.tip)),
          ]);
          generalTipVi = genTrans;
          translatedTips = rawTips.map((t, idx) => ({
            stage: t.stage.replace(/^General(\s+Tips)?$/i, 'Mẹo chung').replace(/^Stage/i, 'Vòng'),
            tip: tipTrans[idx] || t.tip,
          }));
        }

        return {
          id: String(g.id || g.compSlug || Math.random()),
          compSlug: String(g.compSlug || ''),
          title: String(g.title || g.metaTitle || 'Đội hình Mùa 19'),
          metaTitle: String(g.metaTitle || g.title || ''),
          tier: String(g.tier || 'B').toUpperCase(),
          style: String(g.style || 'Standard'),
          difficulty: diffVi,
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
          traitsSummary,
          teamCode,
          earlyComp: Array.isArray(g.earlyComp) ? g.earlyComp.map(mapUnit) : [],
          finalComp,
          maxCap: maxCapUnits,
          levelUpUnits: Array.isArray(g.levelUpUnits) ? g.levelUpUnits.map(mapUnit) : [],
          altBuilds: Array.isArray(g.altBuilds) ? g.altBuilds.map(mapUnit) : [],
          augments: Array.isArray(g.augments)
            ? g.augments.map((a: any) => {
                const api = String(a?.apiName || a || '');
                const am = augmentMap.get(api);
                return {
                  apiName: api,
                  name: am?.name || cleanDisplayName(api),
                  description: am?.description || '',
                  icon: am?.icon || augmentIconUrl(api),
                  tier: am?.tier ?? 2,
                  disabled: Boolean(a?.disabled),
                };
              })
            : [],
          augmentTypes: augTypesVi,
          augmentsTip: slugFilter && g.augmentsTip ? await translateEnToVi(String(g.augmentsTip)) : String(g.augmentsTip || ''),
          generalTip: generalTipVi,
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
          tips: translatedTips,
        };
      }),
    );

    const itemsTierlist = slugFilter
      ? []
      : toArray(itemsTierRaw, ['items_tierlists', 'data']).map((cat: any) => {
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

    const augmentsTierlist = slugFilter
      ? []
      : toArray(augmentsTierRaw, ['augments_tierlists', 'augments', 'data']).map((cat: any) => {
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

    const allChampions = includeAssets ? allChampionsList : undefined;
    const allItems = includeAssets ? allItemsList : undefined;
    const allTraits = includeAssets ? allTraitsList : undefined;
    const allAugments = includeAssets ? allAugmentsList : undefined;

    const payload = {
      success: true,
      source: 'TFTAcademy',
      set: setNum,
      patch,
      totalComps: guides.length,
      guides,
      itemsTierlist,
      augmentsTierlist,
      ...(includeAssets ? { allChampions, allItems, allTraits, allAugments } : {}),
    };

    memoryCache.set(responseCacheKey, { data: payload, expiresAt: Date.now() + CACHE_TTL_MS });
    return NextResponse.json(payload, {
      headers: { 'Cache-Control': 'private, no-store' },
    });
  } catch (err: any) {
    console.error('[GET /api/tft/academy] Error:', err?.message || err);
    return NextResponse.json(
      { success: false, message: 'Không thể tải dữ liệu TFTAcademy' },
      { status: 502 },
    );
  }
}
