'use client';

import React, { useEffect } from 'react';
import {
  AlertCircle,
  Loader2,
  X,
  KeyRound,
  ShieldAlert,
  Lock,
  UserX,
  TrendingDown,
  HelpCircle,
  Clock,
  Ban,
  Crosshair,
  CheckCircle2,
} from 'lucide-react';
import {
  BOOSTER_DISPUTE_CATEGORIES,
  CUSTOMER_DISPUTE_CATEGORIES,
} from '@/lib/disputeConstants';

interface DisputeModalProps {
  isOpen: boolean;
  onClose: () => void;
  disputeReason: string;
  setDisputeReason: (reason: string) => void;
  disputeCategory: string;
  setDisputeCategory: (category: string) => void;
  isSubmittingDispute: boolean;
  onConfirmDispute: () => void;
  isBooster?: boolean;
}

const getCategoryIcon = (code: string) => {
  switch (code) {
    case 'WRONG_CREDENTIALS':
      return <KeyRound className="w-4 h-4 shrink-0" />;
    case 'TWO_FACTOR_AUTH':
      return <ShieldAlert className="w-4 h-4 shrink-0" />;
    case 'ACCOUNT_LOCKED':
      return <Lock className="w-4 h-4 shrink-0" />;
    case 'CUSTOMER_LOGIN_CONFLICT':
      return <UserX className="w-4 h-4 shrink-0" />;
    case 'RANK_MISMATCH':
    case 'DROPPED_RANK':
      return <TrendingDown className="w-4 h-4 shrink-0" />;
    case 'SLOW_PROGRESS':
      return <Clock className="w-4 h-4 shrink-0" />;
    case 'BOOSTER_VIOLATION':
      return <Ban className="w-4 h-4 shrink-0" />;
    case 'WRONG_SERVICE':
      return <Crosshair className="w-4 h-4 shrink-0" />;
    default:
      return <HelpCircle className="w-4 h-4 shrink-0" />;
  }
};

export default function DisputeModal({
  isOpen,
  onClose,
  disputeReason,
  setDisputeReason,
  disputeCategory,
  setDisputeCategory,
  isSubmittingDispute,
  onConfirmDispute,
  isBooster = false,
}: DisputeModalProps) {
  const categories = isBooster ? BOOSTER_DISPUTE_CATEGORIES : CUSTOMER_DISPUTE_CATEGORIES;

  // Chọn sẵn danh mục đầu tiên khi mở modal nếu chưa chọn
  useEffect(() => {
    if (isOpen && (!disputeCategory || !categories.some((c) => c.code === disputeCategory))) {
      setDisputeCategory(categories[0].code);
    }
  }, [isOpen, isBooster, disputeCategory, categories, setDisputeCategory]);

  // Đóng modal bằng phím ESC khi không loading
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmittingDispute) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isSubmittingDispute, onClose]);

  if (!isOpen) return null;

  const selectedCat = categories.find((c) => c.code === disputeCategory) || categories[0];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-3 sm:p-4 animate-in fade-in duration-200"
      onClick={() => {
        if (!isSubmittingDispute) onClose();
      }}
    >
      <div
        className="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-lg max-h-[92vh] flex flex-col shadow-2xl animate-in zoom-in-95 duration-200 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header cố định */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-800/80 bg-zinc-950/60 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-400 shrink-0">
              <AlertCircle className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-extrabold text-white">
                {isBooster ? 'Báo cáo sự cố đơn hàng' : 'Báo lỗi / Khiếu nại đơn hàng'}
              </h3>
              <p className="text-[11.5px] text-zinc-400 mt-0.5">
                {isBooster
                  ? 'Chọn đúng loại sự cố để Khách hàng sửa nhanh tài khoản hoặc Admin hỗ trợ'
                  : 'Chọn vấn đề bạn gặp phải để Admin LeoRank đối soát và bảo vệ quyền lợi'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmittingDispute}
            className="text-zinc-400 hover:text-white p-1.5 rounded-lg hover:bg-zinc-800 transition-colors cursor-pointer disabled:opacity-40"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body có scroll */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {/* Bước 1: Chọn loại sự cố */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-zinc-300 uppercase tracking-wider block">
              1. Chọn loại {isBooster ? 'sự cố gặp phải' : 'khiếu nại'}
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {categories.map((cat) => {
                const isSelected = selectedCat.code === cat.code;
                return (
                  <button
                    key={cat.code}
                    type="button"
                    onClick={() => setDisputeCategory(cat.code)}
                    className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer flex items-start gap-2.5 ${
                      isSelected
                        ? 'bg-rose-500/15 border-rose-500/60 text-white shadow-md shadow-rose-950/30'
                        : 'bg-zinc-950/70 border-zinc-800 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
                    }`}
                  >
                    <div
                      className={`mt-0.5 ${
                        isSelected ? 'text-rose-400' : 'text-zinc-500'
                      }`}
                    >
                      {getCategoryIcon(cat.code)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold leading-snug flex items-center justify-between gap-1">
                        <span className="truncate">{cat.shortLabel}</span>
                        {isSelected && (
                          <CheckCircle2 className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                        )}
                      </div>
                      <p className="text-[10.5px] text-zinc-500 mt-0.5 line-clamp-2 leading-tight">
                        {cat.description}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Gợi ý nhanh cho Booster khi chọn sai TK/MK */}
          {isBooster && selectedCat.allowsAccountEdit && (
            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/25 text-[11.5px] text-amber-200/90 leading-relaxed">
              <strong className="text-amber-300 font-bold">Cơ chế xử lý nhanh:</strong> Ngay sau khi bạn gửi báo cáo, Khách hàng sẽ nhận thông báo kèm nút <strong className="text-white">Cập nhật lại Tài khoản / Mật khẩu</strong> hoặc <strong className="text-white">Hủy đơn</strong>. Khi khách sửa xong, bạn có thể bấm <strong className="text-emerald-300">Rút báo cáo &amp; Tiếp tục cày</strong> bất kỳ lúc nào.
            </div>
          )}

          {/* Bước 2: Nhập mô tả chi tiết */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-zinc-300 uppercase tracking-wider block">
              2. Mô tả chi tiết ({selectedCat.label})
            </label>
            <textarea
              className="w-full bg-zinc-950 border border-zinc-700 rounded-xl p-3 text-sm text-white h-28 focus:border-rose-500 outline-none resize-none transition-colors placeholder:text-zinc-500"
              placeholder={selectedCat.placeholder}
              value={disputeReason}
              onChange={(e) => setDisputeReason(e.target.value)}
            />
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-zinc-800/80 bg-zinc-950/60 flex items-center justify-end gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-zinc-400 hover:text-white cursor-pointer text-sm font-semibold rounded-xl hover:bg-zinc-800 transition-colors"
            disabled={isSubmittingDispute}
          >
            Hủy
          </button>
          <button
            type="button"
            onClick={onConfirmDispute}
            disabled={isSubmittingDispute || !disputeReason.trim()}
            className="px-5 py-2.5 bg-rose-600 hover:bg-rose-500 text-white rounded-xl font-bold flex items-center justify-center gap-2 min-w-36 disabled:opacity-50 cursor-pointer shadow-lg shadow-rose-600/25 text-sm transition-colors"
          >
            {isSubmittingDispute ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : isBooster ? (
              'Gửi báo sự cố'
            ) : (
              'Gửi khiếu nại'
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
