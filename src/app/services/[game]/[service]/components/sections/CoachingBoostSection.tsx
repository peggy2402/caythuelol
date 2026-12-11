'use client';

import React, { useEffect, useMemo, useState } from 'react';
import DiscordConnectBanner from '@/components/common/DiscordConnectBanner';
import {
  BoosterWorkingSchedule,
  generateWorkingScheduleNote,
  isFullTime247Schedule,
} from '@/lib/booster-helpers';
import {
  AlertTriangle,
  BrainCircuit,
  MonitorPlay,
  Video,
  Users,
  Compass,
  Clock,
  MessageSquare,
  Gamepad2,
  Link2,
  ShieldCheck,
  Minus,
  Plus,
  CheckCircle2,
  Globe,
  ChevronDown,
  FileText,
  Sparkles,
} from 'lucide-react';

export type CoachingTypeKey = 'LIVE_COACHING' | 'VOD_REVIEW' | 'DUO_COACHING' | 'CUSTOM_ROADMAP';

export interface CoachingModeOption {
  id: CoachingTypeKey;
  label: string;
  shortDesc: string;
  badge?: string;
}

export const COACHING_MODES: CoachingModeOption[] = [
  {
    id: 'LIVE_COACHING',
    label: 'Kèm Trực Tiếp (Live)',
    shortDesc: 'Share màn hình qua Discord, Coach chỉ dẫn xử lý tình huống & macro theo thời gian thực.',
    badge: 'Phổ biến nhất',
  },
  {
    id: 'VOD_REVIEW',
    label: 'Phân Tích Replay (VOD)',
    shortDesc: 'Mổ xẻ chi tiết từng pha di chuyển, sai lầm vị trí & quyết định từ ván đấu bạn gửi.',
  },
  {
    id: 'DUO_COACHING',
    label: 'Thực Chiến Cùng Coach',
    shortDesc: 'Vào trận đấu cùng Coach để thực hành giao tiếp, phối hợp & sửa lỗi ngay trong game.',
  },
  {
    id: 'CUSTOM_ROADMAP',
    label: 'Soi Hồ Sơ & Sửa Lỗi Tổng Thể (OP.GG / Tracker)',
    shortDesc: 'Coach kiểm tra 20 trận gần nhất trên OP.GG / Tracker.gg, chỉ ra lỗi hay mắc và chốt bể tướng/đặc vụ tủ + bài tập cải thiện.',
  },
];

function getCoachingGoalSuggestions(gameCode: string): string[] {
  const g = (gameCode || 'LOL').toUpperCase();
  if (g.includes('VAL')) {
    return [
      'Crosshair Placement & Aim',
      'Kiểm soát Map & Economy',
      'Cách dùng Utility / Lineup',
      'Entry & Trade Kill',
      'Clutch & Đọc bài đối thủ',
      'Tối ưu bể Đặc vụ (Agent Pool)',
    ];
  }
  if (['AOV', 'LIENQUAN', 'LQM', 'ARENA_OF_VALOR'].includes(g)) {
    return [
      'Di chuyển & Gank đầu trận',
      'Kiểm soát Mục tiêu (Rồng / Caesar)',
      'Đọc bản đồ & Tránh bị bắt lẻ',
      'Chọn vị trí Giao tranh tổng',
      'Lên đồ & Phù hiệu theo kèo',
      'Tư duy Đi Rừng / Mid',
    ];
  }
  if (g.includes('TFT')) {
    return [
      'Quản lý Kinh tế & Chuỗi thắng/thua',
      'Chơi Flex Meta & Xoay bài',
      'Tối ưu Trang bị & Lõi Nâng Cấp',
      'Scout & Xếp vị trí chống khắc chế',
      'Fast 8 / Fast 9 chuẩn nhịp',
    ];
  }
  return [
    'Đi đường & Kiểm soát lính (Wave)',
    'Tư duy Macro & Xoay bản đồ',
    'Kiểm soát Tầm nhìn & Mục tiêu',
    'Chọn vị trí Giao tranh tổng',
    'Tối ưu bể Tướng (Champion Pool)',
    'Đọc rừng & Tránh bị gank',
  ];
}

