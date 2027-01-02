'use client';

import React, { useState } from 'react';
import { Sparkles, BarChart3 } from 'lucide-react';
import TftTopCompsSection from '@/components/home/TftTopCompsSection';
import TftAcademySection from '@/components/home/TftAcademySection';

export default function TftCompsTabsClient() {
  const [sourceTab, setSourceTab] = useState<'academy' | 'metatft'>('academy');

  return (
    <div className="space-y-6">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="inline-flex flex-wrap items-center gap-2 p-1.5 rounded-2xl bg-zinc-900/90 border border-white/10">
          <button
            type="button"
            onClick={() => setSourceTab('academy')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold transition cursor-pointer ${
              sourceTab === 'academy'
                ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-zinc-950 shadow-lg shadow-amber-500/20'
                : 'text-zinc-300 hover:text-white hover:bg-white/5'
            }`}
          >
            <Sparkles className="w-4 h-4 shrink-0" />
            <span>TFTAcademy (Mùa 19 • Guide &amp; Tierlist)</span>
          </button>
          <button
            type="button"
            onClick={() => setSourceTab('metatft')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold transition cursor-pointer ${
              sourceTab === 'metatft'
                ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow-lg shadow-cyan-500/20'
                : 'text-zinc-300 hover:text-white hover:bg-white/5'
            }`}
          >
            <BarChart3 className="w-4 h-4 shrink-0" />
            <span>MetaTFT (Thống kê Rank &amp; Winrate)</span>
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
