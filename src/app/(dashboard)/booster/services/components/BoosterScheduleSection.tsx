// src/app/(dashboard)/booster/services/components/BoosterScheduleSection.tsx
'use client';

import React from 'react';
import { Clock, Calendar } from 'lucide-react';
import { toast } from 'sonner';
import {
  ALL_WEEKDAYS,
  generateWorkingScheduleNote,
  BoosterWorkingSchedule,
} from '@/lib/booster-helpers';

interface BoosterScheduleSectionProps {
  workingSchedule: BoosterWorkingSchedule;
  onUpdateWorkingSchedule: (partial: Partial<BoosterWorkingSchedule>) => void;
}

const SCHEDULE_PRESETS = [
  {
    shortTitle: 'Full-time 24/7',
    timeRange: 'Cả ngày · Cả tuần',
    from: '00:00',
    to: '23:59',
    fullTime: true,
    allWeek: true,
  },
  {
    shortTitle: 'Full-time',
    timeRange: '08:00 – 23:00',
    from: '08:00',
    to: '23:00',
    fullTime: false,
    allWeek: false,
  },
  {
    shortTitle: 'Hành chính',
    timeRange: '08:00 – 17:30',
    from: '08:00',
    to: '17:30',
    fullTime: false,
    allWeek: false,
  },
  {
    shortTitle: 'Ca Sáng',
    timeRange: '08:00 – 12:00',
    from: '08:00',
    to: '12:00',
    fullTime: false,
    allWeek: false,
  },
  {
    shortTitle: 'Ca Chiều',
    timeRange: '13:30 – 17:30',
    from: '13:30',
    to: '17:30',
    fullTime: false,
    allWeek: false,
  },
  {
    shortTitle: 'Ca Tối',
    timeRange: '19:00 – 23:00',
    from: '19:00',
    to: '23:00',
    fullTime: false,
    allWeek: false,
  },
  {
    shortTitle: 'Ca Đêm',
    timeRange: '23:00 – 04:00',
    from: '23:00',
    to: '04:00',
    fullTime: false,
    allWeek: false,
  },
] as const;

