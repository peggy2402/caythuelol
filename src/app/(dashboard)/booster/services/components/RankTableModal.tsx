// src/app/(dashboard)/booster/services/components/RankTableModal.tsx
'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { X, Sparkles, ArrowRight, RotateCcw, Check } from 'lucide-react';
import { GAMES_CATALOG } from '@/lib/games';
import { getRankSteps, getRankImage } from '@/lib/rank-calculator';
import {
  AOV_TIER_PACKAGES,
  distributeAovTierPackageToSteps,
  getAovTierPackageCurrentTotal,
} from '@/lib/aov';
import { GameLogo } from '@/components/GameLogo';
import { CustomService } from './servicesTypes';

interface RankTableModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeRankEditingServiceId: string | null;
  customServices: CustomService[];
  stepOverrides: Record<string, number>;
  activeGameCode: string;
  setCustomServices: React.Dispatch<React.SetStateAction<CustomService[]>>;
  setStepOverrides: React.Dispatch<React.SetStateAction<Record<string, number>>>;
  onResetToDefault: () => void;
  onSaveAndClose: () => void;
}

const getTierChipLabel = (label: string, tier: string) => {
  const cleaned = label
    .replace(/\s+(?:IV|III|II|I|V|\d+★?|\(\d+.*?\))$/i, '')
    .replace(/\s+\d+\s*★.*$/i, '')
    .trim();
  return cleaned || tier;
};

