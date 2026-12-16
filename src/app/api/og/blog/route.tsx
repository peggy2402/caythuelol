import { ImageResponse } from 'next/og';
import { NextRequest } from 'next/server';

export const runtime = 'edge';

const GAME_THEMES: Record<
  string,
  { accent: string; accentSoft: string; bgFrom: string; bgTo: string; badge: string }
> = {
  VALORANT: {
    accent: '#fb7185',
    accentSoft: 'rgba(251, 113, 133, 0.18)',
    bgFrom: '#1a0b12',
    bgTo: '#090b10',
    badge: 'VALORANT',
  },
  AOV: {
    accent: '#fbbf24',
    accentSoft: 'rgba(251, 191, 36, 0.18)',
    bgFrom: '#1a1408',
    bgTo: '#090b10',
    badge: 'LIÊN QUÂN MOBILE',
  },
  TFT: {
    accent: '#c084fc',
    accentSoft: 'rgba(192, 132, 252, 0.18)',
    bgFrom: '#160d24',
    bgTo: '#090b10',
    badge: 'ĐTCL / TFT',
  },
  WILDRIFT: {
    accent: '#34d399',
    accentSoft: 'rgba(52, 211, 153, 0.18)',
    bgFrom: '#081c18',
    bgTo: '#090b10',
    badge: 'TỐC CHIẾN',
  },
  CS2: {
    accent: '#fb923c',
    accentSoft: 'rgba(251, 146, 60, 0.18)',
    bgFrom: '#1c1209',
    bgTo: '#090b10',
    badge: 'COUNTER-STRIKE 2',
  },
  LOL: {
    accent: '#22d3ee',
    accentSoft: 'rgba(34, 211, 238, 0.18)',
    bgFrom: '#081826',
    bgTo: '#090b10',
    badge: 'LIÊN MINH HUYỀN THOẠI',
  },
};

function resolveTheme(gameParam: string) {
  const g = (gameParam || '').toLowerCase();
  if (g.includes('valorant') || g.includes('val')) return GAME_THEMES.VALORANT;
  if (g.includes('liên quân') || g.includes('aov')) return GAME_THEMES.AOV;
  if (g.includes('đtcl') || g.includes('tft')) return GAME_THEMES.TFT;
  if (g.includes('tốc chiến') || g.includes('wild')) return GAME_THEMES.WILDRIFT;
  if (g.includes('cs2') || g.includes('counter')) return GAME_THEMES.CS2;
  return GAME_THEMES.LOL;
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const rawTitle = (searchParams.get('title') || 'Tin Tức & Cẩm Nang Leo Rank Esports').trim();
  const rawGame = (searchParams.get('game') || 'Liên Minh Huyền Thoại').trim();

  const title = rawTitle.length > 95 ? `${rawTitle.slice(0, 92)}...` : rawTitle;
  const theme = resolveTheme(rawGame);

  return new ImageResponse(
    (
      <div
        style={{
          width: '1200px',
          height: '630px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '56px 64px',
          background: `linear-gradient(135deg, ${theme.bgFrom} 0%, ${theme.bgTo} 65%, #05060a 100%)`,
          color: '#ffffff',
          fontFamily: 'sans-serif',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        {/* Top Accent Bar */}
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: '8px',
            background: `linear-gradient(90deg, ${theme.accent}, #3b82f6, #10b981)`,
          }}
        />

        {/* Ambient Glow Circle */}
        <div
          style={{
            position: 'absolute',
            top: '-140px',
            right: '-100px',
            width: '520px',
            height: '520px',
            borderRadius: '9999px',
            background: theme.accentSoft,
            filter: 'blur(90px)',
          }}
        />

        {/* Header Row: Brand + Game Badge */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            width: '100%',
            zIndex: 1,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <div
              style={{
                width: '44px',
                height: '44px',
                borderRadius: '12px',
                background: `linear-gradient(135deg, ${theme.accent}, #2563eb)`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '22px',
                fontWeight: 900,
                color: '#05060a',
              }}
            >
              LR
            </div>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <span style={{ fontSize: '24px', fontWeight: 900, letterSpacing: '1.5px' }}>
                LEORANK GG
              </span>
              <span style={{ fontSize: '13px', color: '#94a3b8', letterSpacing: '2px' }}>
                ESPORTS NEWS &amp; META GUIDES
              </span>
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              padding: '10px 22px',
              borderRadius: '9999px',
              background: theme.accentSoft,
              border: `2px solid ${theme.accent}`,
              color: theme.accent,
              fontSize: '18px',
              fontWeight: 800,
              letterSpacing: '1px',
            }}
          >
            {theme.badge}
          </div>
        </div>

        {/* Main Title */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '18px',
            maxWidth: '1020px',
            zIndex: 1,
          }}
        >
          <div
            style={{
              fontSize: title.length > 62 ? '46px' : '54px',
              fontWeight: 900,
              lineHeight: 1.22,
              color: '#f8fafc',
              letterSpacing: '-0.5px',
            }}
          >
            {title}
          </div>
        </div>

        {/* Footer Row */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderTop: '1px solid rgba(255,255,255,0.12)',
            paddingTop: '24px',
            zIndex: 1,
          }}
        >
          <span style={{ fontSize: '20px', color: '#cbd5e1', fontWeight: 600 }}>
            leorankgg.vn/blogs
          </span>
          <span
            style={{
              fontSize: '16px',
              color: theme.accent,
              fontWeight: 700,
              letterSpacing: '1px',
            }}
          >
            BOOSTING • DUO • COACHING
          </span>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      headers: {
        'Cache-Control': 'public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400',
      },
    },
  );
}
