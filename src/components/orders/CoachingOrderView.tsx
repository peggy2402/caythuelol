'use client';

import {
  BrainCircuit,
  Clock,
  Video,
  ShieldCheck,
  Save,
  Loader2,
  MessageSquare,
  Gamepad2,
  FileText,
  CheckSquare,
  Square,
  Calendar,
  CalendarClock,
  CheckCircle2,
  AlertTriangle,
  Download,
  UserCheck,
  X,
  BellRing,
  Headphones,
  HeadphoneOff,
  MicOff,
  MonitorUp,
  Lock,
} from 'lucide-react';
import { useState, useEffect } from 'react';
import { toast } from 'sonner';
import CoachingTimeline from '@/components/orders/CoachingTimeline';
import DiscordConnectBanner from '@/components/common/DiscordConnectBanner';

function downloadCoachingIcs(params: {
  orderCode: string;
  gameName: string;
  coachingLabel: string;
  startAt: Date;
  hours: number;
  discordId?: string;
  discordInviteUrl?: string;
}) {
  const pad = (n: number) => String(n).padStart(2, '0');
  const fmt = (d: Date) =>
    `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}Z`;
  const endAt = new Date(params.startAt.getTime() + Math.max(1, params.hours) * 60 * 60 * 1000);
  const url = typeof window !== 'undefined' ? window.location.href : 'https://www.leorankgg.vn';
  const descParts = [
    `Hinh thuc: ${params.coachingLabel}`,
    params.discordId ? `Discord: ${params.discordId}` : '',
    params.discordInviteUrl ? `Phong Voice Discord: ${params.discordInviteUrl}` : '',
    `Chi tiet don: ${url}`,
  ].filter(Boolean);
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//LEORANK//Coaching Scheduler//VI',
    'BEGIN:VEVENT',
    `UID:leorank-coaching-${params.orderCode}-${params.startAt.getTime()}@leorankgg.vn`,
    `DTSTAMP:${fmt(new Date())}`,
    `DTSTART:${fmt(params.startAt)}`,
    `DTEND:${fmt(endAt)}`,
    `SUMMARY:[LEORANK] Coaching 1-1 ${params.gameName} - #${params.orderCode}`,
    ...(params.discordInviteUrl ? [`LOCATION:${params.discordInviteUrl}`] : []),
    `DESCRIPTION:${descParts.join('\\n')}`,
    `URL:${params.discordInviteUrl || url}`,
    'BEGIN:VALARM',
    'TRIGGER:-PT30M',
    'ACTION:DISPLAY',
    `DESCRIPTION:Buoi Coaching #${params.orderCode} bat dau sau 30 phut!`,
    'END:VALARM',
    'BEGIN:VALARM',
    'TRIGGER:-PT10M',
    'ACTION:DISPLAY',
    `DESCRIPTION:Buoi Coaching #${params.orderCode} bat dau sau 10 phut!`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([lines], { type: 'text/calendar;charset=utf-8' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `leorank-coaching-${params.orderCode}.ics`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(link.href);
}

interface CoachingOrderViewProps {
  order: any;
  isBooster?: boolean;
  vodLink?: string;
  setVodLink?: (link: string) => void;
  onUpdateVodLink?: () => void;
  isUpdatingVod?: boolean;
}

export default function CoachingOrderView({ 
  order, 
  isBooster,
  vodLink,
  setVodLink,
  onUpdateVodLink,
  isUpdatingVod
}: CoachingOrderViewProps) {
  const [liveDetails, setLiveDetails] = useState<any>(order.details || {});
  useEffect(() => {
    setLiveDetails(order.details || {});
  }, [order.details]);

  const details = liveDetails;
  const { coaching_type, coaching_type_label, hours, unit, coaching_goals } = details || {};
  const COACHING_TYPE_LABELS: Record<string, string> = {
    LIVE_COACHING: 'Kèm Trực Tiếp (Live)',
    VOD_REVIEW: 'Phân Tích Replay (VOD)',
    DUO_COACHING: 'Thực Chiến Cùng Coach',
    CUSTOM_ROADMAP: 'Soi Hồ Sơ & Sửa Lỗi Tổng Thể (OP.GG / Tracker)',
  };
  const resolvedCoachingLabel =
    coaching_type_label || COACHING_TYPE_LABELS[coaching_type] || coaching_type || 'Coaching 1-1';
  const resolvedUnit = unit || 'Giờ';

  const [scheduleState, setScheduleState] = useState(details.schedule || []);
  const [isUpdatingSchedule, setIsUpdatingSchedule] = useState(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [isAppleDevice, setIsAppleDevice] = useState<boolean>(false);
  const [calendarSaved, setCalendarSaved] = useState<boolean>(false);
  const [rescheduleModalOpen, setRescheduleModalOpen] = useState(false);
  const [rescheduleDate, setRescheduleDate] = useState<string>(() => {
    const base = details?.scheduled_start_at
      ? new Date(details.scheduled_start_at)
      : new Date(Date.now() + 2 * 60 * 60 * 1000);
    return base.toISOString().split('T')[0];
  });
  const [rescheduleTime, setRescheduleTime] = useState<string>('20:00');
  const [rescheduleReason, setRescheduleReason] = useState<string>('');

  const isOrderFinalized = ['COMPLETED', 'SETTLED', 'CANCELLED', 'REFUNDED'].includes(
    String(order?.status || '').toUpperCase(),
  );

  useEffect(() => {
    if (isOrderFinalized) return;
    const hasActiveVoice = Object.values(
      (details?.voice_attendance?.participants || {}) as Record<string, any>,
    ).some((p: any) => Boolean(p?.inVoice));
    const intervalMs = hasActiveVoice ? 1000 : 15_000;
    const timer = setInterval(() => setNowMs(Date.now()), intervalMs);
    return () => clearInterval(timer);
  }, [details?.voice_attendance?.participants, isOrderFinalized]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const ua = navigator.userAgent || '';
    setIsAppleDevice(/iPhone|iPad|iPod|Macintosh/i.test(ua));
    try {
      const saved = localStorage.getItem(`coaching_cal_saved_${order._id}_${details?.scheduled_start_at || ''}`);
      setCalendarSaved(saved === '1');
    } catch {}
  }, [order._id, details?.scheduled_start_at]);

  const markCalendarSaved = () => {
    setCalendarSaved(true);
    try {
      localStorage.setItem(`coaching_cal_saved_${order._id}_${details?.scheduled_start_at || ''}`, '1');
    } catch {}
  };

  const formatVoiceDuration = (totalSec: number) => {
    const s = Math.max(0, Math.floor(totalSec));
    const pad = (n: number) => String(n).padStart(2, '0');
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const remS = s % 60;
    return `${pad(h)}:${pad(m)}:${pad(remS)}`;
  };

  const runCoachingAction = async (payload: {
    action: 'confirm_schedule' | 'propose_reschedule' | 'accept_reschedule' | 'checkin';
    proposedStartAt?: string;
    reason?: string;
  }) => {
    setActionLoading(payload.action);
    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
      const res = await fetch(`/api/orders/${order._id}/coaching-action`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Không thể cập nhật lịch Coaching');
      }
      if (data.details) {
        setLiveDetails(data.details);
      }
      toast.success(data.message || 'Đã cập nhật lịch Coaching thành công!');
      if (payload.action === 'propose_reschedule') {
        setRescheduleModalOpen(false);
        setRescheduleReason('');
      }
    } catch (err: any) {
      toast.error(err.message || 'Lỗi khi thao tác lịch Coaching');
    } finally {
      setActionLoading(null);
    }
  };

  const handleSubmitReschedule = () => {
    if (!rescheduleDate || !rescheduleTime) {
      toast.error('Vui lòng chọn ngày và giờ đề xuất mới');
      return;
    }
    const iso = new Date(`${rescheduleDate}T${rescheduleTime}:00+07:00`).toISOString();
    runCoachingAction({
      action: 'propose_reschedule',
      proposedStartAt: iso,
      reason: rescheduleReason.trim(),
    });
  };

  const scheduledDateObj = details?.scheduled_start_at ? new Date(details.scheduled_start_at) : null;
  const scheduledStartMs =
    scheduledDateObj && !Number.isNaN(scheduledDateObj.getTime()) ? scheduledDateObj.getTime() : null;
  const scheduleStatus: string = details?.schedule_status || (scheduledStartMs ? 'PENDING_CONFIRM' : 'UNSET');
  const pendingReschedule = details?.pending_reschedule || null;
  const rescheduleCount = Number(details?.reschedule_count || 0);
  const canCheckIn = Boolean(scheduledStartMs && nowMs >= scheduledStartMs - 30 * 60 * 1000);
  const isPastGracePeriod = Boolean(scheduledStartMs && nowMs >= scheduledStartMs + 15 * 60 * 1000);
  const voiceParticipantsList = Object.values(
    (details?.voice_attendance?.participants || {}) as Record<string, any>,
  );
  const voiceCustomer = voiceParticipantsList.find(
    (p: any) => p?.roleHint === 'CUSTOMER' && (p?.inVoice || (p?.totalSeconds || 0) > 0 || (p?.joinCount || 0) > 0),
  );
  const voiceBooster = voiceParticipantsList.find(
    (p: any) => p?.roleHint === 'BOOSTER' && (p?.inVoice || (p?.totalSeconds || 0) > 0 || (p?.joinCount || 0) > 0),
  );
  const effectiveCustomerCheckinAt =
    details?.customer_checkin_at || voiceCustomer?.joinedAt || voiceCustomer?.lastEventAt || null;
  const effectiveBoosterCheckinAt =
    details?.booster_checkin_at || voiceBooster?.joinedAt || voiceBooster?.lastEventAt || null;
  const myCheckedIn = isBooster ? Boolean(effectiveBoosterCheckinAt) : Boolean(effectiveCustomerCheckinAt);
  const otherCheckedIn = isBooster ? Boolean(effectiveCustomerCheckinAt) : Boolean(effectiveBoosterCheckinAt);
  const isActiveOrder = ['PAID', 'APPROVED', 'IN_PROGRESS'].includes(order.status);
  const orderCodeDisplay = order.orderCode || order._id?.slice(-6)?.toUpperCase() || 'COACH';
  const gameDisplay = String(details?.game || order.snapshot?.gameCode || 'LOL').toUpperCase();

  const toggleSession = async (index: number) => {
    if (!isBooster) return;
    
    const newSchedule = [...scheduleState];
    newSchedule[index] = { ...newSchedule[index], isCompleted: !newSchedule[index].isCompleted };
    setScheduleState(newSchedule);
    
    setIsUpdatingSchedule(true);
    try {
        const res = await fetch(`/api/orders/${order._id}/schedule`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ schedule: newSchedule })
        });
        if (!res.ok) throw new Error();
        toast.success('Cập nhật trạng thái buổi học thành công');
    } catch (e) {
        toast.error('Lỗi khi cập nhật trạng thái');
        setScheduleState(details.schedule || []); // Revert on error
    }
    setIsUpdatingSchedule(false);
  };

  return (
    <div id="coaching-schedule-section" className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
        {/* Main Card */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 sm:p-6 relative overflow-hidden">
            <div className="absolute top-0 left-0 w-32 h-32 bg-sky-500/5 rounded-full blur-3xl -translate-x-1/2 -translate-y-1/2 pointer-events-none"></div>

            <div className="relative z-10">
                <div className="flex justify-between items-start mb-6">
                    <h3 className="text-lg font-bold text-white flex items-center gap-2">
                        <BrainCircuit className="w-5 h-5 text-sky-500" /> 
                        Thông tin buổi Coaching
                    </h3>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="bg-zinc-950/50 p-4 rounded-xl border border-zinc-800">
                        <div className="text-[10px] text-zinc-500 uppercase font-bold tracking-wider mb-1">Loại hình Coaching</div>
                        <div className="text-base font-bold text-white">
                            {resolvedCoachingLabel}
                        </div>
                    </div>
                    <div className="bg-zinc-950/50 p-4 rounded-xl border border-zinc-800">
                        <div className="text-[10px] text-zinc-500 uppercase font-bold tracking-wider mb-1">Thời lượng</div>
                        <div className="text-base font-bold text-white flex items-center gap-2">
                            <Clock size={16} className="text-sky-400" />
                            {hours || 'N/A'} {resolvedUnit}
                        </div>
                    </div>
                </div>

                {Array.isArray(coaching_goals) && coaching_goals.length > 0 && (
                    <div className="mt-4 flex flex-wrap gap-1.5">
                        {coaching_goals.map((goal: string, idx: number) => (
                            <span
                                key={idx}
                                className="px-2.5 py-1 rounded-lg bg-sky-500/10 border border-sky-500/25 text-[11px] font-semibold text-sky-300"
                            >
                                {goal}
                            </span>
                        ))}
                    </div>
                )}

                {/* Lịch Bắt Đầu, Điểm Danh Check-in & Đổi Lịch (Chống bùng kèo / No-Show) */}
                {scheduledDateObj && scheduledStartMs && (
                    <div className="mt-6 p-4 rounded-2xl bg-zinc-950/80 border border-sky-500/25 space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-zinc-800/80">
                            <div className="flex items-center gap-2">
                                <CalendarClock className="w-4 h-4 text-sky-400 shrink-0" />
                                <span className="text-xs font-extrabold uppercase tracking-wider text-zinc-200">
                                    Lịch Hẹn &amp; Điểm Danh Coaching
                                </span>
                            </div>
                            <span
                                className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-bold border ${
                                    scheduleStatus === 'CONFIRMED'
                                        ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35'
                                        : scheduleStatus === 'PENDING_RESCHEDULE'
                                          ? 'bg-amber-500/15 text-amber-300 border-amber-500/35'
                                          : 'bg-sky-500/15 text-sky-300 border-sky-500/35'
                                }`}
                            >
                                {scheduleStatus === 'CONFIRMED'
                                    ? 'Đã chốt lịch chính thức'
                                    : scheduleStatus === 'PENDING_RESCHEDULE'
                                      ? 'Chờ xác nhận đổi lịch'
                                      : 'Chờ Coach xác nhận lịch'}
                            </span>
                        </div>

                        {/* Thời gian bắt đầu & các nút kết nối / báo thức (luôn gọn trong card mọi màn hình) */}
                        <div className="space-y-3">
                            <div className="flex flex-wrap items-baseline justify-between gap-2">
                                <div className="space-y-0.5">
                                    <div className="text-[11px] text-zinc-400">Thời gian bắt đầu (GMT+7):</div>
                                    <div className="text-base sm:text-lg font-black text-white font-mono whitespace-nowrap">
                                        {scheduledDateObj.toLocaleString('vi-VN', {
                                            hour: '2-digit',
                                            minute: '2-digit',
                                            day: '2-digit',
                                            month: '2-digit',
                                            year: 'numeric',
                                        })}
                                    </div>
                                </div>
                                <div className="text-[11px] font-medium text-zinc-400">
                                    {scheduledStartMs > nowMs
                                        ? (() => {
                                              const diffMin = Math.ceil((scheduledStartMs - nowMs) / 60000);
                                              const h = Math.floor(diffMin / 60);
                                              const m = diffMin % 60;
                                              return h > 0 ? `Còn ${h} giờ ${m} phút nữa bắt đầu` : `Còn ${m} phút nữa bắt đầu`;
                                          })()
                                        : isPastGracePeriod
                                          ? 'Đã quá giờ bắt đầu hơn 15 phút'
                                          : 'Đang trong khung giờ bắt đầu (thời gian chờ 15 phút)'}
                                </div>
                            </div>

                            {scheduleStatus === 'CONFIRMED' && (() => {
                                const pad = (n: number) => String(n).padStart(2, '0');
                                const fmt = (d: Date) =>
                                    `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}Z`;
                                const endAt = new Date(
                                    scheduledDateObj.getTime() + Math.max(1, Number(hours || 1)) * 60 * 60 * 1000,
                                );
                                const title = `[LEORANK] Coaching 1-1 ${gameDisplay} - #${orderCodeDisplay}`;
                                const desc = `Hình thức: ${resolvedCoachingLabel}${details?.discord_id ? ` | Discord: ${details.discord_id}` : ''}${details?.discord_invite_url ? ` | Phòng Voice: ${details.discord_invite_url}` : ''}`;
                                const googleCalUrl = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(title)}&dates=${fmt(scheduledDateObj)}/${fmt(endAt)}&details=${encodeURIComponent(desc)}${details?.discord_invite_url ? `&location=${encodeURIComponent(details.discord_invite_url)}` : ''}`;

                                const primaryVoiceUrl = details?.discord_deep_link || details?.discord_invite_url;

                                return (
                                    <div className="space-y-3">
                                        {/* Kết nối Discord 1 chạm để Bot tự kéo vào Server, mở quyền Private & nhắn DM */}
                                        <DiscordConnectBanner compact />

                                        {!isOrderFinalized && (
                                          <div className="flex flex-wrap items-center gap-2">
                                              {primaryVoiceUrl && (
                                                  <a
                                                      href={primaryVoiceUrl}
                                                      target="_blank"
                                                      rel="noopener noreferrer"
                                                      className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-extrabold transition-colors shadow-md shadow-indigo-600/25 whitespace-nowrap"
                                                  >
                                                      <Headphones className="w-3.5 h-3.5 shrink-0" />
                                                      <span>Vào phòng Voice Discord</span>
                                                  </a>
                                              )}

                                              {details?.discord_deep_link && details?.discord_invite_url && (
                                                  <a
                                                      href={details.discord_invite_url}
                                                      target="_blank"
                                                      rel="noopener noreferrer"
                                                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs font-semibold text-zinc-300 hover:text-white transition-colors whitespace-nowrap"
                                                  >
                                                      <MessageSquare className="w-3.5 h-3.5 shrink-0 text-indigo-400" />
                                                      <span>Link mời dự phòng</span>
                                                  </a>
                                              )}

                                              <a
                                                  href={googleCalUrl}
                                                  target="_blank"
                                                  rel="noopener noreferrer"
                                                  onClick={markCalendarSaved}
                                                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-xs font-bold text-emerald-300 transition-colors whitespace-nowrap"
                                              >
                                                  <Calendar className="w-3.5 h-3.5 shrink-0" />
                                                  <span>+ Google Calendar</span>
                                              </a>
                                          </div>
                                        )}

                                        {(details?.discord_room_private || details?.discord_event_id) && (
                                            <div className="flex flex-wrap items-center gap-2 text-[11px]">
                                                {details?.discord_room_private && (
                                                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-500/10 border border-indigo-500/25 text-indigo-300 font-semibold">
                                                        <Lock className="w-3 h-3 shrink-0" />
                                                        Phòng Voice Riêng Tư (Chỉ Học viên &amp; Coach)
                                                    </span>
                                                )}
                                                {details?.discord_event_id && (
                                                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/25 text-emerald-300 font-semibold">
                                                        <BellRing className="w-3 h-3 shrink-0" />
                                                        Đã tạo Discord Scheduled Event tự nhắc lịch
                                                    </span>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                );
                            })()}
                        </div>

                        {/* Yêu cầu đổi lịch đang chờ duyệt */}
                        {scheduleStatus === 'PENDING_RESCHEDULE' && pendingReschedule?.proposedStartAt && (
                            <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/35 space-y-2.5">
                                <div className="flex items-start gap-2 text-xs text-amber-200">
                                    <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                                    <div className="space-y-1">
                                        <div>
                                            <strong>{pendingReschedule.proposedBy === 'BOOSTER' ? 'Coach' : 'Học viên'}</strong> đề xuất đổi sang:{' '}
                                            <span className="font-mono font-bold text-white">
                                                {new Date(pendingReschedule.proposedStartAt).toLocaleString('vi-VN', {
                                                    hour: '2-digit',
                                                    minute: '2-digit',
                                                    day: '2-digit',
                                                    month: '2-digit',
                                                    year: 'numeric',
                                                })}
                                            </span>
                                            {pendingReschedule.isUrgent && (
                                                <span className="ml-1.5 px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 text-[10px] font-bold">
                                                    Báo gấp &lt; 2h
                                                </span>
                                            )}
                                        </div>
                                        {pendingReschedule.reason && (
                                            <div className="text-[11px] text-amber-100/80">
                                                Lý do: {pendingReschedule.reason}
                                            </div>
                                        )}
                                    </div>
                                </div>

                                {isActiveOrder &&
                                    ((pendingReschedule.proposedBy === 'BOOSTER' && !isBooster) ||
                                        (pendingReschedule.proposedBy === 'CUSTOMER' && isBooster)) && (
                                        <div className="flex flex-wrap gap-2">
                                            <button
                                                type="button"
                                                disabled={Boolean(actionLoading)}
                                                onClick={() => runCoachingAction({ action: 'accept_reschedule' })}
                                                className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                                            >
                                                {actionLoading === 'accept_reschedule' ? (
                                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                                ) : (
                                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                                )}
                                                <span>Đồng ý lịch mới</span>
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setRescheduleModalOpen(true)}
                                                className="px-3.5 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-bold cursor-pointer"
                                            >
                                                Đề xuất giờ khác
                                            </button>
                                        </div>
                                    )}
                            </div>
                        )}

                        {/* Trạng thái Điểm danh Check-in & Chấm công thực tế trong phòng Voice Discord */}
                        {scheduleStatus === 'CONFIRMED' && (() => {
                            const voiceParticipants = Object.values(
                                (details?.voice_attendance?.participants || {}) as Record<string, any>,
                            );

                            return (
                                <div className="space-y-2.5">
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                                        <div className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 ${effectiveCustomerCheckinAt ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300' : 'bg-zinc-900/70 border-zinc-800 text-zinc-400'}`}>
                                            <span className="font-semibold">Học viên:</span>
                                            <span className="font-mono text-[11px] font-bold">
                                                {effectiveCustomerCheckinAt
                                                    ? `${voiceCustomer?.inVoice ? 'Đang trong Voice' : 'Đã sẵn sàng'} (${new Date(effectiveCustomerCheckinAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })})`
                                                    : 'Chưa vào phòng'}
                                            </span>
                                        </div>
                                        <div className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 ${effectiveBoosterCheckinAt ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300' : 'bg-zinc-900/70 border-zinc-800 text-zinc-400'}`}>
                                            <span className="font-semibold">Coach:</span>
                                            <span className="font-mono text-[11px] font-bold">
                                                {effectiveBoosterCheckinAt
                                                    ? `${voiceBooster?.inVoice ? 'Đang trong Voice' : 'Đã sẵn sàng'} (${new Date(effectiveBoosterCheckinAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })})`
                                                    : 'Chưa vào phòng'}
                                            </span>
                                        </div>
                                    </div>

                                    {details?.discord_voice_channel_id && (
                                        <div className="p-3 rounded-xl bg-zinc-900/80 border border-indigo-500/25 space-y-2">
                                            <div className="flex items-center justify-between gap-2 text-[11px]">
                                                <span className="font-bold text-indigo-300 inline-flex items-center gap-1.5">
                                                    <Headphones className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                                                    <span>Chấm công phòng Voice Discord (Tự động)</span>
                                                </span>
                                                <span className="text-[10px] text-zinc-500">
                                                    {isOrderFinalized ? 'Đã chốt sổ thời lượng' : 'Chống gian lận điểm danh ảo'}
                                                </span>
                                            </div>

                                            {voiceParticipants.length > 0 ? (
                                                <div className="space-y-1.5">
                                                    {voiceParticipants.map((p: any) => {
                                                        const liveExtra =
                                                            !isOrderFinalized && p.inVoice && p.joinedAt
                                                                ? Math.max(0, Math.floor((nowMs - new Date(p.joinedAt).getTime()) / 1000))
                                                                : 0;
                                                        const totalSec = Number(p.totalSeconds || 0) + liveExtra;
                                                        return (
                                                            <div
                                                                key={p.discordUserId}
                                                                className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5 sm:gap-2 px-2.5 py-2 sm:py-1.5 rounded-lg bg-zinc-950/90 border border-zinc-800 text-[11px]"
                                                            >
                                                                <div className="flex items-center gap-2 min-w-0 flex-1">
                                                                    <span
                                                                        className={`w-2 h-2 rounded-full shrink-0 ${
                                                                            !isOrderFinalized && p.inVoice
                                                                                ? 'bg-emerald-400 animate-pulse'
                                                                                : 'bg-zinc-600'
                                                                        }`}
                                                                    />
                                                                    <span className="font-mono font-bold text-white truncate">
                                                                        {p.displayName || p.username}
                                                                    </span>
                                                                    <span className="px-1.5 py-0.5 rounded bg-zinc-800 text-[10px] text-zinc-400 whitespace-nowrap shrink-0">
                                                                        {p.roleHint === 'CUSTOMER' ? 'Học viên' : 'Coach'}
                                                                    </span>
                                                                    {!isOrderFinalized && p.inVoice && p.isStreaming && (
                                                                        <span
                                                                            title="Đang chia sẻ màn hình (Share Screen)"
                                                                            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-cyan-500/15 border border-cyan-500/35 text-[10px] text-cyan-300 font-semibold whitespace-nowrap shrink-0"
                                                                        >
                                                                            <MonitorUp className="w-3 h-3 shrink-0" />
                                                                            <span className="hidden sm:inline">Share</span>
                                                                        </span>
                                                                    )}
                                                                    {!isOrderFinalized && p.inVoice && p.isDeafened ? (
                                                                        <span
                                                                            title="Đang tắt loa (Deafened)"
                                                                            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-rose-500/15 border border-rose-500/35 text-[10px] text-rose-300 font-semibold whitespace-nowrap shrink-0"
                                                                        >
                                                                            <HeadphoneOff className="w-3 h-3 shrink-0" />
                                                                            <span className="hidden sm:inline">Tắt loa</span>
                                                                        </span>
                                                                    ) : !isOrderFinalized && p.inVoice && p.isMuted ? (
                                                                        <span
                                                                            title="Đang tắt mic (Muted)"
                                                                            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-500/15 border border-amber-500/35 text-[10px] text-amber-300 font-semibold whitespace-nowrap shrink-0"
                                                                        >
                                                                            <MicOff className="w-3 h-3 shrink-0" />
                                                                            <span className="hidden sm:inline">Tắt mic</span>
                                                                        </span>
                                                                    ) : null}
                                                                </div>
                                                                <div className="flex items-center gap-2 shrink-0 font-mono pl-4 sm:pl-0">
                                                                    <span className="text-emerald-400 font-bold whitespace-nowrap">
                                                                        {formatVoiceDuration(totalSec)}
                                                                    </span>
                                                                    <span className="text-[10px] text-zinc-500 whitespace-nowrap">
                                                                        ({p.joinCount || 1} lần vào)
                                                                    </span>
                                                                </div>
                                                            </div>
                                                        );
                                                    })}

                                                    {/* Thanh tiến độ thời lượng 2 bên cùng học trong phòng Voice (ngưỡng 80% để hoàn thành) */}
                                                    {(() => {
                                                        const va = details?.voice_attendance || {};
                                                        const bookedSec = Math.max(1, Number(hours || 1)) * 3600;
                                                        const liveOverlapExtra =
                                                            !isOrderFinalized && va.overlapStartedAt
                                                                ? Math.max(0, Math.floor((nowMs - new Date(va.overlapStartedAt).getTime()) / 1000))
                                                                : 0;
                                                        const liveOverlapSec = Number(va.overlapSeconds || 0) + liveOverlapExtra;
                                                        const pct = Math.min(100, Math.round((liveOverlapSec / bookedSec) * 100));
                                                        const isEligible = Boolean(details?.eligible_auto_complete) || pct >= 80;

                                                        return (
                                                            <div className="pt-2 mt-1 border-t border-zinc-800/80 space-y-1.5">
                                                                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                                                                    <span className="text-zinc-400 font-semibold">
                                                                        Thời lượng 2 bên học chung:
                                                                    </span>
                                                                    <div className="flex items-center gap-2">
                                                                        <span className="font-mono font-bold text-cyan-300 tabular-nums">
                                                                            {formatVoiceDuration(liveOverlapSec)} / {formatVoiceDuration(bookedSec)} ({pct}%)
                                                                        </span>
                                                                        {isEligible && (
                                                                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-[10px] font-bold">
                                                                                <CheckCircle2 className="w-3 h-3 shrink-0" />
                                                                                Đủ điều kiện hoàn thành
                                                                            </span>
                                                                        )}
                                                                    </div>
                                                                </div>
                                                                <div className="w-full h-1.5 rounded-full bg-zinc-800 overflow-hidden">
                                                                    <div
                                                                        className={`h-full rounded-full transition-all duration-500 ${
                                                                            isEligible
                                                                                ? 'bg-gradient-to-r from-emerald-500 to-teal-400'
                                                                                : 'bg-gradient-to-r from-indigo-500 to-cyan-400'
                                                                        }`}
                                                                        style={{ width: `${pct}%` }}
                                                                    />
                                                                </div>
                                                            </div>
                                                        );
                                                    })()}
                                                </div>
                                            ) : (
                                                <p className="text-[11px] text-zinc-500">
                                                    Chưa có ai vào phòng Voice Discord (0 phút). Bot sẽ tự động ghi nhận chính xác số phút ngay khi Học viên &amp; Coach vào phòng.
                                                </p>
                                            )}
                                        </div>
                                    )}
                                </div>
                            );
                        })()}

                        {/* Cảnh báo No-Show sau 15 phút */}
                        {scheduleStatus === 'CONFIRMED' && isPastGracePeriod && myCheckedIn && !otherCheckedIn && (
                            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/35 text-[11.5px] text-rose-200 flex items-start gap-2">
                                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                                <span>
                                    Đã quá 15 phút mà {isBooster ? 'Học viên' : 'Coach'} chưa điểm danh. Bạn đã có bằng chứng check-in đúng giờ — có thể đề xuất đổi lịch hoặc bấm <strong>Khiếu nại / Báo sự cố</strong> ở đầu trang để Admin xử lý Escrow.
                                </span>
                            </div>
                        )}

                        {/* Cảnh báo quá hạn 24 giờ chưa bắt đầu buổi Coaching */}
                        {order?.status === 'APPROVED' &&
                            (Boolean(details?.customer_can_cancel_overdue) ||
                                nowMs - scheduledStartMs >= 24 * 60 * 60 * 1000) &&
                            Number(details?.voice_attendance?.overlapSeconds || 0) < 60 && (
                                <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/35 text-[11.5px] text-rose-200 flex items-start gap-2 leading-relaxed">
                                    <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                                    <span>
                                        <strong className="text-rose-300">Đơn Coaching đã quá hạn 24 giờ chưa bắt đầu:</strong>{' '}
                                        {isBooster
                                            ? 'Hãy dùng "Đề xuất đổi lịch" để chốt giờ học bù mới với Học viên, hoặc Học viên hiện đã có quyền Hủy đơn & Hoàn tiền 100%.'
                                            : 'Bạn có thể bấm "Hủy đơn & Hoàn tiền 100%" ở đầu trang để nhận lại toàn bộ tiền về ví ngay lập tức, hoặc "Đề xuất đổi lịch" nếu muốn học bù cùng Coach.'}
                                    </span>
                                </div>
                            )}

                        {/* Cảnh báo nếu giờ hẹn dự kiến đã trôi qua nhưng Coach chưa bấm Chốt lịch */}
                        {isActiveOrder &&
                            scheduleStatus === 'PENDING_CONFIRM' &&
                            scheduledStartMs < nowMs - 5 * 60 * 1000 && (
                                <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/35 text-[11.5px] text-amber-200 flex items-start gap-2 leading-relaxed">
                                    <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                                    <span>
                                        <strong className="text-amber-300">Giờ hẹn dự kiến đã trôi qua:</strong> Không thể chốt lịch trong quá khứ. Vui lòng bấm <strong>Đề xuất đổi lịch</strong> bên dưới để chọn khung giờ mới cho cả 2 bên.
                                    </span>
                                </div>
                            )}

                        {/* Thanh hành động chính */}
                        {isActiveOrder && (
                            <div className="flex flex-wrap items-center gap-2 pt-1">
                                {scheduleStatus === 'PENDING_CONFIRM' && isBooster && (
                                    <button
                                        type="button"
                                        disabled={
                                            Boolean(actionLoading) ||
                                            scheduledStartMs < nowMs - 5 * 60 * 1000
                                        }
                                        onClick={() => runCoachingAction({ action: 'confirm_schedule' })}
                                        title={
                                            scheduledStartMs < nowMs - 5 * 60 * 1000
                                                ? 'Giờ hẹn đã qua — hãy dùng Đề xuất đổi lịch để chọn giờ mới'
                                                : undefined
                                        }
                                        className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-md shadow-emerald-600/20 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                                    >
                                        {actionLoading === 'confirm_schedule' ? (
                                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                        ) : (
                                            <CheckCircle2 className="w-3.5 h-3.5" />
                                        )}
                                        <span>Chấp nhận &amp; Chốt lịch này</span>
                                    </button>
                                )}

                                {scheduleStatus === 'CONFIRMED' && !myCheckedIn && (
                                    <button
                                        type="button"
                                        disabled={!canCheckIn || Boolean(actionLoading)}
                                        onClick={() => runCoachingAction({ action: 'checkin' })}
                                        title={canCheckIn ? 'Xác nhận bạn đã sẵn sàng vào buổi học' : 'Mở trước giờ học 30 phút'}
                                        className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:bg-zinc-800 disabled:text-zinc-500 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed transition-colors"
                                    >
                                        {actionLoading === 'checkin' ? (
                                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                        ) : (
                                            <UserCheck className="w-3.5 h-3.5" />
                                        )}
                                        <span>
                                            {canCheckIn ? 'Điểm danh sẵn sàng (Check-in)' : 'Check-in (mở trước 30 phút)'}
                                        </span>
                                    </button>
                                )}

                                {rescheduleCount < 2 && (
                                    <button
                                        type="button"
                                        onClick={() => setRescheduleModalOpen(true)}
                                        className="px-3.5 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 hover:text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                                    >
                                        <Calendar className="w-3.5 h-3.5 text-amber-400" />
                                        <span>Đề xuất đổi lịch ({rescheduleCount}/2)</span>
                                    </button>
                                )}
                            </div>
                        )}
                    </div>
                )}

                {/* Additional Info Section */}
                <div className="mt-6 p-4 bg-zinc-950/50 rounded-xl border border-zinc-800 space-y-3">
                    <h4 className="text-xs font-bold text-zinc-500 uppercase tracking-wider flex items-center gap-2">
                        Thông tin bổ sung
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {details.discord_id && (
                            <div className="flex items-center gap-3 p-3 bg-zinc-900 rounded-lg border border-zinc-800">
                                <div className="p-2 bg-indigo-500/10 rounded-lg"><MessageSquare className="w-4 h-4 text-indigo-400" /></div>
                                <div>
                                    <div className="text-[10px] text-zinc-500 uppercase">Discord ID</div>
                                    <div className="font-mono text-sm text-white select-all">{details.discord_id}</div>
                                </div>
                            </div>
                        )}
                        {details.riot_id && (
                            <div className="flex items-center gap-3 p-3 bg-zinc-900 rounded-lg border border-zinc-800">
                                <div className="p-2 bg-red-500/10 rounded-lg"><Gamepad2 className="w-4 h-4 text-red-400" /></div>
                                <div>
                                    <div className="text-[10px] text-zinc-500 uppercase">Riot ID</div>
                                    <div className="font-mono text-sm text-white select-all">{details.riot_id}</div>
                                </div>
                            </div>
                        )}
                        {details.note && (
                            <div className="col-span-1 md:col-span-2 flex gap-3 p-3 bg-zinc-900 rounded-lg border border-zinc-800">
                                <div className="p-2 bg-zinc-700/10 rounded-lg h-fit"><FileText className="w-4 h-4 text-zinc-400" /></div>
                                <div>
                                    <div className="text-[10px] text-zinc-500 uppercase">Ghi chú từ học viên</div>
                                    <div className="text-sm text-zinc-300 italic">{details.note}</div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                {/* Session Checklist Status */}
                {scheduleState.length > 0 && (
                    <div className="mt-6">
                         <div className="flex justify-between items-center mb-2">
                            <h4 className="text-sm font-bold text-zinc-400 uppercase">Trạng thái buổi học</h4>
                            {isUpdatingSchedule && <Loader2 className="w-3 h-3 animate-spin text-zinc-500" />}
                        </div>
                        <div className="space-y-2">
                            {scheduleState.map((session: any, idx: number) => (
                                <div 
                                    key={session.id || idx} 
                                    className={`flex flex-col sm:flex-row sm:items-center justify-between p-3 rounded-lg border transition-all gap-3 ${
                                        session.isCompleted 
                                            ? 'bg-green-900/10 border-green-500/20' 
                                            : 'bg-zinc-950 border-zinc-800'
                                    }`}
                                >
                                    <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-3">
                                        <div className={`text-sm font-bold ${session.isCompleted ? 'text-green-400' : 'text-white'}`}>
                                            {session.displayDate}
                                        </div>
                                        <div className="text-xs font-mono text-zinc-500 bg-zinc-900 px-2 py-0.5 rounded border border-zinc-800 self-start sm:self-center">
                                            {session.start} - {session.end}
                                        </div>
                                    </div>
                                    
                                    <div className="w-full sm:w-auto flex justify-end">
                                    {isBooster && (
                                        <button 
                                            onClick={() => toggleSession(idx)}
                                            className={`flex items-center gap-2 text-xs font-bold px-3 py-1.5 rounded-md transition-colors ${
                                                session.isCompleted 
                                                    ? 'bg-green-500/20 text-green-400 hover:bg-green-500/30' 
                                                    : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700 hover:text-white'
                                            }`}
                                        >
                                            {session.isCompleted ? (
                                                <><CheckSquare className="w-4 h-4" /> Đã xong</>
                                            ) : (
                                                <><Square className="w-4 h-4" /> Đánh dấu xong</>
                                            )}
                                        </button>
                                    )}
                                    
                                    {!isBooster && (
                                        <span className={`text-xs font-bold px-2 py-1 rounded ${session.isCompleted ? 'text-green-400 bg-green-500/10' : 'text-zinc-500 bg-zinc-800'}`}>
                                            {session.isCompleted ? 'Đã hoàn thành' : 'Chưa diễn ra'}
                                        </span>
                                    )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Timeline Visualization */}
                {details?.schedule && details.schedule.length > 0 && (
                    <div className="mt-6">
                        <CoachingTimeline schedule={details.schedule} />
                    </div>
                )}

                {/* VOD Link Section */}
                {details?.vod_link && (
                    <div className="mt-6">
                        <h4 className="text-sm font-bold text-zinc-400 uppercase mb-2">Video buổi học (VOD)</h4>
                        <div className="bg-zinc-950/50 p-4 rounded-xl border border-zinc-800 flex items-center justify-between gap-4">
                            <div className="flex items-center gap-3 min-w-0">
                                <Video className="w-5 h-5 text-red-500 shrink-0" />
                                <a 
                                    href={details.vod_link} 
                                    target="_blank" 
                                    rel="noopener noreferrer"
                                    className="text-sky-400 hover:text-sky-300 hover:underline truncate"
                                >
                                    {details.vod_link}
                                </a>
                            </div>
                            <a 
                                href={details.vod_link} 
                                target="_blank" 
                                rel="noopener noreferrer"
                                className="px-3 py-1.5 bg-red-600 hover:bg-red-500 text-white text-xs font-bold rounded-lg transition-colors whitespace-nowrap"
                            >
                                Xem ngay
                            </a>
                        </div>
                    </div>
                )}

                {/* Booster VOD Update Form */}
                {isBooster && ['IN_PROGRESS', 'COMPLETED'].includes(order.status) && (
                    <div className="mt-6">
                        <h4 className="text-sm font-bold text-zinc-400 uppercase mb-2">Cập nhật Link VOD</h4>
                        <div className="flex flex-col sm:flex-row gap-2">
                            <input 
                                type="text" 
                                value={vodLink} 
                                onChange={(e) => setVodLink && setVodLink(e.target.value)}
                                placeholder="https://youtube.com/..."
                                className="flex-1 bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-white focus:border-blue-500 outline-none"
                            />
                            <button onClick={onUpdateVodLink} disabled={isUpdatingVod} className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold rounded-lg transition-colors disabled:opacity-50 flex items-center gap-2">
                                {isUpdatingVod ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                                Lưu
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>

        {/* Commitment Badge */}
        <div className="flex items-center gap-3 p-4 rounded-xl bg-sky-900/10 border border-sky-500/20 text-sky-200">
            <ShieldCheck className="w-5 h-5 shrink-0 text-sky-400" />
            <p className="text-sm">
                {isBooster
                    ? 'Hãy vào phòng Voice Discord đúng giờ để Bot tự động ghi nhận thời lượng học chung (≥80% gói) và đảm bảo giải ngân Escrow thuận lợi.'
                    : 'Buổi Coaching sẽ được thực hiện bởi Coach giàu kinh nghiệm qua Discord Voice & Share Screen, giúp bạn cải thiện kỹ năng và tư duy chiến thuật hiệu quả.'}
            </p>
        </div>

        {/* Custom Dark Gaming Modal Đề Xuất Đổi Lịch */}
        {rescheduleModalOpen && (
            <div
                className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4"
                onClick={() => !actionLoading && setRescheduleModalOpen(false)}
            >
                <div
                    className="w-full max-w-md rounded-2xl bg-zinc-950 border border-zinc-800 p-5 shadow-2xl space-y-4"
                    onClick={(e) => e.stopPropagation()}
                >
                    <div className="flex items-center justify-between gap-2 pb-3 border-b border-zinc-800">
                        <div className="flex items-center gap-2">
                            <div className="w-8 h-8 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
                                <CalendarClock className="w-4 h-4" />
                            </div>
                            <div>
                                <h4 className="text-sm font-extrabold text-white">Đề Xuất Đổi Lịch Coaching</h4>
                                <p className="text-[11px] text-zinc-400">Miễn phí khi báo trước ≥ 2 giờ (tối đa 2 lần/đơn)</p>
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={() => setRescheduleModalOpen(false)}
                            className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 cursor-pointer"
                        >
                            <X className="w-4 h-4" />
                        </button>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="text-xs font-bold text-zinc-300 block mb-1">Ngày mới</label>
                            <input
                                type="date"
                                value={rescheduleDate}
                                min={new Date().toISOString().split('T')[0]}
                                onChange={(e) => setRescheduleDate(e.target.value)}
                                className="w-full bg-zinc-900 border border-zinc-700 focus:border-amber-400 rounded-xl px-3 py-2 text-xs text-white outline-none [color-scheme:dark]"
                            />
                        </div>
                        <div>
                            <label className="text-xs font-bold text-zinc-300 block mb-1">Giờ mới (GMT+7)</label>
                            <input
                                type="time"
                                value={rescheduleTime}
                                onChange={(e) => setRescheduleTime(e.target.value)}
                                className="w-full bg-zinc-900 border border-zinc-700 focus:border-amber-400 rounded-xl px-3 py-2 text-xs text-white font-mono outline-none [color-scheme:dark]"
                            />
                        </div>
                    </div>

                    <div>
                        <label className="text-xs font-bold text-zinc-300 block mb-1">Lý do đổi lịch</label>
                        <textarea
                            rows={2}
                            value={rescheduleReason}
                            onChange={(e) => setRescheduleReason(e.target.value)}
                            placeholder="VD: Mình có việc đột xuất, xin phép dời sang 21h tối mai..."
                            className="w-full bg-zinc-900 border border-zinc-700 focus:border-amber-400 rounded-xl px-3 py-2 text-xs text-white placeholder-zinc-500 outline-none resize-none"
                        />
                    </div>

                    <div className="flex items-center justify-end gap-2 pt-2">
                        <button
                            type="button"
                            disabled={Boolean(actionLoading)}
                            onClick={() => setRescheduleModalOpen(false)}
                            className="px-4 py-2 rounded-xl text-xs font-bold text-zinc-400 hover:text-white cursor-pointer"
                        >
                            Hủy
                        </button>
                        <button
                            type="button"
                            disabled={Boolean(actionLoading)}
                            onClick={handleSubmitReschedule}
                            className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                        >
                            {actionLoading === 'propose_reschedule' && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                            <span>Gửi đề xuất đổi lịch</span>
                        </button>
                    </div>
                </div>
            </div>
        )}
    </div>
  );
}