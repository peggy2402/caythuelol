'use client';

import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  Search,
  ChevronDown,
  ChevronUp,
  RefreshCw,
  Star,
  TrendingUp,
  Check,
  SlidersHorizontal,
  X,
  ArrowUpDown,
} from 'lucide-react';
import { GameLogo } from '@/components/GameLogo';

interface TftUnitItem {
  id: string;
  name: string;
  icon: string;
}

interface TftUnit {
  id: string;
  name: string;
  cost: number;
  icon: string;
  isStar: boolean;
  items: TftUnitItem[];
}

interface TftTrait {
  id: string;
  name: string;
  level: number;
  icon: string;
}

interface TftComp {
  id: string;
  name: string;
  tier: 'S' | 'A' | 'B' | 'C';
  levelling: string;
  difficulty: string;
  difficultyKey: 'easy' | 'medium' | 'hard';
  avg: number;
  pickRate: number;
  winRate: number;
  top4Rate: number;
  count: number;
  units: TftUnit[];
  traits: TftTrait[];
  topItems: Array<{ id: string; name: string; icon: string; avg: number }>;
}

interface DropdownOption {
  value: string;
  label: string;
  shortLabel?: string;
}

interface FilterDropdownProps {
  ariaLabel: string;
  value: string;
  options: DropdownOption[];
  onChange: (val: string) => void;
  accent?: boolean;
  prefixIcon?: React.ReactNode;
}

