'use client';

import Link from 'next/link';
import { Flame, ChevronRight, ArrowRight } from 'lucide-react';
import GameLogo from '@/components/GameLogo';

export default function QuickServicesHub() {
  const quickServices = [
    {
      title: 'LMHT: Cày Rank / Elo',
      tag: 'PHỔ BIẾN NHẤT',
      gameCode: 'LOL',
      border: 'hover:border-cyan-500/50',
      link: '/services/lol/rank-boost',
    },
    {
      title: 'Valorant Radiant Boost',
      tag: 'BẢO MẬT VPN',
      gameCode: 'VALORANT',
      border: 'hover:border-rose-500/50',
      link: '/services/valorant',
    },
    {
      title: 'ĐTCL / TFT Mùa Mới',
      tag: 'TOP 1 THÁCH ĐẤU',
      gameCode: 'TFT',
      border: 'hover:border-amber-500/50',
      link: '/services/tft',
    },
    {
      title: 'Huấn Luyện & Duo 1-1',
      tag: 'KHÔNG CẦN ĐƯA ACC',
      gameCode: 'LOL',
      border: 'hover:border-purple-500/50',
      link: '/services/lol/coaching',
    },
  ];

  return (
    <div className="rounded-2xl sm:rounded-3xl bg-[#0C1018] border border-white/[0.08] p-4 sm:p-6 backdrop-blur-sm">
      <div className="flex items-start justify-between gap-3 mb-4 sm:mb-5">
        <div>
          <h3 className="text-base sm:text-lg font-black text-white tracking-tight flex items-center gap-2">
            <Flame className="w-4 h-4 sm:w-5 sm:h-5 text-amber-400 shrink-0" />
            <span>Đặt Dịch Vụ Cày Nhanh</span>
          </h3>
          <p className="text-[11.5px] sm:text-xs text-zinc-400 mt-1">
            Ước tính giá và ghép Booster Thách Đấu trong 3 phút.
          </p>
        </div>
        <Link
          href="/services/lol"
          className="text-xs font-bold text-cyan-400 hover:text-cyan-300 flex items-center gap-0.5 shrink-0 pt-0.5 active:scale-[0.95] transition-transform"
        >
          <span>Xem tất cả</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
        {quickServices.map((item, idx) => (
          <Link
            key={idx}
            href={item.link}
            className={`p-3.5 sm:p-4 rounded-2xl bg-[#111622] border border-white/[0.08] ${item.border} transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.96] flex flex-col justify-between min-h-[112px] group`}
          >
            <div>
              <div className="flex items-center justify-between gap-1.5 mb-2">
                <span className="text-[9.5px] sm:text-[10px] font-extrabold text-cyan-400 uppercase tracking-wider truncate">
                  {item.tag}
                </span>
                <GameLogo game={item.gameCode} size="2xs" />
              </div>
              <h4 className="font-extrabold text-zinc-100 text-xs sm:text-sm group-hover:text-cyan-300 transition-colors mb-3 line-clamp-2 leading-snug">
                {item.title}
              </h4>
            </div>
            <div className="flex items-center justify-between text-[11.5px] sm:text-xs text-zinc-400 group-hover:text-white transition-colors pt-1">
              <span>Đặt ngay</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
