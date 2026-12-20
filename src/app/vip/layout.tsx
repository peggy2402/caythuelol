import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Hội Viên VIP & Đặc Quyền Hoàn Tiền',
  description:
    'Khám phá gói Hội Viên VIP LEORANK GG: ưu đãi phí dịch vụ, hỗ trợ ưu tiên và quyền lợi dành riêng cho khách hàng đặt dịch vụ gaming.',
  alternates: {
    canonical: '/vip',
  },
  openGraph: {
    title: 'Hội Viên VIP & Đặc Quyền | LEORANK GG',
    description:
      'Đăng ký Hội Viên VIP LEORANK GG để nhận ưu đãi phí dịch vụ và hỗ trợ ưu tiên.',
    url: '/vip',
    type: 'website',
  },
};

export default function VipLayout({ children }: { children: React.ReactNode }) {
  return children;
}
