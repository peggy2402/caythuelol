import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Image from 'next/image';
import {
  Gamepad2,
  Medal,
  Shield,
  ShieldCheck,
  Tag,
  Loader2,
  X,
  ArrowRight,
} from 'lucide-react';
import { toast } from 'sonner';
import ServerFlag from '@/components/ServerFlag';
import { GameDefinition, getPlacementTiers } from '@/lib/games';
import { AddonSelections } from '@/lib/rank-calculator';
import { getLaneMeta } from '@/lib/lanes';
import { getAovHighRankByStars } from '@/lib/aov';
import { LolServer, TIER_CONFIG } from '../../constants/bookingConfig';
import { ProviderLogo } from '../ProviderLogo';
import { StarIcon, renderWithStarIcon } from '../StarIcon';

interface OrderSummarySidebarProps {
  isPromotion: boolean;
  isMatches: boolean;
  isPlacements: boolean;
  isLeveling?: boolean;
  currentLevel?: number;
  desiredLevel?: number;
  levelingMaxCap?: number;
  isCoaching?: boolean;
  coachingTypeLabel?: string;
  coachingHours?: number;
  coachingUnit?: string;
  discordId?: string;
  isCustomService?: boolean;
  customServiceName?: string;
  customPricingType?: string;
  customUnitName?: string;
  customQuantity?: number;
  isDuoIngameCustom?: boolean;
  isPointBoost: boolean;
  isAov: boolean;
  isValorant: boolean;
  isRankBoost: boolean;
  isRiotGame: boolean;
  serviceSlug: string;
  pointUnit: string;
  matchCount: number;
  placementMatches: number;
  gainedPoints: number;
  calculation: any;
  selectedPromo: any;
  queueType: string;
  unitPrice: number;
  currentServerObj: LolServer;
  previousSeasonRank: string;
  placementEffectivePricePerMatch: number;
  isSelectedAovHighStar: boolean;
  selectedPointTierObj: any;
  aovOddStartStep: any;
  aovOddCurrentStarsInDiv: number;
  aovOddStarsToAdd: number;
  aovOddTargetRank: any;
  currentPoints: number;
  desiredPoints: number;
  aovStarCalc: any;
  segmentRate: number;
  currentTierMeta: any;
  currentRankObj: any;
  desiredTierMeta: any;
  desiredRankObj: any;
  activeGainOptions: any[];
  lpGain: string;
  accountType: string;
  currentAccountTypeObj: any;
  addons: AddonSelections;
  game: GameDefinition;
  couponCode: string;
  setCouponCode: (code: string) => void;
  handleApplyCoupon: () => void;
  isApplyingCoupon: boolean;
  appliedCoupon: any;
  setAppliedCoupon: (coupon: any) => void;
  discountAmount: number;
  platformFeePercent: number;
  serviceFee: number;
  finalPrice: number;
  finalDeposit: number;
  effectiveDepositPercent: number;
  isSubmitting: boolean;
  isPointInvalid: boolean;
  checkedAccount: any;
  handlePlaceOrder: () => void;
  isQuoteOrder?: boolean;
  quoteSummary?: {
    currentRank?: string;
    currentPower?: string;
    championName?: string;
    targetBadgeLabel?: string;
    targetBadgeImage?: string;
  };
}

