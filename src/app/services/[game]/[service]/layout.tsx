import { Metadata } from 'next';
import { GAMES_CATALOG } from '@/lib/games';

const SERVICE_TITLES: Record<string, string> = {
  'rank-boost': 'Cày Rank',
  'star-boost': 'Cày Sao Cao Thủ',
  'net-wins': 'Cày Trận Thắng',
  'placements': 'Cày Phân Hạng Đầu Mùa',
  'promotion': 'Cày Chuỗi Thăng Hạng',
  'champion-mastery': 'Cày Thông Thạo Tướng',
  'arena': 'Cày Võ Đài (Arena)',
  'leveling': 'Cày Level Tài Khoản',
  'coaching': 'Coaching 1-1 Leo Rank',
  'keo-rank': 'Kéo Rank (Chơi Cùng)',
  'slot-cam-acc': 'Slot Cầm Acc',
  'slot-cung': 'Slot Cứng (Chơi Cùng)',
  'top-tuong': 'Cày Top Tướng',
  'custom': 'Dịch Vụ Cày Thuê Tùy Chỉnh',
};

const RANK_BOOST_SEO: Record<string, { title: string; description: string }> = {
  aov: {
    title: 'Cày Rank Liên Quân Giá Rẻ Từ Đồng Đến Chiến Tướng',
    description:
      'Đặt cày rank Liên Quân từ Đồng III đến Huyền Thoại, tính giá theo từng bậc hoặc từng sao. Chọn Booster xác thực và thanh toán trực tiếp & bảo vệ đơn hàng 100%.',
  },
  lol: {
    title: 'Cày Rank LMHT (LOL) Siêu Tốc Từ Sắt Đến Thách Đấu',
    description:
      'Đặt cày rank Liên Minh Huyền Thoại từ Sắt IV đến Thách Đấu. Tính giá minh bạch theo LP, chọn Booster Thách Đấu và được thanh toán trực tiếp & bảo vệ đơn hàng 100%.',
  },
  valorant: {
    title: 'Kéo Rank Valorant Giá Rẻ Từ Iron Đến Radiant',
    description:
      'Đặt cày rank Valorant từ Iron đến Radiant. Kiểm tra MMR Riot trực tiếp, tùy chọn Duo/Agent và đặt đơn an toàn qua ký quỹ Escrow tại LeoRank.',
  },
  tft: {
    title: 'Cày Rank ĐTCL (TFT) Siêu Tốc Lên Cao Thủ - Thách Đấu',
    description:
      'Đặt cày rank Đấu Trường Chân Lý (TFT) mùa mới nhanh chóng, minh bạch giá từng bậc. Chọn Booster uy tín với bảo vệ giao dịch Escrow.',
  },
  wildrift: {
    title: 'Cày Rank Tốc Chiến Uy Tín Từ Sắt Đến Thách Đấu',
    description:
      'Đặt cày rank Liên Minh Tốc Chiến giá tốt, theo dõi tiến độ từng trận và thanh toán trực tiếp & bảo vệ đơn hàng 100% tại LeoRank.',
  },
  fconline: {
    title: 'Cày Rank FC Online (FO4) 1vs1 & Giả Lập Uy Tín',
    description:
      'Đặt cày xếp hạng FC Online nhanh chóng, bảo mật tài khoản tuyệt đối và hoàn tiền minh bạch qua Escrow tại LeoRank.',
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
  const title = customRankSeo?.title || `${serviceName} ${shortName} Uy Tín`;
  const rawDesc =
    customRankSeo?.description ||
    `Đặt dịch vụ ${serviceName} ${shortName} tại LEORANK GG. Xem bảng giá minh bạch, chọn Booster xác thực và thanh toán trực tiếp & bảo vệ đơn hàng 100%.`;
  const description =
    rawDesc.length > 155 ? `${rawDesc.slice(0, 152).replace(/\s+\S*$/, '')}...` : rawDesc;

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
