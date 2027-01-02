import type { Metadata } from 'next';
import Navbar from '@/components/Navbar';
import EsportsFooter from '@/components/home/EsportsFooter';
import TftCompsTabsClient from '@/components/home/TftCompsTabsClient';

export const metadata: Metadata = {
  title: 'Các Đội Hình ĐTCL (TFT) Mạnh Nhất Meta Hiện Tại',
  description:
    'Tra cứu bảng xếp hạng đội hình Đấu Trường Chân Lý (TFT) Mùa 19 từ TFTAcademy & MetaTFT: Tier S/A/B/C, trang bị chuẩn, lõi công nghệ và hướng dẫn từng vòng.',
};

export default function TftCompsPage() {
  return (
    <div className="min-h-screen bg-[#050608] text-zinc-100 font-sans">
      <Navbar />
      <main className="pt-20 pb-12">
        <TftCompsTabsClient />
      </main>
      <EsportsFooter />
    </div>
  );
}
