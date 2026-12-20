import React from 'react';
import {
  TrendingUp,
  Sparkles,
  Crown,
  Target,
  ArrowRight,
  Check,
  AlertCircle,
  Lock,
  Trophy,
} from 'lucide-react';
import { toast } from 'sonner';
import { PointBoostTierSegment } from '@/lib/rank-calculator';
import { resolveAovStarRate, getAovHighRankByStars } from '@/lib/aov';
import { StarIcon, renderWithStarIcon } from '../StarIcon';

interface PointAndStarBoostSectionProps {
  isPointBoost: boolean;
  isAov: boolean;
  pointUnit: string;
  pointTiers: PointBoostTierSegment[];
  selectedPointSegment: string;
  matchingBoosterStarService: any;
  matchingBoosterService: any;
  aovStarCalc: any;
  handleSelectPointSegment: (tier: PointBoostTierSegment) => void;
  isSelectedAovHighStar: boolean;
  selectedPointTierObj: PointBoostTierSegment;
  aovOddStartStep: any;
  aovOddCurrentStarsInDiv: number;
  setAovOddCurrentStarsInDiv: (stars: number) => void;
  aovOddStarsToAdd: number;
  setAovOddStarsToAdd: React.Dispatch<React.SetStateAction<number>>;
  aovOddTiersInSegment: { tier: string; name: string; icon: string; image: string }[];
  aovOddAvailableSteps: any[];
  setAovOddStartStepId: (id: string) => void;
  aovOddDivisionsForCurrentTier: any[];
  segmentRate: number;
  aovOddTargetRank: any;
  gainedPoints: number;
  currentPoints: number;
  setCurrentPoints: React.Dispatch<React.SetStateAction<number>>;
  desiredPoints: number;
  setDesiredPoints: React.Dispatch<React.SetStateAction<number>>;
  isRiotGame: boolean;
  checkedAccount: any;
  isValorant?: boolean;
  valorantMaxRR?: number;
  valorantLeaderboardSource?: 'live' | 'fallback';
  valorantTop1Player?: string;
  activePointRange?: { min: number; max: number; lockedSegmentId: string | null } | null;
}