interface CoachingBoostSectionProps {
  gameCode: string;
  gameName: string;
  coachingType: CoachingTypeKey;
  setCoachingType: (type: CoachingTypeKey) => void;
  coachingHours: number;
  setCoachingHours: (hours: number) => void;
  coachingUnit: string;
  unitPrice: number;
  discordId: string;
  setDiscordId: (val: string) => void;
  coachingRiotId: string;
  setCoachingRiotId: (val: string) => void;
  coachingVodLink: string;
  setCoachingVodLink: (val: string) => void;
  selectedGoals: string[];
  setSelectedGoals: (goals: string[]) => void;
  orderNote: string;
  setOrderNote: (note: string) => void;
  coachingDate: string;
  setCoachingDate: (date: string) => void;
  coachingTime: string;
  setCoachingTime: (time: string) => void;
  currentServerObj: any;
  setIsServerModalOpen: (open: boolean) => void;
  selectedBoosterId?: string;
  onDiscordStatusChange?: (connected: boolean, username?: string) => void;
  onScheduleConflictChange?: (conflictMessage: string | null) => void;
}

interface BusySlotItem {
  orderId: string;
  orderCode: string;
  startAt: string;
  endAt: string;
  bufferEndAt: string;
  startLabel: string;
  endLabel: string;
  bufferEndLabel: string;
  hours: number;
}

