'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { toast } from 'sonner';
import {
  ShieldCheck,
  RefreshCw,
  Loader2,
  Banknote,
  Receipt,
  CheckCircle2,
  XCircle,
  Clock,
  Landmark,
  AlertTriangle,
  ArrowUpRight,
  FileSpreadsheet,
  X,
  Mail,
  Copy,
} from 'lucide-react';

const getAuthHeaders = (): HeadersInit => {
  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

interface FinanceV2Summary {
  v2Enabled: boolean;
  scope?: 'prod' | 'test' | 'all';
  grossPaidOrders: number;
  netPaidRevenue?: number;
  paidOrdersCount: number;
  awaitingPaymentsCount: number;
  earningsByStatus: Array<{ _id: string; total: number; count: number }>;
  pitWithheldLiability: number;
  totalNetPaidToContractors: number;
  totalTransferFee?: number;
  pendingRefundAmount: number;
  pendingRefundCount: number;
  completedRefundAmount?: number;
  completedRefundCount?: number;
  ledgerEntryCount: number;
}

interface PayoutItem {
  _id: string;
  boosterId?: { _id?: string; username?: string; email?: string };
  earningIds: string[];
  grossAmount: number;
  pitTaxAmount: number;
  transferFee?: number;
  netPayoutAmount: number;
  bankInfoSnapshot?: {
    bankName?: string;
    accountNumber?: string;
    accountHolder?: string;
  };
  bankInfo?: {
    bankName?: string;
    accountNumber?: string;
    accountHolder?: string;
  };
  status: string;
  bankTransferRef?: string;
  note?: string;
  createdAt: string;
  paidAt?: string;
}

interface RefundItem {
  _id: string;
  orderId?: { _id?: string; orderCode?: string };
  customerId?: { _id?: string; username?: string; email?: string };
  refundAmount: number;
  reason: string;
  customerBankInfo?: {
    bankName?: string;
    accountNumber?: string;
    accountHolder?: string;
  };
  status: string;
  bankTransferRef?: string;
  createdAt: string;
  completedAt?: string;
}

interface OrderPaymentItem {
  _id: string;
  orderId?: { _id?: string; orderCode?: string; serviceType?: string; pricing?: any };
  customerId?: { _id?: string; username?: string; email?: string };
  paymentReference: string;
  expectedAmount: number;
  paidAmount: number;
  gateway?: string;
  gatewayTransactionId?: string;
  status: string;
  paidAt?: string;
  createdAt: string;
  metadata?: { phase?: 'INITIAL' | 'REMAINING'; source?: string; orderCode?: string };
}

const formatVnd = (n?: number) => `${Math.round(n || 0).toLocaleString('vi-VN')} đ`;

const PAYOUT_REJECT_REASONS = [
  {
    code: 'BANK_INFO_INVALID',
    label: 'Sai thông tin ngân hàng (Số TK / Tên chủ TK không khớp)',
  },
  {
    code: 'MISSING_KYC',
    label: 'Chưa cập nhật CCCD / thông tin đối soát thuế TNCN',
  },
  {
    code: 'ORDER_DISPUTE',
    label: 'Đơn hàng đang có khiếu nại hoặc cần kiểm tra lại',
  },
  {
    code: 'BANK_MAINTENANCE',
    label: 'Ngân hàng bảo trì / lỗi chuyển khoản, vui lòng gửi lại sau',
  },
  {
    code: 'OTHER',
    label: 'Khác (nhập lý do cụ thể)',
  },
] as const;

export default function AdminFinanceV2Page() {
  const [summary, setSummary] = useState<FinanceV2Summary | null>(null);
  const [payouts, setPayouts] = useState<PayoutItem[]>([]);
  const [refunds, setRefunds] = useState<RefundItem[]>([]);
  const [orderPayments, setOrderPayments] = useState<OrderPaymentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState<'payouts' | 'refunds' | 'payments'>('payouts');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'PENDING' | 'DONE'>('ALL');
  const [scopeFilter, setScopeFilter] = useState<'prod' | 'test' | 'all'>('prod');

  // Custom modal state (strictly no window.prompt / window.confirm)
  const [actionModal, setActionModal] = useState<{
    kind: 'payout' | 'refund';
    action: 'APPROVE' | 'REJECT';
    itemId: string;
    title: string;
    subtitle: string;
    amount: number;
  } | null>(null);
  const [bankTransferRef, setBankTransferRef] = useState('');
  const [actionNote, setActionNote] = useState('');
  const [rejectReasonCode, setRejectReasonCode] = useState<string>('BANK_INFO_INVALID');
  const [submitting, setSubmitting] = useState(false);
  const [remindingRefundId, setRemindingRefundId] = useState<string | null>(null);
  const [togglingV2, setTogglingV2] = useState(false);
  const [toggleModalOpen, setToggleModalOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!actionModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) {
        setActionModal(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [actionModal, submitting]);

  const fetchAll = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    try {
      const [sumRes, queueRes] = await Promise.all([
        fetch(`/api/finance-v2/admin/summary?scope=${scopeFilter}`, { headers: getAuthHeaders() }),
        fetch(`/api/finance-v2/admin/queue?scope=${scopeFilter}`, { headers: getAuthHeaders() }),
      ]);
      const sumData = await sumRes.json();
      const queueData = await queueRes.json();
      if (sumRes.ok && sumData.success) {
        setSummary(sumData);
      } else {
        toast.error(sumData.message || 'Không thể tải báo cáo tổng hợp Model B');
      }
      if (queueRes.ok && queueData.success) {
        setPayouts(queueData.payouts || []);
        setRefunds(queueData.refunds || []);
        setOrderPayments(queueData.orderPayments || []);
      }
    } catch {
      toast.error('Lỗi kết nối khi tải dữ liệu đối soát Model B');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [scopeFilter]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const handleRemindRefundBank = async (refundId: string) => {
    setRemindingRefundId(refundId);
    try {
      const res = await fetch(`/api/finance-v2/admin/refunds/${refundId}/remind-bank`, {
        method: 'POST',
        headers: getAuthHeaders(),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        toast.error(data.message || 'Không thể gửi email nhắc cập nhật STK');
        return;
      }
      toast.success(data.message || 'Đã gửi email nhắc khách hàng cập nhật STK!');
    } catch {
      toast.error('Lỗi kết nối khi gửi email nhắc nhở');
    } finally {
      setRemindingRefundId(null);
    }
  };

  const openActionModal = (
    kind: 'payout' | 'refund',
    action: 'APPROVE' | 'REJECT',
    itemId: string,
    title: string,
    subtitle: string,
    amount: number,
  ) => {
    setBankTransferRef('');
    setActionNote('');
    setRejectReasonCode('BANK_INFO_INVALID');
    setActionModal({ kind, action, itemId, title, subtitle, amount });
  };

  const handleConfirmAction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!actionModal) return;

    if (actionModal.action === 'APPROVE' && !bankTransferRef.trim()) {
      toast.error('Vui lòng nhập mã giao dịch chuyển khoản ngân hàng (bankTransferRef)');
      return;
    }

    const isPayoutReject = actionModal.kind === 'payout' && actionModal.action === 'REJECT';
    if (isPayoutReject && rejectReasonCode === 'OTHER' && actionNote.trim().length < 5) {
      toast.error('Vui lòng nhập lý do từ chối cụ thể (tối thiểu 5 ký tự) khi chọn Khác');
      return;
    }

    setSubmitting(true);
    try {
      const endpoint =
        actionModal.kind === 'payout'
          ? `/api/finance-v2/admin/payouts/${actionModal.itemId}/process`
          : `/api/finance-v2/admin/refunds/${actionModal.itemId}/process`;

      const selectedReason = PAYOUT_REJECT_REASONS.find((r) => r.code === rejectReasonCode);
      const computedRejectNote =
        rejectReasonCode === 'OTHER'
          ? actionNote.trim()
          : actionNote.trim()
            ? `${selectedReason?.label || ''} — ${actionNote.trim()}`
            : selectedReason?.label || '';

      const payload =
        actionModal.kind === 'payout'
          ? {
              action: actionModal.action === 'APPROVE' ? 'APPROVE_PAID' : 'REJECT',
              bankTransferRef: bankTransferRef.trim() || undefined,
              note: isPayoutReject ? computedRejectNote : actionNote.trim() || undefined,
              ...(isPayoutReject ? { rejectReasonCode } : {}),
            }
          : {
              action: actionModal.action === 'APPROVE' ? 'COMPLETE' : 'REJECT',
              bankTransferRef: bankTransferRef.trim() || undefined,
            };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        toast.error(data.message || 'Không thể xử lý yêu cầu');
        return;
      }

      toast.success(
        actionModal.action === 'APPROVE'
          ? 'Đã xác nhận chi trả / hoàn tiền và ghi nhận sổ cái!'
          : 'Đã từ chối yêu cầu!',
      );
      setActionModal(null);
      window.dispatchEvent(new Event('admin-badges-updated'));
      await fetchAll(true);
    } catch {
      toast.error('Lỗi kết nối khi xử lý yêu cầu');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleV2 = async () => {
    if (!summary) return;
    setTogglingV2(true);
    try {
      const nextState = !summary.v2Enabled;
      const res = await fetch('/api/finance-v2/admin/toggle', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({ enabled: nextState }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        toast.error(data.message || 'Không thể thay đổi chế độ Zero-Wallet');
        return;
      }
      toast.success(
        data.v2Enabled
          ? 'Đã BẬT chế độ Cá nhân kinh doanh (Zero-Wallet / Order-Based)!'
          : 'Đã TẮT chế độ V2 (quay về luồng ví cũ).',
      );
      setToggleModalOpen(false);
      await fetchAll(true);
    } catch {
      toast.error('Lỗi kết nối khi cập nhật cấu hình V2');
    } finally {
      setTogglingV2(false);
    }
  };

  const filteredPayouts = payouts.filter((p) => {
    if (statusFilter === 'ALL') return true;
    const isDone = p.status === 'PAID' || p.status === 'REJECTED';
    return statusFilter === 'DONE' ? isDone : !isDone;
  });

  const filteredRefunds = refunds.filter((r) => {
    if (statusFilter === 'ALL') return true;
    const isDone = r.status === 'COMPLETED' || r.status === 'REJECTED';
    return statusFilter === 'DONE' ? isDone : !isDone;
  });

  const statusBadge = (status: string) => {
    if (status === 'PAID' || status === 'COMPLETED') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-semibold text-emerald-400 border border-emerald-500/30">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          {status === 'PAID' ? 'Đã chi trả' : 'Đã hoàn tiền'}
        </span>
      );
    }
    if (status === 'REJECTED') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/15 px-2.5 py-0.5 text-xs font-semibold text-rose-400 border border-rose-500/30">
          <XCircle className="w-3.5 h-3.5 shrink-0" />
          Từ chối
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-xs font-semibold text-amber-400 border border-amber-500/30">
        <Clock className="w-3.5 h-3.5 shrink-0" />
        Chờ xử lý
      </span>
    );
  };

  return (
    <div className="min-h-screen bg-[#070709] text-zinc-100 p-4 sm:p-6 lg:p-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-cyan-500/10 border border-cyan-500/30 px-3 py-1 text-xs font-bold text-cyan-300 mb-2">
            <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
            MODEL B • ORDER-BASED & CONTRACTOR PAYOUT
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
            Đối Soát Tài Chính V2
          </h1>
          <p className="text-sm text-zinc-400 mt-1">
            Quản lý dòng tiền thanh toán theo đơn, chi trả thù lao CTV (khấu trừ TNCN 10%), hoàn tiền về TK gốc và sổ cái bất biến.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
          <div className="inline-flex items-center rounded-xl bg-zinc-900 border border-zinc-800 p-1">
            {(
              [
                ['prod', 'Production'],
                ['test', 'Test'],
                ['all', 'Tất cả'],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setScopeFilter(val)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  scopeFilter === val
                    ? val === 'test'
                      ? 'bg-amber-500 text-zinc-950'
                      : 'bg-cyan-500 text-zinc-950'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setToggleModalOpen(true)}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold border transition min-h-[40px] ${
              summary?.v2Enabled
                ? 'bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border-emerald-500/30'
                : 'bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border-amber-500/30'
            }`}
          >
            {summary?.v2Enabled ? (
              <>
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                Zero-Wallet: ĐANG BẬT
              </>
            ) : (
              <>
                <AlertTriangle className="w-4 h-4 shrink-0" />
                Zero-Wallet: ĐANG TẮT (Bấm để bật)
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => fetchAll(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 px-3.5 py-2 text-sm font-semibold text-zinc-200 transition min-h-[40px]"
          >
            <RefreshCw className={`w-4 h-4 shrink-0 ${refreshing ? 'animate-spin' : ''}`} />
            Làm mới
          </button>
        </div>
      </div>

      {/* KPI Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 rounded-2xl bg-zinc-900/60 border border-zinc-800 animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <div className="rounded-2xl bg-zinc-900/70 border border-zinc-800 p-5">
            <div className="flex items-center justify-between text-xs font-semibold text-zinc-400">
              <span>Doanh thu thực thu (Net V2)</span>
              <Banknote className="w-4 h-4 text-emerald-400 shrink-0" />
            </div>
            <div className="text-2xl font-extrabold text-white mt-2">
              {formatVnd(
                summary?.netPaidRevenue ??
                  Math.max(0, (summary?.grossPaidOrders || 0) - (summary?.completedRefundAmount || 0)),
              )}
            </div>
            <p className="text-xs text-zinc-400 mt-1">
              Tổng thu QR: <span className="text-emerald-300 font-semibold">{formatVnd(summary?.grossPaidOrders)}</span>
              {(summary?.completedRefundAmount || 0) > 0 && (
                <>
                  {' '}• Đã hoàn: <span className="text-rose-300 font-semibold">-{formatVnd(summary?.completedRefundAmount)}</span> ({summary?.completedRefundCount || 0} đơn)
                </>
              )}
            </p>
          </div>

          <div className="rounded-2xl bg-zinc-900/70 border border-zinc-800 p-5">
            <div className="flex items-center justify-between text-xs font-semibold text-zinc-400">
              <span>Đã chi trả CTV (Net)</span>
              <ArrowUpRight className="w-4 h-4 text-cyan-400 shrink-0" />
            </div>
            <div className="text-2xl font-extrabold text-cyan-300 mt-2">
              {formatVnd(summary?.totalNetPaidToContractors)}
            </div>
            <p className="text-xs text-zinc-400 mt-1">
              Phí rút thu: <span className="text-emerald-300 font-semibold">{formatVnd(summary?.totalTransferFee)}</span> • Thuế TNCN: <span className="text-amber-300 font-semibold">{formatVnd(summary?.pitWithheldLiability)}</span>
            </p>
          </div>

          <div className="rounded-2xl bg-zinc-900/70 border border-zinc-800 p-5">
            <div className="flex items-center justify-between text-xs font-semibold text-zinc-400">
              <span>Yêu cầu hoàn tiền chờ xử lý</span>
              <Receipt className="w-4 h-4 text-rose-400 shrink-0" />
            </div>
            <div className="text-2xl font-extrabold text-rose-300 mt-2">
              {formatVnd(summary?.pendingRefundAmount)}
            </div>
            <p className="text-xs text-zinc-400 mt-1">
              {summary?.pendingRefundCount || 0} yêu cầu hoàn tiền về TK gốc
            </p>
          </div>

          <div className="rounded-2xl bg-zinc-900/70 border border-zinc-800 p-5">
            <div className="flex items-center justify-between text-xs font-semibold text-zinc-400">
              <span>Bút toán sổ cái (Ledger)</span>
              <FileSpreadsheet className="w-4 h-4 text-purple-400 shrink-0" />
            </div>
            <div className="text-2xl font-extrabold text-white mt-2">
              {(summary?.ledgerEntryCount || 0).toLocaleString('vi-VN')}
            </div>
            <p className="text-xs text-zinc-400 mt-1">
              Ghi nhận bất biến thu / chi / thuế / hoàn tiền
            </p>
          </div>
        </div>
      )}

      {/* Pending Action Banner */}
      {(() => {
        const pendingPayouts = payouts.filter((p) => p.status === 'PENDING');
        const pendingRefunds = refunds.filter((r) => ['PENDING', 'PROCESSING'].includes(r.status));
        if (pendingPayouts.length === 0 && pendingRefunds.length === 0) return null;
        const pendingPayoutNet = pendingPayouts.reduce((sum, p) => sum + Number(p.netPayoutAmount || 0), 0);
        return (
          <div className="rounded-2xl bg-amber-500/10 border border-amber-500/35 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
              <div className="text-sm text-amber-100">
                <span className="font-bold">Có yêu cầu đang chờ Admin xử lý:</span>{' '}
                {pendingPayouts.length > 0 && (
                  <span>
                    <strong className="text-amber-300">{pendingPayouts.length} yêu cầu chi trả Booster</strong>{' '}
                    (tổng thực chi <strong className="text-emerald-300">{formatVnd(pendingPayoutNet)}</strong>)
                  </span>
                )}
                {pendingPayouts.length > 0 && pendingRefunds.length > 0 && ' • '}
                {pendingRefunds.length > 0 && (
                  <span>
                    <strong className="text-rose-300">{pendingRefunds.length} yêu cầu hoàn tiền</strong>
                  </span>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {pendingPayouts.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('payouts');
                    setStatusFilter('PENDING');
                  }}
                  className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-extrabold transition cursor-pointer"
                >
                  Xem {pendingPayouts.length} yêu cầu chi trả
                </button>
              )}
              {pendingRefunds.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('refunds');
                    setStatusFilter('PENDING');
                  }}
                  className="px-3.5 py-2 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 border border-rose-500/40 text-xs font-bold transition cursor-pointer"
                >
                  Xem {pendingRefunds.length} hoàn tiền
                </button>
              )}
            </div>
          </div>
        );
      })()}

      {/* Tabs & Filters */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 bg-zinc-900/50 border border-zinc-800 rounded-2xl p-3">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5 lg:pb-0">
          <button
            type="button"
            onClick={() => setActiveTab('payouts')}
            className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition min-h-[40px] whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'payouts'
                ? 'bg-cyan-500 text-zinc-950'
                : 'text-zinc-400 hover:text-white hover:bg-zinc-800/70'
            }`}
          >
            Chi trả thù lao CTV ({payouts.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('refunds')}
            className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition min-h-[40px] whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'refunds'
                ? 'bg-rose-500 text-white'
                : 'text-zinc-400 hover:text-white hover:bg-zinc-800/70'
            }`}
          >
            Hoàn tiền TK gốc ({refunds.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('payments')}
            className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition min-h-[40px] whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'payments'
                ? 'bg-emerald-500 text-zinc-950'
                : 'text-zinc-400 hover:text-white hover:bg-zinc-800/70'
            }`}
          >
            Thu tiền đơn hàng ({orderPayments.length})
          </button>
        </div>

        {activeTab !== 'payments' && (
          <div className="flex items-center gap-1.5 shrink-0">
            {(['ALL', 'PENDING', 'DONE'] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setStatusFilter(f)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition min-h-[36px] whitespace-nowrap cursor-pointer ${
                  statusFilter === f
                    ? 'bg-zinc-800 text-white border border-zinc-700'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {f === 'ALL' ? 'Tất cả' : f === 'PENDING' ? 'Chờ xử lý' : 'Đã xong'}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Queue List */}
      {activeTab === 'payouts' ? (
        <div className="space-y-3">
          {filteredPayouts.length === 0 ? (
            <div className="rounded-2xl bg-zinc-900/40 border border-zinc-800 p-10 text-center text-zinc-400 text-sm">
              Chưa có yêu cầu chi trả thù lao CTV nào trong mục này.
            </div>
          ) : (
            filteredPayouts.map((p) => {
              const isFinal = p.status === 'PAID' || p.status === 'REJECTED';
              return (
                <div
                  key={p._id}
                  className="rounded-2xl bg-zinc-900/70 border border-zinc-800 p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-white">
                        @{p.boosterId?.username || 'Booster'}
                      </span>
                      {statusBadge(p.status)}
                      <span className="text-xs text-zinc-400">
                        • {p.earningIds?.length || 0} đơn hoàn thành
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-300">
                      <span>
                        Gross: <strong className="text-white">{formatVnd(p.grossAmount)}</strong>
                      </span>
                      <span>
                        Thuế TNCN 10%: <strong className="text-amber-400">-{formatVnd(p.pitTaxAmount)}</strong>
                      </span>
                      {Number(p.transferFee || 0) > 0 && (
                        <span>
                          Phí rút: <strong className="text-zinc-200">-{formatVnd(Number(p.transferFee))}</strong>
                        </span>
                      )}
                      <span>
                        Thực nhận: <strong className="text-emerald-400">{formatVnd(p.netPayoutAmount)}</strong>
                      </span>
                    </div>
                    {(() => {
                      const bank = p.bankInfoSnapshot || p.bankInfo;
                      if (!bank?.bankName && !bank?.accountNumber) return null;
                      return (
                        <div className="flex items-start gap-1.5 text-xs text-zinc-400 min-w-0 w-full">
                          <Landmark className="w-3.5 h-3.5 shrink-0 text-cyan-400 mt-0.5" />
                          <span className="min-w-0 break-words">
                            {[bank.bankName, bank.accountNumber, bank.accountHolder].filter(Boolean).join(' — ')}
                          </span>
                        </div>
                      );
                    })()}
                    {p.bankTransferRef && (
                      <div className="text-xs text-emerald-400 font-mono">
                        Mã GD NH: {p.bankTransferRef}
                      </div>
                    )}
                    {p.status === 'REJECTED' && p.note && (
                      <div className="text-xs text-rose-300 bg-rose-500/10 border border-rose-500/20 rounded-lg px-2.5 py-1.5 mt-1">
                        Lý do từ chối: {p.note}
                      </div>
                    )}
                  </div>

                  {!isFinal && (
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          const bank = p.bankInfoSnapshot || p.bankInfo;
                          const bankSubtitle =
                            bank?.bankName || bank?.accountNumber
                              ? `${bank.bankName || ''} • ${bank.accountNumber || ''}${bank.accountHolder ? ` (${bank.accountHolder})` : ''}`
                              : 'Chưa có thông tin ngân hàng';
                          openActionModal(
                            'payout',
                            'APPROVE',
                            p._id,
                            `Duyệt chi trả @${p.boosterId?.username || 'Booster'}`,
                            bankSubtitle,
                            p.netPayoutAmount,
                          );
                        }}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold text-xs px-3.5 py-2.5 transition min-h-[40px]"
                      >
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                        Xác nhận đã CK
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          openActionModal(
                            'payout',
                            'REJECT',
                            p._id,
                            `Từ chối chi trả @${p.boosterId?.username || 'Booster'}`,
                            'Thù lao sẽ được hoàn về trạng thái Khả dụng cho CTV.',
                            p.netPayoutAmount,
                          )
                        }
                        className="inline-flex items-center gap-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 font-bold text-xs px-3.5 py-2.5 transition min-h-[40px]"
                      >
                        <XCircle className="w-4 h-4 shrink-0" />
                        Từ chối
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      ) : activeTab === 'refunds' ? (
        <div className="space-y-3">
          {filteredRefunds.length === 0 ? (
            <div className="rounded-2xl bg-zinc-900/40 border border-zinc-800 p-10 text-center text-zinc-400 text-sm">
              Chưa có yêu cầu hoàn tiền nào trong mục này.
            </div>
          ) : (
            filteredRefunds.map((r) => {
              const isFinal = r.status === 'COMPLETED' || r.status === 'REJECTED';
              return (
                <div
                  key={r._id}
                  className="rounded-2xl bg-zinc-900/70 border border-zinc-800 p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-white">
                        Đơn #{r.orderId?.orderCode || r._id.slice(-6)}
                      </span>
                      {statusBadge(r.status)}
                      <span className="text-xs text-zinc-400">
                        • Khách: @{r.customerId?.username || 'Customer'}
                      </span>
                    </div>
                    <div className="text-sm font-extrabold text-rose-300">
                      Số tiền hoàn: {formatVnd(r.refundAmount)}
                    </div>
                    <p className="text-xs text-zinc-400 break-words">Lý do: {r.reason}</p>
                    {r.customerBankInfo && (() => {
                      const parts = Array.from(
                        new Set(
                          [
                            r.customerBankInfo.bankName,
                            r.customerBankInfo.accountNumber,
                            r.customerBankInfo.accountHolder,
                          ]
                            .map((s) => String(s || '').trim())
                            .filter(Boolean),
                        ),
                      );
                      if (parts.length === 0) return null;
                      const accNo = String(r.customerBankInfo.accountNumber || '').trim();
                      const canCopyAccNo = Boolean(accNo && accNo !== 'Chờ khách cung cấp');
                      return (
                        <div className="flex items-start gap-1.5 text-xs text-zinc-300 min-w-0 w-full">
                          <Landmark className="w-3.5 h-3.5 shrink-0 text-cyan-400 mt-0.5" />
                          <span className="min-w-0 break-words">{parts.join(' — ')}</span>
                          {canCopyAccNo && (
                            <button
                              type="button"
                              onClick={() => {
                                navigator.clipboard?.writeText(accNo);
                                toast.success(`Đã sao chép STK ${accNo}`);
                              }}
                              title="Sao chép số tài khoản"
                              className="inline-flex items-center justify-center rounded p-0.5 text-zinc-400 hover:text-cyan-400 hover:bg-white/5 transition shrink-0 cursor-pointer"
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      );
                    })()}
                    {r.bankTransferRef && (
                      <div className="text-xs text-emerald-400 font-mono">
                        Mã GD hoàn tiền: {r.bankTransferRef}
                      </div>
                    )}
                  </div>

                  {!isFinal && (
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {(!r.customerBankInfo?.accountNumber ||
                        !r.customerBankInfo?.bankName ||
                        !r.customerBankInfo?.accountHolder ||
                        r.customerBankInfo.accountNumber === 'Chờ khách cung cấp' ||
                        r.customerBankInfo.bankName === 'Chờ khách cung cấp' ||
                        r.customerBankInfo.bankName === 'Chưa có tên NH' ||
                        r.customerBankInfo.accountHolder === 'Chờ khách cung cấp') && (
                        <button
                          type="button"
                          disabled={remindingRefundId === r._id}
                          onClick={() => handleRemindRefundBank(r._id)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 font-bold text-xs px-3.5 py-2.5 transition min-h-[40px] cursor-pointer disabled:opacity-50"
                        >
                          {remindingRefundId === r._id ? (
                            <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                          ) : (
                            <Mail className="w-4 h-4 shrink-0" />
                          )}
                          Nhắc cập nhật STK (Email)
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          openActionModal(
                            'refund',
                            'APPROVE',
                            r._id,
                            `Xác nhận hoàn tiền đơn #${r.orderId?.orderCode || r._id.slice(-6)}`,
                            `${r.customerBankInfo?.bankName || ''} • ${r.customerBankInfo?.accountNumber || ''} (${r.customerBankInfo?.accountHolder || ''})`,
                            r.refundAmount,
                          )
                        }
                        className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold text-xs px-3.5 py-2.5 transition min-h-[40px]"
                      >
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                        Đã hoàn tiền
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          openActionModal(
                            'refund',
                            'REJECT',
                            r._id,
                            `Từ chối hoàn tiền đơn #${r.orderId?.orderCode || r._id.slice(-6)}`,
                            'Hành động này sẽ đánh dấu yêu cầu hoàn tiền bị từ chối.',
                            r.refundAmount,
                          )
                        }
                        className="inline-flex items-center gap-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 font-bold text-xs px-3.5 py-2.5 transition min-h-[40px]"
                      >
                        <XCircle className="w-4 h-4 shrink-0" />
                        Từ chối
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {orderPayments.length === 0 ? (
            <div className="rounded-2xl bg-zinc-900/40 border border-zinc-800 p-10 text-center text-zinc-400 text-sm">
              Chưa có giao dịch thu tiền đơn hàng nào được ghi nhận.
            </div>
          ) : (
            orderPayments.map((op) => {
              const phase = op.metadata?.phase === 'REMAINING' ? 'REMAINING' : 'INITIAL';
              const totalOrderAmt = Number(op.orderId?.pricing?.total_amount || 0);
              const phaseLabel =
                phase === 'REMAINING'
                  ? 'Thanh toán nốt (60%)'
                  : totalOrderAmt > 0 && op.paidAmount < totalOrderAmt
                    ? 'Cọc 40%'
                    : 'Thanh toán 100%';
              const orderCodeDisplay = op.orderId?.orderCode || op.metadata?.orderCode || op._id.slice(-6);
              return (
                <div
                  key={op._id}
                  className="rounded-2xl bg-zinc-900/70 border border-zinc-800 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-white font-mono">#{orderCodeDisplay}</span>
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                          phase === 'REMAINING'
                            ? 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30'
                            : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                        }`}
                      >
                        {phaseLabel}
                      </span>
                      <span className="text-xs text-zinc-400">
                        • Khách: @{op.customerId?.username || 'Customer'}
                      </span>
                    </div>
                    <div className="text-xs text-zinc-400 break-words">
                      Mã tham chiếu: <span className="font-mono text-zinc-200">{op.paymentReference}</span>
                      {op.gatewayTransactionId ? ` • Mã GD Bank: ${op.gatewayTransactionId}` : ''}
                      {op.metadata?.source === 'LEGACY_WALLET_SETTLEMENT' ? ' • Nguồn: Số dư ví V1' : ''}
                    </div>
                  </div>
                  <div className="text-left sm:text-right shrink-0">
                    <div className="text-base font-extrabold text-emerald-400 font-mono">
                      +{formatVnd(op.paidAmount)}
                    </div>
                    <div className="text-[11px] text-zinc-500">
                      {new Date(op.paidAt || op.createdAt).toLocaleString('vi-VN')}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Custom Action Confirmation Modal (Portal) */}
      {mounted &&
        actionModal &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4"
            onClick={() => !submitting && setActionModal(null)}
          >
            <div
              className="w-full max-w-md rounded-2xl bg-zinc-950 border border-zinc-800 shadow-2xl p-5 sm:p-6 space-y-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                      actionModal.action === 'APPROVE'
                        ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                        : 'bg-rose-500/15 text-rose-400 border border-rose-500/30'
                    }`}
                  >
                    {actionModal.action === 'APPROVE' ? (
                      <CheckCircle2 className="w-5 h-5" />
                    ) : (
                      <XCircle className="w-5 h-5" />
                    )}
                  </div>
                  <div>
                    <h3 className="text-base font-extrabold text-white">{actionModal.title}</h3>
                    <p className="text-xs text-zinc-400 mt-0.5">{actionModal.subtitle}</p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => setActionModal(null)}
                  className="text-zinc-400 hover:text-white p-1 rounded-lg"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="rounded-xl bg-zinc-900/80 border border-zinc-800 p-3 flex items-center justify-between">
                <span className="text-xs text-zinc-400">Số tiền thực hiện</span>
                <span className="text-base font-extrabold text-emerald-400">
                  {formatVnd(actionModal.amount)}
                </span>
              </div>

              <form onSubmit={handleConfirmAction} className="space-y-3">
                {actionModal.action === 'APPROVE' && (
                  <div>
                    <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                      Mã giao dịch chuyển khoản ngân hàng (bankTransferRef) *
                    </label>
                    <input
                      type="text"
                      required
                      value={bankTransferRef}
                      onChange={(e) => setBankTransferRef(e.target.value)}
                      placeholder="VD: FT261223998812"
                      className="w-full rounded-xl bg-zinc-900 border border-zinc-700 px-3.5 py-2.5 text-base sm:text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-cyan-500"
                    />
                  </div>
                )}

                {actionModal.kind === 'payout' && actionModal.action === 'REJECT' && (
                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs font-semibold text-zinc-300 mb-2">
                        Chọn lý do từ chối *
                      </label>
                      <div className="space-y-1.5">
                        {PAYOUT_REJECT_REASONS.map((reason) => {
                          const active = rejectReasonCode === reason.code;
                          return (
                            <button
                              key={reason.code}
                              type="button"
                              onClick={() => setRejectReasonCode(reason.code)}
                              className={`w-full text-left px-3 py-2.5 rounded-xl border text-xs font-medium transition flex items-center gap-2.5 cursor-pointer ${
                                active
                                  ? 'bg-rose-500/15 border-rose-500/60 text-rose-200'
                                  : 'bg-zinc-900/70 border-zinc-800 text-zinc-300 hover:border-zinc-700'
                              }`}
                            >
                              <span
                                className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center shrink-0 ${
                                  active ? 'border-rose-400' : 'border-zinc-600'
                                }`}
                              >
                                {active && <span className="w-2 h-2 rounded-full bg-rose-400" />}
                              </span>
                              <span>{reason.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                        {rejectReasonCode === 'OTHER'
                          ? 'Nhập lý do từ chối cụ thể *'
                          : 'Ghi chú bổ sung cho CTV (tùy chọn)'}
                      </label>
                      <textarea
                        rows={2}
                        required={rejectReasonCode === 'OTHER'}
                        value={actionNote}
                        onChange={(e) => setActionNote(e.target.value)}
                        placeholder={
                          rejectReasonCode === 'OTHER'
                            ? 'Nhập rõ lý do từ chối (tối thiểu 5 ký tự)...'
                            : 'VD: Vui lòng kiểm tra lại số tài khoản MB Bank...'
                        }
                        className="w-full rounded-xl bg-zinc-900 border border-zinc-700 px-3.5 py-2.5 text-base sm:text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-rose-500 resize-none"
                      />
                    </div>
                  </div>
                )}

                {actionModal.kind === 'payout' && actionModal.action === 'APPROVE' && (
                  <div>
                    <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                      Ghi chú đối soát (tùy chọn)
                    </label>
                    <input
                      type="text"
                      value={actionNote}
                      onChange={(e) => setActionNote(e.target.value)}
                      placeholder="VD: Đã chi trả đợt cuối tuần"
                      className="w-full rounded-xl bg-zinc-900 border border-zinc-700 px-3.5 py-2.5 text-base sm:text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-cyan-500"
                    />
                  </div>
                )}

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => setActionModal(null)}
                    className="px-4 py-2.5 rounded-xl text-sm font-semibold text-zinc-400 hover:text-white hover:bg-zinc-900 transition min-h-[40px]"
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    disabled={
                      submitting ||
                      (actionModal.kind === 'payout' &&
                        actionModal.action === 'REJECT' &&
                        rejectReasonCode === 'OTHER' &&
                        actionNote.trim().length < 5)
                    }
                    className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition min-h-[40px] disabled:opacity-45 disabled:cursor-not-allowed ${
                      actionModal.action === 'APPROVE'
                        ? 'bg-emerald-500 hover:bg-emerald-400 text-zinc-950'
                        : 'bg-rose-500 hover:bg-rose-400 text-white'
                    }`}
                  >
                    {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                    {actionModal.action === 'APPROVE' ? 'Xác nhận hoàn tất' : 'Xác nhận từ chối'}
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body,
        )}

      {/* Custom Toggle V2 Confirmation Modal */}
      {mounted &&
        toggleModalOpen &&
        summary &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4"
            onClick={() => !togglingV2 && setToggleModalOpen(false)}
          >
            <div
              className="w-full max-w-md rounded-2xl bg-zinc-950 border border-zinc-800 shadow-2xl p-5 sm:p-6 space-y-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start gap-3">
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                    summary.v2Enabled
                      ? 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
                      : 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                  }`}
                >
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-white">
                    {summary.v2Enabled
                      ? 'Tắt chế độ Zero-Wallet (V2)?'
                      : 'Bật chế độ Zero-Wallet (Cá nhân kinh doanh)?'}
                  </h3>
                  <p className="text-xs text-zinc-400 mt-1 leading-relaxed">
                    {summary.v2Enabled
                      ? 'Hệ thống sẽ quay lại luồng ví nạp/trừ số dư cũ. Dữ liệu sổ cái V2 đã ghi vẫn được giữ nguyên.'
                      : 'Khách hàng sẽ thanh toán trực tiếp từng đơn qua mã VietQR (LR...), ngừng nhận nạp ví mới và thù lao Booster sẽ vào sổ cái /booster/earnings.'}
                  </p>
                </div>
              </div>
              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  disabled={togglingV2}
                  onClick={() => setToggleModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl text-sm font-semibold text-zinc-400 hover:text-white hover:bg-zinc-900 transition min-h-[40px]"
                >
                  Hủy
                </button>
                <button
                  type="button"
                  disabled={togglingV2}
                  onClick={handleToggleV2}
                  className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition min-h-[40px] ${
                    summary.v2Enabled
                      ? 'bg-amber-500 hover:bg-amber-400 text-zinc-950'
                      : 'bg-emerald-500 hover:bg-emerald-400 text-zinc-950'
                  }`}
                >
                  {togglingV2 && <Loader2 className="w-4 h-4 animate-spin" />}
                  {summary.v2Enabled ? 'Xác nhận Tắt V2' : 'Xác nhận Bật V2'}
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
