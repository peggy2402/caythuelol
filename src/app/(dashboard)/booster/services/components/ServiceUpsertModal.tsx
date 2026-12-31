// src/app/(dashboard)/booster/services/components/ServiceUpsertModal.tsx
'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  AlertTriangle,
  ArrowRight,
  ArrowLeft,
  Shield,
  ShieldCheck,
  Crown,
  Target,
  Swords,
  Users,
  Medal,
  Sparkles,
  Zap,
  Save,
  RotateCcw,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  GAMES_CATALOG,
  LOL_MASTERY_STEPS,
  LOL_PROMOTION_SERIES,
  getPlacementTiers,
} from '@/lib/games';
import { getRankSteps, getRankImage, getPointBoostTiers } from '@/lib/rank-calculator';
import { LOL_RANK_TRANSITIONS } from '@/lib/lolKeoRankTiers';
import {
  AOV_TIER_PACKAGES,
  distributeAovTierPackageToSteps,
  getAovTierPackageCurrentTotal,
  resolveAovStarRate,
} from '@/lib/aov';
import { renderWithStarIcon } from '@/app/services/[game]/[service]/components/StarIcon';
import { GameLogo } from '@/components/GameLogo';
import {
  slugifyServiceName,
  buildServiceCode,
  resolveCustomServiceConfig,
  isBuiltInDedicatedSlug,
} from '@/lib/service-slug';
import { CustomService } from './servicesTypes';

interface ServiceUpsertModalProps {
  isOpen: boolean;
  onClose: () => void;
  modalStep: 1 | 2;
  setModalStep: (step: 1 | 2) => void;
  editingServiceId: string | null;
  formData: CustomService;
  setFormData: React.Dispatch<React.SetStateAction<CustomService>>;
  activeGameCode: string;
  availableServiceTypes: Array<{
    serviceType?: string;
    slug?: string;
    name?: string;
  }>;
  customServices: CustomService[];
  placementQuickPrice: number;
  setPlacementQuickPrice: (price: number) => void;
  onGameChangeInModal: (gameCode: string) => void;
  onSelectTemplate: (type: string) => void;
  onProceedToStep2: (e: React.FormEvent) => void;
  onFinalSubmit: (e: React.FormEvent) => void;
  isServiceDuplicate: (
    candidate: Partial<CustomService>,
    serviceList: CustomService[],
    excludeId?: string | null
  ) => boolean;
}

const getTierChipLabel = (label: string, tier: string) => {
  const cleaned = label
    .replace(/\s+(?:IV|III|II|I|V|\d+★?|\(\d+.*?\))$/i, '')
    .replace(/\s+\d+\s*★.*$/i, '')
    .trim();
  return cleaned || tier;
};

const resolvePointTierImage = (
  tier: { id: string; label: string; image?: string },
  gameCode: string
): string | undefined => {
  if (tier.image) return tier.image;
  const code = gameCode.toUpperCase();
  const hay = `${tier.id} ${tier.label}`;
  if (code === 'VALORANT') {
    if (/radiant/i.test(hay) || /immortal\s*3/i.test(hay)) return '/images/valorant/Radiant_Rank.png';
    if (/immortal\s*2/i.test(hay)) return '/images/valorant/Immortal_2_Rank.png';
    if (/immortal\s*1/i.test(hay)) return '/images/valorant/Immortal_1_Rank.png';
    return '/images/valorant/Immortal_1_Rank.png';
  }
  if (/challenger|thách đấu/i.test(hay)) return '/images/ranks/challenger.png';
  if (/grandmaster|đại cao thủ/i.test(hay)) return '/images/ranks/grandmaster.png';
  if (/master|cao thủ/i.test(hay)) return '/images/ranks/master.png';
  if (/diamond|kim cương/i.test(hay)) return '/images/ranks/diamond.png';
  if (/emerald|lục bảo/i.test(hay)) return '/images/ranks/emerald.png';
  if (/platinum|bạch kim/i.test(hay)) return '/images/ranks/platinum.png';
  if (/gold|vàng/i.test(hay)) return '/images/ranks/gold.png';
  if (/silver|bạc/i.test(hay)) return '/images/ranks/silver.png';
  if (/bronze|đồng/i.test(hay)) return '/images/ranks/bronze.png';
  if (/iron|sắt/i.test(hay)) return '/images/ranks/iron.png';
  return undefined;
};

