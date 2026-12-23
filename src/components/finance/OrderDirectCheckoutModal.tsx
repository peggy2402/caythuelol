'use client';

import React, { useEffect, useState, useCallback } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { toast } from 'sonner';
import {
  QrCode,
  Copy,
  Check,
  Clock,
  RefreshCw,
  ShieldCheck,
  Loader2,
} from 'lucide-react';

interface OrderDirectCheckoutModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  orderId: string;
  orderCode?: string;
  bankInfo?: {
    bankId: string;
    bankName?: string;
    accountNo: string;
    accountName: string;
  } | null;
  onPaid?: () => void;
}

export default function OrderDirectCheckoutModal({
  open,
  onOpenChange,
  orderId,
  orderCode,
  bankInfo,
  onPaid,
}: OrderDirectCheckoutModalProps) {
  const [loading, setLoading] = useState(false);
  const [payment, setPayment] = useState<{
    paymentReference: string;
    expectedAmount: number;
    status: string;
    expiresAt: string;
  } | null>(null);
  const [copiedField, setCopiedField] = useState<string>('');
  const [secondsLeft, setSecondsLeft] = useState<number>(1800);

  const initIntent = useCallback(async () => {
    if (!orderId) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/finance-v2/orders/${orderId}/payment-intent`, {
        method: 'POST',
      });
      const json = await res.json();
      if (!res.ok || !json?.success) {
        throw new Error(json?.message || 'Không thể khởi tạo thanh toán đơn hàng');
      }
      setPayment(json.payment);
      if (json.payment?.status === 'PAID') {
        toast.success('Đơn hàng đã được thanh toán thành công!');
        onPaid?.();
      }
    } catch (err: any) {
      toast.error(err?.message || 'Không thể khởi tạo thanh toán đơn hàng');
    } finally {
      setLoading(false);
    }
  }, [orderId, onPaid]);

  useEffect(() => {
    if (open && orderId) {
      initIntent();
    }
  }, [open, orderId, initIntent]);

  useEffect(() => {
    if (!payment?.expiresAt || payment.status === 'PAID') return;
    const updateTimer = () => {
      const diff = Math.max(
        0,
        Math.floor((new Date(payment.expiresAt).getTime() - Date.now()) / 1000),
      );
      setSecondsLeft(diff);
    };
    updateTimer();
    const timer = setInterval(updateTimer, 1000);
    return () => clearInterval(timer);
  }, [payment]);

  const copyText = async (label: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(label);
      toast.success(`Đã sao chép ${label}`);
      setTimeout(() => setCopiedField(''), 1500);
    } catch {
      toast.error('Không thể sao chép tự động');
    }
  };

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  const qrUrl =
    bankInfo && payment
      ? `https://img.vietqr.io/image/${encodeURIComponent(
          bankInfo.bankId || 'MB',
        )}-${encodeURIComponent(bankInfo.accountNo)}-compact2.png?amount=${
          payment.expectedAmount
        }&addInfo=${encodeURIComponent(payment.paymentReference)}&accountName=${encodeURIComponent(
          bankInfo.accountName || '',
        )}`
      : '';

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-zinc-950 border border-zinc-800 text-zinc-100 rounded-2xl max-w-md w-[calc(100vw-24px)] p-5 sm:p-6">
        <DialogHeader>
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
              <QrCode size={18} />
            </div>
            <div>
              <DialogTitle className="text-base sm:text-lg font-extrabold text-white">
                Thanh Toán Đơn Hàng {orderCode ? `#${orderCode}` : ''}
              </DialogTitle>
              <DialogDescription className="text-xs text-zinc-400">
                Chuyển khoản đúng số tiền & nội dung cho đơn hàng này
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {loading && !payment ? (
          <div className="py-12 flex flex-col items-center justify-center gap-3 text-zinc-400 text-xs">
            <Loader2 size={24} className="animate-spin text-cyan-400" />
            <span>Đang tạo mã thanh toán đơn hàng...</span>
          </div>
        ) : payment ? (
          <div className="space-y-4 mt-2">
            {qrUrl && (
              <div className="bg-white rounded-2xl p-3 w-52 h-52 mx-auto flex items-center justify-center shadow-lg">
                <img
                  src={qrUrl}
                  alt="VietQR thanh toán đơn hàng"
                  className="w-full h-full object-contain"
                />
              </div>
            )}

            <div className="rounded-xl bg-zinc-900/90 border border-zinc-800 divide-y divide-zinc-800/80 text-xs">
              <div className="p-3 flex items-center justify-between gap-2">
                <span className="text-zinc-400">Số tiền thanh toán</span>
                <span className="font-black font-mono text-sm text-emerald-400">
                  {payment.expectedAmount.toLocaleString('vi-VN')} đ
                </span>
              </div>
              <div className="p-3 flex items-center justify-between gap-2">
                <span className="text-zinc-400">Nội dung chuyển khoản</span>
                <button
                  type="button"
                  onClick={() => copyText('nội dung CK', payment.paymentReference)}
                  className="inline-flex items-center gap-1.5 font-mono font-bold text-cyan-300 hover:text-cyan-200 cursor-pointer"
                >
                  <span>{payment.paymentReference}</span>
                  {copiedField === 'nội dung CK' ? (
                    <Check size={13} className="text-emerald-400" />
                  ) : (
                    <Copy size={13} />
                  )}
                </button>
              </div>
              {bankInfo && (
                <div className="p-3 flex items-center justify-between gap-2">
                  <span className="text-zinc-400">Tài khoản thụ hưởng</span>
                  <span className="font-semibold text-zinc-200 text-right">
                    {bankInfo.bankName || bankInfo.bankId} · {bankInfo.accountNo}
                  </span>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between text-[11px] text-zinc-400 px-1">
              <span className="inline-flex items-center gap-1.5">
                <Clock size={13} className="text-amber-400" />
                <span>
                  Hết hạn sau: <strong className="font-mono text-amber-300">{mins}:{secs}</strong>
                </span>
              </span>
              <span className="inline-flex items-center gap-1 text-emerald-400">
                <ShieldCheck size={13} />
                <span>Thanh toán trực tiếp</span>
              </span>
            </div>

            <button
              type="button"
              onClick={initIntent}
              disabled={loading}
              className="w-full min-h-[42px] rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-extrabold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
            >
              <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
              <span>Kiểm tra trạng thái thanh toán</span>
            </button>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
