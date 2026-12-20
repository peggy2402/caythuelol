import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Ứng Tuyển Booster Chuyên Nghiệp',
  description:
    'Đăng ký trở thành Booster tại LEORANK GG. Nhận đơn minh bạch cho Liên Quân, LMHT, Valorant, ĐTCL với cơ chế thanh toán rõ ràng.',
  alternates: {
    canonical: '/boosters/apply',
  },
  openGraph: {
    title: 'Ứng Tuyển Booster | LEORANK GG',
    description:
      'Nộp hồ sơ ứng tuyển Booster chuyên nghiệp tại nền tảng LEORANK GG.',
    url: '/boosters/apply',
    type: 'website',
  },
};

export default function BoosterApplyLayout({ children }: { children: React.ReactNode }) {
  return children;
}
