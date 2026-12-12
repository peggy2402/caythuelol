'use client';

import React from 'react';
import { XCircle, Loader2 } from 'lucide-react';

interface CancelOrderModalProps {
  isOpen: boolean;
  onClose: () => void;
  order: any;
  cancelReason: string;
  setCancelReason: (reason: string) => void;
  isSubmittingCancel: boolean;
  onConfirmCancel: () => void;
}

export default function CancelOrderModal({
  isOpen,
  onClose,
  order,
  cancelReason,
  setCancelReason,
  isSubmittingCancel,
  onConfirmCancel,
}: CancelOrderModalProps) {
  if (!isOpen || !order) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm p-3 sm:p-4 animate-in fade-in duration-200">
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-md shadow-2xl animate-in zoom-in-95 duration-200 flex flex-col max-h-[min(680px,calc(100dvh-2rem))] overflow-hidden">
        <div className="flex items-center gap-3 text-red-400 p-4 sm:p-6 pb-3 sm:pb-4 border-b border-zinc-800 shrink-0">
          <div className="p-2.5 sm:p-3 bg-red-500/10 rounded-xl border border-red-500/20 shrink-0">
            <XCircle className="w-6 h-6 text-red-500" />
          </div>
          <div className="min-w-0">
            <h3 className="text-base sm:text-lg font-bold text-white">Xác nhận Hủy Đơn Hàng</h3>
            <p className="text-xs text-zinc-400">Hoàn tiền 100% ngay lập tức vào Ví tài khoản</p>
          </div>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-6 space-y-4">
          <div className="bg-zinc-950 p-3.5 sm:p-4 rounded-xl border border-zinc-800 space-y-2 text-xs">
            <div className="flex justify-between items-center gap-2">
              <span className="text-zinc-500 min-w-0">Mã đơn hàng:</span>
              <span className="font-mono text-cyan-300 font-bold whitespace-nowrap shrink-0">
                #{order.orderCode || order._id?.slice(-6).toUpperCase()}
              </span>
            </div>
            <div className="flex justify-between items-center gap-2">
              <span className="text-zinc-500 min-w-0">Số tiền hoàn trả:</span>
              <span className="font-mono text-emerald-400 font-bold text-sm whitespace-nowrap shrink-0">
                {((order.pricing?.deposit_amount ?? order.pricing?.total_amount) || 0).toLocaleString()} đ
              </span>
            </div>
            <div className="flex justify-between items-center gap-2">
              <span className="text-zinc-500 min-w-0">Hình thức hoàn:</span>
              <span className="text-zinc-300 font-medium text-right">Cộng trực tiếp vào số dư ví</span>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-zinc-400 block">Lý do hủy đơn (tùy chọn):</label>
            <textarea
              className="w-full bg-zinc-950 border border-zinc-700 rounded-xl p-3 text-base sm:text-sm text-white focus:border-red-500 outline-none h-24"
              placeholder="Ví dụ: Đổi ý, muốn đặt gói cày khác, bận công việc..."
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2.5 justify-end p-4 sm:p-6 pt-3 sm:pt-4 border-t border-zinc-800 shrink-0">
          <button
            onClick={onClose}
            className="px-4 py-2.5 text-sm text-zinc-400 hover:text-white rounded-xl hover:bg-zinc-800 transition-colors cursor-pointer whitespace-nowrap"
            disabled={isSubmittingCancel}
          >
            Đóng
          </button>
          <button
            onClick={onConfirmCancel}
            disabled={isSubmittingCancel}
            className="px-4 sm:px-5 py-2.5 bg-red-600 hover:bg-red-500 text-white rounded-xl text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-50 transition-colors shadow-lg shadow-red-600/30 cursor-pointer whitespace-nowrap"
          >
            {isSubmittingCancel ? <Loader2 className="w-4 h-4 animate-spin shrink-0" /> : 'Xác nhận hủy & Hoàn tiền'}
          </button>
        </div>
      </div>
    </div>
  );
}
