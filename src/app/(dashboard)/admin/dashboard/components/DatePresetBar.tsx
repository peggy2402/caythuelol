'use client';

import { Calendar, Download, RefreshCw, RotateCcw } from 'lucide-react';

export type DatePresetKey =
  | 'this_week'
  | 'last_week'
  | 'this_month'
  | 'last_month'
  | 'this_quarter'
  | 'last_quarter'
  | 'last_6_months'
  | 'this_year'
  | 'last_year'
  | 'custom';

export interface DateRangeValue {
  from: string; // yyyy-MM-dd
  to: string; // yyyy-MM-dd
}

export const formatDateVN = (isoDate: string): string => {
  if (!isoDate) return '';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
};

const toIsoDate = (d: Date): string => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

export const computePresetRange = (preset: DatePresetKey): DateRangeValue => {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth();

  switch (preset) {
    case 'this_week': {
      const dayOfWeek = now.getDay(); // 0=CN, 1=T2
      const diffToMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
      const start = new Date(y, m, now.getDate() - diffToMonday);
      return { from: toIsoDate(start), to: toIsoDate(now) };
    }
    case 'last_week': {
      const dayOfWeek = now.getDay();
      const diffToMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
      const start = new Date(y, m, now.getDate() - diffToMonday - 7);
      const end = new Date(y, m, now.getDate() - diffToMonday - 1);
      return { from: toIsoDate(start), to: toIsoDate(end) };
    }
    case 'this_month': {
      const start = new Date(y, m, 1);
      return { from: toIsoDate(start), to: toIsoDate(now) };
    }
    case 'last_month': {
      const start = new Date(y, m - 1, 1);
      const end = new Date(y, m, 0);
      return { from: toIsoDate(start), to: toIsoDate(end) };
    }
    case 'this_quarter': {
      const qStartMonth = Math.floor(m / 3) * 3;
      const start = new Date(y, qStartMonth, 1);
      return { from: toIsoDate(start), to: toIsoDate(now) };
    }
    case 'last_quarter': {
      const qStartMonth = Math.floor(m / 3) * 3 - 3;
      const start = new Date(y, qStartMonth, 1);
      const end = new Date(y, qStartMonth + 3, 0);
      return { from: toIsoDate(start), to: toIsoDate(end) };
    }
    case 'this_year': {
      const start = new Date(y, 0, 1);
      return { from: toIsoDate(start), to: toIsoDate(now) };
    }
    case 'last_year': {
      const start = new Date(y - 1, 0, 1);
      const end = new Date(y - 1, 11, 31);
      return { from: toIsoDate(start), to: toIsoDate(end) };
    }
    case 'last_6_months':
    default: {
      const start = new Date(y, m - 6, now.getDate());
      return { from: toIsoDate(start), to: toIsoDate(now) };
    }
  }
};

const PRESETS: Array<{ key: DatePresetKey; label: string }> = [
  { key: 'this_week', label: 'Tuần này' },
  { key: 'last_week', label: 'Tuần trước' },
  { key: 'this_month', label: 'Tháng này' },
  { key: 'last_month', label: 'Tháng trước' },
  { key: 'this_quarter', label: 'Quý này' },
  { key: 'last_quarter', label: 'Quý trước' },
  { key: 'last_6_months', label: '6 tháng' },
  { key: 'this_year', label: 'Năm này' },
  { key: 'last_year', label: 'Năm trước' },
  { key: 'custom', label: 'Tùy chỉnh' },
];

interface DatePresetBarProps {
  activePreset: DatePresetKey;
  dateRange: DateRangeValue;
  onSelectPreset: (preset: DatePresetKey) => void;
  onChangeCustomRange: (range: DateRangeValue) => void;
  onRefresh: () => void;
  onExport: () => void;
  onOpenReset: () => void;
  refreshing: boolean;
}

export default function DatePresetBar({
  activePreset,
  dateRange,
  onSelectPreset,
  onChangeCustomRange,
  onRefresh,
  onExport,
  onOpenReset,
  refreshing,
}: DatePresetBarProps) {
  return (
    <div className="bg-zinc-900/90 border border-zinc-800/90 rounded-2xl p-3.5 sm:p-4 space-y-3 shadow-lg">
      {/* Row 1: Preset Pills + Action Buttons */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        {/* Scrollable horizontal preset pills on mobile, wrap cleanly on desktop */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 xl:pb-0 no-scrollbar">
          {PRESETS.map((preset) => {
            const isActive = activePreset === preset.key;
            return (
              <button
                key={preset.key}
                type="button"
                onClick={() => onSelectPreset(preset.key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all cursor-pointer border ${
                  isActive
                    ? 'bg-blue-600 text-white border-blue-500 shadow-md shadow-blue-900/30'
                    : 'bg-zinc-950/70 text-zinc-400 border-zinc-800 hover:text-white hover:border-zinc-700'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>

        {/* Right Action Controls */}
        <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0 pt-2 xl:pt-0 border-t border-zinc-800/70 xl:border-t-0">
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-zinc-300 font-mono">
            <Calendar size={13} className="text-blue-400 shrink-0" />
            <span>
              {formatDateVN(dateRange.from)} → {formatDateVN(dateRange.to)}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onRefresh}
              disabled={refreshing}
              className="p-2 rounded-lg bg-zinc-950 hover:bg-zinc-800 text-zinc-300 hover:text-white border border-zinc-800 transition-colors cursor-pointer disabled:opacity-50"
              title="Làm mới dữ liệu"
            >
              <RefreshCw size={15} className={refreshing ? 'animate-spin' : ''} />
            </button>
            <button
              type="button"
              onClick={onExport}
              className="px-3 py-2 rounded-lg bg-zinc-950 hover:bg-zinc-800 text-zinc-300 hover:text-white border border-zinc-800 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
              title="Xuất báo cáo CSV"
            >
              <Download size={14} />
              <span className="hidden sm:inline">Xuất CSV</span>
            </button>
            <button
              type="button"
              onClick={onOpenReset}
              className="px-3 py-2 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
              title="Reset toàn bộ số dư ví & dữ liệu test về 0 đ"
            >
              <RotateCcw size={14} />
              <span className="hidden sm:inline">Reset 0 đ</span>
            </button>
          </div>
        </div>
      </div>

      {/* Row 2: Custom Date Inputs (only visible when 'custom' is active) */}
      {activePreset === 'custom' && (
        <div className="pt-3 border-t border-zinc-800/80 flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="flex items-center gap-2 flex-1 sm:flex-initial">
            <label className="text-xs text-zinc-400 font-medium whitespace-nowrap">Từ ngày:</label>
            <input
              type="date"
              value={dateRange.from}
              onChange={(e) => onChangeCustomRange({ ...dateRange, from: e.target.value })}
              className="flex-1 sm:w-40 bg-zinc-950 border border-zinc-700 focus:border-blue-500 focus:outline-none rounded-lg px-3 py-1.5 text-xs text-white font-mono"
            />
          </div>
          <div className="flex items-center gap-2 flex-1 sm:flex-initial">
            <label className="text-xs text-zinc-400 font-medium whitespace-nowrap">Đến ngày:</label>
            <input
              type="date"
              value={dateRange.to}
              onChange={(e) => onChangeCustomRange({ ...dateRange, to: e.target.value })}
              className="flex-1 sm:w-40 bg-zinc-950 border border-zinc-700 focus:border-blue-500 focus:outline-none rounded-lg px-3 py-1.5 text-xs text-white font-mono"
            />
          </div>
        </div>
      )}
    </div>
  );
}
