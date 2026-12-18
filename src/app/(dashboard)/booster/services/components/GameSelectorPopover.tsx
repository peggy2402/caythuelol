// src/app/(dashboard)/booster/services/components/GameSelectorPopover.tsx
'use client';

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, Search, Check, X } from 'lucide-react';
import { GAMES_CATALOG } from '@/lib/games';
import GameLogo from '@/components/GameLogo';
import { CustomService } from './servicesTypes';

interface GameSelectorPopoverProps {
  selectedGames: string[];
  activeGameCode: string;
  setActiveGameCode: (code: string) => void;
  currentGameDef: (typeof GAMES_CATALOG)[number];
  customServices: CustomService[];
  isGameSelectorOpen: boolean;
  setIsGameSelectorOpen: (open: boolean) => void;
  gameSearchQuery: string;
  setGameSearchQuery: (q: string) => void;
  gameSelectorRef: React.RefObject<HTMLDivElement | null>;
}

export const GameSelectorPopover: React.FC<GameSelectorPopoverProps> = ({
  selectedGames,
  activeGameCode,
  setActiveGameCode,
  currentGameDef,
  customServices,
  isGameSelectorOpen,
  setIsGameSelectorOpen,
  gameSearchQuery,
  setGameSearchQuery,
  gameSelectorRef,
}) => {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!isGameSelectorOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setIsGameSelectorOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isGameSelectorOpen, setIsGameSelectorOpen]);

  if (selectedGames.length <= 1) return null;

  const getServiceCount = (gCode: string) =>
    customServices.filter(
      (s) =>
        (s.gameCode || 'LOL').toUpperCase() === gCode.toUpperCase() &&
        s.serviceType !== 'duo-boost' &&
        s.slug !== 'duo-boost',
    ).length;

  const activeServiceCount = getServiceCount(activeGameCode);
  // Chỉ hiển thị nút mở danh sách thả xuống khi có > 4 game (tránh lặp thừa khi 2-4 game đã hiện hết ngay bên dưới)
  const showOverflowPicker = selectedGames.length > 4;

  const filteredGames = selectedGames.filter((gCode) => {
    if (!gameSearchQuery.trim()) return true;
    const gObj = GAMES_CATALOG.find((g) => g.id.toUpperCase() === gCode);
    const q = gameSearchQuery.toLowerCase().trim();
    return (
      gCode.toLowerCase().includes(q) ||
      (gObj?.name || '').toLowerCase().includes(q) ||
      (gObj?.shortName || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="rounded-2xl bg-zinc-950/75 border border-zinc-800/90 p-3 sm:p-4 space-y-3">
      {/* Row 1: Logo tựa game thật + Tên game + Badge số dịch vụ (1 dòng gọn, hết lỗi bó/rớt chữ!) */}
      <div className="flex items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
          <GameLogo game={activeGameCode} size="md" className="shrink-0" />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-sm sm:text-base font-black text-white truncate">
                {currentGameDef.name}
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 whitespace-nowrap shrink-0">
                {activeServiceCount} dịch vụ
              </span>
            </div>
            <div className="text-[11px] text-zinc-400 mt-0.5 truncate">
              Đang cấu hình · {selectedGames.length} tựa game đã bật
            </div>
          </div>
        </div>

        {/* Nút mở Picker chỉ khi có nhiều hơn 4 game */}
        {showOverflowPicker && (
          <div className="relative shrink-0" ref={gameSelectorRef}>
            <button
              type="button"
              onClick={() => setIsGameSelectorOpen(!isGameSelectorOpen)}
              className={`min-h-[38px] px-3 py-1.5 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                isGameSelectorOpen
                  ? 'bg-cyan-500/15 border-cyan-400 text-cyan-300'
                  : 'bg-zinc-900 hover:bg-zinc-800 border-zinc-700 text-zinc-200'
              }`}
            >
              <Search size={13} className="text-cyan-400 shrink-0" />
              <span>Tìm ({selectedGames.length})</span>
              <ChevronDown
                size={14}
                className={`text-zinc-400 transition-transform ${
                  isGameSelectorOpen ? 'rotate-180 text-cyan-400' : ''
                }`}
              />
            </button>

            {mounted &&
              isGameSelectorOpen &&
              createPortal(
                <div
                  className="fixed inset-0 z-[90] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-150"
                  role="dialog"
                  aria-modal="true"
                  onClick={() => setIsGameSelectorOpen(false)}
                >
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="w-full sm:max-w-md max-h-[82dvh] flex flex-col rounded-t-3xl sm:rounded-2xl bg-[#0b0f19] border-t sm:border border-cyan-500/30 shadow-2xl overflow-hidden animate-in slide-in-from-bottom-4 sm:zoom-in-95 duration-150"
                  >
                    <div className="sm:hidden flex justify-center pt-2 pb-0.5 shrink-0">
                      <div className="w-10 h-1 rounded-full bg-zinc-700" />
                    </div>
                    <div className="shrink-0 px-4 py-3 border-b border-zinc-800 flex items-center justify-between gap-2">
                      <span className="text-sm font-black text-white">
                        Chuyển tựa game ({selectedGames.length})
                      </span>
                      <button
                        type="button"
                        onClick={() => setIsGameSelectorOpen(false)}
                        className="w-9 h-9 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-400 hover:text-white flex items-center justify-center cursor-pointer"
                      >
                        <X size={16} />
                      </button>
                    </div>

                    <div className="p-3 pb-2 shrink-0">
                      <div className="relative">
                        <Search
                          size={14}
                          className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500 pointer-events-none"
                        />
                        <input
                          type="text"
                          value={gameSearchQuery}
                          onChange={(e) => setGameSearchQuery(e.target.value)}
                          placeholder="Tìm nhanh tựa game..."
                          className="w-full min-h-[42px] pl-9 pr-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-base sm:text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-cyan-500/60"
                        />
                      </div>
                    </div>

                    <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain custom-dark-scrollbar px-3 pb-[max(1rem,env(safe-area-inset-bottom))] space-y-1.5">
                      {filteredGames.map((gCode) => {
                        const gObj = GAMES_CATALOG.find((g) => g.id.toUpperCase() === gCode);
                        const isCurrentActive = activeGameCode === gCode;
                        const serviceCount = getServiceCount(gCode);

                        return (
                          <button
                            key={gCode}
                            type="button"
                            onClick={() => {
                              setActiveGameCode(gCode);
                              setIsGameSelectorOpen(false);
                              setGameSearchQuery('');
                            }}
                            className={`w-full min-h-[48px] flex items-center justify-between p-2.5 rounded-xl text-left transition-all cursor-pointer ${
                              isCurrentActive
                                ? 'bg-cyan-500/15 border border-cyan-500/40 text-cyan-300 font-extrabold'
                                : 'hover:bg-zinc-900 border border-transparent text-zinc-300 hover:text-white'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0 flex-1">
                              <GameLogo game={gCode} size="sm" className="shrink-0" />
                              <div className="min-w-0 truncate">
                                <div className="text-xs font-bold truncate">
                                  {gObj?.name || gCode}
                                </div>
                                <div className="text-[10px] text-zinc-500 font-mono">
                                  {gObj?.shortName || gCode}
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-2 shrink-0 ml-2">
                              <span
                                className={`text-[10px] px-2 py-0.5 rounded-full font-mono whitespace-nowrap ${
                                  serviceCount > 0
                                    ? 'bg-cyan-500/20 text-cyan-300 font-bold border border-cyan-500/30'
                                    : 'bg-zinc-800 text-zinc-500'
                                }`}
                              >
                                {serviceCount} dv
                              </span>
                              {isCurrentActive && (
                                <Check size={16} className="text-cyan-400 shrink-0" />
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>,
                document.body,
              )}
          </div>
        )}
      </div>

      {/* Row 2: Thanh Logo chuyển nhanh các tựa game (Mobile hiển thị logo + số dịch vụ gọn 1 hàng, Desktop kèm tên ngắn) */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar sm:flex-wrap pt-2 border-t border-zinc-800/80">
        {selectedGames.map((gCode) => {
          const gObj = GAMES_CATALOG.find((g) => g.id.toUpperCase() === gCode);
          const isActive = activeGameCode === gCode;
          const serviceCount = getServiceCount(gCode);

          return (
            <button
              key={gCode}
              type="button"
              onClick={() => setActiveGameCode(gCode)}
              title={gObj?.name || gCode}
              aria-label={`${gObj?.name || gCode} (${serviceCount} dịch vụ)`}
              className={`min-h-[42px] sm:min-h-[40px] flex items-center gap-1.5 sm:gap-2 px-2 sm:pl-2 sm:pr-2.5 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer shrink-0 border ${
                isActive
                  ? 'bg-cyan-500/20 border-cyan-400 text-white shadow-[0_0_14px_rgba(6,182,212,0.22)] ring-1 ring-cyan-400/30'
                  : 'bg-zinc-900/90 hover:bg-zinc-800 text-zinc-300 hover:text-white border-zinc-800 hover:border-zinc-700'
              }`}
            >
              <GameLogo game={gCode} size="xs" className="shrink-0" />
              <span className="hidden sm:inline">{gObj?.shortName || gCode}</span>
              <span
                className={`text-[10px] min-w-[20px] text-center px-1.5 py-0.5 rounded-full font-mono leading-none ${
                  isActive
                    ? 'bg-cyan-400 text-zinc-950 font-black'
                    : serviceCount > 0
                      ? 'bg-cyan-500/15 text-cyan-400 font-bold border border-cyan-500/30'
                      : 'bg-zinc-800 text-zinc-500'
                }`}
              >
                {serviceCount}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
