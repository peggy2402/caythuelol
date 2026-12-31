// src/app/(dashboard)/booster/jobs/page.tsx
'use client';
import BarLoader from '@/components/ui/BarLoader';

import { useState, useEffect, type ReactNode } from 'react';
import { useLanguage } from '@/lib/i18n';
import { 
  Briefcase, 
  Search, 
  Clock, 
  DollarSign, 
  User, 
  ArrowRight,
  Loader2,
  CheckCircle2,
  XCircle,
  X,
  AlertCircle,
  RefreshCw,
  PlusCircle,
  ArrowRightLeft,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  CalendarClock,
  Target,
  MessageSquare,
  Eye,
  AlertTriangle,
} from 'lucide-react';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import { getGameById } from '@/lib/games';
import GameLogo from '@/components/GameLogo';
import { formatRankDisplayVi } from '@/lib/riotRanks';
import { formatServiceNameVi, formatCoachingTypeVi } from '@/lib/orderStatus';
import { getLaneMeta } from '@/lib/lanes';
import { AOV_TOP_BADGES } from '@/lib/aovTopBadges';
import ImageLightbox from '@/components/ui/ImageLightbox';
import TransferOrderModal from '@/components/orders/TransferOrderModal';
import ChampionOrAgentBadge from '@/components/orders/ChampionOrAgentBadge';
import AutoDispatchPanel from '@/components/booster/AutoDispatchPanel';
import BoosterInactivityBanner from '@/components/booster/BoosterInactivityBanner';

const formatServiceTypeVi = (serviceType?: string, details?: any, gameCode?: string): string => {
  const g = (gameCode || details?.game || '').toUpperCase();
  if (details?.is_matches || serviceType === 'MATCHES') {
    return 'Cày Theo Số Trận Thắng';
  }
  if (details?.is_placements || serviceType === 'PLACEMENTS') {
    return 'Phân Hạng Đầu Mùa';
  }
  if (details?.is_point_boost || details?.calc_mode === 'BY_LP' || details?.segment) {
    if (g.includes('VAL')) return 'Cày Điểm RR';
    if (g === 'AOV' || g.includes('LIENQUAN')) return 'Cày Sao';
    return 'Cày Điểm LP';
  }
  return formatServiceNameVi(serviceType, details);
};
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { getBoosterOrderValue } from '@/lib/orderPricing';

const ADDON_NUMBER_BADGE_STYLES = [
  'bg-gradient-to-br from-blue-500 to-blue-600 text-white shadow-sm shadow-blue-500/35 ring-1 ring-blue-400/40',
  'bg-gradient-to-br from-emerald-500 to-green-600 text-white shadow-sm shadow-emerald-500/35 ring-1 ring-emerald-400/40',
  'bg-gradient-to-br from-amber-500 to-orange-500 text-white shadow-sm shadow-orange-500/35 ring-1 ring-amber-300/40',
  'bg-gradient-to-br from-violet-500 to-purple-600 text-white shadow-sm shadow-violet-500/35 ring-1 ring-violet-400/40',
  'bg-gradient-to-br from-rose-500 to-pink-600 text-white shadow-sm shadow-rose-500/35 ring-1 ring-rose-400/40',
  'bg-gradient-to-br from-cyan-500 to-teal-500 text-white shadow-sm shadow-cyan-500/35 ring-1 ring-cyan-300/40',
];

const REJECTION_REASONS = [
  'Lịch cày / thi đấu cá nhân bị trùng lặp',
  'Bận công việc đột xuất, không đảm bảo hoàn thành đúng hạn',
  'Mục tiêu rank hoặc yêu cầu tướng/đường vượt ngoài sở trường',
  'Máy chủ hoặc kết nối mạng hiện tại không ổn định',
  'Lý do cá nhân khác',
];

interface Job {
  _id: string;
  orderCode?: string;
  status?: string;
  serviceType: string;
  customerId: {
    username: string;
    profile?: { avatar?: string };
  };
  snapshot?: {
    gameCode?: string;
    serviceSlug?: string;
  };
  options?: any;
  details: any;
  pricing: {
    booster_earnings: number;
    total_amount: number;
    service_fee?: number;
    original_price?: number;
    booster_order_value?: number;
  };
  createdAt: string;
}

