import { NextResponse } from 'next/server';

import { getDesktopReleasesPayload } from '@/lib/desktop-releases';

export const dynamic = 'force-dynamic';

export async function GET() {
  const payload = await getDesktopReleasesPayload();

  return NextResponse.json(payload, {
    status: 200,
    headers: {
      'Cache-Control': 'public, s-maxage=120, stale-while-revalidate=300',
    },
  });
}
