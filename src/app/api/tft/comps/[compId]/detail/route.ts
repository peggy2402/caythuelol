import { NextRequest, NextResponse } from 'next/server';

const detailCache = new Map<string, { data: any; expiresAt: number }>();
const CACHE_TTL_MS = 30 * 60 * 1000;

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ compId: string }> },
) {
  try {
    const { compId } = await context.params;
    const cleanCompId = String(compId || '').replace(/[^0-9]/g, '');
    if (!cleanCompId) {
      return NextResponse.json({ success: false, message: 'Invalid compId' }, { status: 400 });
    }

    const { searchParams } = new URL(req.url);
    const queue = searchParams.get('queue') === '1160' ? '1160' : '1100';
    const clusterGroupId =
      String(searchParams.get('clusterGroupId') || cleanCompId.slice(0, 3)).replace(/[^0-9]/g, '') ||
      cleanCompId.slice(0, 3);

    const cacheKey = `${cleanCompId}:${clusterGroupId}:${queue}`;
    const hit = detailCache.get(cacheKey);
    if (hit && hit.expiresAt > Date.now()) {
      return NextResponse.json(hit.data, {
        headers: { 'Cache-Control': 'public, s-maxage=1800, stale-while-revalidate=3600' },
      });
    }

    const url = `https://api-hc.metatft.com/tft-comps-api/comp_details?comp=${cleanCompId}&cluster_id=${clusterGroupId}&queue=${queue}`;
    const res = await fetch(url, {
      headers: {
        Accept: 'application/json',
        'User-Agent': 'LeoRankGG/1.0 (+https://www.leorankgg.vn)',
      },
      next: { revalidate: 1800 },
    });

    if (!res.ok) {
      return NextResponse.json(
        { success: false, message: `Upstream ${res.status}` },
        { status: 502 },
      );
    }

    const raw = await res.json();
    const rawUnits: Record<string, any> = raw?.results?.positioning?.units || {};
    const positioning: Record<string, Array<{ cell: string; count: number }>> = {};

    for (const [unitId, val] of Object.entries(rawUnits)) {
      const list = Array.isArray(val?.positions) ? val.positions : [];
      positioning[unitId] = list
        .slice(0, 8)
        .map((p: any) => ({
          cell: String(p.cell || ''),
          count: Number(p.count || 0),
        }))
        .filter((p: { cell: string; count: number }) => /^cell_\d+$/.test(p.cell));
    }

    const payload = {
      success: true,
      compId: cleanCompId,
      positioning,
    };

    detailCache.set(cacheKey, { data: payload, expiresAt: Date.now() + CACHE_TTL_MS });

    return NextResponse.json(payload, {
      headers: { 'Cache-Control': 'public, s-maxage=1800, stale-while-revalidate=3600' },
    });
  } catch (err: any) {
    console.error('[GET /api/tft/comps/[compId]/detail] Error:', err?.message || err);
    return NextResponse.json(
      { success: false, message: 'Không thể tải vị trí đặt tướng' },
      { status: 502 },
    );
  }
}