export default function JobMarketPage() {
  const { t } = useLanguage();
  const router = useRouter();
  const [directJobs, setDirectJobs] = useState<Job[]>([]);
  const [publicJobs, setPublicJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  // Đếm ngược trực tiếp 15 phút cho các đơn chỉ định riêng
  useEffect(() => {
    if (directJobs.length === 0) return;
    const timer = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [directJobs.length]);
  const [seeding, setSeeding] = useState(false);

  // Modal từ chối & chuyển giao đơn chỉ định
  const [rejectModal, setRejectModal] = useState<{
    isOpen: boolean;
    job: Job | null;
    reason: string;
    customReason: string;
  }>({
    isOpen: false,
    job: null,
    reason: REJECTION_REASONS[0],
    customReason: '',
  });

  // Modal xác nhận nhận đơn (Căn giữa màn hình)
  const [acceptModal, setAcceptModal] = useState<{
    isOpen: boolean;
    job: Job | null;
    mode: 'CLAIM' | 'APPROVE';
  }>({
    isOpen: false,
    job: null,
    mode: 'CLAIM',
  });
  const [quoteAmountInput, setQuoteAmountInput] = useState('');
  const [proposeBadgeSwitch, setProposeBadgeSwitch] = useState(false);
  const [proposedBadgeId, setProposedBadgeId] = useState('');
  const [quoteNoteInput, setQuoteNoteInput] = useState('');
  const [lightboxProofUrl, setLightboxProofUrl] = useState<string | null>(null);
  const [isRequestingRevision, setIsRequestingRevision] = useState(false);
  const [revisionReasonInput, setRevisionReasonInput] = useState('');
  const [submittingRevision, setSubmittingRevision] = useState(false);
  const [platformFeePercent, setPlatformFeePercent] = useState(10);
  const [transferModalJob, setTransferModalJob] = useState<Job | null>(null);

  useEffect(() => {
    fetch('/api/public/platform-fee')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d && typeof d.fee === 'number') setPlatformFeePercent(d.fee);
      })
      .catch(() => {});
  }, []);

  const fetchJobs = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/boosters/market');
      const data = await res.json();
      if (data.success) {
        setDirectJobs(data.directRequests || []);
        setPublicJobs(data.publicJobs || []);
        const total = (data.directRequests?.length || 0) + (data.publicJobs?.length || 0);
        window.dispatchEvent(new CustomEvent('booster-jobs-updated', { detail: { count: total } }));
      }
    } catch (error) {
      console.error(error);
      toast.error('Lỗi tải danh sách việc làm');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchJobs();
  }, []);

  // Helper: Xử lý logic API Respond
  const processRespond = async (jobId: string, action: 'approve' | 'reject', reason?: string) => {
    setProcessingId(jobId);
    try {
      const res = await fetch(`/api/orders/${jobId}/respond`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, reason }),
      });
      const data = await res.json();

      if (!res.ok) throw new Error(data.message || data.error || 'Không thể xử lý đơn hàng');

      toast.success(data.message || (action === 'approve' ? 'Đã nhận đơn chỉ định!' : 'Đã từ chối và chuyển giao đơn lên Sàn công khai!'));
      if (action === 'approve') {
          router.push(`/orders/${jobId}`);
      } else {
          fetchJobs(); // Reload list
      }
    } catch (error: any) {
      const msg = error.message || 'Có lỗi xảy ra';
      if (/kết nối discord|\/profile/i.test(msg)) {
        toast.error(msg, {
          duration: 10000,
          action: {
            label: 'Kết nối Discord ngay',
            onClick: () => router.push('/profile?highlight=discord'),
          },
        });
      } else {
        toast.error(msg);
      }
    } finally {
      setProcessingId(null);
    }
  };

  // Xử lý Approve/Reject cho Đơn chỉ định
  const handleRespond = (job: Job, action: 'approve' | 'reject') => {
    if (action === 'reject') {
      setRejectModal({
        isOpen: true,
        job,
        reason: REJECTION_REASONS[0],
        customReason: '',
      });
      return;
    }
    // Xác nhận nhận đơn chỉ định với modal giữa màn hình
    setAcceptModal({
      isOpen: true,
      job,
      mode: 'APPROVE',
    });
  };

  const confirmReject = () => {
    if (!rejectModal.job) return;
    const finalReason = rejectModal.reason === 'Lý do cá nhân khác' && rejectModal.customReason.trim()
      ? rejectModal.customReason.trim()
      : rejectModal.reason;
    const jobId = rejectModal.job._id;
    setRejectModal((prev) => ({ ...prev, isOpen: false }));
    processRespond(jobId, 'reject', finalReason);
  };

  // Helper: Xử lý logic API Claim
  const processClaim = async (
    jobId: string,
    quoteAmount?: number,
    proposedTargetBadge?: string,
    quoteNote?: string,
  ) => {
    setProcessingId(jobId);
    try {
      let res = await fetch(`/api/boosters/jobs/${jobId}/claim`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          quoteAmount
            ? {
                quoteAmount,
                ...(proposedTargetBadge ? { proposedTargetBadge } : {}),
                ...(quoteNote ? { quoteNote } : {}),
              }
            : {},
        ),
      });
      if (res.status === 404 && !quoteAmount) {
        res = await fetch(`/api/orders/${jobId}/confirm`, {
          method: 'POST',
        });
      }
      const data = await res.json();

      if (!res.ok) throw new Error(data.message || data.error || 'Không thể xử lý đơn hàng');

      if (data.quoteSubmitted) {
        toast.success('Đã gửi báo giá! Chờ Khách hàng xác nhận & thanh toán.');
        fetchJobs();
      } else {
        toast.success('Nhận đơn thành công!');
        router.push(`/orders/${jobId}`);
      }
    } catch (error: any) {
      const msg = error.message || 'Có lỗi xảy ra';
      if (/kết nối discord|\/profile/i.test(msg)) {
        toast.error(msg, {
          duration: 10000,
          action: {
            label: 'Kết nối Discord ngay',
            onClick: () => router.push('/profile?highlight=discord'),
          },
        });
      } else {
        toast.error(msg);
      }
      fetchJobs();
    } finally {
      setProcessingId(null);
    }
  };

  // Xử lý Claim cho Đơn công khai (Mở Modal Căn Giữa Màn Hình)
  const handleClaim = (job: Job) => {
    setQuoteAmountInput('');
    setProposeBadgeSwitch(false);
    setProposedBadgeId('');
    setQuoteNoteInput('');
    setIsRequestingRevision(false);
    setRevisionReasonInput('');
    setAcceptModal({
      isOpen: true,
      job,
      mode: 'CLAIM',
    });
  };

  const handleRequestQuoteRevision = async () => {
    if (!acceptModal.job) return;
    const cleanReason = revisionReasonInput.trim();
    if (cleanReason.length < 5) {
      toast.error('Vui lòng nhập lý do rõ ràng (tối thiểu 5 ký tự) để Khách hàng biết cần sửa thông số nào.');
      return;
    }
    setSubmittingRevision(true);
    try {
      const res = await fetch(`/api/boosters/jobs/${acceptModal.job._id}/request-quote-revision`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason: cleanReason }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Không thể gửi yêu cầu chỉnh sửa.');
      toast.success(data.message || 'Đã gửi yêu cầu chỉnh sửa thông số tới Khách hàng!');
      setAcceptModal((prev) => ({ ...prev, isOpen: false }));
      fetchJobs();
    } catch (err: any) {
      toast.error(err.message || 'Có lỗi xảy ra khi gửi yêu cầu sửa.');
    } finally {
      setSubmittingRevision(false);
    }
  };

  const confirmAccept = () => {
    if (!acceptModal.job) return;
    const job = acceptModal.job;
    const jobId = job._id;
    const mode = acceptModal.mode;
    const isQuoteJob = job.status === 'AWAITING_QUOTE';
    const parsedQuote = Number(quoteAmountInput.replace(/\D/g, '') || 0);
    if (isQuoteJob && parsedQuote < 10000) {
      toast.error('Vui lòng nhập Báo giá hợp lệ (tối thiểu 10.000 đ)!');
      return;
    }
    if (isQuoteJob && proposeBadgeSwitch && !proposedBadgeId) {
      toast.error('Vui lòng chọn Cục Top muốn đề xuất đổi!');
      return;
    }
    setAcceptModal((prev) => ({ ...prev, isOpen: false }));
    if (mode === 'CLAIM' || isQuoteJob) {
      processClaim(
        jobId,
        isQuoteJob ? parsedQuote : undefined,
        isQuoteJob && proposeBadgeSwitch ? proposedBadgeId : undefined,
        isQuoteJob ? quoteNoteInput.trim() : undefined,
      );
    } else {
      processRespond(jobId, 'approve');
    }
  };

  // Helper: Render thông tin chi tiết dựa trên loại dịch vụ
  const renderJobInfo = (job: Job) => {
    const { serviceType, details } = job;

    if (job.status === 'AWAITING_QUOTE' || details?.pricing_mode === 'QUOTE' || details?.selected_champion) {
      const champ = details?.selected_champion;
      const badgeImg = details?.target_badge_image;
      const badgeLabel = details?.target_badge_label || details?.target_badge;
      return (
        <div className="p-3 bg-black/25 rounded-xl border border-cyan-500/20 space-y-2.5 text-xs">
          {champ?.name && (
            <div className="flex items-center justify-between gap-2">
              <span className="text-zinc-400">Tướng cày Top</span>
              <div className="flex items-center gap-2 font-bold text-white">
                {champ.imageUrl && (
                  <img
                    src={champ.imageUrl}
                    alt={champ.name}
                    className="w-6 h-6 rounded-full object-cover border border-amber-400/50 shrink-0"
                  />
                )}
                <span>{champ.name}</span>
              </div>
            </div>
          )}
          {badgeLabel && (
            <div className="flex items-center justify-between gap-2">
              <span className="text-zinc-400">Cục Top mục tiêu</span>
              <div className="flex items-center gap-1.5 font-bold text-amber-300">
                {badgeImg && (
                  <img src={badgeImg} alt={badgeLabel} className="w-5 h-5 object-contain shrink-0" />
                )}
                <span>{badgeLabel}</span>
              </div>
            </div>
          )}
          {details?.current_rank && (
            <div className="flex items-center justify-between gap-2">
              <span className="text-zinc-400">Rank hiện tại</span>
              <span className="font-semibold text-zinc-100">{details.current_rank}</span>
            </div>
          )}
          {Number(details?.current_power) > 0 && (
            <div className="flex items-center justify-between gap-2">
              <span className="text-zinc-400">Lực chiến hiện tại</span>
              <span className="font-mono font-bold text-cyan-300">
                {Number(details.current_power).toLocaleString('vi-VN')} điểm
              </span>
            </div>
          )}
        </div>
      );
    }
    
    if (serviceType === 'RANK_BOOST') {
        return (
            <div className="flex items-center justify-between p-3 bg-black/20 rounded-lg border border-white/5">
                <span className="text-zinc-400 text-xs">Mục tiêu</span>
                <div className="flex items-center gap-2 font-bold text-white text-sm">
                    {formatRankDisplayVi(details?.current_rank)} <ArrowRight className="w-3 h-3 text-zinc-600" /> <span className="text-blue-400">{formatRankDisplayVi(details?.desired_rank)}</span>
                </div>
            </div>
        );
    }
    
    if (serviceType === 'NET_WINS') {
        if (details?.is_odd_star && details?.current_rank && details?.desired_rank) {
            return (
                <div className="flex items-center justify-between p-3 bg-black/20 rounded-lg border border-white/5 gap-2">
                    <span className="text-zinc-400 text-xs font-medium shrink-0">Mục tiêu</span>
                    <div className="text-right">
                        <div className="font-bold text-white text-sm flex items-center justify-end gap-1.5 flex-wrap">
                            <span>{details.current_rank}</span>
                            <ArrowRight className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                            <span className="text-cyan-300 font-bold">{details.desired_rank}</span>
                        </div>
                        {Number(details?.gained_points) > 0 && (
                            <div className="text-xs text-emerald-400 font-semibold mt-0.5">
                                (+{details.gained_points} Sao cần cày)
                            </div>
                        )}
                    </div>
                </div>
            );
        }
        const isPointBoost = Boolean(details?.is_point_boost || details?.calc_mode === 'BY_LP' || details?.segment);
        if (isPointBoost) {
            const unit = details?.unit || 'LP';
            const start = details?.start_lp ?? details?.current_points ?? details?.current_lp ?? 0;
            const target = details?.target_lp ?? details?.desired_points ?? details?.target_points ?? (start + (details?.gained_points || 0));
            const segmentLabel = details?.segment_label || (details?.segment ? formatRankDisplayVi(details.segment) : null);
            const rawRank = segmentLabel || details?.current_rank || 'Cao Thủ';
            const cleanRank = formatRankDisplayVi(rawRank.replace(/\(\s*\d+\s*(LP|Sao)\s*\)/gi, '').trim());

            return (
                <div className="flex items-center justify-between p-3 bg-black/20 rounded-lg border border-white/5">
                    <span className="text-zinc-400 text-xs font-medium">Mục tiêu</span>
                    <div className="text-right">
                        <div className="font-bold text-white text-sm flex items-center justify-end gap-1.5 flex-wrap">
                            <span>{start} {unit}</span>
                            <ArrowRight className="w-3.5 h-3.5 text-cyan-400" />
                            <span className="text-cyan-300 font-bold">{target} {unit}</span>
                            <span className="text-zinc-400 font-normal text-xs">({cleanRank})</span>
                        </div>
                        <div className="text-xs text-emerald-400 font-semibold mt-0.5">
                            (+{Math.max(0, target - start)} {unit} cần cày)
                        </div>
                    </div>
                </div>
            );
        }

        let currentRankClean = (details?.current_rank || details?.rank || 'Khởi điểm');
        currentRankClean = currentRankClean.replace(/\(\s*\d+\s*(LP|Sao)\s*\)/gi, '').trim();
        const rankDisplay = formatRankDisplayVi(currentRankClean);
        const hasLp = details?.current_lp !== undefined && details?.current_lp !== '';

        return (
            <div className="flex items-center justify-between p-3 bg-black/20 rounded-lg border border-white/5">
                <span className="text-zinc-400 text-xs font-medium">Mục tiêu</span>
                <div className="text-right">
                    <div className="font-bold text-white text-sm">
                        {rankDisplay}
                        {hasLp && (
                            <span className="text-zinc-400 font-normal ml-1">({details.current_lp} LP)</span>
                        )}
                    </div>
                    <div className="text-xs text-blue-400 font-bold mt-0.5">
                        {details?.calc_mode === 'BY_GAMES' || details?.num_games ? `+${details?.num_games || 0} Trận thắng` : `Lên ${details?.target_lp} LP`}
                    </div>
                </div>
            </div>
        );
    }

    if (serviceType === 'MATCHES' || details?.is_matches) {
        const matchCount = details?.match_count || details?.matches || 1;
        const queueVi = details?.queue_type === 'FLEX' ? 'Linh Hoạt (Flex)' : 'Đơn / Đôi';
        return (
            <div className="p-3 bg-black/20 rounded-lg border border-white/5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                    <span className="text-zinc-400 text-xs">Mục tiêu</span>
                    <div className="text-right">
                        <div className="font-bold text-white text-sm">
                            Cày đủ <span className="text-emerald-400 font-extrabold">{matchCount}</span> trận thắng
                        </div>
                        <div className="text-xs text-zinc-400 mt-0.5">
                            Hàng chờ: <span className="text-zinc-300 font-semibold">{queueVi}</span>
                        </div>
                    </div>
                </div>
                <div className="pt-2 border-t border-white/5 flex items-center justify-between gap-2 text-[11px]">
                    <span className="text-emerald-300/90 font-medium">
                        • Cam kết đủ {matchCount} trận thắng (đánh bù miễn phí nếu thua)
                    </span>
                </div>
            </div>
        );
    }

    if (serviceType === 'PLACEMENTS' || details?.is_placements) {
        const matches = details?.placement_matches || details?.matches || details?.num_games || 5;
        const prevRank = details?.previous_rank_label || details?.previous_season_rank || details?.prev_rank;
        const queueVi = details?.queue_type === 'FLEX' ? 'Linh Hoạt (Flex)' : 'Đơn / Đôi';
        return (
            <div className="flex items-center justify-between p-3 bg-black/20 rounded-lg border border-white/5">
                <span className="text-zinc-400 text-xs">Mục tiêu</span>
                <div className="text-right">
                    <div className="font-bold text-white text-sm">
                        <span className="text-amber-400 font-extrabold">{matches}</span> trận phân hạng
                    </div>
                    <div className="text-xs text-zinc-400 mt-0.5">
                        Rank mùa trước: <span className="text-amber-300 font-semibold">{formatRankDisplayVi(prevRank || 'Chưa có')}</span> • {queueVi}
                    </div>
                </div>
            </div>
        );
    }

    if (serviceType === 'PROMOTION') {
        return (
            <div className="flex items-center justify-between p-3 bg-black/20 rounded-lg border border-white/5">
                <span className="text-zinc-400 text-xs">Chuỗi</span>
                <div className="flex items-center gap-2 font-bold text-white text-sm">
                    {details?.promo_from} <ArrowRight className="w-3 h-3 text-zinc-600" /> <span className="text-blue-400">{details?.promo_to}</span>
                </div>
            </div>
        );
    }

    if (serviceType === 'LEVELING') {
        return (
            <div className="flex items-center justify-between p-3 bg-black/20 rounded-lg border border-white/5">
                <span className="text-zinc-400 text-xs">Level</span>
                <div className="flex items-center gap-2 font-bold text-white text-sm">
                    {details?.current_level} <ArrowRight className="w-3 h-3 text-zinc-600" /> <span className="text-blue-400">{details?.desired_level}</span>
                </div>
            </div>
        );
    }

    if (serviceType === 'MASTERY') {
        return (
            <div className="flex items-center justify-between p-3 bg-black/20 rounded-lg border border-white/5">
                <span className="text-zinc-400 text-xs">Thông thạo</span>
                <div className="text-right">
                    <div className="font-bold text-white text-sm">{details?.champion}</div>
                    <div className="text-xs text-blue-400 font-bold">Cấp {details?.current_mastery} ➜ {details?.desired_mastery}</div>
                </div>
            </div>
        );
    }

    if (serviceType === 'COACHING' || details?.is_coaching) {
        const coachingLabel = formatCoachingTypeVi(details?.coaching_type, details?.coaching_type_label);
        const coachingUnit = details?.unit || 'Giờ';
        const scheduledDate = details?.scheduled_start_at ? new Date(details.scheduled_start_at) : null;
        const hasValidSchedule = scheduledDate && !Number.isNaN(scheduledDate.getTime());
        const formattedScheduled = hasValidSchedule
          ? scheduledDate.toLocaleString('vi-VN', {
              hour: '2-digit',
              minute: '2-digit',
              day: '2-digit',
              month: '2-digit',
              year: 'numeric',
              timeZone: 'Asia/Ho_Chi_Minh',
            })
          : null;
        const goals: string[] = Array.isArray(details?.coaching_goals)
          ? details.coaching_goals.filter(Boolean)
          : [];

        return (
            <div className="p-3 bg-black/20 rounded-lg border border-white/5 space-y-2">
                <div className="flex items-start justify-between gap-2">
                    <span className="text-zinc-400 text-xs shrink-0">Hình thức</span>
                    <div className="text-right min-w-0">
                        <div className="font-bold text-white text-sm leading-snug">{coachingLabel}</div>
                        <div className="text-xs text-cyan-400 font-bold">{details?.hours || 1} {coachingUnit}</div>
                    </div>
                </div>
                {formattedScheduled && (
                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/5 text-[11px]">
                        <span className="text-zinc-400 inline-flex items-center gap-1 shrink-0">
                            <CalendarClock className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                            Lịch dự kiến
                        </span>
                        <span className="font-mono font-semibold text-amber-300 text-right">
                            {formattedScheduled}
                        </span>
                    </div>
                )}
                {goals.length > 0 && (
                    <div className="pt-2 border-t border-white/5 space-y-1.5">
                        <span className="text-[10px] font-semibold text-zinc-400 inline-flex items-center gap-1">
                            <Target className="w-3 h-3 text-purple-400 shrink-0" />
                            Kỹ năng tập trung ({goals.length})
                        </span>
                        <div className="flex flex-wrap gap-1">
                            {goals.slice(0, 3).map((g) => (
                                <span
                                    key={g}
                                    className="px-2 py-0.5 rounded-md bg-purple-500/10 border border-purple-500/25 text-purple-200 text-[10px] font-medium"
                                >
                                    {g}
                                </span>
                            ))}
                            {goals.length > 3 && (
                                <span className="px-2 py-0.5 rounded-md bg-zinc-800 text-zinc-300 text-[10px] font-semibold">
                                    +{goals.length - 3}
                                </span>
                            )}
                        </div>
                    </div>
                )}
            </div>
        );
    }

    if (serviceType === 'ONBET') {
        return (
            <div className="flex items-center justify-between p-3 bg-black/20 rounded-lg border border-white/5">
                <span className="text-zinc-400 text-xs">Sự kiện</span>
                <div className="text-right">
                    <div className="font-bold text-white text-sm">{details?.rank_label}</div>
                    <div className="text-xs text-blue-400 font-bold">{details?.game_count} Trận</div>
                </div>
            </div>
        );
    }

    if (details?.is_custom_service) {
      if (details?.pricingModel === 'BY_RANK_TIER' && details?.current_rank && details?.desired_rank) {
        return (
          <div className="flex items-center justify-between p-3 bg-black/20 rounded-lg border border-white/5 gap-2">
            <span className="text-zinc-400 text-xs shrink-0">Mục tiêu Rank</span>
            <div className="flex items-center gap-2 font-bold text-white text-sm">
              <span>{details.current_rank}</span>
              <ArrowRight className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span className="text-amber-300">{details.desired_rank}</span>
            </div>
          </div>
        );
      }
      if (details?.quantity && details?.unit_name) {
        return (
          <div className="flex items-center justify-between p-3 bg-black/20 rounded-lg border border-white/5 gap-2">
            <span className="text-zinc-400 text-xs shrink-0">Số lượng</span>
            <span className="font-bold text-cyan-300 text-sm">
              {details.quantity} {details.unit_name}
            </span>
          </div>
        );
      }
    }

    // Default fallback
    return (
        <div className="flex items-center justify-between p-3 bg-black/20 rounded-lg border border-white/5">
          <span className="text-zinc-400 text-xs">Mục tiêu</span>
          <div className="flex items-center gap-2 font-bold text-white text-sm">
            {details?.current_rank ? formatRankDisplayVi(details.current_rank) : details?.current_level || 'Start'} 
            <ArrowRight className="w-3 h-3 text-zinc-600" /> 
            <span className="text-blue-400">{details?.desired_rank ? formatRankDisplayVi(details.desired_rank) : details?.desired_level || 'Target'}</span>
          </div>
        </div>
    );
  };

  // const handleSeedJob = async () => {
  //   setSeeding(true);
  //   try {
  //       const res = await fetch('/api/debug/seed-job', { method: 'POST' });
  //       const data = await res.json();
  //       if (res.ok) {
  //           toast.success('Đã tạo đơn hàng ảo thành công! Hãy thử nhận đơn.');
  //           fetchJobs(); // Tải lại danh sách để thấy đơn mới
  //       } else {
  //           toast.error(data.error);
  //       }
  //   } catch (e) {
  //       toast.error('Lỗi khi tạo đơn ảo');
  //   } finally {
  //       setSeeding(false);
  //   }
  // };

  const JobCard = ({ job, type }: { job: Job, type: 'DIRECT' | 'PUBLIC' }) => {
    const gameCode = job.snapshot?.gameCode || job.details?.game || 'LOL';
    const gameMeta = getGameById(gameCode);
    const gameImg = gameMeta?.bannerUrl || gameMeta?.banner;
    const gameName = gameMeta?.name || gameCode;

    return (
    <div className={`group border rounded-2xl p-4 sm:p-5 transition-all hover:shadow-lg flex flex-col overflow-hidden relative ${type === 'DIRECT' ? 'bg-blue-900/10 border-blue-500/35 hover:border-blue-500/60 shadow-[0_0_20px_rgba(59,130,246,0.06)]' : 'bg-zinc-900 border-zinc-800 hover:border-zinc-700'}`}>
      {/* Game Identification Bar */}
      <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-white/5">
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <GameLogo game={gameCode} size="sm" />
          <div className="min-w-0 flex-1">
            <div className="text-xs sm:text-sm font-bold text-white truncate">{gameName}</div>
            {job.details?.server && (
              <div className="text-[10px] text-zinc-400 truncate">Server: {job.details.server}</div>
            )}
          </div>
        </div>

        <span className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-cyan-500/10 text-cyan-300 border border-cyan-500/25 shrink-0 shadow-sm whitespace-nowrap">
          {formatServiceTypeVi(job.serviceType, job.details, gameCode)}
        </span>
      </div>

      {/* Header */}
      <div className="flex justify-between items-start mb-4">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <div className="w-10 h-10 rounded-full bg-zinc-800 overflow-hidden flex items-center justify-center border border-zinc-700 shrink-0">
            {job.customerId?.profile?.avatar ? (
              <img src={job.customerId.profile.avatar} alt="Avatar" className="w-full h-full object-cover" />
            ) : (
              <User className="w-5 h-5 text-zinc-500" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="font-bold text-white text-sm truncate">{job.customerId?.username || 'Khách hàng'}</div>
            <div className="text-xs text-zinc-500 flex items-center gap-1.5 flex-wrap">
              <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {new Date(job.createdAt).toLocaleDateString('vi-VN')}</span>
              {job.orderCode && (
                <span className="text-[10px] font-mono text-zinc-400">#{job.orderCode}</span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Details */}
      <div className="flex-1 space-y-3 mb-5">
        {renderJobInfo(job)}

        {type === 'DIRECT' && (() => {
            const createdMs = job.createdAt ? new Date(job.createdAt).getTime() : NaN;
            const deadlineMs = !Number.isNaN(createdMs) ? createdMs + 15 * 60 * 1000 : NaN;
            const remSec = !Number.isNaN(deadlineMs)
              ? Math.max(0, Math.floor((deadlineMs - nowMs) / 1000))
              : null;
            const isUrgent = remSec !== null && remSec <= 180;
            const pad = (n: number) => String(n).padStart(2, '0');
            const timerLabel =
              remSec === null
                ? null
                : remSec > 0
                  ? `${pad(Math.floor(remSec / 60))}:${pad(remSec % 60)}`
                  : 'Đang chuyển công khai';

            return (
              <div className="flex items-center justify-between gap-2 text-xs text-amber-400 bg-amber-500/10 px-2.5 py-2 rounded-xl border border-amber-500/25">
                <div className="flex items-center gap-1.5 min-w-0">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate font-semibold">Khách chỉ định riêng cho bạn</span>
                </div>
                {timerLabel && (
                  <span
                    title="Nếu không nhận trong 15 phút, đơn sẽ tự chuyển sang Sàn công khai"
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md font-mono text-[10.5px] font-bold whitespace-nowrap shrink-0 border ${
                      isUrgent
                        ? 'bg-rose-500/20 border-rose-500/40 text-rose-300 animate-pulse'
                        : 'bg-amber-500/15 border-amber-500/35 text-amber-200'
                    }`}
                  >
                    <Clock className="w-3 h-3 shrink-0" />
                    <span>{remSec && remSec > 0 ? `Còn ${timerLabel}` : timerLabel}</span>
                  </span>
                )}
              </div>
            );
        })()}
      </div>

      {/* Footer */}
      <div className="pt-3.5 border-t border-white/5 flex flex-col gap-3 mt-auto">
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-xs text-zinc-400 font-medium">
            {job.status === 'AWAITING_QUOTE' ? 'Hình thức' : 'Thu nhập nhận được'}
          </span>
          {job.status === 'AWAITING_QUOTE' ? (
            <span className="px-2.5 py-1 rounded-lg bg-cyan-500/15 border border-cyan-500/30 text-xs font-extrabold text-cyan-300">
              Chờ báo giá
            </span>
          ) : (
            <span className="text-base sm:text-lg font-black text-emerald-400 font-mono tracking-tight">
              {new Intl.NumberFormat('vi-VN').format(getBoosterOrderValue(job.pricing))} đ
            </span>
          )}
        </div>
        
        <div className="w-full">
            {type === 'DIRECT' ? (
                <div className="space-y-2 w-full">
                    <div className="grid grid-cols-2 gap-2 w-full">
                        <button 
                            type="button"
                            onClick={() => handleRespond(job, 'reject')}
                            disabled={!!processingId}
                            className="h-10 px-3 bg-red-500/10 hover:bg-red-500/20 active:bg-red-500/30 border border-red-500/25 text-red-400 hover:text-red-300 rounded-xl text-xs sm:text-sm font-semibold transition-all duration-200 flex items-center justify-center gap-1.5 disabled:opacity-50 active:scale-95 cursor-pointer whitespace-nowrap"
                            title="Từ chối đơn chỉ định này"
                        >
                            <X className="w-4 h-4 shrink-0" />
                            <span>Từ chối</span>
                        </button>
                        <button 
                            type="button"
                            onClick={() => handleRespond(job, 'approve')}
                            disabled={!!processingId}
                            className="h-10 px-3 bg-gradient-to-r from-blue-600 via-blue-500 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 active:from-blue-700 active:to-cyan-600 text-white rounded-xl text-xs sm:text-sm font-bold transition-all duration-200 shadow-md shadow-blue-500/25 hover:shadow-cyan-500/30 flex items-center justify-center gap-1.5 disabled:opacity-50 active:scale-95 cursor-pointer whitespace-nowrap"
                        >
                            {processingId === job._id ? <Loader2 className="w-4 h-4 animate-spin shrink-0" /> : <CheckCircle2 className="w-4 h-4 shrink-0" />}
                            <span>Nhận đơn</span>
                        </button>
                    </div>
                    <button
                        type="button"
                        onClick={() => setTransferModalJob(job)}
                        disabled={!!processingId}
                        className="w-full h-9 px-3 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/25 text-amber-300 rounded-xl text-xs font-bold transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                        <ArrowRightLeft className="w-3.5 h-3.5 shrink-0" />
                        <span>Chuyển đơn cho Booster khác</span>
                    </button>
                </div>
            ) : (
                <button 
                    type="button"
                    onClick={() => handleClaim(job)}
                    disabled={!!processingId}
                    className="w-full h-10 px-4 bg-gradient-to-r from-blue-600 via-blue-500 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 active:from-blue-700 active:to-cyan-600 text-white rounded-xl text-xs sm:text-sm font-bold transition-all duration-200 shadow-md shadow-blue-500/25 hover:shadow-cyan-500/30 flex items-center justify-center gap-2 whitespace-nowrap disabled:opacity-50 active:scale-95 cursor-pointer"
                >
                    {processingId === job._id ? <Loader2 className="w-4 h-4 animate-spin shrink-0" /> : <Briefcase className="w-4 h-4 shrink-0" />}
                    <span>Nhận việc</span>
                </button>
            )}
        </div>
      </div>
    </div>
    );
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Cảnh báo khi Booster lâu ngày chưa nhận đơn */}
      <BoosterInactivityBanner />

      {/* Tự Động Nhận Đơn (Auto-Dispatch kiểu Be) & KPI Thưởng */}
      <AutoDispatchPanel />

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <Briefcase className="text-blue-500" /> {t('jobMarket')}
          </h1>
          <p className="text-zinc-400 text-sm">Tìm kiếm và nhận các đơn hàng phù hợp với bạn.</p>
        </div>

        <div className="flex gap-2">
            {/* <button 
                onClick={handleSeedJob} 
                disabled={seeding}
                className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg transition-colors text-sm font-medium disabled:opacity-50"
            >
                {seeding ? <Loader2 className="w-4 h-4 animate-spin" /> : <PlusCircle className="w-4 h-4" />}
                Tạo đơn Test
            </button> */}
            <button 
                onClick={fetchJobs} 
                disabled={loading}
                className="flex items-center gap-2 px-4 py-2 bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 text-white rounded-lg transition-colors text-sm font-medium disabled:opacity-50"
            >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                Làm mới
            </button>
        </div>
      </div>

      {loading ? (
        <BarLoader className="py-20" />
      ) : (
        <div className="space-y-8">
            {/* Direct Requests Section */}
            {directJobs.length > 0 && (
                <div className="space-y-4">
                    <h2 className="text-lg font-bold text-white flex items-center gap-2">
                        <AlertCircle className="w-5 h-5 text-yellow-500" /> 
                        Bạn đang có {directJobs.length} đơn hàng
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                        {directJobs.map(job => <JobCard key={job._id} job={job} type="DIRECT" />)}
                    </div>
                </div>
            )}

            {/* Public Jobs Section */}
            <div className="space-y-4">
                <h2 className="text-lg font-bold text-white flex items-center gap-2">
                    <Briefcase className="w-5 h-5 text-zinc-400" /> 
                    Đơn hàng công khai ({publicJobs.length})
                </h2>
                {publicJobs.length === 0 ? (
                    <div className="text-center py-12 bg-zinc-900/30 border border-dashed border-zinc-800 rounded-xl">
                        <p className="text-zinc-500">Hiện chưa có đơn hàng công khai nào.</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                        {publicJobs.map(job => <JobCard key={job._id} job={job} type="PUBLIC" />)}
                    </div>
                )}
            </div>
        </div>
      )}

      {/* MODAL XÁC NHẬN TỪ CHỐI & CHUYỂN GIAO ĐƠN CHỈ ĐỊNH (CĂN GIỮA MÀN HÌNH) */}
      <Dialog open={rejectModal.isOpen} onOpenChange={(open) => !open && setRejectModal((prev) => ({ ...prev, isOpen: false }))}>
        <DialogContent className="max-w-md sm:max-w-lg bg-zinc-950 border border-white/10 text-white rounded-2xl p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader className="space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-400 flex items-center justify-center mx-auto mb-1 shadow-inner">
              <ArrowRightLeft className="w-6 h-6" />
            </div>
            <DialogTitle className="text-lg font-bold text-center text-white">
              Từ Chối & Chuyển Giao Đơn Hàng
            </DialogTitle>
            <DialogDescription className="text-xs text-zinc-400 text-center leading-relaxed">
              Đơn hàng này sẽ <strong className="text-emerald-400">KHÔNG BỊ HỦY</strong>. Hệ thống sẽ tự động chuyển giao đơn lên <strong className="text-blue-400">Sàn việc làm công khai</strong> để các Booster khác cùng tựa game tiếp nhận ngay lập tức.
            </DialogDescription>
          </DialogHeader>

          {/* Chi tiết tóm tắt đơn hàng */}
          {rejectModal.job && (
            <div className="bg-zinc-900/80 border border-white/5 rounded-xl p-3.5 space-y-2 my-2 text-xs">
              <div className="flex items-center justify-between text-zinc-300">
                <span className="text-zinc-500">Mã đơn hàng:</span>
                <span className="font-mono font-bold text-white">
                  #{rejectModal.job.orderCode || rejectModal.job._id.slice(-6).toUpperCase()}
                </span>
              </div>
              <div className="flex items-center justify-between text-zinc-300">
                <span className="text-zinc-500">Dịch vụ:</span>
                <span className="font-semibold text-cyan-300">
                  {getGameById(rejectModal.job.snapshot?.gameCode || rejectModal.job.details?.game || 'LOL')?.name || 'League of Legends'} • {formatServiceTypeVi(rejectModal.job.serviceType, rejectModal.job.details, rejectModal.job.snapshot?.gameCode || rejectModal.job.details?.game)}
                </span>
              </div>
              <div className="flex items-center justify-between text-zinc-300">
                <span className="text-zinc-500">Giá trị đơn hàng nhận được:</span>
                <span className="font-bold text-emerald-400 font-mono text-sm">
                  {new Intl.NumberFormat('vi-VN').format(getBoosterOrderValue(rejectModal.job.pricing))} đ
                </span>
              </div>
            </div>
          )}

          {/* Chọn lý do từ chối */}
          <div className="space-y-2 my-2">
            <label className="text-xs font-bold text-zinc-300 block">
              Lý do bạn không thể nhận đơn này:
            </label>
            <div className="space-y-1.5">
              {REJECTION_REASONS.map((r) => (
                <label
                  key={r}
                  className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-xs cursor-pointer transition-all ${
                    rejectModal.reason === r
                      ? 'bg-blue-500/10 border-blue-500/50 text-white font-medium'
                      : 'bg-zinc-900/50 border-white/5 text-zinc-400 hover:bg-zinc-900 hover:text-zinc-200'
                  }`}
                >
                  <input
                    type="radio"
                    name="rejection_reason"
                    checked={rejectModal.reason === r}
                    onChange={() => setRejectModal((prev) => ({ ...prev, reason: r }))}
                    className="accent-blue-500"
                  />
                  <span>{r}</span>
                </label>
              ))}
            </div>

            {rejectModal.reason === 'Lý do cá nhân khác' && (
              <div className="pt-2">
                <textarea
                  value={rejectModal.customReason}
                  onChange={(e) => setRejectModal((prev) => ({ ...prev, customReason: e.target.value }))}
                  placeholder="Nhập lý do cụ thể để khách hàng nắm thông tin..."
                  rows={2}
                  className="w-full rounded-xl border border-white/10 bg-zinc-900 p-2.5 text-xs text-white placeholder-zinc-500 focus:border-blue-500 focus:outline-none"
                />
              </div>
            )}
          </div>

          <DialogFooter className="flex items-center justify-end gap-2 pt-3 border-t border-white/10 sm:space-x-0">
            <button
              type="button"
              onClick={() => setRejectModal((prev) => ({ ...prev, isOpen: false }))}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-zinc-400 hover:text-white bg-zinc-900 hover:bg-zinc-800 transition-colors"
            >
              Hủy bỏ (Giữ lại đơn)
            </button>
            <button
              type="button"
              disabled={!!processingId}
              onClick={confirmReject}
              className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 transition-all shadow-lg shadow-red-600/30 flex items-center gap-1.5 disabled:opacity-50"
            >
              {processingId ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ArrowRightLeft className="w-3.5 h-3.5" />}
              <span>Xác nhận chuyển giao</span>
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* MODAL XÁC NHẬN NHẬN ĐƠN / NHẬN VIỆC (CĂN GIỮA MÀN HÌNH, PINNED HEADER/FOOTER) */}
      <Dialog open={acceptModal.isOpen} onOpenChange={(open) => !open && setAcceptModal((prev) => ({ ...prev, isOpen: false }))}>
        <DialogContent className="w-[calc(100vw-1.25rem)] max-w-lg sm:max-w-xl bg-zinc-950 border border-white/10 text-white rounded-2xl p-0 shadow-2xl max-h-[92dvh] flex flex-col overflow-hidden gap-0">
          <DialogHeader className="px-4 sm:px-6 pt-4 pb-3 border-b border-white/10 shrink-0 space-y-1.5 text-left">
            <div className="flex items-center gap-2.5 pr-6">
              <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <DialogTitle className="text-base sm:text-lg font-bold text-white leading-snug">
                {acceptModal.job?.status === 'AWAITING_QUOTE'
                  ? 'Báo Giá & Nhận Đơn Cày Top Tướng'
                  : acceptModal.mode === 'APPROVE'
                    ? 'Xác Nhận Nhận Đơn Chỉ Định'
                    : 'Xác Nhận Nhận Đơn Hàng'}
              </DialogTitle>
            </div>
            <DialogDescription className="text-[11px] sm:text-xs text-zinc-400 leading-relaxed text-left">
              {acceptModal.job?.status === 'AWAITING_QUOTE' ? (
                <>
                  Xem kỹ thông số Rank, Lực chiến, Tướng và Cục Top bên dưới rồi nhập <strong className="text-amber-300">Báo giá tiền công</strong> bạn muốn nhận. Đơn sẽ chuyển sang trạng thái chờ Khách hàng duyệt &amp; thanh toán.
                </>
              ) : acceptModal.job && (acceptModal.job.serviceType === 'COACHING' || acceptModal.job.details?.is_coaching) ? (
                <>
                  Sau khi nhận, đơn Coaching sẽ chuyển sang trạng thái <strong className="text-emerald-400">&quot;Đã nhận&quot;</strong>. Bạn cần xác nhận lịch học hoặc đề xuất khung giờ phù hợp để hệ thống mở phòng Voice Discord.
                </>
              ) : (
                <>
                  Sau khi nhận, đơn hàng sẽ chuyển sang trạng thái <strong className="text-emerald-400">&quot;Đã nhận&quot;</strong>. Bạn cần bắt đầu cày sớm nhất có thể để đảm bảo tiến độ và uy tín Booster.
                </>
              )}
            </DialogDescription>
          </DialogHeader>

          <div className="flex-1 min-h-0 overflow-y-auto custom-dark-scrollbar px-4 sm:px-6 py-3.5 space-y-3">
          {/* Chi tiết tóm tắt đơn hàng & Tùy chọn mở rộng */}
          {acceptModal.job && (() => {
            const job = acceptModal.job;
            const jobGame = (job.snapshot?.gameCode || job.details?.game || 'LOL').toUpperCase();
            const isValorant = jobGame.includes('VAL');
            const isTft = jobGame === 'TFT';
            const gameMeta = getGameById(jobGame);
            const roleLabel = isValorant ? 'Vai trò (Role)' : isTft ? 'Lối chơi chiến thuật' : 'Vị trí / Đường';
            const champLabel = isValorant ? 'Đặc vụ chỉ định' : 'Tướng chỉ định';

            // Chuỗi tóm tắt mục tiêu cho mọi loại dịch vụ
            const getTargetSummary = (): string | null => {
              const d = job.details || {};
              if (job.serviceType === 'COACHING' || d.is_coaching) {
                const label = formatCoachingTypeVi(d.coaching_type, d.coaching_type_label);
                const hrs = d.hours || 1;
                const u = d.unit || 'Giờ';
                return `${label} • ${hrs} ${u}`;
              }
              if (job.serviceType === 'MATCHES' || d.is_matches) {
                const count = d.match_count || d.matches || 1;
                if (isValorant) return `Cày đủ ${count} trận thắng (Competitive)`;
                const q = d.queue_type === 'FLEX' ? 'Linh Hoạt' : 'Đơn / Đôi';
                return `Cày đủ ${count} trận thắng (${q})`;
              }
              if (job.serviceType === 'PLACEMENTS' || d.is_placements) {
                const matches = d.placement_matches || d.matches || d.num_games || 5;
                return `${matches} trận phân hạng`;
              }
              if (d.is_odd_star && d.current_rank && d.desired_rank) {
                return `${d.current_rank} → ${d.desired_rank}`;
              }
              if (d.is_point_boost || d.calc_mode === 'BY_LP' || d.segment) {
                const unit = d.unit || (isValorant ? 'RR' : 'LP');
                const start = d.start_lp ?? d.current_points ?? d.current_lp ?? 0;
                const target = d.target_lp ?? d.desired_points ?? d.target_points ?? 100;
                return `${start} ${unit} → ${target} ${unit}`;
              }
              if (d.current_rank && d.desired_rank) {
                return `${formatRankDisplayVi(d.current_rank, jobGame)} → ${formatRankDisplayVi(d.desired_rank, jobGame)}`;
              }
              if (d.promo_from && d.promo_to) {
                return `${d.promo_from} → ${d.promo_to}`;
              }
              if (job.serviceType === 'LEVELING' && d.current_level !== undefined && d.desired_level !== undefined) {
                return `Level ${d.current_level} → Level ${d.desired_level}`;
              }
              return null;
            };
            const targetSummary = getTargetSummary();

            // Trích xuất đầy đủ danh sách Tùy chọn mở rộng (Add-ons)
            const rawRoles: string[] =
              job.options?.roles ||
              job.options?.selectedRoles ||
              job.details?.roles ||
              job.details?.selectedRoles ||
              [];
            const jobRoles = Array.isArray(rawRoles) ? rawRoles.filter(Boolean) : [];

            const rawChamps: string[] =
              job.options?.champions ||
              job.options?.selectedChampions ||
              job.details?.champions ||
              job.details?.selectedChampions ||
              [];
            const jobChamps = Array.isArray(rawChamps) ? rawChamps.filter(Boolean) : [];

            const jobSchedule =
              job.options?.scheduleDetails ||
              job.details?.scheduleDetails ||
              job.details?.addons?.scheduleDetails ||
              null;

            const hasExpress = Boolean(
              job.options?.express ||
                job.options?.flash ||
                job.details?.addons?.express ||
                job.details?.addons?.flash
            );
            const hasDuo = Boolean(job.options?.duo || job.details?.addons?.duo);
            const hasStream = Boolean(job.options?.livestream || job.options?.streaming || job.details?.addons?.livestream);
            const hasOffline = Boolean(job.options?.offline || job.options?.offlineMode || job.options?.appearOffline);

            const addonItems: Array<{
              key: string;
              title: string;
              badge?: string;
              content: ReactNode;
            }> = [];

            const isCoachingJob = job.serviceType === 'COACHING' || Boolean(job.details?.is_coaching);
            const coachingStartDate = job.details?.scheduled_start_at
              ? new Date(job.details.scheduled_start_at)
              : null;
            const formattedCoachingStart =
              coachingStartDate && !Number.isNaN(coachingStartDate.getTime())
                ? coachingStartDate.toLocaleString('vi-VN', {
                    hour: '2-digit',
                    minute: '2-digit',
                    day: '2-digit',
                    month: '2-digit',
                    year: 'numeric',
                    timeZone: 'Asia/Ho_Chi_Minh',
                  })
                : null;
            const coachingGoalsList: string[] = Array.isArray(job.details?.coaching_goals)
              ? job.details.coaching_goals.filter(Boolean)
              : [];

            if (isCoachingJob) {
              addonItems.push({
                key: 'coaching_schedule',
                title: 'Lịch Bắt Đầu Buổi Học Dự Kiến',
                badge: 'GMT+7',
                content: (
                  <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px]">
                    <span className="text-zinc-400">Khách hàng đề xuất:</span>
                    <span className="inline-flex items-center gap-1.5 font-mono font-bold text-amber-300 bg-amber-500/10 border border-amber-500/25 px-2.5 py-0.5 rounded-md">
                      <CalendarClock className="w-3.5 h-3.5 shrink-0" />
                      {formattedCoachingStart || 'Thỏa thuận sau khi nhận đơn'}
                    </span>
                  </div>
                ),
              });

              addonItems.push({
                key: 'coaching_goals',
                title: 'Kỹ năng muốn Coach tập trung',
                badge: coachingGoalsList.length > 0 ? `${coachingGoalsList.length} mục` : 'Tùy chọn',
                content:
                  coachingGoalsList.length > 0 ? (
                    <div className="flex items-center gap-1.5 flex-wrap mt-1.5">
                      {coachingGoalsList.map((goal: string) => (
                        <span
                          key={goal}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-purple-500/15 border border-purple-500/30 text-purple-200 font-semibold text-[11px]"
                        >
                          <Target className="w-3 h-3 text-purple-400 shrink-0" />
                          <span>{goal}</span>
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-[11px] text-zinc-400 italic mt-1">
                      Học viên chưa chọn mục tiêu cụ thể — Coach chủ động đánh giá khi bắt đầu buổi học.
                    </p>
                  ),
              });

              if (job.details?.discord_id || job.details?.note) {
                addonItems.push({
                  key: 'coaching_extra',
                  title: 'Thông tin kết nối & Ghi chú học viên',
                  content: (
                    <div className="mt-1.5 space-y-1 text-[11px]">
                      {job.details?.discord_id && (
                        <div className="flex items-center justify-between gap-2 text-zinc-300">
                          <span className="text-zinc-400 inline-flex items-center gap-1">
                            <MessageSquare className="w-3 h-3 text-indigo-400 shrink-0" />
                            Discord:
                          </span>
                          <span className="font-mono font-semibold text-indigo-300">
                            {job.details.discord_id}
                          </span>
                        </div>
                      )}
                      {job.details?.note && (
                        <p className="text-[11px] text-zinc-300 italic leading-relaxed bg-black/25 rounded-lg p-2 border border-white/5">
                          &ldquo;{job.details.note}&rdquo;
                        </p>
                      )}
                    </div>
                  ),
                });
              }
            }

            if (jobRoles.length > 0) {
              addonItems.push({
                key: 'roles',
                title: roleLabel,
                content: (
                  <div className="flex items-center gap-1.5 flex-wrap mt-1.5">
                    {jobRoles.map((r: string) => {
                      const meta = getLaneMeta(r, jobGame);
                      return (
                        <span
                          key={r}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-blue-500/10 border border-blue-500/25 text-blue-200 font-semibold text-[11px]"
                        >
                          {meta.image && (
                            <img
                              src={meta.image}
                              alt={meta.name}
                              className="w-3.5 h-3.5 object-contain shrink-0"
                            />
                          )}
                          <span>{meta.name}</span>
                        </span>
                      );
                    })}
                  </div>
                ),
              });
            }

            if (jobChamps.length > 0 && !job.details?.selected_champion) {
              addonItems.push({
                key: 'champs',
                title: champLabel,
                content: (
                  <div className="flex items-center gap-1.5 flex-wrap mt-1.5">
                    {jobChamps.map((c: string) => (
                      <ChampionOrAgentBadge
                        key={c}
                        name={c}
                        gameCode={jobGame}
                        size="sm"
                      />
                    ))}
                  </div>
                ),
              });
            }

            if (jobSchedule) {
              const formattedStart = jobSchedule.startDate
                ? jobSchedule.startDate.split('-').reverse().join('/')
                : 'Hôm nay';
              const formattedTime =
                jobSchedule.timeWindow === 'CUSTOM'
                  ? `${jobSchedule.customStartTime || '08:00'} – ${jobSchedule.customEndTime || '17:30'}`
                  : (jobSchedule.timeWindow || '08:00 – 17:30');
              addonItems.push({
                key: 'schedule',
                title: 'Lịch cày đặt trước (SLA)',
                badge: jobSchedule.timezone || 'GMT+7',
                content: (
                  <div className="mt-1.5 space-y-1 text-[11px]">
                    <div className="flex items-center justify-between gap-2 text-zinc-300">
                      <span className="text-zinc-400">
                        Bắt đầu: <strong className="text-white">{formattedStart}</strong>
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono font-bold text-cyan-300 bg-cyan-500/10 border border-cyan-500/25 px-2 py-0.5 rounded-md">
                        <Clock className="w-3 h-3 shrink-0" />
                        {formattedTime}
                      </span>
                    </div>
                    {jobSchedule.customerNote && (
                      <p className="text-[11px] text-zinc-400 italic leading-relaxed">
                        Ghi chú: {jobSchedule.customerNote}
                      </p>
                    )}
                  </div>
                ),
              });
            }

            if (hasExpress) {
              addonItems.push({
                key: 'express',
                title: 'Cày siêu tốc',
                content: (
                  <p className="text-[11px] text-zinc-400 mt-0.5">
                    Ưu tiên cày liên tục cho đến khi hoàn thành đơn sớm nhất có thể.
                  </p>
                ),
              });
            }

            if (hasDuo) {
              addonItems.push({
                key: 'duo',
                title: 'Chơi cùng khách (Duo Queue)',
                content: (
                  <p className="text-[11px] text-zinc-400 mt-0.5">
                    Khách hàng trực tiếp đánh cùng Booster trong các trận cày.
                  </p>
                ),
              });
            }

            if (hasStream) {
              addonItems.push({
                key: 'stream',
                title: 'Phát trực tiếp (Livestream)',
                content: (
                  <p className="text-[11px] text-zinc-400 mt-0.5">
                    Khách hàng yêu cầu phát trực tiếp quá trình thi đấu.
                  </p>
                ),
              });
            }

            if (hasOffline) {
              addonItems.push({
                key: 'offline',
                title: 'Chế độ ngoại tuyến (Appear Offline)',
                content: (
                  <p className="text-[11px] text-zinc-400 mt-0.5">
                    Ẩn trạng thái trực tuyến và không trả lời tin nhắn bạn bè.
                  </p>
                ),
              });
            }

            return (
              <div className="space-y-3 my-2">
                {/* KHỐI 1: THÔNG TIN ĐƠN HÀNG CỐT LÕI */}
                <div className="bg-zinc-900/80 border border-white/10 rounded-xl p-3.5 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-zinc-400">Mã đơn hàng</span>
                    <span className="font-mono font-bold text-white">
                      #{job.orderCode || job._id.slice(-6).toUpperCase()}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-zinc-400 shrink-0">Dịch vụ</span>
                    <span className="font-semibold text-cyan-300 text-right">
                      {gameMeta?.name || jobGame} • {formatServiceTypeVi(job.serviceType, job.details, jobGame)}
                    </span>
                  </div>
                  {targetSummary && (
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-zinc-400 shrink-0">Mục tiêu</span>
                      <span className="font-semibold text-zinc-100 text-right">
                        {targetSummary}
                      </span>
                    </div>
                  )}
                  {(job.details?.selected_champion || job.details?.target_badge) && (
                    <div className="pt-2 border-t border-white/10 space-y-2">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {job.details?.selected_champion?.name && (
                          <div className="p-2.5 rounded-lg bg-zinc-950/80 border border-white/5 flex items-center justify-between sm:justify-start gap-2.5">
                            <span className="text-zinc-400 sm:hidden">Tướng cày Top</span>
                            <div className="flex items-center gap-2 min-w-0">
                              {job.details.selected_champion.imageUrl && (
                                <img
                                  src={job.details.selected_champion.imageUrl}
                                  alt={job.details.selected_champion.name}
                                  className="w-7 h-7 rounded-full object-cover border border-amber-400/50 shrink-0"
                                />
                              )}
                              <div className="min-w-0">
                                <div className="hidden sm:block text-[10px] text-zinc-500">Tướng cày Top</div>
                                <div className="font-bold text-white truncate">{job.details.selected_champion.name}</div>
                              </div>
                            </div>
                          </div>
                        )}
                        {(job.details?.target_badge_label || job.details?.target_badge) && (
                          <div className="p-2.5 rounded-lg bg-zinc-950/80 border border-white/5 flex items-center justify-between sm:justify-start gap-2.5">
                            <span className="text-zinc-400 sm:hidden">Cục Top mục tiêu</span>
                            <div className="flex items-center gap-2 min-w-0">
                              {job.details?.target_badge_image && (
                                <img
                                  src={job.details.target_badge_image}
                                  alt={job.details?.target_badge_label || ''}
                                  className="w-7 h-7 object-contain shrink-0"
                                />
                              )}
                              <div className="min-w-0">
                                <div className="hidden sm:block text-[10px] text-zinc-500">Cục Top mục tiêu</div>
                                <div className="font-bold text-amber-300 truncate">
                                  {job.details?.target_badge_label || job.details?.target_badge}
                                </div>
                              </div>
                            </div>
                          </div>
                        )}
                        {job.details?.current_rank && (
                          <div className="p-2.5 rounded-lg bg-zinc-950/80 border border-white/5 flex items-center justify-between gap-2">
                            <span className="text-zinc-400">Rank hiện tại</span>
                            <span className="font-semibold text-zinc-100 text-right">{job.details.current_rank}</span>
                          </div>
                        )}
                        {Number(job.details?.current_power) > 0 && (
                          <div className="p-2.5 rounded-lg bg-zinc-950/80 border border-white/5 flex items-center justify-between gap-2">
                            <span className="text-zinc-400">Lực chiến</span>
                            <span className="font-mono font-bold text-cyan-300 text-right">
                              {Number(job.details.current_power).toLocaleString('vi-VN')} điểm
                            </span>
                          </div>
                        )}
                      </div>
                      {job.details?.proof_image && (
                        <div className="p-2.5 rounded-lg bg-zinc-950/80 border border-emerald-500/20 flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <button
                              type="button"
                              onClick={() => setLightboxProofUrl(job.details.proof_image)}
                              className="w-12 h-12 rounded-lg overflow-hidden border border-zinc-700 bg-black shrink-0 cursor-pointer relative group"
                            >
                              <img
                                src={job.details.proof_image}
                                alt="Ảnh xác minh trong game"
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                              />
                            </button>
                            <div className="min-w-0">
                              <div className="text-[11px] font-bold text-emerald-400">Ảnh chụp trong game</div>
                              <div className="text-[10px] text-zinc-400 truncate">Đối chiếu Rank &amp; Chiến lực thật</div>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => setLightboxProofUrl(job.details.proof_image)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-[11px] font-bold text-white cursor-pointer shrink-0"
                          >
                            <Eye size={12} /> Phóng to
                          </button>
                        </div>
                      )}
                      {job.details?.quote_revision_requested && (
                        <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-[11px] text-amber-300 flex items-start gap-2">
                          <AlertTriangle size={14} className="shrink-0 mt-0.5 text-amber-400" />
                          <span>
                            Đã gửi yêu cầu khách sửa thông số: <strong>{job.details.quote_revision_reason}</strong>
                          </span>
                        </div>
                      )}
                      {job.details?.note && (
                        <div>
                          <span className="text-zinc-400 block mb-1">Ghi chú của khách</span>
                          <p className="text-[11px] text-zinc-300 italic bg-black/25 rounded-lg p-2 border border-white/5">
                            &ldquo;{job.details.note}&rdquo;
                          </p>
                        </div>
                      )}
                    </div>
                  )}
                  {job.status === 'AWAITING_QUOTE' ? (
                    <div className="pt-2.5 border-t border-white/10 space-y-3">
                      {!isRequestingRevision ? (
                        <>
                          <div>
                            <label className="text-[11px] font-bold uppercase text-amber-300 block mb-1.5">
                              Báo giá tiền công bạn muốn nhận (VNĐ) <span className="text-red-500">*</span>
                            </label>
                            <input
                              type="text"
                              inputMode="numeric"
                              pattern="[0-9]*"
                              placeholder="VD: 250000"
                              value={quoteAmountInput}
                              onChange={(e) => setQuoteAmountInput(e.target.value.replace(/\D/g, ''))}
                              className="w-full min-h-[44px] bg-zinc-950 border border-amber-500/40 rounded-xl px-3.5 py-2 text-base sm:text-sm text-white font-mono font-bold outline-none focus:border-amber-400"
                            />
                          </div>
                          {Number(quoteAmountInput || 0) > 0 && (() => {
                            const qAmt = Number(quoteAmountInput || 0);
                            const feeAmt = Math.round((qAmt * platformFeePercent) / 100);
                            const totalCustomer = qAmt + feeAmt;
                            return (
                              <div className="p-2.5 rounded-lg bg-zinc-950 border border-white/10 space-y-1 text-[11px]">
                                <div className="flex justify-between">
                                  <span className="text-zinc-400">Tiền công bạn nhận:</span>
                                  <span className="font-mono font-bold text-emerald-400">{qAmt.toLocaleString('vi-VN')} đ</span>
                                </div>
                                <div className="flex justify-between">
                                  <span className="text-zinc-400">Phí sàn ({platformFeePercent}%):</span>
                                  <span className="font-mono text-cyan-300">+{feeAmt.toLocaleString('vi-VN')} đ</span>
                                </div>
                                <div className="flex justify-between pt-1 border-t border-white/10">
                                  <span className="text-zinc-300 font-semibold">Tổng khách thanh toán:</span>
                                  <span className="font-mono font-bold text-white">{totalCustomer.toLocaleString('vi-VN')} đ</span>
                                </div>
                              </div>
                            );
                          })()}

                          {/* Đề xuất đổi Cục Top nếu mục tiêu ban đầu quá khó */}
                          <div className="p-3 rounded-xl bg-zinc-950/80 border border-zinc-800 space-y-2.5">
                            <label className="flex items-center gap-2 cursor-pointer select-none">
                              <input
                                type="checkbox"
                                checked={proposeBadgeSwitch}
                                onChange={(e) => {
                                  setProposeBadgeSwitch(e.target.checked);
                                  if (!e.target.checked) setProposedBadgeId('');
                                }}
                                className="w-4 h-4 rounded border-zinc-600 bg-zinc-900 text-amber-500 focus:ring-0"
                              />
                              <span className="text-xs font-bold text-zinc-200">
                                Đề xuất đổi Cục Top phù hợp hơn (nếu mục tiêu quá cao)
                              </span>
                            </label>
                            {proposeBadgeSwitch && (
                              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                                {AOV_TOP_BADGES.filter((b) => b.id !== job.details?.target_badge).map((b) => {
                                  const selected = proposedBadgeId === b.id;
                                  return (
                                    <button
                                      key={b.id}
                                      type="button"
                                      title={b.tooltip}
                                      onClick={() => setProposedBadgeId(b.id)}
                                      className={`relative p-2 rounded-xl border text-center transition-all cursor-pointer flex flex-col items-center justify-center gap-1.5 min-h-[82px] touch-manipulation ${
                                        selected
                                          ? 'bg-amber-500/15 border-amber-400 ring-1 ring-amber-400/50 text-white shadow-md shadow-amber-500/10'
                                          : 'bg-zinc-900/80 border-zinc-800 text-zinc-300 hover:border-zinc-600 hover:bg-zinc-900'
                                      }`}
                                    >
                                      {selected && (
                                        <CheckCircle2
                                          size={12}
                                          className="text-amber-400 absolute top-1.5 right-1.5 shrink-0"
                                        />
                                      )}
                                      <img
                                        src={b.image}
                                        alt={b.label}
                                        className="w-8 h-8 object-contain shrink-0"
                                      />
                                      <span className="text-[11px] font-bold leading-tight line-clamp-2">
                                        {b.label}
                                      </span>
                                    </button>
                                  );
                                })}
                              </div>
                            )}
                            <div>
                              <input
                                type="text"
                                value={quoteNoteInput}
                                onChange={(e) => setQuoteNoteInput(e.target.value)}
                                placeholder="Ghi chú báo giá / lý do đề xuất cho khách (tùy chọn)..."
                                className="w-full min-h-[40px] bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-base sm:text-xs text-zinc-200 outline-none focus:border-cyan-500"
                              />
                            </div>
                          </div>

                          <div className="flex justify-end">
                            <button
                              type="button"
                              onClick={() => setIsRequestingRevision(true)}
                              className="inline-flex items-center gap-1.5 text-[11px] font-bold text-amber-400 hover:text-amber-300 cursor-pointer py-1"
                            >
                              <AlertTriangle size={13} />
                              <span>Thông số sai ảnh? Yêu cầu khách sửa lại</span>
                            </button>
                          </div>
                        </>
                      ) : (
                        <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                              <AlertTriangle size={14} /> Yêu cầu khách sửa thông số
                            </span>
                            <button
                              type="button"
                              onClick={() => setIsRequestingRevision(false)}
                              className="text-[11px] font-semibold text-zinc-400 hover:text-white cursor-pointer"
                            >
                              Quay lại báo giá
                            </button>
                          </div>
                          <textarea
                            rows={2}
                            value={revisionReasonInput}
                            onChange={(e) => setRevisionReasonInput(e.target.value)}
                            placeholder="VD: Trong ảnh bạn đang Kim Cương II và lực chiến 3.200, không phải Tinh Anh..."
                            className="w-full bg-zinc-950 border border-amber-500/40 rounded-xl px-3 py-2 text-base sm:text-xs text-white outline-none focus:border-amber-400"
                          />
                          <button
                            type="button"
                            disabled={submittingRevision || revisionReasonInput.trim().length < 5}
                            onClick={handleRequestQuoteRevision}
                            className="w-full min-h-[40px] px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-extrabold flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
                          >
                            {submittingRevision ? <Loader2 size={14} className="animate-spin" /> : <AlertTriangle size={14} />}
                            <span>Gửi yêu cầu chỉnh sửa cho khách</span>
                          </button>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-white/10">
                      <span className="text-zinc-400 font-medium">Thu nhập nhận được</span>
                      <span className="font-extrabold text-emerald-400 font-mono text-base tracking-tight">
                        {new Intl.NumberFormat('vi-VN').format(getBoosterOrderValue(job.pricing))} đ
                      </span>
                    </div>
                  )}
                </div>

                {/* KHỐI 2: CHECKLIST TÙY CHỌN MỞ RỘNG (TÁCH RIÊNG RÕ RÀNG) */}
                {addonItems.length > 0 && (
                  <div className="rounded-xl border border-cyan-500/25 bg-cyan-950/15 overflow-hidden">
                    <div className="px-3.5 py-2.5 bg-cyan-500/10 border-b border-cyan-500/20 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-cyan-300">
                        <Sparkles className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                        <span>Tùy chọn mở rộng kèm theo</span>
                      </div>
                      <span className="px-2 py-0.5 rounded-full bg-cyan-500/15 border border-cyan-400/30 text-[10px] font-bold text-cyan-200 shrink-0">
                        {addonItems.length} yêu cầu
                      </span>
                    </div>

                    <ol className="divide-y divide-white/5">
                      {addonItems.map((item, idx) => (
                        <li key={item.key} className="px-3.5 py-2.5 flex items-start gap-2.5">
                          <span
                            aria-hidden="true"
                            className={`mt-0.5 w-5 h-5 rounded-md font-extrabold text-[11px] leading-none flex items-center justify-center shrink-0 tabular-nums ${
                              ADDON_NUMBER_BADGE_STYLES[idx % ADDON_NUMBER_BADGE_STYLES.length]
                            }`}
                          >
                            {idx + 1}
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-semibold text-white">
                                {item.title}
                              </span>
                              {item.badge && (
                                <span className="text-[10px] font-mono text-zinc-400 shrink-0">
                                  {item.badge}
                                </span>
                              )}
                            </div>
                            {item.content}
                          </div>
                        </li>
                      ))}
                    </ol>
                  </div>
                )}
              </div>
            );
          })()}

          {acceptModal.job &&
            ((acceptModal.job.serviceType || '').toLowerCase().includes('keo-rank') ||
              (acceptModal.job.details?.service_slug || '').toLowerCase() === 'keo-rank') && (
              <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/25 text-[11px] text-amber-200 space-y-1.5">
                <div className="font-extrabold text-amber-300 flex items-center gap-1.5">
                  <ShieldAlert className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span>Quy định Kéo Rank (2 bên đã thống nhất):</span>
                </div>
                <ul className="list-disc pl-4 space-y-0.5 text-amber-100/90">
                  <li>Khách troll/AFK: chụp lịch sử trận/replay gửi Admin đối soát, không phạt Booster.</li>
                  <li>Dừng giữa chừng (gói theo Rank): quyết toán theo từng chặng Rank đã đạt thực tế.</li>
                </ul>
              </div>
            )}

          <div className="p-2.5 sm:p-3 rounded-xl bg-blue-500/10 border border-blue-500/20 text-[11px] text-blue-300 flex items-center gap-2.5">
            <ShieldCheck className="w-4 h-4 text-blue-400 shrink-0" />
            <span>
              {acceptModal.job && (acceptModal.job.serviceType === 'COACHING' || acceptModal.job.details?.is_coaching)
                ? 'Cam kết chốt lịch đúng giờ, hướng dẫn tận tâm trong phòng Voice Discord và không giao dịch ngoài nền tảng LEORANK.'
                : 'Cam kết bảo mật tài khoản khách hàng và không giao dịch ngoài nền tảng LEORANK.'}
            </span>
          </div>
          </div>

          <DialogFooter className="grid grid-cols-2 sm:flex sm:items-center sm:justify-end gap-2.5 px-4 sm:px-6 py-3.5 border-t border-white/10 bg-zinc-950/95 shrink-0 pb-[max(0.875rem,env(safe-area-inset-bottom))] sm:space-x-0">
            <button
              type="button"
              onClick={() => setAcceptModal((prev) => ({ ...prev, isOpen: false }))}
              className="w-full sm:w-auto min-h-[42px] px-4 py-2 rounded-xl text-xs font-semibold text-zinc-300 hover:text-white bg-zinc-900 hover:bg-zinc-800 border border-white/10 transition-colors cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="button"
              disabled={
                !!processingId ||
                (acceptModal.job?.status === 'AWAITING_QUOTE' &&
                  (isRequestingRevision || Number(quoteAmountInput || 0) < 10000))
              }
              onClick={confirmAccept}
              className="w-full sm:w-auto min-h-[42px] px-4 sm:px-5 py-2 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 transition-all shadow-lg shadow-emerald-600/30 flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer whitespace-nowrap"
            >
              {processingId ? <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" /> : <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
              <span>
                {acceptModal.job?.status === 'AWAITING_QUOTE'
                  ? 'Gửi báo giá & Nhận đơn'
                  : acceptModal.mode === 'APPROVE'
                    ? 'Nhận đơn ngay'
                    : 'Nhận việc'}
              </span>
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <TransferOrderModal
        isOpen={Boolean(transferModalJob)}
        onClose={() => setTransferModalJob(null)}
        orderId={transferModalJob?._id || ''}
        orderCode={transferModalJob?.orderCode}
        orderStatus={transferModalJob?.status}
        onSuccess={() => {
          setTransferModalJob(null);
          fetchJobs();
        }}
      />

      <ImageLightbox
        isOpen={Boolean(lightboxProofUrl)}
        src={lightboxProofUrl || ''}
        alt="Ảnh chụp màn hình Tướng trong game"
        title="Ảnh xác minh thông số Tướng & Rank"
        onClose={() => setLightboxProofUrl(null)}
      />
    </div>
  );
}