export const BoosterScheduleSection: React.FC<BoosterScheduleSectionProps> = ({
  workingSchedule,
  onUpdateWorkingSchedule,
}) => {
  const cDays = workingSchedule.daysOfWeek || [];
  const isAllWeek = cDays.length === 7;
  const isWeekdaysNoSunday =
    cDays.length === 6 &&
    !cDays.includes('CN') &&
    ['T2', 'T3', 'T4', 'T5', 'T6', 'T7'].every((d) => cDays.includes(d));
  const isWeekendOnly = cDays.length === 2 && cDays.includes('T7') && cDays.includes('CN');

  return (
    <div className="bg-zinc-900/60 border border-zinc-800/80 rounded-3xl p-3.5 sm:p-6 shadow-xl backdrop-blur-md space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-zinc-800">
        <div className="min-w-0">
          <h3 className="text-sm sm:text-base font-black text-white flex items-center gap-2">
            <Clock className="text-cyan-400 w-4 h-4 shrink-0" />
            <span>2. Lịch trực &amp; Thời gian làm việc</span>
          </h3>
          <p className="text-xs text-zinc-400 mt-0.5 leading-relaxed">
            Thiết lập ngày và khung giờ bạn sẵn sàng nhận cày &amp; Coaching 1-1.
          </p>
        </div>
        <span className="hidden sm:inline-flex text-[11px] text-cyan-400 font-bold bg-cyan-500/10 px-3 py-1 rounded-full border border-cyan-500/20 w-fit whitespace-nowrap shrink-0">
          Hiển thị trên Hồ sơ Booster
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 sm:gap-4">
        {/* Cột trái: Chọn ngày & Khung giờ (8 cột) */}
        <div className="lg:col-span-8 space-y-3.5">
          {/* Chọn các ngày làm việc trong tuần */}
          <div className="p-3.5 sm:p-4 rounded-2xl bg-zinc-950/80 border border-zinc-800 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <label className="text-xs font-bold text-white flex items-center gap-1.5">
                <Calendar size={14} className="text-cyan-400 shrink-0" />
                <span>Ngày nhận cày trong tuần</span>
              </label>

              {/* Phím chọn nhanh ngày: 1 hàng cuộn ngang mượt trên mobile */}
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                <button
                  type="button"
                  onClick={() =>
                    onUpdateWorkingSchedule({
                      daysOfWeek: ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'],
                    })
                  }
                  className={`min-h-[34px] px-2.5 sm:px-3 py-1 rounded-xl text-xs font-bold border transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                    isAllWeek
                      ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500'
                      : 'bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-white border-zinc-800'
                  }`}
                >
                  Cả tuần
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateWorkingSchedule({
                      daysOfWeek: ['T2', 'T3', 'T4', 'T5', 'T6', 'T7'],
                    })
                  }
                  className={`min-h-[34px] px-2.5 sm:px-3 py-1 rounded-xl text-xs font-bold border transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                    isWeekdaysNoSunday
                      ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500'
                      : 'bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-white border-zinc-800'
                  }`}
                >
                  T2–T7 (Trừ CN)
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateWorkingSchedule({ daysOfWeek: ['T7', 'CN'] })}
                  className={`min-h-[34px] px-2.5 sm:px-3 py-1 rounded-xl text-xs font-bold border transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                    isWeekendOnly
                      ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500'
                      : 'bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-white border-zinc-800'
                  }`}
                >
                  Cuối tuần
                </button>
              </div>
            </div>

            {/* Nút bấm 7 ngày */}
            <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
              {ALL_WEEKDAYS.map((day) => {
                const isSelected = cDays.includes(day.id);
                return (
                  <button
                    key={day.id}
                    type="button"
                    onClick={() => {
                      const newDays = isSelected
                        ? cDays.filter((d) => d !== day.id)
                        : [...cDays, day.id];
                      if (newDays.length === 0) {
                        toast.warning('Bạn cần chọn ít nhất 1 ngày làm việc');
                        return;
                      }
                      onUpdateWorkingSchedule({ daysOfWeek: newDays });
                    }}
                    className={`min-h-[40px] py-2 rounded-xl text-xs font-black border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-cyan-500/20 border-cyan-500 text-cyan-300 shadow-[0_0_10px_rgba(6,182,212,0.2)]'
                        : 'bg-zinc-900 border-zinc-800 text-zinc-500 hover:text-zinc-300 hover:border-zinc-700'
                    }`}
                  >
                    {day.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Khung giờ hàng ngày */}
          <div className="p-3.5 sm:p-4 rounded-2xl bg-zinc-950/80 border border-zinc-800 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-bold text-white flex items-center gap-1.5 min-w-0">
                <Clock size={14} className="text-cyan-400 shrink-0" />
                <span className="truncate">Khung giờ hàng ngày</span>
              </label>
              <span className="text-xs font-mono font-bold text-cyan-400 whitespace-nowrap shrink-0">
                {workingSchedule.fromTime} → {workingSchedule.toTime}
              </span>
            </div>

            {/* 2 cột song song ngay trên Mobile để tiết kiệm diện tích */}
            <div className="grid grid-cols-2 gap-2.5 sm:gap-3 min-w-0">
              <div className="min-w-0">
                <label className="text-[10px] text-zinc-400 uppercase font-semibold block mb-1">
                  Giờ bắt đầu
                </label>
                <div className="w-full min-w-0 overflow-hidden rounded-xl border border-zinc-700 focus-within:border-cyan-500 bg-zinc-900 transition-colors">
                  <input
                    type="time"
                    value={workingSchedule.fromTime || '08:00'}
                    onChange={(e) =>
                      onUpdateWorkingSchedule({ fromTime: e.target.value, isFullTime: false })
                    }
                    className="block w-full max-w-full min-w-0 h-10 appearance-none bg-transparent px-2.5 sm:px-3 py-2 text-base sm:text-xs text-white font-mono font-bold outline-none cursor-pointer [color-scheme:dark]"
                  />
                </div>
              </div>
              <div className="min-w-0">
                <label className="text-[10px] text-zinc-400 uppercase font-semibold block mb-1">
                  Giờ kết thúc
                </label>
                <div className="w-full min-w-0 overflow-hidden rounded-xl border border-zinc-700 focus-within:border-cyan-500 bg-zinc-900 transition-colors">
                  <input
                    type="time"
                    value={workingSchedule.toTime || '17:30'}
                    onChange={(e) =>
                      onUpdateWorkingSchedule({ toTime: e.target.value, isFullTime: false })
                    }
                    className="block w-full max-w-full min-w-0 h-10 appearance-none bg-transparent px-2.5 sm:px-3 py-2 text-base sm:text-xs text-white font-mono font-bold outline-none cursor-pointer [color-scheme:dark]"
                  />
                </div>
              </div>
            </div>

            {/* Phím chọn nhanh ca: Lưới 2 cột gọn trên mobile (giảm >55% chiều cao, hết khoảng trống thừa!) */}
            <div className="pt-2.5 border-t border-zinc-800/80 space-y-2">
              <span className="text-[10px] text-zinc-400 uppercase font-semibold block tracking-wider">
                Chọn nhanh ca phổ biến
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
                {SCHEDULE_PRESETS.map((item) => {
                  const isActive =
                    (item.fullTime && Boolean(workingSchedule.isFullTime)) ||
                    (workingSchedule.fromTime === item.from &&
                      workingSchedule.toTime === item.to);
                  return (
                    <button
                      key={item.shortTitle}
                      type="button"
                      onClick={() => {
                        const nextDays = item.allWeek
                          ? ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN']
                          : workingSchedule.daysOfWeek || ['T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
                        onUpdateWorkingSchedule({
                          fromTime: item.from,
                          toTime: item.to,
                          isFullTime: item.fullTime,
                          ...(item.allWeek ? { daysOfWeek: nextDays } : {}),
                          note: generateWorkingScheduleNote(
                            item.from,
                            item.to,
                            nextDays,
                            item.fullTime,
                          ),
                        });
                      }}
                      className={`min-h-[46px] px-3 py-2 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-center ${
                        item.fullTime ? 'col-span-2 sm:col-span-1' : ''
                      } ${
                        isActive
                          ? item.fullTime
                            ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500 shadow-[0_0_12px_rgba(16,185,129,0.22)]'
                            : 'bg-cyan-500/15 text-cyan-300 border-cyan-500 shadow-[0_0_10px_rgba(6,182,212,0.2)]'
                          : 'bg-zinc-900/90 hover:bg-zinc-800 text-zinc-200 border-zinc-800 hover:border-zinc-700'
                      }`}
                    >
                      <span className="text-xs font-bold leading-tight truncate">
                        {item.shortTitle}
                      </span>
                      <span
                        className={`text-[10px] font-mono mt-0.5 truncate ${
                          isActive
                            ? item.fullTime
                              ? 'text-emerald-300/90'
                              : 'text-cyan-300/90'
                            : 'text-zinc-500'
                        }`}
                      >
                        {item.timeRange}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Cột phải: Ghi chú hiển thị công khai & Xem trước Huy hiệu (4 cột) */}
        <div className="lg:col-span-4 space-y-3.5">
          <div className="p-3.5 sm:p-4 rounded-2xl bg-zinc-950/80 border border-zinc-800 space-y-3 h-full flex flex-col justify-between">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-bold text-white">Ghi chú hiển thị công khai</label>
                <button
                  type="button"
                  onClick={() => {
                    const autoNote = generateWorkingScheduleNote(
                      workingSchedule.fromTime,
                      workingSchedule.toTime,
                      workingSchedule.daysOfWeek,
                    );
                    onUpdateWorkingSchedule({ note: autoNote });
                    toast.success('Đã cập nhật câu ghi chú theo lịch hiện tại!');
                  }}
                  className="text-xs text-cyan-400 hover:underline font-bold cursor-pointer whitespace-nowrap shrink-0"
                >
                  Tự tạo ghi chú
                </button>
              </div>
              <textarea
                rows={2}
                placeholder="VD: Làm từ 08:00 – 17:30 các ngày trong tuần trừ CN..."
                value={workingSchedule.note || ''}
                onChange={(e) => onUpdateWorkingSchedule({ note: e.target.value })}
                className="w-full bg-zinc-900 border border-zinc-800 rounded-xl p-2.5 text-base sm:text-xs text-white placeholder-zinc-500 outline-none focus:border-cyan-500 resize-none font-medium"
              />

              {/* Thẻ xem trước Preview */}
              <div className="p-2.5 sm:p-3 rounded-xl bg-zinc-900/90 border border-cyan-500/20 space-y-1.5">
                <span className="text-[10px] uppercase font-bold text-zinc-400 block tracking-wider">
                  Khách hàng sẽ thấy
                </span>
                <div className="flex items-center gap-1.5 text-xs text-cyan-300 font-bold bg-cyan-950/40 border border-cyan-500/30 px-2.5 py-1.5 rounded-lg">
                  <Clock size={13} className="text-cyan-400 shrink-0" />
                  <span className="truncate">
                    {workingSchedule.note ||
                      generateWorkingScheduleNote(
                        workingSchedule.fromTime,
                        workingSchedule.toTime,
                        workingSchedule.daysOfWeek,
                      )}
                  </span>
                </div>
              </div>
            </div>

            {/* Trạng thái Bật/Tắt nhận đơn theo lịch */}
            <div className="pt-3 border-t border-zinc-800/80 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <span className="text-xs font-bold text-white block">Nhận đơn đặt lịch</span>
                <span className="text-[11px] text-zinc-400">Cho phép khách hẹn giờ chơi</span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={workingSchedule.allowScheduledBoost}
                onClick={() =>
                  onUpdateWorkingSchedule({
                    allowScheduledBoost: !workingSchedule.allowScheduledBoost,
                  })
                }
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ${
                  workingSchedule.allowScheduledBoost
                    ? 'bg-cyan-500 shadow-[0_0_12px_rgba(6,182,212,0.4)]'
                    : 'bg-zinc-800'
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition duration-200 ${
                    workingSchedule.allowScheduledBoost ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
