'use client';

import React, { useEffect, useState, useCallback, useRef } from 'react';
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
  Landmark,
  FlaskConical,
} from 'lucide-react';

interface BankInfo {
  bankId: string;
  bankName?: string;
  accountNo: string;
  accountName: string;
}

interface OrderDirectCheckoutModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  orderId: string;
  orderCode?: string;
  bankInfo?: BankInfo | null;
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
  const [resolvedBankInfo, setResolvedBankInfo] = useState<BankInfo | null>(bankInfo || null);
  const [payment, setPayment] = useState<{
    paymentReference: string;
    expectedAmount: number;
    status: string;
    expiresAt: string;
    isTest?: boolean;
  } | null>(null);
  const [simulatingTest, setSimulatingTest] = useState(false);
  const [copiedField, setCopiedField] = useState<string>('');
  const [secondsLeft, setSecondsLeft] = useState<number>(1800);
  const paidHandledRef = useRef(false);

  useEffect(() => {
    if (bankInfo) {
      setResolvedBankInfo(bankInfo);
    }
  }, [bankInfo]);

  const initIntent = useCallback(
    async (silent = false) => {
      if (!orderId) return;
      if (!silent) setLoading(true);
      try {
        const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
        const res = await fetch(`/api/finance-v2/orders/${orderId}/payment-intent`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
        });
        const json = await res.json();
        if (!res.ok || !json?.success) {
          throw new Error(json?.message || 'Không thể khởi tạo thanh toán đơn hàng');
        }
        setPayment(json.payment);
        if (json.bankInfo) {
          setResolvedBankInfo(json.bankInfo);
        }
        if (json.payment?.status === 'PAID' && !paidHandledRef.current) {
          paidHandledRef.current = true;
          toast.success('Đơn hàng đã được thanh toán thành công!');
          onPaid?.();
        }
      } catch (err: any) {
        if (!silent) {
          toast.error(err?.message || 'Không thể khởi tạo thanh toán đơn hàng');
        }
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [orderId, onPaid],
  );

  useEffect(() => {
    if (open && orderId) {
      paidHandledRef.current = false;
      initIntent(false);
    }
  }, [open, orderId, initIntent]);

  // Tự động kiểm tra trạng thái thanh toán mỗi 5 giây khi modal đang mở
  useEffect(() => {
    if (!open || !orderId || payment?.status === 'PAID') return;
    const pollTimer = setInterval(() => {
      initIntent(true);
    }, 5000);
    return () => clearInterval(pollTimer);
  }, [open, orderId, payment?.status, initIntent]);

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

  const handleSimulateTestPayment = async () => {
    if (!orderId || simulatingTest) return;
    setSimulatingTest(true);
    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
      const res = await fetch(`/api/finance-v2/orders/${orderId}/simulate-test-payment`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });
      const json = await res.json();
      if (!res.ok || !json?.success) {
        toast.error(json?.message || 'Không thể giả lập thanh toán Test');
        return;
      }
      paidHandledRef.current = true;
      toast.success('Đã giả lập thanh toán thành công (Tài khoản Test)!');
      onPaid?.();
    } catch {
      toast.error('Lỗi kết nối khi giả lập thanh toán Test');
    } finally {
      setSimulatingTest(false);
    }
  };

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  const activeBank = resolvedBankInfo;
  const sepayQrUrl =
    activeBank && activeBank.accountNo && payment
      ? `https://qr.sepay.vn/img?acc=${encodeURIComponent(activeBank.accountNo)}&bank=${encodeURIComponent(
          activeBank.bankId || 'MB',
        )}&amount=${payment.expectedAmount}&des=${encodeURIComponent(payment.paymentReference)}`
      : '';
  const fallbackVietQrUrl =
    activeBank && activeBank.accountNo && payment
      ? `https://img.vietqr.io/image/${encodeURIComponent(
          activeBank.bankId || 'MB',
        )}-${encodeURIComponent(activeBank.accountNo)}-compact2.png?amount=${
          payment.expectedAmount
        }&addInfo=${encodeURIComponent(payment.paymentReference)}&accountName=${encodeURIComponent(
          activeBank.accountName || '',
        )}`
      : '';

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-zinc-950 border border-zinc-800 text-zinc-100 rounded-2xl max-w-md w-[calc(100vw-1.25rem)] p-0 max-h-[92dvh] flex flex-col overflow-hidden gap-0">
        <DialogHeader className="px-4 sm:px-5 pt-4 pb-3 border-b border-zinc-800/80 shrink-0 text-left">
          <div className="flex items-center gap-2.5 pr-6">
            <div className="w-9 h-9 rounded-xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-400 shrink-0">
              <QrCode size={18} />
            </div>
            <div className="min-w-0">
              <DialogTitle className="text-sm sm:text-base font-extrabold text-white leading-snug">
                Thanh Toán Đơn Hàng {orderCode ? `#${orderCode}` : ''}
              </DialogTitle>
              <DialogDescription className="text-[11px] sm:text-xs text-zinc-400">
                Quét mã VietQR hoặc chuyển khoản đúng số tiền &amp; nội dung
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="flex-1 min-h-0 overflow-y-auto custom-dark-scrollbar px-4 sm:px-5 py-3.5">
        {loading && !payment ? (
          <div className="py-12 flex flex-col items-center justify-center gap-3 text-zinc-400 text-xs">
            <Loader2 size={24} className="animate-spin text-cyan-400" />
            <span>Đang tạo mã thanh toán đơn hàng...</span>
          </div>
        ) : payment ? (
          <div className="space-y-3">
            {sepayQrUrl ? (
              <div className="bg-white rounded-2xl p-2.5 w-40 h-40 sm:w-44 sm:h-44 mx-auto flex items-center justify-center shadow-lg">
                <img
                  src={sepayQrUrl}
                  alt="VietQR thanh toán đơn hàng"
                  className="w-full h-full object-contain"
                  onError={(e) => {
                    if (fallbackVietQrUrl && e.currentTarget.src !== fallbackVietQrUrl) {
                      e.currentTarget.src = fallbackVietQrUrl;
                    }
                  }}
                />
              </div>
            ) : (
              <div className="rounded-xl bg-amber-500/10 border border-amber-500/30 p-3 text-xs text-amber-300 flex items-center gap-2">
                <Landmark size={15} className="shrink-0" />
                <span>Chưa cấu hình tài khoản ngân hàng nhận thanh toán (ADMIN_BANK_INFO) trong Cài đặt Admin.</span>
              </div>
            )}

            <div className="rounded-xl bg-zinc-900/90 border border-zinc-800 divide-y divide-zinc-800/80 text-xs">
              {activeBank && (
                <>
                  <div className="px-3 py-2.5 flex items-center justify-between gap-2">
                    <span className="text-zinc-400">Ngân hàng</span>
                    <span className="font-bold text-white text-right">
                      {activeBank.bankName || activeBank.bankId}
                    </span>
                  </div>
                  <div className="px-3 py-2.5 flex items-center justify-between gap-2">
                    <span className="text-zinc-400">Số tài khoản</span>
                    <button
                      type="button"
                      onClick={() => copyText('số tài khoản', activeBank.accountNo)}
                      className="inline-flex items-center gap-1.5 font-mono font-bold text-white hover:text-cyan-300 cursor-pointer"
                    >
                      <span>{activeBank.accountNo}</span>
                      {copiedField === 'số tài khoản' ? (
                        <Check size={13} className="text-emerald-400" />
                      ) : (
                        <Copy size={13} />
                      )}
                    </button>
                  </div>
                  {activeBank.accountName && (
                    <div className="px-3 py-2.5 flex items-center justify-between gap-2">
                      <span className="text-zinc-400">Chủ tài khoản</span>
                      <span className="font-bold text-zinc-200 text-right uppercase">
                        {activeBank.accountName}
                      </span>
                    </div>
                  )}
                </>
              )}
              <div className="px-3 py-2.5 flex items-center justify-between gap-2">
                <span className="text-zinc-400">Số tiền thanh toán</span>
                <button
                  type="button"
                  onClick={() => copyText('số tiền', String(payment.expectedAmount))}
                  className="inline-flex items-center gap-1.5 font-black font-mono text-sm text-emerald-400 hover:text-emerald-300 cursor-pointer"
                >
                  <span>{payment.expectedAmount.toLocaleString('vi-VN')} đ</span>
                  {copiedField === 'số tiền' ? (
                    <Check size={13} className="text-emerald-400" />
                  ) : (
                    <Copy size={13} />
                  )}
                </button>
              </div>
              <div className="px-3 py-2.5 flex items-center justify-between gap-2">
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
                <span>Tự động xác nhận sau CK</span>
              </span>
            </div>

            <button
              type="button"
              onClick={() => initIntent(false)}
              disabled={loading || simulatingTest}
              className="w-full min-h-[42px] rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-extrabold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
            >
              <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
              <span>Kiểm tra trạng thái thanh toán</span>
            </button>

            {payment.isTest && payment.status !== 'PAID' && (
              <button
                type="button"
                onClick={handleSimulateTestPayment}
                disabled={simulatingTest || loading}
                className="w-full min-h-[42px] rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 text-xs font-extrabold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
              >
                {simulatingTest ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <FlaskConical size={14} />
                )}
                <span>Giả lập thanh toán thành công (Tài khoản Test)</span>
              </button>
            )}
          </div>
        ) : null}
        </div>
      </DialogContent>
    </Dialog>
  );
}
