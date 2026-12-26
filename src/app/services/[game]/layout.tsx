import type { Metadata } from 'next';
import { getGameById } from '@/lib/games';
import ServiceSeoContent from '@/components/seo/ServiceSeoContent';

const GAME_HUB_SEO: Record<string, { title: string; description: string }> = {
  aov: {
    title: 'Cày Thuê Liên Quân Uy Tín, Bảng Giá Từng Bậc Rank',
    description:
      'Dịch vụ cày thuê Liên Quân Mobile từ Đồng đến Huyền Thoại. Xem bảng giá từng bậc, cày sao, chọn Booster Chiến Tướng và thanh toán minh bạch & hoàn tiền nếu không đạt tại LeoRank.',
  },
  lol: {
    title: 'Cày Thuê Liên Minh (LMHT) Uy Tín, Bảng Giá Dịch Vụ',
    description:
      'Cày thuê LMHT (LOL) từ Sắt đến Thách Đấu, cày trận thắng, thông thạo tướng và coaching 1-1. Bảo mật VPN, ký quỹ Escrow an toàn tại LeoRank.',
  },
  valorant: {
    title: 'Cày Thuê Valorant Uy Tín, Kéo Rank Radiant Giá Rẻ',
    description:
      'Dịch vụ cày thuê Valorant từ Iron đến Radiant, cày điểm RR, phân hạng và trận thắng. Booster tay to xác thực, bảo vệ giao dịch Escrow tại LeoRank.',
  },
  tft: {
    title: 'Cày Thuê TFT (ĐTCL) Uy Tín, Kéo Rank Thách Đấu',
    description:
      'Cày thuê Đấu Trường Chân Lý (TFT) mùa mới siêu tốc, cày điểm LP và coaching đội hình meta. Đặt đơn minh bạch, bảo vệ Escrow tại LeoRank.',
  },
  wildrift: {
    title: 'Cày Thuê Tốc Chiến Uy Tín, Bảng Giá Kéo Rank',
    description:
      'Dịch vụ cày thuê Liên Minh Tốc Chiến từ Sắt đến Thách Đấu. Chọn Booster chuyên nghiệp, theo dõi tiến độ trực tiếp và bảo vệ Escrow.',
  },
  fconline: {
    title: 'Cày Thuê FC Online (FO4) Uy Tín, Kéo Rank Siêu Tốc',
    description:
      'Dịch vụ cày thuê FC Online xếp hạng 1vs1, Giả Lập Xếp Hạng và cày BP. Bảo mật tài khoản, hoàn tiền minh bạch qua Escrow tại LeoRank.',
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
  const displayName =
    gameName.length > 14 && gameDef?.shortName ? gameDef.shortName : gameName;
  const title =
    custom?.title || `Cày Thuê ${displayName} Uy Tín, Bảng Giá`;
  const rawDesc =
    custom?.description ||
    `Đặt dịch vụ cày thuê ${displayName} tại LEORANK GG. Xem bảng giá minh bạch, chọn Booster xác thực và thanh toán minh bạch & hoàn tiền nếu không đạt.`;
  const description =
    rawDesc.length > 155 ? `${rawDesc.slice(0, 152).replace(/\s+\S*$/, '')}...` : rawDesc;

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
