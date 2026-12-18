'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { createPortal } from 'react-dom';
import Image from 'next/image';
import {
  Award,
  Check,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Eye,
  Gamepad2,
  Loader2,
  Save,
  Search,
  Sparkles,
  Trash2,
  Trophy,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { GAMES_CATALOG } from '@/lib/games';
import GameLogo from '@/components/GameLogo';
import ImageLightbox from '@/components/ui/ImageLightbox';
import ConfirmModal from '@/components/ui/confirm-modal';
import {
  getGameRankIcon,
  getGameRankPresets,
  getGameTrackerMeta,
  isSafeHttpUrl,
  isValidRankValue,
} from '@/lib/booster-rank-helpers';

export interface BoosterGameRankEntry {
  gameCode: string;
  gameName?: string;
  ranks: string[];
  servers?: string[];
  performanceScore?: number;
  tier?: string;
  completedOrders?: number;
  successRate?: number;
  metadata?: {
    opggLink?: string;
    rankImageUrl?: string;
    [key: string]: any;
  };
}

interface BoosterRankConfigSectionProps {
  username: string;
  boosterGames: BoosterGameRankEntry[];
  selectedEditGame: string;
  onSelectEditGame: (gameCode: string) => void;
  globalCurrentRank: string;
  globalHighestRank: string;
  onChangeGlobalCurrentRank: (val: string) => void;
  onChangeGlobalHighestRank: (val: string) => void;
  onUpdateGameField: (
    gameCode: string,
    field: 'highestRank' | 'currentRank' | 'opggLink' | 'rankImageUrl',
    value: string,
  ) => void;
  onRemoveGameRank: (gameCode: string) => void;
  onSaveAll: () => void | Promise<void>;
  isSaving: boolean;
}

export default function BoosterRankConfigSection({
  username,
  boosterGames,
  selectedEditGame,
  onSelectEditGame,
  globalCurrentRank,
  globalHighestRank,
  onChangeGlobalCurrentRank,
  onChangeGlobalHighestRank,
  onUpdateGameField,
  onRemoveGameRank,
  onSaveAll,
  isSaving,
}: BoosterRankConfigSectionProps) {
  const [gameSearch, setGameSearch] = useState('');
  const [listFilter, setListFilter] = useState<'all' | 'configured'>('all');
  const [isMobilePickerOpen, setIsMobilePickerOpen] = useState(false);
  const [showGlobalEditor, setShowGlobalEditor] = useState(false);
  const [showProofFields, setShowProofFields] = useState(false);
  const [lightboxProofUrl, setLightboxProofUrl] = useState<string | null>(null);
  const [confirmRemoveCode, setConfirmRemoveCode] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Lock body scroll & close mobile game picker on ESC
  useEffect(() => {
    if (!isMobilePickerOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setIsMobilePickerOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isMobilePickerOpen]);

  // Helper check if a catalog game has configured ranks
  const gameConfigMap = useMemo(() => {
    const map = new Map<string, BoosterGameRankEntry>();
    for (const bg of boosterGames) {
      if (bg?.gameCode) {
        map.set(bg.gameCode.toUpperCase(), bg);
      }
    }
    return map;
  }, [boosterGames]);

  const hasValidRanks = (entry?: BoosterGameRankEntry): boolean => {
    if (!entry || !Array.isArray(entry.ranks)) return false;
    return entry.ranks.some((r) => isValidRankValue(r));
  };

  // Sort games so configured games always appear FIRST (super fast thumb access on mobile!)
  const sortedGames = useMemo(() => {
    return [...GAMES_CATALOG].sort((a, b) => {
      const aConf = hasValidRanks(gameConfigMap.get(a.id.toUpperCase())) ? 1 : 0;
      const bConf = hasValidRanks(gameConfigMap.get(b.id.toUpperCase())) ? 1 : 0;
      return bConf - aConf;
    });
  }, [gameConfigMap]);

  const configuredCount = useMemo(
    () => sortedGames.filter((g) => hasValidRanks(gameConfigMap.get(g.id.toUpperCase()))).length,
    [sortedGames, gameConfigMap],
  );

  const filteredGames = useMemo(() => {
    const q = gameSearch.toLowerCase().trim();
    return sortedGames.filter((g) => {
      const code = g.id.toUpperCase();
      if (listFilter === 'configured' && !hasValidRanks(gameConfigMap.get(code))) {
        return false;
      }
      if (!q) return true;
      return (
        g.name.toLowerCase().includes(q) ||
        g.shortName.toLowerCase().includes(q) ||
        g.id.toLowerCase().includes(q)
      );
    });
  }, [sortedGames, gameSearch, listFilter, gameConfigMap]);

  const activeCode = selectedEditGame.toUpperCase();
  const selectedCatGame =
    GAMES_CATALOG.find((x) => x.id.toUpperCase() === activeCode) || GAMES_CATALOG[0];
  const matchedActiveGame = gameConfigMap.get(activeCode);
  const activeGameHasRank = hasValidRanks(matchedActiveGame);

  const rawHighest = matchedActiveGame?.ranks?.[0];
  const rawCurrent = matchedActiveGame?.ranks?.[1];
  // Không .trim() trực tiếp lên controlled input để người dùng gõ được dấu cách (VD: "Thách Đấu 1200 LP")
  const editHighestRank =
    typeof rawHighest === 'string' && rawHighest.trim().toUpperCase() !== 'N/A'
      ? rawHighest
      : '';
  const editCurrentRank =
    typeof rawCurrent === 'string' && rawCurrent.trim().toUpperCase() !== 'N/A'
      ? rawCurrent
      : '';
  const editOpgg = matchedActiveGame?.metadata?.opggLink || '';
  const editProof = matchedActiveGame?.metadata?.rankImageUrl || '';

  const rankPresets = useMemo(() => getGameRankPresets(activeCode), [activeCode]);
  const trackerMeta = useMemo(() => getGameTrackerMeta(activeCode), [activeCode]);

  const trimmedPeak = editHighestRank.trim();
  const trimmedCurrent = editCurrentRank.trim();
  const previewPeak = trimmedPeak || trimmedCurrent || 'Chưa cấu hình';
  const previewCurrent = trimmedCurrent || trimmedPeak || 'Chưa cấu hình';
  const hasAnyProofData = Boolean(editOpgg.trim() || editProof.trim());

  // Tự mở/đóng khối Link tra cứu & ảnh bằng chứng khi đổi tựa game
  useEffect(() => {
    setShowProofFields(Boolean(editOpgg.trim() || editProof.trim()));
  }, [activeCode]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleUseCurrentGameAsGlobal = () => {
    const peak = trimmedPeak || trimmedCurrent;
    const curr = trimmedCurrent || trimmedPeak;
    if (peak) onChangeGlobalHighestRank(peak);
    if (curr) onChangeGlobalCurrentRank(curr);
    toast.success(
      `Đã lấy rank ${selectedCatGame?.shortName || activeCode} làm Rank đại diện. Nhấn Lưu để áp dụng!`,
    );
  };

  return (
    <div className="space-y-3.5 sm:space-y-4">
      {/* MOBILE & TABLET COMPACT GAME SELECTOR (< lg): ~82px total height -> Form is IMMEDIATELY visible! */}
      <div className="lg:hidden rounded-2xl border border-white/10 bg-zinc-900/75 p-3 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Gamepad2 className="w-4 h-4 text-cyan-400 shrink-0" />
            <span className="text-xs font-extrabold text-white truncate">Chọn tựa game</span>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 whitespace-nowrap shrink-0 tabular-nums">
              {configuredCount} đã bật
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              setGameSearch('');
              setListFilter('all');
              setIsMobilePickerOpen(true);
            }}
            className="min-h-[34px] px-2.5 py-1 rounded-xl bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-zinc-200 text-[11px] font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Search className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
            <span>Tất cả ({GAMES_CATALOG.length})</span>
          </button>
        </div>

        {/* Swipeable Compact Pill Strip */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar snap-x py-0.5">
          {sortedGames.map((g) => {
            const code = g.id.toUpperCase();
            const isSelected = activeCode === code;
            const entry = gameConfigMap.get(code);
            const isConf = hasValidRanks(entry);
            const peakLabel = isValidRankValue(entry?.ranks?.[0])
              ? entry!.ranks[0]
              : isValidRankValue(entry?.ranks?.[1])
                ? entry!.ranks[1]
                : '';

            return (
              <button
                key={code}
                type="button"
                onClick={() => onSelectEditGame(code)}
                className={`min-h-[44px] px-2.5 py-1.5 rounded-xl border transition-all flex items-center gap-2 shrink-0 snap-start cursor-pointer ${
                  isSelected
                    ? 'bg-blue-600/20 border-blue-500 text-white shadow-[0_0_14px_rgba(59,130,246,0.25)]'
                    : isConf
                      ? 'bg-emerald-950/35 border-emerald-500/35 text-zinc-100 hover:border-emerald-400/60'
                      : 'bg-zinc-950/90 border-zinc-800 text-zinc-400 hover:text-zinc-200 hover:border-zinc-700'
                }`}
              >
                <GameLogo game={code} size="xs" className="shrink-0" />
                <div className="text-left leading-tight">
                  <div className="text-xs font-bold whitespace-nowrap">{g.shortName}</div>
                  {isConf && peakLabel ? (
                    <div className="text-[10px] font-semibold text-emerald-400 max-w-[84px] truncate">
                      {peakLabel}
                    </div>
                  ) : (
                    <div className="text-[10px] text-zinc-500 whitespace-nowrap">Chưa đặt</div>
                  )}
                </div>
                {isConf && (
                  <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0 shadow-[0_0_6px_rgba(52,211,153,0.9)]" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* MAIN STUDIO SPLIT LAYOUT (1-col Mobile, 12-col Split Desktop lg+) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 xl:gap-5 items-stretch">
        {/* LEFT COLUMN (DESKTOP lg+): COMPACT SEARCHABLE GAME DIRECTORY */}
        <aside className="hidden lg:flex lg:col-span-5 xl:col-span-4 flex-col rounded-2xl border border-white/10 bg-zinc-900/70 overflow-hidden h-full">
          <div className="p-3.5 border-b border-white/5 space-y-2.5 bg-zinc-950/50">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-extrabold text-white flex items-center gap-1.5">
                <Gamepad2 className="w-4 h-4 text-cyan-400 shrink-0" />
                <span>Tựa game ({GAMES_CATALOG.length})</span>
              </div>
              <div className="inline-flex rounded-lg bg-zinc-900 border border-zinc-800 p-0.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => setListFilter('all')}
                  className={`px-2 py-0.5 rounded-md font-bold transition-colors cursor-pointer ${
                    listFilter === 'all' ? 'bg-zinc-800 text-white' : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  Tất cả
                </button>
                <button
                  type="button"
                  onClick={() => setListFilter('configured')}
                  className={`px-2 py-0.5 rounded-md font-bold transition-colors cursor-pointer whitespace-nowrap ${
                    listFilter === 'configured'
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  Đã bật ({configuredCount})
                </button>
              </div>
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={gameSearch}
                onChange={(e) => setGameSearch(e.target.value)}
                placeholder="Tìm nhanh tựa game..."
                className="w-full min-h-[38px] bg-zinc-950 border border-zinc-800 rounded-xl pl-8 pr-8 py-1.5 text-base sm:text-xs text-white placeholder:text-zinc-500 focus:border-cyan-500/60 outline-none"
              />
              {gameSearch && (
                <button
                  type="button"
                  onClick={() => setGameSearch('')}
                  aria-label="Xóa tìm kiếm game"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          <div className="p-2 space-y-1 flex-1 min-h-0 max-h-[385px] overflow-y-auto overscroll-contain custom-dark-scrollbar">
            {filteredGames.length === 0 ? (
              <div className="py-10 px-3 text-center text-xs text-zinc-500">
                Không có tựa game nào phù hợp.
              </div>
            ) : (
              filteredGames.map((g) => {
                const code = g.id.toUpperCase();
                const isSelected = activeCode === code;
                const entry = gameConfigMap.get(code);
                const isConf = hasValidRanks(entry);
                const peakLabel = isValidRankValue(entry?.ranks?.[0])
                  ? entry!.ranks[0]
                  : isValidRankValue(entry?.ranks?.[1])
                    ? entry!.ranks[1]
                    : '';

                return (
                  <button
                    key={code}
                    type="button"
                    onClick={() => onSelectEditGame(code)}
                    className={`w-full min-h-[48px] px-2.5 py-2 rounded-xl border text-left transition-all flex items-center justify-between gap-2.5 cursor-pointer ${
                      isSelected
                        ? 'bg-blue-600/15 border-blue-500/70 text-white shadow-sm'
                        : isConf
                          ? 'bg-zinc-950/60 border-emerald-500/20 hover:border-emerald-500/45 text-zinc-200'
                          : 'bg-transparent border-transparent hover:bg-zinc-800/60 text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <GameLogo game={code} size="sm" className="shrink-0" />
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-bold truncate">{g.name}</div>
                        <div className="text-[11px] truncate">
                          {isConf && peakLabel ? (
                            <span className="text-emerald-400 font-semibold">{peakLabel}</span>
                          ) : (
                            <span className="text-zinc-500">Chưa cấu hình rank</span>
                          )}
                        </div>
                      </div>
                    </div>

                    {isConf ? (
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 shrink-0 shadow-[0_0_8px_rgba(52,211,153,0.85)]" />
                    ) : (
                      <span className="w-2 h-2 rounded-full bg-zinc-700 shrink-0" />
                    )}
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* RIGHT COLUMN (FULL WIDTH MOBILE, 7-8 COLS DESKTOP): ACTIVE GAME RANK FORM + LIVE PREVIEW */}
        <div className="lg:col-span-7 xl:col-span-8 space-y-3.5 sm:space-y-4 min-w-0">
          <div className="rounded-2xl border border-white/10 bg-zinc-900/80 p-3.5 sm:p-5 backdrop-blur-md space-y-4 sm:space-y-5 shadow-xl">
            {/* Game Form Header */}
            <div className="flex items-center justify-between gap-3 pb-3.5 border-b border-white/10">
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <GameLogo game={activeCode} size="md" className="shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 min-w-0">
                    <h4 className="text-base sm:text-lg font-black text-white truncate">
                      {selectedCatGame?.name || activeCode}
                    </h4>
                    <span className="text-[10px] px-2 py-0.5 rounded-md bg-zinc-800 text-zinc-300 font-mono border border-zinc-700 whitespace-nowrap shrink-0">
                      {activeCode}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-400 mt-0.5 leading-snug">
                    {activeGameHasRank
                      ? 'Đang hiển thị trên hồ sơ công khai'
                      : 'Chọn nhanh hoặc nhập Rank để hiển thị trên hồ sơ'}
                  </p>
                </div>
              </div>

              {activeGameHasRank && (
                <button
                  type="button"
                  onClick={() => setConfirmRemoveCode(activeCode)}
                  title="Xóa cấu hình rank tựa game này"
                  className="min-h-[38px] px-2.5 sm:px-3 py-1.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/25 text-xs font-bold transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5 shrink-0" />
                  <span className="hidden sm:inline">Xóa rank</span>
                </button>
              )}
            </div>

            {/* Live Preview Mini Showcase (Spacious, un-nested 2-column cards on Mobile & Desktop) */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2 px-0.5">
                <span className="text-xs font-bold text-zinc-300 flex items-center gap-1.5 min-w-0 truncate">
                  <Sparkles className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                  <span className="truncate">Xem trước trên /b/{username || 'username'}</span>
                </span>
                {username && (
                  <a
                    href={`/b/${username}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs font-bold text-cyan-400 hover:text-cyan-300 inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                  >
                    <span>Mở hồ sơ</span>
                    <ExternalLink className="w-3 h-3 shrink-0" />
                  </a>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                <div className="rounded-2xl bg-[#090d16] border border-cyan-500/30 p-3 sm:p-3.5 flex items-center gap-2.5 sm:gap-3 min-w-0">
                  <div className="relative w-9 h-9 sm:w-11 sm:h-11 shrink-0">
                    <Image
                      src={getGameRankIcon(activeCode, previewCurrent, false)}
                      alt="Current Rank Preview"
                      fill
                      sizes="44px"
                      className="object-contain drop-shadow"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider whitespace-nowrap">
                      Hiện tại
                    </div>
                    <div
                      className={`text-sm sm:text-base font-black leading-snug break-words mt-0.5 ${
                        trimmedCurrent || trimmedPeak ? 'text-cyan-300' : 'text-zinc-500'
                      }`}
                    >
                      {previewCurrent}
                    </div>
                  </div>
                </div>

                <div className="rounded-2xl bg-[#140a1c] border border-purple-500/30 p-3 sm:p-3.5 flex items-center gap-2.5 sm:gap-3 min-w-0">
                  <div className="relative w-9 h-9 sm:w-11 sm:h-11 shrink-0">
                    <Image
                      src={getGameRankIcon(activeCode, previewPeak, true)}
                      alt="Peak Rank Preview"
                      fill
                      sizes="44px"
                      className="object-contain drop-shadow"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider whitespace-nowrap">
                      Peak Rank
                    </div>
                    <div
                      className={`text-sm sm:text-base font-black leading-snug break-words mt-0.5 ${
                        trimmedPeak || trimmedCurrent ? 'text-purple-300' : 'text-zinc-500'
                      }`}
                    >
                      {previewPeak}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* RANK INPUTS + GAME-SPECIFIC 1-TAP QUICK-PICK CHIPS */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Peak Rank */}
              <div className="space-y-2">
                <label
                  htmlFor="booster-peak-rank"
                  className="text-xs font-bold text-purple-300 flex items-center gap-1.5"
                >
                  <Trophy className="w-3.5 h-3.5 shrink-0" />
                  <span>Rank Cao Nhất (Peak) — {selectedCatGame?.shortName || activeCode}</span>
                </label>
                <input
                  id="booster-peak-rank"
                  name="booster_peak_rank"
                  type="text"
                  autoComplete="off"
                  value={editHighestRank}
                  onChange={(e) => onUpdateGameField(activeCode, 'highestRank', e.target.value)}
                  placeholder={trackerMeta.peakPlaceholder}
                  className="w-full min-h-[44px] rounded-xl border border-zinc-700 bg-zinc-950/90 px-3.5 py-2.5 text-base sm:text-sm text-white font-bold placeholder:text-zinc-500 placeholder:font-normal focus:border-purple-500 focus:outline-none transition-colors"
                />
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                  {rankPresets.map((preset) => {
                    const isActive = trimmedPeak.toLowerCase() === preset.toLowerCase();
                    return (
                      <button
                        key={`peak-${preset}`}
                        type="button"
                        onClick={() => onUpdateGameField(activeCode, 'highestRank', preset)}
                        className={`min-h-[30px] px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          isActive
                            ? 'bg-purple-500/20 border-purple-400 text-purple-200'
                            : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-white hover:border-zinc-700'
                        }`}
                      >
                        {preset}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Current Rank */}
              <div className="space-y-2">
                <label
                  htmlFor="booster-current-rank"
                  className="text-xs font-bold text-cyan-300 flex items-center gap-1.5"
                >
                  <Sparkles className="w-3.5 h-3.5 shrink-0" />
                  <span>Rank Hiện Tại — {selectedCatGame?.shortName || activeCode}</span>
                </label>
                <input
                  id="booster-current-rank"
                  name="booster_current_rank"
                  type="text"
                  autoComplete="off"
                  value={editCurrentRank}
                  onChange={(e) => onUpdateGameField(activeCode, 'currentRank', e.target.value)}
                  placeholder={trackerMeta.currentPlaceholder}
                  className="w-full min-h-[44px] rounded-xl border border-zinc-700 bg-zinc-950/90 px-3.5 py-2.5 text-base sm:text-sm text-white font-bold placeholder:text-zinc-500 placeholder:font-normal focus:border-cyan-500 focus:outline-none transition-colors"
                />
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                  {rankPresets.map((preset) => {
                    const isActive = trimmedCurrent.toLowerCase() === preset.toLowerCase();
                    return (
                      <button
                        key={`curr-${preset}`}
                        type="button"
                        onClick={() => onUpdateGameField(activeCode, 'currentRank', preset)}
                        className={`min-h-[30px] px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          isActive
                            ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                            : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-white hover:border-zinc-700'
                        }`}
                      >
                        {preset}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* OPTIONAL PROOF & TRACKER COLLAPSIBLE (Open by default on sm+ or if data exists, tidy on mobile) */}
            <div className="rounded-xl border border-zinc-800/90 bg-zinc-950/60 overflow-hidden">
              <button
                type="button"
                onClick={() => setShowProofFields((v) => !v)}
                className="w-full min-h-[42px] px-3.5 py-2.5 flex items-center justify-between gap-2 text-left hover:bg-zinc-900/60 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-xs font-bold text-zinc-200 truncate">
                    Link tra cứu &amp; Ảnh bằng chứng
                  </span>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-zinc-800 text-zinc-400 font-semibold whitespace-nowrap shrink-0">
                    {hasAnyProofData ? 'Đã điền' : 'Tùy chọn'}
                  </span>
                </div>
                {showProofFields ? (
                  <ChevronUp className="w-4 h-4 text-zinc-400 shrink-0" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-zinc-400 shrink-0" />
                )}
              </button>

              {showProofFields && (
                <div className="px-3.5 pb-3.5 pt-1 border-t border-zinc-800/70 grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  <div>
                    <label
                      htmlFor="booster-opgg-link"
                      className="block text-xs font-semibold text-zinc-400 mb-1.5"
                    >
                      {trackerMeta.label}
                    </label>
                    <input
                      id="booster-opgg-link"
                      name="booster_opgg_link"
                      type="text"
                      inputMode="url"
                      autoComplete="off"
                      value={editOpgg}
                      onChange={(e) => onUpdateGameField(activeCode, 'opggLink', e.target.value)}
                      placeholder={trackerMeta.placeholder}
                      className="w-full min-h-[42px] rounded-xl border border-zinc-700 bg-zinc-900/90 px-3.5 py-2 text-base sm:text-xs text-white placeholder:text-zinc-500 focus:border-blue-500 focus:outline-none font-mono"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="booster-rank-proof-url"
                      className="block text-xs font-semibold text-zinc-400 mb-1.5"
                    >
                      Link Ảnh Bằng Chứng Rank (Screenshot)
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        id="booster-rank-proof-url"
                        name="booster_rank_proof_url"
                        type="text"
                        inputMode="url"
                        autoComplete="one-time-code"
                        data-lpignore="true"
                        value={editProof}
                        onChange={(e) =>
                          onUpdateGameField(activeCode, 'rankImageUrl', e.target.value)
                        }
                        placeholder="https://i.imgur.com/..."
                        className="flex-1 min-w-0 min-h-[42px] rounded-xl border border-zinc-700 bg-zinc-900/90 px-3.5 py-2 text-base sm:text-xs text-white placeholder:text-zinc-500 focus:border-blue-500 focus:outline-none font-mono"
                      />
                      {isSafeHttpUrl(editProof) && (
                        <button
                          type="button"
                          onClick={() => setLightboxProofUrl(editProof)}
                          title="Xem ảnh bằng chứng"
                          className="w-[42px] h-[42px] rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-cyan-400 flex items-center justify-center shrink-0 cursor-pointer"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* GLOBAL REPRESENTATIVE RANK BAR (Spacious 2-row stack on mobile, inline on sm+) */}
            <div className="rounded-2xl border border-blue-500/25 bg-blue-950/20 overflow-hidden">
              <div className="p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div className="space-y-1.5 min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                    <Award className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <span>Rank đại diện toàn sàn</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-zinc-950/80 border border-purple-500/25 text-zinc-300">
                      <span className="text-[11px] text-zinc-500">Peak:</span>
                      <strong className="text-white font-bold">
                        {globalHighestRank || 'Chưa đặt'}
                      </strong>
                    </span>
                    {globalCurrentRank && globalCurrentRank !== globalHighestRank && (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-zinc-950/80 border border-cyan-500/25 text-zinc-300">
                        <span className="text-[11px] text-zinc-500">Hiện tại:</span>
                        <strong className="text-cyan-300 font-bold">{globalCurrentRank}</strong>
                      </span>
                    )}
                  </div>
                </div>

                <div
                  className={`${
                    trimmedPeak || trimmedCurrent
                      ? 'grid grid-cols-2 sm:flex sm:items-center'
                      : 'flex'
                  } gap-2 shrink-0`}
                >
                  {(trimmedPeak || trimmedCurrent) && (
                    <button
                      type="button"
                      onClick={handleUseCurrentGameAsGlobal}
                      className="min-h-[38px] px-3 py-1.5 rounded-xl bg-blue-600/20 hover:bg-blue-600/35 border border-blue-500/35 text-blue-300 text-xs font-bold transition-colors whitespace-nowrap flex items-center justify-center cursor-pointer"
                    >
                      Dùng game này
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowGlobalEditor((v) => !v)}
                    className="min-h-[38px] px-3 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700/80 text-zinc-200 text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer flex-1 sm:flex-initial"
                  >
                    <span>{showGlobalEditor ? 'Thu gọn' : 'Chỉnh sửa'}</span>
                    {showGlobalEditor ? (
                      <ChevronUp className="w-3.5 h-3.5 shrink-0" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5 shrink-0" />
                    )}
                  </button>
                </div>
              </div>

              {showGlobalEditor && (
                <div className="px-3.5 pb-3.5 pt-3 sm:px-4 sm:pb-4 border-t border-blue-500/15 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="booster-global-highest"
                      className="block text-[11px] font-bold text-purple-300 mb-1"
                    >
                      Peak Rank đại diện (hiển thị trên thẻ Booster)
                    </label>
                    <input
                      id="booster-global-highest"
                      type="text"
                      value={globalHighestRank}
                      onChange={(e) => onChangeGlobalHighestRank(e.target.value)}
                      placeholder="VD: Thách Đấu, Radiant..."
                      className="w-full min-h-[42px] rounded-xl border border-purple-500/30 bg-zinc-950 px-3.5 py-2 text-base sm:text-sm font-bold text-white focus:border-purple-400 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="booster-global-current"
                      className="block text-[11px] font-bold text-cyan-300 mb-1"
                    >
                      Rank Hiện Tại đại diện
                    </label>
                    <input
                      id="booster-global-current"
                      type="text"
                      value={globalCurrentRank}
                      onChange={(e) => onChangeGlobalCurrentRank(e.target.value)}
                      placeholder="VD: Cao Thủ, Immortal 3..."
                      className="w-full min-h-[42px] rounded-xl border border-cyan-500/30 bg-zinc-950 px-3.5 py-2 text-base sm:text-sm font-bold text-white focus:border-cyan-400 focus:outline-none"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* SAVE ACTION BAR */}
            <div className="pt-1 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <p className="text-[11px] text-zinc-400">
                Đã cấu hình rank cho <strong className="text-emerald-400">{configuredCount}</strong> tựa game.
                Bấm lưu để đồng bộ lên trang hồ sơ công khai.
              </p>
              <button
                type="button"
                onClick={onSaveAll}
                disabled={isSaving}
                className="w-full sm:w-auto min-h-[44px] flex items-center justify-center gap-2 px-5 sm:px-7 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-sm shadow-lg shadow-blue-600/25 transition-all disabled:opacity-50 whitespace-nowrap cursor-pointer shrink-0"
              >
                {isSaving ? (
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                ) : (
                  <Save className="w-4 h-4 shrink-0" />
                )}
                <span>Lưu cấu hình trình độ</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* MOBILE / TABLET FULL GAME PICKER BOTTOM-SHEET PORTAL */}
      {mounted &&
        isMobilePickerOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-[95] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-150"
            role="dialog"
            aria-modal="true"
            aria-label="Chọn tựa game cấu hình rank"
            onClick={() => setIsMobilePickerOpen(false)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full sm:max-w-lg max-h-[88dvh] flex flex-col bg-zinc-950 border-t sm:border border-zinc-800 rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden animate-in slide-in-from-bottom-4 duration-200"
            >
              <div className="sm:hidden flex justify-center pt-2 pb-0.5 shrink-0">
                <div className="w-10 h-1 rounded-full bg-zinc-700" />
              </div>

              <div className="shrink-0 px-4 py-3 border-b border-zinc-800 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Gamepad2 className="w-4 h-4 text-cyan-400 shrink-0" />
                    <h3 className="text-base font-extrabold text-white truncate">
                      Chọn tựa game ({GAMES_CATALOG.length})
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsMobilePickerOpen(false)}
                    aria-label="Đóng danh sách game"
                    className="w-9 h-9 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-white flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <div className="relative flex-1 min-w-0">
                    <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={gameSearch}
                      onChange={(e) => setGameSearch(e.target.value)}
                      placeholder="Tìm tựa game..."
                      className="w-full min-h-[42px] bg-zinc-900 border border-zinc-800 rounded-xl pl-9 pr-8 py-2 text-base sm:text-sm text-white placeholder:text-zinc-500 focus:border-cyan-500 outline-none"
                    />
                    {gameSearch && (
                      <button
                        type="button"
                        onClick={() => setGameSearch('')}
                        aria-label="Xóa từ khóa"
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setListFilter((f) => (f === 'all' ? 'configured' : 'all'))
                    }
                    className={`min-h-[42px] px-3 rounded-xl border text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer ${
                      listFilter === 'configured'
                        ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                        : 'bg-zinc-900 border-zinc-800 text-zinc-300'
                    }`}
                  >
                    Đã bật ({configuredCount})
                  </button>
                </div>
              </div>

              <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain custom-dark-scrollbar p-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
                {filteredGames.length === 0 ? (
                  <div className="py-10 text-center text-xs text-zinc-500">
                    Không tìm thấy tựa game nào phù hợp.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {filteredGames.map((g) => {
                      const code = g.id.toUpperCase();
                      const isSelected = activeCode === code;
                      const entry = gameConfigMap.get(code);
                      const isConf = hasValidRanks(entry);
                      const peakLabel = isValidRankValue(entry?.ranks?.[0])
                        ? entry!.ranks[0]
                        : isValidRankValue(entry?.ranks?.[1])
                          ? entry!.ranks[1]
                          : '';

                      return (
                        <button
                          key={code}
                          type="button"
                          onClick={() => {
                            onSelectEditGame(code);
                            setIsMobilePickerOpen(false);
                          }}
                          className={`min-h-[54px] px-3 py-2.5 rounded-xl border text-left flex items-center justify-between gap-2.5 transition-colors cursor-pointer ${
                            isSelected
                              ? 'bg-blue-600/20 border-blue-500 text-white'
                              : isConf
                                ? 'bg-emerald-950/25 border-emerald-500/30 text-zinc-100'
                                : 'bg-zinc-900/70 border-zinc-800 text-zinc-300'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0 flex-1">
                            <GameLogo game={code} size="sm" className="shrink-0" />
                            <div className="min-w-0 flex-1">
                              <div className="text-xs font-bold truncate">{g.name}</div>
                              <div className="text-[11px] truncate">
                                {isConf && peakLabel ? (
                                  <span className="text-emerald-400 font-semibold">{peakLabel}</span>
                                ) : (
                                  <span className="text-zinc-500">Chưa cấu hình rank</span>
                                )}
                              </div>
                            </div>
                          </div>
                          {isSelected ? (
                            <Check className="w-4 h-4 text-blue-400 shrink-0" />
                          ) : isConf ? (
                            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 shrink-0" />
                          ) : null}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>,
          document.body,
        )}

      {/* IMAGE LIGHTBOX FOR PROOF SCREENSHOT */}
      <ImageLightbox
        isOpen={Boolean(lightboxProofUrl)}
        src={lightboxProofUrl || ''}
        title={`Ảnh bằng chứng Rank — ${selectedCatGame?.name || activeCode}`}
        subtitle={`Peak: ${previewPeak} · Hiện tại: ${previewCurrent}`}
        onClose={() => setLightboxProofUrl(null)}
      />

      {/* CONFIRM REMOVE GAME RANK MODAL */}
      <ConfirmModal
        isOpen={Boolean(confirmRemoveCode)}
        onClose={() => setConfirmRemoveCode(null)}
        onConfirm={() => {
          if (confirmRemoveCode) {
            onRemoveGameRank(confirmRemoveCode);
          }
          setConfirmRemoveCode(null);
        }}
        variant="danger"
        title={`Xóa cấu hình rank ${selectedCatGame?.shortName || confirmRemoveCode || ''}?`}
        description="Mức Rank, Peak Rank và link đối soát của tựa game này sẽ bị gỡ khỏi danh sách. Hãy bấm Lưu cấu hình trình độ để cập nhật lên hồ sơ công khai."
        confirmText="Xóa cấu hình"
        cancelText="Giữ lại"
      />
    </div>
  );
}
