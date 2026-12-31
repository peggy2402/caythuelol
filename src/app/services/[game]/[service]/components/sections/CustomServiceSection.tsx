'use client';

import React from 'react';
import {
  Users,
  ShieldCheck,
  Clock,
  Gamepad2,
  Minus,
  Plus,
  Crown,
  ChevronDown,
  Swords,
  CheckCircle2,
  Zap,
  Award,
  Camera,
  Upload,
  Trash2,
  Loader2,
  Eye,
  ArrowRight,
  TrendingUp,
} from 'lucide-react';
import ServerFlag from '@/components/ServerFlag';
import ImageLightbox from '@/components/ui/ImageLightbox';
import type { CustomServiceConfig } from '@/lib/service-slug';
import { AOV_TOP_BADGES } from '@/lib/aovTopBadges';
import {
  LOL_KEO_RANK_TIERS,
  KEO_RANK_POLICIES,
  calculateKeoRankTierPrice,
  getLolTierById,
} from '@/lib/lolKeoRankTiers';

const AOV_TOP_TIERS = [
  { id: 'Đồng', image: '/images/aov/Bronze.png', divisions: ['III', 'II', 'I'], maxStars: 3 },
  { id: 'Bạc', image: '/images/aov/Silver.png', divisions: ['III', 'II', 'I'], maxStars: 3 },
  { id: 'Vàng', image: '/images/aov/Gold.png', divisions: ['IV', 'III', 'II', 'I'], maxStars: 4 },
  { id: 'Bạch Kim', image: '/images/aov/Platium.png', divisions: ['V', 'IV', 'III', 'II', 'I'], maxStars: 5 },
  { id: 'Kim Cương', image: '/images/aov/Diamond.png', divisions: ['V', 'IV', 'III', 'II', 'I'], maxStars: 5 },
  { id: 'Tinh Anh', image: '/images/aov/Veteran.png', divisions: ['V', 'IV', 'III', 'II', 'I'], maxStars: 5 },
  { id: 'Cao Thủ', image: '/images/aov/Master.png', divisions: [], maxStars: 999 },
  { id: 'Chiến Tướng', image: '/images/aov/Grandmaster_I.png', divisions: [], maxStars: 999 },
  { id: 'Thách Đấu', image: '/images/aov/Conqueror.png', divisions: [], maxStars: 999 },
];

interface CustomServiceSectionProps {
  serviceSlug: string;
  serviceName: string;
  serviceDesc: string;
  pricingType: string;
  unitName: string;
  unitPrice: number;
  customUnitMode: 'MATCH' | 'HOUR';
  setCustomUnitMode: (mode: 'MATCH' | 'HOUR') => void;
  pricePerMatch: number;
  pricePerHour: number;
  quantity: number;
  setQuantity: (qty: number) => void;
  customConfig: CustomServiceConfig;
  queueType: string;
  setQueueType: (q: string) => void;
  isValorant: boolean;
  isAov: boolean;
  currentServerObj: { code: string; name: string };
  setIsServerModalOpen: (open: boolean) => void;
  selectedChampions: string[];
  onOpenChampionModal: () => void;
  championsList: Array<{ id?: string; name: string; image?: string; imageUrl?: string }>;
  topCurrentRank?: string;
  setTopCurrentRank?: (val: string) => void;
  topCurrentPower?: string;
  setTopCurrentPower?: (val: string) => void;
  topTargetBadge?: string;
  setTopTargetBadge?: (val: string) => void;
  topProofImage?: string;
  setTopProofImage?: (val: string) => void;
  isUploadingTopProof?: boolean;
  onUploadTopProof?: (file: File) => void;
  isLol?: boolean;
  keoRankMode?: 'UNIT' | 'BY_RANK';
  setKeoRankMode?: (mode: 'UNIT' | 'BY_RANK') => void;
  keoRankFromTier?: string;
  setKeoRankFromTier?: (tier: string) => void;
  keoRankToTier?: string;
  setKeoRankToTier?: (tier: string) => void;
  keoRankTierPrices?: Record<string, number> | null;
  keoRankPolicyAccepted?: boolean;
  setKeoRankPolicyAccepted?: (accepted: boolean) => void;
}

