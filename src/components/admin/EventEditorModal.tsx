'use client';

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Sparkles,
  X,
  Users,
  DollarSign,
  Calendar,
  Image as ImageIcon,
  FileText,
  ShieldCheck,
  Mail,
  ChevronDown,
  Save,
  Lock,
  Receipt,
  Ticket,
  Wallet,
  RotateCcw,
} from 'lucide-react';

export interface EventBudgetBreakdown {
  orderDiscountSpent: number;
  voucherSpent: number;
  cashRewardSpent: number;
  reclaimedFromCancelled: number;
  pendingVoucherCommitted?: number;
  disbursementCount: number;
}

export interface EventFormModel {
  id?: string;
  title?: string;
  type?: 'CASHBACK' | 'LEADERBOARD' | 'DISCOUNT' | 'GIFTCODE';
  status?: 'ACTIVE' | 'UPCOMING' | 'ENDED';
  budgetTotal?: number;
  budgetSpent?: number;
  budgetBreakdown?: EventBudgetBreakdown;
  maxSlots?: number;
  joinedCount?: number;
  startDate?: string;
  endDate?: string;
  bannerUrl?: string;
  description?: string;
  rules?: string;
  isFeatured?: boolean;
}

interface EventEditorModalProps {
  open: boolean;
  isEditing: boolean;
  formData: EventFormModel;
  onChange: React.Dispatch<React.SetStateAction<EventFormModel>>;
  autoBroadcastOnSave: boolean;
  onToggleBroadcast: (next: boolean) => void;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

const BUDGET_PRESETS = [
  { label: '1M', value: 1000000 },
  { label: '5M', value: 5000000 },
  { label: '10M', value: 10000000 },
  { label: '20M', value: 20000000 },
  { label: '50M', value: 50000000 },
];

const SLOT_PRESETS = [
  { label: 'Mở', fullLabel: 'Không giới hạn', value: 0 },
  { label: '50', fullLabel: '50 slot', value: 50 },
  { label: '100', fullLabel: '100 slot', value: 100 },
  { label: '200', fullLabel: '200 slot', value: 200 },
  { label: '500', fullLabel: '500 slot', value: 500 },
];

export default function EventEditorModal({
  open,
  isEditing,
  formData,
  onChange,
  autoBroadcastOnSave,
  onToggleBroadcast,
  onClose,
  onSubmit,
}: EventEditorModalProps) {
  const [mounted, setMounted] = useState(false);
  const [bannerImgFailed, setBannerImgFailed] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    setBannerImgFailed(false);
  }, [formData.bannerUrl]);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onClose]);

  if (!mounted) return null;

  const budgetTotal = Math.max(0, Number(formData.budgetTotal) || 0);
  const breakdown = formData.budgetBreakdown;
  const orderDiscountSpent = Math.max(0, Math.round(Number(breakdown?.orderDiscountSpent) || 0));
  const voucherSpent = Math.max(0, Math.round(Number(breakdown?.voucherSpent) || 0));
  const cashRewardSpent = Math.max(0, Math.round(Number(breakdown?.cashRewardSpent) || 0));
  const reclaimedFromCancelled = Math.max(
    0,
    Math.round(Number(breakdown?.reclaimedFromCancelled) || 0),
  );
  const pendingVoucherCommitted = Math.max(
    0,
    Math.round(Number(breakdown?.pendingVoucherCommitted) || 0),
  );
  const disbursementCount = Math.max(0, Math.floor(Number(breakdown?.disbursementCount) || 0));
  const budgetSpent = breakdown
    ? orderDiscountSpent + voucherSpent + cashRewardSpent
    : Math.max(0, Math.round(Number(formData.budgetSpent) || 0));
  const budgetRemaining = budgetTotal > 0 ? Math.max(0, budgetTotal - budgetSpent) : 0;
  const percentSpent =
    budgetTotal > 0 ? Math.min(100, Math.round((budgetSpent / budgetTotal) * 100)) : 0;
  const maxSlots = Math.max(0, Math.floor(Number(formData.maxSlots) || 0));
  const bannerTrimmed = (formData.bannerUrl || '').trim();

  const modalContent = (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
          className="fixed inset-0 z-[100000] flex items-center justify-center p-2.5 sm:p-5 bg-black/80 backdrop-blur-md"
        >
          <motion.form
            onSubmit={onSubmit}
            initial={{ opacity: 0, scale: 0.95, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 14 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="w-full max-w-2xl max-h-[min(92dvh,820px)] flex flex-col rounded-2xl sm:rounded-3xl bg-[#0d111a]/98 border border-zinc-800/95 shadow-[0_28px_90px_rgba(0,0,0,0.88)] overflow-hidden"
          >
            {/* 1. Pinned Header */}
            <div className="shrink-0 px-4 sm:px-6 py-4 border-b border-zinc-800/90 bg-zinc-900/60 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0 shadow-inner">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-base sm:text-lg font-extrabold text-white tracking-tight truncate">
                    {isEditing ? 'Chỉnh Sửa Sự Kiện' : 'Tạo Sự Kiện Mới'}
                  </h3>
                  <p className="text-[11px] sm:text-xs text-zinc-400 truncate">
                    Cấu hình nội dung, ngân sách hệ thống &amp; giới hạn slot tham gia
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Đóng cửa sổ"
                className="p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0 touch-manipulation"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* 2. Sleek Scrollable Body (Ultra-slim modern dark scrollbar) */}
            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain sidebar-scrollbar px-4 sm:px-6 py-4 sm:py-5 space-y-4">
              {/* SECTION A: Thông tin chung */}
              <div className="rounded-2xl bg-zinc-950/65 border border-zinc-800/85 p-3.5 sm:p-4 space-y-3.5">
                <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                  <FileText className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                  <span>Thông tin sự kiện</span>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-zinc-400 mb-1.5">
                    Tên sự kiện <span className="text-rose-400">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ví dụ: Giờ Vàng Cày Thuê - Giảm 15% Toàn Sàn"
                    value={formData.title || ''}
                    onChange={(e) => onChange((prev) => ({ ...prev, title: e.target.value }))}
                    className="w-full bg-zinc-900/90 border border-zinc-800 hover:border-zinc-700 focus:border-cyan-500 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 outline-none transition-colors"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-zinc-400 mb-1.5">
                      Loại sự kiện
                    </label>
                    <div className="relative">
                      <select
                        value={formData.type || 'DISCOUNT'}
                        onChange={(e) =>
                          onChange((prev) => ({
                            ...prev,
                            type: e.target.value as EventFormModel['type'],
                          }))
                        }
                        className="w-full appearance-none bg-zinc-900/90 border border-zinc-800 hover:border-zinc-700 focus:border-cyan-500 rounded-xl pl-3.5 pr-9 py-2.5 text-sm text-white outline-none transition-colors cursor-pointer"
                      >
                        <option value="DISCOUNT">Giảm giá đơn hàng</option>
                        <option value="CASHBACK">Hoàn tiền nạp ví</option>
                        <option value="LEADERBOARD">Đua top BXH nhận thưởng</option>
                        <option value="GIFTCODE">Phát mã Voucher / Quà</option>
                      </select>
                      <ChevronDown className="w-4 h-4 text-zinc-400 pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-zinc-400 mb-1.5">
                      Trạng thái
                    </label>
                    <div className="relative">
                      <select
                        value={formData.status || 'ACTIVE'}
                        onChange={(e) =>
                          onChange((prev) => ({
                            ...prev,
                            status: e.target.value as EventFormModel['status'],
                          }))
                        }
                        className="w-full appearance-none bg-zinc-900/90 border border-zinc-800 hover:border-zinc-700 focus:border-cyan-500 rounded-xl pl-3.5 pr-9 py-2.5 text-sm text-white outline-none transition-colors cursor-pointer"
                      >
                        <option value="ACTIVE">Đang chạy</option>
                        <option value="UPCOMING">Sắp tới</option>
                        <option value="ENDED">Đã kết thúc</option>
                      </select>
                      <ChevronDown className="w-4 h-4 text-zinc-400 pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="flex items-center gap-1.5 text-[11px] font-semibold text-zinc-400 mb-1.5">
                      <Calendar className="w-3 h-3 text-zinc-500 shrink-0" />
                      <span>Ngày bắt đầu</span>
                    </label>
                    <input
                      type="date"
                      value={formData.startDate || ''}
                      onChange={(e) =>
                        onChange((prev) => ({ ...prev, startDate: e.target.value }))
                      }
                      className="w-full bg-zinc-900/90 border border-zinc-800 hover:border-zinc-700 focus:border-cyan-500 rounded-xl px-3 py-2 text-xs sm:text-sm text-white outline-none transition-colors [color-scheme:dark]"
                    />
                  </div>
                  <div>
                    <label className="flex items-center gap-1.5 text-[11px] font-semibold text-zinc-400 mb-1.5">
                      <Calendar className="w-3 h-3 text-zinc-500 shrink-0" />
                      <span>Ngày kết thúc</span>
                    </label>
                    <input
                      type="date"
                      value={formData.endDate || ''}
                      onChange={(e) =>
                        onChange((prev) => ({ ...prev, endDate: e.target.value }))
                      }
                      className="w-full bg-zinc-900/90 border border-zinc-800 hover:border-zinc-700 focus:border-cyan-500 rounded-xl px-3 py-2 text-xs sm:text-sm text-white outline-none transition-colors [color-scheme:dark]"
                    />
                  </div>
                </div>
              </div>

              {/* SECTION B: Ngân sách & Giới hạn Slot */}
              <div className="rounded-2xl bg-zinc-950/65 border border-zinc-800/85 p-3.5 sm:p-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                    <DollarSign className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span>Ngân sách trích chi &amp; Slot</span>
                  </div>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 whitespace-nowrap shrink-0">
                    {budgetTotal > 0
                      ? `Còn lại: ${budgetRemaining.toLocaleString('vi-VN')} đ`
                      : 'Ngân sách mở'}
                  </span>
                </div>

                {/* Progress bar trực quan */}
                {budgetTotal > 0 && (
                  <div className="space-y-1">
                    <div className="w-full h-1.5 rounded-full bg-zinc-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          percentSpent >= 90 ? 'bg-rose-500' : 'bg-gradient-to-r from-emerald-500 to-cyan-400'
                        }`}
                        style={{ width: `${percentSpent}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-[10.5px] text-zinc-500 font-mono">
                      <span>Đã giải ngân {percentSpent}%</span>
                      <span>
                        {budgetSpent.toLocaleString('vi-VN')} / {budgetTotal.toLocaleString('vi-VN')} đ
                      </span>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-zinc-400 mb-1.5">
                      Tổng ngân sách (VND) <span className="text-rose-400">*</span>
                    </label>
                    <div className="relative">
                      <input
                        type="number"
                        min={0}
                        step={10000}
                        value={budgetTotal}
                        onChange={(e) =>
                          onChange((prev) => ({
                            ...prev,
                            budgetTotal: Math.max(0, Number(e.target.value) || 0),
                          }))
                        }
                        className="w-full bg-zinc-900/90 border border-zinc-800 hover:border-zinc-700 focus:border-emerald-500 rounded-xl pl-3.5 pr-9 py-2.5 text-sm text-emerald-400 font-mono font-bold outline-none transition-colors"
                      />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-mono text-zinc-500 pointer-events-none">
                        đ
                      </span>
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <label className="inline-flex items-center gap-1 text-[11px] font-semibold text-zinc-400">
                        <Lock className="w-3 h-3 text-amber-400 shrink-0" />
                        <span>Đã chi / Giải ngân (Tự động)</span>
                      </label>
                      <span className="text-[10px] font-semibold text-amber-400/90 whitespace-nowrap">
                        Khóa sửa tay
                      </span>
                    </div>
                    <div
                      title="Tự động tổng hợp trực tiếp từ sổ cái Đơn hàng & Giao dịch thưởng ví. Không cho phép chỉnh sửa thủ công."
                      className="relative flex items-center justify-between bg-zinc-900/55 border border-zinc-800/90 rounded-xl px-3.5 py-2.5 select-none cursor-not-allowed"
                    >
                      <span className="text-sm text-rose-400 font-mono font-bold tabular-nums">
                        {budgetSpent.toLocaleString('vi-VN')}
                      </span>
                      <span className="inline-flex items-center gap-1.5 text-xs font-mono text-zinc-500 shrink-0">
                        <span>đ</span>
                        <Lock className="w-3.5 h-3.5 text-zinc-500" />
                      </span>
                    </div>
                  </div>
                </div>

                {/* Bảng đối soát tự động 3 nguồn chi từ Sổ Cái */}
                <div className="rounded-xl bg-zinc-900/55 border border-zinc-800/80 p-3 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[10.5px]">
                    <span className="font-bold uppercase tracking-wider text-zinc-400">
                      Đối soát sổ cái tự động
                    </span>
                    <span className="font-mono text-zinc-500">
                      {disbursementCount.toLocaleString('vi-VN')} lượt giải ngân hợp lệ
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <div className="rounded-lg bg-zinc-950/75 border border-zinc-800/80 px-2.5 py-2">
                      <div className="flex items-center gap-1.5 text-[10.5px] text-zinc-400">
                        <Receipt className="w-3 h-3 text-cyan-400 shrink-0" />
                        <span className="truncate">Trợ giá đơn hàng</span>
                      </div>
                      <div className="text-xs font-mono font-bold text-white mt-1 tabular-nums">
                        {orderDiscountSpent.toLocaleString('vi-VN')} đ
                      </div>
                    </div>

                    <div className="rounded-lg bg-zinc-950/75 border border-zinc-800/80 px-2.5 py-2">
                      <div className="flex items-center gap-1.5 text-[10.5px] text-zinc-400">
                        <Ticket className="w-3 h-3 text-purple-400 shrink-0" />
                        <span className="truncate">Voucher sự kiện</span>
                      </div>
                      <div className="text-xs font-mono font-bold text-white mt-1 tabular-nums">
                        {voucherSpent.toLocaleString('vi-VN')} đ
                      </div>
                    </div>

                    <div className="rounded-lg bg-zinc-950/75 border border-zinc-800/80 px-2.5 py-2">
                      <div className="flex items-center gap-1.5 text-[10.5px] text-zinc-400">
                        <Wallet className="w-3 h-3 text-emerald-400 shrink-0" />
                        <span className="truncate">Hoàn &amp; Thưởng ví</span>
                      </div>
                      <div className="text-xs font-mono font-bold text-white mt-1 tabular-nums">
                        {cashRewardSpent.toLocaleString('vi-VN')} đ
                      </div>
                    </div>
                  </div>

                  {(reclaimedFromCancelled > 0 || pendingVoucherCommitted > 0) && (
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1.5 border-t border-zinc-800/70 text-[10.5px]">
                      {reclaimedFromCancelled > 0 && (
                        <span className="inline-flex items-center gap-1 text-emerald-400 font-medium">
                          <RotateCcw className="w-3 h-3 shrink-0" />
                          <span>
                            Đã hoàn ngân sách từ đơn hủy:{' '}
                            <strong className="font-mono tabular-nums">
                              +{reclaimedFromCancelled.toLocaleString('vi-VN')} đ
                            </strong>
                          </span>
                        </span>
                      )}
                      {pendingVoucherCommitted > 0 && (
                        <span className="inline-flex items-center gap-1 text-amber-300 font-medium">
                          <Ticket className="w-3 h-3 shrink-0" />
                          <span>
                            Voucher đã phát chờ dùng:{' '}
                            <strong className="font-mono tabular-nums">
                              {pendingVoucherCommitted.toLocaleString('vi-VN')} đ
                            </strong>
                          </span>
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {/* Preset ngân sách nằm gọn đúng 1 hàng */}
                <div className="grid grid-cols-5 gap-1.5">
                  {BUDGET_PRESETS.map((preset) => {
                    const active = budgetTotal === preset.value;
                    return (
                      <button
                        key={preset.value}
                        type="button"
                        onClick={() =>
                          onChange((prev) => ({ ...prev, budgetTotal: preset.value }))
                        }
                        className={`py-1.5 rounded-lg text-[11px] font-bold font-mono border transition-all cursor-pointer touch-manipulation ${
                          active
                            ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300 shadow-sm'
                            : 'bg-zinc-900/80 border-zinc-800 text-zinc-400 hover:text-white hover:border-zinc-700'
                        }`}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                </div>

                {/* Giới hạn Slot tham gia — thẳng hàng tuyệt đối không rớt dòng lẻ */}
                <div className="pt-3 border-t border-zinc-800/80 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-[11px] font-semibold text-zinc-400 flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                      <span>Giới hạn Slot tham gia</span>
                    </label>
                    <span className="text-[10.5px] text-zinc-500 whitespace-nowrap">
                      {maxSlots > 0 ? `Tối đa ${maxSlots.toLocaleString('vi-VN')} slot` : '0 = Không giới hạn'}
                    </span>
                  </div>

                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                    <input
                      type="number"
                      min={0}
                      step={1}
                      value={maxSlots}
                      onChange={(e) =>
                        onChange((prev) => ({
                          ...prev,
                          maxSlots: Math.max(0, Math.floor(Number(e.target.value) || 0)),
                        }))
                      }
                      placeholder="0"
                      className="w-full sm:w-28 bg-zinc-900/90 border border-zinc-800 hover:border-zinc-700 focus:border-cyan-500 rounded-xl px-3 py-2 text-sm text-cyan-300 font-mono font-bold outline-none transition-colors shrink-0"
                    />

                    <div className="grid grid-cols-5 gap-1.5 flex-1 min-w-0">
                      {SLOT_PRESETS.map((preset) => {
                        const active = maxSlots === preset.value;
                        return (
                          <button
                            key={preset.value}
                            type="button"
                            title={preset.fullLabel}
                            onClick={() =>
                              onChange((prev) => ({ ...prev, maxSlots: preset.value }))
                            }
                            className={`py-2 px-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer touch-manipulation whitespace-nowrap text-center ${
                              active
                                ? 'bg-cyan-500/20 border-cyan-500/50 text-cyan-300 shadow-sm'
                                : 'bg-zinc-900/80 border-zinc-800 text-zinc-400 hover:text-white hover:border-zinc-700'
                            }`}
                          >
                            {preset.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>

              {/* SECTION C: Hình ảnh & Nội dung */}
              <div className="rounded-2xl bg-zinc-950/65 border border-zinc-800/85 p-3.5 sm:p-4 space-y-3.5">
                <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                  <ImageIcon className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span>Hình ảnh &amp; Nội dung hiển thị</span>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-zinc-400 mb-1.5">
                    Đường dẫn Banner (URL)
                  </label>
                  <input
                    type="url"
                    placeholder="https://images.unsplash.com/..."
                    value={formData.bannerUrl || ''}
                    onChange={(e) =>
                      onChange((prev) => ({ ...prev, bannerUrl: e.target.value }))
                    }
                    className="w-full bg-zinc-900/90 border border-zinc-800 hover:border-zinc-700 focus:border-cyan-500 rounded-xl px-3.5 py-2 text-xs sm:text-sm text-white placeholder:text-zinc-500 outline-none transition-colors"
                  />

                  {bannerTrimmed && !bannerImgFailed && (
                    <div className="relative mt-2.5 h-24 sm:h-28 w-full rounded-xl overflow-hidden border border-zinc-800 bg-zinc-900">
                      <img
                        src={bannerTrimmed}
                        alt="Banner preview"
                        onError={() => setBannerImgFailed(true)}
                        className="w-full h-full object-cover object-center"
                      />
                      <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded-md bg-black/75 backdrop-blur-sm border border-white/10 text-[10px] font-semibold text-zinc-200">
                        Xem trước ảnh bìa
                      </span>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-zinc-400 mb-1.5">
                    Mô tả sự kiện
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Mô tả ngắn gọn nội dung sự kiện..."
                    value={formData.description || ''}
                    onChange={(e) =>
                      onChange((prev) => ({ ...prev, description: e.target.value }))
                    }
                    className="w-full bg-zinc-900/90 border border-zinc-800 hover:border-zinc-700 focus:border-cyan-500 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-zinc-100 placeholder:text-zinc-500 outline-none transition-colors leading-relaxed resize-none sidebar-scrollbar"
                  />
                </div>

                <div>
                  <label className="flex items-center gap-1.5 text-[11px] font-semibold text-zinc-400 mb-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <span>Thể lệ &amp; Điều kiện áp dụng</span>
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Nêu rõ thể lệ, khung giờ, điều kiện áp dụng khi đặt đơn / nạp ví..."
                    value={formData.rules || ''}
                    onChange={(e) =>
                      onChange((prev) => ({ ...prev, rules: e.target.value }))
                    }
                    className="w-full bg-zinc-900/90 border border-zinc-800 hover:border-zinc-700 focus:border-amber-500/70 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-amber-200 placeholder:text-zinc-500 outline-none transition-colors leading-relaxed resize-none sidebar-scrollbar"
                  />
                </div>
              </div>

              {/* Toggle Tự động Broadcast Email */}
              <button
                type="button"
                onClick={() => onToggleBroadcast(!autoBroadcastOnSave)}
                className={`w-full flex items-center justify-between gap-3 p-3.5 rounded-2xl border text-left transition-all cursor-pointer touch-manipulation ${
                  autoBroadcastOnSave
                    ? 'bg-cyan-950/35 border-cyan-500/45 shadow-sm shadow-cyan-500/10'
                    : 'bg-zinc-950/65 border-zinc-800/85 hover:border-zinc-700'
                }`}
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 border ${
                      autoBroadcastOnSave
                        ? 'bg-cyan-500/20 border-cyan-500/40 text-cyan-300'
                        : 'bg-zinc-900 border-zinc-800 text-zinc-400'
                    }`}
                  >
                    <Mail className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-white leading-snug">
                      Tự động gửi Email &amp; Thông báo toàn sàn khi lưu
                    </div>
                    <div className="text-[11px] text-zinc-400 mt-0.5 leading-relaxed">
                      Thông báo In-App (bấm mở popup sự kiện) và gửi email tiếp thị tới khách hàng.
                    </div>
                  </div>
                </div>

                <span
                  className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                    autoBroadcastOnSave ? 'bg-cyan-500' : 'bg-zinc-700'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      autoBroadcastOnSave ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </span>
              </button>
            </div>

            {/* 3. Pinned Footer */}
            <div className="shrink-0 px-4 sm:px-6 py-3.5 sm:py-4 border-t border-zinc-800/90 bg-zinc-950/90 backdrop-blur-md flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-xl bg-zinc-800/90 hover:bg-zinc-700 text-zinc-300 hover:text-white font-bold text-xs sm:text-sm transition-colors cursor-pointer touch-manipulation"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-5 sm:px-6 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-black font-black text-xs sm:text-sm shadow-lg shadow-amber-500/20 active:scale-[0.98] transition-all cursor-pointer touch-manipulation whitespace-nowrap"
              >
                <Save className="w-4 h-4 shrink-0" />
                <span>Lưu Sự Kiện</span>
              </button>
            </div>
          </motion.form>
        </motion.div>
      )}
    </AnimatePresence>
  );

  return createPortal(modalContent, document.body);
}