export const RankTableModal: React.FC<RankTableModalProps> = ({
  isOpen,
  onClose,
  activeRankEditingServiceId,
  customServices,
  stepOverrides,
  activeGameCode,
  setCustomServices,
  setStepOverrides,
  onResetToDefault,
  onSaveAndClose,
}) => {
  const [selectedTier, setSelectedTier] = useState<string>('ALL');

  const activeEditingService = activeRankEditingServiceId
    ? customServices.find((s) => s.id === activeRankEditingServiceId)
    : null;
  const modalGameCode = (activeEditingService?.gameCode || activeGameCode || 'LOL').toUpperCase();
  const currentRankSteps = useMemo(() => getRankSteps(modalGameCode), [modalGameCode]);
  const gameDef = GAMES_CATALOG.find((g) => g.id.toUpperCase() === modalGameCode);

  const activeOverrides = useMemo(
    () =>
      activeRankEditingServiceId
        ? customServices.find((s) => s.id === activeRankEditingServiceId)?.stepOverrides || {}
        : stepOverrides,
    [activeRankEditingServiceId, customServices, stepOverrides]
  );

  // Reset bộ lọc bậc rank khi mở modal hoặc đổi tựa game
  useEffect(() => {
    if (isOpen) {
      setSelectedTier('ALL');
    }
  }, [isOpen, modalGameCode]);

  // Đóng bằng ESC & khóa cuộn nền khi mở modal
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  const stepPairs = useMemo(
    () =>
      currentRankSteps.slice(0, -1).map((step, idx) => ({
        step,
        nextStep: currentRankSteps[idx + 1],
      })),
    [currentRankSteps]
  );

  const tierGroups = useMemo(() => {
    const map = new Map<
      string,
      { tier: string; label: string; image: string; count: number; customCount: number }
    >();
    stepPairs.forEach(({ step }) => {
      const key = step.tier || step.id;
      const isCustomized =
        typeof activeOverrides[step.id] === 'number' && activeOverrides[step.id] > 0;
      const existing = map.get(key);
      if (existing) {
        existing.count += 1;
        if (isCustomized) existing.customCount += 1;
      } else {
        map.set(key, {
          tier: key,
          label: getTierChipLabel(step.label, key),
          image: getRankImage(modalGameCode, step),
          count: 1,
          customCount: isCustomized ? 1 : 0,
        });
      }
    });
    return Array.from(map.values());
  }, [stepPairs, activeOverrides, modalGameCode]);

  const visibleStepPairs = useMemo(
    () =>
      selectedTier === 'ALL'
        ? stepPairs
        : stepPairs.filter(({ step }) => (step.tier || step.id) === selectedTier),
    [stepPairs, selectedTier]
  );

  const totalCustomCount = useMemo(
    () =>
      stepPairs.filter(
        ({ step }) => typeof activeOverrides[step.id] === 'number' && activeOverrides[step.id] > 0
      ).length,
    [stepPairs, activeOverrides]
  );

  if (!isOpen || typeof document === 'undefined') return null;

  const applyTierPackageChange = (pkg: (typeof AOV_TIER_PACKAGES)[number], val: number) => {
    if (activeRankEditingServiceId) {
      const updated = customServices.map((s) => {
        if (s.id === activeRankEditingServiceId) {
          return {
            ...s,
            stepOverrides: distributeAovTierPackageToSteps(pkg, val, s.stepOverrides || {}),
          };
        }
        return s;
      });
      setCustomServices(updated);
    } else {
      setStepOverrides((prev) => distributeAovTierPackageToSteps(pkg, val, prev));
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[90] flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-md p-0 sm:p-5 animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-label={`Bảng Giá Bậc Rank ${gameDef?.shortName || modalGameCode}`}
      onClick={onClose}
    >
      <div
        className="bg-[#0e1017] border-t sm:border border-white/10 rounded-t-3xl sm:rounded-3xl w-full sm:max-w-5xl max-h-[92dvh] sm:max-h-[min(860px,calc(100dvh-2.5rem))] flex flex-col shadow-[0_25px_80px_rgba(0,0,0,0.85)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile grabber bar */}
        <div className="sm:hidden flex justify-center pt-2.5 pb-1 bg-zinc-950/95 shrink-0">
          <span className="w-10 h-1 rounded-full bg-zinc-700/80" />
        </div>

        {/* Header */}
        <div className="px-4 sm:px-6 py-3 sm:py-4 border-b border-zinc-800/90 flex justify-between items-center gap-3 bg-zinc-950/95 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <GameLogo
              game={modalGameCode}
              size="md"
              className="border border-cyan-500/30 shadow-md shrink-0"
            />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                <h3 className="text-sm sm:text-lg font-extrabold text-white leading-tight truncate">
                  Bảng Giá Bậc Rank
                </h3>
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] sm:text-xs font-bold bg-cyan-500/10 border border-cyan-500/25 text-cyan-300 whitespace-nowrap shrink-0">
                  {currentRankSteps[0]?.label} → {currentRankSteps[currentRankSteps.length - 1]?.label}
                </span>
              </div>
              <p className="text-[11px] sm:text-xs text-zinc-400 mt-0.5 line-clamp-1 sm:line-clamp-none">
                {gameDef?.name || modalGameCode} · Để trống = dùng giá sàn mặc định.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng bảng giá"
            className="w-10 h-10 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-400 hover:text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div className="p-3.5 sm:p-6 overflow-y-auto custom-dark-scrollbar space-y-4 sm:space-y-5 flex-1">
          {/* CẤU HÌNH NHANH THEO BẬC LỚN CHO LIÊN QUÂN (AOV) */}
          {(modalGameCode === 'AOV' || modalGameCode === 'LIENQUAN') && (
            <div className="p-3.5 sm:p-5 rounded-2xl bg-gradient-to-br from-amber-950/25 via-zinc-950/90 to-zinc-950 border border-amber-500/30 space-y-3.5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <div className="text-xs sm:text-sm font-extrabold text-amber-300 uppercase tracking-wider flex items-center gap-2">
                    <Sparkles size={14} className="text-amber-400 shrink-0" />
                    <span>Cấu hình nhanh trọn từng bậc Liên Quân</span>
                  </div>
                  <p className="text-[11px] sm:text-xs text-zinc-400 mt-0.5 leading-relaxed">
                    Nhập giá trọn bậc — hệ thống tự chia đều cho từng đoàn bên dưới. Từ Cao Thủ trở lên tự do tùy chỉnh.
                  </p>
                </div>
                <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-300 w-fit shrink-0 whitespace-nowrap">
                  {AOV_TIER_PACKAGES.length} mốc bậc lớn
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-3">
                {AOV_TIER_PACKAGES.map((pkg) => {
                  const currentTotal = getAovTierPackageCurrentTotal(pkg, activeOverrides);
                  const hasCustom = pkg.stepIds.some(
                    (id) => typeof activeOverrides[id] === 'number' && activeOverrides[id] > 0
                  );
                  return (
                    <div
                      key={pkg.id}
                      className={`p-3 rounded-2xl border transition-all flex flex-col justify-between gap-2.5 ${
                        pkg.isHighRank
                          ? 'bg-purple-950/20 border-purple-500/30 hover:border-purple-400/50'
                          : 'bg-zinc-900/70 border-zinc-800 hover:border-amber-500/40'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <div className="flex items-center gap-1 bg-black/40 border border-white/5 rounded-xl px-1.5 py-1 shrink-0">
                            <img
                              src={pkg.fromImage}
                              alt={pkg.fromTier}
                              className="w-6 h-6 object-contain"
                            />
                            <ArrowRight size={11} className="text-zinc-500" />
                            <img
                              src={pkg.toImage}
                              alt={pkg.toTier}
                              className="w-6 h-6 object-contain"
                            />
                          </div>
                          <div className="min-w-0">
                            <div
                              className="text-xs font-extrabold text-white truncate"
                              title={pkg.label}
                            >
                              {pkg.shortLabel}
                            </div>
                            <div className="text-[10px] text-zinc-400 truncate mt-0.5">
                              {pkg.desc}
                            </div>
                          </div>
                        </div>
                        {pkg.isHighRank && (
                          <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-purple-500/15 text-purple-300 border border-purple-500/30 shrink-0 whitespace-nowrap">
                            Cao Thủ+
                          </span>
                        )}
                      </div>

                      <div className="relative">
                        <input
                          type="text"
                          inputMode="numeric"
                          pattern="[0-9]*"
                          placeholder={pkg.defaultTotalPrice.toLocaleString('vi-VN')}
                          value={hasCustom ? currentTotal : ''}
                          onChange={(e) => {
                            const clean = e.target.value.replace(/\D/g, '').replace(/^0+/, '');
                            const val = clean ? parseInt(clean, 10) : 0;
                            applyTierPackageChange(pkg, val);
                          }}
                          className={`w-full min-h-[42px] sm:min-h-[38px] bg-zinc-950 border rounded-xl pr-7 pl-3 py-2 text-base sm:text-sm font-mono font-extrabold text-right outline-none transition-colors ${
                            hasCustom
                              ? 'border-amber-400/70 text-amber-300 focus:border-amber-400'
                              : 'border-zinc-700/80 text-amber-300 placeholder:text-amber-300/60 focus:border-amber-400'
                          }`}
                        />
                        <span className="text-xs font-bold text-zinc-500 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none">
                          đ
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Bộ lọc nhanh theo bậc rank giúp mobile không phải kéo dài 28 bước */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-[11px] sm:text-xs font-extrabold uppercase tracking-wider text-zinc-300">
                  Tinh chỉnh từng nấc ({visibleStepPairs.length}/{stepPairs.length})
                </span>
                {totalCustomCount > 0 && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 whitespace-nowrap">
                    {totalCustomCount} đã sửa
                  </span>
                )}
              </div>
              <span className="text-[11px] text-zinc-500 hidden sm:inline">
                Để trống = dùng giá sàn mặc định
              </span>
            </div>

            {tierGroups.length > 2 && (
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 -mx-1 px-1">
                <button
                  type="button"
                  onClick={() => setSelectedTier('ALL')}
                  className={`inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-bold border transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                    selectedTier === 'ALL'
                      ? 'bg-cyan-500 text-black border-cyan-400 shadow-sm shadow-cyan-500/20'
                      : 'bg-zinc-900/90 text-zinc-300 border-zinc-800 hover:border-zinc-700 hover:text-white'
                  }`}
                >
                  <span>Tất cả</span>
                  <span
                    className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                      selectedTier === 'ALL' ? 'bg-black/20 text-black' : 'bg-zinc-800 text-zinc-400'
                    }`}
                  >
                    {stepPairs.length}
                  </span>
                </button>
                {tierGroups.map((group) => {
                  const isActive = selectedTier === group.tier;
                  return (
                    <button
                      key={group.tier}
                      type="button"
                      onClick={() => setSelectedTier(group.tier)}
                      className={`inline-flex items-center gap-1.5 min-h-[36px] px-2.5 py-1.5 rounded-xl text-xs font-bold border transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                        isActive
                          ? 'bg-cyan-500/15 text-cyan-200 border-cyan-400/70'
                          : 'bg-zinc-900/80 text-zinc-300 border-zinc-800 hover:border-zinc-700 hover:text-white'
                      }`}
                    >
                      <img
                        src={group.image}
                        alt={group.label}
                        className="w-4 h-4 object-contain shrink-0"
                      />
                      <span>{group.label}</span>
                      {group.customCount > 0 && (
                        <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Danh sách từng nấc rank: 2 dòng rõ ràng trên Mobile, 1 dòng gọn trên Tablet/PC */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {visibleStepPairs.map(({ step, nextStep }) => {
                const currentOverride = activeRankEditingServiceId
                  ? customServices.find((s) => s.id === activeRankEditingServiceId)?.stepOverrides?.[
                      step.id
                    ]
                  : stepOverrides[step.id];
                const stepImg = getRankImage(modalGameCode, step);
                const nextImg = getRankImage(modalGameCode, nextStep);

                return (
                  <div
                    key={step.id}
                    className={`p-3 sm:px-3.5 sm:py-2.5 rounded-2xl border flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 sm:gap-3 transition-colors ${
                      currentOverride
                        ? 'bg-cyan-950/15 border-cyan-500/40'
                        : 'bg-zinc-950/90 border-zinc-800/90 hover:border-zinc-700'
                    }`}
                  >
                    {/* Nhãn bước nhảy rank - hiển thị đầy đủ 100%, không cắt S... -> S... */}
                    <div className="flex items-center justify-between gap-2 min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 sm:gap-2 text-[13px] font-bold text-zinc-100 min-w-0 flex-wrap">
                        <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                          <img
                            src={stepImg}
                            alt={step.label}
                            className="w-6 h-6 sm:w-7 sm:h-7 object-contain shrink-0 drop-shadow"
                          />
                          <span>{step.label}</span>
                        </span>
                        <ArrowRight size={13} className="text-zinc-500 shrink-0" />
                        <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                          <img
                            src={nextImg}
                            alt={nextStep.label}
                            className="w-6 h-6 sm:w-7 sm:h-7 object-contain shrink-0 drop-shadow"
                          />
                          <span>{nextStep.label}</span>
                        </span>
                      </div>

                      {currentOverride ? (
                        <span className="sm:hidden text-[10px] font-bold px-2 py-0.5 rounded-md bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 whitespace-nowrap shrink-0">
                          Tùy chỉnh
                        </span>
                      ) : (
                        <span className="sm:hidden text-[10px] text-zinc-500 font-mono whitespace-nowrap shrink-0">
                          Sàn {step.stepPrice.toLocaleString('vi-VN')}đ
                        </span>
                      )}
                    </div>

                    {/* Ô nhập giá - full width trên mobile, gọn bên phải trên desktop, text-base tránh zoom iOS */}
                    <div className="relative w-full sm:w-36 shrink-0">
                      <input
                        type="text"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        placeholder={step.stepPrice.toLocaleString('vi-VN')}
                        value={currentOverride || ''}
                        onChange={(e) => {
                          const clean = e.target.value.replace(/\D/g, '').replace(/^0+/, '');
                          const val = clean ? parseInt(clean, 10) : 0;
                          if (activeRankEditingServiceId) {
                            const updated = customServices.map((s) => {
                              if (s.id === activeRankEditingServiceId) {
                                const steps = { ...(s.stepOverrides || {}) };
                                if (isNaN(val) || val <= 0) {
                                  delete steps[step.id];
                                } else {
                                  steps[step.id] = val;
                                }
                                return { ...s, stepOverrides: steps };
                              }
                              return s;
                            });
                            setCustomServices(updated);
                          } else {
                            setStepOverrides((prev) => {
                              const updated = { ...prev };
                              if (isNaN(val) || val <= 0) {
                                delete updated[step.id];
                              } else {
                                updated[step.id] = val;
                              }
                              return updated;
                            });
                          }
                        }}
                        className="w-full min-h-[42px] sm:min-h-[38px] bg-zinc-900 border border-zinc-700/90 rounded-xl pr-8 pl-3 py-2 sm:py-1.5 text-base sm:text-sm text-white placeholder:text-zinc-500 font-mono font-bold text-right tabular-nums outline-none focus:border-cyan-500 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                      />
                      <span className="text-xs font-bold text-zinc-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
                        đ
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Sticky Footer - không xuống dòng gãy chữ, hỗ trợ safe-area iOS */}
        <div className="px-4 sm:px-6 pt-3 pb-[max(0.875rem,env(safe-area-inset-bottom))] sm:py-4 bg-zinc-950/95 border-t border-zinc-800/90 flex items-center justify-between gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onResetToDefault}
            className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3 sm:px-4 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs font-bold text-zinc-300 hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <RotateCcw size={14} className="shrink-0" />
            <span className="sm:hidden">Giá sàn</span>
            <span className="hidden sm:inline">Đặt lại giá sàn mặc định</span>
          </button>
          <button
            type="button"
            onClick={onSaveAndClose}
            className="inline-flex items-center justify-center gap-1.5 flex-1 sm:flex-initial min-h-[44px] px-4 sm:px-6 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-black font-extrabold text-xs sm:text-sm shadow-lg shadow-cyan-500/20 transition-all active:scale-95 cursor-pointer whitespace-nowrap"
          >
            <Check size={16} className="shrink-0" />
            <span className="sm:hidden">Xong &amp; Lưu</span>
            <span className="hidden sm:inline">Xong &amp; Lưu Bảng Giá</span>
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};
