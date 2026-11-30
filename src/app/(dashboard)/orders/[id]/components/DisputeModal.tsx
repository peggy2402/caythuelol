'use client';

import React from 'react';
import { AlertCircle, Loader2 } from 'lucide-react';

interface DisputeModalProps {
  isOpen: boolean;
  onClose: () => void;
  disputeReason: string;
  setDisputeReason: (reason: string) => void;
  isSubmittingDispute: boolean;
  onConfirmDispute: () => void;
  isBooster?: boolean;
}

export default function DisputeModal({
  isOpen,
  onClose,
  disputeReason,
  setDisputeReason,
  isSubmittingDispute,
  onConfirmDispute,
  isBooster = false,
}: DisputeModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-md p-6 shadow-2xl animate-in zoom-in-95 duration-200">
        <h3 className="text-xl font-bold text-white mb-2 flex items-center gap-2">
          <AlertCircle className="w-5 h-5 text-rose-500" />
          <span>{isBooster ? 'Báo cáo sự cố đơn hàng' : 'Báo lỗi / Khiếu nại đơn hàng'}</span>
        </h3>
        <p className="text-xs text-zinc-400 mb-4">
          {isBooster
            ? 'Nếu bạn gặp sự cố về tài khoản, mật khẩu hoặc không thể tiếp tục thực hiện đơn hàng, hãy báo cáo để Ban Quản Trị hỗ trợ.'
            : 'Nếu Booster cày sai cam kết, làm tụt rank hoặc vi phạm điều khoản, hãy gửi mô tả chi tiết để Admin can thiệp.'}
        </p>

        <textarea
          className="w-full bg-zinc-950 border border-zinc-700 rounded-xl p-3 text-sm text-white mb-4 h-32 focus:border-rose-500 outline-none resize-none transition-colors"
          placeholder={
            isBooster
              ? 'Mô tả sự cố bạn gặp phải (VD: Khách sai mật khẩu, tài khoản dính mã xác thực 2FA không liên hệ được, khách vào nick tranh chơi, acc bị cấm đấu xếp hạng...)'
              : 'Mô tả vấn đề bạn gặp phải (VD: Booster làm tụt rank, cày sai mục tiêu cam kết, nghi ngờ dùng phần mềm can thiệp thứ ba, thái độ tiêu cực...)'
          }
          value={disputeReason}
          onChange={(e) => setDisputeReason(e.target.value)}
        />
        <div className="flex gap-3 justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 text-zinc-400 hover:text-white cursor-pointer text-sm font-medium transition-colors"
            disabled={isSubmittingDispute}
          >
            Hủy
          </button>
          <button
            onClick={onConfirmDispute}
            disabled={isSubmittingDispute || !disputeReason.trim()}
            className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white rounded-xl font-bold flex items-center justify-center min-w-32 disabled:opacity-50 cursor-pointer shadow-lg shadow-rose-600/25 text-sm transition-colors"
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
