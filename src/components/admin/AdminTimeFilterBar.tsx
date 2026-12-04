'use client';

import { Calendar } from 'lucide-react';

export type AdminTimePreset =
  | 'all'
  | 'today'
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

export interface AdminDateRange {
  from: string; // yyyy-MM-dd or ''
  to: string; // yyyy-MM-dd or ''
}

export const formatDateDDMMYYYY = (isoDate: string): string => {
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

export const computeAdminTimeRange = (preset: AdminTimePreset): AdminDateRange => {
  if (preset === 'all') return { from: '', to: '' };
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth();

  switch (preset) {
    case 'today':
      return { from: toIsoDate(now), to: toIsoDate(now) };
    case 'this_week': {
      const dow = now.getDay();
      const diff = dow === 0 ? 6 : dow - 1;
      return { from: toIsoDate(new Date(y, m, now.getDate() - diff)), to: toIsoDate(now) };
    }
    case 'last_week': {
      const dow = now.getDay();
      const diff = dow === 0 ? 6 : dow - 1;
      return {
        from: toIsoDate(new Date(y, m, now.getDate() - diff - 7)),
        to: toIsoDate(new Date(y, m, now.getDate() - diff - 1)),
      };
    }
    case 'this_month':
      return { from: toIsoDate(new Date(y, m, 1)), to: toIsoDate(now) };
    case 'last_month':
      return { from: toIsoDate(new Date(y, m - 1, 1)), to: toIsoDate(new Date(y, m, 0)) };
    case 'this_quarter': {
      const qStart = Math.floor(m / 3) * 3;
      return { from: toIsoDate(new Date(y, qStart, 1)), to: toIsoDate(now) };
    }
    case 'last_quarter': {
      const qStart = Math.floor(m / 3) * 3 - 3;
      return {
        from: toIsoDate(new Date(y, qStart, 1)),
        to: toIsoDate(new Date(y, qStart + 3, 0)),
      };
    }
    case 'last_6_months':
      return { from: toIsoDate(new Date(y, m - 6, now.getDate())), to: toIsoDate(now) };
    case 'this_year':
      return { from: toIsoDate(new Date(y, 0, 1)), to: toIsoDate(now) };
    case 'last_year':
      return { from: toIsoDate(new Date(y - 1, 0, 1)), to: toIsoDate(new Date(y - 1, 11, 31)) };
    case 'custom':
    default:
      return { from: toIsoDate(new Date(y, m, 1)), to: toIsoDate(now) };
  }
};

const PRESETS: Array<{ key: AdminTimePreset; label: string }> = [
  { key: 'all', label: 'Tất cả' },
  { key: 'today', label: 'Hôm nay' },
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

interface AdminTimeFilterBarProps {
  preset: AdminTimePreset;
  dateRange: AdminDateRange;
  onSelectPreset: (preset: AdminTimePreset) => void;
  onChangeCustomRange: (range: AdminDateRange) => void;
  label?: string;
}

export default function AdminTimeFilterBar({
  preset,
  dateRange,
  onSelectPreset,
  onChangeCustomRange,
  label,
}: AdminTimeFilterBarProps) {
  return (
    <div className="bg-zinc-900/80 border border-zinc-800/80 rounded-2xl p-3 sm:p-3.5 space-y-2.5">
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-2.5">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 xl:pb-0 no-scrollbar">
          {label && (
            <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-500 mr-1 whitespace-nowrap">
              {label}:
            </span>
          )}
          {PRESETS.map((p) => {
            const active = preset === p.key;
            return (
              <button
                key={p.key}
                type="button"
                onClick={() => onSelectPreset(p.key)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all cursor-pointer border ${
                  active
                    ? 'bg-blue-600 text-white border-blue-500 shadow-sm shadow-blue-900/30'
                    : 'bg-zinc-950/70 text-zinc-400 border-zinc-800 hover:text-white hover:border-zinc-700'
                }`}
              >
                {p.label}
              </button>
            );
          })}
        </div>

        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-zinc-300 font-mono w-fit shrink-0">
          <Calendar size={13} className="text-blue-400 shrink-0" />
          <span>
            {preset === 'all' || (!dateRange.from && !dateRange.to)
              ? 'Toàn thời gian'
              : `${formatDateDDMMYYYY(dateRange.from)} → ${formatDateDDMMYYYY(dateRange.to)}`}
          </span>
        </div>
      </div>

      {preset === 'custom' && (
        <div className="pt-2.5 border-t border-zinc-800/80 flex flex-col sm:flex-row sm:items-center gap-3">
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
