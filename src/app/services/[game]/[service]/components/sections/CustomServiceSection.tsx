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
} from 'lucide-react';
import ServerFlag from '@/components/ServerFlag';
import type { CustomServiceConfig } from '@/lib/service-slug';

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
  championsList: Array<{ id?: string; name: string; image?: string }>;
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
  const showQueueSelector =
    customConfig.showQueueType !== false && normalizedSlug !== 'slot-cam-acc';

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

          {isPerUnit && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-cyan-500/15 border border-cyan-500/30 text-cyan-300">
              {isHourMode ? <Clock size={12} /> : <Gamepad2 size={12} />}
              <span>
                {unitPrice.toLocaleString('vi-VN')} đ / {unitName}
                {isHourMode ? ' (Tối đa 24h)' : ''}
              </span>
            </span>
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
              {selectedChampions.map((champ) => (
                <span
                  key={champ}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/15 border border-amber-500/40 text-amber-200 text-xs font-bold"
                >
                  <CheckCircle2 size={13} className="text-amber-400" />
                  <span>{champ}</span>
                </span>
              ))}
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
