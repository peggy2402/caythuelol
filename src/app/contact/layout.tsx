import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Liên Hệ & Hỗ Trợ Khách Hàng',
  description:
    'Liên hệ đội ngũ hỗ trợ LEORANK GG để được giải đáp về đơn hàng, ký quỹ Escrow, khiếu nại và hợp tác Booster.',
  alternates: {
    canonical: '/contact',
  },
  openGraph: {
    title: 'Liên Hệ & Hỗ Trợ | LEORANK GG',
    description:
      'Kênh liên hệ và hỗ trợ khách hàng chính thức của LEORANK GG.',
    url: '/contact',
    type: 'website',
  },
};

export default function ContactLayout({ children }: { children: React.ReactNode }) {
  return children;
}
