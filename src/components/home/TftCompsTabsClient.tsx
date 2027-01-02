'use client';

import React, { useState } from 'react';
import { Sparkles, BarChart3 } from 'lucide-react';
import TftTopCompsSection from '@/components/home/TftTopCompsSection';
import TftAcademySection from '@/components/home/TftAcademySection';

export default function TftCompsTabsClient() {
  const [sourceTab, setSourceTab] = useState<'academy' | 'metatft'>('academy');

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="max-w-7xl mx-auto px-3 sm:px-6">
        <div className="grid grid-cols-2 sm:inline-flex items-center gap-1.5 p-1 rounded-2xl bg-[#121216] border border-white/10 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => setSourceTab('academy')}
            className={`inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-4 py-2.5 rounded-xl text-[11px] sm:text-sm font-extrabold transition cursor-pointer text-center leading-tight ${
              sourceTab === 'academy'
                ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-zinc-950 shadow-lg shadow-amber-500/20'
                : 'text-zinc-300 hover:text-white hover:bg-white/5'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
            <span className="truncate sm:whitespace-nowrap">
              <span className="sm:hidden">Hướng dẫn Mùa 19</span>
              <span className="hidden sm:inline">Bảng xếp hạng và Hướng dẫn mùa 19</span>
            </span>
          </button>
          <button
            type="button"
            onClick={() => setSourceTab('metatft')}
            className={`inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-4 py-2.5 rounded-xl text-[11px] sm:text-sm font-extrabold transition cursor-pointer text-center leading-tight ${
              sourceTab === 'metatft'
                ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow-lg shadow-cyan-500/20'
                : 'text-zinc-300 hover:text-white hover:bg-white/5'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
            <span className="truncate sm:whitespace-nowrap">
              <span className="sm:hidden">MetaTFT (Thống kê)</span>
              <span className="hidden sm:inline">MetaTFT (Thống kê Rank &amp; Winrate)</span>
            </span>
          </button>
        </div>
      </div>

      {sourceTab === 'academy' ? (
        <TftAcademySection />
      ) : (
        <TftTopCompsSection initialLimit={100} />
      )}
    </div>
  );
}
