import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Tin Tức Esports & Cẩm Nang Leo Rank',
  description:
    'Cập nhật tin tức Esports, hướng dẫn leo rank Liên Quân, LMHT, Valorant, ĐTCL và kinh nghiệm bảo mật tài khoản game tại LEORANK GG.',
  alternates: {
    canonical: '/blogs',
  },
  openGraph: {
    title: 'Tin Tức Esports & Cẩm Nang Leo Rank | LEORANK GG',
    description:
      'Hướng dẫn leo rank, cập nhật meta và kinh nghiệm chơi game Liên Quân, LMHT, Valorant tại LEORANK GG.',
    url: '/blogs',
    type: 'website',
  },
};

export default function BlogsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
