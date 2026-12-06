'use client';

import { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  CheckCircle2,
  XCircle,
  ExternalLink,
  Eye,
  Swords,
  X,
  StickyNote,
  ChevronDown,
  ChevronUp,
  ZoomIn,
  ShieldAlert,
  ShieldCheck,
  Wallet,
  Play,
  Clock,
  Loader2,
  ArrowRight,
  Gamepad2,
  KeyRound,
  User,
  Award,
  Ban,
} from 'lucide-react';
import { toast } from 'sonner';
import BarLoader from '@/components/ui/BarLoader';
import ImageLightbox from '@/components/ui/ImageLightbox';
import GameLogo from '@/components/GameLogo';
import {
  inferDisputeOpenerRole,
  getDisputeCategoryMeta,
  isFullPaymentOrder,
  getOrderGameAndServiceMeta,
} from '@/lib/disputeConstants';

interface Dispute {
  _id: string;
  orderCode?: string;
  serviceType: string;
  status: string;
  customerId: { _id?: string; username: string; email: string };
  boosterId: { _id?: string; username: string; email: string };
  dispute: {
    reason: string;
    category?: string;
    status: string;
    adminNote?: string;
    evidence?: string;
    openedBy?: string;
    openedByRole?: 'CUSTOMER' | 'BOOSTER' | 'ADMIN';
    previousStatus?: string;
    createdAt?: string;
    customerUpdatedAccountAt?: string;
  };
  mismatch_info?: {
    declaredRank?: string;
    verifiedRank?: string;
    targetRank?: string;
    proofImage?: string;
    note?: string;
    isTargetExceeded?: boolean;
    newClimbingStars?: number;
    newServiceAmount?: number;
    platformFee?: number;
    newOrderTotal?: number;
    requiredDeposit?: number;
    alreadyPaid?: number;
    additionalDepositNeeded?: number;
    reportedAt?: string;
  };
  pricing: {
    total_amount: number;
    deposit_amount: number;
    deposit_percent?: number;
    base_price?: number;
    service_fee?: number;
    option_fees?: number;
    addons_cost?: number;
    booster_earnings?: number;
    platform_fee?: number;
    platform_fee_percent?: number;
    service_amount?: number;
    [key: string]: any;
  };
  payment?: {
    deposit_paid?: boolean;
    final_paid?: boolean;
  };
  snapshot?: {
    gameCode?: string;
    gameName?: string;
    serviceName?: string;
    platformFeePercent?: number;
    [key: string]: any;
  };
  details: {
    game?: string;
    gameCode?: string;
    service_name?: string;
    current_rank?: string;
    desired_rank?: string;
    current_level?: number;
    desired_level?: number;
    server?: string;
    account_info?: any;
    is_matches?: boolean;
    match_count?: number;
    matches?: number;
    [key: string]: any;
  };
  timeline?: any[];
  admin_note?: string;
  match_history?: any[];
  createdAt: string;
  updatedAt: string;
}

function getDisputeProgressInfo(d: Dispute) {
  const matchCount = Array.isArray(d.match_history) ? d.match_history.length : 0;
  const hasMismatchEvidence = Boolean(d.mismatch_info?.proofImage || d.mismatch_info?.verifiedRank);
  const wasCompleted =
    d.dispute?.previousStatus === 'COMPLETED' ||
    (Array.isArray(d.timeline) && d.timeline.some((t: any) => t?.status === 'COMPLETED'));
  const hasStartedWork = matchCount > 0 || wasCompleted || hasMismatchEvidence;

  let progressLabel = 'Chưa cày (0 trận)';
  let progressBadgeClass = 'bg-zinc-800/90 text-zinc-400 border-zinc-700/80';

  if (wasCompleted) {
    progressLabel = `Đã báo hoàn thành (${matchCount} trận)`;
    progressBadgeClass = 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30';
  } else if (matchCount > 0) {
    progressLabel = `Đang cày (${matchCount} trận)`;
    progressBadgeClass = 'bg-blue-500/15 text-blue-300 border-blue-500/30';
  } else if (hasMismatchEvidence) {
    progressLabel = 'Báo sai lệch Rank';
    progressBadgeClass = 'bg-amber-500/15 text-amber-300 border-amber-500/30';
  }

  return {
    matchCount,
    hasMismatchEvidence,
    wasCompleted,
    hasStartedWork,
    progressLabel,
    progressBadgeClass,
  };
}

