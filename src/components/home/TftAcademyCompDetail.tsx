'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Check,
  ChevronRight,
  Copy,
  ExternalLink,
  Lightbulb,
  Link2,
  Plus,
  Star,
  X,
} from 'lucide-react';
import { toast } from 'sonner';

export interface AcademyItemDto {
  apiName: string;
  name: string;
  icon: string;
}

export interface AcademyUnitDto {
  apiName: string;
  name: string;
  cost: number;
  stars: number;
  boardIndex?: number;
  trait?: string;
  icon: string;
  items: AcademyItemDto[];
}

export interface AcademyGuideDto {
  id: string;
  compSlug: string;
  title: string;
  metaTitle: string;
  tier: string;
  style: string;
  difficulty: string;
  set: number;
  mainChampion: { apiName: string; name: string; cost: number; icon: string };
  mainItem: AcademyItemDto | null;
  mainTrait: AcademyItemDto | null;
  traitsSummary?: Array<{ apiName: string; name: string; icon: string; count: number }>;
  teamCode?: string;
  earlyComp: AcademyUnitDto[];
  finalComp: AcademyUnitDto[];
  maxCap?: AcademyUnitDto[];
  levelUpUnits?: AcademyUnitDto[];
  altBuilds?: AcademyUnitDto[];
  augments: Array<AcademyItemDto & { description?: string; tier?: number; disabled?: boolean }>;
  augmentTypes: string[];
  augmentsTip: string;
  generalTip?: string;
  carousel: AcademyItemDto[];
  tips: Array<{ stage: string; tip: string }>;
}

const HEX_CLIP = 'polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%)';

const AUGMENT_TIER_GRADIENT: Record<number, string> = {
  1: 'from-slate-100 via-zinc-300 to-slate-400',
  2: 'from-yellow-300 via-amber-400 to-orange-400',
  3: 'from-cyan-300 via-fuchsia-300 to-amber-200',
};

const AUGMENT_TIER_RING: Record<number, string> = {
  1: 'border-zinc-400/50',
  2: 'border-amber-400/50',
  3: 'border-cyan-300/60',
};

const COST_HEX_COLOR: Record<number, string> = {
  1: '#71717a',
  2: '#10b981',
  3: '#3b82f6',
  4: '#a855f7',
  5: '#f59e0b',
  7: '#fbbf24',
};

const TIER_HERO_THEME: Record<string, { bg: string; badge: string; letter: string }> = {
  S: {
    bg: 'from-rose-700/90 via-red-900/75 to-[#0b0e17]',
    badge: 'bg-rose-500 text-white',
    letter: 'text-rose-400/20',
  },
  A: {
    bg: 'from-orange-600/85 via-amber-900/70 to-[#0b0e17]',
    badge: 'bg-orange-500 text-zinc-950',
    letter: 'text-orange-400/20',
  },
  B: {
    bg: 'from-yellow-500/80 via-amber-900/65 to-[#0b0e17]',
    badge: 'bg-yellow-400 text-zinc-950',
    letter: 'text-yellow-400/20',
  },
  C: {
    bg: 'from-emerald-600/80 via-teal-900/65 to-[#0b0e17]',
    badge: 'bg-emerald-400 text-zinc-950',
    letter: 'text-emerald-400/20',
  },
  X: {
    bg: 'from-cyan-600/80 via-sky-900/65 to-[#0b0e17]',
    badge: 'bg-cyan-400 text-zinc-950',
    letter: 'text-cyan-400/20',
  },
};

