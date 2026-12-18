'use client';

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import Image from 'next/image';
import {
  Check,
  X,
  Eye,
  ShieldAlert,
  Calendar,
  User as UserIcon,
  Search,
  Trophy,
  FileText,
  Receipt,
  ExternalLink,
  Copy,
  Download,
  ShieldCheck,
  CheckCircle2,
  DollarSign,
  Clock,
  AlertTriangle,
  Gamepad2,
  Phone,
  ZoomIn,
  Landmark,
} from 'lucide-react';
import { toast } from 'sonner';
import BarLoader from '@/components/ui/BarLoader';
import ImageLightbox from '@/components/ui/ImageLightbox';
import ConfirmModal from '@/components/ui/confirm-modal';
import AdminModalShell from './AdminModalShell';
import {
  BoosterApplication,
  formatSafeDate,
  formatVnd,
  getApplicationFeeAmount,
  getAuthHeaders,
  getGameDisplayName,
  getGameShortLabel,
  getTrackerLabel,
  isApplicationPaid,
  isSafeHttpUrl,
  isSafeImageSrc,
  normalizeContractProxyUrl,
} from '../types';

interface ApplicationsTabProps {
  refreshNonce: number;
  onCountsChange?: (counts: { pendingApps?: number; activeBoosters?: number }) => void;
}