export function OrderSummarySidebar({
  isPromotion,
  isMatches,
  isPlacements,
  isLeveling = false,
  currentLevel = 1,
  desiredLevel = 30,
  levelingMaxCap = 30,
  isCoaching = false,
  coachingTypeLabel = 'Kèm Trực Tiếp (Live)',
  coachingHours = 2,
  coachingUnit = 'Giờ',
  discordId = '',
  isCustomService = false,
  customServiceName = 'Dịch Vụ Tùy Chỉnh',
  customPricingType = 'PER_UNIT',
  customUnitName = 'Trận',
  customQuantity = 1,
  isDuoIngameCustom = false,
  isPointBoost,
  isAov,
  isValorant,
  isRankBoost,
  isRiotGame,
  serviceSlug,
  pointUnit,
  matchCount,
  placementMatches,
  gainedPoints,
  calculation,
  selectedPromo,
  queueType,
  unitPrice,
  currentServerObj,
  previousSeasonRank,
  placementEffectivePricePerMatch,
  isSelectedAovHighStar,
  selectedPointTierObj,
  aovOddStartStep,
  aovOddCurrentStarsInDiv,
  aovOddStarsToAdd,
  aovOddTargetRank,
  currentPoints,
  desiredPoints,
  aovStarCalc,
  segmentRate,
  currentTierMeta,
  currentRankObj,
  desiredTierMeta,
  desiredRankObj,
  activeGainOptions,
  lpGain,
  accountType,
  currentAccountTypeObj,
  addons,
  game,
  couponCode,
  setCouponCode,
  handleApplyCoupon,
  isApplyingCoupon,
  appliedCoupon,
  setAppliedCoupon,
  discountAmount,
  platformFeePercent,
  serviceFee,
  finalPrice,
  finalDeposit,
  effectiveDepositPercent,
  isSubmitting,
  isPointInvalid,
  checkedAccount,
  handlePlaceOrder,
  isQuoteOrder = false,
  quoteSummary,
}: OrderSummarySidebarProps) {
  const [mounted, setMounted] = useState(false);
  const [isKeyboardOpen, setIsKeyboardOpen] = useState(false);
  const [isFooterVisible, setIsFooterVisible] = useState(false);
  const summaryFooterRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Ẩn thanh Sticky Bottom Bar trên iOS/Android khi bàn phím ảo đang mở (focus input/textarea/select)
  // Tránh triệt để lỗi WebKit đẩy position:fixed trôi lơ lửng giữa màn hình
  useEffect(() => {
    const isEditable = (el: EventTarget | null): boolean => {
      if (!(el instanceof HTMLElement)) return false;
      const tag = el.tagName;
      if (tag === 'INPUT') {
        const inputType = ((el as HTMLInputElement).type || '').toLowerCase();
        if (['checkbox', 'radio', 'button', 'submit', 'reset', 'file'].includes(inputType)) {
          return false;
        }
      }
      return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable;
    };

    const handleFocusIn = (e: FocusEvent) => {
      if (isEditable(e.target)) setIsKeyboardOpen(true);
    };
    const handleFocusOut = () => {
      setTimeout(() => {
        if (!isEditable(document.activeElement)) {
          setIsKeyboardOpen(false);
        }
      }, 120);
    };

    document.addEventListener('focusin', handleFocusIn);
    document.addEventListener('focusout', handleFocusOut);
    return () => {
      document.removeEventListener('focusin', handleFocusIn);
      document.removeEventListener('focusout', handleFocusOut);
    };
  }, []);

  // Tự ẩn thanh Sticky Bottom Bar khi người dùng đã cuộn xuống tới nút Đặt ngay trong Card Tóm Tắt
  useEffect(() => {
    const el = summaryFooterRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        setIsFooterVisible(Boolean(entries[0]?.isIntersecting));
      },
      { threshold: 0.15 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const isOrderDisabled = isQuoteOrder
    ? isSubmitting
    : isSubmitting ||
      calculation.totalPrice <= 0 ||
      isPointInvalid ||
      (isMatches && (matchCount < 1 || matchCount > 10)) ||
      (isPlacements && (placementMatches < 1 || placementMatches > 5));

  const submitButtonLabel = isQuoteOrder
    ? 'Nhận báo giá'
    : isRiotGame && (isRankBoost || isPointBoost || isPromotion || isLeveling || serviceSlug === 'net-wins') && !checkedAccount
      ? 'Cần Kiểm Tra Riot *'
      : isCoaching
        ? 'Đặt Coaching Ngay'
        : 'Đặt Cày Ngay';

  const showFloatingMobileBar = mounted && !isKeyboardOpen && !isFooterVisible;

  return (
    <>
      {/* CỘT PHẢI: BẢNG GIÁ TỔNG, CHI TIẾT BƯỚC NHẢY & THANH TOÁN ESCROW (Sticky trên Desktop xl+, tự giãn full chiều cao trên Mobile) */}
      <div className="xl:col-span-5 xl:sticky xl:top-24 self-start z-20 min-w-0">
        <div className="bg-zinc-900/90 border border-white/10 rounded-2xl sm:rounded-3xl shadow-2xl backdrop-blur-xl flex flex-col xl:max-h-[calc(100dvh-7rem)] xl:overflow-hidden">
          {/* 1. HEADER CỐ ĐỊNH Ở ĐẦU CARD */}
          <div className="p-3.5 sm:p-5 pb-3 border-b border-white/5 flex items-center justify-between gap-2 shrink-0 bg-zinc-900/60 rounded-t-2xl sm:rounded-t-3xl">
            <h3 className="text-sm sm:text-base font-extrabold text-white flex items-center justify-between gap-2.5 w-full min-w-0">
              <span className="min-w-0 flex-1 leading-snug">
                {isCoaching
                  ? 'Tóm Tắt Huấn Luyện Coaching 1-1'
                  : isCustomService
                  ? `Tóm Tắt: ${customServiceName}`
                  : isPromotion
                  ? 'Tóm Tắt Chuỗi Thăng Hạng'
                  : isLeveling
                  ? `Tóm Tắt Cày Cấp 1–${levelingMaxCap}`
                  : isMatches
                  ? 'Tóm Tắt Đơn Cày Trận Thắng'
                  : isPlacements
                  ? 'Tóm Tắt Phân Hạng Đầu Mùa'
                  : isPointBoost
                  ? isAov
                    ? 'Tóm Tắt Đơn Cày Rank Cao Cấp'
                    : `Tóm Tắt Đơn Cày Điểm ${pointUnit}`
                  : 'Tóm Tắt Đơn Cày Rank'}
              </span>
              <span className="text-[11px] sm:text-xs font-bold px-2.5 py-0.5 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20 whitespace-nowrap shrink-0">
                {isCoaching
                  ? `${coachingHours} ${coachingUnit}`
                  : isCustomService
                  ? customPricingType === 'BY_RANK_TIER'
                    ? customUnitName
                    : customPricingType === 'FIXED'
                    ? 'Trọn gói'
                    : `${customQuantity} ${customUnitName}`
                  : isPromotion
                  ? 'Chuỗi Thăng Hạng'
                  : isLeveling
                  ? `+${Math.max(0, desiredLevel - currentLevel)} cấp độ`
                  : isMatches
                  ? `${matchCount} trận thắng`
                  : isPlacements
                  ? `${placementMatches} trận phân hạng`
                  : isPointBoost
                  ? `${gainedPoints} ${pointUnit} (+${gainedPoints})`
                  : `${calculation.stepsCount} bậc thăng hạng`}
              </span>
            </h3>
          </div>

          {/* 2. KHU VỰC CUỘN ĐỘC LẬP (chỉ cuộn nội bộ trên Desktop xl+; trên Mobile cuộn mượt theo trang) */}
          <div className="xl:flex-1 xl:min-h-0 xl:overflow-y-auto p-3.5 sm:p-5 space-y-4 custom-dark-scrollbar">
            {/* Chi tiết lộ trình */}
            <div className="p-3 sm:p-3.5 rounded-2xl bg-zinc-950/80 border border-white/5 space-y-2 text-xs">
            {isCoaching ? (
              <>
                <div className="flex justify-between items-start gap-2 text-zinc-300">
                  <span className="shrink-0">Hình thức:</span>
                  <span className="font-bold text-sky-300 text-right min-w-0 break-words">{coachingTypeLabel}</span>
                </div>
                <div className="flex justify-between items-center gap-2 text-zinc-400">
                  <span className="shrink-0">Thời lượng:</span>
                  <span className="font-bold text-white font-mono whitespace-nowrap shrink-0">
                    {coachingHours} {coachingUnit}
                  </span>
                </div>
                <div className="flex justify-between items-center gap-2 text-zinc-400">
                  <span className="shrink-0">Đơn giá:</span>
                  <span className="font-mono text-zinc-200 whitespace-nowrap shrink-0">
                    {unitPrice.toLocaleString('vi-VN')} đ / {coachingUnit}
                  </span>
                </div>
                <div className="flex justify-between items-center gap-2 text-zinc-400">
                  <span className="shrink-0">Máy chủ:</span>
                  <span className="text-zinc-200 flex items-center gap-1.5 min-w-0">
                    <ServerFlag code={currentServerObj.code} size="sm" />
                    <span className="truncate">{currentServerObj.name} ({currentServerObj.code})</span>
                  </span>
                </div>
                {discordId.trim() && (
                  <div className="flex justify-between items-center gap-2 text-zinc-400">
                    <span className="shrink-0">Discord ID:</span>
                    <span className="font-mono font-bold text-indigo-300 truncate max-w-[170px]">
                      {discordId.trim()}
                    </span>
                  </div>
                )}
                <div className="flex justify-between items-center gap-2 text-zinc-400">
                  <span className="shrink-0">Bảo mật:</span>
                  <span className="font-semibold text-emerald-400 text-right">Không cần mật khẩu game</span>
                </div>
              </>
            ) : isCustomService ? (
              <>
                <div className="flex justify-between items-start gap-2 text-zinc-300">
                  <span className="shrink-0">Gói dịch vụ:</span>
                  <span className="font-bold text-cyan-300 text-right min-w-0 break-words">
                    {customServiceName}
                  </span>
                </div>
                <div className="flex justify-between items-center gap-2 text-zinc-400">
                  <span className="shrink-0">
                    {customPricingType === 'BY_RANK_TIER' ? 'Mục tiêu Rank:' : 'Số lượng:'}
                  </span>
                  <span className="font-bold text-white font-mono whitespace-nowrap shrink-0">
                    {customPricingType === 'BY_RANK_TIER'
                      ? customUnitName
                      : customPricingType === 'FIXED'
                      ? 'Trọn gói 100%'
                      : `${customQuantity} ${customUnitName}`}
                  </span>
                </div>
                {customPricingType !== 'FIXED' && customPricingType !== 'BY_RANK_TIER' && (
                  <div className="flex justify-between items-center gap-2 text-zinc-400">
                    <span className="shrink-0">Đơn giá:</span>
                    <span className="font-mono text-zinc-200 whitespace-nowrap shrink-0">
                      {unitPrice.toLocaleString('vi-VN')} đ / {customUnitName}
                    </span>
                  </div>
                )}
                <div className="flex justify-between items-center gap-2 text-zinc-400">
                  <span className="shrink-0">Máy chủ:</span>
                  <span className="text-zinc-200 flex items-center gap-1.5 min-w-0">
                    <ServerFlag code={currentServerObj.code} size="sm" />
                    <span className="truncate">{currentServerObj.name} ({currentServerObj.code})</span>
                  </span>
                </div>
                {isDuoIngameCustom && (
                  <div className="flex justify-between items-center gap-2 text-zinc-400">
                    <span className="shrink-0">Bảo mật:</span>
                    <span className="font-semibold text-emerald-400 text-right">
                      Chơi cùng — Không cần mật khẩu
                    </span>
                  </div>
                )}
              </>
            ) : isPromotion ? (
              <>
                <div className="flex justify-between items-center gap-2 text-zinc-300">
                  <span className="shrink-0">Chuỗi thăng hạng:</span>
                  <span className="font-bold text-white flex items-center gap-1.5 whitespace-nowrap shrink-0">
                    <span className="text-amber-400">{selectedPromo.fromLabel}</span>
                    <span>➔</span>
                    <span className="text-emerald-400">{selectedPromo.toLabel}</span>
                  </span>
                </div>
                <div className="flex justify-between items-center gap-2 text-zinc-400">
                  <span className="shrink-0">Loại hình:</span>
                  <span className="font-bold text-zinc-200 text-right">Chuỗi BO3/BO5 Bậc I</span>
                </div>
                <div className="flex justify-between items-start gap-2 text-zinc-400">
                  <span className="shrink-0">Cam kết:</span>
                  <span className="font-medium text-emerald-400 text-right">Đạt {selectedPromo.toLabel} an toàn</span>
                </div>
              </>
            ) : isLeveling ? (
              <>
                <div className="flex justify-between items-center gap-2 text-zinc-300">
                  <span className="shrink-0">Lộ trình cấp độ:</span>
                  <span className="font-bold text-white font-mono flex items-center gap-1.5 whitespace-nowrap shrink-0">
                    <span className="text-zinc-300">Lv. {currentLevel}</span>
                    <span className="text-cyan-400">→</span>
                    <span className="text-emerald-400">Lv. {desiredLevel}</span>
                  </span>
                </div>
                <div className="flex justify-between items-center gap-2 text-zinc-400">
                  <span className="shrink-0">Số cấp cần cày:</span>
                  <span className="font-bold text-amber-300 font-mono whitespace-nowrap shrink-0">
                    +{Math.max(0, desiredLevel - currentLevel)} cấp
                  </span>
                </div>
                <div className="flex justify-between items-center gap-2 text-zinc-400">
                  <span className="shrink-0">Đơn giá / cấp:</span>
                  <span className="font-mono text-zinc-200 whitespace-nowrap shrink-0">
                    {unitPrice.toLocaleString('vi-VN')} đ / cấp
                  </span>
                </div>
                <div className="flex justify-between items-start gap-2 text-zinc-400">
                  <span className="shrink-0">Mục tiêu:</span>
                  <span className="font-medium text-emerald-400 text-right min-w-0">
                    {desiredLevel >= levelingMaxCap
                      ? `Mở khóa Đấu Xếp Hạng (Lv. ${levelingMaxCap})`
                      : `Đạt Level ${desiredLevel} (Cày tay 100%)`}
                  </span>
                </div>
              </>
            ) : isMatches ? (
              <>
                <div className="flex justify-between items-start gap-2 text-zinc-300">
                  <span className="shrink-0">Dịch vụ:</span>
                  <span className="font-bold text-white flex items-center gap-1.5 text-right min-w-0">
                    <Gamepad2 size={13} className="text-emerald-400 shrink-0" />
                    <span className="truncate">Cày Rank · Theo Số Trận Thắng</span>
                  </span>
                </div>
                <div className="flex justify-between items-center gap-2 text-zinc-400">
                  <span className="shrink-0">Số lượng:</span>
                  <span className="font-extrabold text-emerald-400 text-sm whitespace-nowrap shrink-0">
                    {matchCount} trận thắng
                  </span>
                </div>
                <div className="flex justify-between items-center gap-2 text-zinc-400">
                  <span className="shrink-0">{isValorant || isAov ? 'Chế độ:' : 'Hàng chờ:'}</span>
                  <span className="font-semibold text-zinc-200 text-right">
                    {isValorant
                      ? 'Đấu Xếp Hạng (Competitive)'
                      : isAov
                        ? 'Đấu Hạng (Rank)'
                        : queueType === 'FLEX'
                          ? 'Linh Hoạt (Flex)'
                          : 'Đơn / Đôi'}
                  </span>
                </div>
                <div className="flex justify-between items-center gap-2 text-zinc-400">
                  <span className="shrink-0">Đơn giá:</span>
                  <span className="font-mono text-zinc-300 whitespace-nowrap shrink-0">
                    {unitPrice.toLocaleString('vi-VN')} đ / trận thắng
                  </span>
                </div>
                {!isValorant && !isAov && (
                  <div className="flex justify-between items-center gap-2 text-zinc-400">
                    <span className="shrink-0">Máy chủ (Server):</span>
                    <span className="text-zinc-200 flex items-center gap-1.5 min-w-0">
                      <ServerFlag code={currentServerObj.code} size="sm" />
                      <span className="truncate">{currentServerObj.name} ({currentServerObj.code})</span>
                    </span>
                  </div>
                )}
                <div className="flex justify-between items-start gap-2 text-zinc-400">
                  <span className="shrink-0">Cam kết:</span>
                  <span className="text-emerald-400 font-semibold text-xs text-right min-w-0">
                    Đủ {matchCount} trận thắng (Đánh bù nếu thua)
                  </span>
                </div>
              </>
            ) : isPlacements ? (
              <>
                <div className="flex justify-between items-center gap-2 text-zinc-300">
                  <span className="shrink-0">Dịch vụ:</span>
                  <span className="font-bold text-white flex items-center gap-1.5 whitespace-nowrap shrink-0">
                    <Medal size={13} className="text-amber-400 shrink-0" />
                    <span>{isValorant ? 'Phân Hạng Valorant' : 'Phân Hạng Đầu Mùa'}</span>
                  </span>
                </div>
                <div className="flex justify-between items-center gap-2 text-zinc-400">
                  <span className="shrink-0">Rank mùa trước:</span>
                  <span className="font-bold text-amber-400 text-right min-w-0 truncate">
                    {getPlacementTiers(isValorant ? 'VALORANT' : 'LOL').find(
                      (t) => t.id === previousSeasonRank
                    )?.name ||
                      TIER_CONFIG[previousSeasonRank]?.name ||
                      previousSeasonRank}
                  </span>
                </div>
                <div className="flex justify-between items-center gap-2 text-zinc-400">
                  <span className="shrink-0">Số trận phân hạng:</span>
                  <span className="font-extrabold text-blue-400 text-sm whitespace-nowrap shrink-0">
                    {placementMatches} trận
                  </span>
                </div>
                <div className="flex justify-between items-center gap-2 text-zinc-400">
                  <span className="shrink-0">{isValorant ? 'Chế độ:' : 'Hàng chờ:'}</span>
                  <span className="font-semibold text-zinc-200 text-right">
                    {isValorant
                      ? 'Competitive (Đấu Rank)'
                      : queueType === 'FLEX'
                        ? 'Linh Hoạt (Flex)'
                        : 'Đơn / Đôi'}
                  </span>
                </div>
                <div className="flex justify-between items-center gap-2 text-zinc-400">
                  <span className="shrink-0">Đơn giá:</span>
                  <span className="font-mono text-zinc-300 whitespace-nowrap shrink-0">
                    {placementEffectivePricePerMatch.toLocaleString('vi-VN')} đ / trận
                  </span>
                </div>
                {!isValorant && !isAov && (
                  <div className="flex justify-between items-center gap-2 text-zinc-400">
                    <span className="shrink-0">Máy chủ (Server):</span>
                    <span className="text-zinc-200 flex items-center gap-1.5 min-w-0">
                      <ServerFlag code={currentServerObj.code} size="sm" />
                      <span className="truncate">{currentServerObj.name} ({currentServerObj.code})</span>
                    </span>
                  </div>
                )}
                <div className="flex justify-between items-center gap-2 text-zinc-400">
                  <span className="shrink-0">Quy cách cày:</span>
                  <span className="text-amber-400 font-semibold text-xs text-right whitespace-nowrap shrink-0">
                    Đủ {placementMatches} trận phân hạng
                  </span>
                </div>
              </>
            ) : isPointBoost ? (
              <>
                {isAov && !isSelectedAovHighStar ? (
                  <>
                    <div className="flex justify-between items-start gap-2 text-zinc-300">
                      <span className="shrink-0">Hình thức:</span>
                      <span className="font-bold text-cyan-400 text-right min-w-0">Cày Sao Lẻ ({selectedPointTierObj.label})</span>
                    </div>
                    <div className="flex justify-between items-center gap-2 text-zinc-400">
                      <span className="shrink-0">Xuất phát:</span>
                      <span className="font-bold text-white flex items-center gap-1 whitespace-nowrap shrink-0">
                        <span>{aovOddStartStep.label}</span>
                        <span className="text-amber-300 font-mono">({aovOddCurrentStarsInDiv}</span>
                        <StarIcon size={12} />
                        <span className="text-amber-300 font-mono">)</span>
                      </span>
                    </div>
                    <div className="flex justify-between items-center gap-2 text-zinc-400">
                      <span className="shrink-0">Dự kiến đạt được:</span>
                      <span className="font-bold text-emerald-400 text-right">
                        {aovOddTargetRank?.targetStepLabel}
                      </span>
                    </div>
                    <div className="flex justify-between items-center gap-2 text-zinc-400">
                      <span className="shrink-0">Số sao cần cày:</span>
                      <span className="font-bold font-mono text-amber-400 whitespace-nowrap shrink-0">
                        +{aovOddStarsToAdd} Sao
                      </span>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="flex justify-between items-start gap-2 text-zinc-300">
                      <span className="shrink-0">Phân khúc:</span>
                      <span className="font-bold text-cyan-400 text-right min-w-0">
                        {isAov && isSelectedAovHighStar
                          ? `${getAovHighRankByStars(currentPoints).label} → ${getAovHighRankByStars(desiredPoints).label}`
                          : selectedPointTierObj.label}
                      </span>
                    </div>
                    <div className="flex justify-between items-center gap-2 text-zinc-400">
                      <span className="shrink-0">{isAov ? 'Số sao hiện tại:' : 'Điểm hiện tại:'}</span>
                      <span className="font-bold font-mono text-zinc-300 whitespace-nowrap shrink-0">
                        {currentPoints} {pointUnit}
                      </span>
                    </div>
                    <div className="flex justify-between items-center gap-2 text-zinc-400">
                      <span className="shrink-0">{isAov ? 'Số sao mong muốn:' : 'Điểm mong muốn:'}</span>
                      <span className="font-bold font-mono text-emerald-400 whitespace-nowrap shrink-0">
                        {desiredPoints} {pointUnit}
                      </span>
                    </div>
                    <div className="flex justify-between items-center gap-2 text-zinc-400">
                      <span className="shrink-0">{isAov ? 'Số sao cần cày:' : 'Số điểm cần cày:'}</span>
                      <span className="font-bold font-mono text-amber-400 whitespace-nowrap shrink-0">
                        {gainedPoints} {pointUnit}
                      </span>
                    </div>
                  </>
                )}
                {isAov && aovStarCalc && aovStarCalc.isProgressive ? (
                  <div className="pt-1.5 mt-1 border-t border-zinc-800/80 space-y-1.5">
                    {aovStarCalc.breakdown.map((seg: any) => {
                      const hasRange = typeof seg.fromStar === 'number' && typeof seg.toStar === 'number';
                      const rangeLabel = hasRange ? ` (${seg.fromStar}★→${seg.toStar}★)` : '';
                      return (
                        <div key={seg.tierId} className="flex justify-between items-center text-[11px] text-zinc-400 gap-2">
                          <span className="truncate flex items-center gap-1.5 min-w-0">
                            {seg.image && (
                              <img
                                src={seg.image}
                                alt={seg.label}
                                className="w-3.5 h-3.5 object-contain shrink-0"
                              />
                            )}
                            <span className="text-zinc-200 font-medium truncate">
                              {seg.label}{rangeLabel}
                            </span>
                            <span className="text-zinc-500 shrink-0 font-mono text-[10.5px] whitespace-nowrap">
                              {renderWithStarIcon(`(${seg.stars}★ × ${seg.ratePerStar.toLocaleString('vi-VN')}đ)`, 10)}
                            </span>
                          </span>
                          <span className="font-mono text-cyan-400 font-bold whitespace-nowrap shrink-0">
                            {seg.subtotal.toLocaleString('vi-VN')}đ
                          </span>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="flex justify-between items-center gap-2 text-zinc-400">
                    <span className="shrink-0">Đơn giá / {pointUnit}:</span>
                    <span className="font-mono text-cyan-400 font-bold whitespace-nowrap shrink-0">
                      {(isAov && aovStarCalc ? aovStarCalc.effectiveUnitPrice : segmentRate).toLocaleString('vi-VN')} đ / {pointUnit}
                    </span>
                  </div>
                )}
              </>
            ) : (
              <div className="flex justify-between items-center gap-2 text-zinc-300">
                <span className="shrink-0">Lộ trình:</span>
                <span className="font-bold text-white flex items-center gap-1.5 whitespace-nowrap shrink-0">
                  <span className={currentTierMeta.textColor}>{currentRankObj.label}</span>
                  <span>→</span>
                  <span className={desiredTierMeta.textColor}>{desiredRankObj.label}</span>
                </span>
              </div>
            )}

            {!isCoaching && !isValorant && !isAov && !isMatches && !isPlacements && (
              <>
                {!isLeveling && (
                  <div className="flex justify-between items-center gap-2 text-zinc-400">
                    <span className="shrink-0">Loại hàng đợi:</span>
                    <span className="text-zinc-200 whitespace-nowrap shrink-0">
                      {queueType === 'SOLO_DUO' ? 'Đơn / Đôi' : 'Linh Hoạt'}
                    </span>
                  </div>
                )}
                <div className="flex justify-between items-center gap-2 text-zinc-400">
                  <span className="shrink-0">Máy chủ (Server):</span>
                  <span className="text-zinc-200 flex items-center gap-1.5 min-w-0">
                    <ServerFlag code={currentServerObj.code} size="sm" />
                    <span className="truncate">{currentServerObj.name} ({currentServerObj.code})</span>
                  </span>
                </div>
              </>
            )}
            {!isCoaching && !isPromotion && !isAov && !isMatches && !isPlacements && !isLeveling && (
              <div className="flex justify-between items-center gap-2 text-zinc-400">
                <span className="shrink-0">Điểm cộng / ván:</span>
                <span className="text-zinc-200 flex items-center gap-1 whitespace-nowrap shrink-0">
                  <span>{activeGainOptions.find((o) => o.id === lpGain)?.label}</span>
                  <span className={`text-[10px] font-bold px-1 rounded whitespace-nowrap ${activeGainOptions.find((o) => o.id === lpGain)?.badgeClass}`}>
                    {activeGainOptions.find((o) => o.id === lpGain)?.discountLabel}
                  </span>
                </span>
              </div>
            )}
            {!isCoaching && !isDuoIngameCustom && (
              <div className="flex justify-between items-center gap-2 text-zinc-400">
                <span className="shrink-0">Loại tài khoản:</span>
                <span className="text-zinc-200 flex items-center gap-1.5 min-w-0">
                  <span className="w-4 h-4 rounded flex items-center justify-center shrink-0 overflow-hidden">
                    <ProviderLogo provider={accountType} className="w-4 h-4 object-contain" />
                  </span>
                  <span className="truncate">{currentAccountTypeObj.name}</span>
                </span>
              </div>
            )}

            {addons.schedule && (
              <div className="flex justify-between items-start text-zinc-400 pt-2 border-t border-zinc-800/80">
                <span className="shrink-0">Lịch cày:</span>
                <div className="text-right">
                  <div className="text-blue-400 font-bold">
                    {addons.scheduleDetails?.startDate
                      ? `${addons.scheduleDetails.startDate.split('-').reverse().slice(0, 2).join('/')} • ${
                          addons.scheduleDetails.timeWindow === 'CUSTOM'
                            ? `${addons.scheduleDetails.customStartTime || '20:00'} - ${addons.scheduleDetails.customEndTime || '23:00'}`
                            : (addons.scheduleDetails.timeWindow || '19:00 - 23:00')
                        }`
                      : 'Đã hẹn lịch'}
                  </div>
                  <div className="text-[10px] text-zinc-500 font-mono whitespace-nowrap">
                    <span className="sm:hidden">GMT+7</span>
                    <span className="hidden sm:inline">{addons.scheduleDetails?.timezone || 'GMT+7 (Việt Nam)'}</span>
                  </div>
                </div>
              </div>
            )}

            {addons.specificRole && (
              <div className="flex justify-between items-start text-zinc-400 pt-2 border-t border-zinc-800/80">
                <span className="shrink-0">Vị trí / Đường:</span>
                <div className="flex items-center gap-1.5 flex-wrap justify-end">
                  {addons.selectedRoles && addons.selectedRoles.length > 0 ? (
                    addons.selectedRoles.map((roleId) => {
                      const meta = getLaneMeta(roleId, game.id);
                      return (
                        <span
                          key={roleId}
                          className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg bg-blue-500/10 border border-blue-500/25 text-blue-300 font-bold text-xs"
                        >
                          <Image
                            src={meta.image}
                            alt={meta.name}
                            width={14}
                            height={14}
                            className="w-3.5 h-3.5 object-contain"
                          />
                          <span>{meta.name}</span>
                        </span>
                      );
                    })
                  ) : (
                    <span className="text-zinc-300 font-medium text-xs">Đường Bất Kỳ</span>
                  )}
                </div>
              </div>
            )}

            {addons.specificChamps && (
              <div className="flex justify-between items-start text-zinc-400 pt-2 border-t border-zinc-800/80">
                <span className="shrink-0">{isValorant ? 'Đặc vụ chỉ định:' : 'Tướng chỉ định:'}</span>
                <div className="flex items-center gap-1.5 flex-wrap justify-end">
                  {addons.selectedChampions && addons.selectedChampions.length > 0 ? (
                    addons.selectedChampions.map((champName) => (
                      <span
                        key={champName}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 font-bold text-xs"
                      >
                        <span>{champName}</span>
                      </span>
                    ))
                  ) : (
                    <span className="text-zinc-400 italic text-xs">
                      {isValorant ? 'Chưa chọn Đặc vụ' : 'Chưa chọn tướng'}
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Voucher Input (ẩn cho đơn Báo giá liên hệ) */}
          {!isQuoteOrder && (
          <div className="pt-1">
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Mã giảm giá (nếu có)"
                value={couponCode}
                onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                className="flex-1 min-w-0 bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-base sm:text-xs text-white font-mono uppercase focus:border-blue-500 outline-none"
              />
              <button
                type="button"
                disabled={isApplyingCoupon || !couponCode.trim()}
                onClick={handleApplyCoupon}
                className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:bg-zinc-800 disabled:opacity-60 text-xs font-bold text-white transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                {isApplyingCoupon ? (
                  <Loader2 size={13} className="animate-spin" />
                ) : (
                  'Áp dụng'
                )}
              </button>
            </div>

            {appliedCoupon && (
              <div className="flex items-center justify-between text-xs text-emerald-400 mt-2 px-3 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20 font-medium">
                <div className="flex items-center gap-1.5 min-w-0">
                  <Tag size={13} className="text-emerald-400 shrink-0" />
                  <span className="truncate">
                    {appliedCoupon.title || `Mã ${appliedCoupon.code}`}
                    {appliedCoupon.discountPercent ? ` (-${appliedCoupon.discountPercent}%)` : ''}
                  </span>
                </div>
                <div className="flex items-center gap-2 shrink-0 ml-2">
                  <span className="font-mono font-bold whitespace-nowrap shrink-0">
                    -{discountAmount.toLocaleString('vi-VN')} đ
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setAppliedCoupon(null);
                      setCouponCode('');
                      toast.info('Đã hủy áp dụng mã giảm giá');
                    }}
                    className="text-zinc-400 hover:text-red-400 p-0.5 rounded transition-colors cursor-pointer"
                    title="Gỡ mã giảm giá"
                  >
                    <X size={13} />
                  </button>
                </div>
              </div>
            )}
          </div>
          )}

          {/* TỔNG TIỀN VÀ TIỀN CỌC ESCROW (hoặc TÓM TẮT BÁO GIÁ LIÊN HỆ) */}
          {isQuoteOrder ? (
            <div className="p-3.5 sm:p-4 rounded-2xl bg-zinc-950 border border-cyan-500/25 space-y-2.5 text-xs">
              <div className="font-bold text-cyan-300 uppercase tracking-wider text-[11px]">
                Thông Tin Yêu Cầu Báo Giá
              </div>
              <div className="flex justify-between items-center gap-2">
                <span className="text-zinc-400">Rank hiện tại:</span>
                <span className="font-bold text-white text-right">
                  {quoteSummary?.currentRank || 'Chưa chọn'}
                </span>
              </div>
              <div className="flex justify-between items-center gap-2">
                <span className="text-zinc-400">Lực chiến hiện tại:</span>
                <span className="font-mono font-bold text-amber-300">
                  {quoteSummary?.currentPower
                    ? `${Number(quoteSummary.currentPower).toLocaleString('vi-VN')} điểm`
                    : 'Chưa nhập'}
                </span>
              </div>
              <div className="flex justify-between items-center gap-2">
                <span className="text-zinc-400">Tướng chọn:</span>
                <span className="font-bold text-white">
                  {quoteSummary?.championName || 'Chưa chọn'}
                </span>
              </div>
              <div className="flex justify-between items-center gap-2">
                <span className="text-zinc-400">Cục Top mục tiêu:</span>
                <span className="font-bold text-amber-300 inline-flex items-center gap-1.5">
                  {quoteSummary?.targetBadgeImage && (
                    <img
                      src={quoteSummary.targetBadgeImage}
                      alt={quoteSummary.targetBadgeLabel || ''}
                      className="w-4 h-4 object-contain"
                    />
                  )}
                  <span>{quoteSummary?.targetBadgeLabel || 'Chưa chọn'}</span>
                </span>
              </div>
              <div className="pt-2 border-t border-zinc-800 text-[11px] text-zinc-400 leading-relaxed">
                Sau khi gửi yêu cầu, Booster sẽ xem thông số và gửi báo giá (+{platformFeePercent}% phí sàn). Bạn có quyền duyệt thanh toán VietQR hoặc từ chối đặt lại.
              </div>
            </div>
          ) : (
          <div className="p-3.5 sm:p-4 rounded-2xl bg-zinc-950 border border-blue-500/20 space-y-2.5">
            <div className="flex justify-between items-center gap-2 text-xs text-zinc-400">
              <span className="min-w-0 truncate">{isCoaching ? 'Tạm tính gói Coaching:' : 'Tạm tính gói cày:'}</span>
              <span className="font-bold text-white font-mono whitespace-nowrap shrink-0">
                {calculation.basePrice.toLocaleString('vi-VN')} đ
              </span>
            </div>

            {calculation.addonsCost > 0 && (
              <div className="flex justify-between items-center gap-2 text-xs text-zinc-400">
                <span className="min-w-0 truncate">Phụ phí tùy chọn:</span>
                <span className="font-bold text-amber-400 font-mono whitespace-nowrap shrink-0">
                  +{calculation.addonsCost.toLocaleString('vi-VN')} đ
                </span>
              </div>
            )}

            {appliedCoupon && discountAmount > 0 && (() => {
              const percent = appliedCoupon.discountPercent || (appliedCoupon.type === 'PERCENTAGE' ? appliedCoupon.value : 0);
              const fixed = appliedCoupon.discountAmount || (appliedCoupon.type === 'FIXED' ? appliedCoupon.value : 0);
              const discountTag = percent > 0 ? ` -${percent}%` : fixed > 0 ? ` -${fixed.toLocaleString('vi-VN')} đ` : '';
              return (
                <div className="flex justify-between items-center gap-2 text-xs text-emerald-400 font-medium">
                  <span className="min-w-0 truncate">Mã giảm giá ({appliedCoupon.code}{discountTag}):</span>
                  <span className="font-mono font-bold whitespace-nowrap shrink-0">
                    -{discountAmount.toLocaleString('vi-VN')} đ
                  </span>
                </div>
              );
            })()}

            {/* Phí dịch vụ */}
            <div className="flex justify-between items-center gap-2 text-xs text-zinc-400">
              <span className="min-w-0 truncate">Phí dịch vụ ({platformFeePercent}%):</span>
              <span className="font-mono text-cyan-400 font-bold whitespace-nowrap shrink-0">
                +{serviceFee.toLocaleString('vi-VN')} đ
              </span>
            </div>

            <div className="flex justify-between items-center gap-2 pt-2 border-t border-zinc-800 text-xs">
              <span className="font-bold text-zinc-300">Tổng giá dịch vụ:</span>
              <span className="text-base font-bold text-white font-mono whitespace-nowrap shrink-0">
                {finalPrice.toLocaleString('vi-VN')} đ
              </span>
            </div>
          </div>
          )}
        </div>

        {/* 3. FOOTER CỐ ĐỊNH Ở ĐÁY CARD (PINNED CTA & THANH TOÁN ESCROW) */}
        <div
          ref={summaryFooterRef}
          className="p-3.5 sm:p-5 pt-3.5 bg-zinc-950/95 border-t border-white/10 shrink-0 space-y-3 rounded-b-2xl sm:rounded-b-3xl shadow-[0_-8px_20px_rgba(0,0,0,0.5)]"
        >
          {isQuoteOrder ? (
            <div className="flex justify-between items-center gap-2">
              <div className="min-w-0">
                <div className="text-xs font-bold text-cyan-300">Chi phí dịch vụ:</div>
                <div className="text-[10px] text-zinc-400 mt-0.5">
                  Thanh toán sau khi duyệt báo giá của Booster
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-lg bg-cyan-500/15 border border-cyan-500/30 text-xs font-extrabold text-cyan-300 whitespace-nowrap shrink-0">
                Liên hệ báo giá
              </span>
            </div>
          ) : (
          <div className="flex justify-between items-baseline gap-2">
            <div className="min-w-0">
              <div className="text-xs font-bold text-emerald-400">
                {finalDeposit < finalPrice ? `Tiền cọc (${effectiveDepositPercent}%):` : 'Thanh toán ngay:'}
              </div>
              <div className="flex items-center gap-1 text-[10px] text-zinc-400 mt-0.5">
                <ShieldCheck className="w-3 h-3 text-emerald-400 shrink-0" />
                <span className="truncate">
                  {finalDeposit < finalPrice
                    ? 'Tạm giữ an toàn Escrow'
                    : 'Tạm giữ an toàn • Hài lòng mới chi'}
                </span>
              </div>
            </div>
            <div className="text-right shrink-0">
              <div className="text-xl sm:text-2xl font-black text-emerald-400 font-mono tracking-tight whitespace-nowrap">
                {finalDeposit.toLocaleString('vi-VN')} đ
              </div>
              {finalDeposit < finalPrice && (
                <div className="text-[10px] text-zinc-500 font-mono whitespace-nowrap">
                  Tổng đơn: {finalPrice.toLocaleString('vi-VN')} đ
                </div>
              )}
            </div>
          </div>
          )}

          {/* Nút Đặt đơn (Hiển thị cả trên Mobile lẫn Desktop để không phụ thuộc thanh cố định khi đang ở Card Tóm Tắt) */}
          <button
            type="button"
            disabled={isOrderDisabled}
            onClick={handlePlaceOrder}
            className="flex w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-600 hover:from-blue-500 hover:to-indigo-500 text-white font-extrabold text-sm shadow-xl shadow-blue-600/30 transition-all hover:scale-[1.01] active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed items-center justify-center gap-2 cursor-pointer touch-manipulation"
          >
            {isSubmitting ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <>
                <span>{submitButtonLabel}</span>
                <ArrowRight size={16} />
              </>
            )}
          </button>

          <div className="flex text-[10px] text-zinc-400 text-center items-center justify-center gap-1.5">
            <Shield size={11} className="text-emerald-400 shrink-0" />
            <span>Hoàn tiền 100% nếu không hoàn thành đúng tiến độ.</span>
          </div>

          {isPointBoost && !isAov && (
            <div className="text-[10.5px] text-zinc-400 text-center bg-zinc-900/70 border border-white/5 rounded-lg px-2.5 py-1.5 leading-relaxed">
              Trận chốt cuối có thể vượt mốc tối đa{' '}
              <strong className="text-cyan-300">+25 {pointUnit}</strong> (tính theo đơn giá gốc); hệ thống chặn tính phí nếu cày thêm sau khi đã đạt 100%.
            </div>
          )}
        </div>
      </div>
    </div>

      {/* STICKY BOTTOM CHECKOUT BAR (Mobile & Tablet — Render qua Portal vào document.body để không bao giờ bị lỗi trôi giữa màn hình trên iOS Safari / Android) */}
      {showFloatingMobileBar &&
        createPortal(
          <div className="xl:hidden fixed bottom-0 left-0 right-0 z-50 bg-zinc-950/96 backdrop-blur-xl border-t border-zinc-800/95 px-3.5 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-10px_30px_rgba(0,0,0,0.85)] transform-gpu">
            <div className="flex items-center justify-between gap-2.5 max-w-lg mx-auto">
              <div className="min-w-0">
                {isQuoteOrder ? (
                  <>
                    <div className="text-xs font-bold text-cyan-300 truncate">Báo giá theo yêu cầu</div>
                    <div className="text-[11px] text-zinc-400 truncate">
                      {quoteSummary?.championName || 'Chưa chọn tướng'} · {quoteSummary?.targetBadgeLabel || ''}
                    </div>
                  </>
                ) : (
                  <>
                    <div className="flex items-baseline gap-1.5">
                      <span className="text-[11px] text-zinc-400 shrink-0">Tổng:</span>
                      <span className="text-sm sm:text-base font-extrabold text-white font-mono whitespace-nowrap tabular-nums">
                        {finalPrice.toLocaleString('vi-VN')} đ
                      </span>
                    </div>
                    <div className="text-[11px] font-semibold text-emerald-400 whitespace-nowrap tabular-nums truncate">
                      {finalDeposit < finalPrice ? `Tiền cọc (${effectiveDepositPercent}%): ` : 'Thanh toán: '}
                      {finalDeposit.toLocaleString('vi-VN')} đ
                    </div>
                  </>
                )}
              </div>

              <button
                type="button"
                disabled={isOrderDisabled}
                onClick={handlePlaceOrder}
                className="py-2.5 px-3.5 sm:px-4 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold text-xs shadow-lg shadow-blue-600/30 active:scale-95 disabled:opacity-50 flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer touch-manipulation"
              >
                {isSubmitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    <span>{submitButtonLabel}</span>
                    <ArrowRight size={14} className="shrink-0" />
                  </>
                )}
              </button>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}

export default OrderSummarySidebar;
