import { ImageResponse } from 'next/og';
import { NextRequest } from 'next/server';

export const runtime = 'edge';

interface PricingColumn {
  name: string;
  logoPath: string;
  accent: string;
  bgTint: string;
  items: Array<{ label: string; price: string }>;
}

const COLUMNS: PricingColumn[] = [
  {
    name: 'LMHT',
    logoPath: '/images/game-logos/lol.png',
    accent: '#22d3ee',
    bgTint: 'rgba(34, 211, 238, 0.10)',
    items: [
      { label: 'Cày Rank Cấp Bậc', price: '40.000đ / Bậc' },
      { label: 'Cày Điểm LP', price: '36.000đ / LP' },
      { label: 'Cày Số Trận Thắng', price: '30.000đ / Trận' },
      { label: 'Coaching 1-1', price: '120.000đ / 1h' },
    ],
  },
  {
    name: 'VALORANT',
    logoPath: '/images/game-logos/valorant.png',
    accent: '#fb7185',
    bgTint: 'rgba(251, 113, 133, 0.10)',
    items: [
      { label: 'Cày Rank Cấp Bậc', price: '40.000đ / Bậc' },
      { label: 'Cày Điểm RR', price: '5.000đ / RR' },
      { label: 'Cày Số Trận Thắng', price: '30.000đ / Trận' },
      { label: 'Coaching 1-1', price: '120.000đ / 1h' },
    ],
  },
  {
    name: 'LIÊN QUÂN',
    logoPath: '/images/game-logos/aov.png',
    accent: '#fbbf24',
    bgTint: 'rgba(251, 191, 36, 0.10)',
    items: [
      { label: 'Cày Rank Liên Quân', price: '25.000đ' },
      { label: 'Cày Theo Số Sao', price: '5k–30k / Sao' },
      { label: 'Cày Số Trận Thắng', price: '30.000đ / Trận' },
    ],
  },
];

export async function GET(req: NextRequest) {
  const { origin, searchParams } = new URL(req.url);
  const title = (searchParams.get('title') || 'LEORANK GG STORE').trim();
  const baseOrigin = origin.includes('localhost') ? 'https://www.leorankgg.vn' : origin;

  return new ImageResponse(
    (
      <div
        style={{
          width: '1200px',
          height: '630px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '40px 48px',
          background: 'linear-gradient(135deg, #090d16 0%, #0d1322 50%, #07090f 100%)',
          color: '#ffffff',
          fontFamily: 'sans-serif',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        {/* Top Gradient Bar */}
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: '6px',
            background: 'linear-gradient(90deg, #22d3ee, #3b82f6, #fb7185, #fbbf24)',
          }}
        />

        {/* Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <img
              src={`${baseOrigin}/logo.png`}
              width={54}
              height={54}
              style={{ borderRadius: '14px', objectFit: 'contain' }}
            />
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <span
                style={{
                  fontSize: '30px',
                  fontWeight: 900,
                  letterSpacing: '0.04em',
                  color: '#ffffff',
                }}
              >
                {title}
              </span>
              <span style={{ fontSize: '15px', color: '#94a3b8', marginTop: '2px' }}>
                Bảng Giá Dịch Vụ HOT Nhất Tuần • Uy Tín — Bảo Mật — Siêu Tốc
              </span>
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              padding: '10px 20px',
              borderRadius: '999px',
              background: 'rgba(245, 158, 11, 0.16)',
              border: '1px solid rgba(245, 158, 11, 0.45)',
              color: '#fbbf24',
              fontSize: '16px',
              fontWeight: 800,
            }}
          >
            BẢNG GIÁ CHÍNH THỨC
          </div>
        </div>

        {/* 3 Game Columns */}
        <div
          style={{
            display: 'flex',
            gap: '20px',
            flex: 1,
            marginTop: '28px',
            marginBottom: '24px',
          }}
        >
          {COLUMNS.map((col) => (
            <div
              key={col.name}
              style={{
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                borderRadius: '20px',
                background: 'rgba(15, 23, 42, 0.78)',
                border: `1px solid ${col.accent}44`,
                padding: '22px',
              }}
            >
              {/* Game Header with real PNG logo */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  paddingBottom: '14px',
                  marginBottom: '14px',
                  borderBottom: '1px solid rgba(148, 163, 184, 0.16)',
                }}
              >
                <div
                  style={{
                    width: '44px',
                    height: '44px',
                    borderRadius: '12px',
                    background: col.bgTint,
                    border: `1px solid ${col.accent}55`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '6px',
                  }}
                >
                  <img
                    src={`${baseOrigin}${col.logoPath}`}
                    width={32}
                    height={32}
                    style={{ objectFit: 'contain' }}
                  />
                </div>
                <span
                  style={{
                    fontSize: '21px',
                    fontWeight: 900,
                    color: col.accent,
                    letterSpacing: '0.03em',
                  }}
                >
                  {col.name}
                </span>
              </div>

              {/* Service Rows */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {col.items.map((item) => (
                  <div
                    key={item.label}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      background: 'rgba(255, 255, 255, 0.03)',
                      borderRadius: '12px',
                      padding: '10px 14px',
                    }}
                  >
                    <span style={{ fontSize: '14px', color: '#cbd5e1', fontWeight: 600 }}>
                      {item.label}
                    </span>
                    <span
                      style={{
                        fontSize: '18px',
                        fontWeight: 900,
                        color: '#ffffff',
                        marginTop: '2px',
                      }}
                    >
                      {item.price}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderTop: '1px solid rgba(148, 163, 184, 0.16)',
            paddingTop: '16px',
          }}
        >
          <span style={{ fontSize: '18px', fontWeight: 800, color: '#38bdf8' }}>
            https://www.leorankgg.vn
          </span>
          <span style={{ fontSize: '15px', color: '#94a3b8', fontWeight: 600 }}>
            Đặt đơn tự động 24/7 • Bảo vệ đơn hàng 100%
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
