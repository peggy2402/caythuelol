'use client';

import React, { useEffect, useState } from 'react';
import { XCircle, Loader2, Landmark } from 'lucide-react';

interface BankInfo {
  bankName: string;
  accountNumber: string;
  accountHolder: string;
}

interface CancelOrderModalProps {
  isOpen: boolean;
  onClose: () => void;
  order: any;
  cancelReason: string;
  setCancelReason: (reason: string) => void;
  isSubmittingCancel: boolean;
  financeV2Enabled?: boolean;
  defaultBankInfo?: Partial<BankInfo> | null;
  onConfirmCancel: (bankInfo?: BankInfo) => void;
}

export default function CancelOrderModal({
  isOpen,
  onClose,
  order,
  cancelReason,
  setCancelReason,
  isSubmittingCancel,
  financeV2Enabled = false,
  defaultBankInfo,
  onConfirmCancel,
}: CancelOrderModalProps) {
  const [bankName, setBankName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [accountHolder, setAccountHolder] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setBankName(String(defaultBankInfo?.bankName || '').trim());
    setAccountNumber(String(defaultBankInfo?.accountNumber || '').trim());
    setAccountHolder(String(defaultBankInfo?.accountHolder || '').trim());
  }, [isOpen, defaultBankInfo?.bankName, defaultBankInfo?.accountNumber, defaultBankInfo?.accountHolder]);

  if (!isOpen || !order) return null;

  const isPaidOrder = order.status !== 'PENDING_PAYMENT';
  const requiresBankInput = Boolean(financeV2Enabled && isPaidOrder);
  const isBankValid =
    !requiresBankInput ||
    (bankName.trim().length > 0 && accountNumber.trim().length > 0 && accountHolder.trim().length > 0);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm p-3 sm:p-4 animate-in fade-in duration-200">
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-md shadow-2xl animate-in zoom-in-95 duration-200 flex flex-col max-h-[min(740px,calc(100dvh-2rem))] overflow-hidden">
        <div className="flex items-center gap-3 text-red-400 p-4 sm:p-6 pb-3 sm:pb-4 border-b border-zinc-800 shrink-0">
          <div className="p-2.5 sm:p-3 bg-red-500/10 rounded-xl border border-red-500/20 shrink-0">
            <XCircle className="w-6 h-6 text-red-500" />
          </div>
          <div className="min-w-0">
            <h3 className="text-base sm:text-lg font-bold text-white">Xác nhận Hủy Đơn Hàng</h3>
            <p className="text-xs text-zinc-400">
              {!isPaidOrder
                ? 'Đơn chưa thanh toán — hủy ngay không phát sinh hoàn tiền'
                : financeV2Enabled
                  ? 'Hoàn tiền 100% về tài khoản ngân hàng của bạn'
                  : 'Hoàn tiền 100% ngay lập tức vào Ví tài khoản'}
            </p>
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
            {isPaidOrder && (
              <>
                <div className="flex justify-between items-center gap-2">
                  <span className="text-zinc-500 min-w-0">Số tiền hoàn trả:</span>
                  <span className="font-mono text-emerald-400 font-bold text-sm whitespace-nowrap shrink-0">
                    {((order.pricing?.deposit_amount ?? order.pricing?.total_amount) || 0).toLocaleString()} đ
                  </span>
                </div>
                <div className="flex justify-between items-center gap-2">
                  <span className="text-zinc-500 min-w-0">Hình thức hoàn:</span>
                  <span className="text-zinc-300 font-medium text-right">
                    {financeV2Enabled
                      ? 'Chuyển khoản về STK ngân hàng'
                      : 'Cộng trực tiếp vào số dư ví'}
                  </span>
                </div>
              </>
            )}
          </div>

          {requiresBankInput && (
            <div className="bg-cyan-950/20 border border-cyan-500/30 rounded-xl p-3.5 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-cyan-300">
                <Landmark className="w-4 h-4 shrink-0" />
                <span>Thông tin Ngân hàng nhận hoàn tiền *</span>
              </div>
              <div className="space-y-2.5">
                <div>
                  <label className="text-[11px] font-semibold text-zinc-400 block mb-1">
                    Tên ngân hàng *
                  </label>
                  <input
                    type="text"
                    value={bankName}
                    onChange={(e) => setBankName(e.target.value)}
                    placeholder="VD: MB Bank, Vietcombank, Techcombank..."
                    className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-3 py-2 text-base sm:text-xs text-white focus:border-cyan-500 outline-none"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-zinc-400 block mb-1">
                    Số tài khoản *
                  </label>
                  <input
                    type="text"
                    value={accountNumber}
                    onChange={(e) => setAccountNumber(e.target.value)}
                    placeholder="Nhập chính xác số tài khoản..."
                    className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-3 py-2 text-base sm:text-xs text-white font-mono focus:border-cyan-500 outline-none"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-zinc-400 block mb-1">
                    Tên chủ tài khoản (Không dấu) *
                  </label>
                  <input
                    type="text"
                    value={accountHolder}
                    onChange={(e) => setAccountHolder(e.target.value.toUpperCase())}
                    placeholder="VD: NGUYEN VAN A"
                    className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-3 py-2 text-base sm:text-xs text-white uppercase focus:border-cyan-500 outline-none"
                  />
                </div>
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-zinc-400 block">Lý do hủy đơn (tùy chọn):</label>
            <textarea
              className="w-full bg-zinc-950 border border-zinc-700 rounded-xl p-3 text-base sm:text-sm text-white focus:border-red-500 outline-none h-20"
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
            onClick={() =>
              onConfirmCancel(
                requiresBankInput
                  ? {
                      bankName: bankName.trim(),
                      accountNumber: accountNumber.trim(),
                      accountHolder: accountHolder.trim(),
                    }
                  : undefined,
              )
            }
            disabled={isSubmittingCancel || !isBankValid}
            className="px-4 sm:px-5 py-2.5 bg-red-600 hover:bg-red-500 text-white rounded-xl text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-lg shadow-red-600/30 cursor-pointer whitespace-nowrap"
          >
            {isSubmittingCancel ? (
              <Loader2 className="w-4 h-4 animate-spin shrink-0" />
            ) : isPaidOrder ? (
              'Xác nhận hủy & Hoàn tiền'
            ) : (
              'Xác nhận hủy đơn'
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