function FilterDropdown({
  ariaLabel,
  value,
  options,
  onChange,
  accent = false,
  prefixIcon,
}: FilterDropdownProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const activeOption = options.find((o) => o.value === value) || options[0];

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-label={ariaLabel}
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className={`w-full min-h-[42px] px-3 py-2 rounded-xl border text-xs font-bold flex items-center justify-between gap-2 transition-all cursor-pointer ${
          open
            ? 'bg-zinc-900 border-cyan-500/70 shadow-[0_0_0_2px_rgba(6,182,212,0.15)]'
            : 'bg-zinc-950/90 hover:bg-zinc-900 border-zinc-800 hover:border-zinc-700'
        } ${accent ? 'text-amber-300' : 'text-zinc-100'}`}
      >
        <span className="flex items-center gap-1.5 min-w-0">
          {prefixIcon}
          <span className="truncate">
            <span className="sm:hidden">{activeOption?.shortLabel || activeOption?.label}</span>
            <span className="hidden sm:inline">{activeOption?.label}</span>
          </span>
        </span>
        <ChevronDown
          size={14}
          className={`shrink-0 text-zinc-400 transition-transform duration-150 ${
            open ? 'rotate-180 text-cyan-400' : ''
          }`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label={ariaLabel}
          className="absolute left-0 right-0 sm:right-auto sm:min-w-[190px] mt-1.5 z-50 rounded-xl bg-zinc-900/95 backdrop-blur-xl border border-zinc-700/80 shadow-2xl py-1.5 overflow-hidden"
        >
          {options.map((opt) => {
            const selected = opt.value === value;
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={selected}
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={`w-full px-3 py-2.5 text-left text-xs font-semibold flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                  selected
                    ? 'bg-cyan-500/15 text-cyan-300'
                    : 'text-zinc-200 hover:bg-zinc-800/80 hover:text-white'
                }`}
              >
                <span>{opt.label}</span>
                {selected && <Check size={14} className="text-cyan-400 shrink-0" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

const QUEUE_OPTIONS: DropdownOption[] = [
  { value: '1100', label: 'Xếp Hạng' },
  { value: '1160', label: 'Cặp Đôi Hoàn Hảo', shortLabel: 'Cặp Đôi' },
];

const PATCH_OPTIONS: DropdownOption[] = [
  { value: '19.2b', label: 'Patch 19.2b' },
  { value: '19.2', label: 'Patch 19.2' },
  { value: '19.1c', label: 'Patch 19.1c' },
  { value: 'ALL', label: 'Tất cả Patch', shortLabel: 'Mọi Patch' },
];

const DAYS_OPTIONS: DropdownOption[] = [
  { value: '1', label: 'Hôm Qua (1 Ngày)', shortLabel: '1 Ngày Qua' },
  { value: '3', label: '3 Ngày Gần Nhất', shortLabel: '3 Ngày' },
  { value: '7', label: '7 Ngày Gần Nhất', shortLabel: '7 Ngày' },
];

const RANK_OPTIONS: DropdownOption[] = [
  { value: 'ALL', label: 'Tất Cả Bậc Rank', shortLabel: 'Mọi Rank' },
  { value: 'PLATINUM_PLUS', label: 'Bạch Kim+' },
  { value: 'EMERALD_PLUS', label: 'Lục Bảo+' },
  { value: 'DIAMOND_PLUS', label: 'Kim Cương+' },
  { value: 'MASTER_PLUS', label: 'Cao Thủ+' },
];

const SORT_OPTIONS: DropdownOption[] = [
  { value: 'avg', label: 'Xếp: Hạng TB', shortLabel: 'Hạng TB' },
  { value: 'pick', label: 'Xếp: Tỷ Lệ Chọn', shortLabel: 'Tỷ Lệ Chọn' },
  { value: 'win', label: 'Xếp: Tỷ Lệ Thắng', shortLabel: 'Tỷ Lệ Thắng' },
  { value: 'top4', label: 'Xếp: Tỷ Lệ Top 4', shortLabel: 'Tỷ Lệ Top 4' },
];

const TIER_STYLES: Record<'S' | 'A' | 'B' | 'C', string> = {
  S: 'bg-rose-500/20 text-rose-300 border-rose-500/40 shadow-[0_0_12px_rgba(244,63,94,0.2)]',
  A: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
  B: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40',
  C: 'bg-zinc-700/30 text-zinc-300 border-zinc-600/40',
};

const COST_BORDER: Record<number, string> = {
  1: 'border-zinc-500/80',
  2: 'border-emerald-500/80',
  3: 'border-sky-500/80',
  4: 'border-purple-500/90',
  5: 'border-amber-400/90 shadow-[0_0_10px_rgba(251,191,36,0.25)]',
};

interface TftTopCompsSectionProps {
  initialLimit?: number;
}

export default function TftTopCompsSection({
  initialLimit = 100,
}: TftTopCompsSectionProps) {
  const [comps, setComps] = useState<TftComp[]>([]);
  const [totalMatches, setTotalMatches] = useState<number>(0);
  const [tftSet, setTftSet] = useState<string>('TFTSet19');
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [showAll, setShowAll] = useState<boolean>(false);

  const [queue, setQueue] = useState<'1100' | '1160'>('1100');
  const [patch, setPatch] = useState<string>('19.2b');
  const [days, setDays] = useState<string>('3');
  const [rank, setRank] = useState<string>('ALL');
  const [sort, setSort] = useState<string>('avg');
  const [search, setSearch] = useState<string>('');

  const fetchComps = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const qs = new URLSearchParams({
        queue,
        patch,
        days,
        rank,
        sort,
        limit: String(initialLimit),
      });
      if (search.trim()) qs.set('search', search.trim());
      const res = await fetch(`/api/tft/comps?${qs.toString()}`);
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error('TFT_COMPS_UNAVAILABLE');
      }
      setComps(Array.isArray(json.data) ? json.data : []);
      setTotalMatches(Number(json.totalMatches || 0));
      if (json.tftSet) setTftSet(json.tftSet);
    } catch {
      setError('Không thể tải dữ liệu đội hình ĐTCL lúc này. Vui lòng thử lại sau.');
    } finally {
      setLoading(false);
    }
  }, [queue, patch, days, rank, sort, search, initialLimit]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchComps();
    }, search ? 250 : 0);
    return () => clearTimeout(timer);
  }, [fetchComps, search]);

  const hasCustomFilters =
    queue !== '1100' ||
    patch !== '19.2b' ||
    days !== '3' ||
    rank !== 'ALL' ||
    sort !== 'avg' ||
    search.trim() !== '';

  const resetFilters = () => {
    setQueue('1100');
    setPatch('19.2b');
    setDays('3');
    setRank('ALL');
    setSort('avg');
    setSearch('');
  };

  const visibleComps =
    showAll || search.trim().length > 0 ? comps : comps.slice(0, 30);

  return (
    <section className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-8 sm:py-14 relative z-10">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-5 sm:mb-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/25 text-amber-300 text-xs font-bold">
            <GameLogo game="TFT" size="2xs" />
            <span>Meta ĐTCL Thời Gian Thực · {tftSet}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            Các Đội Hình ĐTCL Hàng Đầu
          </h1>
          <p className="text-xs sm:text-sm text-zinc-400 max-w-2xl leading-relaxed">
            Bảng xếp hạng các đội hình tối ưu nhất hiện tại từ dữ liệu thực tế MetaTFT. Nhấp vào từng đội hình để xem chi tiết trang bị và cách lên cấp.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {totalMatches > 0 && (
            <div className="px-3.5 py-2 rounded-xl bg-zinc-900/90 border border-zinc-800 text-xs text-zinc-400 flex items-center gap-2">
              <TrendingUp size={14} className="text-emerald-400 shrink-0" />
              <span>
                Phân tích:{' '}
                <strong className="text-white font-mono">
                  {totalMatches.toLocaleString('vi-VN')}
                </strong>{' '}
                trận
              </span>
            </div>
          )}
          <button
            type="button"
            onClick={fetchComps}
            disabled={loading}
            className="inline-flex items-center gap-1.5 min-h-[38px] px-4 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-white font-bold text-xs transition-colors cursor-pointer disabled:opacity-50"
          >
            <RefreshCw
              size={13}
              className={loading ? 'animate-spin text-cyan-400' : 'text-cyan-400'}
            />
            <span>Làm mới</span>
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="p-3 sm:p-4 rounded-2xl bg-zinc-900/75 border border-white/10 backdrop-blur-md mb-5 space-y-3 relative z-30">
        <div className="flex items-center justify-between gap-2 sm:hidden">
          <div className="flex items-center gap-1.5 text-xs font-bold text-zinc-300">
            <SlidersHorizontal size={13} className="text-cyan-400" />
            <span>Bộ lọc Meta</span>
          </div>
          {hasCustomFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-300 hover:text-rose-200 cursor-pointer"
            >
              <X size={12} />
              <span>Đặt lại</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 sm:gap-2.5">
          <FilterDropdown
            ariaLabel="Loại hàng chờ"
            value={queue}
            options={QUEUE_OPTIONS}
            onChange={(v) => setQueue(v as '1100' | '1160')}
          />
          <FilterDropdown
            ariaLabel="Phiên bản"
            value={patch}
            options={PATCH_OPTIONS}
            onChange={setPatch}
          />
          <FilterDropdown
            ariaLabel="Khoảng thời gian"
            value={days}
            options={DAYS_OPTIONS}
            onChange={setDays}
          />
          <FilterDropdown
            ariaLabel="Bậc xếp hạng"
            value={rank}
            options={RANK_OPTIONS}
            onChange={setRank}
          />
          <div className="col-span-2 sm:col-span-1">
            <FilterDropdown
              ariaLabel="Sắp xếp theo"
              value={sort}
              options={SORT_OPTIONS}
              onChange={setSort}
              accent
              prefixIcon={<ArrowUpDown size={13} className="text-amber-400 shrink-0" />}
            />
          </div>

          <div className="relative col-span-2 sm:col-span-3 lg:col-span-1">
            <Search
              size={14}
              className="text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            />
            <input
              type="text"
              placeholder="Tìm đội hình, tướng..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full min-h-[42px] bg-zinc-950/90 border border-zinc-800 rounded-xl pl-8 pr-8 py-2 text-base sm:text-xs text-white placeholder:text-zinc-500 outline-none focus:border-cyan-500"
            />
            {search && (
              <button
                type="button"
                aria-label="Xóa tìm kiếm"
                onClick={() => setSearch('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white cursor-pointer"
              >
                <X size={14} />
              </button>
            )}
          </div>
        </div>

        {!loading && comps.length > 0 && (
          <div className="flex items-center justify-between text-[11px] text-zinc-400 pt-0.5">
            <span>
              Đang hiển thị{' '}
              <strong className="text-white font-mono">{visibleComps.length}</strong> /{' '}
              <strong className="text-zinc-200 font-mono">{comps.length}</strong> đội hình
            </span>
            {hasCustomFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="hidden sm:inline-flex items-center gap-1 text-[11px] font-bold text-rose-300 hover:text-rose-200 cursor-pointer"
              >
                <X size={12} />
                <span>Đặt lại bộ lọc</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Content */}
      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div
              key={i}
              className="h-28 rounded-2xl bg-zinc-900/60 border border-zinc-800 animate-pulse"
            />
          ))}
        </div>
      ) : error ? (
        <div className="p-6 rounded-2xl bg-zinc-900/80 border border-red-500/30 text-center space-y-3">
          <p className="text-sm text-red-300 font-semibold">{error}</p>
          <button
            type="button"
            onClick={fetchComps}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white text-xs font-bold cursor-pointer"
          >
            <RefreshCw size={13} />
            <span>Thử lại</span>
          </button>
        </div>
      ) : visibleComps.length === 0 ? (
        <div className="p-8 rounded-2xl bg-zinc-900/60 border border-zinc-800 text-center text-sm text-zinc-400">
          Không tìm thấy đội hình phù hợp với bộ lọc hiện tại.
        </div>
      ) : (
        <div className="space-y-3">
          {visibleComps.map((comp) => {
            const isExpanded = expandedId === comp.id;
            return (
              <div
                key={comp.id}
                className="rounded-2xl bg-zinc-900/75 border border-zinc-800/90 hover:border-zinc-700 transition-all overflow-hidden"
              >
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => setExpandedId(isExpanded ? null : comp.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setExpandedId(isExpanded ? null : comp.id);
                    }
                  }}
                  className="p-3 sm:p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3.5 lg:gap-4 cursor-pointer"
                >
                  {/* Left: Tier + Name + Badges (+ Mobile chevron) */}
                  <div className="flex items-start sm:items-center justify-between gap-3 lg:w-[235px] shrink-0">
                    <div className="flex items-start sm:items-center gap-3 min-w-0">
                      <div
                        className={`w-9 h-9 rounded-xl border font-black text-base flex items-center justify-center shrink-0 ${
                          TIER_STYLES[comp.tier]
                        }`}
                      >
                        {comp.tier}
                      </div>
                      <div className="min-w-0">
                        <div className="font-extrabold text-sm sm:text-base text-white truncate">
                          {comp.name}
                        </div>
                        <div className="flex items-center gap-1.5 flex-wrap mt-1">
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-cyan-500/15 border border-cyan-500/30 text-cyan-300">
                            {comp.levelling}
                          </span>
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
                              comp.difficultyKey === 'easy'
                                ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                                : comp.difficultyKey === 'hard'
                                  ? 'bg-rose-500/15 border-rose-500/30 text-rose-300'
                                  : 'bg-amber-500/15 border-amber-500/30 text-amber-300'
                            }`}
                          >
                            {comp.difficulty}
                          </span>
                        </div>
                      </div>
                    </div>

                    <span className="lg:hidden text-zinc-400 p-1 shrink-0">
                      {isExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                    </span>
                  </div>

                  {/* Middle: Traits Strip + Champions & Items */}
                  <div className="flex-1 min-w-0 space-y-1.5">
                    {comp.traits.length > 0 && (
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {comp.traits.slice(0, 7).map((t) => (
                          <div
                            key={t.id}
                            title={`${t.name} (${t.level})`}
                            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-zinc-950/90 border border-zinc-800 text-[10px] font-bold text-zinc-300"
                          >
                            <img
                              src={t.icon}
                              alt={t.name}
                              width={12}
                              height={12}
                              loading="lazy"
                              className="w-3 h-3 object-contain opacity-90"
                            />
                            <span className="font-mono text-zinc-200">{t.level}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Mobile: 5-col wrap grid (no cut-off avatars, stars visible); Desktop: horizontal row */}
                    <div className="sm:overflow-x-auto sm:no-scrollbar pt-2.5 pb-0.5">
                      <div className="grid grid-cols-5 gap-x-1.5 gap-y-2.5 sm:flex sm:items-start sm:gap-2 sm:min-w-max">
                        {comp.units.slice(0, 9).map((u) => (
                          <div
                            key={u.id}
                            className="flex flex-col items-center sm:w-12 sm:shrink-0"
                          >
                            <div className="relative">
                              {u.isStar && (
                                <div
                                  title="Ưu tiên 3 sao"
                                  className="absolute -top-2 left-1/2 -translate-x-1/2 z-20 flex items-center gap-0.5 bg-zinc-950/95 border border-amber-500/40 px-1 py-[1px] rounded-full text-amber-400 shadow-sm"
                                >
                                  <Star size={8} className="fill-amber-400" />
                                  <Star size={8} className="fill-amber-400" />
                                  <Star size={8} className="fill-amber-400" />
                                </div>
                              )}
                              <img
                                src={u.icon}
                                alt={u.name}
                                width={44}
                                height={44}
                                loading="lazy"
                                className={`w-11 h-11 rounded-xl object-cover border-2 bg-zinc-950 ${
                                  COST_BORDER[u.cost] || COST_BORDER[1]
                                }`}
                              />
                              {u.items.length > 0 && (
                                <div className="flex items-center justify-center gap-0.5 -mt-2 relative z-10">
                                  {u.items.slice(0, 3).map((it, idx) => (
                                    <img
                                      key={`${it.id}-${idx}`}
                                      src={it.icon}
                                      alt={it.name}
                                      title={it.name}
                                      width={14}
                                      height={14}
                                      loading="lazy"
                                      className="w-3.5 h-3.5 rounded border border-zinc-950 bg-zinc-900 object-cover"
                                    />
                                  ))}
                                </div>
                              )}
                            </div>
                            <span className="text-[10px] text-zinc-300 font-medium truncate w-full text-center mt-1">
                              {u.name}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Right: Stats + Desktop Expand */}
                  <div className="flex items-center justify-between lg:justify-end gap-4 sm:gap-5 pt-2.5 lg:pt-0 border-t lg:border-t-0 border-zinc-800/80 shrink-0">
                    <div className="w-full lg:w-auto grid grid-cols-4 gap-2 sm:gap-5 text-center bg-zinc-950/60 lg:bg-transparent rounded-xl p-2 lg:p-0 border border-zinc-800/60 lg:border-0">
                      <div>
                        <div
                          className={`text-sm sm:text-base font-black font-mono tabular-nums ${
                            comp.avg <= 4.3
                              ? 'text-emerald-400'
                              : comp.avg <= 4.5
                                ? 'text-lime-400'
                                : 'text-amber-300'
                          }`}
                        >
                          {comp.avg.toFixed(2)}
                        </div>
                        <div className="text-[10px] text-zinc-500">Hạng TB</div>
                      </div>
                      <div>
                        <div className="text-sm sm:text-base font-black font-mono text-white tabular-nums">
                          {comp.pickRate.toFixed(2)}
                        </div>
                        <div className="text-[10px] text-zinc-500">Tỷ Lệ Chọn</div>
                      </div>
                      <div>
                        <div className="text-sm sm:text-base font-black font-mono text-emerald-400 tabular-nums">
                          {comp.winRate.toFixed(1)}%
                        </div>
                        <div className="text-[10px] text-zinc-500">Tỷ Lệ Thắng</div>
                      </div>
                      <div>
                        <div className="text-sm sm:text-base font-black font-mono text-cyan-300 tabular-nums">
                          {comp.top4Rate.toFixed(1)}%
                        </div>
                        <div className="text-[10px] text-zinc-500">Top 4</div>
                      </div>
                    </div>

                    <span className="hidden lg:inline-flex text-zinc-400 hover:text-white p-1">
                      {isExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                    </span>
                  </div>
                </div>

                {/* Expanded Detail Panel */}
                {isExpanded && (
                  <div className="px-3.5 sm:px-4 pb-4 pt-3 border-t border-zinc-800/80 bg-zinc-950/60 grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <div className="text-[11px] font-bold uppercase text-zinc-400 mb-2">
                        Tộc / Hệ Kích Hoạt
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {comp.traits.map((t) => (
                          <div
                            key={t.id}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-zinc-900 border border-zinc-800 text-xs text-zinc-200"
                          >
                            <img
                              src={t.icon}
                              alt={t.name}
                              width={16}
                              height={16}
                              className="w-4 h-4 object-contain"
                            />
                            <span className="font-semibold">{t.name}</span>
                            <span className="text-[10px] font-mono text-cyan-300">
                              ({t.level})
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div>
                      <div className="text-[11px] font-bold uppercase text-zinc-400 mb-2">
                        Trang Bị Ưu Tiên Hàng Đầu
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {comp.topItems.map((it) => (
                          <div
                            key={it.id}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-zinc-900 border border-zinc-800 text-xs text-zinc-200"
                          >
                            <img
                              src={it.icon}
                              alt={it.name}
                              width={18}
                              height={18}
                              className="w-4.5 h-4.5 rounded object-cover"
                            />
                            <span>{it.name}</span>
                            <span className="text-[10px] font-mono text-emerald-400">
                              ({it.avg})
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}

          {!showAll && search.trim() === '' && comps.length > 30 && (
            <div className="pt-3 flex justify-center">
              <button
                type="button"
                onClick={() => setShowAll(true)}
                className="min-h-[42px] px-6 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 hover:border-cyan-500/50 text-xs font-bold text-cyan-300 transition-all cursor-pointer"
              >
                Xem tất cả {comps.length} đội hình (còn {comps.length - 30} đội hình khác)
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
