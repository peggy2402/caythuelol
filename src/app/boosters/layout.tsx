import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Danh Sách Booster Chuyên Nghiệp',
  description:
    'Xem hồ sơ, tỷ lệ thắng và đánh giá thực tế của đội ngũ Booster Liên Quân, LMHT, Valorant, ĐTCL tại LEORANK GG trước khi đặt đơn.',
  keywords: [
    'danh sách booster',
    'thuê booster lmht',
    'booster thách đấu',
    'Booster cày thuê',
    'thuê cày rank liên minh',
    'thuê cày rank tốc chiến',
    'thuê cày valorant',
    'leorank booster',
  ],
  alternates: {
    canonical: '/boosters',
  },
  openGraph: {
    title: 'Danh Sách Booster Cày Thuê Chuyên Nghiệp | LeoRank',
    description:
      'Chọn Booster cày thuê uy tín, xem review chân thật, tỷ lệ thắng cao. Leo rank bảo mật tuyệt đối tại LeoRank.',
    url: '/boosters',
    type: 'website',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'LeoRank Boosters Marketplace',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Danh Sách Booster Cày Thuê Chuyên Nghiệp | LeoRank',
    description: 'Chọn Booster cày rank Thách Đấu, Cao Thủ uy tín số 1 Việt Nam.',
    images: ['/og-image.png'],
  },
};

export default function BoostersLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
