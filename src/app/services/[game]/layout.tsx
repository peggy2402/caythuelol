import type { Metadata } from 'next';
import { getGameById } from '@/lib/games';
import ServiceSeoContent from '@/components/seo/ServiceSeoContent';

const GAME_HUB_SEO: Record<string, { title: string; description: string }> = {
  aov: {
    title: 'Cày thuê Liên Quân uy tín, bảng giá theo rank | LeoRank',
    description:
      'Dịch vụ cày thuê Liên Quân Mobile từ Đồng đến Huyền Thoại. Xem bảng giá từng bậc, chọn Booster Chiến Tướng và bảo vệ Escrow 100% tại LeoRank.',
  },
  lol: {
    title: 'Cày thuê Liên Minh (LMHT) uy tín, bảng giá | LeoRank',
    description:
      'Cày thuê LMHT (LOL) từ Sắt đến Thách Đấu, cày thông thạo và coaching 1-1 cùng cao thủ. Bảo mật VPN, ký quỹ Escrow an toàn tại LeoRank.',
  },
  valorant: {
    title: 'Cày thuê Valorant uy tín, kéo rank Radiant | LeoRank',
    description:
      'Dịch vụ cày thuê Valorant từ Iron đến Radiant, cày điểm RR, phân hạng và Battle Pass. Booster tay to, bảo vệ giao dịch Escrow tại LeoRank.',
  },
  tft: {
    title: 'Cày thuê TFT (ĐTCL) uy tín, lên Thách Đấu | LeoRank',
    description:
      'Cày thuê Đấu Trường Chân Lý (TFT) mùa mới siêu tốc, cày điểm LP và coaching đội hình meta. Đặt đơn minh bạch, bảo vệ Escrow tại LeoRank.',
  },
  wildrift: {
    title: 'Cày thuê Tốc Chiến uy tín, giá tốt | LeoRank',
    description:
      'Dịch vụ cày thuê Liên Minh Tốc Chiến từ Sắt đến Thách Đấu. Chọn Booster chuyên nghiệp, theo dõi tiến độ trực tiếp và bảo vệ Escrow.',
  },
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ game: string }>;
}): Promise<Metadata> {
  const { game } = await params;
  const key = game.toLowerCase();
  const gameDef = getGameById(key);
  const gameName = gameDef?.name || game.toUpperCase();

  const custom = GAME_HUB_SEO[key];
  const title =
    custom?.title || `Cày thuê ${gameName} uy tín, bảng giá dịch vụ | LeoRank`;
  const description =
    custom?.description ||
    `Đặt dịch vụ cày thuê ${gameName} chuyên nghiệp tại LeoRank. Xem bảng giá minh bạch, chọn Booster xác thực và được bảo vệ thanh toán Escrow 100%.`;

  return {
    title,
    description,
    keywords: [
      `cày thuê ${gameName.toLowerCase()}`,
      `cày thuê ${gameDef?.shortName?.toLowerCase() || key}`,
      `cày thuê ${gameDef?.shortName?.toLowerCase() || key} giá rẻ`,
      `cày thuê ${gameDef?.shortName?.toLowerCase() || key} uy tín`,
      `bảng giá cày thuê ${gameDef?.shortName?.toLowerCase() || key}`,
      'cày thuê uy tín',
      'kéo rank giá rẻ',
    ],
    alternates: {
      canonical: `/services/${game}`,
    },
    robots: {
      index: true,
      follow: true,
    },
    openGraph: {
      title,
      description,
      url: `/services/${game}`,
      type: 'website',
    },
  };
}

export default async function GameHubLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ game: string }>;
}) {
  const { game } = await params;
  return (
    <>
      {children}
      <ServiceSeoContent gameId={game} />
    </>
  );
}
