import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Tải Ứng Dụng Desktop & Mobile',
  description:
    'Tải ứng dụng LEORANK GG cho Windows, macOS và Android để theo dõi tiến độ đơn hàng theo thời gian thực và nhận thông báo tức thì.',
  alternates: {
    canonical: '/download',
  },
  openGraph: {
    title: 'Tải Ứng Dụng LEORANK GG',
    description:
      'Cài đặt ứng dụng LEORANK GG để theo dõi tiến độ đơn cày thuê và trao đổi nhanh với Booster.',
    url: '/download',
    type: 'website',
  },
};

export default function DownloadLayout({ children }: { children: React.ReactNode }) {
  return children;
}