export function CustomServiceSection({
  serviceSlug,
  serviceName,
  serviceDesc,
  pricingType,
  unitName,
  unitPrice,
  customUnitMode,
  setCustomUnitMode,
  pricePerMatch,
  pricePerHour,
  quantity,
  setQuantity,
  customConfig,
  queueType,
  setQueueType,
  isValorant,
  isAov,
  currentServerObj,
  setIsServerModalOpen,
  selectedChampions,
  onOpenChampionModal,
  championsList,
  topCurrentRank = 'Vàng III (1 sao)',
  setTopCurrentRank,
  topCurrentPower = '',
  setTopCurrentPower,
  topTargetBadge = 'top-100-thanh-pho',
  setTopTargetBadge,
  topProofImage = '',
  setTopProofImage,
  isUploadingTopProof = false,
  onUploadTopProof,
  isLol = false,
  keoRankMode = 'UNIT',
  setKeoRankMode,
  keoRankFromTier = 'BRONZE',
  setKeoRankFromTier,
  keoRankToTier = 'MASTER',
  setKeoRankToTier,
  keoRankTierPrices = null,
  keoRankPolicyAccepted = false,
  setKeoRankPolicyAccepted,
}: CustomServiceSectionProps) {
  const [previewProofOpen, setPreviewProofOpen] = React.useState(false);
  const normalizedSlug = (serviceSlug || '').toLowerCase().trim();
  const isLolKeoRank = Boolean(isLol && normalizedSlug === 'keo-rank');
  const isByRankMode = isLolKeoRank && keoRankMode === 'BY_RANK';
  const keoRankCalc = React.useMemo(
    () =>
      isByRankMode
        ? calculateKeoRankTierPrice(keoRankFromTier, keoRankToTier, keoRankTierPrices)
        : null,
    [isByRankMode, keoRankFromTier, keoRankToTier, keoRankTierPrices],
  );
  const fromTierObj = getLolTierById(keoRankFromTier);
  const isDuoIngame = customConfig.playMode === 'DUO_INGAME';
  const isPerUnit = pricingType === 'PER_UNIT';
  const hasMatchOption = pricePerMatch > 0;
  const hasHourOption = pricePerHour > 0;
  const isHourMode = isPerUnit && customUnitMode === 'HOUR';
  const minQty = Math.max(1, customConfig.minQuantity || 1);
  const maxQty = isHourMode
    ? 24
    : Math.max(20, customConfig.maxQuantity || 30);

  const presets = isHourMode ? [1, 2, 4, 8, 12, 24] : [1, 3, 5, 10, 15, 20];
  const isTopTuong = normalizedSlug === 'top-tuong';
  const isAovTopTuong = isAov && isTopTuong;
  const showQueueSelector =
    customConfig.showQueueType !== false && normalizedSlug !== 'slot-cam-acc';

  const [aovTier, setAovTier] = React.useState('Vàng');
  const [aovDivision, setAovDivision] = React.useState('III');
  const [aovStars, setAovStars] = React.useState('1');

  const activeTierObj = React.useMemo(
    () => AOV_TOP_TIERS.find((t) => t.id === aovTier) || AOV_TOP_TIERS[2],
    [aovTier],
  );

  React.useEffect(() => {
    if (!isAovTopTuong || !setTopCurrentRank) return;
    const divPart = activeTierObj.divisions.length > 0 ? ` ${aovDivision}` : '';
    const starsNum = Math.max(0, Number(aovStars || 0));
    setTopCurrentRank(`${activeTierObj.id}${divPart} (${starsNum} sao)`);
  }, [isAovTopTuong, activeTierObj, aovDivision, aovStars, setTopCurrentRank]);

  const queueOptions = isAov
    ? isTopTuong
      ? [
          { id: 'SOLO_DUO', label: 'Đấu Hạng' },
          { id: 'PEAK_TOURNAMENT', label: 'Đấu Đỉnh' },
        ]
      : [
          { id: 'SOLO_DUO', label: 'Đấu Hạng' },
          { id: 'NORMAL', label: 'Đấu Thường' },
        ]
    : isValorant
      ? [
          { id: 'SOLO_DUO', label: 'Competitive' },
          { id: 'NORMAL', label: 'Unrated' },
        ]
      : [
          { id: 'SOLO_DUO', label: 'Đơn / Đôi' },
          { id: 'FLEX', label: 'Linh Hoạt' },
        ];

  return (
    <div className="space-y-5">
      {/* Banner thông tin gói dịch vụ */}
      <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-zinc-900/90 to-zinc-950 border border-zinc-800/90 space-y-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border ${
              isDuoIngame
                ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                : 'bg-amber-500/15 border-amber-500/30 text-amber-300'
            }`}
          >
            {isDuoIngame ? <Users size={12} /> : <ShieldCheck size={12} />}
            <span>
              {isDuoIngame
                ? 'Chơi cùng Booster · Không cần mật khẩu'
                : 'Cầm Acc Cày Hộ · Bảo mật Escrow'}
            </span>
          </span>

          {isAovTopTuong ? (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-cyan-500/15 border border-cyan-500/30 text-cyan-300">
              <Award size={12} />
              <span>Báo giá theo yêu cầu (Liên hệ)</span>
            </span>
          ) : isByRankMode ? (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-cyan-500/15 border border-cyan-500/30 text-cyan-300">
              <TrendingUp size={12} />
              <span>Theo Rank mục tiêu (Sắt ➔ Thách Đấu)</span>
            </span>
          ) : (
            isPerUnit && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-cyan-500/15 border border-cyan-500/30 text-cyan-300">
                {isHourMode ? <Clock size={12} /> : <Gamepad2 size={12} />}
                <span>
                  {unitPrice.toLocaleString('vi-VN')} đ / {unitName}
                  {isHourMode ? ' (Tối đa 24h)' : ''}
                </span>
              </span>
            )
          )}

          {customConfig.requireChampionSelect && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-purple-500/15 border border-purple-500/30 text-purple-300">
              <Crown size={12} />
              <span>Yêu cầu chọn Tướng</span>
            </span>
          )}
        </div>

        <h2 className="text-base sm:text-lg font-extrabold text-white">{serviceName}</h2>
        {serviceDesc && (
          <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">{serviceDesc}</p>
        )}
      </div>

      {/* Chọn Hình Thức Tính Giá (Theo Số Trận / Theo Giờ / Theo Rank Mục Tiêu cho LOL Kéo Rank) */}
      {((isPerUnit && (hasMatchOption || hasHourOption)) || isLolKeoRank) && (
        <div className="p-4 sm:p-5 rounded-2xl bg-zinc-950/80 border border-zinc-800 space-y-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="text-xs font-bold uppercase tracking-wider text-zinc-300">
              Hình Thức Tính Giá
            </div>
            {isLolKeoRank && (
              <span className="text-[11px] text-zinc-500">
                Chỉ chọn 1 trong 2 hình thức: Theo Trận/Giờ hoặc Theo Rank mục tiêu
              </span>
            )}
          </div>
          <div
            className={`grid gap-2.5 ${
              isLolKeoRank
                ? hasMatchOption && hasHourOption
                  ? 'grid-cols-1 sm:grid-cols-3'
                  : 'grid-cols-1 sm:grid-cols-2'
                : hasMatchOption && hasHourOption
                  ? 'grid-cols-1 sm:grid-cols-2'
                  : 'grid-cols-1'
            }`}
          >
            {hasMatchOption && (
              <button
                type="button"
                onClick={() => {
                  setKeoRankMode?.('UNIT');
                  setCustomUnitMode('MATCH');
                  setQuantity(Math.min(30, Math.max(1, quantity)));
                }}
                className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-2.5 ${
                  !isByRankMode && customUnitMode === 'MATCH'
                    ? 'bg-blue-600/15 border-blue-500 ring-1 ring-blue-500/40 text-white'
                    : 'bg-zinc-900/70 border-zinc-800 text-zinc-400 hover:text-white hover:border-zinc-700'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                      !isByRankMode && customUnitMode === 'MATCH'
                        ? 'bg-blue-500/20 text-blue-300'
                        : 'bg-zinc-800 text-zinc-400'
                    }`}
                  >
                    <Gamepad2 size={16} />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-extrabold leading-tight">Theo Số Trận</div>
                    <div className="text-[11px] text-zinc-400 truncate mt-0.5">
                      Tính theo từng ván đấu
                    </div>
                  </div>
                </div>
                <div className="pt-2 border-t border-white/5 flex items-center justify-between gap-2">
                  <span className="text-[10px] uppercase tracking-wider text-zinc-500 font-bold">Đơn giá</span>
                  <span className="text-xs sm:text-sm font-black font-mono text-cyan-400 whitespace-nowrap">
                    {pricePerMatch.toLocaleString('vi-VN')} đ/Trận
                  </span>
                </div>
              </button>
            )}

            {hasHourOption && (
              <button
                type="button"
                onClick={() => {
                  setKeoRankMode?.('UNIT');
                  setCustomUnitMode('HOUR');
                  setQuantity(Math.min(24, Math.max(1, quantity)));
                }}
                className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-2.5 ${
                  !isByRankMode && customUnitMode === 'HOUR'
                    ? 'bg-cyan-600/15 border-cyan-500 ring-1 ring-cyan-500/40 text-white'
                    : 'bg-zinc-900/70 border-zinc-800 text-zinc-400 hover:text-white hover:border-zinc-700'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                      !isByRankMode && customUnitMode === 'HOUR'
                        ? 'bg-cyan-500/20 text-cyan-300'
                        : 'bg-zinc-800 text-zinc-400'
                    }`}
                  >
                    <Clock size={16} />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-extrabold leading-tight">Theo Giờ (Max 24h)</div>
                    <div className="text-[11px] text-zinc-400 truncate mt-0.5">
                      Thuê theo giờ liên tục
                    </div>
                  </div>
                </div>
                <div className="pt-2 border-t border-white/5 flex items-center justify-between gap-2">
                  <span className="text-[10px] uppercase tracking-wider text-zinc-500 font-bold">Đơn giá</span>
                  <span className="text-xs sm:text-sm font-black font-mono text-cyan-400 whitespace-nowrap">
                    {pricePerHour.toLocaleString('vi-VN')} đ/Giờ
                  </span>
                </div>
              </button>
            )}

            {isLolKeoRank && (
              <button
                type="button"
                onClick={() => setKeoRankMode?.('BY_RANK')}
                className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-2.5 ${
                  isByRankMode
                    ? 'bg-amber-500/15 border-amber-400 ring-1 ring-amber-400/50 text-white shadow-lg shadow-amber-500/10'
                    : 'bg-zinc-900/70 border-zinc-800 text-zinc-400 hover:text-white hover:border-zinc-700'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                      isByRankMode
                        ? 'bg-amber-500/20 text-amber-300'
                        : 'bg-zinc-800 text-zinc-400'
                    }`}
                  >
                    <TrendingUp size={16} />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-extrabold leading-tight">Theo Rank Mục Tiêu</div>
                    <div className="text-[11px] text-zinc-400 truncate mt-0.5">
                      Từ Rank hiện tại ➔ mong muốn
                    </div>
                  </div>
                </div>
                <div className="pt-2 border-t border-white/5 flex items-center justify-between gap-2">
                  <span className="text-[10px] uppercase tracking-wider text-zinc-500 font-bold">Phạm vi</span>
                  <span className="text-xs font-extrabold text-amber-300 whitespace-nowrap">
                    Sắt ➔ Thách Đấu
                  </span>
                </div>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Bộ chọn Rank Hiện Tại -> Rank Mong Muốn (chỉ hiển thị khi chọn Theo Rank Mục Tiêu) */}
      {isByRankMode && (
        <div className="p-4 sm:p-5 rounded-2xl bg-zinc-950/80 border border-amber-500/30 space-y-5">
          <div>
            <div className="flex items-center justify-between gap-2 flex-wrap mb-2">
              <div className="text-xs font-bold uppercase tracking-wider text-zinc-300">
                1. Rank Hiện Tại Của Bạn <span className="text-red-500">*</span>
              </div>
              <span className="text-[11px] text-zinc-400">
                Tự động đồng bộ khi kiểm tra Riot ID (hoặc chọn thủ công bên dưới)
              </span>
            </div>
            <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
              {LOL_KEO_RANK_TIERS.slice(0, -1).map((tier) => {
                const selected = fromTierObj.id === tier.id;
                return (
                  <button
                    key={tier.id}
                    type="button"
                    onClick={() => {
                      setKeoRankFromTier?.(tier.id);
                      const currentTo = getLolTierById(keoRankToTier);
                      if (currentTo.index <= tier.index) {
                        const nextTier = LOL_KEO_RANK_TIERS[Math.min(LOL_KEO_RANK_TIERS.length - 1, tier.index + 1)];
                        setKeoRankToTier?.(nextTier.id);
                      }
                    }}
                    className={`p-1.5 sm:p-2.5 rounded-xl border flex flex-col items-center justify-center gap-1 sm:gap-1.5 transition-all cursor-pointer touch-manipulation ${
                      selected
                        ? 'bg-cyan-500/15 border-cyan-400 ring-1 ring-cyan-400/50 text-white shadow-md shadow-cyan-500/10'
                        : 'bg-zinc-900/70 border-zinc-800 text-zinc-400 hover:text-white hover:border-zinc-600'
                    }`}
                  >
                    <img src={tier.image} alt={tier.label} className="w-7 h-7 sm:w-9 sm:h-9 object-contain shrink-0" />
                    <span className="text-[10px] sm:text-[11px] font-bold leading-tight text-center">{tier.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-amber-300 mb-2">
              2. Rank Mong Muốn Đạt Được <span className="text-red-500">*</span>
            </div>
            <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
              {LOL_KEO_RANK_TIERS.map((tier) => {
                const disabled = tier.index <= fromTierObj.index;
                const selected = !disabled && getLolTierById(keoRankToTier).id === tier.id;
                return (
                  <button
                    key={tier.id}
                    type="button"
                    disabled={disabled}
                    onClick={() => setKeoRankToTier?.(tier.id)}
                    className={`p-1.5 sm:p-2.5 rounded-xl border flex flex-col items-center justify-center gap-1 sm:gap-1.5 transition-all touch-manipulation ${
                      disabled
                        ? 'bg-zinc-950/40 border-zinc-900 text-zinc-700 opacity-40 cursor-not-allowed'
                        : selected
                          ? 'bg-amber-500/15 border-amber-400 ring-1 ring-amber-400/50 text-white shadow-md shadow-amber-500/10 cursor-pointer'
                          : 'bg-zinc-900/70 border-zinc-800 text-zinc-300 hover:text-white hover:border-zinc-600 cursor-pointer'
                    }`}
                  >
                    <img src={tier.image} alt={tier.label} className="w-7 h-7 sm:w-9 sm:h-9 object-contain shrink-0" />
                    <span className="text-[10px] sm:text-[11px] font-bold leading-tight text-center">{tier.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {keoRankCalc?.valid && (
            <div className="p-3.5 rounded-xl bg-zinc-900/90 border border-zinc-800 space-y-2.5">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2 text-xs font-bold text-white">
                  <img src={keoRankCalc.fromTier.image} alt={keoRankCalc.fromTier.label} className="w-5 h-5 object-contain" />
                  <span>{keoRankCalc.fromTier.label}</span>
                  <ArrowRight size={13} className="text-amber-400" />
                  <img src={keoRankCalc.toTier.image} alt={keoRankCalc.toTier.label} className="w-5 h-5 object-contain" />
                  <span className="text-amber-300">{keoRankCalc.toTier.label}</span>
                </div>
                <div className="font-mono text-sm font-black text-emerald-400">
                  {keoRankCalc.totalPrice.toLocaleString('vi-VN')} đ
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {keoRankCalc.steps.map((st) => (
                  <span
                    key={st.key}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-zinc-950 border border-zinc-800 text-[10px] font-mono text-zinc-300"
                  >
                    <span>
                      {st.fromLabel} ➔ {st.toLabel}:
                    </span>
                    <strong className="text-cyan-300">{st.price.toLocaleString('vi-VN')}đ</strong>
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Bộ chọn số lượng (Số Trận / Số Giờ tối đa 24h) — ẨN khi chọn Theo Rank mục tiêu */}
      {isByRankMode ? null : isPerUnit ? (
        <div className="p-4 sm:p-5 rounded-2xl bg-zinc-950/80 border border-zinc-800 space-y-4">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-zinc-300">
                Chọn số lượng ({unitName})
              </div>
              <div className="text-[11px] text-zinc-500 mt-0.5">
                {isHourMode
                  ? `Chọn hoặc nhập trực tiếp từ ${minQty} đến tối đa ${maxQty} giờ`
                  : `Chọn nhanh hoặc nhập trực tiếp từ ${minQty} đến ${maxQty} ${unitName.toLowerCase()}`}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setQuantity(Math.max(minQty, quantity - 1))}
                disabled={quantity <= minQty}
                aria-label="Giảm số lượng"
                className="w-10 h-10 rounded-xl bg-zinc-900 hover:bg-zinc-800 disabled:opacity-40 border border-zinc-700 flex items-center justify-center text-white transition-colors cursor-pointer active:scale-95"
              >
                <Minus size={16} />
              </button>
              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                aria-label={`Số lượng ${unitName}`}
                value={quantity}
                onChange={(e) => {
                  const digits = e.target.value.replace(/\D/g, '');
                  if (!digits) {
                    setQuantity(minQty);
                    return;
                  }
                  const parsed = parseInt(digits, 10);
                  setQuantity(Math.min(maxQty, Math.max(minQty, parsed)));
                }}
                className="w-20 h-10 rounded-xl bg-zinc-900 border border-cyan-500/40 text-center text-base font-black font-mono tabular-nums text-white outline-none focus:border-cyan-400 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
              />
              <button
                type="button"
                onClick={() => setQuantity(Math.min(maxQty, quantity + 1))}
                disabled={quantity >= maxQty}
                aria-label="Tăng số lượng"
                className="w-10 h-10 rounded-xl bg-zinc-900 hover:bg-zinc-800 disabled:opacity-40 border border-zinc-700 flex items-center justify-center text-white transition-colors cursor-pointer active:scale-95"
              >
                <Plus size={16} />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
            {presets
              .filter((p) => p >= minQty && p <= maxQty)
              .map((p) => {
                const active = quantity === p;
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setQuantity(p)}
                    className={`min-h-[40px] px-2 py-2 rounded-xl border text-xs font-bold transition-all cursor-pointer tabular-nums whitespace-nowrap ${
                      active
                        ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200 shadow-sm'
                        : 'bg-zinc-900/80 border-zinc-800 text-zinc-400 hover:text-white hover:border-zinc-700'
                    }`}
                  >
                    {p} {isHourMode ? 'giờ' : unitName}
                  </button>
                );
              })}
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-zinc-800/80 text-xs">
            <span className="text-zinc-400">
              Tạm tính ({quantity} {unitName} × {unitPrice.toLocaleString('vi-VN')} đ):
            </span>
            <span className="text-base font-black font-mono text-cyan-400 tabular-nums">
              {(quantity * unitPrice).toLocaleString('vi-VN')} đ
            </span>
          </div>
        </div>
      ) : !isAovTopTuong ? (
        <div className="p-4 sm:p-5 rounded-2xl bg-zinc-950/80 border border-zinc-800 flex items-center justify-between gap-3">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-zinc-300">
              Giá Trọn Gói Dịch Vụ
            </div>
            <div className="text-[11px] text-zinc-500 mt-0.5">
              Thanh toán trọn gói 100% qua ký quỹ Escrow an toàn
            </div>
          </div>
          <div className="text-lg sm:text-xl font-black font-mono text-emerald-400 whitespace-nowrap tabular-nums">
            {unitPrice.toLocaleString('vi-VN')} đ
          </div>
        </div>
      ) : null}

      {/* Chọn Tướng mục tiêu (Bắt buộc cho gói Top Tướng Liên Quân) */}
      {/* Thông số riêng cho AOV Top Tướng: Rank + Bậc + Số sao, Lực chiến & Cục Top mong muốn */}
      {isAovTopTuong && (
        <div className="space-y-4">
          <div className="p-4 sm:p-5 rounded-2xl bg-zinc-950/80 border border-zinc-800 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-zinc-300">
                  1. Rank Hiện Tại &amp; Điểm Lực Chiến <span className="text-red-500">*</span>
                </div>
                <p className="text-[11px] text-zinc-500 mt-0.5">
                  Chọn bậc Rank hiện tại bằng huy hiệu bên dưới, sau đó nhập số sao và lực chiến tướng.
                </p>
              </div>
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-zinc-900 border border-cyan-500/30 shrink-0 self-start sm:self-auto">
                <img
                  src={activeTierObj.image}
                  alt={activeTierObj.id}
                  className="w-6 h-6 object-contain shrink-0"
                />
                <span className="text-xs font-bold text-cyan-300 whitespace-nowrap">{topCurrentRank}</span>
              </div>
            </div>

            {/* Lưới chọn Bậc Rank bằng Ảnh Huy Hiệu */}
            <div>
              <label className="text-[11px] font-bold text-zinc-400 block mb-2">
                Chọn Bậc Rank Hiện Tại
              </label>
              <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-9 gap-2">
                {AOV_TOP_TIERS.map((tier) => {
                  const selected = aovTier === tier.id;
                  return (
                    <button
                      key={tier.id}
                      type="button"
                      onClick={() => {
                        setAovTier(tier.id);
                        if (tier.divisions.length > 0 && !tier.divisions.includes(aovDivision)) {
                          setAovDivision(tier.divisions[0]);
                        }
                      }}
                      className={`p-2 rounded-xl border flex flex-col items-center justify-center gap-1.5 transition-all cursor-pointer touch-manipulation ${
                        selected
                          ? 'bg-cyan-500/15 border-cyan-400 ring-1 ring-cyan-400/50 text-white shadow-md shadow-cyan-500/10'
                          : 'bg-zinc-900/70 border-zinc-800 text-zinc-400 hover:text-white hover:border-zinc-600'
                      }`}
                    >
                      <img
                        src={tier.image}
                        alt={tier.id}
                        className="w-9 h-9 sm:w-10 sm:h-10 object-contain shrink-0"
                      />
                      <span className="text-[10px] font-bold leading-tight text-center">
                        {tier.id}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Chọn Bậc (V/IV/III/II/I) & Số sao hiện tại */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {activeTierObj.divisions.length > 0 && (
                <div>
                  <label className="text-[11px] font-bold text-zinc-400 block mb-1.5">
                    Phân Bậc ({activeTierObj.id})
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {activeTierObj.divisions.map((div) => {
                      const active = aovDivision === div;
                      return (
                        <button
                          key={div}
                          type="button"
                          onClick={() => setAovDivision(div)}
                          className={`min-w-[46px] min-h-[42px] px-3 py-1.5 rounded-xl border text-xs font-extrabold transition-all cursor-pointer ${
                            active
                              ? 'bg-blue-600/25 border-blue-500 text-white shadow-sm'
                              : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white hover:border-zinc-700'
                          }`}
                        >
                          {div}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div>
                <label className="text-[11px] font-bold text-zinc-400 block mb-1.5">
                  Số sao hiện tại
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setAovStars(String(Math.max(0, Number(aovStars || 0) - 1)))}
                    className="w-11 h-11 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-white flex items-center justify-center cursor-pointer shrink-0"
                  >
                    <Minus size={15} />
                  </button>
                  <input
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    value={aovStars}
                    onChange={(e) => {
                      const clean = e.target.value.replace(/\D/g, '');
                      const max = activeTierObj.maxStars;
                      if (!clean) {
                        setAovStars('0');
                        return;
                      }
                      const num = Math.min(max, Number(clean));
                      setAovStars(String(num));
                    }}
                    placeholder="VD: 1"
                    className="flex-1 min-w-0 min-h-[44px] bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-center text-base sm:text-sm text-white font-mono font-bold outline-none focus:border-cyan-500"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setAovStars(String(Math.min(activeTierObj.maxStars, Number(aovStars || 0) + 1)))
                    }
                    className="w-11 h-11 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-white flex items-center justify-center cursor-pointer shrink-0"
                  >
                    <Plus size={15} />
                  </button>
                </div>
              </div>
            </div>

            <div>
              <label className="text-[11px] font-bold text-zinc-400 block mb-1.5">
                Điểm lực chiến hiện tại của Tướng <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <Zap size={16} className="text-amber-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  value={topCurrentPower}
                  onChange={(e) => setTopCurrentPower?.(e.target.value.replace(/\D/g, ''))}
                  placeholder="VD: 4500 hoặc 11200"
                  className="w-full min-h-[46px] bg-zinc-900 border border-zinc-700 rounded-xl pl-10 pr-24 py-2.5 text-base sm:text-sm text-white font-mono font-bold outline-none focus:border-amber-500"
                />
                <span className="text-[11px] font-bold text-zinc-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none">
                  Lực chiến
                </span>
              </div>
            </div>

            {/* Tải ảnh chụp màn hình Tướng trong game để xác minh Rank & Lực chiến */}
            <div className="pt-1">
              <label className="text-[11px] font-bold text-zinc-400 block mb-1.5">
                Ảnh chụp màn hình Tướng trong game (Rank &amp; Chiến lực) <span className="text-red-500">*</span>
              </label>
              <p className="text-[11px] text-zinc-500 mb-2.5">
                Tải ảnh hồ sơ Tướng hoặc giao diện Xếp hạng hiển thị rõ Rank, số sao và điểm Chiến lực để Booster báo giá chính xác và tránh lệch thông số.
              </p>

              {topProofImage ? (
                <div className="relative rounded-xl border border-emerald-500/30 bg-zinc-900/90 p-2.5 flex flex-col sm:flex-row sm:items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setPreviewProofOpen(true)}
                    className="relative w-full sm:w-36 h-24 rounded-lg overflow-hidden border border-zinc-700 bg-black shrink-0 group cursor-pointer"
                  >
                    <img
                      src={topProofImage}
                      alt="Ảnh xác minh Tướng & Rank"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                    />
                    <span className="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-[11px] font-bold gap-1">
                      <Eye size={13} /> Phóng to
                    </span>
                  </button>
                  <div className="flex-1 min-w-0 space-y-2">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-400">
                      <CheckCircle2 size={14} className="shrink-0" />
                      <span>Đã tải ảnh xác minh thông số</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-xs font-bold text-zinc-200 cursor-pointer transition-colors">
                        {isUploadingTopProof ? (
                          <Loader2 size={13} className="animate-spin" />
                        ) : (
                          <Upload size={13} />
                        )}
                        <span>Đổi ảnh</span>
                        <input
                          type="file"
                          accept="image/*"
                          disabled={isUploadingTopProof}
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f && onUploadTopProof) onUploadTopProof(f);
                            e.currentTarget.value = '';
                          }}
                          className="hidden"
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() => setTopProofImage?.('')}
                        className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-xs font-bold text-rose-400 cursor-pointer transition-colors"
                      >
                        <Trash2 size={13} />
                        <span>Xóa ảnh</span>
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <label className="flex flex-col sm:flex-row items-center justify-center gap-3 p-4 rounded-xl border-2 border-dashed border-zinc-700 hover:border-cyan-500/60 bg-zinc-900/50 hover:bg-zinc-900/80 transition-all cursor-pointer min-h-[88px]">
                  {isUploadingTopProof ? (
                    <Loader2 size={22} className="text-cyan-400 animate-spin shrink-0" />
                  ) : (
                    <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400 shrink-0">
                      <Camera size={18} />
                    </div>
                  )}
                  <div className="text-center sm:text-left">
                    <div className="text-xs font-bold text-zinc-200">
                      {isUploadingTopProof
                        ? 'Đang tải ảnh lên hệ thống...'
                        : 'Nhấn để chọn hoặc chụp ảnh màn hình Tướng'}
                    </div>
                    <div className="text-[11px] text-zinc-500 mt-0.5">
                      Hỗ trợ PNG, JPG, WEBP (tối đa 5MB)
                    </div>
                  </div>
                  <input
                    type="file"
                    accept="image/*"
                    disabled={isUploadingTopProof}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f && onUploadTopProof) onUploadTopProof(f);
                      e.currentTarget.value = '';
                    }}
                    className="hidden"
                  />
                </label>
              )}

              <ImageLightbox
                isOpen={previewProofOpen && Boolean(topProofImage)}
                src={topProofImage}
                alt="Ảnh chụp màn hình Tướng trong game"
                title="Ảnh xác minh thông số Tướng & Rank"
                onClose={() => setPreviewProofOpen(false)}
              />
            </div>
          </div>

          {/* Chọn Cục Top Tướng Mong Muốn */}
          <div className="p-4 sm:p-5 rounded-2xl bg-zinc-950/80 border border-zinc-800 space-y-3">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-zinc-300">
                2. Chọn Cục Top Mong Muốn <span className="text-red-500">*</span>
              </div>
              <p className="text-[11px] text-zinc-500 mt-0.5">
                Rê chuột hoặc chạm vào từng huy hiệu để xem chi tiết danh hiệu Cục Top.
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5">
              {AOV_TOP_BADGES.map((badge) => {
                const selected = topTargetBadge === badge.id;
                return (
                  <button
                    key={badge.id}
                    type="button"
                    title={badge.tooltip}
                    onClick={() => setTopTargetBadge?.(badge.id)}
                    className={`group relative p-3 rounded-2xl border text-center transition-all cursor-pointer flex flex-col items-center justify-center gap-2 min-h-[112px] touch-manipulation ${
                      selected
                        ? 'bg-amber-500/15 border-amber-400 ring-1 ring-amber-400/50 text-white shadow-lg shadow-amber-500/10'
                        : 'bg-zinc-900/70 border-zinc-800 text-zinc-300 hover:border-zinc-600 hover:bg-zinc-900'
                    }`}
                  >
                    <img
                      src={badge.image}
                      alt={badge.label}
                      className="w-12 h-12 object-contain shrink-0 transition-transform duration-200 group-hover:scale-110"
                    />
                    <span className="text-[11px] font-bold leading-tight">{badge.label}</span>

                    {/* Tooltip */}
                    <span className="pointer-events-none opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-150 absolute -top-2 left-1/2 -translate-x-1/2 -translate-y-full z-30 w-44 px-2.5 py-1.5 rounded-lg bg-zinc-950 border border-zinc-700 text-[10px] font-medium text-zinc-200 shadow-xl text-center">
                      {badge.tooltip}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {customConfig.requireChampionSelect && (
        <div className="p-4 sm:p-5 rounded-2xl bg-zinc-950/80 border border-amber-500/30 space-y-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                <Swords size={14} />
                <span>
                  Chọn Tướng Cần Cày <span className="text-red-500">*</span>
                </span>
              </div>
              <p className="text-[11px] text-zinc-400 mt-0.5">
                Chọn vị tướng bạn muốn Booster đánh lên cục Top / điểm chiến lực (không tính thêm phụ phí).
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenChampionModal}
              className="min-h-[40px] px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-extrabold text-xs transition-colors cursor-pointer shrink-0"
            >
              {selectedChampions.length > 0 ? 'Đổi Tướng' : 'Chọn Tướng'}
            </button>
          </div>

          {selectedChampions.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {selectedChampions.map((champ) => {
                const matched = championsList.find(
                  (c) =>
                    c.name?.toLowerCase() === champ.toLowerCase() ||
                    c.id?.toLowerCase() === champ.toLowerCase(),
                );
                const imgSrc = matched?.imageUrl || matched?.image;
                return (
                  <span
                    key={champ}
                    className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-amber-500/15 border border-amber-500/40 text-amber-200 text-xs font-bold"
                  >
                    {imgSrc ? (
                      <img
                        src={imgSrc}
                        alt={champ}
                        className="w-6 h-6 rounded-full object-cover border border-amber-400/50 shrink-0"
                      />
                    ) : (
                      <CheckCircle2 size={14} className="text-amber-400 shrink-0" />
                    )}
                    <span>{champ}</span>
                  </span>
                );
              })}
            </div>
          ) : (
            <div className="text-xs text-amber-400/90 bg-amber-500/5 border border-amber-500/20 rounded-xl px-3 py-2">
              Chưa chọn tướng. Vui lòng bấm &quot;Chọn Tướng&quot; trước khi đặt đơn.
            </div>
          )}
        </div>
      )}

      {/* Server & Loại Xếp Hạng (ẩn đối với Top Tướng Liên Quân vì mặc định VN & Booster tự chọn chế độ; ẩn Loại Xếp Hạng đối với Slot Cầm Acc) */}
      {!isAovTopTuong && (
      <div className={`grid grid-cols-1 ${showQueueSelector ? 'sm:grid-cols-2' : ''} gap-3`}>
        <div>
          <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider block mb-1.5">
            Máy Chủ (Server)
          </label>
          <button
            type="button"
            onClick={() => setIsServerModalOpen(true)}
            className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 hover:border-zinc-700 flex items-center justify-between gap-2 text-left transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <ServerFlag code={currentServerObj.code} />
              <span className="text-sm font-bold text-white truncate">
                {currentServerObj.name}
              </span>
            </div>
            <ChevronDown size={16} className="text-zinc-500 shrink-0" />
          </button>
        </div>

        {showQueueSelector && (
          <div>
            <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider block mb-1.5">
              Chế Độ / Xếp Hạng
            </label>
            <div className="grid grid-cols-2 gap-2">
              {queueOptions.map((q) => (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setQueueType(q.id)}
                  className={`min-h-[46px] px-3 py-2 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                    queueType === q.id
                      ? 'bg-blue-600/20 border-blue-500 text-blue-200'
                      : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-white'
                  }`}
                >
                  {q.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
      )}

      {/* Quy định & Cam kết Kéo Rank (2 bên Customer & Booster cùng thống nhất) */}
      {isLolKeoRank && (
        <div className="p-3.5 sm:p-5 rounded-2xl bg-amber-500/[0.06] border border-amber-500/40 space-y-3 shadow-lg shadow-amber-500/5">
          <div className="flex items-center gap-2">
            <ShieldCheck size={17} className="text-amber-400 shrink-0" />
            <div className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-amber-300">
              Quy Định &amp; Cam Kết Kéo Rank (2 Bên Thống Nhất)
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {KEO_RANK_POLICIES.map((pol, idx) => (
              <div
                key={pol.id}
                className="p-2.5 sm:p-3 rounded-xl bg-zinc-950/80 border border-amber-500/20 space-y-1"
              >
                <div className="text-xs font-extrabold text-amber-300">
                  {idx + 1}. {pol.title}
                </div>
                <p className="text-[11px] text-amber-100/80 leading-snug">{pol.summary}</p>
              </div>
            ))}
          </div>

          <label className="flex items-start gap-2.5 p-3 rounded-xl bg-amber-500/15 border border-amber-400/50 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={keoRankPolicyAccepted}
              onChange={(e) => setKeoRankPolicyAccepted?.(e.target.checked)}
              className="w-4 h-4 mt-0.5 rounded border-amber-400 bg-zinc-900 text-amber-400 focus:ring-0 shrink-0"
            />
            <span className="text-xs font-bold text-amber-200 leading-snug">
              Tôi đã đọc &amp; đồng ý Quy định Kéo Rank ở trên (troll/AFK, dừng giữa chừng tính theo chặng đạt được). <span className="text-red-400">*</span>
            </span>
          </label>
        </div>
      )}
    </div>
  );
}