export const ServiceUpsertModal: React.FC<ServiceUpsertModalProps> = ({
  isOpen,
  onClose,
  modalStep,
  setModalStep,
  editingServiceId,
  formData,
  setFormData,
  activeGameCode,
  availableServiceTypes,
  customServices,
  placementQuickPrice,
  setPlacementQuickPrice,
  onGameChangeInModal,
  onSelectTemplate,
  onProceedToStep2,
  onFinalSubmit,
  isServiceDuplicate,
}) => {
  const [selectedRankTier, setSelectedRankTier] = useState<string>('ALL');

  const modalGameCode = (formData.gameCode || activeGameCode || 'LOL').toUpperCase();
  const isTemplateInList = availableServiceTypes.some(
    (t) => (t.serviceType || t.slug) === formData.serviceType
  );
  const isExtensibleCustom = ['keo-rank', 'slot-cam-acc', 'slot-cung', 'top-tuong', 'custom'].includes(
    (formData.serviceType || formData.slug || '').toLowerCase().trim()
  );
  const previewSlug =
    formData.serviceType === 'custom' || !isTemplateInList
      ? slugifyServiceName(formData.name || 'goi-tuy-chinh', 'custom')
      : formData.slug || formData.serviceType || 'custom';
  const previewCode = buildServiceCode(modalGameCode, previewSlug);
  const activeCustomConfig = resolveCustomServiceConfig({
    slug: previewSlug,
    serviceType: formData.serviceType,
    unitName: formData.unitName,
    pricingType: formData.pricingType,
    customConfig: formData.customConfig,
  });
  const modalGameDef = useMemo(
    () => GAMES_CATALOG.find((g) => g.id.toUpperCase() === modalGameCode),
    [modalGameCode]
  );

  // Reset bộ lọc bậc rank khi mở modal / chuyển bước / đổi game
  useEffect(() => {
    if (isOpen) {
      setSelectedRankTier('ALL');
    }
  }, [isOpen, modalStep, modalGameCode]);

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

  const currentRankSteps = useMemo(() => getRankSteps(modalGameCode), [modalGameCode]);
  const rankStepPairs = useMemo(
    () =>
      currentRankSteps.slice(0, -1).map((step, idx) => ({
        step,
        nextStep: currentRankSteps[idx + 1],
      })),
    [currentRankSteps]
  );

  const rankTierGroups = useMemo(() => {
    const map = new Map<
      string,
      { tier: string; label: string; image: string; count: number; customCount: number }
    >();
    const overrides = formData.stepOverrides || {};
    rankStepPairs.forEach(({ step }) => {
      const key = step.tier || step.id;
      const isCustomized = typeof overrides[step.id] === 'number' && overrides[step.id] > 0;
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
  }, [rankStepPairs, formData.stepOverrides, modalGameCode]);

  const visibleRankStepPairs = useMemo(
    () =>
      selectedRankTier === 'ALL'
        ? rankStepPairs
        : rankStepPairs.filter(({ step }) => (step.tier || step.id) === selectedRankTier),
    [rankStepPairs, selectedRankTier]
  );

  if (!isOpen || typeof document === 'undefined') return null;

  const isDuplicate = isServiceDuplicate(formData, customServices, editingServiceId);
  const isWideStep2 =
    modalStep === 2 &&
    ['rank-boost', 'net-wins', 'mastery', 'promotion', 'placements'].includes(
      formData.serviceType || ''
    );

  return createPortal(
    <div
      className="fixed inset-0 z-[90] flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-md p-0 sm:p-5 animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-label={editingServiceId ? 'Sửa Gói Dịch Vụ' : 'Thêm Dịch Vụ Mới'}
      onClick={onClose}
    >
      <div
        className={`bg-[#0e1017] border-t sm:border border-white/10 rounded-t-3xl sm:rounded-3xl w-full shadow-[0_25px_80px_rgba(0,0,0,0.85)] overflow-hidden flex flex-col max-h-[92dvh] sm:max-h-[min(860px,calc(100dvh-2.5rem))] transition-all duration-200 ${
          isWideStep2 ? 'sm:max-w-5xl' : 'sm:max-w-2xl'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile grabber bar */}
        <div className="sm:hidden flex justify-center pt-2.5 pb-1 bg-zinc-950/95 shrink-0">
          <span className="w-10 h-1 rounded-full bg-zinc-700/80" />
        </div>

        {/* Modal Header với GameLogo nhận diện trực quan */}
        <div className="px-4 sm:px-6 py-3 sm:py-4 border-b border-zinc-800/90 flex justify-between items-center gap-3 bg-zinc-950/95 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <GameLogo
              game={modalGameCode}
              size="sm"
              className="border border-cyan-500/30 shadow-md shrink-0"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-sm sm:text-lg font-extrabold text-white leading-tight truncate">
                  {editingServiceId ? 'Sửa Gói Dịch Vụ' : 'Thêm Dịch Vụ Mới'}
                </h3>
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] sm:text-xs font-black bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 font-mono whitespace-nowrap shrink-0">
                  Bước {modalStep}/2
                </span>
              </div>
              <p className="text-[11px] sm:text-xs text-zinc-400 mt-0.5 truncate">
                {modalGameDef?.shortName || modalGameCode} ·{' '}
                {modalStep === 1 ? 'Thông tin cơ bản' : 'Cấu hình bảng giá chi tiết'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng cửa sổ"
            className="w-10 h-10 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-400 hover:text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <X size={18} />
          </button>
        </div>

        {/* BƯỚC 1: CẤU HÌNH DỊCH VỤ CƠ BẢN */}
        {modalStep === 1 && (
          <form onSubmit={onProceedToStep2} className="flex-1 flex flex-col min-h-0 overflow-hidden">
            <div className="flex-1 overflow-y-auto custom-dark-scrollbar p-4 sm:p-6 space-y-4 sm:space-y-5 text-xs">
              {/* 1. Tựa Game áp dụng */}
              <div>
                <label className="text-zinc-300 font-bold uppercase block mb-1.5 text-[11px] sm:text-xs">
                  Tựa Game Áp Dụng
                </label>
                <div className="flex items-center gap-2.5">
                  <GameLogo
                    game={modalGameCode}
                    size="sm"
                    className="border border-white/10 shrink-0"
                  />
                  <select
                    value={formData.gameCode || activeGameCode}
                    onChange={(e) => onGameChangeInModal(e.target.value)}
                    className="flex-1 min-w-0 min-h-[44px] bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2.5 text-base sm:text-sm text-white font-bold outline-none focus:border-cyan-500 shadow-inner"
                  >
                    {GAMES_CATALOG.map((g) => (
                      <option key={g.id} value={g.id.toUpperCase()}>
                        {g.name} ({g.shortName})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* 2. Chọn loại hình dịch vụ */}
              <div>
                <label className="text-zinc-300 font-bold uppercase mb-1.5 flex flex-wrap items-center justify-between gap-1.5 text-[11px] sm:text-xs">
                  <span>Loại Hình Dịch Vụ</span>
                  {isDuplicate && (
                    <span className="text-[10px] sm:text-[11px] font-bold text-red-400 bg-red-500/10 border border-red-500/20 px-2 py-0.5 rounded-md whitespace-nowrap">
                      Đã tồn tại trong game này
                    </span>
                  )}
                </label>
                <select
                  value={isTemplateInList ? formData.serviceType || 'rank-boost' : 'custom'}
                  onChange={(e) => onSelectTemplate(e.target.value)}
                  className={`w-full min-h-[44px] bg-zinc-950 border rounded-xl px-3.5 py-2.5 text-base sm:text-sm text-white font-bold outline-none shadow-inner transition-colors ${
                    isDuplicate
                      ? 'border-red-500/70 focus:border-red-500 text-red-200'
                      : 'border-cyan-500/40 focus:border-cyan-400'
                  }`}
                >
                  <optgroup
                    label={`Danh mục chuẩn (${modalGameDef?.shortName || modalGameCode})`}
                  >
                    {availableServiceTypes.map((tpl) => {
                      const tplKey = (tpl.serviceType || tpl.slug || '').toLowerCase().trim();
                      const isConfigured = customServices.some((s) => {
                        if (editingServiceId && s.id === editingServiceId) return false;
                        const sGame = (s.gameCode || 'LOL').toUpperCase().trim();
                        if (sGame !== modalGameCode) return false;
                        const sType = (s.serviceType || s.slug || '').toLowerCase().trim();
                        return sType === tplKey;
                      });

                      return (
                        <option
                          key={tpl.serviceType || tpl.slug}
                          value={tpl.serviceType || tpl.slug}
                          disabled={isConfigured}
                          className={
                            isConfigured
                              ? 'text-zinc-500 bg-zinc-900/90 font-normal italic'
                              : 'text-white font-bold'
                          }
                        >
                          {tpl.name} {isConfigured ? '(Đã cấu hình)' : ''}
                        </option>
                      );
                    })}
                  </optgroup>
                </select>

                {isDuplicate && (
                  <div className="mt-2.5 p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-xs flex items-start gap-2.5 animate-in fade-in duration-200">
                    <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold text-red-200">
                        Dịch vụ này đã tồn tại trong {modalGameDef?.shortName || modalGameCode}!
                      </p>
                      <p className="text-zinc-400 text-[11px] mt-0.5 leading-relaxed">
                        Mỗi tựa game chỉ cấu hình 1 gói cho từng loại dịch vụ. Vui lòng chọn loại khác hoặc sửa gói đã có.
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* Tên Dịch Vụ (*) */}
              <div>
                <label className="text-zinc-300 font-bold uppercase block mb-1.5 text-[11px] sm:text-xs">
                  Tên Dịch Vụ <span className="text-red-500 font-black">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="VD: Kéo rank, Slot cứng, Top tướng..."
                  value={formData.name || ''}
                  onChange={(e) => {
                    const nextName = e.target.value;
                    const nextSlug =
                      formData.serviceType === 'custom' || !isTemplateInList
                        ? slugifyServiceName(nextName, 'custom')
                        : formData.slug;
                    setFormData({
                      ...formData,
                      name: nextName,
                      slug: nextSlug,
                      serviceCode: buildServiceCode(modalGameCode, nextSlug),
                    });
                  }}
                  className="w-full min-h-[44px] bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2.5 text-base sm:text-sm text-white font-semibold outline-none focus:border-cyan-500"
                />
                {isExtensibleCustom && (
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-zinc-400">
                    <span className="px-2 py-0.5 rounded-md bg-zinc-900 border border-zinc-800 font-mono text-cyan-300">
                      Mã: {previewCode}
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-zinc-900 border border-zinc-800 font-mono text-zinc-300 truncate max-w-full">
                      URL: /services/{modalGameCode.toLowerCase()}/{previewSlug}
                    </span>
                  </div>
                )}
              </div>

              {/* Mô Tả */}
              <div>
                <label className="text-zinc-300 font-bold uppercase block mb-1.5 text-[11px] sm:text-xs">
                  Mô Tả Gói Cày
                </label>
                <textarea
                  rows={3}
                  placeholder="Mô tả cam kết thời gian hoàn thành, chất lượng và hỗ trợ..."
                  value={formData.desc || ''}
                  onChange={(e) => setFormData({ ...formData, desc: e.target.value })}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2.5 text-base sm:text-sm text-white outline-none focus:border-cyan-500 resize-y"
                />
              </div>
            </div>

            {/* Sticky Footer Bước 1 */}
            <div className="shrink-0 px-4 sm:px-6 pt-3 pb-[max(0.875rem,env(safe-area-inset-bottom))] sm:py-4 bg-zinc-950/95 border-t border-zinc-800/90 flex items-center justify-between sm:justify-end gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[44px] px-4 sm:px-5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 font-bold text-xs sm:text-sm transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={isDuplicate}
                className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 min-h-[44px] px-5 sm:px-6 rounded-xl bg-cyan-500 hover:bg-cyan-400 disabled:opacity-40 disabled:cursor-not-allowed text-black font-extrabold text-xs sm:text-sm shadow-lg shadow-cyan-500/20 transition-all active:scale-95 cursor-pointer whitespace-nowrap"
              >
                <span className="sm:hidden">Tiếp: Cấu hình giá</span>
                <span className="hidden sm:inline">Tiếp tục: Cấu hình giá</span>
                <ArrowRight size={15} className="shrink-0" />
              </button>
            </div>
          </form>
        )}

        {/* BƯỚC 2: CẤU HÌNH GIÁ CHO TỪNG BẬC CỦA DỊCH VỤ */}
        {modalStep === 2 && (
          <form onSubmit={onFinalSubmit} className="flex-1 flex flex-col min-h-0 overflow-hidden">
            <div className="flex-1 overflow-y-auto custom-dark-scrollbar p-3.5 sm:p-6 space-y-4 sm:space-y-5 text-xs">
              {/* Thanh tóm tắt gói siêu gọn (không chiếm màn hình mobile, không cứng chữ AOV trên game khác) */}
              <div className="px-3.5 py-2.5 rounded-2xl bg-gradient-to-r from-cyan-950/30 via-zinc-950 to-zinc-950 border border-cyan-500/25 flex items-center justify-between gap-2.5">
                <div className="flex items-center gap-2.5 min-w-0">
                  <GameLogo game={modalGameCode} size="2xs" className="shrink-0" />
                  <span className="font-extrabold text-white text-xs sm:text-sm truncate">
                    {formData.name}
                  </span>
                </div>
                {formData.serviceType === 'rank-boost' ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-[10px] sm:text-xs font-bold shrink-0 whitespace-nowrap">
                    <ShieldCheck size={13} className="shrink-0" />
                    <span>100% Escrow</span>
                  </span>
                ) : (
                  <span className="px-2 py-0.5 rounded-full bg-zinc-900 border border-zinc-800 text-zinc-400 text-[10px] sm:text-xs font-bold shrink-0 whitespace-nowrap">
                    {modalGameDef?.shortName || modalGameCode}
                  </span>
                )}
              </div>

              {/* TRƯỜNG HỢP 1: CÀY RANK / ELO SIÊU TỐC */}
              {formData.serviceType === 'rank-boost' && (() => {
                const isAovModal = modalGameCode === 'AOV' || modalGameCode === 'LIENQUAN';

                return (
                  <div className="space-y-4 sm:space-y-5">
                    {isAovModal && (
                      <div className="p-3.5 sm:p-5 rounded-2xl bg-gradient-to-br from-amber-950/25 via-zinc-950/90 to-zinc-950 border border-amber-500/30 space-y-3.5">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <div>
                            <div className="text-xs sm:text-sm font-extrabold text-amber-300 uppercase tracking-wider flex items-center gap-2">
                              <Sparkles size={14} className="text-amber-400 shrink-0" />
                              <span>Cấu hình nhanh theo Bậc lớn (Liên Quân)</span>
                            </div>
                            <p className="text-[11px] sm:text-xs text-zinc-400 mt-0.5 leading-relaxed">
                              Nhập giá trọn bậc, hệ thống tự chia đều xuống từng đoàn bên dưới. Từ Cao Thủ trở lên tự do tùy chỉnh.
                            </p>
                          </div>
                          <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-300 w-fit shrink-0 whitespace-nowrap">
                            {AOV_TIER_PACKAGES.length} mốc bậc lớn
                          </span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-3">
                          {AOV_TIER_PACKAGES.map((pkg) => {
                            const currentTotal = getAovTierPackageCurrentTotal(
                              pkg,
                              formData.stepOverrides
                            );
                            const hasCustom = pkg.stepIds.some(
                              (id) =>
                                typeof formData.stepOverrides?.[id] === 'number' &&
                                (formData.stepOverrides?.[id] ?? 0) > 0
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
                                    pattern="[0-9.,]*"
                                    placeholder={pkg.defaultTotalPrice.toLocaleString('vi-VN')}
                                    value={hasCustom ? currentTotal : ''}
                                    onChange={(e) => {
                                      const clean = e.target.value
                                        .replace(/\D/g, '')
                                        .replace(/^0+/, '');
                                      const val = clean ? parseInt(clean, 10) : 0;
                                      setFormData((prev) => ({
                                        ...prev,
                                        stepOverrides: distributeAovTierPackageToSteps(
                                          pkg,
                                          val,
                                          prev.stepOverrides || {}
                                        ),
                                      }));
                                    }}
                                    className={`w-full min-h-[42px] sm:min-h-[38px] bg-zinc-950 border rounded-xl pr-7 pl-3 py-2 text-base sm:text-sm font-mono font-extrabold text-right tabular-nums outline-none transition-colors ${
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

                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label className="text-[11px] sm:text-sm text-zinc-200 font-extrabold uppercase tracking-wide flex items-center gap-2 min-w-0">
                          <GameLogo game={modalGameCode} size="2xs" className="shrink-0" />
                          <span className="truncate">
                            Bảng Giá ({currentRankSteps[0]?.label} →{' '}
                            {currentRankSteps[currentRankSteps.length - 1]?.label})
                          </span>
                        </label>
                        <button
                          type="button"
                          onClick={() => setFormData({ ...formData, stepOverrides: {} })}
                          className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-bold text-cyan-400 hover:text-cyan-300 px-2.5 py-1.5 rounded-lg bg-cyan-500/10 border border-cyan-500/25 hover:border-cyan-400/50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                        >
                          <RotateCcw size={12} />
                          <span>Giá sàn mặc định</span>
                        </button>
                      </div>

                      {/* Thanh lọc nhanh theo bậc rank */}
                      {rankTierGroups.length > 2 && (
                        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 -mx-1 px-1">
                          <button
                            type="button"
                            onClick={() => setSelectedRankTier('ALL')}
                            className={`inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-bold border transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                              selectedRankTier === 'ALL'
                                ? 'bg-cyan-500 text-black border-cyan-400'
                                : 'bg-zinc-900/90 text-zinc-300 border-zinc-800 hover:border-zinc-700 hover:text-white'
                            }`}
                          >
                            <span>Tất cả</span>
                            <span
                              className={`text-[10px] px-1.5 rounded-full font-mono ${
                                selectedRankTier === 'ALL'
                                  ? 'bg-black/20 text-black'
                                  : 'bg-zinc-800 text-zinc-400'
                              }`}
                            >
                              {rankStepPairs.length}
                            </span>
                          </button>
                          {rankTierGroups.map((group) => {
                            const isActive = selectedRankTier === group.tier;
                            return (
                              <button
                                key={group.tier}
                                type="button"
                                onClick={() => setSelectedRankTier(group.tier)}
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

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                        {visibleRankStepPairs.map(({ step, nextStep }) => {
                          const overrideVal = formData.stepOverrides?.[step.id];
                          const stepImg = getRankImage(modalGameCode, step);
                          const nextImg = getRankImage(modalGameCode, nextStep);

                          return (
                            <div
                              key={step.id}
                              className={`p-3 sm:px-3.5 sm:py-2.5 rounded-2xl border flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 sm:gap-3 transition-colors ${
                                overrideVal
                                  ? 'bg-cyan-950/15 border-cyan-500/40'
                                  : 'bg-zinc-950/90 border-zinc-800/90 hover:border-zinc-700'
                              }`}
                            >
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
                                {!overrideVal && (
                                  <span className="sm:hidden text-[10px] text-zinc-500 font-mono whitespace-nowrap shrink-0">
                                    Sàn {step.stepPrice.toLocaleString('vi-VN')}đ
                                  </span>
                                )}
                              </div>

                              <div className="relative w-full sm:w-36 shrink-0">
                                <input
                                  type="text"
                                  inputMode="numeric"
                                  pattern="[0-9.,]*"
                                  placeholder={step.stepPrice.toLocaleString('vi-VN')}
                                  value={overrideVal || ''}
                                  onChange={(e) => {
                                    const clean = e.target.value
                                      .replace(/\D/g, '')
                                      .replace(/^0+/, '');
                                    const val = clean ? parseInt(clean, 10) : 0;
                                    const steps = { ...(formData.stepOverrides || {}) };
                                    if (!val || val <= 0) {
                                      delete steps[step.id];
                                    } else {
                                      steps[step.id] = val;
                                    }
                                    setFormData({ ...formData, stepOverrides: steps });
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
                );
              })()}

              {/* TRƯỜNG HỢP 2: CÀY ĐIỂM (LP HOẶC RR HOẶC SAO LIÊN QUÂN + CỌC) */}
              {formData.serviceType === 'net-wins' && (() => {
                const isVal = modalGameCode === 'VALORANT';
                const isAov = modalGameCode === 'AOV' || modalGameCode === 'LIENQUAN';
                const pointTiers = getPointBoostTiers(modalGameCode);
                const oddStarTiers = isAov
                  ? pointTiers.filter((t) => t.category === 'ODD_STAR' || !t.isHighEloRange)
                  : [];
                const highEloTiers = isAov
                  ? pointTiers.filter((t) => t.category === 'HIGH_ELO' || t.isHighEloRange)
                  : [];

                const renderTierItem = (tier: (typeof pointTiers)[number]) => {
                  const currentVal = isAov
                    ? (formData.tierRates?.[tier.id] ??
                      resolveAovStarRate(tier.id, formData.tierRates))
                    : (formData.tierRates?.[tier.id] ?? tier.defaultPrice);
                  const resolvedImage = resolvePointTierImage(tier, modalGameCode);

                  return (
                    <div
                      key={tier.id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between p-3.5 sm:p-4 rounded-2xl bg-zinc-950/90 border border-zinc-800 hover:border-cyan-500/40 transition-colors gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <div className="w-11 h-11 rounded-xl bg-black/50 border border-white/10 p-1.5 flex items-center justify-center shrink-0">
                          {resolvedImage ? (
                            <img
                              src={resolvedImage}
                              alt={tier.label}
                              className="w-full h-full object-contain drop-shadow"
                            />
                          ) : (
                            <Crown size={18} className="text-amber-400 shrink-0" />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <span className="font-extrabold text-white text-xs sm:text-sm block leading-snug">
                            {renderWithStarIcon(tier.label, 13)}
                          </span>
                          <span className="text-[11px] text-zinc-400 block mt-0.5 leading-snug">
                            {renderWithStarIcon(tier.desc, 11)}
                          </span>
                        </div>
                      </div>

                      {/* Full-width input trên mobile (không để khoảng trống chết bên phải) */}
                      <div className="relative w-full sm:w-40 shrink-0">
                        <input
                          type="text"
                          inputMode="numeric"
                          pattern="[0-9.,]*"
                          value={currentVal === 0 ? '' : currentVal}
                          placeholder={tier.defaultPrice.toLocaleString('vi-VN')}
                          onChange={(e) => {
                            const clean = e.target.value.replace(/\D/g, '').replace(/^0+/, '');
                            const parsed = clean ? parseInt(clean, 10) : 0;
                            setFormData((prev) => ({
                              ...prev,
                              tierRates: {
                                ...(prev.tierRates || {}),
                                [tier.id]: parsed,
                              },
                            }));
                          }}
                          className="w-full min-h-[42px] sm:min-h-[38px] bg-zinc-900 border border-zinc-700 rounded-xl pl-3 pr-14 py-2 text-base sm:text-sm text-amber-300 font-mono font-extrabold text-right tabular-nums outline-none focus:border-cyan-500 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                        />
                        <span className="text-zinc-400 text-[11px] font-bold whitespace-nowrap absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
                          đ/{tier.unit}
                        </span>
                      </div>
                    </div>
                  );
                };

                return (
                  <div className="space-y-4 sm:space-y-5">
                    <div className="space-y-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label className="text-zinc-200 font-extrabold uppercase flex items-center gap-2 text-[11px] sm:text-sm">
                          <GameLogo game={modalGameCode} size="2xs" className="shrink-0" />
                          <span>
                            Đơn Giá Cày{' '}
                            {isVal
                              ? 'Điểm RR Valorant'
                              : isAov
                              ? 'Sao Liên Quân'
                              : `Điểm ${pointTiers[0]?.unit || 'LP'}`}
                          </span>
                        </label>
                        <span className="text-[11px] sm:text-xs text-cyan-300 font-bold px-2.5 py-0.5 rounded-full bg-cyan-500/10 border border-cyan-500/20 whitespace-nowrap">
                          Đơn vị: đ / {isVal ? 'RR' : isAov ? 'Sao' : pointTiers[0]?.unit || 'LP'}
                        </span>
                      </div>

                      {isAov ? (
                        <div className="space-y-5">
                          {/* NHÓM 1: SAO LẺ DƯỚI CAO THỦ */}
                          <div className="space-y-2.5">
                            <div className="flex flex-wrap items-center justify-between gap-2 pb-1.5 border-b border-zinc-800">
                              <div className="flex items-center gap-2">
                                <Sparkles size={14} className="text-cyan-400 shrink-0" />
                                <span className="text-xs font-extrabold text-cyan-300 uppercase tracking-wide">
                                  1. Cày Sao Lẻ (Dưới Cao Thủ)
                                </span>
                              </div>
                              <span className="text-[10px] text-cyan-300 font-bold px-2 py-0.5 rounded-full bg-cyan-500/10 border border-cyan-500/20 whitespace-nowrap">
                                1 – 5 sao lẻ/đoàn
                              </span>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 sm:gap-3">
                              {oddStarTiers.map(renderTierItem)}
                            </div>
                          </div>

                          {/* NHÓM 2: SAO TÍCH LŨY CAO THỦ+ */}
                          <div className="space-y-2.5">
                            <div className="flex flex-wrap items-center justify-between gap-2 pb-1.5 border-b border-zinc-800">
                              <div className="flex items-center gap-2">
                                <Crown size={14} className="text-amber-400 shrink-0" />
                                <span className="text-xs font-extrabold text-amber-300 uppercase tracking-wide">
                                  2. Cày Sao Tích Lũy (Cao Thủ+)
                                </span>
                              </div>
                              <span className="text-[10px] text-amber-300 font-bold px-2 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/20 inline-flex items-center gap-0.5 whitespace-nowrap">
                                {renderWithStarIcon('0★ ➔ 100★+', 11)}
                              </span>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 sm:gap-3">
                              {highEloTiers.map(renderTierItem)}
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div
                          className={
                            pointTiers.length <= 4
                              ? 'grid grid-cols-1 gap-2.5'
                              : 'grid grid-cols-1 md:grid-cols-2 gap-2.5 sm:gap-3'
                          }
                        >
                          {pointTiers.map(renderTierItem)}
                        </div>
                      )}
                    </div>

                    {/* Tỷ lệ cọc */}
                    <div className="p-3.5 sm:p-4 rounded-2xl bg-zinc-950/90 border border-zinc-800 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <label className="text-zinc-300 font-bold uppercase block text-[11px] sm:text-xs">
                          Tỷ Lệ Cọc Escrow Giữ Chỗ
                        </label>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-rose-500/15 border border-rose-500/30 text-rose-400 font-mono whitespace-nowrap">
                          Khuyên dùng
                        </span>
                      </div>
                      <select
                        value={formData.depositPercent ?? (isVal || isAov ? 40 : 30)}
                        onChange={(e) =>
                          setFormData({ ...formData, depositPercent: parseInt(e.target.value, 10) })
                        }
                        className="w-full min-h-[44px] sm:min-h-[40px] bg-zinc-900 border border-zinc-700 rounded-xl px-3.5 py-2.5 text-base sm:text-sm text-white font-semibold outline-none focus:border-cyan-500"
                      >
                        <option value="30">Cọc 30% giữ chỗ</option>
                        <option value="40">Cọc 40% giữ chỗ (Khuyên dùng)</option>
                        <option value="50">Cọc 50%</option>
                        <option value="100">Thanh toán trọn gói 100%</option>
                      </select>
                    </div>
                  </div>
                );
              })()}

              {/* TRƯỜNG HỢP 3: HUẤN LUYỆN COACHING */}
              {formData.serviceType === 'coaching' && (
                <div className="space-y-4">
                  <div className="p-3.5 rounded-2xl bg-emerald-950/20 border border-emerald-500/20 text-xs text-zinc-300">
                    <div className="flex items-center gap-2 font-bold text-emerald-300 mb-1">
                      <Target size={15} className="shrink-0" />
                      <span>Huấn Luyện Coaching 1-1</span>
                    </div>
                    <p className="text-[11px] text-zinc-400 leading-relaxed">
                      Dạy kèm kỹ năng, phân tích replay ván đấu hoặc duo kèm cặp trực tiếp theo thời gian.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-zinc-400 font-bold uppercase block mb-1.5 text-[11px]">
                        Đơn Vị Tính
                      </label>
                      <select
                        value={formData.unitName || 'Giờ'}
                        onChange={(e) => setFormData({ ...formData, unitName: e.target.value })}
                        className="w-full min-h-[44px] sm:min-h-[40px] bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2.5 text-base sm:text-sm text-white font-medium outline-none focus:border-cyan-500 cursor-pointer"
                      >
                        <option value="Giờ">Giờ (Khuyên dùng)</option>
                        <option value="Ngày">Ngày</option>
                        <option value="Tuần">Tuần</option>
                        <option value="Tháng">Tháng</option>
                        <option value="Buổi học (2 giờ)">Buổi học (2 giờ)</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-zinc-400 font-bold uppercase block mb-1.5 text-[11px]">
                        Đơn Giá (VNĐ / {formData.unitName || 'Giờ'})
                      </label>
                      <div className="relative">
                        <input
                          type="text"
                          inputMode="numeric"
                          pattern="[0-9.,]*"
                          placeholder="VD: 100000"
                          value={formData.price || ''}
                          onChange={(e) => {
                            const clean = e.target.value.replace(/\D/g, '').replace(/^0+/, '');
                            setFormData({ ...formData, price: clean ? parseInt(clean, 10) : 0 });
                          }}
                          className="w-full min-h-[44px] sm:min-h-[40px] bg-zinc-950 border border-zinc-800 rounded-xl pl-3.5 pr-8 py-2.5 text-base sm:text-sm text-white font-mono font-bold text-right tabular-nums outline-none focus:border-cyan-500 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                        />
                        <span className="text-xs font-bold text-zinc-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
                          đ
                        </span>
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="text-zinc-400 font-bold uppercase block mb-1.5 text-[11px]">
                      Tỷ Lệ Cọc Escrow
                    </label>
                    <select
                      value={formData.depositPercent ?? 100}
                      onChange={(e) =>
                        setFormData({ ...formData, depositPercent: parseInt(e.target.value, 10) })
                      }
                      className="w-full min-h-[44px] sm:min-h-[40px] bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2.5 text-base sm:text-sm text-white font-medium outline-none focus:border-cyan-500"
                    >
                      <option value="50">Cọc 50% giữ chỗ</option>
                      <option value="100">Thanh toán trọn gói 100% (Khuyên dùng)</option>
                    </select>
                  </div>
                </div>
              )}

              {/* TRƯỜNG HỢP 4: CÀY THÔNG THẠO TƯỚNG */}
              {formData.serviceType === 'mastery' && (
                <div className="space-y-4">
                  <div className="p-3.5 rounded-2xl bg-amber-950/20 border border-amber-500/20 text-xs text-zinc-300">
                    <div className="flex items-center gap-2 font-bold text-amber-300 mb-1">
                      <Swords size={15} className="shrink-0" />
                      <span>Thông Thạo Riot Mới (Cấp 1 ➔ Cấp 10+)</span>
                    </div>
                    <p className="text-[11px] text-zinc-400 leading-relaxed">
                      Cày điểm thông thạo và tích lũy dấu ấn từ Cấp 1 đến Cấp 10+ (mở khóa vĩnh viễn Danh hiệu tướng).
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-zinc-400 font-bold uppercase block mb-1.5 text-[11px]">
                        Đơn Vị Tính
                      </label>
                      <input
                        type="text"
                        value={formData.unitName || 'Cấp thông thạo'}
                        onChange={(e) => setFormData({ ...formData, unitName: e.target.value })}
                        className="w-full min-h-[44px] sm:min-h-[40px] bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2.5 text-base sm:text-sm text-white font-medium outline-none focus:border-cyan-500"
                      />
                    </div>
                    <div>
                      <label className="text-zinc-400 font-bold uppercase block mb-1.5 text-[11px]">
                        Đơn Giá Bình Quân / Cấp (VNĐ)
                      </label>
                      <div className="relative">
                        <input
                          type="text"
                          inputMode="numeric"
                          pattern="[0-9.,]*"
                          placeholder="VD: 50000"
                          value={formData.price || ''}
                          onChange={(e) => {
                            const clean = e.target.value.replace(/\D/g, '').replace(/^0+/, '');
                            setFormData({ ...formData, price: clean ? parseInt(clean, 10) : 0 });
                          }}
                          className="w-full min-h-[44px] sm:min-h-[40px] bg-zinc-950 border border-zinc-800 rounded-xl pl-3.5 pr-8 py-2.5 text-base sm:text-sm text-white font-mono font-bold text-right tabular-nums outline-none focus:border-cyan-500 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                        />
                        <span className="text-xs font-bold text-zinc-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
                          đ
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label className="text-zinc-200 font-extrabold uppercase block text-[11px] sm:text-sm">
                        Bảng Giá Theo Nấc Thông Thạo (Cấp 1 ➔ 10+)
                      </label>
                      <button
                        type="button"
                        onClick={() => setFormData({ ...formData, stepOverrides: {} })}
                        className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-bold text-cyan-400 hover:text-cyan-300 px-2.5 py-1.5 rounded-lg bg-cyan-500/10 border border-cyan-500/25 hover:border-cyan-400/50 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <RotateCcw size={12} />
                        <span>Giá mặc định</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                      {LOL_MASTERY_STEPS.map((mStep) => {
                        const overrideVal =
                          formData.stepOverrides?.[mStep.id] ?? mStep.defaultPrice;
                        return (
                          <div
                            key={mStep.id}
                            className="flex flex-col sm:flex-row sm:items-center justify-between p-3 sm:p-3.5 rounded-2xl bg-zinc-950/90 border border-zinc-800 hover:border-cyan-500/40 transition-colors gap-2.5"
                          >
                            <div className="min-w-0">
                              <div className="font-extrabold text-white text-xs sm:text-sm">
                                {mStep.label}
                              </div>
                              <div className="text-[11px] text-zinc-400 mt-0.5 leading-snug">
                                {mStep.pointsReq}{' '}
                                {mStep.marksReq !== 'Không có' ? `+ ${mStep.marksReq}` : ''}
                              </div>
                            </div>
                            <div className="relative w-full sm:w-36 shrink-0">
                              <input
                                type="text"
                                inputMode="numeric"
                                pattern="[0-9.,]*"
                                value={overrideVal || ''}
                                placeholder="0"
                                onChange={(e) => {
                                  const clean = e.target.value
                                    .replace(/\D/g, '')
                                    .replace(/^0+/, '');
                                  const val = clean ? parseInt(clean, 10) : 0;
                                  const steps = { ...(formData.stepOverrides || {}) };
                                  if (val <= 0) {
                                    delete steps[mStep.id];
                                  } else {
                                    steps[mStep.id] = val;
                                  }
                                  setFormData({ ...formData, stepOverrides: steps });
                                }}
                                className="w-full min-h-[42px] sm:min-h-[38px] bg-zinc-900 border border-zinc-700/90 rounded-xl pr-8 pl-3 py-2 text-base sm:text-sm text-white font-mono font-bold text-right tabular-nums outline-none focus:border-cyan-500 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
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
              )}

              {/* TRƯỜNG HỢP 5: CÀY CẤP ĐỘ (LEVELING — ĐA TỰA GAME: LMHT 1-30 / VALORANT 1-20) */}
              {formData.serviceType === 'leveling' && (() => {
                const isValLeveling = modalGameCode === 'VALORANT';
                const maxLv = isValLeveling ? 20 : 30;
                const defaultSuggested = isValLeveling ? 15000 : 10000;
                const quickPrices = isValLeveling
                  ? [10000, 15000, 20000, 25000]
                  : [8000, 10000, 12000, 15000];
                const sampleRanges = isValLeveling
                  ? [
                      { label: 'Lv. 1 → 20 (19 cấp)', levels: 19 },
                      { label: 'Lv. 10 → 20 (10 cấp)', levels: 10 },
                    ]
                  : [
                      { label: 'Lv. 1 → 30 (29 cấp)', levels: 29 },
                      { label: 'Lv. 15 → 30 (15 cấp)', levels: 15 },
                      { label: 'Lv. 20 → 30 (10 cấp)', levels: 10 },
                    ];

                return (
                  <div className="space-y-4">
                    <div className="p-3.5 rounded-2xl bg-blue-950/20 border border-blue-500/20 text-xs text-zinc-300">
                      <div className="flex items-center gap-2 font-bold text-blue-300 mb-1">
                        <Users size={15} className="shrink-0" />
                        <span>
                          {isValLeveling
                            ? 'Cày Cấp Độ 1–20 Mở Khóa Competitive'
                            : 'Cày Cấp Độ 1–30 Mở Khóa Xếp Hạng'}
                        </span>
                      </div>
                      <p className="text-[11px] text-zinc-400 leading-relaxed">
                        Hệ thống kiểm tra Level thực tế từ Riot API (nhận tài khoản dưới{' '}
                        <strong className="text-white">Level {maxLv}</strong>) và tính tiền theo số cấp chênh lệch.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="text-zinc-400 font-bold uppercase block mb-1.5 text-[11px]">
                          Đơn Vị Tính
                        </label>
                        <div className="w-full min-h-[44px] sm:min-h-[40px] bg-zinc-950/70 border border-zinc-800 rounded-xl px-3.5 py-2.5 text-cyan-300 font-bold text-sm flex items-center justify-between">
                          <span>Cấp độ (Level)</span>
                          <span className="text-[10px] font-semibold text-zinc-500 bg-zinc-900 px-1.5 py-0.5 rounded border border-zinc-800">
                            Cố định
                          </span>
                        </div>
                      </div>
                      <div>
                        <label className="text-zinc-400 font-bold uppercase block mb-1.5 text-[11px]">
                          Đơn Giá / 1 Cấp Độ (VNĐ)
                        </label>
                        <div className="relative">
                          <input
                            type="text"
                            inputMode="numeric"
                            pattern="[0-9.,]*"
                            placeholder={`VD: ${defaultSuggested}`}
                            value={formData.price || ''}
                            onChange={(e) => {
                              const clean = e.target.value.replace(/\D/g, '').replace(/^0+/, '');
                              setFormData({
                                ...formData,
                                unitName: 'Cấp độ',
                                price: clean ? parseInt(clean, 10) : 0,
                              });
                            }}
                            className="w-full min-h-[44px] sm:min-h-[40px] bg-zinc-950 border border-zinc-800 rounded-xl pl-3.5 pr-8 py-2.5 text-base sm:text-sm text-white font-mono font-bold text-right tabular-nums outline-none focus:border-cyan-500"
                          />
                          <span className="text-xs font-bold text-zinc-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
                            đ
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Mức giá gợi ý nhanh */}
                    <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                      <span className="text-[11px] text-zinc-500 mr-1 whitespace-nowrap shrink-0">
                        Gợi ý:
                      </span>
                      {quickPrices.map((p) => (
                        <button
                          key={p}
                          type="button"
                          onClick={() =>
                            setFormData({
                              ...formData,
                              unitName: 'Cấp độ',
                              price: p,
                            })
                          }
                          className={`min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-mono font-bold border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                            formData.price === p
                              ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
                              : 'bg-zinc-950 text-zinc-400 border-zinc-800 hover:text-white hover:border-zinc-700'
                          }`}
                        >
                          {p.toLocaleString('vi-VN')}đ/cấp
                        </button>
                      ))}
                    </div>

                    {formData.price > 0 && (
                      <div className="p-3.5 rounded-2xl bg-zinc-950 border border-zinc-800 space-y-2 text-xs">
                        <div className="text-zinc-500 font-bold uppercase tracking-wider text-[10px]">
                          Bảng giá ước tính theo mốc cấp độ
                        </div>
                        {sampleRanges.map((r) => (
                          <div key={r.label} className="flex items-center justify-between text-zinc-300 gap-2">
                            <span>{r.label}</span>
                            <span className="font-mono font-bold text-emerald-400 whitespace-nowrap tabular-nums">
                              {new Intl.NumberFormat('vi-VN').format((formData.price || 0) * r.levels)}đ
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* TRƯỜNG HỢP 6: PHÂN HẠNG ĐẦU MÙA (PLACEMENTS) */}
              {formData.serviceType === 'placements' && (() => {
                const activePlacementTiers = getPlacementTiers(modalGameCode);

                return (
                  <div className="space-y-4">
                    <div className="p-3.5 rounded-2xl bg-purple-950/20 border border-purple-500/20 text-xs text-zinc-300">
                      <div className="flex items-center gap-2 font-bold text-purple-300 mb-1">
                        <Medal size={15} className="shrink-0" />
                        <span>
                          Phân Hạng Đầu Mùa (1–5 trận · {activePlacementTiers.length} mốc)
                        </span>
                      </div>
                      <p className="text-[11px] text-zinc-400 leading-relaxed">
                        Thiết lập đơn giá cho <strong className="text-white">1 trận phân hạng</strong> tương ứng từng mức rank mùa trước của{' '}
                        <strong className="text-zinc-200">{modalGameDef?.shortName || modalGameCode}</strong>.
                      </p>
                    </div>

                    {/* Thanh công cụ áp dụng giá nhanh */}
                    <div className="p-3.5 rounded-2xl bg-zinc-950/90 border border-zinc-800 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-bold text-zinc-300 flex items-center gap-1.5">
                          <Sparkles size={13} className="text-purple-400 shrink-0" />
                          <span>Thiết Lập Giá Nhanh</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            const defaultSteps: Record<string, number> = {};
                            activePlacementTiers.forEach((t) => {
                              defaultSteps[t.id] = t.defaultPrice;
                            });
                            setFormData({
                              ...formData,
                              price: activePlacementTiers[0]?.defaultPrice || 30000,
                              unitName: 'Trận',
                              stepOverrides: defaultSteps,
                            });
                            toast.success('Đã khôi phục bảng giá mặc định theo hệ thống');
                          }}
                          className="inline-flex items-center gap-1 text-[11px] font-bold text-cyan-400 hover:text-cyan-300 px-2.5 py-1 rounded-lg bg-cyan-500/10 border border-cyan-500/25 transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <RotateCcw size={11} />
                          <span>Giá mặc định</span>
                        </button>
                      </div>

                      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                        <div className="relative flex-1">
                          <input
                            type="text"
                            inputMode="numeric"
                            pattern="[0-9.,]*"
                            placeholder="VD: 30000"
                            value={placementQuickPrice || ''}
                            onChange={(e) => {
                              const clean = e.target.value.replace(/\D/g, '').replace(/^0+/, '');
                              setPlacementQuickPrice(clean ? parseInt(clean, 10) : 0);
                            }}
                            className="w-full min-h-[42px] sm:min-h-[38px] bg-zinc-900 border border-zinc-700/80 rounded-xl pl-3.5 pr-16 py-2 text-base sm:text-sm text-white font-mono font-bold tabular-nums outline-none focus:border-purple-500"
                          />
                          <span className="text-[11px] text-zinc-500 font-mono absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
                            đ/trận
                          </span>
                        </div>

                        <div className="grid grid-cols-2 sm:flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              if (placementQuickPrice <= 0) {
                                toast.error('Vui lòng nhập số tiền hợp lệ');
                                return;
                              }
                              const newSteps: Record<string, number> = {};
                              activePlacementTiers.forEach((t) => {
                                newSteps[t.id] = Math.round(placementQuickPrice * t.multiplier);
                              });
                              setFormData({
                                ...formData,
                                price: placementQuickPrice,
                                unitName: 'Trận',
                                stepOverrides: newSteps,
                              });
                              toast.success(
                                `Đã tự động tính giá theo hệ số rank cho ${activePlacementTiers.length} mốc`
                              );
                            }}
                            className="min-h-[42px] sm:min-h-[38px] px-3 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs transition-colors flex items-center justify-center cursor-pointer whitespace-nowrap"
                          >
                            <span className="sm:hidden">Nhân hệ số</span>
                            <span className="hidden sm:inline">Nhân hệ số Rank</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              if (placementQuickPrice <= 0) {
                                toast.error('Vui lòng nhập số tiền hợp lệ');
                                return;
                              }
                              const newSteps: Record<string, number> = {};
                              activePlacementTiers.forEach((t) => {
                                newSteps[t.id] = placementQuickPrice;
                              });
                              setFormData({
                                ...formData,
                                price: placementQuickPrice,
                                unitName: 'Trận',
                                stepOverrides: newSteps,
                              });
                              toast.success(
                                `Đã áp dụng ${placementQuickPrice.toLocaleString('vi-VN')}đ cho tất cả ${activePlacementTiers.length} mốc`
                              );
                            }}
                            className="min-h-[42px] sm:min-h-[38px] px-3 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 font-bold text-xs transition-colors flex items-center justify-center cursor-pointer whitespace-nowrap"
                          >
                            <span className="sm:hidden">Đồng giá</span>
                            <span className="hidden sm:inline">Áp dụng tất cả</span>
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Bảng giá chi tiết theo từng mức Rank mùa trước - KHÔNG tràn/cắt chữ/rớt đơn vị đ */}
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <label className="text-zinc-200 font-extrabold uppercase text-[11px] sm:text-sm">
                          Giá Theo Rank Mùa Trước ({activePlacementTiers.length} mốc)
                        </label>
                        <span className="text-[11px] text-purple-300 font-semibold px-2 py-0.5 rounded-full bg-purple-500/10 border border-purple-500/20 whitespace-nowrap">
                          VNĐ / 1 trận
                        </span>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                        {activePlacementTiers.map((tier) => {
                          const overrideVal =
                            formData.stepOverrides?.[tier.id] ?? tier.defaultPrice;
                          const tierTitle =
                            tier.id === 'UNRANKED' ? tier.name : `Rank ${tier.name}`;

                          return (
                            <div
                              key={tier.id}
                              className="flex flex-col sm:flex-row sm:items-center justify-between p-3 sm:px-3.5 sm:py-2.5 rounded-2xl bg-zinc-950/90 border border-zinc-800/90 hover:border-purple-500/40 transition-colors gap-2.5"
                            >
                              <div className="flex items-center justify-between gap-2.5 min-w-0 flex-1">
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <div className="w-9 h-9 rounded-xl bg-black/50 border border-white/5 flex items-center justify-center p-1 shrink-0">
                                    {tier.icon ? (
                                      <img
                                        src={tier.icon}
                                        alt={tier.name}
                                        className="w-full h-full object-contain filter drop-shadow-[0_2px_5px_rgba(0,0,0,0.5)]"
                                      />
                                    ) : (
                                      <Shield className="w-4 h-4 text-cyan-400" />
                                    )}
                                  </div>
                                  <div className="min-w-0">
                                    <div className="font-extrabold text-white text-[13px] sm:text-sm leading-snug">
                                      {tierTitle}
                                    </div>
                                    <div className="hidden sm:flex items-center gap-1.5 text-[11px] text-zinc-400 mt-0.5 whitespace-nowrap">
                                      <span>Gói 5 trận:</span>
                                      <span className="text-purple-400 font-bold font-mono tabular-nums">
                                        {(overrideVal * 5).toLocaleString('vi-VN')}đ
                                      </span>
                                    </div>
                                  </div>
                                </div>

                                {/* Hiển thị tổng gói 5 trận gọn trên 1 dòng bên phải ở Mobile - đ không bao giờ rớt dòng */}
                                <span className="sm:hidden inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-purple-500/10 border border-purple-500/25 text-[11px] text-purple-300 font-mono font-bold whitespace-nowrap tabular-nums shrink-0">
                                  5 trận: {(overrideVal * 5).toLocaleString('vi-VN')}đ
                                </span>
                              </div>

                              <div className="relative w-full sm:w-40 shrink-0">
                                <input
                                  type="text"
                                  inputMode="numeric"
                                  pattern="[0-9.,]*"
                                  value={overrideVal ? overrideVal.toLocaleString('vi-VN') : ''}
                                  placeholder="30.000"
                                  onChange={(e) => {
                                    const clean = e.target.value
                                      .replace(/\D/g, '')
                                      .replace(/^0+/, '');
                                    const val = clean ? parseInt(clean, 10) : 0;
                                    const steps = { ...(formData.stepOverrides || {}) };
                                    if (val <= 0) {
                                      delete steps[tier.id];
                                    } else {
                                      steps[tier.id] = val;
                                    }
                                    setFormData({
                                      ...formData,
                                      unitName: 'Trận',
                                      price: steps['IRON'] || formData.price || tier.defaultPrice,
                                      stepOverrides: steps,
                                    });
                                  }}
                                  className="w-full min-h-[42px] sm:min-h-[38px] bg-zinc-900 border border-zinc-700/90 rounded-xl pr-16 pl-3 py-2 text-base sm:text-sm text-white font-mono font-bold text-right tabular-nums outline-none focus:border-purple-500 transition-colors"
                                />
                                <span className="text-[11px] font-bold text-zinc-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
                                  đ/trận
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* TRƯỜNG HỢP 7: CÀY THEO SỐ TRẬN THẮNG (MATCHES) */}
              {formData.serviceType === 'matches' && (
                <div className="space-y-4">
                  <div className="p-3.5 rounded-2xl bg-emerald-950/25 border border-emerald-500/25 text-xs text-zinc-300 space-y-1">
                    <div className="flex items-center gap-2 font-bold text-emerald-300">
                      <GameLogo game={modalGameCode} size="2xs" className="shrink-0" />
                      <span>Cày Theo Số Trận Thắng (1 – 10 trận)</span>
                    </div>
                    <p className="text-[11px] text-zinc-300 leading-relaxed">
                      Tiến độ chỉ tính theo <strong className="text-white">số trận Thắng</strong>. Nếu thua, Booster{' '}
                      <strong className="text-emerald-300">đánh bù miễn phí</strong> đủ số trận cam kết.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-zinc-400 font-bold uppercase block mb-1.5 text-[11px]">
                        Đơn Vị Tính
                      </label>
                      <input
                        type="text"
                        value={formData.unitName || 'Trận thắng'}
                        onChange={(e) => setFormData({ ...formData, unitName: e.target.value })}
                        className="w-full min-h-[44px] sm:min-h-[40px] bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2.5 text-base sm:text-sm text-white font-medium outline-none focus:border-emerald-500"
                      />
                    </div>
                    <div>
                      <label className="text-zinc-400 font-bold uppercase block mb-1.5 text-[11px]">
                        Đơn Giá / 1 Trận Thắng (VNĐ)
                      </label>
                      <div className="relative">
                        <input
                          type="text"
                          inputMode="numeric"
                          pattern="[0-9.,]*"
                          placeholder="VD: 35000"
                          value={formData.price || ''}
                          onChange={(e) => {
                            const clean = e.target.value.replace(/\D/g, '').replace(/^0+/, '');
                            setFormData({ ...formData, price: clean ? parseInt(clean, 10) : 0 });
                          }}
                          className="w-full min-h-[44px] sm:min-h-[40px] bg-zinc-950 border border-zinc-800 rounded-xl pl-3.5 pr-8 py-2.5 text-base sm:text-sm text-white font-mono font-bold text-right tabular-nums outline-none focus:border-emerald-500 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                        />
                        <span className="text-xs font-bold text-zinc-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
                          đ
                        </span>
                      </div>
                    </div>
                  </div>

                  {Number(formData.price || 0) > 0 && (
                    <div className="grid grid-cols-3 gap-2 pt-0.5">
                      {[3, 5, 10].map((qty) => (
                        <div
                          key={qty}
                          className="p-2.5 sm:p-3 rounded-xl bg-zinc-950/80 border border-white/10 text-center"
                        >
                          <div className="text-[10px] sm:text-[11px] text-zinc-400 font-bold uppercase whitespace-nowrap">
                            Gói {qty} trận
                          </div>
                          <div className="text-xs sm:text-sm font-extrabold text-emerald-400 font-mono mt-1 whitespace-nowrap tabular-nums">
                            {(Number(formData.price || 0) * qty).toLocaleString('vi-VN')}đ
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* TRƯỜNG HỢP: CHUỖI THĂNG HẠNG (PROMOTION) */}
              {formData.serviceType === 'promotion' && (
                <div className="space-y-4">
                  <div className="p-3.5 rounded-2xl bg-amber-950/20 border border-amber-500/20 text-xs text-zinc-300">
                    <div className="flex items-center gap-2 font-bold text-amber-300 mb-1">
                      <Zap size={15} className="shrink-0" />
                      <span>Chuỗi Thăng Hạng (Bậc I ➔ Bậc Kế Tiếp)</span>
                    </div>
                    <p className="text-[11px] text-zinc-400 leading-relaxed">
                      Khách hàng chọn rank hiện tại để bạn cày chuỗi lên bậc kế tiếp. Tùy chỉnh đơn giá cho từng chuỗi bên dưới.
                    </p>
                  </div>

                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label className="text-zinc-200 font-extrabold uppercase block text-[11px] sm:text-sm">
                        Bảng Giá Theo Từng Chuỗi ({LOL_PROMOTION_SERIES.length} nấc)
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setFormData({
                            ...formData,
                            price: 40000,
                            stepOverrides: {},
                          });
                        }}
                        className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-bold text-cyan-400 hover:text-cyan-300 px-2.5 py-1.5 rounded-lg bg-cyan-500/10 border border-cyan-500/25 hover:border-cyan-400/50 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <RotateCcw size={12} />
                        <span>Giá mặc định</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                      {LOL_PROMOTION_SERIES.map((promoStep) => {
                        const overrideVal =
                          formData.stepOverrides?.[promoStep.id] ?? promoStep.defaultPrice;
                        return (
                          <div
                            key={promoStep.id}
                            className="flex flex-col sm:flex-row sm:items-center justify-between p-3 sm:p-3.5 rounded-2xl bg-zinc-950/90 border border-zinc-800 hover:border-amber-500/40 transition-colors gap-2.5"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div className="flex items-center gap-1.5 bg-black/40 border border-white/5 rounded-xl px-2 py-1.5 shrink-0">
                                <img
                                  src={promoStep.icon}
                                  alt={promoStep.fromLabel}
                                  className="w-6 h-6 sm:w-7 sm:h-7 object-contain"
                                />
                                <ArrowRight size={12} className="text-zinc-500" />
                                <img
                                  src={promoStep.targetIcon}
                                  alt={promoStep.toLabel}
                                  className="w-6 h-6 sm:w-7 sm:h-7 object-contain"
                                />
                              </div>
                              <div className="min-w-0">
                                <div className="font-extrabold text-white text-[13px] sm:text-sm">
                                  {promoStep.fromLabel} → {promoStep.toLabel}
                                </div>
                                <div className="text-[11px] text-zinc-400 mt-0.5">
                                  Chuỗi BO3/BO5 · Cam kết thăng hạng
                                </div>
                              </div>
                            </div>
                            <div className="relative w-full sm:w-36 shrink-0">
                              <input
                                type="text"
                                inputMode="numeric"
                                pattern="[0-9.,]*"
                                value={overrideVal || ''}
                                placeholder="0"
                                onChange={(e) => {
                                  const clean = e.target.value
                                    .replace(/\D/g, '')
                                    .replace(/^0+/, '');
                                  const val = clean ? parseInt(clean, 10) : 0;
                                  const steps = { ...(formData.stepOverrides || {}) };
                                  if (val <= 0) {
                                    delete steps[promoStep.id];
                                  } else {
                                    steps[promoStep.id] = val;
                                  }
                                  setFormData({
                                    ...formData,
                                    price: formData.price || promoStep.defaultPrice,
                                    stepOverrides: steps,
                                  });
                                }}
                                className="w-full min-h-[42px] sm:min-h-[38px] bg-zinc-900 border border-zinc-700/90 rounded-xl pr-8 pl-3 py-2 text-base sm:text-sm text-white font-mono font-bold text-right tabular-nums outline-none focus:border-cyan-500 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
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
              )}

              {/* TRƯỜNG HỢP 8: GÓI TÙY CHỈNH & DỊCH VỤ MỞ RỘNG (Kéo rank, Slot cứng, Slot cầm acc, Top tướng...) */}
              {isExtensibleCustom && (() => {
                const isRiotCustom =
                  modalGameCode === 'LOL' || modalGameCode === 'VALORANT' || modalGameCode === 'TFT';
                const isTopTuong = previewSlug === 'top-tuong';
                const isKnownPreset = [
                  'keo-rank',
                  'slot-cam-acc',
                  'slot-cung',
                  'top-tuong',
                ].includes(previewSlug);
                const matchPrice =
                  activeCustomConfig.pricePerMatch ??
                  (activeCustomConfig.unitKind !== 'HOUR' ? formData.price || 0 : 0);
                const hourPrice =
                  activeCustomConfig.pricePerHour ??
                  (activeCustomConfig.unitKind === 'HOUR' ? formData.price || 0 : 0);

                return (
                  <div className="space-y-4">
                    <div className="p-3.5 rounded-2xl bg-zinc-900 border border-white/10 text-xs text-zinc-300">
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="font-bold text-white text-xs">
                          Cấu Hình Đơn Giá &amp; Tùy Chọn
                        </span>
                        <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-cyan-500/10 text-cyan-300 border border-cyan-500/20">
                          {previewCode}
                        </span>
                      </div>
                      <p className="text-[11px] text-zinc-400 leading-relaxed">
                        {isTopTuong
                          ? 'Nhập giá trọn gói đánh lên cục Top tướng. Khách hàng sẽ chọn tướng cần cày khi đặt đơn.'
                          : 'Bạn có thể cấu hình cả Giá theo Trận và Giá theo Giờ (tối đa 24h) để khách hàng tự chọn hình thức phù hợp (nhập 0 nếu không nhận hình thức đó).'}
                      </p>
                    </div>

                    {isTopTuong ? (
                      <div className="p-3.5 rounded-xl bg-cyan-500/10 border border-cyan-500/25 text-xs text-cyan-200 space-y-1">
                        <div className="font-bold text-cyan-300">
                          Cơ chế Báo giá theo yêu cầu (Liên hệ)
                        </div>
                        <p className="text-[11px] text-zinc-300 leading-relaxed">
                          Dịch vụ Cày Top Tướng không áp dụng giá cố định. Khi Khách hàng gửi yêu cầu (Rank, Lực chiến, Tướng &amp; Cục Top), bạn sẽ xem chi tiết và nhập mức <strong>Báo giá</strong> trực tiếp trên Sàn việc làm.
                        </p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="text-zinc-400 font-bold uppercase block mb-1.5 text-[11px]">
                            Giá / Số Trận (VNĐ)
                          </label>
                          <div className="relative">
                            <input
                              type="text"
                              inputMode="numeric"
                              pattern="[0-9.,]*"
                              placeholder="VD: 10000"
                              value={matchPrice || ''}
                              onChange={(e) => {
                                const clean = e.target.value.replace(/\D/g, '').replace(/^0+/, '');
                                const nextMatch = clean ? parseInt(clean, 10) : 0;
                                const nextPrice = nextMatch > 0 ? nextMatch : hourPrice;
                                setFormData({
                                  ...formData,
                                  pricingType: 'PER_UNIT',
                                  unitName: nextMatch > 0 ? 'Trận' : 'Giờ',
                                  price: nextPrice,
                                  customConfig: {
                                    ...activeCustomConfig,
                                    playMode: isRiotCustom ? 'DUO_INGAME' : activeCustomConfig.playMode,
                                    unitKind: nextMatch > 0 ? 'MATCH' : 'HOUR',
                                    pricePerMatch: nextMatch,
                                    pricePerHour: hourPrice,
                                  },
                                });
                              }}
                              className="w-full min-h-[44px] sm:min-h-[40px] bg-zinc-950 border border-zinc-800 rounded-xl pl-3.5 pr-14 py-2.5 text-base sm:text-sm text-white font-mono font-bold text-right tabular-nums outline-none focus:border-cyan-500 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                            />
                            <span className="text-[11px] font-bold text-zinc-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
                              đ/Trận
                            </span>
                          </div>
                        </div>

                        <div>
                          <label className="text-zinc-400 font-bold uppercase block mb-1.5 text-[11px]">
                            Giá / Giờ · Max 24h (VNĐ)
                          </label>
                          <div className="relative">
                            <input
                              type="text"
                              inputMode="numeric"
                              pattern="[0-9.,]*"
                              placeholder="VD: 25000"
                              value={hourPrice || ''}
                              onChange={(e) => {
                                const clean = e.target.value.replace(/\D/g, '').replace(/^0+/, '');
                                const nextHour = clean ? parseInt(clean, 10) : 0;
                                const nextPrice = matchPrice > 0 ? matchPrice : nextHour;
                                setFormData({
                                  ...formData,
                                  pricingType: 'PER_UNIT',
                                  unitName: matchPrice > 0 ? 'Trận' : 'Giờ',
                                  price: nextPrice,
                                  customConfig: {
                                    ...activeCustomConfig,
                                    playMode: isRiotCustom ? 'DUO_INGAME' : activeCustomConfig.playMode,
                                    unitKind: matchPrice > 0 ? 'MATCH' : 'HOUR',
                                    pricePerMatch: matchPrice,
                                    pricePerHour: nextHour,
                                  },
                                });
                              }}
                              className="w-full min-h-[44px] sm:min-h-[40px] bg-zinc-950 border border-zinc-800 rounded-xl pl-3.5 pr-14 py-2.5 text-base sm:text-sm text-white font-mono font-bold text-right tabular-nums outline-none focus:border-cyan-500 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                            />
                            <span className="text-[11px] font-bold text-zinc-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
                              đ/Giờ
                            </span>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Bảng giá Kéo Rank theo từng mốc chuyển bậc (LOL keo-rank) */}
                    {['keo-rank'].includes((formData.slug || formData.serviceType || '').toLowerCase()) &&
                      (formData.gameCode || 'LOL').toUpperCase() === 'LOL' && (
                        <div className="p-3.5 rounded-xl bg-zinc-950/80 border border-cyan-500/25 space-y-3">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                            <div>
                              <div className="text-xs font-extrabold text-cyan-300 uppercase tracking-wider">
                                Bảng Giá Kéo Rank Theo Mốc Bậc (Sắt ➔ Thách Đấu)
                              </div>
                              <p className="text-[11px] text-zinc-400 mt-0.5">
                                Khách chọn &ldquo;Theo Rank mục tiêu&rdquo; sẽ cộng dồn giá từng chặng bạn cấu hình dưới đây (để trống hoặc 0 sẽ dùng giá gợi ý mặc định).
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                const defaults: Record<string, number> = {};
                                LOL_RANK_TRANSITIONS.forEach((t) => {
                                  defaults[t.key] = t.defaultPrice;
                                });
                                setFormData({
                                  ...formData,
                                  customConfig: {
                                    ...activeCustomConfig,
                                    tierTransitionPrices: defaults,
                                  },
                                });
                                toast.success('Đã điền bảng giá gợi ý cho 9 mốc chuyển bậc!');
                              }}
                              className="px-3 py-1.5 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/30 text-[11px] font-bold text-cyan-300 cursor-pointer shrink-0 self-start sm:self-auto"
                            >
                              Điền giá gợi ý
                            </button>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            {LOL_RANK_TRANSITIONS.map((tr) => {
                              const currentVal = activeCustomConfig.tierTransitionPrices?.[tr.key] || 0;
                              return (
                                <div
                                  key={tr.key}
                                  className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-zinc-900/90 border border-zinc-800"
                                >
                                  <div className="flex items-center gap-1.5 min-w-0">
                                    <img src={tr.fromImage} alt={tr.fromLabel} className="w-5 h-5 object-contain shrink-0" />
                                    <span className="text-[11px] font-bold text-zinc-200 truncate">{tr.fromLabel}</span>
                                    <ArrowRight size={11} className="text-zinc-500 shrink-0" />
                                    <img src={tr.toImage} alt={tr.toLabel} className="w-5 h-5 object-contain shrink-0" />
                                    <span className="text-[11px] font-bold text-cyan-300 truncate">{tr.toLabel}</span>
                                  </div>
                                  <div className="relative w-28 shrink-0">
                                    <input
                                      type="text"
                                      inputMode="numeric"
                                      pattern="[0-9]*"
                                      placeholder={String(tr.defaultPrice)}
                                      value={currentVal || ''}
                                      onChange={(e) => {
                                        const clean = e.target.value.replace(/\D/g, '').replace(/^0+/, '');
                                        const nextNum = clean ? parseInt(clean, 10) : 0;
                                        setFormData({
                                          ...formData,
                                          customConfig: {
                                            ...activeCustomConfig,
                                            tierTransitionPrices: {
                                              ...(activeCustomConfig.tierTransitionPrices || {}),
                                              [tr.key]: nextNum,
                                            },
                                          },
                                        });
                                      }}
                                      className="w-full min-h-[38px] bg-zinc-950 border border-zinc-700 rounded-lg pl-2.5 pr-6 py-1 text-right text-base sm:text-xs font-mono font-bold text-white outline-none focus:border-cyan-500"
                                    />
                                    <span className="text-[10px] text-zinc-500 font-bold absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none">
                                      đ
                                    </span>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                    {/* Chỉ hiện chọn Chế độ tài khoản khi là gói custom hoàn toàn mới ngoài LMHT/Riot và ngoài bộ mẫu chuẩn */}
                    {!isRiotCustom && !isKnownPreset && (
                      <div>
                        <label className="text-zinc-400 font-bold uppercase block mb-1.5 text-[11px]">
                          Chế Độ Tài Khoản Khách Hàng
                        </label>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              setFormData({
                                ...formData,
                                customConfig: {
                                  ...activeCustomConfig,
                                  playMode: 'DUO_INGAME',
                                  allowDiscordOptional: true,
                                },
                              })
                            }
                            className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                              activeCustomConfig.playMode === 'DUO_INGAME'
                                ? 'bg-emerald-500/15 border-emerald-500/50 text-white'
                                : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-white'
                            }`}
                          >
                            <div className="font-bold text-xs flex items-center gap-1.5">
                              <Users size={14} className="text-emerald-400 shrink-0" />
                              <span>Chơi cùng (Không cần Pass)</span>
                            </div>
                            <p className="text-[11px] text-zinc-400 mt-1">
                              Khách chỉ điền Ingame + Discord (tùy chọn).
                            </p>
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              setFormData({
                                ...formData,
                                customConfig: {
                                  ...activeCustomConfig,
                                  playMode: 'ACCOUNT_SHARE',
                                },
                              })
                            }
                            className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                              activeCustomConfig.playMode === 'ACCOUNT_SHARE'
                                ? 'bg-amber-500/15 border-amber-500/50 text-white'
                                : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-white'
                            }`}
                          >
                            <div className="font-bold text-xs flex items-center gap-1.5">
                              <ShieldCheck size={14} className="text-amber-400 shrink-0" />
                              <span>Cầm Acc Cày Hộ (Cần Tài Khoản)</span>
                            </div>
                            <p className="text-[11px] text-zinc-400 mt-1">
                              Khách điền tài khoản &amp; mật khẩu để Booster đăng nhập.
                            </p>
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Tùy chọn gọn nhẹ theo đúng game */}
                    <div className="p-3.5 rounded-xl bg-zinc-950 border border-zinc-800/90 space-y-2.5">
                      <div className="text-[11px] font-bold uppercase text-zinc-400">
                        Tùy Chọn Trên Trang Đặt Đơn
                      </div>
                      {!isRiotCustom && !isTopTuong && (
                        <label className="flex items-center justify-between gap-3 cursor-pointer text-xs text-zinc-200">
                          <span>Bắt buộc khách chọn Tướng (VD: Cày Top tướng)</span>
                          <input
                            type="checkbox"
                            checked={Boolean(activeCustomConfig.requireChampionSelect)}
                            onChange={(e) =>
                              setFormData({
                                ...formData,
                                customConfig: {
                                  ...activeCustomConfig,
                                  requireChampionSelect: e.target.checked,
                                },
                              })
                            }
                            className="w-4 h-4 accent-cyan-500 rounded cursor-pointer"
                          />
                        </label>
                      )}
                      <label className="flex items-center justify-between gap-3 cursor-pointer text-xs text-zinc-200">
                        <span>Cho phép khách &quot;Đặt lịch cày&quot; (Hẹn khung giờ chơi)</span>
                        <input
                          type="checkbox"
                          checked={activeCustomConfig.allowSchedule !== false}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              customConfig: {
                                ...activeCustomConfig,
                                allowSchedule: e.target.checked,
                              },
                            })
                          }
                          className="w-4 h-4 accent-cyan-500 rounded cursor-pointer"
                        />
                      </label>
                      {(isRiotCustom || activeCustomConfig.playMode === 'DUO_INGAME') && (
                        <label className="flex items-center justify-between gap-3 cursor-pointer text-xs text-zinc-200">
                          <span>Hiển thị ô Discord ID (Tùy chọn)</span>
                          <input
                            type="checkbox"
                            checked={activeCustomConfig.allowDiscordOptional !== false}
                            onChange={(e) =>
                              setFormData({
                                ...formData,
                                customConfig: {
                                  ...activeCustomConfig,
                                  allowDiscordOptional: e.target.checked,
                                },
                              })
                            }
                            className="w-4 h-4 accent-cyan-500 rounded cursor-pointer"
                          />
                        </label>
                      )}
                    </div>
                  </div>
                );
              })()}

              {/* TRƯỜNG HỢP 9: CÁC DỊCH VỤ TRỌN GÓI CỐ ĐỊNH KHÁC */}
              {!isExtensibleCustom &&
                formData.serviceType !== 'rank-boost' &&
                formData.serviceType !== 'net-wins' &&
                formData.serviceType !== 'coaching' &&
                formData.serviceType !== 'mastery' &&
                formData.serviceType !== 'leveling' &&
                formData.serviceType !== 'placements' &&
                formData.serviceType !== 'matches' &&
                formData.serviceType !== 'promotion' &&
                formData.pricingType === 'FIXED' && (
                  <div className="space-y-3">
                    <div>
                      <label className="text-zinc-400 font-bold uppercase block mb-1.5 text-[11px]">
                        Giá Trọn Gói Dịch Vụ (VNĐ)
                      </label>
                      <div className="relative">
                        <input
                          type="text"
                          inputMode="numeric"
                          pattern="[0-9.,]*"
                          placeholder="Nhập đơn giá (VNĐ)"
                          value={formData.price || ''}
                          onChange={(e) => {
                            const clean = e.target.value.replace(/\D/g, '').replace(/^0+/, '');
                            setFormData({ ...formData, price: clean ? parseInt(clean, 10) : 0 });
                          }}
                          className="w-full min-h-[44px] sm:min-h-[40px] bg-zinc-950 border border-zinc-800 rounded-xl pl-3.5 pr-8 py-2.5 text-base sm:text-sm text-white font-mono font-bold text-right tabular-nums outline-none focus:border-cyan-500 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                        />
                        <span className="text-xs font-bold text-zinc-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
                          đ
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center justify-between p-3 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-zinc-400">
                      <span>Hình thức thanh toán:</span>
                      <span className="text-emerald-400 font-bold whitespace-nowrap">
                        Trọn gói 100% Escrow
                      </span>
                    </div>
                  </div>
                )}

              {/* TRƯỜNG HỢP 10: CÁC DỊCH VỤ PER_UNIT CHUNG KHÁC */}
              {!isExtensibleCustom &&
                formData.serviceType !== 'rank-boost' &&
                formData.serviceType !== 'net-wins' &&
                formData.serviceType !== 'coaching' &&
                formData.serviceType !== 'mastery' &&
                formData.serviceType !== 'leveling' &&
                formData.serviceType !== 'placements' &&
                formData.serviceType !== 'matches' &&
                formData.serviceType !== 'promotion' &&
                formData.pricingType === 'PER_UNIT' && (
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="text-zinc-400 font-bold uppercase block mb-1.5 text-[11px]">
                          Đơn Vị Tính
                        </label>
                        <input
                          type="text"
                          placeholder="VD: Trận, Giờ"
                          value={formData.unitName || ''}
                          onChange={(e) => setFormData({ ...formData, unitName: e.target.value })}
                          className="w-full min-h-[44px] sm:min-h-[40px] bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2.5 text-base sm:text-sm text-white font-medium outline-none focus:border-cyan-500"
                        />
                      </div>
                      <div>
                        <label className="text-zinc-400 font-bold uppercase block mb-1.5 text-[11px]">
                          Đơn Giá (VNĐ)
                        </label>
                        <div className="relative">
                          <input
                            type="text"
                            inputMode="numeric"
                            pattern="[0-9.,]*"
                            placeholder="Nhập đơn giá (VNĐ)"
                            value={formData.price || ''}
                            onChange={(e) => {
                              const clean = e.target.value.replace(/\D/g, '').replace(/^0+/, '');
                              setFormData({ ...formData, price: clean ? parseInt(clean, 10) : 0 });
                            }}
                            className="w-full min-h-[44px] sm:min-h-[40px] bg-zinc-950 border border-zinc-800 rounded-xl pl-3.5 pr-8 py-2.5 text-base sm:text-sm text-white font-mono font-bold text-right tabular-nums outline-none focus:border-cyan-500 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                          />
                          <span className="text-xs font-bold text-zinc-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
                            đ
                          </span>
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="text-zinc-400 font-bold uppercase block mb-1.5 text-[11px]">
                        Tỷ Lệ Cọc Escrow
                      </label>
                      <select
                        value={formData.depositPercent ?? 100}
                        onChange={(e) =>
                          setFormData({ ...formData, depositPercent: parseInt(e.target.value, 10) })
                        }
                        className="w-full min-h-[44px] sm:min-h-[40px] bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2.5 text-base sm:text-sm text-white font-medium outline-none focus:border-cyan-500"
                      >
                        <option value="30">Cọc 30% giữ chỗ</option>
                        <option value="50">Cọc 50%</option>
                        <option value="100">Thanh toán trọn gói 100%</option>
                      </select>
                    </div>
                  </div>
                )}
            </div>

            {/* Sticky Footer Bước 2 - nút ngắn gọn 1 dòng, safe-area iOS */}
            <div className="shrink-0 px-4 sm:px-6 pt-3 pb-[max(0.875rem,env(safe-area-inset-bottom))] sm:py-4 bg-zinc-950/95 border-t border-zinc-800/90 flex justify-between items-center gap-2.5">
              <button
                type="button"
                onClick={() => setModalStep(1)}
                className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3.5 sm:px-5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-200 font-bold text-xs sm:text-sm transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <ArrowLeft size={15} className="shrink-0" />
                <span className="sm:hidden">Quay lại</span>
                <span className="hidden sm:inline">Quay lại Bước 1</span>
              </button>

              <button
                type="submit"
                className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 sm:px-6 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-black font-extrabold text-xs sm:text-sm shadow-lg shadow-cyan-500/20 transition-all active:scale-95 cursor-pointer whitespace-nowrap"
              >
                <Save size={15} className="shrink-0" />
                <span className="sm:hidden">
                  {editingServiceId ? 'Lưu thay đổi' : 'Lưu & Kích hoạt'}
                </span>
                <span className="hidden sm:inline">
                  {editingServiceId ? 'Lưu Thay Đổi' : 'Lưu & Kích Hoạt Dịch Vụ'}
                </span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>,
    document.body
  );
};
