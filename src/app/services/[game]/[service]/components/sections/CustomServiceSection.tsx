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
} from 'lucide-react';
import ServerFlag from '@/components/ServerFlag';
import type { CustomServiceConfig } from '@/lib/service-slug';
import { AOV_TOP_BADGES } from '@/lib/aovTopBadges';

const AOV_TOP_TIERS = [
  { id: 'Đồng', divisions: ['III', 'II', 'I'], maxStars: 3 },
  { id: 'Bạc', divisions: ['III', 'II', 'I'], maxStars: 3 },
  { id: 'Vàng', divisions: ['IV', 'III', 'II', 'I'], maxStars: 4 },
  { id: 'Bạch Kim', divisions: ['V', 'IV', 'III', 'II', 'I'], maxStars: 5 },
  { id: 'Kim Cương', divisions: ['V', 'IV', 'III', 'II', 'I'], maxStars: 5 },
  { id: 'Tinh Anh', divisions: ['V', 'IV', 'III', 'II', 'I'], maxStars: 5 },
  { id: 'Cao Thủ', divisions: [], maxStars: 999 },
  { id: 'Chiến Tướng', divisions: [], maxStars: 999 },
  { id: 'Thách Đấu', divisions: [], maxStars: 999 },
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
}: CustomServiceSectionProps) {
  const normalizedSlug = (serviceSlug || '').toLowerCase().trim();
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

          {/* Thông số riêng cho AOV Top Tướng: Rank + Bậc + Số sao, Lực chiến & Cục Top mong muốn */}
      {isAovTopTuong && (
        <div className="space-y-4">
          <div className="p-4 sm:p-5 rounded-2xl bg-zinc-950/80 border border-zinc-800 space-y-4">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-zinc-300">
                1. Rank Hiện Tại &amp; Điểm Lực Chiến <span className="text-red-500">*</span>
              </div>
              <p className="text-[11px] text-zinc-500 mt-0.5">
                Booster căn cứ vào Rank, số sao và lực chiến hiện tại của tướng để báo giá chính xác nhất.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="text-[11px] font-bold text-zinc-400 block mb-1.5">
                  Bậc Rank
                </label>
                <select
                  value={aovTier}
                  onChange={(e) => {
                    const nextTier = e.target.value;
                    setAovTier(nextTier);
                    const found = AOV_TOP_TIERS.find((t) => t.id === nextTier);
                    if (found && found.divisions.length > 0 && !found.divisions.includes(aovDivision)) {
                      setAovDivision(found.divisions[0]);
                    }
                  }}
                  className="w-full min-h-[44px] bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-base sm:text-sm text-white font-semibold outline-none focus:border-cyan-500"
                >
                  {AOV_TOP_TIERS.map((tier) => (
                    <option key={tier.id} value={tier.id}>
                      {tier.id}
                    </option>
                  ))}
                </select>
              </div>

              {activeTierObj.divisions.length > 0 ? (
                <div>
                  <label className="text-[11px] font-bold text-zinc-400 block mb-1.5">
                    Bậc
                  </label>
                  <select
                    value={aovDivision}
                    onChange={(e) => setAovDivision(e.target.value)}
                    className="w-full min-h-[44px] bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-base sm:text-sm text-white font-semibold outline-none focus:border-cyan-500"
                  >
                    {activeTierObj.divisions.map((div) => (
                      <option key={div} value={div}>
                        Bậc {div}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div className="flex items-end">
                  <div className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-zinc-900/50 border border-zinc-800 flex items-center text-xs text-zinc-400">
                    Không phân bậc (tính theo số sao)
                  </div>
                </div>
              )}

              <div>
                <label className="text-[11px] font-bold text-zinc-400 block mb-1.5">
                  Số sao hiện tại
                </label>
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
                  className="w-full min-h-[44px] bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-base sm:text-sm text-white font-mono font-bold outline-none focus:border-cyan-500"
                />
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
              {topCurrentRank && (
                <div className="text-[11px] text-zinc-400 mt-1.5">
                  Rank đang chọn: <strong className="text-cyan-300">{topCurrentRank}</strong>
                </div>
              )}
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

      {/* Chọn Hình Thức Tính Giá (Theo Số Trận / Theo Giờ tối đa 24h) */}
      {isPerUnit && (hasMatchOption || hasHourOption) && (
        <div className="p-4 sm:p-5 rounded-2xl bg-zinc-950/80 border border-zinc-800 space-y-3">
          <div className="text-xs font-bold uppercase tracking-wider text-zinc-300">
            Hình Thức Tính Giá
          </div>
          <div
            className={`grid gap-2.5 ${
              hasMatchOption && hasHourOption ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'
            }`}
          >
            {hasMatchOption && (
              <button
                type="button"
                onClick={() => {
                  setCustomUnitMode('MATCH');
                  setQuantity(Math.min(30, Math.max(1, quantity)));
                }}
                className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between gap-3 ${
                  customUnitMode === 'MATCH'
                    ? 'bg-blue-600/15 border-blue-500 ring-1 ring-blue-500/40 text-white'
                    : 'bg-zinc-900/70 border-zinc-800 text-zinc-400 hover:text-white hover:border-zinc-700'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                      customUnitMode === 'MATCH'
                        ? 'bg-blue-500/20 text-blue-300'
                        : 'bg-zinc-800 text-zinc-400'
                    }`}
                  >
                    <Gamepad2 size={18} />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-extrabold">Theo Số Trận</div>
                    <div className="text-[11px] text-zinc-400 truncate">
                      Tính tiền theo từng ván đấu
                    </div>
                  </div>
                </div>
                <div className="text-xs sm:text-sm font-black font-mono text-cyan-400 whitespace-nowrap shrink-0">
                  {pricePerMatch.toLocaleString('vi-VN')} đ/Trận
                </div>
              </button>
            )}

            {hasHourOption && (
              <button
                type="button"
                onClick={() => {
                  setCustomUnitMode('HOUR');
                  setQuantity(Math.min(24, Math.max(1, quantity)));
                }}
                className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between gap-3 ${
                  customUnitMode === 'HOUR'
                    ? 'bg-cyan-600/15 border-cyan-500 ring-1 ring-cyan-500/40 text-white'
                    : 'bg-zinc-900/70 border-zinc-800 text-zinc-400 hover:text-white hover:border-zinc-700'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                      customUnitMode === 'HOUR'
                        ? 'bg-cyan-500/20 text-cyan-300'
                        : 'bg-zinc-800 text-zinc-400'
                    }`}
                  >
                    <Clock size={18} />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-extrabold">Theo Giờ (Max 24h)</div>
                    <div className="text-[11px] text-zinc-400 truncate">
                      Thuê theo giờ chơi liên tục
                    </div>
                  </div>
                </div>
                <div className="text-xs sm:text-sm font-black font-mono text-cyan-400 whitespace-nowrap shrink-0">
                  {pricePerHour.toLocaleString('vi-VN')} đ/Giờ
                </div>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Bộ chọn số lượng (Số Trận / Số Giờ tối đa 24h) — không dùng spinner trắng mặc định */}
      {isPerUnit ? (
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
      ) : (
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
      )}

      {/* Chọn Tướng mục tiêu (Bắt buộc cho gói Top Tướng Liên Quân) */}
      {/* Thông số riêng cho AOV Top Tướng: Rank + Bậc + Số sao, Lực chiến & Cục Top mong muốn */}
      {isAovTopTuong && (
        <div className="space-y-4">
          <div className="p-4 sm:p-5 rounded-2xl bg-zinc-950/80 border border-zinc-800 space-y-4">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-zinc-300">
                1. Rank Hiện Tại &amp; Điểm Lực Chiến <span className="text-red-500">*</span>
              </div>
              <p className="text-[11px] text-zinc-500 mt-0.5">
                Booster căn cứ vào Rank, số sao và lực chiến hiện tại của tướng để báo giá chính xác nhất.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="text-[11px] font-bold text-zinc-400 block mb-1.5">
                  Bậc Rank
                </label>
                <select
                  value={aovTier}
                  onChange={(e) => {
                    const nextTier = e.target.value;
                    setAovTier(nextTier);
                    const found = AOV_TOP_TIERS.find((t) => t.id === nextTier);
                    if (found && found.divisions.length > 0 && !found.divisions.includes(aovDivision)) {
                      setAovDivision(found.divisions[0]);
                    }
                  }}
                  className="w-full min-h-[44px] bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-base sm:text-sm text-white font-semibold outline-none focus:border-cyan-500"
                >
                  {AOV_TOP_TIERS.map((tier) => (
                    <option key={tier.id} value={tier.id}>
                      {tier.id}
                    </option>
                  ))}
                </select>
              </div>

              {activeTierObj.divisions.length > 0 ? (
                <div>
                  <label className="text-[11px] font-bold text-zinc-400 block mb-1.5">
                    Bậc
                  </label>
                  <select
                    value={aovDivision}
                    onChange={(e) => setAovDivision(e.target.value)}
                    className="w-full min-h-[44px] bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-base sm:text-sm text-white font-semibold outline-none focus:border-cyan-500"
                  >
                    {activeTierObj.divisions.map((div) => (
                      <option key={div} value={div}>
                        Bậc {div}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div className="flex items-end">
                  <div className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-zinc-900/50 border border-zinc-800 flex items-center text-xs text-zinc-400">
                    Không phân bậc (tính theo số sao)
                  </div>
                </div>
              )}

              <div>
                <label className="text-[11px] font-bold text-zinc-400 block mb-1.5">
                  Số sao hiện tại
                </label>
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
                  className="w-full min-h-[44px] bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-base sm:text-sm text-white font-mono font-bold outline-none focus:border-cyan-500"
                />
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
              {topCurrentRank && (
                <div className="text-[11px] text-zinc-400 mt-1.5">
                  Rank đang chọn: <strong className="text-cyan-300">{topCurrentRank}</strong>
                </div>
              )}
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

      {/* Server & Loại Xếp Hạng (ẩn Loại Xếp Hạng đối với Slot Cầm Acc vì mặc định Đấu Hạng) */}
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
    </div>
  );
}
