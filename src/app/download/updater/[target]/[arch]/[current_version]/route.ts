import { NextRequest, NextResponse } from 'next/server';

import { getSignedUpdaterPayload } from '@/lib/desktop-releases';

export const dynamic = 'force-dynamic';

const ALLOWED_TARGETS = new Set(['darwin', 'windows', 'linux']);
const ALLOWED_ARCHS = new Set(['aarch64', 'x86_64', 'i686', 'armv7']);

export async function GET(
  request: NextRequest,
  context: {
    params: Promise<{ target: string; arch: string; current_version: string }>;
  },
) {
  const { target, arch, current_version: currentVersion } = await context.params;

  if (!ALLOWED_TARGETS.has(target.toLowerCase()) || !ALLOWED_ARCHS.has(arch.toLowerCase())) {
    return new NextResponse(null, { status: 204 });
  }

  const publicOrigin =
    process.env.NEXT_PUBLIC_SITE_URL ||
    new URL(request.url).origin ||
    'https://www.leorankgg.vn';

  const payload = await getSignedUpdaterPayload(target, arch, currentVersion, publicOrigin);

  if (!payload) {
    return new NextResponse(null, {
      status: 204,
      headers: {
        'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=120',
      },
    });
  }

  return NextResponse.json(payload, {
    status: 200,
    headers: {
      'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=120',
    },
  });
}
