import { NextRequest, NextResponse } from 'next/server';

import { resolveNamedReleaseAssetUpstream } from '@/lib/desktop-releases';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const tag = (searchParams.get('tag') || '').trim();
  const assetName = (searchParams.get('asset') || '').trim();

  if (
    !tag ||
    !/^desktop-v[0-9A-Za-z._-]+$/.test(tag) ||
    !assetName ||
    assetName.includes('/') ||
    assetName.includes('\\') ||
    assetName.includes('..')
  ) {
    return NextResponse.json({ error: 'Tham số cập nhật không hợp lệ.' }, { status: 400 });
  }

  const asset = await resolveNamedReleaseAssetUpstream(tag, assetName);
  if (!asset) {
    return NextResponse.json({ error: 'Không tìm thấy gói cập nhật.' }, { status: 404 });
  }

  try {
    const headers: Record<string, string> = {
      'User-Agent': 'LeoRank-Web/1.0',
    };
    if (process.env.GITHUB_TOKEN) {
      headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN.trim()}`;
    }

    const upstreamRes = await fetch(asset.url, {
      method: 'GET',
      headers,
      redirect: 'manual',
      cache: 'no-store',
      signal: AbortSignal.timeout(10000),
    });

    const signedCdnLocation = upstreamRes.headers.get('location');
    if (upstreamRes.status >= 300 && upstreamRes.status < 400 && signedCdnLocation) {
      void upstreamRes.body?.cancel();
      return NextResponse.redirect(signedCdnLocation, {
        status: 302,
        headers: { 'Cache-Control': 'no-store' },
      });
    }

    if (upstreamRes.ok && upstreamRes.body) {
      const safeFilename = asset.name.replace(/["\\\r\n]/g, '_');
      return new NextResponse(upstreamRes.body, {
        status: 200,
        headers: {
          'Content-Type': upstreamRes.headers.get('content-type') || 'application/octet-stream',
          'Content-Disposition': `attachment; filename="${safeFilename}"`,
          'Cache-Control': 'no-store',
        },
      });
    }

    return NextResponse.json({ error: 'Gói cập nhật tạm thời không khả dụng.' }, { status: 502 });
  } catch {
    return NextResponse.json(
      { error: 'Không thể kết nối máy chủ gói cập nhật.' },
      { status: 502 },
    );
  }
}
