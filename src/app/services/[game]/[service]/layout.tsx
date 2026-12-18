import { Metadata } from 'next';
import { GAMES_CATALOG } from '@/lib/games';

const SERVICE_TITLES: Record<string, string> = {
  'rank-boost': 'Cày Cấp Bậc (Rank Boost)',
  'net-wins': 'Cày Trận Thắng (Net Wins)',
  'placements': 'Cày 5 Trận Phân Hạng Đầu Mùa (Placements)',
  'champion-mastery': 'Cày Thông Thạo Tướng',
  'arena': 'Cày Chế Độ Võ Đài (Arena)',
  'leveling': 'Cày Cấp Độ Tài Khoản (Leveling)',
};

const RANK_BOOST_SEO: Record<string, { title: string; description: string }> = {
  aov: {
    title: 'Cày thuê Liên Quân uy tín, bảng giá theo rank | LeoRank',
    description:
      'Cày thuê rank Liên Quân từ Đồng III đến Huyền Thoại. Xem giá từng chặng, chọn Booster và đặt dịch vụ với bảo vệ giao dịch Escrow tại LeoRank.',
  },
  lol: {
    title: 'Cày thuê Liên Minh (LMHT) uy tín, bảng giá | LeoRank',
    description:
      'Cày thuê rank LMHT từ Sắt IV đến Thách Đấu. Tính giá minh bạch theo bậc, chọn Booster xác thực và được bảo vệ Escrow 100% tại LeoRank.',
  },
  valorant: {
    title: 'Cày thuê Valorant uy tín, kéo rank Radiant | LeoRank',
    description:
      'Cày thuê rank Valorant từ Iron đến Radiant. Xem giá từng bậc, kiểm tra MMR Riot trực tiếp và đặt đơn an toàn qua Escrow tại LeoRank.',
  },
  tft: {
    title: 'Cày thuê TFT (ĐTCL) uy tín, lên Thách Đấu | LeoRank',
    description:
      'Cày thuê rank Đấu Trường Chân Lý (TFT) nhanh chóng, minh bạch giá từng bậc. Chọn Booster uy tín với bảo vệ giao dịch Escrow tại LeoRank.',
  },
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ game: string; service: string }>;
}): Promise<Metadata> {
  const { game, service } = await params;
  const gameKey = game.toLowerCase();
  const serviceKey = service.toLowerCase();
  const gameDef = GAMES_CATALOG.find(
    (g) => g.id.toLowerCase() === gameKey || g.shortName?.toLowerCase() === gameKey
  );
  const gameName = gameDef?.name || game.toUpperCase();
  const shortName = gameDef?.shortName || gameName;
  const serviceName = SERVICE_TITLES[serviceKey] || service.replace(/-/g, ' ');

  const customRankSeo = serviceKey === 'rank-boost' ? RANK_BOOST_SEO[gameKey] : undefined;
  const title = customRankSeo?.title || `${serviceName} ${shortName} uy tín | LeoRank`;
  const description =
    customRankSeo?.description ||
    `Đặt dịch vụ ${serviceName} ${gameName} tại LeoRank. Xem bảng giá minh bạch, chọn Booster xác thực và được bảo vệ giao dịch Escrow 100%.`;

  return {
    title,
    description,
    keywords: [
      `cày thuê ${gameName.toLowerCase()}`,
      `cày thuê ${shortName.toLowerCase()} giá rẻ`,
      `cày thuê ${shortName.toLowerCase()} uy tín`,
      `cày rank ${gameName.toLowerCase()}`,
      `kéo rank ${gameName.toLowerCase()}`,
      `bảng giá ${serviceName.toLowerCase()}`,
      'cày thuê uy tín',
      'cày thuê chất lượng',
      'leorank',
      'thuê booster',
    ],
    alternates: {
      canonical: `/services/${game}/${service}`,
    },
    openGraph: {
      title: `${title} | LeoRank`,
      description,
      url: `/services/${game}/${service}`,
      type: 'website',
      images: [
        {
          url: '/og-image.png',
          width: 1200,
          height: 630,
          alt: `${serviceName} ${gameName} - LeoRank`,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${title} | LeoRank`,
      description,
      images: ['/og-image.png'],
    },
  };
}

export default function ServiceDetailLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
