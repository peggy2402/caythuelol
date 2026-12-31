'use client';

import React, { useEffect, useState, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import {
  Briefcase,
  Clock,
  CheckCircle2,
  Banknote,
  Receipt,
  Loader2,
  ShieldCheck,
  AlertTriangle,
  RefreshCw,
} from 'lucide-react';
import BackButton from '@/components/BackButton';
import ConfirmModal from '@/components/ui/confirm-modal';

interface EarningItem {
  _id: string;
  orderId: string;
  grossOrderAmount: number;
  contractorShareAmount: number;
  status: string;
  holdUntil?: string;
  createdAt: string;
}

interface PayoutItem {
  _id: string;
  grossAmount: number;
  pitTaxRate: number;
  pitTaxAmount: number;
  transferFee: number;
  netPayoutAmount: number;
  status: string;
  bankTransferRef?: string;
  note?: string;
  rejectReasonCode?: string;
  createdAt: string;
}

interface PayoutEligibility {
  canRequest: boolean;
  blockCode: string | null;
  blockReason: string | null;
  cooldownUntil: string | null;
  requiresBankUpdate: boolean;
  lastRejectedNote: string | null;
}

const PIT_THRESHOLD = 2_000_000;

const EARNING_STATUS_META: Record<string, { label: string; className: string }> = {
  PENDING: { label: 'Chờ ghi nhận', className: 'text-zinc-300' },
  HELD: { label: 'Tạm giữ đối soát (24h)', className: 'text-amber-300' },
  AVAILABLE: { label: 'Có thể nhận ngay', className: 'text-emerald-300' },
  PAYOUT_REQUESTED: { label: 'Đang chờ chuyển khoản', className: 'text-cyan-300' },
  PAID: { label: 'Đã thanh toán', className: 'text-blue-300' },
  CANCELLED: { label: 'Đã hủy / hoàn tiền', className: 'text-rose-400' },
};

const PAYOUT_STATUS_META: Record<string, { label: string; className: string }> = {
  PENDING: { label: 'Chờ duyệt chi trả', className: 'text-amber-300' },
  PROCESSING: { label: 'Đang chuyển khoản', className: 'text-cyan-300' },
  PAID: { label: 'Đã chuyển khoản', className: 'text-emerald-300' },
  REJECTED: { label: 'Từ chối', className: 'text-rose-400' },
};

function getEarningStatusMeta(status: string) {
  return EARNING_STATUS_META[status] || { label: 'Đang xử lý', className: 'text-zinc-300' };
}

function getPayoutStatusMeta(status: string) {
  return PAYOUT_STATUS_META[status] || { label: 'Đang xử lý', className: 'text-zinc-300' };
}

export default function BoosterEarningsPage() {
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [summary, setSummary] = useState({
    heldAmount: 0,
    availableAmount: 0,
    processingAmount: 0,
    paidAmount: 0,
  });
  const [earnings, setEarnings] = useState<EarningItem[]>([]);
  const [payouts, setPayouts] = useState<PayoutItem[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [withdrawFee, setWithdrawFee] = useState(0);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [payoutEligibility, setPayoutEligibility] = useState<PayoutEligibility>({
    canRequest: true,
    blockCode: null,
    blockReason: null,
    cooldownUntil: null,
    requiresBankUpdate: false,
    lastRejectedNote: null,
  });
  const [nowMs, setNowMs] = useState(() => Date.now());

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/finance-v2/contractor/earnings');
      const json = await res.json();
      if (!res.ok || !json?.success) {
        throw new Error(json?.message || 'Không thể tải dữ liệu thu nhập CTV');
      }
      setSummary(json.summary);
      setWithdrawFee(Math.max(0, Number(json.withdrawFee || 0)));
      setEarnings(Array.isArray(json.earnings) ? json.earnings : []);
      setPayouts(Array.isArray(json.payouts) ? json.payouts : []);
      if (json.payoutEligibility) {
        setPayoutEligibility(json.payoutEligibility);
      }
      const avail = (json.earnings || [])
        .filter((e: EarningItem) => e.status === 'AVAILABLE')
        .map((e: EarningItem) => e._id);
      setSelectedIds(avail);
    } catch (err: any) {
      toast.error(err?.message || 'Không thể tải dữ liệu thu nhập CTV');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    if (!payoutEligibility.cooldownUntil) return;
    const targetMs = new Date(payoutEligibility.cooldownUntil).getTime();
    if (Number.isNaN(targetMs) || Date.now() >= targetMs) return;

    const timer = setInterval(() => {
      const current = Date.now();
      setNowMs(current);
      if (current >= targetMs) {
        clearInterval(timer);
        fetchData();
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [payoutEligibility.cooldownUntil, fetchData]);

  const cooldownRemainText = useMemo(() => {
    if (!payoutEligibility.cooldownUntil) return null;
    const diffSec = Math.max(
      0,
      Math.ceil((new Date(payoutEligibility.cooldownUntil).getTime() - nowMs) / 1000),
    );
    if (diffSec <= 0) return null;
    const mins = Math.floor(diffSec / 60);
    const secs = diffSec % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }, [payoutEligibility.cooldownUntil, nowMs]);

  const isBlockedByAntiSpam =
    !payoutEligibility.canRequest || Boolean(cooldownRemainText);

  const availableEarnings = useMemo(
    () => earnings.filter((e) => e.status === 'AVAILABLE'),
    [earnings],
  );

  const taxPreview = useMemo(() => {
    const gross = availableEarnings
      .filter((e) => selectedIds.includes(e._id))
      .reduce((sum, e) => sum + e.contractorShareAmount, 0);
    const pitRate = gross >= PIT_THRESHOLD ? 0.1 : 0;
    const pitAmount = Math.round(gross * pitRate);
    const transferFee = gross > 0 ? withdrawFee : 0;
    return {
      gross,
      pitRate,
      pitAmount,
      transferFee,
      net: Math.max(0, gross - pitAmount - transferFee),
    };
  }, [availableEarnings, selectedIds, withdrawFee]);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const handleRequestPayout = async () => {
    if (selectedIds.length === 0) return;
    setSubmitting(true);
    try {
      const res = await fetch('/api/finance-v2/contractor/payouts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ earningIds: selectedIds }),
      });
      const json = await res.json();
      if (!res.ok || !json?.success) {
        throw new Error(json?.message || 'Tạo yêu cầu thanh toán thất bại');
      }
      toast.success('Đã gửi yêu cầu thanh toán thù lao CTV thành công!');
      setConfirmOpen(false);
      await fetchData();
    } catch (err: any) {
      toast.error(err?.message || 'Tạo yêu cầu thanh toán thất bại');
    } finally {
      setSubmitting(false);
    }
  };

  const fmt = (n: number) => `${Math.round(n || 0).toLocaleString('vi-VN')} đ`;

  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-6 py-6 sm:py-10 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-2">
          <BackButton />
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
              <Briefcase size={20} />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-black text-white">
                Thu Nhập & Thanh Toán CTV
              </h1>
              <p className="text-xs text-zinc-400">
                Sổ cái thù lao Cộng tác viên theo từng đơn hàng & khấu trừ thuế TNCN 10%
              </p>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={fetchData}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 min-h-[40px] px-4 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs font-bold text-white cursor-pointer disabled:opacity-50"
        >
          <RefreshCw size={14} className={loading ? 'animate-spin text-cyan-400' : 'text-cyan-400'} />
          <span>Làm mới</span>
        </button>
      </div>

      {/* 4 Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="p-4 rounded-2xl bg-zinc-900/80 border border-amber-500/25 space-y-1.5">
          <div className="flex items-center gap-1.5 text-xs text-amber-300 font-semibold">
            <Clock size={14} />
            <span>Tạm giữ đối soát (24h)</span>
          </div>
          <div className="text-lg sm:text-2xl font-black font-mono text-white">
            {fmt(summary.heldAmount)}
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-zinc-900/80 border border-emerald-500/30 space-y-1.5">
          <div className="flex items-center gap-1.5 text-xs text-emerald-300 font-semibold">
            <CheckCircle2 size={14} />
            <span>Khả dụng (Có thể nhận)</span>
          </div>
          <div className="text-lg sm:text-2xl font-black font-mono text-emerald-400">
            {fmt(summary.availableAmount)}
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-zinc-900/80 border border-cyan-500/25 space-y-1.5">
          <div className="flex items-center gap-1.5 text-xs text-cyan-300 font-semibold">
            <Receipt size={14} />
            <span>Đang xử lý chi trả</span>
          </div>
          <div className="text-lg sm:text-2xl font-black font-mono text-cyan-300">
            {fmt(summary.processingAmount)}
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-zinc-900/80 border border-zinc-800 space-y-1.5">
          <div className="flex items-center gap-1.5 text-xs text-zinc-400 font-semibold">
            <Banknote size={14} />
            <span>Đã chi trả</span>
          </div>
          <div className="text-lg sm:text-2xl font-black font-mono text-zinc-100">
            {fmt(summary.paidAmount)}
          </div>
        </div>
      </div>

      {/* Payout Calculator Card */}
      <div className="p-4 sm:p-6 rounded-2xl bg-zinc-900/90 border border-zinc-800 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm sm:text-base font-extrabold text-white">
              Yêu cầu chi trả thù lao khả dụng ({selectedIds.length}/{availableEarnings.length} đơn)
            </h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              Theo quy định thuế TNCN, đợt chi trả từ 2.000.000đ trở lên sẽ tự động khấu trừ 10% tại nguồn.
            </p>
          </div>
          <button
            type="button"
            disabled={selectedIds.length === 0 || submitting || isBlockedByAntiSpam}
            onClick={() => setConfirmOpen(true)}
            className="min-h-[42px] px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-extrabold transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {cooldownRemainText
              ? `Chờ gửi lại (${cooldownRemainText})`
              : 'Gửi yêu cầu thanh toán'}
          </button>
        </div>

        {isBlockedByAntiSpam && payoutEligibility.blockReason && (
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-200">
            <div className="flex items-start gap-2">
              <AlertTriangle size={15} className="shrink-0 mt-0.5 text-rose-400" />
              <span>
                {payoutEligibility.blockReason}
                {cooldownRemainText ? ` (Còn ${cooldownRemainText})` : ''}
              </span>
            </div>
            {payoutEligibility.requiresBankUpdate && (
              <Link
                href="/profile"
                className="px-3 py-1.5 rounded-lg bg-rose-500 hover:bg-rose-400 text-white font-bold text-[11px] shrink-0 text-center transition"
              >
                Cập nhật STK ngay
              </Link>
            )}
          </div>
        )}

        <div className={`grid grid-cols-1 ${taxPreview.transferFee > 0 ? 'sm:grid-cols-4' : 'sm:grid-cols-3'} gap-3 p-3.5 rounded-xl bg-zinc-950/80 border border-zinc-800/80 text-xs`}>
          <div>
            <span className="text-zinc-400">Tổng thù lao chọn rút:</span>
            <div className="text-sm sm:text-base font-black font-mono text-white mt-0.5">
              {fmt(taxPreview.gross)}
            </div>
          </div>
          <div>
            <span className="text-zinc-400">
              Thuế TNCN khấu trừ ({taxPreview.pitRate * 100}%):
            </span>
            <div className="text-sm sm:text-base font-black font-mono text-amber-300 mt-0.5">
              -{fmt(taxPreview.pitAmount)}
            </div>
          </div>
          {taxPreview.transferFee > 0 && (
            <div>
              <span className="text-zinc-400">Phí rút / chuyển khoản:</span>
              <div className="text-sm sm:text-base font-black font-mono text-zinc-200 mt-0.5">
                -{fmt(taxPreview.transferFee)}
              </div>
            </div>
          )}
          <div>
            <span className="text-zinc-400">Thực nhận về ngân hàng:</span>
            <div className="text-sm sm:text-base font-black font-mono text-emerald-400 mt-0.5">
              {fmt(taxPreview.net)}
            </div>
          </div>
        </div>

        {taxPreview.pitRate > 0 && (
          <div className="flex items-start gap-2 p-3 rounded-xl bg-amber-500/10 border border-amber-500/25 text-xs text-amber-200">
            <AlertTriangle size={15} className="shrink-0 mt-0.5 text-amber-400" />
            <span>
              Đợt chi trả đạt ngưỡng từ 2.000.000đ nên hệ thống áp dụng khấu trừ 10% thuế TNCN tại nguồn theo quy định.
            </span>
          </div>
        )}
      </div>

      {/* Earnings & Payouts Lists */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="p-4 sm:p-5 rounded-2xl bg-zinc-900/75 border border-zinc-800 space-y-3">
          <h3 className="text-sm font-extrabold text-white">Chi tiết thù lao theo đơn</h3>
          {loading ? (
            <div className="py-8 flex justify-center text-zinc-400">
              <Loader2 size={20} className="animate-spin" />
            </div>
          ) : earnings.length === 0 ? (
            <div className="py-8 text-center text-xs text-zinc-500">
              Chưa có khoản thù lao CTV nào được ghi nhận.
            </div>
          ) : (
            <div className="space-y-2 max-h-[380px] overflow-y-auto custom-dark-scrollbar pr-1">
              {earnings.map((item) => {
                const canSelect = item.status === 'AVAILABLE';
                const checked = selectedIds.includes(item._id);
                const statusMeta = getEarningStatusMeta(item.status);
                return (
                  <div
                    key={item._id}
                    onClick={() => canSelect && toggleSelect(item._id)}
                    className={`p-3 rounded-xl border text-xs flex items-center justify-between gap-3 ${
                      canSelect ? 'cursor-pointer' : ''
                    } ${
                      checked
                        ? 'bg-emerald-500/10 border-emerald-500/40'
                        : 'bg-zinc-950/70 border-zinc-800/80'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-white truncate">
                        Đơn #{String(item.orderId).slice(-6).toUpperCase()}
                      </div>
                      <div className="text-[11px] text-zinc-400 mt-0.5">
                        {new Date(item.createdAt).toLocaleString('vi-VN')} ·{' '}
                        <strong className={statusMeta.className}>{statusMeta.label}</strong>
                      </div>
                    </div>
                    <div className="font-black font-mono text-emerald-400 shrink-0">
                      {fmt(item.contractorShareAmount)}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="p-4 sm:p-5 rounded-2xl bg-zinc-900/75 border border-zinc-800 space-y-3">
          <h3 className="text-sm font-extrabold text-white">Lịch sử chi trả thù lao</h3>
          {loading ? (
            <div className="py-8 flex justify-center text-zinc-400">
              <Loader2 size={20} className="animate-spin" />
            </div>
          ) : payouts.length === 0 ? (
            <div className="py-8 text-center text-xs text-zinc-500">
              Chưa có đợt yêu cầu chi trả nào.
            </div>
          ) : (
            <div className="space-y-2 max-h-[380px] overflow-y-auto custom-dark-scrollbar pr-1">
              {payouts.map((p) => {
                const payoutMeta = getPayoutStatusMeta(p.status);
                return (
                  <div
                    key={p._id}
                    className="p-3 rounded-xl bg-zinc-950/70 border border-zinc-800/80 text-xs space-y-2"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="font-bold text-white flex items-center gap-1.5">
                          <ShieldCheck size={13} className="text-cyan-400 shrink-0" />
                          <span>Thực nhận: {fmt(p.netPayoutAmount)}</span>
                        </div>
                        <div className="text-[11px] text-zinc-400 mt-0.5">
                          Tổng nhận: {fmt(p.grossAmount)} · Thuế TNCN: {fmt(p.pitTaxAmount)} ·{' '}
                          <strong className={payoutMeta.className}>{payoutMeta.label}</strong>
                          {p.bankTransferRef ? ` · Mã GD: ${p.bankTransferRef}` : ''}
                        </div>
                      </div>
                      <div className="text-[11px] text-zinc-500 shrink-0">
                        {new Date(p.createdAt).toLocaleDateString('vi-VN')}
                      </div>
                    </div>
                    {p.status === 'REJECTED' && p.note && (
                      <div className="text-[11px] text-rose-300 bg-rose-500/10 border border-rose-500/25 rounded-lg px-2.5 py-1.5">
                        <strong>Lý do từ chối:</strong> {p.note}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <ConfirmModal
        isOpen={confirmOpen}
        onClose={() => !submitting && setConfirmOpen(false)}
        onConfirm={handleRequestPayout}
        title="Xác nhận gửi yêu cầu chi trả thù lao CTV"
        description={`Tổng thù lao: ${fmt(taxPreview.gross)}. Thuế TNCN khấu trừ (${taxPreview.pitRate * 100}%): ${fmt(taxPreview.pitAmount)}.${taxPreview.transferFee > 0 ? ` Phí rút: ${fmt(taxPreview.transferFee)}.` : ''} Số tiền thực nhận dự kiến: ${fmt(taxPreview.net)}.`}
        confirmText="Xác nhận gửi"
        cancelText="Hủy"
        isLoading={submitting}
        variant="success"
      />
    </div>
  );
}
