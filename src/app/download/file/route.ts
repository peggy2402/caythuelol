import { NextRequest, NextResponse } from 'next/server';

import {
  isValidDesktopPlatform,
  resolveDesktopAssetUpstream,
} from '@/lib/desktop-releases';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const tag = (searchParams.get('tag') || '').trim();
  const platform = searchParams.get('platform');

  if (!tag || !/^desktop-v[0-9A-Za-z._-]+$/.test(tag) || !isValidDesktopPlatform(platform)) {
    return NextResponse.json(
      { error: 'Thông tin phiên bản hoặc nền tảng tải không hợp lệ.' },
      { status: 400 },
    );
  }

  const asset = await resolveDesktopAssetUpstream(tag, platform);
  if (!asset) {
    return NextResponse.json(
      { error: 'Không tìm thấy gói cài đặt cho phiên bản này.' },
      { status: 404 },
    );
  }

  try {
    const headers: Record<string, string> = {
      'User-Agent': 'LeoRank-Web/1.0',
    };
    if (process.env.GITHUB_TOKEN) {
      headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN.trim()}`;
    }

    // Lấy liên kết CDN ẩn danh đã ký (không để lộ đường dẫn kho mã nguồn nội bộ)
    const upstreamRes = await fetch(asset.url, {
      method: 'GET',
      headers,
      redirect: 'manual',
      cache: 'no-store',
      signal: AbortSignal.timeout(10000),
    });

    const signedCdnLocation = upstreamRes.headers.get('location');
    if (upstreamRes.status >= 300 && upstreamRes.status < 400 && signedCdnLocation) {
      // Hủy tiêu thụ body không cần thiết trước khi redirect
      void upstreamRes.body?.cancel();
      return NextResponse.redirect(signedCdnLocation, {
        status: 302,
        headers: {
          'Cache-Control': 'no-store',
        },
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

    return NextResponse.json(
      { error: 'Tệp cài đặt tạm thời không khả dụng. Vui lòng thử lại sau ít phút.' },
      { status: 502 },
    );
  } catch {
    return NextResponse.json(
      { error: 'Không thể kết nối tới máy chủ tải xuống. Vui lòng thử lại sau.' },
      { status: 502 },
    );
  }
}