export function CoachingBoostSection({
  gameCode,
  gameName,
  coachingType,
  setCoachingType,
  coachingHours,
  setCoachingHours,
  coachingUnit,
  unitPrice,
  discordId,
  setDiscordId,
  coachingRiotId,
  setCoachingRiotId,
  coachingVodLink,
  setCoachingVodLink,
  selectedGoals,
  setSelectedGoals,
  orderNote,
  setOrderNote,
  coachingDate,
  setCoachingDate,
  coachingTime,
  setCoachingTime,
  currentServerObj,
  setIsServerModalOpen,
  selectedBoosterId,
  onDiscordStatusChange,
  onScheduleConflictChange,
}: CoachingBoostSectionProps) {
  const [busySlots, setBusySlots] = useState<BusySlotItem[]>([]);
  const [coachWorkingSchedule, setCoachWorkingSchedule] =
    useState<BoosterWorkingSchedule | null>(null);
  const [loadingSlots, setLoadingSlots] = useState(false);

  useEffect(() => {
    if (!selectedBoosterId || !coachingDate) {
      setBusySlots([]);
      setCoachWorkingSchedule(null);
      return;
    }
    let active = true;
    setLoadingSlots(true);
    fetch(`/api/boosters/${selectedBoosterId}/coaching-busy-slots?date=${encodeURIComponent(coachingDate)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active) return;
        setBusySlots(Array.isArray(data?.slots) ? data.slots : []);
        setCoachWorkingSchedule(data?.workingSchedule || null);
      })
      .catch(() => {
        if (active) {
          setBusySlots([]);
          setCoachWorkingSchedule(null);
        }
      })
      .finally(() => {
        if (active) setLoadingSlots(false);
      });
    return () => {
      active = false;
    };
  }, [selectedBoosterId, coachingDate]);

  // Kiểm tra khung giờ khách chọn có nằm ngoài Lịch làm việc của Coach hay không (Cảnh báo mềm)
  const workingHoursNotice = useMemo(() => {
    if (!coachWorkingSchedule || !coachingDate || !coachingTime) return null;
    if (isFullTime247Schedule(coachWorkingSchedule)) return null;

    const startDate = new Date(`${coachingDate}T${coachingTime}:00+07:00`);
    if (Number.isNaN(startDate.getTime())) return null;

    // 1. Kiểm tra Thứ trong tuần (GMT+7)
    const dayNames = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
    const vnDayIdx = new Date(startDate.getTime() + 7 * 3600 * 1000).getUTCDay();
    const selectedDayCode = dayNames[vnDayIdx];
    const allowedDays = (coachWorkingSchedule.daysOfWeek || []).map((d) =>
      String(d).toUpperCase().replace('THỨ ', 'T')
    );

    const scheduleLabel =
      coachWorkingSchedule.note ||
      generateWorkingScheduleNote(
        coachWorkingSchedule.fromTime,
        coachWorkingSchedule.toTime,
        coachWorkingSchedule.daysOfWeek,
        coachWorkingSchedule.isFullTime
      );

    if (allowedDays.length > 0 && allowedDays.length < 7 && !allowedDays.includes(selectedDayCode)) {
      return `Ngày bạn chọn (${selectedDayCode}) nằm ngoài lịch làm việc thường lệ của Coach (${scheduleLabel}). Coach vẫn có thể nhận nếu rảnh hoặc đề xuất đổi giờ — bạn có thể chọn ngày trong ca trực để được chốt lịch nhanh hơn.`;
    }

    // 2. Kiểm tra khung giờ hàng ngày (hỗ trợ cả ca đêm vắt qua nửa đêm VD 23:00 -> 04:00)
    const parseMinutes = (hhmm?: string) => {
      if (!hhmm || !/^\d{1,2}:\d{2}$/.test(hhmm.trim())) return null;
      const [h, m] = hhmm.trim().split(':').map(Number);
      return h * 60 + m;
    };
    const fromMin = parseMinutes(coachWorkingSchedule.fromTime);
    const toMin = parseMinutes(coachWorkingSchedule.toTime);
    const selMin = parseMinutes(coachingTime);

    if (fromMin !== null && toMin !== null && selMin !== null && fromMin !== toMin) {
      const isOvernight = toMin < fromMin;
      const inWindow = isOvernight
        ? selMin >= fromMin || selMin <= toMin
        : selMin >= fromMin && selMin <= toMin;
      if (!inWindow) {
        return `Giờ bạn chọn (${coachingTime}) nằm ngoài khung giờ làm việc thường lệ của Coach (${coachWorkingSchedule.fromTime} – ${coachWorkingSchedule.toTime}). Coach vẫn có thể nhận nếu sắp xếp được, hoặc bạn chọn giờ trong ca trực để được chốt nhanh nhất.`;
      }
    }
    return null;
  }, [coachWorkingSchedule, coachingDate, coachingTime]);

  const conflictMessage = useMemo(() => {
    if (!busySlots.length || !coachingDate || !coachingTime) return null;
    const startDate = new Date(`${coachingDate}T${coachingTime}:00+07:00`);
    if (Number.isNaN(startDate.getTime())) return null;
    const newStartMs = startDate.getTime();
    const newBufferEndMs = newStartMs + (Math.max(1, coachingHours) * 60 + 15) * 60 * 1000;

    for (const slot of busySlots) {
      const existStartMs = new Date(slot.startAt).getTime();
      const existBufferEndMs = new Date(slot.bufferEndAt).getTime();
      if (newStartMs < existBufferEndMs && newBufferEndMs > existStartMs) {
        return `Khung giờ bạn chọn bị trùng với lịch Coaching của Coach (${slot.startLabel} – ${slot.endLabel}, nghỉ đệm 15p tới ${slot.bufferEndLabel}). Vui lòng chọn giờ khác hoặc đổi Coach khác!`;
      }
    }
    return null;
  }, [busySlots, coachingDate, coachingTime, coachingHours]);

  useEffect(() => {
    if (onScheduleConflictChange) {
      onScheduleConflictChange(conflictMessage);
    }
  }, [conflictMessage, onScheduleConflictChange]);
  const isValorant = (gameCode || '').toUpperCase().includes('VAL');
  const isAov = ['AOV', 'LIENQUAN', 'LQM', 'ARENA_OF_VALOR'].includes((gameCode || '').toUpperCase());
  const goalSuggestions = getCoachingGoalSuggestions(gameCode);
  const quickQuantities = [1, 2, 3, 5];

  const getModeIcon = (id: CoachingTypeKey) => {
    switch (id) {
      case 'LIVE_COACHING':
        return MonitorPlay;
      case 'VOD_REVIEW':
        return Video;
      case 'DUO_COACHING':
        return Users;
      case 'CUSTOM_ROADMAP':
        return Compass;
    }
  };

  const toggleGoal = (goal: string) => {
    if (selectedGoals.includes(goal)) {
      setSelectedGoals(selectedGoals.filter((g) => g !== goal));
    } else {
      setSelectedGoals([...selectedGoals, goal]);
    }
  };

  return (
    <div className="space-y-6">
      {/* Banner cam kết không cần mật khẩu */}
      <div className="p-3.5 sm:p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-start gap-3">
        <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center shrink-0">
          <ShieldCheck className="w-5 h-5 text-emerald-400" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-xs sm:text-sm font-extrabold text-emerald-300">
            An toàn tuyệt đối — Không cần mật khẩu tài khoản game
          </div>
          <p className="text-[11px] sm:text-xs text-zinc-300 mt-0.5 leading-relaxed">
            Huấn luyện Coaching 1-1 {gameName} được thực hiện trực tiếp qua Discord Voice &amp; Share Screen. Học viên tự chơi trên máy của mình — không bao giờ phải chia sẻ mật khẩu!
          </p>
        </div>
      </div>

      {/* 1. Chọn Hình Thức Coaching */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <h3 className="text-sm sm:text-base font-extrabold text-white flex items-center gap-2">
            <BrainCircuit className="w-4 h-4 text-sky-400 shrink-0" />
            <span>1. Chọn Hình Thức Huấn Luyện</span>
          </h3>
          <span className="text-[11px] font-semibold text-zinc-400 whitespace-nowrap">
            1-1 với Coach Thách Đấu / Radiant
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {COACHING_MODES.map((mode) => {
            const Icon = getModeIcon(mode.id);
            const active = coachingType === mode.id;
            return (
              <button
                key={mode.id}
                type="button"
                onClick={() => setCoachingType(mode.id)}
                className={`p-3.5 sm:p-4 rounded-2xl border text-left transition-all cursor-pointer flex flex-col gap-2 ${
                  active
                    ? 'bg-sky-500/15 border-sky-400/70 shadow-[0_0_24px_rgba(56,189,248,0.18)]'
                    : 'bg-zinc-950/70 border-zinc-800 hover:border-zinc-700 hover:bg-zinc-900/70'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <div
                      className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 border ${
                        active
                          ? 'bg-sky-500/20 border-sky-400/50 text-sky-300'
                          : 'bg-zinc-900 border-zinc-800 text-zinc-400'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <span className={`text-xs sm:text-sm font-extrabold leading-snug line-clamp-2 ${active ? 'text-white' : 'text-zinc-200'}`}>
                      {mode.label}
                    </span>
                  </div>
                  {mode.badge && (
                    <span className="px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/35 text-[10px] font-bold text-amber-300 whitespace-nowrap shrink-0">
                      {mode.badge}
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-zinc-400 leading-relaxed">{mode.shortDesc}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Chọn Thời Lượng & Máy Chủ */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
        <div className="p-3 sm:p-4 rounded-2xl bg-zinc-950/80 border border-zinc-800 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
            <span className="text-xs font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5 whitespace-nowrap">
              <Clock className="w-3.5 h-3.5 text-sky-400 shrink-0" />
              Thời lượng ({coachingUnit})
            </span>
            <span className="text-xs font-mono font-bold text-cyan-300 whitespace-nowrap">
              {unitPrice.toLocaleString('vi-VN')} đ / {coachingUnit}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setCoachingHours(Math.max(1, coachingHours - 1))}
              disabled={coachingHours <= 1}
              className="w-10 h-10 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 flex items-center justify-center text-white disabled:opacity-40 transition-colors cursor-pointer"
              aria-label="Giảm thời lượng"
            >
              <Minus className="w-4 h-4" />
            </button>
            <div className="flex-1 text-center py-2 rounded-xl bg-zinc-900/90 border border-zinc-800">
              <span className="text-xl font-black font-mono text-white">{coachingHours}</span>
              <span className="text-xs text-zinc-400 ml-1.5 font-semibold">{coachingUnit}</span>
            </div>
            <button
              type="button"
              onClick={() => setCoachingHours(Math.min(20, coachingHours + 1))}
              disabled={coachingHours >= 20}
              className="w-10 h-10 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 flex items-center justify-center text-white disabled:opacity-40 transition-colors cursor-pointer"
              aria-label="Tăng thời lượng"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-4 gap-1.5">
            {quickQuantities.map((qty) => (
              <button
                key={qty}
                type="button"
                onClick={() => setCoachingHours(qty)}
                className={`py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer border ${
                  coachingHours === qty
                    ? 'bg-sky-500/20 border-sky-400/60 text-sky-300'
                    : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white hover:border-zinc-700'
                }`}
              >
                {qty} {coachingUnit.split(' ')[0]}
              </button>
            ))}
          </div>
        </div>

        {/* Cụm máy chủ */}
        <div className="p-3 sm:p-4 rounded-2xl bg-zinc-950/80 border border-zinc-800 flex flex-col justify-between gap-3">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5 mb-2">
              <Globe className="w-3.5 h-3.5 text-cyan-400" />
              Máy chủ (Server)
            </span>
            <p className="text-[11px] text-zinc-500 leading-relaxed">
              Chọn đúng cụm máy chủ bạn đang chơi để ghép Coach cùng khu vực &amp; múi giờ thuận tiện nhất.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setIsServerModalOpen(true)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700/80 hover:border-cyan-500/40 flex items-center justify-between gap-2 text-xs sm:text-sm font-bold text-white transition-all cursor-pointer"
          >
            <span className="truncate">
              {currentServerObj?.name || currentServerObj?.code || 'Vietnam (VN)'}
            </span>
            <ChevronDown className="w-4 h-4 text-zinc-400 shrink-0" />
          </button>
        </div>
      </div>

      {/* 3. Kỹ năng / Mục tiêu muốn cải thiện */}
      <div className="p-3 sm:p-4 rounded-2xl bg-zinc-950/80 border border-zinc-800 space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <span className="text-xs font-bold uppercase tracking-wider text-zinc-300 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            Kỹ năng muốn Coach tập trung (Tùy chọn)
          </span>
          {selectedGoals.length > 0 && (
            <span className="text-[11px] font-bold text-sky-300">
              Đã chọn {selectedGoals.length} mục tiêu
            </span>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {goalSuggestions.map((goal) => {
            const active = selectedGoals.includes(goal);
            return (
              <button
                key={goal}
                type="button"
                onClick={() => toggleGoal(goal)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                  active
                    ? 'bg-sky-500/20 border-sky-400/60 text-sky-200'
                    : 'bg-zinc-900/90 border-zinc-800 text-zinc-400 hover:text-white hover:border-zinc-700'
                }`}
              >
                {active && <CheckCircle2 className="w-3.5 h-3.5 text-sky-400 shrink-0" />}
                <span>{goal}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 4. Chọn Ngày & Giờ Bắt Đầu Dự Kiến (Bắt buộc) */}
      <div id="coaching-schedule-box" className="p-3 sm:p-5 rounded-2xl bg-zinc-950/80 border border-sky-500/25 space-y-3.5">
        <div className="flex items-start justify-between gap-2 flex-wrap">
          <div className="min-w-0 flex-1">
            <h3 className="text-sm font-extrabold text-white flex items-start gap-2 leading-snug">
              <Clock className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
              <span>
                Lịch Bắt Đầu Buổi Học Dự Kiến <span className="text-rose-500">*</span>
              </span>
            </h3>
            <p className="text-[11px] text-zinc-400 mt-0.5 leading-relaxed">
              Sau khi Coach chốt lịch, hệ thống tự tạo phòng Voice Discord riêng tư &amp; nhắc lịch tự động (Discord, App, Email). Đổi lịch miễn phí trước 2 giờ.
            </p>
          </div>
          <span className="text-[10.5px] font-bold px-2.5 py-0.5 rounded-full bg-sky-500/15 border border-sky-500/30 text-sky-300 whitespace-nowrap shrink-0">
            <span className="sm:hidden">GMT+7</span>
            <span className="hidden sm:inline">GMT+7 (Việt Nam)</span>
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 min-w-0">
          <div className="min-w-0 w-full">
            <label className="text-xs font-bold text-zinc-300 block mb-1.5">
              Ngày học dự kiến <span className="text-rose-500">*</span>
            </label>
            <div className="w-full min-w-0 overflow-hidden rounded-xl border border-zinc-700 focus-within:border-sky-400 bg-zinc-900 transition-colors">
              <input
                type="date"
                value={coachingDate}
                min={new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' })}
                onChange={(e) => setCoachingDate(e.target.value)}
                className="block w-full max-w-full min-w-0 h-11 appearance-none bg-transparent px-3 py-2 text-base sm:text-sm text-white outline-none [color-scheme:dark]"
              />
            </div>
          </div>
          <div className="min-w-0 w-full">
            <label className="text-xs font-bold text-zinc-300 block mb-1.5">
              Giờ bắt đầu <span className="text-rose-500">*</span>
            </label>
            <div className="w-full min-w-0 overflow-hidden rounded-xl border border-zinc-700 focus-within:border-sky-400 bg-zinc-900 transition-colors">
              <input
                type="time"
                value={coachingTime}
                onChange={(e) => setCoachingTime(e.target.value)}
                className="block w-full max-w-full min-w-0 h-11 appearance-none bg-transparent px-3 py-2 text-base sm:text-sm text-white outline-none font-mono [color-scheme:dark]"
              />
            </div>
          </div>
        </div>

        {/* Hiển thị Lịch làm việc (Working Hours) của Coach đang chọn */}
        {selectedBoosterId && coachWorkingSchedule && (
          <div className="pt-2.5 border-t border-zinc-800/80 flex flex-wrap items-center gap-2 text-[11px]">
            {isFullTime247Schedule(coachWorkingSchedule) ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 font-bold">
                <Clock className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span>Coach làm Full-time 24/7 — Đặt lịch linh hoạt mọi khung giờ</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-cyan-500/10 border border-cyan-500/25 text-cyan-300 font-semibold">
                <Clock className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                <span>
                  Lịch làm việc của Coach:{' '}
                  <strong className="text-white">
                    {coachWorkingSchedule.note ||
                      generateWorkingScheduleNote(
                        coachWorkingSchedule.fromTime,
                        coachWorkingSchedule.toTime,
                        coachWorkingSchedule.daysOfWeek,
                        coachWorkingSchedule.isFullTime
                      )}
                  </strong>
                </span>
              </span>
            )}
          </div>
        )}

        {/* Hiển thị các khung giờ Coach đã kín trong ngày (kèm 15p nghỉ đệm) */}
        {selectedBoosterId && (loadingSlots || busySlots.length > 0) && (
          <div className="pt-3 border-t border-zinc-800/80 space-y-2">
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className="font-bold text-zinc-300 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>Khung giờ Coach đã kín trong ngày (gồm 15p nghỉ đệm):</span>
              </span>
              {loadingSlots && <span className="text-zinc-500">Đang kiểm tra...</span>}
            </div>
            {busySlots.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {busySlots.map((slot) => (
                  <span
                    key={slot.orderId}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-[11px] font-mono font-bold"
                  >
                    <span>
                      {slot.startLabel} – {slot.bufferEndLabel}
                    </span>
                    <span className="text-[10px] font-sans font-semibold text-rose-400/90">Đã kín</span>
                  </span>
                ))}
              </div>
            )}
          </div>
        )}

        {workingHoursNotice && !conflictMessage && (
          <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/35 text-xs text-amber-200 flex items-start gap-2 leading-relaxed">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <span>{workingHoursNotice}</span>
          </div>
        )}

        {conflictMessage && (
          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/40 text-xs text-rose-200 flex items-start gap-2 leading-relaxed">
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            <span>{conflictMessage}</span>
          </div>
        )}
      </div>

      {/* 5. Thông tin liên hệ Coaching (Discord + Riot ID / Ingame + VOD Link) */}
      <div id="coaching-contact-box" className="p-3 sm:p-5 rounded-2xl bg-zinc-950/80 border border-zinc-800 space-y-4">
        <div>
          <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-indigo-400 shrink-0" />
            <span>Thông Tin Kết Nối Buổi Coaching</span>
          </h3>
          <p className="text-[11px] text-zinc-400 mt-0.5 leading-relaxed">
            Kết nối Discord 1 chạm để Bot tự tạo phòng Voice riêng tư, tự thêm vào Server LEORANK và gửi DM nhắc giờ học.
          </p>
        </div>

        <DiscordConnectBanner
          compact
          onStatusChange={(connected, uname) => {
            if (onDiscordStatusChange) onDiscordStatusChange(connected, uname);
            if (connected && uname && !discordId.trim()) setDiscordId(uname);
          }}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="text-xs font-bold text-zinc-300 block mb-1.5">
              Discord ID <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <MessageSquare className="w-4 h-4 text-indigo-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={discordId}
                onChange={(e) => setDiscordId(e.target.value)}
                placeholder="VD: _haruharuki"
                className="w-full bg-zinc-900 border border-zinc-700 focus:border-indigo-400 rounded-xl pl-9 pr-3 py-2.5 text-base sm:text-sm text-white placeholder-zinc-500 outline-none transition-colors"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-zinc-300 block mb-1.5">
              {isAov ? 'Tên nhân vật / Ingame' : 'Riot ID (Ingame#Tag)'}{' '}
              <span className="text-zinc-500 font-normal">(Khuyên nhập)</span>
            </label>
            <div className="relative">
              <Gamepad2 className="w-4 h-4 text-cyan-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={coachingRiotId}
                onChange={(e) => setCoachingRiotId(e.target.value)}
                placeholder={
                  isAov
                    ? 'VD: LeoRankPro'
                    : isValorant
                      ? 'VD: TenZ#NA1'
                      : 'VD: Faker#KR1'
                }
                className="w-full bg-zinc-900 border border-zinc-700 focus:border-cyan-400 rounded-xl pl-9 pr-3 py-2.5 text-base sm:text-sm text-white placeholder-zinc-500 outline-none transition-colors font-mono"
              />
            </div>
          </div>
        </div>

        {coachingType === 'VOD_REVIEW' && (
          <div>
            <label className="text-xs font-bold text-zinc-300 block mb-1.5">
              Link Video / Replay ván đấu (YouTube, Google Drive, Outplayed...)
            </label>
            <div className="relative">
              <Link2 className="w-4 h-4 text-sky-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="url"
                value={coachingVodLink}
                onChange={(e) => setCoachingVodLink(e.target.value)}
                placeholder="https://youtu.be/... (có thể gửi bổ sung sau trong trang đơn hàng)"
                className="w-full bg-zinc-900 border border-zinc-700 focus:border-sky-400 rounded-xl pl-9 pr-3 py-2.5 text-base sm:text-sm text-white placeholder-zinc-500 outline-none transition-colors"
              />
            </div>
          </div>
        )}

        <div>
          <label className="text-xs font-bold text-zinc-300 flex items-center gap-1.5 mb-1.5">
            <FileText className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
            <span>Ghi chú thêm cho Coach (Khung giờ rảnh, vấn đề đang gặp...)</span>
          </label>
          <textarea
            rows={3}
            value={orderNote}
            onChange={(e) => setOrderNote(e.target.value)}
            placeholder="VD: Mình đang kẹt ở rank Bạch Kim, muốn học kiểm soát lính và macro mid-game sau 20h..."
            className="w-full bg-zinc-900 border border-zinc-700 focus:border-cyan-400 rounded-xl px-3 py-2.5 text-base sm:text-sm text-white placeholder-zinc-500 outline-none transition-colors resize-none"
          />
        </div>
      </div>
    </div>
  );
}