export default function AdminDisputesPage() {
  const [disputes, setDisputes] = useState<Dispute[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'PENDING' | 'RESOLVED' | 'ALL'>('PENDING');

  // Quản lý expand mở rộng lý do
  const [expandedReasonIds, setExpandedReasonIds] = useState<Record<string, boolean>>({});

  // Modal xem bằng chứng đối soát
  const [selectedDispute, setSelectedDispute] = useState<Dispute | null>(null);

  // Phóng to ảnh bằng chứng
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);

  // Modal Admin Note
  const [noteModal, setNoteModal] = useState<{
    isOpen: boolean;
    orderId: string;
    orderCode: string;
    note: string;
    submitting: boolean;
  }>({
    isOpen: false,
    orderId: '',
    orderCode: '',
    note: '',
    submitting: false,
  });

  // Modal xác nhận giải quyết khiếu nại
  const [resolveModal, setResolveModal] = useState<{
    isOpen: boolean;
    dispute: Dispute | null;
    decision: 'REFUND_CUSTOMER' | 'PAY_BOOSTER' | 'RESUME' | 'REJECT_DISPUTE_REQUIRE_ACTION';
    submitting: boolean;
  }>({
    isOpen: false,
    dispute: null,
    decision: 'RESUME',
    submitting: false,
  });

  const fetchDisputes = async () => {
    setLoading(true);
    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
      const res = await fetch(`/api/admin/disputes?status=${filter}`, {
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        credentials: 'include',
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setDisputes(data.disputes || []);
      } else {
        toast.error(data.message || 'Lỗi tải danh sách khiếu nại');
      }
    } catch {
      toast.error('Lỗi kết nối máy chủ');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDisputes();
  }, [filter]);

  // Thống kê nhanh theo danh sách đang hiển thị
  const summaryStats = useMemo(() => {
    let boosterReports = 0;
    let customerComplaints = 0;
    let unplayedCount = 0;
    disputes.forEach((d) => {
      const role = inferDisputeOpenerRole(d);
      if (role === 'BOOSTER') boosterReports += 1;
      else customerComplaints += 1;
      const { hasStartedWork } = getDisputeProgressInfo(d);
      if (!hasStartedWork) unplayedCount += 1;
    });
    return {
      total: disputes.length,
      boosterReports,
      customerComplaints,
      unplayedCount,
    };
  }, [disputes]);

  const toggleExpandReason = (id: string) => {
    setExpandedReasonIds((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const handleOpenNoteModal = (d: Dispute) => {
    setNoteModal({
      isOpen: true,
      orderId: d._id,
      orderCode: d.orderCode || d._id.slice(-6).toUpperCase(),
      note: d.dispute?.adminNote || d.admin_note || '',
      submitting: false,
    });
  };

  const handleSaveNote = async () => {
    if (!noteModal.orderId) return;
    setNoteModal((prev) => ({ ...prev, submitting: true }));
    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
      const res = await fetch('/api/admin/disputes/note', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        credentials: 'include',
        body: JSON.stringify({
          orderId: noteModal.orderId,
          note: noteModal.note.trim(),
        }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        toast.success('Đã lưu ghi chú nội bộ thành công');
        setNoteModal((prev) => ({ ...prev, isOpen: false }));
        fetchDisputes();
      } else {
        toast.error(data.message || 'Lỗi cập nhật ghi chú');
      }
    } catch {
      toast.error('Lỗi kết nối máy chủ');
    } finally {
      setNoteModal((prev) => ({ ...prev, submitting: false }));
    }
  };

  const handleOpenResolveModal = (
    dispute: Dispute,
    decision: 'REFUND_CUSTOMER' | 'PAY_BOOSTER' | 'RESUME' | 'REJECT_DISPUTE_REQUIRE_ACTION'
  ) => {
    setResolveModal({
      isOpen: true,
      dispute,
      decision,
      submitting: false,
    });
  };

  const handleExecuteResolve = async () => {
    if (!resolveModal.dispute) return;
    setResolveModal((prev) => ({ ...prev, submitting: true }));

    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
      const res = await fetch('/api/admin/disputes/resolve', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        credentials: 'include',
        body: JSON.stringify({
          orderId: resolveModal.dispute._id,
          decision: resolveModal.decision,
        }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        toast.success(data.message || 'Đã phân xử khiếu nại thành công!');
        setResolveModal((prev) => ({ ...prev, isOpen: false }));
        setSelectedDispute(null);
        fetchDisputes();
      } else {
        toast.error(data.message || 'Thao tác phân xử thất bại');
      }
    } catch {
      toast.error('Lỗi kết nối khi phân xử khiếu nại');
    } finally {
      setResolveModal((prev) => ({ ...prev, submitting: false }));
    }
  };

  if (loading && disputes.length === 0) return <BarLoader className="py-24" />;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-white flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-400">
              <ShieldAlert className="w-6 h-6" />
            </div>
            Quản lý Tranh chấp &amp; Khiếu nại
          </h1>
          <p className="text-xs text-zinc-400 mt-1">
            Trung tâm đối soát bằng chứng theo từng Game &amp; Dịch vụ · Phân xử tài chính ký quỹ an toàn
          </p>
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-1.5 bg-zinc-900/90 p-1 rounded-xl border border-zinc-800 w-fit">
          <button
            type="button"
            onClick={() => setFilter('PENDING')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              filter === 'PENDING'
                ? 'bg-amber-500 text-black shadow-md shadow-amber-500/20'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            Đang chờ xử lý
          </button>
          <button
            type="button"
            onClick={() => setFilter('RESOLVED')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              filter === 'RESOLVED'
                ? 'bg-zinc-800 text-white border border-zinc-700'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            Đã giải quyết
          </button>
          <button
            type="button"
            onClick={() => setFilter('ALL')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              filter === 'ALL'
                ? 'bg-zinc-800 text-white border border-zinc-700'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            Tất cả
          </button>
        </div>
      </div>

      {/* Quick Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-zinc-900/80 border border-zinc-800/90 rounded-2xl p-4 flex items-center justify-between">
          <div>
            <span className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider">Tổng vụ việc</span>
            <div className="text-2xl font-black text-white mt-0.5 font-mono">{summaryStats.total}</div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-zinc-800 border border-zinc-700 flex items-center justify-center text-zinc-300">
            <ShieldAlert className="w-5 h-5" />
          </div>
        </div>
        <div className="bg-zinc-900/80 border border-amber-500/20 rounded-2xl p-4 flex items-center justify-between">
          <div>
            <span className="text-[11px] font-semibold text-amber-400/90 uppercase tracking-wider">Booster báo sự cố</span>
            <div className="text-2xl font-black text-amber-300 mt-0.5 font-mono">{summaryStats.boosterReports}</div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
            <KeyRound className="w-5 h-5" />
          </div>
        </div>
        <div className="bg-zinc-900/80 border border-rose-500/20 rounded-2xl p-4 flex items-center justify-between">
          <div>
            <span className="text-[11px] font-semibold text-rose-400/90 uppercase tracking-wider">Khách khiếu nại</span>
            <div className="text-2xl font-black text-rose-300 mt-0.5 font-mono">{summaryStats.customerComplaints}</div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-400">
            <AlertTriangle className="w-5 h-5" />
          </div>
        </div>
        <div className="bg-zinc-900/80 border border-zinc-800/90 rounded-2xl p-4 flex items-center justify-between">
          <div>
            <span className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider">Chưa cày (0 trận)</span>
            <div className="text-2xl font-black text-cyan-300 mt-0.5 font-mono">{summaryStats.unplayedCount}</div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/25 flex items-center justify-center text-cyan-400">
            <Clock className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Disputes Table */}
      <div className="bg-zinc-900 border border-zinc-800/90 rounded-2xl overflow-hidden shadow-2xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-zinc-950/90 text-zinc-400 uppercase text-[11px] font-bold tracking-wider border-b border-zinc-800">
              <tr>
                <th className="px-5 py-4 min-w-[230px]">Mã đơn · Game &amp; Dịch vụ</th>
                <th className="px-4 py-4 min-w-[175px]">Các bên liên quan</th>
                <th className="px-4 py-4 min-w-[280px]">Nội dung Khiếu nại / Sự cố</th>
                <th className="px-4 py-4 min-w-[205px]">Tài chính Ký quỹ</th>
                <th className="px-5 py-4 min-w-[220px] text-right">Thao tác phân xử</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/80">
              {disputes.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-16 text-center text-zinc-500 text-sm">
                    <CheckCircle2 className="w-8 h-8 text-emerald-500/40 mx-auto mb-2" />
                    Không có khiếu nại nào trong danh mục này.
                  </td>
                </tr>
              ) : (
                disputes.map((d) => {
                  const isExpanded = Boolean(expandedReasonIds[d._id]);
                  const openerRole = inferDisputeOpenerRole(d);
                  const categoryMeta = getDisputeCategoryMeta(d.dispute?.category, openerRole);
                  const gameService = getOrderGameAndServiceMeta(d);
                  const isFullPay = isFullPaymentOrder(d);
                  const {
                    hasMismatchEvidence,
                    hasStartedWork,
                    progressLabel,
                    progressBadgeClass,
                  } = getDisputeProgressInfo(d);

                  const isRankDispute =
                    d.dispute?.reason?.toLowerCase().includes('lệch rank') ||
                    d.dispute?.reason?.toLowerCase().includes('sai lệch') ||
                    hasMismatchEvidence;

                  const amountPaid = isFullPay
                    ? d.pricing?.total_amount || d.pricing?.deposit_amount || 0
                    : d.pricing?.deposit_amount || d.pricing?.total_amount || 0;
                  const explicitFeePct =
                    typeof d.pricing?.platform_fee_percent === 'number'
                      ? d.pricing.platform_fee_percent
                      : typeof d.snapshot?.platformFeePercent === 'number'
                      ? d.snapshot.platformFeePercent
                      : null;
                  const explicitFeeAmt =
                    d.pricing?.platform_fee !== undefined && d.pricing?.platform_fee !== null
                      ? Number(d.pricing.platform_fee)
                      : d.pricing?.service_fee !== undefined && d.pricing?.service_fee !== null
                      ? Number(d.pricing.service_fee)
                      : null;
                  const feeBase = Number(d.pricing?.service_amount || d.pricing?.base_price || amountPaid || 0);
                  const platformFee =
                    explicitFeeAmt !== null
                      ? Math.max(0, explicitFeeAmt)
                      : explicitFeePct !== null
                      ? Math.round(feeBase * (explicitFeePct / 100))
                      : 0;
                  const platformFeePercent =
                    explicitFeePct !== null
                      ? explicitFeePct
                      : feeBase > 0 && platformFee > 0
                      ? Math.round((platformFee / feeBase) * 1000) / 10
                      : 0;
                  const platformFeePercentLabel = Number.isInteger(platformFeePercent)
                    ? `${platformFeePercent}%`
                    : `${platformFeePercent.toFixed(1)}%`;

                  return (
                    <tr key={d._id} className="hover:bg-zinc-800/35 transition-colors">
                      {/* Cột 1: Mã đơn + Game + Tên dịch vụ + Tiến độ */}
                      <td className="px-5 py-4 align-top space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <Link
                            href={`/orders/${d._id}`}
                            target="_blank"
                            className="font-mono font-extrabold text-amber-400 hover:text-amber-300 hover:underline flex items-center gap-1.5 text-sm"
                          >
                            <span>#{d.orderCode || d._id.slice(-6).toUpperCase()}</span>
                            <ExternalLink className="w-3.5 h-3.5 text-zinc-500" />
                          </Link>
                        </div>

                        {/* Game Badge + Tên dịch vụ rõ ràng */}
                        <div className="flex items-start gap-2.5">
                          <GameLogo
                            game={d.snapshot?.gameCode || d.details?.game || d.details?.gameCode || 'LOL'}
                            size="sm"
                            className="mt-0.5"
                          />
                          <div className="space-y-1.5 min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10.5px] font-extrabold uppercase tracking-wide border ${gameService.gameBadgeClass}`}
                              >
                                <span>{gameService.gameLabel}</span>
                              </span>
                              {hasMismatchEvidence && (
                                <span className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase bg-amber-500/15 text-amber-300 border border-amber-500/30">
                                  Lệch Rank
                                </span>
                              )}
                            </div>

                            <div className="text-xs font-bold text-zinc-100 leading-snug">
                              {gameService.serviceLabel}
                            </div>

                            {/* Lộ trình ngắn gọn nếu có */}
                            {d.details?.current_rank && d.details?.desired_rank ? (
                              <div className="text-[11px] text-zinc-400 flex items-center gap-1 flex-wrap">
                                <span>{d.details.current_rank}</span>
                                <ArrowRight className="w-3 h-3 text-zinc-600 shrink-0" />
                                <span className="text-cyan-300 font-semibold">{d.details.desired_rank}</span>
                              </div>
                            ) : (d.serviceType === 'MATCHES' || d.details?.is_matches) ? (
                              <div className="text-[11px] text-zinc-400">
                                Gói <strong className="text-cyan-300">{d.details?.match_count || d.details?.matches || 1} trận</strong>
                              </div>
                            ) : null}
                          </div>
                        </div>

                        {/* Tiến độ cày + Ngày tạo */}
                        <div className="flex items-center gap-2 flex-wrap pt-0.5">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold border ${progressBadgeClass}`}
                          >
                            {progressLabel}
                          </span>
                          <span className="text-[10.5px] text-zinc-500 flex items-center gap-1">
                            <Clock className="w-3 h-3 text-zinc-600" />
                            {new Date(d.createdAt).toLocaleDateString('vi-VN')}
                          </span>
                        </div>
                      </td>

                      {/* Cột 2: Khách hàng & Booster */}
                      <td className="px-4 py-4 align-top">
                        <div className="space-y-2 text-xs">
                          <div className="p-2 rounded-xl bg-zinc-950/70 border border-zinc-800/80 space-y-1.5">
                            <div className="flex items-center gap-2">
                              <span className="w-5 h-5 rounded-md bg-blue-500/15 border border-blue-500/30 text-blue-400 text-[10px] font-black flex items-center justify-center shrink-0">
                                <User className="w-3 h-3" />
                              </span>
                              <div className="min-w-0">
                                <span className="text-[10px] text-zinc-500 block leading-none">Khách hàng</span>
                                <span className="text-zinc-100 font-semibold truncate block max-w-[140px] mt-0.5">
                                  {d.customerId?.username || 'Khách giấu tên'}
                                </span>
                              </div>
                            </div>

                            <div className="border-t border-zinc-800/80 pt-1.5 flex items-center gap-2">
                              <span className="w-5 h-5 rounded-md bg-amber-500/15 border border-amber-500/30 text-amber-400 text-[10px] font-black flex items-center justify-center shrink-0">
                                <Award className="w-3 h-3" />
                              </span>
                              <div className="min-w-0">
                                <span className="text-[10px] text-zinc-500 block leading-none">Booster</span>
                                <span className="text-zinc-300 font-medium truncate block max-w-[140px] mt-0.5">
                                  {d.boosterId?.username || 'Chưa nhận đơn'}
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Cột 3: Lý do khiếu nại / sự cố */}
                      <td className="px-4 py-4 align-top">
                        <div
                          onClick={() => toggleExpandReason(d._id)}
                          className={`group cursor-pointer rounded-xl p-3 border transition-colors ${
                            openerRole === 'BOOSTER'
                              ? 'bg-amber-950/15 border-amber-500/25 hover:border-amber-500/45'
                              : 'bg-rose-950/15 border-rose-500/25 hover:border-rose-500/45'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 mb-1.5 flex-wrap">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span
                                className={`text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded border inline-flex items-center gap-1 ${
                                  openerRole === 'BOOSTER'
                                    ? 'bg-amber-500/15 text-amber-300 border-amber-500/35'
                                    : 'bg-rose-500/15 text-rose-300 border-rose-500/35'
                                }`}
                              >
                                <AlertTriangle className="w-3 h-3 shrink-0" />
                                {openerRole === 'BOOSTER'
                                  ? 'Booster báo sự cố'
                                  : isRankDispute
                                    ? 'Khách tố báo sai Rank'
                                    : 'Khách khiếu nại'}
                              </span>
                              {categoryMeta && (
                                <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-zinc-900 text-zinc-300 border border-zinc-700">
                                  {categoryMeta.shortLabel}
                                </span>
                              )}
                            </div>

                            <span className="text-[11px] text-zinc-500 group-hover:text-zinc-300 flex items-center gap-0.5 shrink-0">
                              {isExpanded ? (
                                <>
                                  Thu gọn <ChevronUp className="w-3.5 h-3.5" />
                                </>
                              ) : (
                                <>
                                  Xem hết <ChevronDown className="w-3.5 h-3.5" />
                                </>
                              )}
                            </span>
                          </div>

                          <p
                            className={`text-xs text-zinc-100 leading-relaxed font-normal ${
                              isExpanded ? 'whitespace-pre-wrap' : 'line-clamp-2'
                            }`}
                          >
                            {d.dispute?.reason || 'Không có mô tả chi tiết'}
                          </p>

                          {d.dispute?.customerUpdatedAccountAt && (
                            <div className="mt-2 pt-1.5 border-t border-zinc-800/80 text-[11px] text-emerald-400 font-semibold flex items-center gap-1">
                              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                              <span>
                                Khách vừa cập nhật lại tài khoản (
                                {new Date(d.dispute.customerUpdatedAccountAt).toLocaleTimeString('vi-VN', {
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}
                                )
                              </span>
                            </div>
                          )}
                        </div>

                        {/* Ghi chú nội bộ Admin nếu có */}
                        {(d.dispute?.adminNote || d.admin_note) && (
                          <div className="mt-2 p-2 rounded-lg bg-yellow-500/10 border border-yellow-500/25 text-[11.5px] text-yellow-300/90 flex items-start gap-1.5">
                            <StickyNote className="w-3.5 h-3.5 text-yellow-400 shrink-0 mt-0.5" />
                            <span>
                              <strong className="text-yellow-200 font-bold">Admin Note: </strong>
                              {d.dispute?.adminNote || d.admin_note}
                            </span>
                          </div>
                        )}
                      </td>

                      {/* Cột 4: Tài chính Ký quỹ (Sửa triệt để label Thanh toán 100% vs Cọc & chống ngắt dòng) */}
                      <td className="px-4 py-4 align-top">
                        <div className="p-2.5 rounded-xl bg-zinc-950/70 border border-zinc-800/80 space-y-1.5 font-mono text-xs">
                          <div className="flex items-center justify-between gap-3 whitespace-nowrap">
                            <span className="text-zinc-400 font-sans text-[11px] font-medium">
                              {isFullPay ? 'Thanh toán (100%):' : 'Đã cọc:'}
                            </span>
                            <span className="font-extrabold text-emerald-400 whitespace-nowrap">
                              {amountPaid.toLocaleString('vi-VN')} đ
                            </span>
                          </div>

                          {!isFullPay && (
                            <div className="flex items-center justify-between gap-3 text-zinc-500 text-[11px] whitespace-nowrap">
                              <span className="font-sans">Tổng đơn:</span>
                              <span className="whitespace-nowrap">
                                {(d.pricing?.total_amount || 0).toLocaleString('vi-VN')} đ
                              </span>
                            </div>
                          )}

                          <div className="flex items-center justify-between gap-3 text-zinc-400 text-[11px] pt-1.5 border-t border-zinc-800/80 whitespace-nowrap">
                            <span className="font-sans text-zinc-500">Phí sàn ({platformFeePercentLabel}):</span>
                            <span className="text-amber-400/90 font-semibold whitespace-nowrap">
                              {platformFee.toLocaleString('vi-VN')} đ
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Cột 5: Hành động phân xử thông minh theo tiến độ */}
                      <td className="px-5 py-4 align-top text-right space-y-2">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setSelectedDispute(d)}
                            className="px-3 py-1.5 rounded-lg bg-blue-500/15 border border-blue-500/35 text-blue-300 hover:bg-blue-500/25 text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                          >
                            <Eye className="w-3.5 h-3.5 text-blue-400" />
                            <span>Xem đối soát</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleOpenNoteModal(d)}
                            title="Ghi chú nội bộ"
                            className="p-1.5 rounded-lg bg-zinc-800 text-zinc-400 hover:text-white hover:bg-zinc-700 transition-colors cursor-pointer"
                          >
                            <StickyNote className="w-4 h-4" />
                          </button>
                        </div>

                        {/* Các nút phân xử nếu đơn còn PENDING */}
                        {d.dispute?.status === 'PENDING' && d.status === 'DISPUTED' && (
                          <div className="space-y-1.5 pt-1">
                            <div className="flex items-center justify-end gap-1.5 flex-wrap">
                              {isRankDispute && (
                                <button
                                  type="button"
                                  onClick={() => handleOpenResolveModal(d, 'REJECT_DISPUTE_REQUIRE_ACTION')}
                                  title="Bác khiếu nại của khách, xác nhận Booster đúng và chuyển về để khách xử lý tiếp"
                                  className="px-2.5 py-1.5 rounded-lg border border-amber-500/35 bg-amber-500/15 text-amber-300 hover:bg-amber-500/25 text-[11px] font-bold transition-all cursor-pointer whitespace-nowrap"
                                >
                                  Bác khiếu nại
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => handleOpenResolveModal(d, 'RESUME')}
                                className="px-2.5 py-1.5 rounded-lg border border-zinc-700 bg-zinc-800 text-zinc-200 hover:text-white hover:bg-zinc-700 text-[11px] font-bold transition-all cursor-pointer whitespace-nowrap"
                              >
                                {hasStartedWork ? 'Tiếp tục cày' : 'Mở lại đơn'}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleOpenResolveModal(d, 'REFUND_CUSTOMER')}
                                className="px-2.5 py-1.5 rounded-lg border border-rose-500/35 bg-rose-500/15 text-rose-300 hover:bg-rose-500/25 text-[11px] font-bold transition-all cursor-pointer whitespace-nowrap"
                              >
                                Hoàn tiền Khách
                              </button>
                              {hasStartedWork && (
                                <button
                                  type="button"
                                  onClick={() => handleOpenResolveModal(d, 'PAY_BOOSTER')}
                                  className="px-2.5 py-1.5 rounded-lg border border-emerald-500/35 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25 text-[11px] font-bold transition-all cursor-pointer whitespace-nowrap"
                                >
                                  Trả Booster
                                </button>
                              )}
                            </div>

                            {!hasStartedWork && (
                              <div className="inline-flex items-center gap-1 text-[10.5px] text-zinc-500 bg-zinc-950/70 px-2 py-0.5 rounded border border-zinc-800/80">
                                <Ban className="w-3 h-3 text-zinc-500 shrink-0" />
                                <span>Chưa phát sinh trận đấu — khóa trả Booster</span>
                              </div>
                            )}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ================= MODAL 1: XEM BẰNG CHỨNG ĐỐI SOÁT (DISPUTE INSPECTION) ================= */}
      {selectedDispute && (() => {
        const openerRole = inferDisputeOpenerRole(selectedDispute);
        const categoryMeta = getDisputeCategoryMeta(selectedDispute.dispute?.category, openerRole);
        const gameService = getOrderGameAndServiceMeta(selectedDispute);
        const isFullPay = isFullPaymentOrder(selectedDispute);
        const { hasStartedWork, progressLabel, progressBadgeClass, hasMismatchEvidence } =
          getDisputeProgressInfo(selectedDispute);

        const amountPaid = isFullPay
          ? selectedDispute.pricing?.total_amount || selectedDispute.pricing?.deposit_amount || 0
          : selectedDispute.pricing?.deposit_amount || selectedDispute.pricing?.total_amount || 0;
        const explicitFeePct =
          typeof selectedDispute.pricing?.platform_fee_percent === 'number'
            ? selectedDispute.pricing.platform_fee_percent
            : typeof selectedDispute.snapshot?.platformFeePercent === 'number'
            ? selectedDispute.snapshot.platformFeePercent
            : null;
        const explicitFeeAmt =
          selectedDispute.pricing?.platform_fee !== undefined && selectedDispute.pricing?.platform_fee !== null
            ? Number(selectedDispute.pricing.platform_fee)
            : selectedDispute.pricing?.service_fee !== undefined && selectedDispute.pricing?.service_fee !== null
            ? Number(selectedDispute.pricing.service_fee)
            : null;
        const feeBase = Number(
          selectedDispute.pricing?.service_amount || selectedDispute.pricing?.base_price || amountPaid || 0
        );
        const platformFee =
          explicitFeeAmt !== null
            ? Math.max(0, explicitFeeAmt)
            : explicitFeePct !== null
            ? Math.round(feeBase * (explicitFeePct / 100))
            : 0;
        const platformFeePercent =
          explicitFeePct !== null
            ? explicitFeePct
            : feeBase > 0 && platformFee > 0
            ? Math.round((platformFee / feeBase) * 1000) / 10
            : 0;
        const platformFeePercentLabel = Number.isInteger(platformFeePercent)
          ? `${platformFeePercent}%`
          : `${platformFeePercent.toFixed(1)}%`;
        const safeBoosterPayout = Math.min(
          selectedDispute.pricing?.booster_earnings || amountPaid - platformFee,
          Math.max(0, amountPaid - platformFee)
        );

        return (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200 overflow-y-auto"
            onClick={() => setSelectedDispute(null)}
          >
            <div
              className="bg-zinc-900 border border-zinc-700 rounded-2xl w-full max-w-4xl max-h-[92vh] flex flex-col shadow-2xl my-auto overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal Header */}
              <div className="flex items-center justify-between p-5 border-b border-zinc-800 bg-zinc-950/60">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-400">
                    <Swords className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-base sm:text-lg font-black text-white">
                        Đối Soát Tranh Chấp #
                        {selectedDispute.orderCode || selectedDispute._id.slice(-6).toUpperCase()}
                      </h3>
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10.5px] font-bold border ${gameService.gameBadgeClass}`}
                      >
                        <Gamepad2 className="w-3 h-3" />
                        {gameService.gameLabel}
                      </span>
                      <span className={`px-2 py-0.5 rounded text-[10.5px] font-bold border ${progressBadgeClass}`}>
                        {progressLabel}
                      </span>
                    </div>
                    <p className="text-xs text-zinc-400 mt-0.5">
                      Dịch vụ: <strong className="text-zinc-200">{gameService.serviceLabel}</strong>
                      {categoryMeta ? (
                        <>
                          {' '}
                          · Phân loại: <strong className="text-rose-300">{categoryMeta.label}</strong>
                        </>
                      ) : null}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedDispute(null)}
                  className="p-1.5 rounded-full text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Modal Body: 2 Cột Đối Trọng */}
              <div className="p-5 sm:p-6 overflow-y-auto space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {/* CỘT TRÁI: PHÍA BOOSTER */}
                  <div className="rounded-2xl border border-amber-500/30 bg-amber-950/10 p-4 space-y-3.5">
                    <div className="flex items-center justify-between pb-2.5 border-b border-amber-500/20">
                      <span className="text-xs font-bold uppercase text-amber-300 flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-amber-400" />
                        {openerRole === 'BOOSTER' ? 'Booster (Người báo sự cố)' : 'Phía Booster thực hiện'}
                      </span>
                      <span className="text-xs text-zinc-400">
                        <strong className="text-white">{selectedDispute.boosterId?.username || 'Chưa nhận'}</strong>
                      </span>
                    </div>

                    {/* Nếu Booster là người mở sự cố, hiển thị nội dung Booster báo cáo ngay cột này */}
                    {openerRole === 'BOOSTER' && (
                      <div>
                        <span className="text-xs font-semibold text-amber-200 block mb-1.5">
                          Nội dung sự cố Booster đã gửi:
                        </span>
                        <div className="p-3.5 rounded-xl bg-black/60 border border-amber-500/35 text-xs text-amber-100 leading-relaxed whitespace-pre-wrap max-h-40 overflow-y-auto">
                          {selectedDispute.dispute?.reason || 'Không có mô tả chi tiết'}
                        </div>
                      </div>
                    )}

                    {/* Bằng chứng lệch rank nếu có */}
                    {hasMismatchEvidence && (
                      <>
                        <div className="p-3 rounded-xl bg-black/40 border border-amber-500/20 space-y-1">
                          <span className="text-[11px] text-zinc-400 block font-medium">
                            Rank thực tế Booster phát hiện:
                          </span>
                          <div className="text-base font-extrabold text-amber-300">
                            {selectedDispute.mismatch_info?.verifiedRank}
                          </div>
                        </div>

                        {selectedDispute.mismatch_info?.proofImage && (
                          <div>
                            <span className="text-xs font-semibold text-zinc-300 block mb-1.5">
                              Ảnh chụp màn hình sảnh chờ làm bằng chứng:
                            </span>
                            <div className="relative rounded-xl overflow-hidden border border-amber-500/40 aspect-video bg-black/60 group">
                              <img
                                src={selectedDispute.mismatch_info.proofImage}
                                alt="Bằng chứng từ Booster"
                                className="w-full h-full object-contain"
                              />
                              <button
                                type="button"
                                onClick={() => setLightboxImage(selectedDispute.mismatch_info?.proofImage || null)}
                                className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1.5 text-xs font-bold text-white cursor-pointer"
                              >
                                <ZoomIn className="w-5 h-5 text-amber-300" />
                                <span>Nhấn để xem ảnh phóng to</span>
                              </button>
                            </div>
                          </div>
                        )}
                      </>
                    )}

                    {/* Lịch sử trận đấu */}
                    <div className="pt-2 border-t border-zinc-800/80">
                      <span className="text-[11px] font-bold text-zinc-400 uppercase block mb-1.5">
                        Lịch sử trận đấu đã cập nhật ({selectedDispute.match_history?.length || 0})
                      </span>
                      {selectedDispute.match_history && selectedDispute.match_history.length > 0 ? (
                        <div className="max-h-36 overflow-y-auto space-y-1.5 pr-1">
                          {selectedDispute.match_history.map((m: any, idx: number) => (
                            <div
                              key={idx}
                              className="p-2 rounded-lg bg-black/40 border border-zinc-800 text-xs flex items-center justify-between"
                            >
                              <span
                                className={`font-black ${
                                  m.result === 'WIN' ? 'text-emerald-400' : 'text-rose-400'
                                }`}
                              >
                                {m.result}
                              </span>
                              <span className="text-zinc-300 font-semibold">{m.champion}</span>
                              <span className="font-mono text-zinc-400">
                                {m.lp_change >= 0 ? `+${m.lp_change}` : m.lp_change}{' '}
                                {gameService.gameCode === 'VALORANT' ? 'RR' : 'LP'}
                              </span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="p-3.5 rounded-xl border border-dashed border-zinc-800 text-center text-xs text-zinc-500">
                          Chưa có trận đấu nào được ghi nhận (0 trận).
                        </div>
                      )}
                    </div>
                  </div>

                  {/* CỘT PHẢI: PHÍA KHÁCH HÀNG */}
                  <div className="rounded-2xl border border-blue-500/30 bg-blue-950/10 p-4 space-y-3.5">
                    <div className="flex items-center justify-between pb-2.5 border-b border-blue-500/20">
                      <span className="text-xs font-bold uppercase text-blue-300 flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-blue-400" />
                        {openerRole === 'CUSTOMER' ? 'Khách hàng (Người khiếu nại)' : 'Thông tin Khách hàng'}
                      </span>
                      <span className="text-xs text-zinc-400">
                        <strong className="text-white">{selectedDispute.customerId?.username}</strong>
                      </span>
                    </div>

                    {/* Mục tiêu đơn hàng */}
                    <div className="p-3 rounded-xl bg-black/40 border border-blue-500/20 space-y-1">
                      <span className="text-[11px] text-zinc-400 block font-medium">
                        {selectedDispute.serviceType === 'MATCHES' || selectedDispute.details?.is_matches
                          ? 'Mục tiêu cày trận khách đặt:'
                          : 'Lộ trình cày rank khách đặt:'}
                      </span>
                      {selectedDispute.serviceType === 'MATCHES' || selectedDispute.details?.is_matches ? (
                        <div className="flex items-center gap-2 text-sm font-bold text-white">
                          <span>
                            Cày {selectedDispute.details?.match_count || selectedDispute.details?.matches || 1} Trận
                          </span>
                          <span className="text-xs font-normal text-zinc-400">
                            (Rank: <strong className="text-blue-400">{selectedDispute.details?.current_rank || 'N/A'}</strong>)
                          </span>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2 text-sm font-bold text-white">
                          <span>
                            {selectedDispute.mismatch_info?.declaredRank ||
                              selectedDispute.details?.current_rank ||
                              'Không rõ'}
                          </span>
                          {(selectedDispute.mismatch_info?.targetRank || selectedDispute.details?.desired_rank) && (
                            <>
                              <ArrowRight className="w-4 h-4 text-zinc-500" />
                              <span className="text-blue-400">
                                {selectedDispute.mismatch_info?.targetRank || selectedDispute.details?.desired_rank}
                              </span>
                            </>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Nếu Customer là người khiếu nại, hiển thị nội dung khiếu nại ở cột phải */}
                    {openerRole !== 'BOOSTER' && (
                      <div>
                        <span className="text-xs font-semibold text-zinc-300 block mb-1.5">
                          Nội dung khách tố cáo / giải trình:
                        </span>
                        <div className="p-3.5 rounded-xl bg-black/60 border border-rose-500/30 text-xs text-rose-200 leading-relaxed whitespace-pre-wrap max-h-40 overflow-y-auto">
                          {selectedDispute.dispute?.reason || 'Khách không để lại mô tả'}
                        </div>
                      </div>
                    )}

                    {/* Trạng thái khách cập nhật lại tài khoản */}
                    {selectedDispute.dispute?.customerUpdatedAccountAt && (
                      <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-200 flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                        <span>
                          Khách hàng đã cập nhật lại Tài khoản / Mật khẩu lúc{' '}
                          <strong className="text-white font-mono">
                            {new Date(selectedDispute.dispute.customerUpdatedAccountAt).toLocaleString('vi-VN')}
                          </strong>
                        </span>
                      </div>
                    )}

                    {/* Thời gian & Email */}
                    <div className="p-3 rounded-xl bg-black/40 border border-zinc-800 text-xs text-zinc-400 space-y-1">
                      <div>
                        Thời điểm mở sự cố:{' '}
                        <strong className="text-zinc-200">
                          {new Date(
                            selectedDispute.dispute?.createdAt || selectedDispute.updatedAt
                          ).toLocaleString('vi-VN')}
                        </strong>
                      </div>
                      <div>
                        Email khách hàng: <span className="text-zinc-300">{selectedDispute.customerId?.email}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* BẢNG TỔNG KẾT TÀI CHÍNH KÝ QUỸ */}
                <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-4 space-y-3">
                  <div className="flex items-center justify-between pb-2 border-b border-zinc-800 flex-wrap gap-2">
                    <span className="text-xs font-bold text-zinc-300 flex items-center gap-1.5">
                      <Wallet className="w-4 h-4 text-emerald-400" /> Bảng phân tích tài chính ký quỹ (Escrow)
                    </span>
                    <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-zinc-800 text-zinc-200 font-mono">
                      Sàn đang giữ: {amountPaid.toLocaleString('vi-VN')} đ
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                    <div className="p-3 rounded-xl bg-zinc-900/80 border border-zinc-800">
                      <span className="text-zinc-500 block mb-0.5">
                        {isFullPay ? 'Khách đã thanh toán (100%):' : 'Tiền cọc khách đã trả:'}
                      </span>
                      <span className="font-mono text-base font-extrabold text-emerald-400">
                        {amountPaid.toLocaleString('vi-VN')} đ
                      </span>
                      <span className="block text-[10.5px] text-zinc-500 mt-0.5">
                        Hoàn 100% về ví Khách nếu hủy/hoàn
                      </span>
                    </div>

                    <div className="p-3 rounded-xl bg-zinc-900/80 border border-zinc-800">
                      <span className="text-zinc-500 block mb-0.5">Phí nền tảng Admin ({platformFeePercentLabel}):</span>
                      <span className="font-mono text-base font-extrabold text-amber-400">
                        {platformFee.toLocaleString('vi-VN')} đ
                      </span>
                      <span className="block text-[10.5px] text-zinc-500 mt-0.5">Thu về quỹ vận hành sàn</span>
                    </div>

                    <div className="p-3 rounded-xl bg-zinc-900/80 border border-zinc-800">
                      <span className="text-zinc-500 block mb-0.5">Thực trả Booster (nếu đã cày):</span>
                      <span
                        className={`font-mono text-base font-extrabold ${
                          hasStartedWork ? 'text-blue-400' : 'text-zinc-500 line-through'
                        }`}
                      >
                        {safeBoosterPayout.toLocaleString('vi-VN')} đ
                      </span>
                      <span className="block text-[10.5px] text-zinc-500 mt-0.5">
                        {hasStartedWork
                          ? 'Chi trả sau khi trừ phí sàn'
                          : 'Đơn chưa cày (0 trận) — không áp dụng'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Modal Footer */}
              <div className="p-4 sm:p-5 border-t border-zinc-800 bg-zinc-950 flex flex-col sm:flex-row items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => handleOpenNoteModal(selectedDispute)}
                  className="w-full sm:w-auto px-4 py-2 rounded-xl border border-zinc-700 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <StickyNote className="w-4 h-4" />
                  <span>Ghi chú nội bộ</span>
                </button>

                <div className="flex items-center gap-2 w-full sm:w-auto justify-end flex-wrap">
                  {hasMismatchEvidence && (
                    <button
                      type="button"
                      onClick={() => handleOpenResolveModal(selectedDispute, 'REJECT_DISPUTE_REQUIRE_ACTION')}
                      className="px-4 py-2 rounded-xl border border-amber-500/40 bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 font-bold text-xs transition-all cursor-pointer shadow-lg shadow-amber-950/30"
                    >
                      Bác khiếu nại (Khách xử lý tiếp)
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleOpenResolveModal(selectedDispute, 'RESUME')}
                    className="px-4 py-2 rounded-xl border border-zinc-700 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-bold transition-all cursor-pointer"
                  >
                    {hasStartedWork ? 'Tiếp tục cày' : 'Mở lại đơn'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOpenResolveModal(selectedDispute, 'REFUND_CUSTOMER')}
                    className="px-4 py-2 rounded-xl border border-rose-500/40 bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 font-bold text-xs transition-all cursor-pointer shadow-lg shadow-rose-950/30"
                  >
                    Hoàn tiền Khách
                  </button>
                  {hasStartedWork && (
                    <button
                      type="button"
                      onClick={() => handleOpenResolveModal(selectedDispute, 'PAY_BOOSTER')}
                      className="px-4 py-2 rounded-xl border border-emerald-500/40 bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 font-bold text-xs transition-all cursor-pointer shadow-lg shadow-emerald-950/30"
                    >
                      Trả Booster
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ================= MODAL 2: GHI CHÚ ADMIN ================= */}
      {noteModal.isOpen && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150"
          onClick={() => {
            if (!noteModal.submitting) setNoteModal((prev) => ({ ...prev, isOpen: false }));
          }}
        >
          <div
            className="bg-zinc-900 border border-zinc-700 rounded-2xl w-full max-w-lg p-5 sm:p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-zinc-800">
              <div className="flex items-center gap-2 text-white font-bold text-base">
                <StickyNote className="w-5 h-5 text-amber-400" />
                <span>Ghi chú nội bộ Admin #{noteModal.orderCode}</span>
              </div>
              <button
                type="button"
                onClick={() => setNoteModal((prev) => ({ ...prev, isOpen: false }))}
                className="text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-zinc-400">
              Ghi chú này chỉ Admin và BQT xem được, dùng để lưu vết quá trình kiểm tra lịch sử đấu/sảnh chờ game.
            </p>

            <textarea
              rows={4}
              value={noteModal.note}
              onChange={(e) => setNoteModal((prev) => ({ ...prev, note: e.target.value }))}
              placeholder="Nhập ghi chú nội bộ (VD: Đã check Riot API, khách đã gửi lại mật khẩu mới cho Booster...)"
              className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-xs text-white placeholder-zinc-500 focus:border-amber-500 focus:outline-none transition-colors resize-none"
            />

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                disabled={noteModal.submitting}
                onClick={() => setNoteModal((prev) => ({ ...prev, isOpen: false }))}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors cursor-pointer"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                disabled={noteModal.submitting}
                onClick={handleSaveNote}
                className="flex items-center gap-2 px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-extrabold text-xs transition-all shadow-lg shadow-amber-500/20 disabled:opacity-50 cursor-pointer"
              >
                {noteModal.submitting ? (
                  <Loader2 className="w-4 h-4 animate-spin text-black" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 text-black" />
                )}
                <span>Lưu ghi chú</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL 3: XÁC NHẬN PHÁN QUYẾT ================= */}
      {resolveModal.isOpen && resolveModal.dispute && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150"
          onClick={() => {
            if (!resolveModal.submitting) setResolveModal((prev) => ({ ...prev, isOpen: false }));
          }}
        >
          <div
            className="bg-zinc-900 border border-zinc-700 rounded-2xl w-full max-w-lg p-5 sm:p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-zinc-800">
              <div className="flex items-center gap-2 text-white font-bold text-base">
                <ShieldCheck className="w-5 h-5 text-amber-400" />
                <span>Xác nhận phán quyết tranh chấp</span>
              </div>
              <button
                type="button"
                onClick={() => setResolveModal((prev) => ({ ...prev, isOpen: false }))}
                className="text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {(() => {
              const d = resolveModal.dispute;
              const isFullPay = isFullPaymentOrder(d);
              const { hasStartedWork } = getDisputeProgressInfo(d);
              const amountPaid = isFullPay
                ? d.pricing?.total_amount || d.pricing?.deposit_amount || 0
                : d.pricing?.deposit_amount || d.pricing?.total_amount || 0;
              const explicitFeePct =
                typeof d.pricing?.platform_fee_percent === 'number'
                  ? d.pricing.platform_fee_percent
                  : typeof d.snapshot?.platformFeePercent === 'number'
                  ? d.snapshot.platformFeePercent
                  : null;
              const explicitFeeAmt =
                d.pricing?.platform_fee !== undefined && d.pricing?.platform_fee !== null
                  ? Number(d.pricing.platform_fee)
                  : d.pricing?.service_fee !== undefined && d.pricing?.service_fee !== null
                  ? Number(d.pricing.service_fee)
                  : null;
              const feeBase = Number(d.pricing?.service_amount || d.pricing?.base_price || amountPaid || 0);
              const platformFee =
                explicitFeeAmt !== null
                  ? Math.max(0, explicitFeeAmt)
                  : explicitFeePct !== null
                  ? Math.round(feeBase * (explicitFeePct / 100))
                  : 0;
              const safeBoosterPayout = Math.min(
                d.pricing?.booster_earnings || amountPaid - platformFee,
                Math.max(0, amountPaid - platformFee)
              );

              if (resolveModal.decision === 'REFUND_CUSTOMER') {
                return (
                  <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs space-y-2 text-rose-200">
                    <div className="font-bold text-rose-300 text-sm flex items-center gap-2">
                      <XCircle className="w-4 h-4 text-rose-400" />
                      Quyết định: Hoàn trả 100% {isFullPay ? 'tiền thanh toán' : 'tiền cọc'} cho Khách hàng
                    </div>
                    <p className="text-zinc-300 leading-relaxed">
                      Hệ thống sẽ hoàn trả{' '}
                      <strong className="text-emerald-400 font-mono text-sm">
                        +{amountPaid.toLocaleString('vi-VN')} đ
                      </strong>{' '}
                      vào số dư ví của khách hàng. Đơn hàng sẽ đóng ở trạng thái <code>REFUNDED</code>.
                    </p>
                  </div>
                );
              }

              if (resolveModal.decision === 'PAY_BOOSTER') {
                return (
                  <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs space-y-2 text-emerald-200">
                    <div className="font-bold text-emerald-300 text-sm flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      Quyết định: Giải ngân tiền công cho Booster
                    </div>
                    <p className="text-zinc-300 leading-relaxed">
                      Sàn giữ lại phí quản lý sàn{' '}
                      <strong className="text-amber-400">{platformFee.toLocaleString('vi-VN')} đ</strong>, giải
                      ngân{' '}
                      <strong className="text-emerald-400 font-mono text-sm">
                        +{safeBoosterPayout.toLocaleString('vi-VN')} đ
                      </strong>{' '}
                      vào ví của Booster. Đơn hàng chuyển sang <code>COMPLETED</code>.
                    </p>
                  </div>
                );
              }

              if (resolveModal.decision === 'REJECT_DISPUTE_REQUIRE_ACTION') {
                return (
                  <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs space-y-2 text-amber-200">
                    <div className="font-bold text-amber-300 text-sm flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-amber-400" />
                      Quyết định: Bác bỏ khiếu nại (Xác nhận Booster đúng)
                    </div>
                    <p className="text-zinc-300 leading-relaxed">
                      Admin xác nhận bằng chứng sảnh chờ từ Booster là chính xác. Đơn hàng sẽ chuyển về lại trạng thái{' '}
                      <code className="text-amber-300 font-bold">RANK_MISMATCH</code> để Khách hàng tiếp tục xử lý.
                    </p>
                  </div>
                );
              }

              return (
                <div className="p-4 rounded-xl bg-blue-500/10 border border-blue-500/30 text-xs space-y-2 text-blue-200">
                  <div className="font-bold text-blue-300 text-sm flex items-center gap-2">
                    <Play className="w-4 h-4 text-blue-400" />
                    Quyết định: {hasStartedWork ? 'Giải tỏa tranh chấp & Tiếp tục cày' : 'Mở lại đơn hàng'}
                  </div>
                  <p className="text-zinc-300 leading-relaxed">
                    Tranh chấp được giải tỏa. Đơn hàng sẽ khôi phục về trạng thái{' '}
                    <code>{hasStartedWork ? 'IN_PROGRESS' : 'APPROVED'}</code> để Booster tiếp tục thực hiện nhiệm vụ.
                  </p>
                </div>
              );
            })()}

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                disabled={resolveModal.submitting}
                onClick={() => setResolveModal((prev) => ({ ...prev, isOpen: false }))}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors cursor-pointer"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                disabled={resolveModal.submitting}
                onClick={handleExecuteResolve}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-extrabold text-xs transition-all shadow-lg shadow-amber-500/20 disabled:opacity-50 cursor-pointer"
              >
                {resolveModal.submitting ? (
                  <Loader2 className="w-4 h-4 animate-spin text-black" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 text-black" />
                )}
                <span>Xác nhận thực hiện</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Lightbox phóng to ảnh sảnh chờ */}
      <ImageLightbox
        isOpen={Boolean(lightboxImage)}
        src={lightboxImage || ''}
        alt="Bằng chứng từ Booster"
        title="Bằng chứng sảnh chờ game từ Booster"
        onClose={() => setLightboxImage(null)}
      />
    </div>
  );
}