function HexUnitCard({
  unit,
  size = 'md',
  showName = true,
  showItems = true,
  showCostBadge = false,
}: {
  unit: AcademyUnitDto;
  size?: 'sm' | 'md' | 'lg';
  showName?: boolean;
  showItems?: boolean;
  showCostBadge?: boolean;
}) {
  const ring = COST_HEX_COLOR[unit.cost] || '#71717a';
  const dim =
    size === 'sm'
      ? 'w-11 h-12'
      : size === 'lg'
        ? 'w-14 h-16 sm:w-16 sm:h-[72px]'
        : 'w-12 h-14 sm:w-14 sm:h-16';
  const starCount = Math.min(3, Math.max(0, Number(unit.stars || 0)));

  return (
    <div className="flex flex-col items-center shrink-0">
      {/* Stars above hex */}
      <div className="h-3.5 flex items-center justify-center gap-0.5 mb-0.5">
        {starCount >= 3 &&
          Array.from({ length: 3 }).map((_, idx) => (
            <Star key={idx} className="w-2.5 h-2.5 text-amber-400 fill-amber-400 drop-shadow" />
          ))}
      </div>

      {/* Hexagon Avatar */}
      <div className={`relative ${dim} flex items-center justify-center`}>
        <div
          className="absolute inset-0"
          style={{ clipPath: HEX_CLIP, backgroundColor: ring }}
        />
        <div
          className="relative w-[calc(100%-4px)] h-[calc(100%-4px)] overflow-hidden bg-zinc-950"
          style={{ clipPath: HEX_CLIP }}
        >
          <img
            src={unit.icon}
            alt={unit.name}
            className="w-full h-full object-cover"
          />
          {showName && (
            <div className="absolute inset-x-0 bottom-1.5 bg-black/75 px-0.5 py-0.5 text-center">
              <span className="block text-[9px] sm:text-[10px] font-bold text-white leading-none truncate">
                {unit.name}
              </span>
            </div>
          )}
        </div>
        {showCostBadge && unit.cost > 0 && (
          <span className="absolute -top-0.5 right-0 px-1 py-0.5 rounded bg-zinc-950/90 border border-white/20 text-[9px] font-bold text-zinc-200 leading-none">
            {unit.cost}
          </span>
        )}
      </div>

      {/* Items under hex */}
      {showItems && unit.items && unit.items.length > 0 && (
        <div className="flex items-center justify-center gap-0.5 -mt-1.5 z-10">
          {unit.items.slice(0, 3).map((it, idx) => (
            <img
              key={`${it.apiName}-${idx}`}
              src={it.icon}
              alt={it.name}
              title={it.name}
              className="w-4 h-4 sm:w-[18px] sm:h-[18px] rounded border border-zinc-800 bg-zinc-950 object-cover shadow"
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default function TftAcademyCompDetail({
  guide,
  patch = '19.2b',
}: {
  guide: AcademyGuideDto;
  patch?: string;
}) {
  const [showBoardNames, setShowBoardNames] = useState(true);
  const [copiedTeamCode, setCopiedTeamCode] = useState(false);
  const theme = TIER_HERO_THEME[guide.tier] || TIER_HERO_THEME.B;

  // Build 4x7 board from finalComp[].boardIndex (0..27)
  const boardGrid = useMemo(() => {
    const grid: Array<Array<AcademyUnitDto | null>> = Array.from({ length: 4 }, () =>
      Array.from({ length: 7 }, () => null),
    );
    const unplaced: AcademyUnitDto[] = [];

    for (const u of guide.finalComp || []) {
      if (typeof u.boardIndex === 'number' && u.boardIndex >= 0 && u.boardIndex < 28) {
        const r = Math.floor(u.boardIndex / 7);
        const c = u.boardIndex % 7;
        if (!grid[r][c]) {
          grid[r][c] = u;
          continue;
        }
      }
      unplaced.push(u);
    }

    // Fallback placement if any unit lacks boardIndex
    if (unplaced.length > 0 && !guide.finalComp.some((u) => typeof u.boardIndex === 'number')) {
      let ptr = 0;
      for (let r = 0; r < 4 && ptr < unplaced.length; r++) {
        for (let c = 0; c < 7 && ptr < unplaced.length; c++) {
          if (!grid[r][c]) {
            grid[r][c] = unplaced[ptr++];
          }
        }
      }
    }

    return grid;
  }, [guide.finalComp]);

  const handleCopyUrl = () => {
    if (typeof window === 'undefined') return;
    navigator.clipboard?.writeText(window.location.href);
    toast.success('Đã sao chép liên kết bài đấu');
  };

  const handleCopyTeamCode = () => {
    if (!guide.teamCode) {
      toast.error('Bài đấu này chưa có Team Code');
      return;
    }
    navigator.clipboard?.writeText(guide.teamCode);
    setCopiedTeamCode(true);
    toast.success('Đã sao chép Team Code! Mở ĐTCL ➔ Công cụ lập đội ➔ Dán mã để dùng ngay.');
    setTimeout(() => setCopiedTeamCode(false), 2000);
  };

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 space-y-5">
      {/* Mobile / Desktop Breadcrumb Bar */}
      <div className="flex items-center justify-between gap-2">
        <Link
          href="/tft/comps"
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-zinc-900/90 hover:bg-zinc-800 border border-white/10 text-zinc-200 text-xs font-bold transition min-h-[40px]"
        >
          <ArrowLeft className="w-4 h-4 shrink-0" />
          <span>Quay lại Bảng Xếp Hạng Mùa {guide.set}</span>
        </Link>
        <span className="text-xs font-mono text-zinc-400">Patch {patch}</span>
      </div>

      {/* Main 2-Column Layout (30% Left / 70% Right on Desktop, stacked on Mobile) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-start">
        {/* LEFT COLUMN */}
        <div className="lg:col-span-4 space-y-4">
          {/* Hero Comp Card */}
          <div
            className={`relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-b ${theme.bg} p-5 sm:p-6 text-center shadow-2xl`}
          >
            <span
              className={`pointer-events-none select-none absolute -top-6 -left-3 text-[180px] font-black leading-none ${theme.letter}`}
            >
              {guide.tier}
            </span>

            <div className="relative z-10 flex flex-col items-center space-y-3.5">
              {/* Main Champion Hexagon */}
              <div className="relative w-28 h-32 sm:w-32 sm:h-36 flex items-center justify-center">
                <div
                  className="absolute inset-0"
                  style={{
                    clipPath: HEX_CLIP,
                    backgroundColor: COST_HEX_COLOR[guide.mainChampion.cost] || '#f43f5e',
                  }}
                />
                <div
                  className="relative w-[calc(100%-6px)] h-[calc(100%-6px)] overflow-hidden bg-zinc-950"
                  style={{ clipPath: HEX_CLIP }}
                >
                  <img
                    src={guide.mainChampion.icon}
                    alt={guide.mainChampion.name}
                    className="w-full h-full object-cover"
                  />
                </div>
                {guide.mainTrait && (
                  <div
                    className="absolute -bottom-1 left-1 w-8 h-8 rounded-full bg-zinc-950 border border-amber-400/60 flex items-center justify-center shadow-lg"
                    title={guide.mainTrait.name}
                  >
                    <img
                      src={guide.mainTrait.icon}
                      alt={guide.mainTrait.name}
                      className="w-5 h-5 object-contain"
                    />
                  </div>
                )}
              </div>

              <div className="space-y-1">
                <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight">
                  {guide.metaTitle || guide.title}
                </h1>
                <p className="text-xs font-extrabold uppercase tracking-wider text-rose-300">
                  {guide.style} ({guide.difficulty})
                </p>
              </div>

              {/* Traits Summary Chips */}
              {guide.traitsSummary && guide.traitsSummary.length > 0 && (
                <div className="flex flex-wrap items-center justify-center gap-1.5 pt-1">
                  {guide.traitsSummary.map((tr) => (
                    <div
                      key={tr.apiName}
                      className="inline-flex items-center gap-1 rounded-lg bg-black/45 border border-white/10 px-2 py-1 text-xs font-bold text-zinc-200"
                      title={tr.name}
                    >
                      <img src={tr.icon} alt={tr.name} className="w-3.5 h-3.5 object-contain" />
                      <span>{tr.count}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Augments Card */}
          <div className="rounded-3xl border border-white/10 bg-[#0b0e17]/95 p-4 sm:p-5 space-y-4">
            <h2 className="text-xs sm:text-sm font-extrabold text-white text-center uppercase tracking-wider">
              Lõi Công Nghệ Khuyên Dùng
            </h2>

            {guide.augments.length > 0 ? (
              <div className="grid grid-cols-4 gap-2.5 justify-items-center">
                {guide.augments.map((aug, idx) => {
                  const t = aug.tier ?? 2;
                  const ring = AUGMENT_TIER_RING[t] || AUGMENT_TIER_RING[2];
                  const grad = AUGMENT_TIER_GRADIENT[t] || AUGMENT_TIER_GRADIENT[2];
                  return (
                    <div
                      key={`${aug.apiName}-${idx}`}
                      title={aug.name}
                      className="group relative flex flex-col items-center gap-1"
                    >
                      <div className={`w-12 h-12 rounded-xl bg-black border p-1.5 flex items-center justify-center shadow ${ring}`}>
                        <div className="relative w-full h-full rounded overflow-hidden bg-black isolate">
                          <img
                            src={aug.icon}
                            alt={aug.name}
                            style={{ filter: 'grayscale(1) brightness(1.65) contrast(1.5)' }}
                            className="w-full h-full object-contain"
                          />
                          <div className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${grad} mix-blend-multiply`} />
                        </div>
                      </div>
                      <span className="text-[10px] text-zinc-400 text-center line-clamp-1 max-w-[68px]">
                        {aug.name}
                      </span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-zinc-500 text-center">Linh hoạt theo thế trận</p>
            )}

            {guide.augmentTypes.length > 0 && (
              <div className="flex flex-wrap items-center justify-center gap-1.5 pt-1">
                {guide.augmentTypes.map((t, idx) => (
                  <React.Fragment key={`${t}-${idx}`}>
                    <span className="px-2.5 py-1 rounded-lg bg-zinc-900 border border-white/10 text-[11px] font-bold text-zinc-200">
                      {t}
                    </span>
                    {idx < guide.augmentTypes.length - 1 && (
                      <ChevronRight className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
                    )}
                  </React.Fragment>
                ))}
              </div>
            )}

            {guide.augmentsTip && (
              <p className="text-xs text-zinc-400 leading-relaxed text-center border-t border-white/5 pt-3">
                {guide.augmentsTip}
              </p>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN */}
        <div className="lg:col-span-8 space-y-4">
          {/* Top Action Bar */}
          <div className="rounded-2xl border border-white/10 bg-[#0b0e17]/95 px-4 py-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                className={`w-7 h-7 rounded-lg flex items-center justify-center font-black text-sm shrink-0 ${theme.badge}`}
              >
                {guide.tier}
              </span>
              <span className="font-extrabold text-sm sm:text-base text-white truncate">
                {guide.title}
              </span>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <button
                type="button"
                onClick={handleCopyUrl}
                className="w-9 h-9 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-white/10 text-amber-400 flex items-center justify-center transition cursor-pointer"
                title="Sao chép liên kết"
              >
                <Link2 className="w-4 h-4" />
              </button>
              <Link
                href={`/tft/builder?comp=${encodeURIComponent(guide.compSlug || guide.id)}`}
                className="w-9 h-9 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-white/10 text-amber-400 flex items-center justify-center transition"
                title="Mở trong Công cụ Lập Đội (Builder)"
              >
                <ExternalLink className="w-4 h-4" />
              </Link>
              {guide.teamCode && (
                <button
                  type="button"
                  onClick={handleCopyTeamCode}
                  className={`w-9 h-9 rounded-xl border flex items-center justify-center transition cursor-pointer ${
                    copiedTeamCode
                      ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                      : 'bg-zinc-900 hover:bg-zinc-800 border-white/10 text-amber-400'
                  }`}
                  title={copiedTeamCode ? 'Đã sao chép Team Code' : 'Sao chép Team Code'}
                >
                  {copiedTeamCode ? (
                    <Check className="w-4 h-4" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                </button>
              )}
              <Link
                href="/tft/comps"
                className="w-9 h-9 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 flex items-center justify-center font-bold transition"
                title="Đóng"
              >
                <X className="w-4 h-4" />
              </Link>
            </div>
          </div>

          {/* Final Comp Row (+ Max Cap) */}
          <div className="rounded-3xl border border-white/10 bg-[#0b0e17]/95 p-4 sm:p-5">
            <div className="flex items-center gap-2 overflow-x-auto pb-2 custom-dark-scrollbar">
              <div className="flex items-start gap-2 sm:gap-2.5">
                {guide.finalComp.map((u, idx) => (
                  <HexUnitCard key={`${u.apiName}-${idx}`} unit={u} size="md" showCostBadge />
                ))}
              </div>

              {guide.maxCap && guide.maxCap.length > 0 && (
                <>
                  <div className="flex items-center justify-center px-1.5 text-zinc-500 shrink-0 self-center">
                    <Plus className="w-5 h-5" />
                  </div>
                  <div className="flex items-start gap-2 rounded-2xl bg-zinc-900/70 border border-white/10 px-2.5 py-2 shrink-0">
                    {guide.maxCap.map((u, idx) => (
                      <HexUnitCard key={`${u.apiName}-cap-${idx}`} unit={u} size="sm" showCostBadge />
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>

          {/* 3-Column Row: Early Units | Item Priority | Flex Units */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Early Units */}
            <div className="rounded-2xl border border-white/10 bg-[#0b0e17]/95 p-4 space-y-3">
              <h3 className="text-xs font-extrabold text-white text-center uppercase tracking-wider">
                Tướng Đầu Trận
              </h3>
              {guide.earlyComp.length > 0 ? (
                <div className="flex flex-wrap items-start justify-center gap-2">
                  {guide.earlyComp.map((u, idx) => (
                    <HexUnitCard key={`${u.apiName}-early-${idx}`} unit={u} size="sm" />
                  ))}
                </div>
              ) : (
                <p className="text-xs text-zinc-500 text-center">Linh hoạt khung giữ máu</p>
              )}
            </div>

            {/* Item Priority (Carousel) */}
            <div className="rounded-2xl border border-white/10 bg-[#0b0e17]/95 p-4 space-y-3">
              <h3 className="text-xs font-extrabold text-white text-center uppercase tracking-wider">
                Ưu Tiên Đồ (Đi Chợ)
              </h3>
              {guide.carousel.length > 0 ? (
                <div className="flex flex-wrap items-center justify-center gap-1.5 pt-2">
                  {guide.carousel.map((c, idx) => (
                    <React.Fragment key={`${c.apiName}-${idx}`}>
                      <img
                        src={c.icon}
                        alt={c.name}
                        title={c.name}
                        className="w-9 h-9 rounded-lg border border-white/15 bg-zinc-900 object-cover"
                      />
                      {idx < guide.carousel.length - 1 && (
                        <ChevronRight className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
                      )}
                    </React.Fragment>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-zinc-500 text-center">Ưu tiên đồ chuẩn Carry</p>
              )}
            </div>

            {/* Flex Units */}
            <div className="rounded-2xl border border-white/10 bg-[#0b0e17]/95 p-4 space-y-3">
              <h3 className="text-xs font-extrabold text-white text-center uppercase tracking-wider">
                Tướng Linh Hoạt
              </h3>
              {guide.levelUpUnits && guide.levelUpUnits.length > 0 ? (
                <div className="flex flex-wrap items-start justify-center gap-2">
                  {guide.levelUpUnits.map((u, idx) => (
                    <HexUnitCard key={`${u.apiName}-flex-${idx}`} unit={u} size="sm" showCostBadge />
                  ))}
                </div>
              ) : (
                <p className="text-xs text-zinc-500 text-center">Bổ sung theo Tộc/Hệ</p>
              )}
            </div>
          </div>

          {/* Positioning Example (4x7 Board) + Alt Builds */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
            {/* 4x7 Hex Board */}
            <div className="xl:col-span-9 rounded-3xl border border-white/10 bg-[#0b0e17]/95 p-4 sm:p-5 space-y-4">
              <h3 className="text-xs sm:text-sm font-extrabold text-white text-center uppercase tracking-wider">
                Ví Dụ Xếp Đội Hình (Bàn Cờ 4×7)
              </h3>

              <div className="overflow-x-auto pb-1 custom-dark-scrollbar">
                <div className="min-w-[320px] max-w-[450px] mx-auto -space-y-1">
                  {boardGrid.map((row, rIdx) => (
                    <div
                      key={rIdx}
                      className={`grid grid-cols-7 gap-0.5 sm:gap-1 ${
                        rIdx % 2 === 1 ? 'translate-x-2.5 sm:translate-x-3.5' : ''
                      }`}
                    >
                      {row.map((cellUnit, cIdx) => (
                        <div key={`${rIdx}-${cIdx}`} className="flex items-center justify-center">
                          {cellUnit ? (
                            <HexUnitCard
                              unit={cellUnit}
                              size="sm"
                              showName={showBoardNames}
                              showItems
                            />
                          ) : (
                            <div className="pt-3.5">
                              <div
                                className="w-11 h-12 bg-zinc-900/75 border border-white/5"
                                style={{ clipPath: HEX_CLIP }}
                              />
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-center gap-2.5 pt-1">
                <span className="text-xs font-bold text-zinc-300">Hiện tên tướng</span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={showBoardNames}
                  onClick={() => setShowBoardNames((v) => !v)}
                  className={`w-11 h-6 rounded-full transition-colors p-0.5 cursor-pointer ${
                    showBoardNames ? 'bg-amber-500' : 'bg-zinc-700'
                  }`}
                >
                  <span
                    className={`block w-5 h-5 rounded-full bg-white transition-transform ${
                      showBoardNames ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            </div>

            {/* Alt Builds */}
            <div className="xl:col-span-3 rounded-3xl border border-white/10 bg-[#0b0e17]/95 p-4 space-y-3">
              <h3 className="text-xs font-extrabold text-white text-center uppercase tracking-wider">
                Đồ Thay Thế
              </h3>
              {guide.altBuilds && guide.altBuilds.length > 0 ? (
                <div className="flex flex-row xl:flex-col flex-wrap items-center justify-center gap-3">
                  {guide.altBuilds.map((u, idx) => (
                    <HexUnitCard key={`${u.apiName}-alt-${idx}`} unit={u} size="md" showCostBadge />
                  ))}
                </div>
              ) : (
                <p className="text-xs text-zinc-500 text-center">Không có</p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* General Tips + Stage Tips (Vietnamese) */}
      {(guide.generalTip || guide.tips.length > 0) && (
        <div className="space-y-4">
          {guide.generalTip && (
            <div className="rounded-2xl border border-white/10 bg-[#0b0e17]/95 p-4 sm:p-5 text-center space-y-2">
              <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-amber-300">
                <Lightbulb className="w-4 h-4 shrink-0" />
                <span>Mẹo Tổng Quan</span>
              </div>
              <p className="text-xs sm:text-sm text-zinc-200 leading-relaxed max-w-4xl mx-auto">
                {guide.generalTip}
              </p>
            </div>
          )}

          {guide.tips.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {guide.tips.map((t, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl border border-white/10 bg-[#0b0e17]/95 p-4 sm:p-5 text-center space-y-2"
                >
                  <div className="text-xs sm:text-sm font-extrabold text-cyan-300">
                    {t.stage || `Giai đoạn ${idx + 1}`}
                  </div>
                  <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">{t.tip}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
