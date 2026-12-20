import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Dịch Vụ Cày Thuê & Bảng Giá',
  description:
    'Bảng giá cày thuê Liên Quân, LMHT, Valorant, Tốc Chiến, ĐTCL minh bạch tại LEORANK GG. Chọn Booster xác thực và bảo vệ giao dịch Escrow.',
  keywords: [
    'dịch vụ cày thuê game',
    'bảng giá cày thuê',
    'thuê booster',
    'cày thuê uy tín',
    'boost rank',
    'cày thuê lol',
    'cày thuê liên quân',
    'cày thuê valorant',
    'cày thuê tốc chiến',
    'cày thuê tft',
    'kéo rank giá rẻ',
  ],
  openGraph: {
    title: 'Dịch Vụ Cày Thuê Game Uy Tín - Bảng Giá & Thuê Booster | LEORANK',
    description: 'Chọn ngay Booster ưng ý để leo rank thần tốc trong mọi tựa game. Cam kết bảo mật tài khoản và hoàn tiền nếu không đạt yêu cầu.',
    type: 'website',
    url: '/services',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'LeoRank Dịch Vụ Cày Thuê Bảng Giá',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Dịch Vụ Cày Thuê Game Uy Tín - Bảng Giá & Thuê Booster | LEORANK',
    description: 'Bảng giá cày rank LMHT, Tốc Chiến, Valorant, Liên Quân Mobile công khai, minh bạch, bảo mật tuyệt đối.',
    images: ['/og-image.png'],
  },
  alternates: {
    canonical: '/services',
  },
};

export default function ServicesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}