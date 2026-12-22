import type { Metadata } from 'next';
import React from 'react';

export const metadata: Metadata = {
  title: 'Trung Tâm Trợ Giúp & Câu Hỏi Thường Gặp',
  description:
    'Giải đáp chi tiết về bảo mật tài khoản, cơ chế ký quỹ Escrow, cách đặt đơn cày thuê và xử lý khiếu nại tại LEORANK GG.',
  alternates: {
    canonical: '/help',
  },
  openGraph: {
    title: 'Trung Tâm Trợ Giúp | LEORANK GG',
    description:
      'Hướng dẫn sử dụng, bảo mật tài khoản và giải đáp thắc mắc cho khách hàng và Booster tại LEORANK GG.',
    url: '/help',
    type: 'website',
  },
};

export default function HelpLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