export default function ApplicationsTab({
  refreshNonce,
  onCountsChange,
}: ApplicationsTabProps) {
  const [apps, setApps] = useState<BoosterApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
  const [gameFilter, setGameFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [totalRegistrationRevenue, setTotalRegistrationRevenue] = useState<number>(0);

  const [selectedApp, setSelectedApp] = useState<BoosterApplication | null>(null);
  const [adminNote, setAdminNote] = useState('');
  const [viewContract, setViewContract] = useState<{ url: string; fileName: string; applicantName: string } | null>(null);
  const [lightboxImage, setLightboxImage] = useState<{ src: string; title: string; subtitle?: string } | null>(null);
  const [confirmModal, setConfirmModal] = useState<{
    id: string;
    status: 'approved' | 'rejected';
    name: string;
  } | null>(null);

  const requestSeqRef = useRef(0);

  const loadApplications = useCallback(async () => {
    const seq = ++requestSeqRef.current;
    setLoading(true);
    try {
      const res = await fetch('/api/admin/boosters/applications', {
        headers: getAuthHeaders(),
        credentials: 'include',
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || 'Lỗi tải danh sách đơn ứng tuyển');
      }
      const data = await res.json();
      if (seq !== requestSeqRef.current) return;
      const list: BoosterApplication[] = Array.isArray(data.applications) ? data.applications : [];
      setApps(list);

      if (typeof data.totalRegistrationRevenue === 'number') {
        setTotalRegistrationRevenue(data.totalRegistrationRevenue);
      } else {
        const rev = list
          .filter((a) => isApplicationPaid(a))
          .reduce((sum, a) => sum + getApplicationFeeAmount(a), 0);
        setTotalRegistrationRevenue(rev);
      }

      onCountsChange?.({
        pendingApps: list.filter((a) => a.status === 'pending').length,
        ...(typeof data.activeBoostersCount === 'number'
          ? { activeBoosters: data.activeBoostersCount }
          : {}),
      });
    } catch (err: any) {
      if (seq !== requestSeqRef.current) return;
      toast.error(err?.message || 'Lỗi tải danh sách đơn ứng tuyển');
    } finally {
      if (seq === requestSeqRef.current) {
        setLoading(false);
      }
    }
  }, [onCountsChange]);

  useEffect(() => {
    loadApplications();
  }, [loadApplications, refreshNonce]);

  const handleCopyText = async (value: string, label: string) => {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      toast.success(`Đã sao chép ${label}!`);
    } catch {
      toast.error('Không thể sao chép trên trình duyệt này');
    }
  };

  const handleOpenDetail = (app: BoosterApplication) => {
    setSelectedApp(app);
    setAdminNote(app.note || '');
  };

  const handleCloseDetail = () => {
    setSelectedApp(null);
    setAdminNote('');
  };

  const handleDownloadContract = async (url: string, suggestedName?: string) => {
    if (!isSafeHttpUrl(url)) {
      toast.error('Đường dẫn hợp đồng không hợp lệ');
      return;
    }
    try {
      toast.info('Đang xử lý tải xuống file PDF...');
      const proxyUrl = normalizeContractProxyUrl(url);
      const res = await fetch(proxyUrl);
      if (!res.ok) throw new Error('Không thể tải file từ máy chủ');
      const blob = await res.blob();
      const pdfBlob = new Blob([blob], { type: 'application/pdf' });
      const blobUrl = window.URL.createObjectURL(pdfBlob);
      const link = document.createElement('a');
      link.href = blobUrl;
      let safeName = (suggestedName || 'Hop_Dong_Booster.pdf')
        .trim()
        .replace(/[/\\?%*:|"<>]/g, '_');
      if (!safeName.toLowerCase().endsWith('.pdf')) {
        safeName += '.pdf';
      }
      link.download = safeName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(blobUrl);
      toast.success(`Đã tải xuống: ${safeName}`);
    } catch {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
  };

  const executeStatusUpdate = async (id: string, status: 'approved' | 'rejected', note?: string) => {
    setProcessingId(id);
    try {
      const res = await fetch(`/api/admin/boosters/${id}`, {
        method: 'PATCH',
        headers: getAuthHeaders(),
        credentials: 'include',
        body: JSON.stringify({ status, note: note?.trim() || undefined }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || 'Lỗi cập nhật trạng thái đơn');
      }

      toast.success(
        status === 'approved'
          ? 'Đã duyệt đơn và cấp quyền Booster thành công!'
          : 'Đã từ chối đơn ứng tuyển.',
      );

      setConfirmModal(null);
      if (selectedApp?._id === id) {
        setSelectedApp((prev) => (prev ? { ...prev, status, note: note?.trim() } : null));
      }
      await loadApplications();
    } catch (err: any) {
      toast.error(err?.message || 'Lỗi cập nhật trạng thái');
      setConfirmModal(null);
    } finally {
      setProcessingId(null);
    }
  };

  const stats = useMemo(() => {
    const paidCount = apps.filter((a) => isApplicationPaid(a)).length;
    const pendingCount = apps.filter((a) => a.status === 'pending').length;
    const approvedCount = apps.filter((a) => a.status === 'approved').length;
    const rejectedCount = apps.filter((a) => a.status === 'rejected').length;
    return { paidCount, pendingCount, approvedCount, rejectedCount };
  }, [apps]);

  const availableGames = useMemo(() => {
    const set = new Set<string>();
    apps.forEach((a) => {
      if (a.primaryGame) set.add(a.primaryGame.toUpperCase());
    });
    return Array.from(set);
  }, [apps]);

  const filteredApps = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return apps.filter((app) => {
      if (statusFilter !== 'all' && app.status !== statusFilter) return false;
      if (gameFilter !== 'ALL' && (app.primaryGame || '').toUpperCase() !== gameFilter) {
        return false;
      }
      if (q) {
        const haystack = [
          app.fullName,
          app.userId?.username,
          app.userId?.email,
          app.phoneNumber,
          app.discordTag,
          app.primaryGame,
          app.customGameName,
          app.currentRank,
          app.highestRank,
          app.paymentCode,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [apps, statusFilter, gameFilter, searchQuery]);

  const renderPaymentBadge = (app: BoosterApplication) => {
    const fee = getApplicationFeeAmount(app);
    if (isApplicationPaid(app)) {
      if (fee > 0) {
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 whitespace-nowrap shrink-0">
            <CheckCircle2 className="w-3 h-3 text-emerald-400 shrink-0" />
            <span>Đã khớp · {formatVnd(fee)}</span>
          </span>
        );
      }
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-cyan-500/15 border border-cyan-500/35 text-cyan-300 whitespace-nowrap shrink-0">
          <CheckCircle2 className="w-3 h-3 text-cyan-400 shrink-0" />
          <span>Miễn phí (0 đ)</span>
        </span>
      );
    }

    if (app.paymentStatus === 'UNDERPAID') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-500/15 border border-rose-500/35 text-rose-300 whitespace-nowrap shrink-0">
          <AlertTriangle className="w-3 h-3 text-rose-400 shrink-0" />
          <span>Thiếu ({formatVnd(app.paidAmount || 0)}/{formatVnd(app.depositAmount || 50000)})</span>
        </span>
      );
    }

    if (app.billImageUrl) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/15 border border-amber-500/35 text-amber-300 whitespace-nowrap shrink-0">
          <AlertTriangle className="w-3 h-3 text-amber-400 shrink-0" />
          <span>Chưa khớp SePay (Có bill)</span>
        </span>
      );
    }

    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-zinc-800/90 border border-zinc-700 text-zinc-400 whitespace-nowrap shrink-0">
        <Clock className="w-3 h-3 text-zinc-500 shrink-0" />
        <span>Chưa nộp phí</span>
      </span>
    );
  };

  if (loading) return <BarLoader className="py-16" label="Đang tải danh sách đơn đăng ký..." />;

  return (
    <div className="space-y-4 sm:space-y-5 animate-in fade-in duration-200">
      {/* 3 Metric Cards: 2-col on mobile (Revenue spans 2), 3-col on lg+ */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-3.5">
        <div className="col-span-2 lg:col-span-1 p-3.5 sm:p-4 rounded-2xl bg-gradient-to-br from-emerald-950/50 via-zinc-900/90 to-zinc-900/70 border border-emerald-500/30 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider flex items-center gap-1.5">
              <DollarSign className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span className="truncate">Doanh thu đăng ký</span>
            </div>
            <div className="text-xl sm:text-2xl font-black text-emerald-400 mt-1 tabular-nums whitespace-nowrap">
              {formatVnd(totalRegistrationRevenue)}
            </div>
            <div className="text-[11px] text-zinc-500 mt-0.5 truncate">
              Phí kích hoạt từ đơn đã thanh toán
            </div>
          </div>
          <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
        </div>

        <div className="p-3.5 sm:p-4 rounded-2xl bg-zinc-900/70 border border-zinc-800 flex items-center justify-between gap-2.5">
          <div className="min-w-0">
            <div className="text-[10px] sm:text-[11px] font-bold text-zinc-400 uppercase tracking-wider flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
              <span className="truncate">Đã nộp phí</span>
            </div>
            <div className="text-lg sm:text-2xl font-black text-white mt-1 tabular-nums whitespace-nowrap">
              {stats.paidCount}
              <span className="text-xs text-zinc-500 font-medium ml-1">/ {apps.length}</span>
            </div>
            <div className="text-[11px] text-zinc-500 mt-0.5 truncate">Đủ điều kiện duyệt</div>
          </div>
          <div className="hidden sm:flex w-10 h-10 rounded-2xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 items-center justify-center shrink-0">
            <Receipt className="w-5 h-5" />
          </div>
        </div>

        <button
          type="button"
          onClick={() => setStatusFilter(statusFilter === 'pending' ? 'all' : 'pending')}
          className={`text-left p-3.5 sm:p-4 rounded-2xl border flex items-center justify-between gap-2.5 transition-all cursor-pointer ${
            statusFilter === 'pending'
              ? 'bg-amber-500/10 border-amber-500/50'
              : 'bg-zinc-900/70 border-zinc-800 hover:border-amber-500/30'
          }`}
        >
          <div className="min-w-0">
            <div className="text-[10px] sm:text-[11px] font-bold text-zinc-400 uppercase tracking-wider flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span className="truncate">Chờ phê duyệt</span>
            </div>
            <div className="text-lg sm:text-2xl font-black text-amber-400 mt-1 tabular-nums whitespace-nowrap">
              {stats.pendingCount}
              <span className="text-xs text-zinc-500 font-medium ml-1">đơn</span>
            </div>
            <div className="text-[11px] text-zinc-500 mt-0.5 truncate">
              {statusFilter === 'pending' ? 'Đang lọc đơn chờ' : 'Bấm để lọc nhanh'}
            </div>
          </div>
          <div className="hidden sm:flex w-10 h-10 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-400 items-center justify-center shrink-0">
            <ShieldAlert className="w-5 h-5" />
          </div>
        </button>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="bg-zinc-900/50 border border-zinc-800/90 rounded-2xl p-3 sm:p-3.5 flex flex-col lg:flex-row gap-3 lg:items-center lg:justify-between">
        {/* Status Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {(
            [
              {
                key: 'all',
                label: 'Tất cả',
                count: apps.length,
                activeClass: 'bg-cyan-500/15 border-cyan-500/60 text-cyan-300',
              },
              {
                key: 'pending',
                label: 'Chờ duyệt',
                count: stats.pendingCount,
                activeClass: 'bg-amber-500/15 border-amber-500/60 text-amber-300',
              },
              {
                key: 'approved',
                label: 'Đã duyệt',
                count: stats.approvedCount,
                activeClass: 'bg-emerald-500/15 border-emerald-500/60 text-emerald-300',
              },
              {
                key: 'rejected',
                label: 'Từ chối',
                count: stats.rejectedCount,
                activeClass: 'bg-rose-500/15 border-rose-500/60 text-rose-300',
              },
            ] as const
          ).map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setStatusFilter(item.key)}
              className={`min-h-[38px] px-3 py-1.5 text-xs font-bold rounded-xl border transition-all whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 ${
                statusFilter === item.key
                  ? item.activeClass
                  : 'bg-zinc-950/80 border-zinc-800 text-zinc-400 hover:text-white hover:border-zinc-700'
              }`}
            >
              <span>{item.label}</span>
              <span className="text-[11px] opacity-80 tabular-nums">({item.count})</span>
            </button>
          ))}
        </div>

        {/* Game Filter + Search */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full lg:w-auto">
          {availableGames.length > 1 && (
            <select
              value={gameFilter}
              onChange={(e) => setGameFilter(e.target.value)}
              aria-label="Lọc theo tựa game"
              className="min-h-[40px] bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-base sm:text-xs font-semibold text-zinc-200 focus:border-cyan-500 outline-none shrink-0"
            >
              <option value="ALL">Tất cả tựa game</option>
              {availableGames.map((code) => (
                <option key={code} value={code}>
                  {getGameShortLabel(code)}
                </option>
              ))}
            </select>
          )}

          <div className="relative flex-1 lg:w-64">
            <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Tìm tên, @user, SĐT, rank..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full min-h-[40px] bg-zinc-950 border border-zinc-800 rounded-xl pl-9 pr-9 py-2 text-base sm:text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-cyan-500/60"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Xóa tìm kiếm"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-zinc-500 hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Empty State */}
      {filteredApps.length === 0 ? (
        <div className="text-center py-14 px-4 bg-zinc-900/40 rounded-2xl border border-zinc-800/80 space-y-2">
          <div className="w-11 h-11 rounded-2xl bg-zinc-800/80 text-zinc-400 flex items-center justify-center mx-auto">
            <FileText className="w-5 h-5" />
          </div>
          <p className="text-sm font-bold text-zinc-300">Không tìm thấy đơn đăng ký nào</p>
          <p className="text-xs text-zinc-500">
            Thử đổi bộ lọc trạng thái, tựa game hoặc từ khóa tìm kiếm.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredApps.map((app) => {
            const isPaid = isApplicationPaid(app);
            const hasBillWarning = !isPaid && (Boolean(app.billImageUrl) || app.paymentStatus === 'UNDERPAID');
            const trackerIsUrl = isSafeHttpUrl(app.opggLink);
            const hasRankImg = isSafeImageSrc(app.rankImageUrl);
            const hasBillImg = isSafeImageSrc(app.billImageUrl);
            const hasContract = isSafeHttpUrl(app.contractUrl);

            return (
              <div
                key={app._id}
                className="bg-zinc-900/65 border border-zinc-800/90 hover:border-zinc-700 rounded-2xl p-3.5 sm:p-5 transition-colors space-y-3"
              >
                {/* Top Badges Row */}
                <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-black uppercase tracking-wide whitespace-nowrap shrink-0 ${
                      app.status === 'pending'
                        ? 'bg-amber-500/15 border border-amber-500/35 text-amber-300'
                        : app.status === 'approved'
                          ? 'bg-emerald-500/15 border border-emerald-500/35 text-emerald-400'
                          : 'bg-rose-500/15 border border-rose-500/35 text-rose-400'
                    }`}
                  >
                    {app.status === 'pending'
                      ? 'Chờ duyệt'
                      : app.status === 'approved'
                        ? 'Đã duyệt'
                        : 'Từ chối'}
                  </span>

                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-500/15 border border-blue-500/30 text-blue-300 whitespace-nowrap shrink-0">
                    <Gamepad2 className="w-3 h-3 shrink-0" />
                    <span>{getGameShortLabel(app.primaryGame, app.customGameName)}</span>
                  </span>

                  {renderPaymentBadge(app)}

                  <span className="text-zinc-500 text-[11px] flex items-center gap-1 font-mono whitespace-nowrap shrink-0 sm:ml-auto">
                    <Calendar className="w-3 h-3 shrink-0" />
                    {formatSafeDate(app.createdAt, 'dd/MM/yyyy')}
                  </span>
                </div>

                {/* Main Row: Info on Left, Actions on Right (lg+) */}
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5">
                  <div className="min-w-0 flex-1 space-y-2.5">
                    {/* Applicant Identity */}
                    <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
                      <h3 className="text-base sm:text-lg font-extrabold text-white leading-snug">
                        {app.fullName}
                      </h3>
                      {app.userId?.username && (
                        <span className="text-xs text-zinc-400 font-mono">
                          @{app.userId.username}
                        </span>
                      )}
                      {app.phoneNumber && (
                        <span className="text-xs text-zinc-400 font-mono inline-flex items-center gap-1">
                          <Phone className="w-3 h-3 text-zinc-500 shrink-0" />
                          {app.phoneNumber}
                        </span>
                      )}
                    </div>

                    {/* Concise Reconciliation Callout ONLY for warning states */}
                    {hasBillWarning && (
                      <div className="flex items-start gap-2 px-3 py-2 rounded-xl bg-amber-500/10 border border-amber-500/25 text-xs text-amber-200 leading-relaxed">
                        <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                        <span>
                          {app.paymentStatus === 'UNDERPAID'
                            ? `Ứng viên mới chuyển ${formatVnd(app.paidAmount || 0)} / ${formatVnd(app.depositAmount || 50000)}. Cần kiểm tra lại trước khi duyệt.`
                            : 'Chưa ghi nhận biến động số dư tự động qua SePay — cần đối soát sao kê ngân hàng với ảnh Bill.'}
                        </span>
                      </div>
                    )}

                    {/* Rank + Interactive Proof Chips */}
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-zinc-950 border border-zinc-800 text-cyan-300 font-bold whitespace-nowrap">
                        <Trophy className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                        <span>Rank: {app.currentRank || 'N/A'}</span>
                      </span>

                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-zinc-950 border border-zinc-800 text-violet-300 font-bold whitespace-nowrap">
                        <span>Peak: {app.highestRank || 'N/A'}</span>
                      </span>

                      {app.opggLink &&
                        (trackerIsUrl ? (
                          <a
                            href={app.opggLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/25 text-blue-300 font-semibold transition-colors whitespace-nowrap"
                          >
                            <span>{getTrackerLabel(app.primaryGame)}</span>
                            <ExternalLink className="w-3 h-3 shrink-0" />
                          </a>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleCopyText(app.opggLink, getTrackerLabel(app.primaryGame))}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/25 text-blue-300 font-semibold transition-colors cursor-pointer whitespace-nowrap"
                          >
                            <Copy className="w-3 h-3 shrink-0" />
                            <span className="max-w-[160px] truncate">{app.opggLink}</span>
                          </button>
                        ))}

                      {hasRankImg && (
                        <button
                          type="button"
                          onClick={() =>
                            setLightboxImage({
                              src: app.rankImageUrl,
                              title: `Ảnh Rank — ${app.fullName}`,
                              subtitle: `${getGameShortLabel(app.primaryGame, app.customGameName)} · ${app.currentRank} (Peak: ${app.highestRank})`,
                            })
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-500/10 hover:bg-sky-500/20 border border-sky-500/25 text-sky-300 font-semibold transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <Eye className="w-3 h-3 shrink-0" />
                          <span>Ảnh Rank</span>
                        </button>
                      )}

                      {hasBillImg && app.billImageUrl && (
                        <button
                          type="button"
                          onClick={() =>
                            setLightboxImage({
                              src: app.billImageUrl!,
                              title: `Ảnh Bill Chuyển Khoản — ${app.fullName}`,
                              subtitle: app.paymentCode ? `Mã GD: ${app.paymentCode}` : undefined,
                            })
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/25 text-emerald-300 font-semibold transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <Receipt className="w-3 h-3 shrink-0" />
                          <span>Bill CK</span>
                        </button>
                      )}

                      {hasContract && app.contractUrl && (
                        <button
                          type="button"
                          onClick={() =>
                            setViewContract({
                              url: app.contractUrl!,
                              applicantName: app.fullName,
                              fileName: `Hop_Dong_Booster_${app.fullName || app.agreementSigned_name || 'LEORANK'}.pdf`,
                            })
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/25 text-amber-300 font-semibold transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <FileText className="w-3 h-3 shrink-0" />
                          <span>Hợp đồng PDF</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Action Buttons: zero dead space when already processed */}
                  <div className="pt-2.5 lg:pt-0 border-t lg:border-t-0 border-zinc-800/80 shrink-0">
                    {app.status === 'pending' ? (
                      <div className="grid grid-cols-3 lg:flex items-center gap-1.5 sm:gap-2">
                        <button
                          type="button"
                          onClick={() => handleOpenDetail(app)}
                          className="min-h-[42px] px-2 sm:px-3.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-100 border border-zinc-700 transition-colors flex items-center justify-center gap-1 sm:gap-1.5 text-xs font-bold whitespace-nowrap cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                          <span>Chi tiết</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmModal({ id: app._id, status: 'rejected', name: app.fullName })
                          }
                          disabled={Boolean(processingId)}
                          className="min-h-[42px] px-2 sm:px-3.5 rounded-xl bg-rose-500/10 text-rose-300 hover:bg-rose-600 hover:text-white transition-colors flex items-center justify-center gap-1 sm:gap-1.5 text-xs font-bold border border-rose-500/30 disabled:opacity-50 whitespace-nowrap cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                          <span>Từ chối</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmModal({ id: app._id, status: 'approved', name: app.fullName })
                          }
                          disabled={Boolean(processingId)}
                          className="min-h-[42px] px-2 sm:px-4 rounded-xl bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500 hover:text-black transition-colors flex items-center justify-center gap-1 sm:gap-1.5 text-xs font-extrabold border border-emerald-500/35 disabled:opacity-50 whitespace-nowrap cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                          <span>Duyệt</span>
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleOpenDetail(app)}
                        className="w-full lg:w-auto min-h-[42px] px-4 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-100 border border-zinc-700 transition-colors flex items-center justify-center gap-1.5 text-xs font-bold whitespace-nowrap cursor-pointer"
                      >
                        <Eye className="w-4 h-4 shrink-0" />
                        <span>Xem hồ sơ</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* DETAIL MODAL */}
      <AdminModalShell
        isOpen={Boolean(selectedApp)}
        onClose={handleCloseDetail}
        size="3xl"
        busy={Boolean(processingId)}
        disableEscape={Boolean(viewContract || lightboxImage || confirmModal)}
        title={selectedApp ? `Hồ sơ: ${selectedApp.fullName}` : ''}
        subtitle={
          selectedApp
            ? `@${selectedApp.userId?.username || 'N/A'} · Ngày gửi: ${formatSafeDate(selectedApp.createdAt, 'dd/MM/yyyy HH:mm')}`
            : undefined
        }
        icon={
          <div className="w-10 h-10 rounded-2xl bg-cyan-500/10 border border-cyan-500/25 text-cyan-400 flex items-center justify-center">
            <UserIcon className="w-5 h-5" />
          </div>
        }
        footer={
          selectedApp ? (
            <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2">
              <button
                type="button"
                onClick={handleCloseDetail}
                className="min-h-[42px] px-4 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 text-xs font-bold transition-colors cursor-pointer"
              >
                Đóng
              </button>
              {selectedApp.status === 'pending' && (
                <>
                  <button
                    type="button"
                    disabled={Boolean(processingId)}
                    onClick={() =>
                      setConfirmModal({
                        id: selectedApp._id,
                        status: 'rejected',
                        name: selectedApp.fullName,
                      })
                    }
                    className="min-h-[42px] px-4 rounded-xl bg-rose-500/15 text-rose-300 hover:bg-rose-600 hover:text-white font-bold text-xs border border-rose-500/35 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    Từ chối đơn
                  </button>
                  <button
                    type="button"
                    disabled={Boolean(processingId)}
                    onClick={() =>
                      setConfirmModal({
                        id: selectedApp._id,
                        status: 'approved',
                        name: selectedApp.fullName,
                      })
                    }
                    className="min-h-[42px] px-5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-black text-xs shadow-lg shadow-emerald-500/20 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    Duyệt &amp; Kích Hoạt Booster
                  </button>
                </>
              )}
            </div>
          ) : undefined
        }
      >
        {selectedApp && (
          <div className="space-y-5">
            {/* 1. Game & Rank */}
            <section className="space-y-2.5">
              <h3 className="text-xs font-black text-amber-400 uppercase tracking-wider flex items-center gap-2">
                <Trophy className="w-4 h-4 shrink-0" />
                <span>1. Kỹ năng &amp; Tựa game đăng ký</span>
              </h3>
              <div className="bg-zinc-900/70 p-3.5 sm:p-4 rounded-2xl border border-zinc-800 grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div className="min-w-0">
                  <span className="block text-[11px] text-zinc-500 mb-0.5">Tựa game chính</span>
                  <span className="font-bold text-cyan-300 text-sm break-words">
                    {getGameDisplayName(selectedApp.primaryGame, selectedApp.customGameName)}
                  </span>
                </div>
                <div className="min-w-0">
                  <span className="block text-[11px] text-zinc-500 mb-0.5">Rank hiện tại</span>
                  <span className="font-bold text-white text-sm">{selectedApp.currentRank || 'N/A'}</span>
                </div>
                <div className="min-w-0">
                  <span className="block text-[11px] text-zinc-500 mb-0.5">Rank cao nhất (Peak)</span>
                  <span className="font-bold text-violet-300 text-sm">
                    {selectedApp.highestRank || 'N/A'}
                  </span>
                </div>

                <div className="sm:col-span-3 space-y-1">
                  <span className="block text-[11px] text-zinc-500">
                    {getTrackerLabel(selectedApp.primaryGame)}
                  </span>
                  <div className="flex items-center gap-2">
                    <div className="font-mono text-xs sm:text-sm text-zinc-200 bg-zinc-950 px-3 py-2 rounded-xl border border-zinc-800 truncate flex-1 min-w-0">
                      {selectedApp.opggLink || 'Chưa cung cấp'}
                    </div>
                    {selectedApp.opggLink && (
                      <button
                        type="button"
                        onClick={() => handleCopyText(selectedApp.opggLink, 'link / ID tra cứu')}
                        className="w-10 h-10 rounded-xl bg-zinc-950 border border-zinc-800 hover:bg-zinc-800 text-zinc-300 hover:text-white flex items-center justify-center shrink-0 cursor-pointer"
                        title="Sao chép"
                      >
                        <Copy className="w-4 h-4" />
                      </button>
                    )}
                    {isSafeHttpUrl(selectedApp.opggLink) && (
                      <a
                        href={selectedApp.opggLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-10 h-10 rounded-xl bg-blue-600/20 border border-blue-500/30 hover:bg-blue-600/30 text-blue-400 flex items-center justify-center shrink-0"
                        title="Mở link đối soát"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </a>
                    )}
                  </div>
                </div>

                {selectedApp.agreementSigned_at && (
                  <div className="sm:col-span-3 text-xs text-zinc-400 pt-2.5 border-t border-zinc-800/80 flex flex-wrap items-center justify-between gap-2">
                    <span>
                      Ký điện tử:{' '}
                      <strong className="text-zinc-100">
                        {selectedApp.agreementSigned_name || selectedApp.fullName}
                      </strong>
                    </span>
                    <span className="font-mono text-[11px] text-zinc-500 whitespace-nowrap">
                      {formatSafeDate(selectedApp.agreementSigned_at, 'dd/MM/yyyy HH:mm')}
                    </span>
                  </div>
                )}
              </div>
            </section>

            {/* 2. Personal Info */}
            <section className="space-y-2.5">
              <h3 className="text-xs font-black text-cyan-400 uppercase tracking-wider flex items-center gap-2">
                <UserIcon className="w-4 h-4 shrink-0" />
                <span>2. Thông tin định danh</span>
              </h3>
              <div className="bg-zinc-900/70 p-3.5 sm:p-4 rounded-2xl border border-zinc-800 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="flex items-center justify-between gap-2 min-w-0">
                  <div className="min-w-0 flex-1">
                    <span className="block text-[11px] text-zinc-500">Email đăng ký</span>
                    <p className="text-white font-medium text-sm truncate">
                      {selectedApp.userId?.email || 'N/A'}
                    </p>
                  </div>
                  {selectedApp.userId?.email && (
                    <button
                      type="button"
                      onClick={() => handleCopyText(selectedApp.userId!.email!, 'email')}
                      className="w-8 h-8 rounded-lg bg-zinc-950 border border-zinc-800 hover:bg-zinc-800 text-zinc-400 hover:text-white flex items-center justify-center shrink-0 cursor-pointer"
                      title="Sao chép email"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="flex items-center justify-between gap-2 min-w-0">
                  <div className="min-w-0 flex-1">
                    <span className="block text-[11px] text-zinc-500">Số điện thoại</span>
                    <p className="text-white font-mono font-medium text-sm truncate">
                      {selectedApp.phoneNumber || 'N/A'}
                    </p>
                  </div>
                  {selectedApp.phoneNumber && (
                    <button
                      type="button"
                      onClick={() => handleCopyText(selectedApp.phoneNumber, 'số điện thoại')}
                      className="w-8 h-8 rounded-lg bg-zinc-950 border border-zinc-800 hover:bg-zinc-800 text-zinc-400 hover:text-white flex items-center justify-center shrink-0 cursor-pointer"
                      title="Sao chép SĐT"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="flex items-center justify-between gap-2 min-w-0">
                  <div className="min-w-0 flex-1">
                    <span className="block text-[11px] text-zinc-500">Facebook</span>
                    {isSafeHttpUrl(selectedApp.facebookUrl) ? (
                      <a
                        href={selectedApp.facebookUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-400 hover:underline truncate block text-sm"
                      >
                        {selectedApp.facebookUrl}
                      </a>
                    ) : (
                      <p className="text-zinc-300 text-sm truncate">
                        {selectedApp.facebookUrl || 'Chưa cung cấp'}
                      </p>
                    )}
                  </div>
                  {isSafeHttpUrl(selectedApp.facebookUrl) && (
                    <a
                      href={selectedApp.facebookUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-8 h-8 rounded-lg bg-blue-500/10 border border-blue-500/25 text-blue-400 hover:bg-blue-500/20 flex items-center justify-center shrink-0"
                      title="Mở Facebook"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>

                <div className="flex items-center justify-between gap-2 min-w-0">
                  <div className="min-w-0 flex-1">
                    <span className="block text-[11px] text-zinc-500">Discord Tag</span>
                    <p className="text-cyan-300 font-mono font-medium text-sm truncate">
                      {selectedApp.discordTag || 'N/A'}
                    </p>
                  </div>
                  {selectedApp.discordTag && (
                    <button
                      type="button"
                      onClick={() => handleCopyText(selectedApp.discordTag, 'Discord Tag')}
                      className="w-8 h-8 rounded-lg bg-zinc-950 border border-zinc-800 hover:bg-zinc-800 text-zinc-400 hover:text-white flex items-center justify-center shrink-0 cursor-pointer"
                      title="Sao chép Discord"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </section>

            {/* 3. Bank Info */}
            <section className="space-y-2.5">
              <h3 className="text-xs font-black text-cyan-400 uppercase tracking-wider flex items-center gap-2">
                <Landmark className="w-4 h-4 shrink-0" />
                <span>3. Ngân hàng nhận thu nhập</span>
              </h3>
              <div className="bg-zinc-900/70 p-3.5 sm:p-4 rounded-2xl border border-zinc-800 grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div className="min-w-0">
                  <span className="block text-[11px] text-zinc-500">Ngân hàng</span>
                  <span className="font-bold text-white text-sm break-words">
                    {selectedApp.bankName || 'N/A'}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 min-w-0">
                  <div className="min-w-0 flex-1">
                    <span className="block text-[11px] text-zinc-500">Số tài khoản</span>
                    <span className="font-mono font-bold text-emerald-400 text-sm block truncate">
                      {selectedApp.bankAccountNumber || 'N/A'}
                    </span>
                  </div>
                  {selectedApp.bankAccountNumber && (
                    <button
                      type="button"
                      onClick={() => handleCopyText(selectedApp.bankAccountNumber, 'số tài khoản')}
                      className="w-8 h-8 rounded-lg bg-zinc-950 border border-zinc-800 hover:bg-zinc-800 text-zinc-400 hover:text-white flex items-center justify-center shrink-0 cursor-pointer"
                      title="Sao chép STK"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <div className="min-w-0">
                  <span className="block text-[11px] text-zinc-500">Chủ tài khoản</span>
                  <span className="font-bold text-white uppercase text-sm break-words">
                    {selectedApp.bankAccountName || 'N/A'}
                  </span>
                </div>
              </div>
            </section>

            {/* 4. Registration Fee */}
            <section className="space-y-2.5">
              <h3 className="text-xs font-black text-emerald-400 uppercase tracking-wider flex items-center gap-2">
                <DollarSign className="w-4 h-4 shrink-0" />
                <span>4. Phí kích hoạt quyền Booster</span>
              </h3>
              {(() => {
                const fee = getApplicationFeeAmount(selectedApp);
                const paid = isApplicationPaid(selectedApp);
                const isFreeApp = Number(selectedApp.depositAmount ?? 0) === 0 && fee === 0;
                return (
                  <div className="bg-zinc-900/70 p-3.5 sm:p-4 rounded-2xl border border-zinc-800 grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                    <div>
                      <span className="block text-[11px] text-zinc-500 mb-0.5">Số tiền đăng ký</span>
                      <span className="font-bold text-emerald-400 text-sm whitespace-nowrap tabular-nums">
                        {isFreeApp ? '0 đ (Miễn phí)' : formatVnd(fee || selectedApp.depositAmount || 0)}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[11px] text-zinc-500 mb-0.5">Trạng thái</span>
                      <span
                        className={`font-bold text-sm ${
                          isFreeApp || paid ? 'text-emerald-400' : 'text-amber-400'
                        }`}
                      >
                        {isFreeApp
                          ? 'Miễn phí kích hoạt'
                          : paid
                            ? 'Đã khớp tiền tự động'
                            : selectedApp.paymentStatus === 'UNDERPAID'
                              ? 'Chuyển thiếu tiền'
                              : selectedApp.billImageUrl
                                ? 'Chưa khớp (Chỉ có Bill ảnh)'
                                : 'Chưa thanh toán'}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[11px] text-zinc-500 mb-0.5">Ghi nhận</span>
                      <span className="text-zinc-300 text-xs leading-relaxed block">
                        {isFreeApp
                          ? 'Hệ thống đang tắt thu phí đăng ký Booster'
                          : paid
                            ? 'SePay tự động nhận diện biến động số dư'
                            : selectedApp.billImageUrl
                              ? 'Ứng viên tự tải ảnh bill (Cần đối soát sao kê)'
                              : 'Chưa có giao dịch'}
                      </span>
                    </div>
                  </div>
                );
              })()}
            </section>

            {/* 5. Proofs & Contract */}
            <section className="space-y-2.5">
              <h3 className="text-xs font-black text-violet-400 uppercase tracking-wider flex items-center gap-2">
                <FileText className="w-4 h-4 shrink-0" />
                <span>5. Bằng chứng &amp; Hợp đồng điện tử</span>
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {isSafeImageSrc(selectedApp.rankImageUrl) && (
                  <button
                    type="button"
                    onClick={() =>
                      setLightboxImage({
                        src: selectedApp.rankImageUrl,
                        title: `Ảnh Rank — ${selectedApp.fullName}`,
                        subtitle: `${getGameDisplayName(selectedApp.primaryGame, selectedApp.customGameName)} · ${selectedApp.currentRank}`,
                      })
                    }
                    className="group relative aspect-video bg-zinc-900 rounded-2xl overflow-hidden border border-zinc-800 hover:border-cyan-500/50 transition-colors text-left cursor-pointer"
                  >
                    <Image
                      src={selectedApp.rankImageUrl}
                      alt="Ảnh Rank"
                      fill
                      sizes="(max-width: 640px) 100vw, 360px"
                      className="object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent p-2.5 flex items-center justify-between">
                      <span className="text-white text-xs font-bold flex items-center gap-1.5">
                        <Trophy className="w-3.5 h-3.5 text-cyan-400" /> Ảnh Rank
                      </span>
                      <span className="text-[11px] font-semibold text-cyan-300 flex items-center gap-1 bg-black/50 px-2 py-0.5 rounded-full">
                        <ZoomIn className="w-3 h-3" /> Phóng to
                      </span>
                    </div>
                  </button>
                )}

                {isSafeImageSrc(selectedApp.billImageUrl) && selectedApp.billImageUrl && (
                  <button
                    type="button"
                    onClick={() =>
                      setLightboxImage({
                        src: selectedApp.billImageUrl!,
                        title: `Ảnh Bill Chuyển Khoản — ${selectedApp.fullName}`,
                        subtitle: selectedApp.paymentCode ? `Mã GD: ${selectedApp.paymentCode}` : undefined,
                      })
                    }
                    className="group relative aspect-video bg-zinc-900 rounded-2xl overflow-hidden border border-zinc-800 hover:border-emerald-500/50 transition-colors text-left cursor-pointer"
                  >
                    <Image
                      src={selectedApp.billImageUrl}
                      alt="Bill chuyển khoản"
                      fill
                      sizes="(max-width: 640px) 100vw, 360px"
                      className="object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent p-2.5 flex items-center justify-between">
                      <span className="text-emerald-300 text-xs font-bold flex items-center gap-1.5">
                        <Receipt className="w-3.5 h-3.5" /> Bill chuyển khoản
                      </span>
                      <span className="text-[11px] font-semibold text-emerald-300 flex items-center gap-1 bg-black/50 px-2 py-0.5 rounded-full">
                        <ZoomIn className="w-3 h-3" /> Phóng to
                      </span>
                    </div>
                  </button>
                )}

                {isSafeHttpUrl(selectedApp.contractUrl) && selectedApp.contractUrl && (
                  <div className="sm:col-span-2 grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() =>
                        setViewContract({
                          url: selectedApp.contractUrl!,
                          applicantName: selectedApp.fullName,
                          fileName: `Hop_Dong_Booster_${selectedApp.fullName || selectedApp.agreementSigned_name || 'LEORANK'}.pdf`,
                        })
                      }
                      className="min-h-[60px] p-3 bg-zinc-900 hover:bg-zinc-800/80 rounded-2xl border border-zinc-800 hover:border-amber-500/50 transition-colors flex flex-col sm:flex-row items-center justify-center gap-2 text-center cursor-pointer"
                    >
                      <FileText className="w-5 h-5 text-amber-400 shrink-0" />
                      <span className="text-xs font-bold text-zinc-100">Xem Hợp Đồng PDF</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleDownloadContract(
                          selectedApp.contractUrl!,
                          `Hop_Dong_Booster_${selectedApp.fullName || selectedApp.agreementSigned_name || 'LEORANK'}.pdf`,
                        )
                      }
                      className="min-h-[60px] p-3 bg-zinc-900 hover:bg-zinc-800/80 rounded-2xl border border-zinc-800 hover:border-cyan-500/50 transition-colors flex flex-col sm:flex-row items-center justify-center gap-2 text-center cursor-pointer"
                    >
                      <Download className="w-5 h-5 text-cyan-400 shrink-0" />
                      <span className="text-xs font-bold text-zinc-100">Tải File PDF</span>
                    </button>
                  </div>
                )}
              </div>
            </section>

            {/* 6. Admin Note */}
            <section className="space-y-2">
              <label
                htmlFor="admin-app-note"
                className="block text-xs font-black text-zinc-400 uppercase tracking-wider"
              >
                Ghi chú nội bộ (Admin Note)
              </label>
              <textarea
                id="admin-app-note"
                rows={3}
                className="w-full bg-zinc-900 border border-zinc-800 rounded-xl p-3 text-base sm:text-sm text-white placeholder:text-zinc-500 focus:border-cyan-500 outline-none disabled:opacity-60"
                placeholder="Ghi chú nội bộ hoặc lý do từ chối ứng viên này..."
                value={adminNote}
                onChange={(e) => setAdminNote(e.target.value)}
                disabled={selectedApp.status !== 'pending'}
              />
            </section>
          </div>
        )}
      </AdminModalShell>

      {/* CONTRACT PDF MODAL */}
      <AdminModalShell
        isOpen={Boolean(viewContract)}
        onClose={() => setViewContract(null)}
        size="5xl"
        fullHeight
        zIndexClass="z-[95]"
        bodyClassName="p-0 flex flex-col bg-zinc-950"
        title="Bản Khai Hợp Đồng Booster"
        subtitle={viewContract?.applicantName}
        icon={
          <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-400 flex items-center justify-center">
            <FileText className="w-4 h-4" />
          </div>
        }
        headerActions={
          viewContract ? (
            <>
              <button
                type="button"
                onClick={() => window.open(viewContract.url, '_blank', 'noopener,noreferrer')}
                className="min-h-[36px] px-2.5 sm:px-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-200 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
              >
                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden sm:inline">Mở Tab Mới</span>
              </button>
              <button
                type="button"
                onClick={() => handleDownloadContract(viewContract.url, viewContract.fileName)}
                className="min-h-[36px] px-2.5 sm:px-3 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden sm:inline">Tải PDF</span>
              </button>
            </>
          ) : undefined
        }
      >
        {viewContract && (
          <div className="flex-1 flex flex-col min-h-0">
            {/* Mobile / iOS Safari Helper Bar (PDF iframes on iOS only scroll page 1) */}
            <div className="sm:hidden shrink-0 px-3.5 py-2.5 bg-zinc-900/90 border-b border-zinc-800 flex items-center justify-between gap-2 text-[11px] text-zinc-300">
              <span>Trên iOS/Mobile nên mở toàn màn hình để cuộn mượt nhiều trang.</span>
              <button
                type="button"
                onClick={() => window.open(viewContract.url, '_blank', 'noopener,noreferrer')}
                className="px-2.5 py-1.5 rounded-lg bg-cyan-500 text-black font-extrabold whitespace-nowrap shrink-0"
              >
                Mở toàn màn hình
              </button>
            </div>
            <iframe
              src={normalizeContractProxyUrl(viewContract.url)}
              className="w-full flex-1 border-0 bg-zinc-950"
              title="Bản Khai Hợp Đồng PDF"
            />
          </div>
        )}
      </AdminModalShell>

      {/* IMAGE LIGHTBOX FOR RANK / BILL PROOFS */}
      <ImageLightbox
        isOpen={Boolean(lightboxImage)}
        src={lightboxImage?.src || ''}
        title={lightboxImage?.title}
        subtitle={lightboxImage?.subtitle}
        onClose={() => setLightboxImage(null)}
      />

      {/* CONFIRM APPROVE / REJECT MODAL */}
      <ConfirmModal
        isOpen={Boolean(confirmModal)}
        onClose={() => {
          if (!processingId) setConfirmModal(null);
        }}
        onConfirm={() => {
          if (confirmModal) {
            return executeStatusUpdate(confirmModal.id, confirmModal.status, adminNote);
          }
        }}
        isLoading={Boolean(processingId)}
        variant={confirmModal?.status === 'approved' ? 'success' : 'danger'}
        icon={
          confirmModal?.status === 'approved' ? (
            <ShieldCheck className="w-6 h-6" />
          ) : (
            <ShieldAlert className="w-6 h-6" />
          )
        }
        title={
          confirmModal?.status === 'approved'
            ? 'Xác nhận duyệt Booster'
            : 'Xác nhận từ chối đơn đăng ký'
        }
        description={
          confirmModal ? (
            <span>
              Ứng viên: <strong className="text-white">{confirmModal.name}</strong>
            </span>
          ) : undefined
        }
        confirmText={
          confirmModal?.status === 'approved' ? 'Xác nhận duyệt' : 'Xác nhận từ chối'
        }
        cancelText="Hủy"
      >
        <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed bg-zinc-900/70 border border-zinc-800 rounded-xl p-3">
          {confirmModal?.status === 'approved'
            ? 'Tài khoản này sẽ được nâng cấp lên chức danh Booster, được phép truy cập Bàn làm việc Booster và bắt đầu nhận đơn trên sàn.'
            : 'Đơn đăng ký sẽ chuyển sang trạng thái Từ chối. Ứng viên vẫn có thể nộp lại hồ sơ mới nếu đáp ứng đủ điều kiện.'}
        </p>
      </ConfirmModal>
    </div>
  );
}
