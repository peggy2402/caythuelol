import type { Metadata } from 'next';
import Navbar from '@/components/Navbar';
import EsportsFooter from '@/components/home/EsportsFooter';
import TftTopCompsSection from '@/components/home/TftTopCompsSection';

export const metadata: Metadata = {
  title: 'Các Đội Hình ĐTCL (TFT) Mạnh Nhất Meta Hiện Tại',
  description:
    'Tra cứu bảng xếp hạng đội hình Đấu Trường Chân Lý (TFT) hàng đầu theo MetaTFT: Hạng TB, Tỷ lệ thắng, Tỷ lệ Top 4, trang bị chuẩn và cách lên cấp.',
};

export default function TftCompsPage() {
  return (
    <div className="min-h-screen bg-[#050608] text-zinc-100 font-sans">
      <Navbar />
      <main className="pt-20 pb-12">
        <TftTopCompsSection initialLimit={30} showFullPageLink={false} />
      </main>
      <EsportsFooter />
    </div>
  );
}
