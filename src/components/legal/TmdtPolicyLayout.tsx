import React from 'react';
import Navbar from '@/components/Navbar';
import EsportsFooter from '@/components/home/EsportsFooter';
import BackButton from '@/components/BackButton';
import { ShieldCheck } from 'lucide-react';

interface TmdtPolicyLayoutProps {
  badge: string;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}

export default function TmdtPolicyLayout({
  badge,
  title,
  subtitle = 'Áp dụng trên nền tảng thương mại điện tử https://www.leorankgg.vn — Chủ sở hữu: Trần Văn Chiến (MST/CCCD: 031203010921)',
  children,
}: TmdtPolicyLayoutProps) {
  return (
    <div className="min-h-screen bg-[#070709] text-zinc-100 flex flex-col">
      <Navbar />
      <main className="flex-1 pt-24 pb-16 px-4 sm:px-6">
        <div className="max-w-4xl mx-auto space-y-6">
          <BackButton />

          <div className="rounded-2xl bg-zinc-900/70 border border-zinc-800 p-6 sm:p-8 shadow-2xl space-y-6">
            <div className="border-b border-zinc-800 pb-5 space-y-2">
              <div className="inline-flex items-center gap-2 rounded-full bg-cyan-500/10 border border-cyan-500/30 px-3 py-1 text-xs font-bold text-cyan-300">
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                {badge}
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                {title}
              </h1>
              <p className="text-xs sm:text-sm text-zinc-400">{subtitle}</p>
            </div>

            <div className="space-y-5 text-sm sm:text-base text-zinc-300 leading-relaxed">
              {children}
            </div>

            <div className="pt-5 border-t border-zinc-800 text-xs text-zinc-400 space-y-1">
              <p className="font-semibold text-zinc-200">Thông tin liên hệ chính thức:</p>
              <p>Chủ sở hữu nền tảng: Trần Văn Chiến • MST/CCCD: 031203010921</p>
              <p>Địa chỉ: TDP Quảng Thanh 3, P. Lê Ích Mộc, TP. Hải Phòng</p>
              <p>Hotline: 0862.587.229 • Email: tranvanchien24022003@gmail.com</p>
            </div>
          </div>
        </div>
      </main>
      <EsportsFooter />
    </div>
  );
}
