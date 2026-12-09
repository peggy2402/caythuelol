'use client';

import React from 'react';
import { useLanguage } from '@/lib/i18n';
import GameLogo from '@/components/GameLogo';

export const ALL_SUPPORTED_GAMES = [
  { id: 'ALL', name: 'Tất cả', i18nKey: 'gameTabAll' as const },
  { id: 'LOL', name: 'LMHT', i18nKey: 'gameTabLol' as const },
  { id: 'VALORANT', name: 'Valorant', i18nKey: null },
  { id: 'AOV', name: 'Liên Quân', i18nKey: 'gameTabAov' as const },
  { id: 'TFT', name: 'ĐTCL', i18nKey: 'gameTabTft' as const },
  { id: 'WILDRIFT', name: 'Tốc Chiến', i18nKey: 'gameTabWildrift' as const },
  { id: 'CS2', name: 'CS2', i18nKey: null },
  { id: 'DOTA2', name: 'Dota 2', i18nKey: null },
  { id: 'OVERWATCH2', name: 'OW2', i18nKey: null },
  { id: 'PUBGMOBILE', name: 'PUBG M', i18nKey: null },
  { id: 'PUBG', name: 'PUBG', i18nKey: null },
  { id: 'FREEFIRE', name: 'Free Fire', i18nKey: null },
  { id: 'CODM', name: 'CODM', i18nKey: null },
  { id: 'DELTAFORCE', name: 'Delta Force', i18nKey: null },
  { id: 'MARVELRIVALS', name: 'Marvel Rivals', i18nKey: null },
  { id: 'POE2', name: 'PoE 2', i18nKey: null },
  { id: 'NARAKA', name: 'Naraka', i18nKey: null },
  { id: 'TRUYKICH2', name: 'Truy Kích 2', i18nKey: null },
  { id: 'VALMOBILE', name: 'Val Mobile', i18nKey: null },
];

interface BoostersHeroProps {
  selectedGame: string;
  onSelectGame: (gameId: string) => void;
  totalBoosters?: number;
  gameCounts?: Record<string, number>;
}

export default function BoostersHero({
  selectedGame,
  onSelectGame,
  gameCounts = {},
}: BoostersHeroProps) {
  const { t } = useLanguage();

  // Chỉ hiển thị các tựa game thực sự có Booster (luôn giữ tab Tất cả)
  const displayBranches = ALL_SUPPORTED_GAMES.filter((game) => {
    if (game.id === 'ALL') return true;
    const count = gameCounts[game.id] || 0;
    return count > 0;
  });

  // Số tựa game hiện đang có Booster (hiển thị trên badge nút "Tất cả")
  const activeGamesCount = Math.max(0, displayBranches.length - 1);

  return (
    <div className="mb-6 sm:mb-8">
      {/* Header Row: Tiêu đề bên trái, Lọc theo Tựa game có logo bên phải (cuộn ngang mượt trên Mobile/iOS, wrap gọn trên Desktop) */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 lg:gap-6 pb-2">
        {/* Left Side: Brand badge, Title & Description */}
        <div className="min-w-0 lg:max-w-[460px] xl:max-w-[520px] shrink-0">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-950/40 border border-cyan-500/30 text-cyan-300 text-xs font-bold uppercase tracking-wider mb-3 backdrop-blur-md">
            <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
            <span>{t('boostersHeroBadge')}</span>
          </div>

          <h1 className="text-2xl sm:text-4xl md:text-5xl font-black text-white tracking-tight uppercase mb-3">
            {t('boostersHeroTitlePre')}{' '}
            <span className="bg-gradient-to-r from-cyan-400 via-sky-300 to-indigo-400 bg-clip-text text-transparent">
              {t('boostersHeroTitleHighlight')}
            </span>{' '}
            {t('boostersHeroTitlePost')}
          </h1>

          <p className="text-zinc-400 text-xs sm:text-sm leading-relaxed">
            {t('boostersHeroDesc')}
          </p>
        </div>

        {/* Right Side: Lọc theo tựa game kèm Logo chính thức */}
        <div className="w-full lg:flex-1 min-w-0 py-1">
          <div className="flex flex-nowrap sm:flex-wrap items-center gap-1.5 lg:justify-end overflow-x-auto no-scrollbar pb-1 sm:pb-0 -mx-1 px-1">
            {displayBranches.map((game) => {
              const isSelected = selectedGame === game.id;
              const count = game.id === 'ALL' ? activeGamesCount : (gameCounts[game.id] || 0);

              return (
                <button
                  key={game.id}
                  type="button"
                  onClick={() => onSelectGame(game.id)}
                  className={`px-3 py-2 rounded-xl text-xs sm:text-[13px] font-bold transition-all whitespace-nowrap cursor-pointer inline-flex items-center gap-1.5 shrink-0 touch-manipulation ${
                    isSelected
                      ? 'bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 text-white shadow-lg shadow-blue-600/30 font-extrabold'
                      : 'text-zinc-400 hover:text-white hover:bg-white/[0.06] bg-white/[0.025] border border-white/[0.06]'
                  }`}
                >
                  {game.id !== 'ALL' && (
                    <GameLogo game={game.id} size="2xs" className="rounded-full border-0 shrink-0" />
                  )}
                  <span>{game.i18nKey ? t(game.i18nKey) : game.name}</span>
                  {count > 0 && (
                    <span
                      className={`text-[10.5px] font-mono px-1.5 py-0.5 rounded-md leading-none tabular-nums ${
                        isSelected ? 'bg-white/20 text-white' : 'text-zinc-400 bg-white/[0.05]'
                      }`}
                    >
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