export function PointAndStarBoostSection({
  isPointBoost,
  isAov,
  pointUnit,
  pointTiers,
  selectedPointSegment,
  matchingBoosterStarService,
  matchingBoosterService,
  aovStarCalc,
  handleSelectPointSegment,
  isSelectedAovHighStar,
  selectedPointTierObj,
  aovOddStartStep,
  aovOddCurrentStarsInDiv,
  setAovOddCurrentStarsInDiv,
  aovOddStarsToAdd,
  setAovOddStarsToAdd,
  aovOddTiersInSegment,
  aovOddAvailableSteps,
  setAovOddStartStepId,
  aovOddDivisionsForCurrentTier,
  segmentRate,
  aovOddTargetRank,
  gainedPoints,
  currentPoints,
  setCurrentPoints,
  desiredPoints,
  setDesiredPoints,
  isRiotGame,
  checkedAccount,
  isValorant = false,
  valorantMaxRR = 2000,
  valorantLeaderboardSource = 'fallback',
  valorantTop1Player,
  activePointRange = null,
}: PointAndStarBoostSectionProps) {
  if (!isPointBoost) return null;

  const isCurrentPointLocked = Boolean(isRiotGame && checkedAccount);
  const maxAllowedDesired = isValorant && activePointRange ? activePointRange.max : null;
  const minAllowedRange = isValorant && activePointRange ? activePointRange.min : 0;
  const isExceedingMaxRange = maxAllowedDesired !== null && desiredPoints > maxAllowedDesired;

  const renderTierCard = (tier: PointBoostTierSegment) => {
    const isHighElo = isAov && tier.isHighEloRange;
    const breakdownItem = isAov ? aovStarCalc?.breakdown.find((b: any) => b.tierId === tier.id) : null;
    const starsInTier = breakdownItem ? breakdownItem.stars : 0;
    // Sáng viền khi có cày số sao thuộc phân khúc này!
    const isSelected = isAov ? starsInTier > 0 : selectedPointSegment === tier.id;
    const isLockedOtherBracket = Boolean(
      isValorant && activePointRange?.lockedSegmentId && tier.id !== activePointRange.lockedSegmentId
    );

    const customPrice = isAov
      ? resolveAovStarRate(tier.id, matchingBoosterStarService?.tierRates)
      : matchingBoosterService?.tierRates?.[tier.id] ?? tier.defaultPrice;

    const dynamicDesc =
      isValorant && tier.id === 'immortal3_radiant'
        ? `Khoảng 200 – ${valorantMaxRR.toLocaleString('vi-VN')} RR${valorantLeaderboardSource === 'live' ? ' (Top 1 BXH)' : ''}`
        : tier.desc;

    // Signature active styles per high-elo rank
    let activeStyle = isSelected
      ? 'bg-gradient-to-br from-cyan-950/40 via-zinc-900 to-zinc-950 border-cyan-400 shadow-[0_0_20px_rgba(6,182,212,0.25)] ring-2 ring-cyan-400/60 scale-[1.01]'
      : isLockedOtherBracket
        ? 'bg-zinc-950/50 border-zinc-800/60 opacity-45 cursor-not-allowed'
        : 'bg-zinc-950/70 border-zinc-800/80 hover:border-zinc-700 hover:bg-zinc-900/60 opacity-80 hover:opacity-100';

    if (isSelected && isHighElo) {
      if (tier.id === 'master_0_19') {
        activeStyle = 'bg-gradient-to-br from-amber-950/40 via-zinc-900 to-zinc-950 border-amber-400 shadow-[0_0_20px_rgba(245,158,11,0.3)] ring-2 ring-amber-400/70 scale-[1.01]';
      } else if (tier.id === 'gm_20_49') {
        activeStyle = 'bg-gradient-to-br from-sky-950/40 via-zinc-900 to-zinc-950 border-sky-400 shadow-[0_0_20px_rgba(14,165,233,0.3)] ring-2 ring-sky-400/70 scale-[1.01]';
      } else if (tier.id === 'conqueror_50_99') {
        activeStyle = 'bg-gradient-to-br from-fuchsia-950/40 via-zinc-900 to-zinc-950 border-fuchsia-400 shadow-[0_0_20px_rgba(217,70,239,0.3)] ring-2 ring-fuchsia-400/70 scale-[1.01]';
      } else if (tier.id === 'legend_100_plus') {
        activeStyle = 'bg-gradient-to-br from-yellow-950/40 via-zinc-900 to-zinc-950 border-yellow-400 shadow-[0_0_25px_rgba(234,179,8,0.35)] ring-2 ring-yellow-400/70 scale-[1.01]';
      }
    }

    return (
      <div
        key={tier.id}
        onClick={() => handleSelectPointSegment(tier)}
        className={`p-2.5 sm:p-3.5 rounded-xl sm:rounded-2xl border transition-all relative overflow-hidden group select-none flex flex-col justify-between h-full ${
          isLockedOtherBracket ? '' : 'cursor-pointer'
        } ${activeStyle}`}
      >
        <div className="flex-1">
          <div className="flex items-center justify-between gap-1.5 mb-2 sm:mb-2.5">
            <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
              {tier.image && (
                <div
                  className={`w-7 h-7 sm:w-9 sm:h-9 rounded-lg sm:rounded-xl bg-black/60 border p-0.5 sm:p-1 flex items-center justify-center shrink-0 ${
                    tier.id === 'master_0_19'
                      ? 'border-amber-500/40 shadow-[0_0_10px_rgba(245,158,11,0.2)]'
                      : tier.id === 'gm_20_49'
                      ? 'border-sky-500/40 shadow-[0_0_10px_rgba(14,165,233,0.2)]'
                      : tier.id === 'conqueror_50_99'
                      ? 'border-fuchsia-500/40 shadow-[0_0_10px_rgba(217,70,239,0.2)]'
                      : tier.id === 'legend_100_plus'
                      ? 'border-yellow-500/40 shadow-[0_0_10px_rgba(234,179,8,0.2)]'
                      : 'border-white/10'
                  }`}
                >
                  <img
                    src={tier.image}
                    alt={tier.label}
                    className="w-full h-full object-contain drop-shadow"
                  />
                </div>
              )}
              <span className={`text-[9px] sm:text-[10px] font-black px-1.5 sm:px-2 py-0.5 rounded-md sm:rounded-lg border whitespace-nowrap font-mono tracking-tight flex items-center gap-1 ${tier.badgeColor}`}>
                {isHighElo && <StarIcon size={10} />}
                <span>{renderWithStarIcon(tier.shortLabel, 10)}</span>
              </span>
            </div>
            {isSelected ? (
              <div className="flex items-center gap-1 shrink-0">
                {isAov && starsInTier > 0 ? (
                  <span className="px-1.5 sm:px-2 py-0.5 rounded-md bg-gradient-to-r from-cyan-400 to-emerald-400 text-black text-[9px] sm:text-[10px] font-black font-mono shadow-md flex items-center gap-0.5">
                    <span>+{starsInTier}</span>
                    <StarIcon size={9} />
                  </span>
                ) : (
                  <div className="w-4 h-4 sm:w-5 sm:h-5 rounded-full bg-cyan-400 text-black flex items-center justify-center shadow-md shrink-0">
                    <Check size={11} strokeWidth={3} />
                  </div>
                )}
              </div>
            ) : isLockedOtherBracket ? (
              <div
                title="Đã khóa theo khoảng RR thực tế của tài khoản Riot"
                className="w-4 h-4 sm:w-5 sm:h-5 rounded-full bg-zinc-800 text-zinc-500 border border-zinc-700 flex items-center justify-center shrink-0"
              >
                <Lock size={10} />
              </div>
            ) : null}
          </div>

          <div className="text-xs sm:text-sm font-black text-white mb-0.5 leading-snug">
            {renderWithStarIcon(tier.label, 12)}
          </div>
          <div className="text-[10px] sm:text-[11px] text-zinc-400 mb-2 leading-relaxed line-clamp-2">
            {renderWithStarIcon(dynamicDesc, 10.5)}
          </div>
        </div>

        {/* Khu vực giá: Cấu trúc xếp tầng thông minh chống vỡ chữ 'Đơn giá:' trên mobile */}
        <div className="pt-2 border-t border-zinc-800/80 mt-auto">
          <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-0.5 sm:gap-1">
            <span className="text-[10px] sm:text-[11px] text-zinc-400 font-medium whitespace-nowrap">
              Đơn giá:
            </span>
            <div className="flex items-baseline gap-1 shrink-0 whitespace-nowrap">
              <span className="text-xs sm:text-base font-black font-mono text-cyan-400">
                {customPrice.toLocaleString('vi-VN')}
              </span>
              <span className="text-[9.5px] sm:text-[10px] font-sans text-zinc-500">đ/{tier.unit}</span>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-5">
      {/* Header Phân Khúc & Mức Giá: Thiết kế thoáng đãng, chống co ép trên mobile */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-1">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-cyan-500/10 border border-cyan-500/25 text-cyan-400 flex items-center justify-center shrink-0">
            <TrendingUp size={15} />
          </div>
          <div className="flex items-center gap-1.5 flex-wrap">
            <label className="text-xs sm:text-sm font-extrabold text-white tracking-tight">
              {isAov
                ? 'Phân Khúc & Bảng Giá Cày Theo Sao'
                : `Phân Khúc & Mức Giá Theo Điểm ${pointUnit}`}
            </label>
            <span className="text-rose-500 font-black">*</span>
          </div>
        </div>

        <div className="flex items-center pl-9 sm:pl-0 shrink-0">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-cyan-950/40 border border-cyan-500/30 text-cyan-300 text-[11px] font-semibold tracking-tight shadow-sm whitespace-nowrap">
            {isAov ? (
              <>
                <span className="text-zinc-400">Đơn vị tính:</span>
                <strong className="text-cyan-200 font-bold">Sao</strong>
                <StarIcon size={12} className="text-amber-400 -translate-y-[0.5px]" />
              </>
            ) : (
              <>
                <span className="text-zinc-400">Đơn vị tính:</span>
                <strong className="text-cyan-200 font-bold">Điểm {pointUnit}</strong>
              </>
            )}
          </span>
        </div>
      </div>

      {/* Grid các Phân Khúc Rank */}
      {isAov ? (
        <div className="space-y-4">
          {/* NHÓM 1: CÀY SAO LẺ (DƯỚI CAO THỦ) */}
          <div className="space-y-2">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 pb-2 border-b border-zinc-800/70">
              <div className="flex items-center gap-2 min-w-0">
                <Sparkles size={14} className="text-cyan-400 shrink-0" />
                <span className="text-xs sm:text-sm font-extrabold text-cyan-300 uppercase tracking-wide">
                  1. Cày Sao Lẻ (Dưới Cao Thủ)
                </span>
              </div>
              <span className="text-[10.5px] text-cyan-300 font-semibold px-2.5 py-0.5 rounded-full bg-cyan-500/10 border border-cyan-500/25 w-fit shrink-0 whitespace-nowrap self-start sm:self-auto">
                Mua 1 – 5 sao lẻ / đoàn
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 items-stretch">
              {pointTiers.filter((t) => t.category === 'ODD_STAR' || !t.isHighEloRange).map(renderTierCard)}
            </div>
          </div>

          {/* NHÓM 2: CÀY SAO TÍCH LŨY (CAO THỦ TRỞ LÊN) */}
          <div className="space-y-2 pt-1">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 pb-2 border-b border-zinc-800/70">
              <div className="flex items-center gap-2 min-w-0">
                <Crown size={15} className="text-amber-400 shrink-0" />
                <span className="text-xs sm:text-sm font-extrabold text-amber-300 uppercase tracking-wide">
                  2. Cày Sao Tích Lũy (Từ Cao Thủ)
                </span>
              </div>
              <span className="text-[10.5px] text-amber-300 font-semibold px-2.5 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/25 self-start sm:self-auto flex items-center gap-1 w-fit shrink-0 whitespace-nowrap">
                <span className="sm:hidden inline-flex items-center gap-1">
                  {renderWithStarIcon('0★ ➔ 100★+ (Lũy tiến)', 11)}
                </span>
                <span className="hidden sm:inline-flex items-center gap-1">
                  {renderWithStarIcon('Tích lũy 0★ ➔ 100★+ (Tự tính lũy tiến)', 11)}
                </span>
              </span>
            </div>
            <p className="text-[11px] text-zinc-400">
              Bấm vào phân khúc để chọn nhanh mốc xuất phát, hoặc nhập trực tiếp số sao hiện tại &amp; mục tiêu ở bảng bên dưới.
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-2.5 items-stretch">
              {pointTiers.filter((t) => t.category === 'HIGH_ELO' || t.isHighEloRange).map(renderTierCard)}
            </div>
          </div>
        </div>
      ) : (
        <div className={`grid grid-cols-1 ${pointTiers.length === 4 ? 'sm:grid-cols-2' : pointTiers.length >= 5 ? 'sm:grid-cols-2 lg:grid-cols-3' : 'sm:grid-cols-3'} gap-3 items-stretch`}>
          {pointTiers.map(renderTierCard)}
        </div>
      )}

      {/* TRƯỜNG HỢP A: CÀY SAO LẺ DƯỚI CAO THỦ CHO LIÊN QUÂN MOBILE */}
      {isAov && !isSelectedAovHighStar ? (
        <div className="p-3 sm:p-5 rounded-2xl bg-zinc-950/80 border border-cyan-500/30 shadow-xl space-y-5 animate-in fade-in duration-200">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-3 border-b border-zinc-800">
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <Sparkles size={16} className="text-cyan-400 shrink-0" />
                <h3 className="text-sm sm:text-base font-bold text-white flex items-center gap-1">
                  <span>Thiết Lập Rank Hiện Tại & Số Sao Cần Cày Thêm</span>
                  <span className="text-rose-500 font-bold">*</span>
                </h3>
              </div>
              <p className="text-[11px] sm:text-xs text-zinc-400 mt-1">
                Chọn đoàn hiện tại trong phân khúc <strong className="text-cyan-300 font-semibold">{selectedPointTierObj.label}</strong> và số sao muốn cày thêm (+1 đến +5 sao).
              </p>
            </div>

            <div className="inline-flex items-center gap-1.5 self-start sm:self-auto px-3 py-1.5 rounded-xl bg-cyan-500/10 border border-cyan-500/30 shrink-0 whitespace-nowrap">
              <span className="text-xs text-cyan-300 font-medium">Cần cày:</span>
              <span className="text-base sm:text-lg font-black font-mono text-cyan-400 leading-none">
                +{aovOddStarsToAdd} Sao
              </span>
            </div>
          </div>

          {/* Banner tổng quan Bậc & Đoàn đang chọn */}
          <div className="p-3 sm:p-3.5 rounded-2xl bg-gradient-to-r from-zinc-900 via-cyan-950/20 to-zinc-900 border border-cyan-500/40 shadow-inner flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-12 h-12 rounded-xl bg-black/60 border border-cyan-500/30 p-1 flex items-center justify-center shrink-0 shadow-[0_0_15px_rgba(6,182,212,0.25)]">
                <img src={aovOddStartStep.image} alt={aovOddStartStep.label} className="w-full h-full object-contain" />
              </div>
              <div className="min-w-0">
                <span className="text-[10px] uppercase font-bold text-cyan-400 tracking-wider block">
                  Bậc & Đoàn Hiện Tại Bạn Đang Chọn:
                </span>
                <div className="text-sm sm:text-base font-black text-white flex items-center gap-2 flex-wrap">
                  <span>{renderWithStarIcon(aovOddStartStep.label, 13)}</span>
                  <span className="text-xs font-extrabold px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-300 border border-amber-500/40 font-mono flex items-center gap-1">
                    <span>{aovOddCurrentStarsInDiv} / {aovOddStartStep.starsPerDivision || 5}</span>
                    <StarIcon size={12} />
                  </span>
                </div>
              </div>
            </div>

            <div className="hidden sm:flex flex-col items-end shrink-0">
              <span className="text-[10px] text-zinc-400 font-medium">Phân khúc:</span>
              <span className="text-xs font-black text-cyan-300">
                {renderWithStarIcon(selectedPointTierObj.label, 12)}
              </span>
            </div>
          </div>

          {/* 1A. Nếu phân khúc có nhiều bậc (Đồng -> Bạch Kim), hiển thị hàng chọn Bậc rõ ràng */}
          {aovOddTiersInSegment.length > 1 && (
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-zinc-300 flex items-center justify-between">
                <span>1A. Chọn Bậc Rank Hiện Tại:</span>
                <span className="text-[11px] text-zinc-500">Đồng, Bạc, Vàng hoặc Bạch Kim</span>
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {aovOddTiersInSegment.map((t) => {
                  const isCurrentTier = aovOddStartStep.tier === t.tier;
                  return (
                    <button
                      key={t.tier}
                      type="button"
                      onClick={() => {
                        const tierSteps = aovOddAvailableSteps.filter((s) => s.tier === t.tier);
                        if (tierSteps.length > 0) {
                          const targetStep = tierSteps[Math.floor(tierSteps.length / 2)] || tierSteps[0];
                          setAovOddStartStepId(targetStep.id);
                          const maxS = targetStep.starsPerDivision || 5;
                          if (aovOddCurrentStarsInDiv > maxS) setAovOddCurrentStarsInDiv(maxS);
                        }
                      }}
                      className={`p-2.5 rounded-xl border flex items-center gap-2.5 transition-all cursor-pointer ${
                        isCurrentTier
                          ? 'bg-cyan-500/20 border-cyan-400 ring-1 ring-cyan-400/50 shadow-sm text-cyan-200'
                          : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:border-zinc-700 hover:text-white'
                      }`}
                    >
                      <img src={t.image} alt={t.name} className="w-6 h-6 object-contain shrink-0" />
                      <div className="min-w-0 text-left">
                        <span className="text-xs font-black block truncate">{t.name}</span>
                      </div>
                      {isCurrentTier && <Check size={14} className="text-cyan-400 ml-auto shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* 1B. Chọn Đoàn (Division: V -> I) - Hiển thị to rõ, không bao giờ bị cắt chữ */}
          <div className="space-y-2">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
              <label className="text-xs font-bold text-zinc-300 flex items-center gap-1">
                <span>{aovOddTiersInSegment.length > 1 ? '1B.' : '1.'} Chọn Đoàn Rank Hiện Tại:</span>
                <span className="text-rose-500 font-bold">*</span>
              </label>
              <div className="text-[11px] text-zinc-400 self-start sm:self-auto">
                Đang chọn: <strong className="text-cyan-300 font-bold">{aovOddStartStep.label}</strong>
              </div>
            </div>

            <div
              className={`grid ${
                aovOddDivisionsForCurrentTier.length === 3
                  ? 'grid-cols-3'
                  : aovOddDivisionsForCurrentTier.length === 4
                  ? 'grid-cols-4'
                  : 'grid-cols-5'
              } gap-1.5 sm:gap-3`}
            >
              {aovOddDivisionsForCurrentTier.map((step) => {
                const isCurrentStep = aovOddStartStep.id === step.id;
                return (
                  <button
                    key={step.id}
                    type="button"
                    onClick={() => {
                      setAovOddStartStepId(step.id);
                      const maxS = step.starsPerDivision || 5;
                      if (aovOddCurrentStarsInDiv > maxS) setAovOddCurrentStarsInDiv(maxS);
                    }}
                    className={`p-1.5 sm:p-2.5 rounded-xl sm:rounded-2xl border flex flex-col items-center justify-center text-center transition-all cursor-pointer relative overflow-hidden ${
                      isCurrentStep
                        ? 'bg-gradient-to-b from-cyan-500/25 to-cyan-950/40 border-cyan-400 ring-2 ring-cyan-400/50 shadow-[0_0_20px_rgba(6,182,212,0.25)] scale-[1.02]'
                        : 'bg-zinc-900/90 border-zinc-800 hover:border-zinc-700 hover:bg-zinc-800/80 text-zinc-400 hover:text-white'
                    }`}
                  >
                    {/* Icon Rank */}
                    <div className="w-7 h-7 sm:w-10 sm:h-10 mb-1 flex items-center justify-center">
                      <img
                        src={step.image}
                        alt={step.label}
                        className="w-full h-full object-contain drop-shadow"
                      />
                    </div>

                    {/* Tên Đoàn: Trên mobile hiển thị gọn gàng, không bao giờ tràn/chèn chữ */}
                    <div className="flex flex-col items-center leading-tight">
                      <span className="text-[9px] text-zinc-400 font-bold uppercase tracking-wider block sm:hidden">
                        Đoàn
                      </span>
                      <span
                        className={`text-xs sm:text-sm font-black whitespace-nowrap uppercase tracking-tight ${
                          isCurrentStep ? 'text-white' : 'text-zinc-200'
                        }`}
                      >
                        <span className="hidden sm:inline">Đoàn </span>
                        {step.division}
                      </span>
                    </div>

                    {/* Số sao mỗi đoàn */}
                    <span className="text-[9px] sm:text-[10px] text-zinc-500 sm:text-zinc-400 whitespace-nowrap mt-0.5 font-medium">
                      {step.starsPerDivision || 5} sao
                    </span>

                    {isCurrentStep && (
                      <div className="absolute top-1 right-1 w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-full bg-cyan-400 text-black flex items-center justify-center shadow-md">
                        <Check size={9} strokeWidth={3} className="sm:hidden" />
                        <Check size={10} strokeWidth={3} className="hidden sm:block" />
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Số sao hiện đang có trong đoàn */}
          <div className="space-y-2">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
              <label className="text-xs font-bold text-zinc-300 flex items-center gap-1.5 flex-wrap">
                <span>2. Số sao hiện đang có trong đoàn:</span>
                <span className="text-cyan-300 font-semibold text-[11px]">({aovOddStartStep.label})</span>
              </label>
              <div className="inline-flex items-center gap-1 text-[11px] text-amber-300 font-bold font-mono px-2 py-0.5 rounded-md bg-amber-500/10 border border-amber-500/30 whitespace-nowrap self-start sm:self-auto">
                <span>{aovOddCurrentStarsInDiv} / {aovOddStartStep.starsPerDivision || 5}</span>
                <StarIcon size={11} className="text-amber-400" />
              </div>
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5 sm:gap-2">
              {Array.from({ length: (aovOddStartStep.starsPerDivision || 5) + 1 }).map((_, starNum) => {
                const isSelected = aovOddCurrentStarsInDiv === starNum;
                return (
                  <button
                    key={starNum}
                    type="button"
                    onClick={() => setAovOddCurrentStarsInDiv(starNum)}
                    className={`py-2 px-1.5 sm:py-2.5 rounded-xl border text-xs font-extrabold transition-all cursor-pointer flex items-center justify-center gap-1 sm:gap-1.5 ${
                      isSelected
                        ? 'bg-amber-500/20 border-amber-400 text-amber-300 ring-1 ring-amber-400/40 shadow-sm'
                        : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:border-zinc-700 hover:text-white'
                    }`}
                  >
                    <StarIcon size={12} className={isSelected ? 'text-amber-400' : 'opacity-40 grayscale'} />
                    <span className="whitespace-nowrap">{starNum} sao</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. Số lượng sao muốn cày thêm */}
          <div className="space-y-2">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
              <label className="text-xs font-bold text-zinc-300">
                3. Số lượng sao muốn cày thêm:
              </label>
              <div className="text-[11px] text-cyan-300 font-mono font-bold whitespace-nowrap self-start sm:self-auto px-2 py-0.5 rounded-md bg-cyan-500/10 border border-cyan-500/20">
                Đơn giá: <strong className="text-white">{segmentRate.toLocaleString('vi-VN')}</strong> đ/Sao
              </div>
            </div>
            <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
              <div className="flex items-center justify-between sm:justify-start gap-1 bg-zinc-900 border border-zinc-800 rounded-xl p-1 w-full sm:w-auto shrink-0">
                <button
                  type="button"
                  onClick={() => setAovOddStarsToAdd((s) => Math.max(1, (s || 1) - 1))}
                  className="w-8 h-8 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-white font-bold flex items-center justify-center cursor-pointer transition-colors"
                  title="Giảm 1 sao"
                >
                  -
                </button>
                <div className="relative flex items-center justify-center px-1">
                  <span className="text-cyan-400 font-mono font-black text-sm select-none pl-1.5">+</span>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={aovOddStarsToAdd || ''}
                    onChange={(e) => {
                      const raw = e.target.value;
                      if (raw === '') {
                        setAovOddStarsToAdd(0);
                        return;
                      }
                      const val = parseInt(raw, 10);
                      if (!isNaN(val)) {
                        setAovOddStarsToAdd(Math.min(100, Math.max(1, val)));
                      }
                    }}
                    onBlur={() => {
                      if (!aovOddStarsToAdd || aovOddStarsToAdd < 1) {
                        setAovOddStarsToAdd(1);
                      }
                    }}
                    className="w-14 sm:w-16 py-1 px-1 bg-transparent text-center text-base font-black font-mono text-cyan-400 focus:outline-none focus:bg-zinc-800/80 rounded-lg transition-colors [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                    placeholder="1"
                    title="Nhập số sao (1 - 100)"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setAovOddStarsToAdd((s) => Math.min(100, (s || 0) + 1))}
                  className="w-8 h-8 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-white font-bold flex items-center justify-center cursor-pointer transition-colors"
                  title="Tăng 1 sao (tối đa 100)"
                >
                  +
                </button>
              </div>

              <div className="grid grid-cols-6 sm:flex sm:flex-wrap gap-1.5 w-full sm:w-auto">
                {[1, 2, 3, 5, 10, 20].map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => setAovOddStarsToAdd(num)}
                    className={`py-2 px-1 sm:px-2.5 rounded-xl border text-xs font-bold transition-all cursor-pointer text-center whitespace-nowrap ${
                      aovOddStarsToAdd === num
                        ? 'bg-cyan-500/25 border-cyan-400 text-cyan-300 shadow-sm'
                        : 'bg-zinc-900/80 border-zinc-800 text-zinc-400 hover:border-zinc-700 hover:text-white'
                    }`}
                  >
                    +{num} <span className="hidden sm:inline">Sao</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* 4. Live Preview Rank Đích */}
          {aovOddTargetRank && (
            <div className="p-3.5 rounded-xl bg-gradient-to-r from-zinc-900/90 via-zinc-900/70 to-zinc-900/90 border border-emerald-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-black/50 border border-white/10 p-1 flex items-center justify-center shrink-0">
                  <img src={aovOddStartStep.image} alt={`Rank xuất phát ${aovOddStartStep.label}`} className="w-full h-full object-contain" />
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-zinc-500 block">Xuất phát</span>
                  <span className="text-xs sm:text-sm font-extrabold text-white flex items-center gap-1">
                    <span>{aovOddStartStep.label}</span>
                    <span className="text-amber-300 font-mono">({aovOddCurrentStarsInDiv}</span>
                    <StarIcon size={12} />
                    <span className="text-amber-300 font-mono">)</span>
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 self-center sm:self-auto text-emerald-400">
                <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-xs font-black font-mono">
                  <span>+{aovOddStarsToAdd} Sao</span>
                  <ArrowRight size={13} />
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-black/50 border border-emerald-500/40 p-1 flex items-center justify-center shrink-0 shadow-[0_0_15px_rgba(16,185,129,0.15)]">
                  <img src={aovOddTargetRank.targetImage} alt={`Rank mục tiêu ${aovOddTargetRank.targetStepLabel}`} className="w-full h-full object-contain" />
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-emerald-400 block">Dự kiến đạt được</span>
                  <span className="text-xs sm:text-sm font-extrabold text-emerald-300">
                    {aovOddTargetRank.targetStepLabel}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Chi tiết lũy tiến nếu cày sao lẻ vượt mốc rank */}
          {aovStarCalc && aovStarCalc.breakdown.length > 1 && (
            <div className="p-3.5 rounded-xl bg-zinc-900/90 border border-cyan-500/30 space-y-2">
              <div className="flex items-center justify-between text-[11px] font-bold">
                <span className="text-cyan-400 uppercase tracking-wider flex items-center gap-1.5">
                  <Sparkles size={13} />
                  <span>Chi tiết tính lũy tiến vượt mốc Rank</span>
                </span>
                <span className="text-zinc-400 font-mono whitespace-nowrap shrink-0">
                  TB {aovStarCalc.effectiveUnitPrice.toLocaleString('vi-VN')} đ/sao
                </span>
              </div>
              <div className="space-y-1.5">
                {aovStarCalc.breakdown.map((seg: any) => (
                  <div
                    key={seg.tierId}
                    className="flex items-center justify-between gap-2 text-xs py-1 border-b border-zinc-800/70 last:border-0"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <img
                        src={seg.image}
                        alt={seg.label}
                        className="w-5 h-5 object-contain shrink-0"
                      />
                      <span className="text-zinc-300 truncate font-semibold">
                        {seg.label}
                      </span>
                    </div>
                    <div className="font-mono text-white font-bold whitespace-nowrap flex items-center gap-1">
                      <span>{seg.stars}</span>
                      <StarIcon size={12} />
                      <span>× {seg.ratePerStar.toLocaleString('vi-VN')}đ =</span>
                      <span className="text-cyan-400">{seg.subtotal.toLocaleString('vi-VN')}đ</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        /* TRƯỜNG HỢP B: CAO THỦ+ LIÊN QUÂN HOẶC CÁC TỰA GAME KHÁC (DUAL INPUTS) */
        <div className="p-3 sm:p-5 rounded-2xl bg-zinc-950/80 border border-zinc-800/90 shadow-xl space-y-4 animate-in fade-in duration-200">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-1">
            <div className="min-w-0">
              <span className="text-xs sm:text-sm font-bold text-white flex items-center gap-2">
                <Target size={16} className="text-amber-400 shrink-0" />
                <span>
                  {isAov
                    ? 'Thiết Lập Mốc Sao Cao Thủ+ (Tự Động Tính Lũy Tiến)'
                    : `Thiết Lập Điểm ${pointUnit} (Hiện Tại → Mong Muốn)`}
                </span>
                <span className="text-red-500">*</span>
              </span>
              <p className="text-[11px] sm:text-xs text-zinc-400 mt-0.5">
                {isAov
                  ? renderWithStarIcon(
                      'Nhập số sao hiện tại và mục tiêu (0★ → 99★+). Nếu vượt ngưỡng Đại Cao Thủ (20★), Chiến Tướng (50★) hoặc Chiến Thần (75★), hệ thống tự tính đúng đơn giá từng mốc.',
                      12
                    )
                  : 'Nhập số điểm thực tế hiện tại và mốc điểm bạn muốn đạt. Hệ thống sẽ tính số điểm chênh lệch cần cày.'}
              </p>
            </div>

            <div className="flex items-center gap-1.5 self-start sm:self-auto px-3.5 py-2 rounded-xl bg-amber-500/10 border border-amber-500/30 shrink-0 whitespace-nowrap">
              <span className="text-xs text-amber-300/80 font-medium whitespace-nowrap">Cần cày:</span>
              <span className="text-base sm:text-lg font-black font-mono text-amber-400 leading-none flex items-center gap-1 whitespace-nowrap">
                <span>+{gainedPoints}</span>
                {isAov ? <StarIcon size={15} className="shrink-0" /> : <span>{pointUnit}</span>}
              </span>
            </div>
          </div>

          {/* Preview Huy hiệu Rank Cao Thủ -> Chiến Tướng -> Huyền Thoại theo số sao */}
          {isAov && isSelectedAovHighStar && (() => {
            const startInfo = getAovHighRankByStars(currentPoints);
            const targetInfo = getAovHighRankByStars(desiredPoints);
            return (
              <div className="p-3 rounded-xl bg-zinc-900/80 border border-amber-500/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-xl bg-black/50 border border-white/10 p-1 flex items-center justify-center shrink-0">
                    <img src={startInfo.image} alt={startInfo.label} className="w-full h-full object-contain" />
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-zinc-500 block">Xuất phát</span>
                    <span className="text-xs sm:text-sm font-extrabold text-white">{startInfo.label}</span>
                  </div>
                </div>
                <ArrowRight size={16} className="text-amber-400 hidden sm:block shrink-0" />
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-xl bg-black/50 border border-emerald-500/30 p-1 flex items-center justify-center shrink-0">
                    <img src={targetInfo.image} alt={targetInfo.label} className="w-full h-full object-contain" />
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-emerald-400 block">Mục tiêu đạt được</span>
                    <span className="text-xs sm:text-sm font-extrabold text-emerald-300">{targetInfo.label}</span>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* Badge hiển thị Khoảng RR hợp lệ cho Valorant */}
          {isValorant && activePointRange && (
            <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-cyan-950/25 border border-cyan-500/25 text-[11px]">
              <div className="flex items-center gap-2 text-cyan-300 font-semibold">
                <Trophy size={13} className="text-amber-400 shrink-0" />
                <span>
                  Khoảng RR phân khúc <strong className="text-white">{selectedPointTierObj.label}</strong>:{' '}
                  <strong className="font-mono text-cyan-200">
                    {activePointRange.min.toLocaleString('vi-VN')} – {activePointRange.max.toLocaleString('vi-VN')} RR
                  </strong>
                </span>
              </div>
              {selectedPointSegment === 'immortal3_radiant' && valorantLeaderboardSource === 'live' && (
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-amber-500/10 text-amber-300 border border-amber-500/30">
                  Mốc Top 1 BXH{valorantTop1Player ? ` (${valorantTop1Player})` : ''}: {valorantMaxRR.toLocaleString('vi-VN')} RR
                </span>
              )}
            </div>
          )}

          {/* Dual Inputs Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* 1. Điểm Hiện Tại */}
            <div className="p-3.5 sm:p-4 rounded-xl bg-zinc-900/90 border border-zinc-800/90 hover:border-zinc-700/80 transition-all space-y-2.5">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                  {isAov ? 'Số Sao Hiện Tại' : `Điểm ${pointUnit} Hiện Tại`}
                </label>
                {isCurrentPointLocked ? (
                  <span className="inline-flex items-center gap-1 text-[10px] text-cyan-400 font-semibold whitespace-nowrap shrink-0">
                    <Lock size={10} className="shrink-0" />
                    <span className="sm:hidden">Khóa Riot</span>
                    <span className="hidden sm:inline">Đã khóa theo Riot</span>
                  </span>
                ) : (
                  <span className="text-[10px] text-zinc-500 font-mono whitespace-nowrap shrink-0">Bắt đầu từ</span>
                )}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={isCurrentPointLocked}
                  onClick={() => {
                    if (isRiotGame && !checkedAccount) {
                      toast.info(`Vui lòng kiểm tra thông tin tài khoản Riot ở ô bắt buộc trên để nhận diện Điểm ${pointUnit} chính xác!`);
                      const el = document.getElementById('riot-account-check-box');
                      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                      return;
                    }
                    setCurrentPoints((p) => Math.max(minAllowedRange, p - (isAov ? 1 : 10)));
                  }}
                  className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-zinc-800/90 hover:bg-zinc-700 active:scale-95 text-zinc-200 hover:text-white font-bold text-base flex items-center justify-center shrink-0 border border-white/5 transition-all select-none ${
                    isCurrentPointLocked ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'
                  }`}
                >
                  -
                </button>
                <div className="flex-1 relative flex items-center">
                  <input
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    readOnly={isCurrentPointLocked}
                    value={currentPoints === 0 ? '' : currentPoints}
                    placeholder="0"
                    onClick={() => {
                      if (isRiotGame && !checkedAccount) {
                        toast.info(`Vui lòng kiểm tra thông tin tài khoản Riot ở ô bắt buộc trên để nhận diện Điểm ${pointUnit} chính xác!`);
                        const el = document.getElementById('riot-account-check-box');
                        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                      }
                    }}
                    onChange={(e) => {
                      if (isCurrentPointLocked) return;
                      const clean = e.target.value.replace(/\D/g, '').replace(/^0+/, '');
                      if (!clean) {
                        setCurrentPoints(0);
                        return;
                      }
                      const val = parseInt(clean, 10);
                      const nextVal = isNaN(val) ? 0 : Math.max(0, val);
                      setCurrentPoints(maxAllowedDesired !== null ? Math.min(nextVal, maxAllowedDesired) : nextVal);
                    }}
                    className={`w-full h-9 sm:h-10 bg-zinc-950 border rounded-xl pl-3 pr-10 text-center text-base sm:text-lg font-black font-mono text-white outline-none focus:ring-2 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none transition-all ${
                      isCurrentPointLocked
                        ? 'border-cyan-500/40 bg-zinc-900/60 cursor-not-allowed text-cyan-300'
                        : currentPoints > desiredPoints
                        ? 'border-rose-500 focus:border-rose-500 focus:ring-rose-500/20'
                        : 'border-zinc-700/80 focus:border-cyan-500 focus:ring-cyan-500/20'
                    }`}
                  />
                  <span className="text-xs text-zinc-500 font-bold font-mono absolute right-3 pointer-events-none select-none uppercase">
                    {pointUnit}
                  </span>
                </div>
                <button
                  type="button"
                  disabled={isCurrentPointLocked}
                  onClick={() => {
                    if (isRiotGame && !checkedAccount) {
                      toast.info(`Vui lòng kiểm tra thông tin tài khoản Riot ở ô bắt buộc trên để nhận diện Điểm ${pointUnit} chính xác!`);
                      const el = document.getElementById('riot-account-check-box');
                      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                      return;
                    }
                    setCurrentPoints((p) => {
                      const next = p + (isAov ? 1 : 10);
                      return maxAllowedDesired !== null ? Math.min(maxAllowedDesired, next) : Math.max(0, next);
                    });
                  }}
                  className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-zinc-800/90 hover:bg-zinc-700 active:scale-95 text-zinc-200 hover:text-white font-bold text-base flex items-center justify-center shrink-0 border border-white/5 transition-all select-none ${
                    isCurrentPointLocked ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'
                  }`}
                >
                  +
                </button>
              </div>
            </div>

            {/* 2. Điểm Mong Muốn */}
            <div className="p-3.5 sm:p-4 rounded-xl bg-zinc-900/90 border border-zinc-800/90 hover:border-zinc-700/80 transition-all space-y-2.5">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">
                  {isAov ? 'Số Sao Mong Muốn' : `Điểm ${pointUnit} Mong Muốn`}
                </label>
                <span className="text-[10px] text-zinc-500 font-mono">
                  {maxAllowedDesired !== null ? `Tối đa ${maxAllowedDesired.toLocaleString('vi-VN')} ${pointUnit}` : 'Mục tiêu'}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setDesiredPoints((p) => {
                      const floor = isValorant ? Math.max(minAllowedRange, currentPoints + 1) : 0;
                      return Math.max(floor, p - (isAov ? 1 : 10));
                    })
                  }
                  className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-zinc-800/90 hover:bg-zinc-700 active:scale-95 text-zinc-200 hover:text-white font-bold text-base flex items-center justify-center shrink-0 border border-white/5 transition-all select-none cursor-pointer"
                >
                  -
                </button>
                <div className="flex-1 relative flex items-center">
                  <input
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    value={desiredPoints === 0 ? '' : desiredPoints}
                    placeholder="0"
                    onChange={(e) => {
                      const clean = e.target.value.replace(/\D/g, '').replace(/^0+/, '');
                      if (!clean) {
                        setDesiredPoints(0);
                        return;
                      }
                      const val = parseInt(clean, 10);
                      if (isNaN(val)) {
                        setDesiredPoints(0);
                        return;
                      }
                      if (maxAllowedDesired !== null && val > maxAllowedDesired) {
                        setDesiredPoints(maxAllowedDesired);
                        toast.info(`Phân khúc ${selectedPointTierObj.label} giới hạn tối đa ${maxAllowedDesired.toLocaleString('vi-VN')} ${pointUnit}.`);
                        return;
                      }
                      setDesiredPoints(Math.max(0, val));
                    }}
                    className={`w-full h-9 sm:h-10 bg-zinc-950 border rounded-xl pl-3 pr-10 text-center text-base sm:text-lg font-black font-mono text-emerald-400 outline-none focus:ring-2 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none transition-all ${
                      desiredPoints < currentPoints || isExceedingMaxRange
                        ? 'border-rose-500 focus:border-rose-500 focus:ring-rose-500/20'
                        : 'border-zinc-700/80 focus:border-emerald-500 focus:ring-emerald-500/20'
                    }`}
                  />
                  <span className="text-xs text-zinc-500 font-bold font-mono absolute right-3 pointer-events-none select-none uppercase">
                    {pointUnit}
                  </span>
                </div>
                <button
                  type="button"
                  disabled={maxAllowedDesired !== null && desiredPoints >= maxAllowedDesired}
                  onClick={() =>
                    setDesiredPoints((p) => {
                      const next = Math.max(0, p + (isAov ? 1 : 10));
                      return maxAllowedDesired !== null ? Math.min(maxAllowedDesired, next) : next;
                    })
                  }
                  className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-zinc-800/90 hover:bg-zinc-700 active:scale-95 text-zinc-200 hover:text-white font-bold text-base flex items-center justify-center shrink-0 border border-white/5 transition-all select-none ${
                    maxAllowedDesired !== null && desiredPoints >= maxAllowedDesired
                      ? 'opacity-40 cursor-not-allowed'
                      : 'cursor-pointer'
                  }`}
                >
                  +
                </button>
              </div>
            </div>
          </div>

          {/* Cảnh báo validate */}
          {(desiredPoints <= currentPoints || isExceedingMaxRange) && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
              <AlertCircle size={15} className="text-rose-400 shrink-0" />
              <span>
                {isExceedingMaxRange && maxAllowedDesired !== null
                  ? `Điểm ${pointUnit} mong muốn vượt quá giới hạn phân khúc ${selectedPointTierObj.label} (tối đa ${maxAllowedDesired.toLocaleString('vi-VN')} ${pointUnit}).`
                  : desiredPoints < currentPoints
                    ? `${isAov ? 'Số sao mong muốn' : 'Điểm mong muốn'} không được nhỏ hơn ${isAov ? 'số sao hiện tại' : 'điểm hiện tại'} (${isAov ? 'Số sao hiện tại' : 'Điểm hiện tại'} không được lớn hơn ${isAov ? 'số sao mong muốn' : 'điểm mong muốn'}).`
                    : `${isAov ? 'Số sao mong muốn' : 'Điểm mong muốn'} phải lớn hơn ${isAov ? 'số sao hiện tại' : 'điểm hiện tại'} ít nhất 1 ${pointUnit}.`}
              </span>
            </div>
          )}

          {/* Bảng phân tích lũy tiến theo mốc sao Liên Quân */}
          {isAov && aovStarCalc && aovStarCalc.breakdown.length > 0 && (
            <div className="p-3.5 rounded-xl bg-zinc-900/80 border border-cyan-500/20 space-y-2">
              <div className="flex items-center justify-between text-[11px] font-bold">
                <span className="text-cyan-400 uppercase tracking-wider">
                  {aovStarCalc.isProgressive
                    ? 'Chi tiết tính lũy tiến theo từng mốc sao'
                    : 'Chi tiết tạm tính theo sao'}
                </span>
                <span className="text-zinc-400 font-mono whitespace-nowrap shrink-0">
                  TB {aovStarCalc.effectiveUnitPrice.toLocaleString('vi-VN')} đ/sao
                </span>
              </div>
              <div className="space-y-1.5">
                {aovStarCalc.breakdown.map((seg: any) => (
                  <div
                    key={seg.tierId}
                    className="flex items-center justify-between gap-2 text-xs py-1 border-b border-zinc-800/70 last:border-0"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <img
                        src={seg.image}
                        alt={seg.label}
                        className="w-5 h-5 object-contain shrink-0"
                      />
                      <span className="text-zinc-300 truncate">
                        {seg.label}
                        {typeof seg.fromStar === 'number' && typeof seg.toStar === 'number'
                          ? ` (${seg.fromStar} → ${seg.toStar} sao)`
                          : ''}
                      </span>
                    </div>
                    <div className="font-mono text-white font-bold whitespace-nowrap flex items-center gap-1">
                      <span>{seg.stars}</span>
                      <StarIcon size={12} />
                      <span>× {seg.ratePerStar.toLocaleString('vi-VN')}đ =</span>
                      <span className="text-cyan-400">{seg.subtotal.toLocaleString('vi-VN')}đ</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default PointAndStarBoostSection;
