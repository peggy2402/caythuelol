'use client';

import React, { useEffect, useState, useCallback, useRef, useMemo } from 'react';
import Link from 'next/link';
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
  ArrowUp,
  ArrowDown,
  Unlock,
  Lock,
  LogIn,
  UserPlus,
  Copy,
  Sparkles,
  Crown,
  ShieldCheck,
} from 'lucide-react';
import { toast } from 'sonner';
import { GameLogo } from '@/components/GameLogo';
import { decodeDynamicEnvelope } from '@/lib/dynamic-envelope';
import TftHexBoard from './TftHexBoard';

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
  isUnlockable?: boolean;
  unlockCondition?: string;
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
  top2Rate?: number;
  winShare?: number;
  top4Share?: number;
  diffPlace?: number;
  count: number;
  teamCode?: string;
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
}

function FilterDropdown({
  ariaLabel,
  value,
  options,
  onChange,
  accent = false,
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
            ? 'bg-[#1d2028] border-cyan-500/80 shadow-[0_0_0_2px_rgba(6,182,212,0.18)]'
            : 'bg-[#111318] hover:bg-[#181b22] border-zinc-800 hover:border-zinc-700'
        } ${accent ? 'text-amber-300' : 'text-zinc-100'}`}
      >
        <span className="truncate">
          <span className="sm:hidden">{activeOption?.shortLabel || activeOption?.label}</span>
          <span className="hidden sm:inline">{activeOption?.label}</span>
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
          className="absolute left-0 right-0 sm:right-auto sm:min-w-[210px] mt-1.5 z-50 rounded-xl bg-[#181a20] border border-zinc-700/90 shadow-[0_18px_45px_rgba(0,0,0,0.92)] py-1.5 overflow-hidden"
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
                className={`w-full px-3.5 py-2.5 text-left text-xs font-semibold flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                  selected
                    ? accent
                      ? 'bg-amber-500/15 text-amber-300'
                      : 'bg-cyan-500/15 text-cyan-300'
                    : 'text-zinc-200 hover:bg-zinc-800 hover:text-white'
                }`}
              >
                <span>{opt.label}</span>
                {selected && (
                  <Check
                    size={14}
                    className={accent ? 'text-amber-400 shrink-0' : 'text-cyan-400 shrink-0'}
                  />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

interface RankItem {
  id: string;
  label: string;
  icon: string;
}

const RANK_ITEMS: RankItem[] = [
  { id: 'IRON', label: 'Sắt', icon: '/images/ranks/iron.png' },
  { id: 'BRONZE', label: 'Đồng', icon: '/images/ranks/bronze.png' },
  { id: 'SILVER', label: 'Bạc', icon: '/images/ranks/silver.png' },
  { id: 'GOLD', label: 'Vàng', icon: '/images/ranks/gold.png' },
  { id: 'PLATINUM', label: 'Bạch Kim', icon: '/images/ranks/platinum.png' },
  { id: 'EMERALD', label: 'Lục Bảo', icon: '/images/ranks/emerald.png' },
  { id: 'DIAMOND', label: 'Kim Cương', icon: '/images/ranks/diamond.png' },
  { id: 'MASTER', label: 'Cao Thủ', icon: '/images/ranks/master.png' },
  { id: 'GRANDMASTER', label: 'Đại Cao Thủ', icon: '/images/ranks/grandmaster.png' },
  { id: 'CHALLENGER', label: 'Thách Đấu', icon: '/images/ranks/challenger.png' },
];

const ALL_RANK_IDS = RANK_ITEMS.map((r) => r.id);

function getRankSummaryLabel(selected: string[], isShort = false): string {
  if (selected.length === 0 || selected.length === ALL_RANK_IDS.length) {
    return isShort ? 'Mọi Rank' : 'Tất Cả Bậc Rank';
  }
  const joined = [...selected].sort().join(',');
  if (joined === 'CHALLENGER,DIAMOND,EMERALD,GRANDMASTER,MASTER,PLATINUM') {
    return 'Bạch Kim+';
  }
  if (joined === 'CHALLENGER,DIAMOND,EMERALD,GRANDMASTER,MASTER') {
    return 'Lục Bảo+';
  }
  if (joined === 'CHALLENGER,DIAMOND,GRANDMASTER,MASTER') {
    return 'Kim Cương+';
  }
  if (joined === 'CHALLENGER,GRANDMASTER,MASTER') {
    return 'Cao Thủ+';
  }
  if (selected.length === 1) {
    return RANK_ITEMS.find((r) => r.id === selected[0])?.label || selected[0];
  }
  return `${selected.length} Bậc Rank`;
}

function RankFilterDropdown({
  selectedRanks,
  onApply,
}: {
  selectedRanks: string[];
  onApply: (ranks: string[]) => void;
}) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<string[]>(selectedRanks);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setDraft(selectedRanks);
  }, [selectedRanks]);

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

  const toggleRank = (id: string) => {
    setDraft((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleApply = () => {
    onApply(draft.length === 0 ? ALL_RANK_IDS : draft);
    setOpen(false);
  };

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-label="Bậc xếp hạng"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className={`w-full min-h-[42px] px-3 py-2 rounded-xl border text-xs font-bold flex items-center justify-between gap-2 transition-all cursor-pointer ${
          open
            ? 'bg-[#1d2028] border-cyan-500/80 shadow-[0_0_0_2px_rgba(6,182,212,0.18)]'
            : 'bg-[#111318] hover:bg-[#181b22] border-zinc-800 hover:border-zinc-700'
        } text-zinc-100`}
      >
        <span className="truncate">
          <span className="sm:hidden">{getRankSummaryLabel(selectedRanks, true)}</span>
          <span className="hidden sm:inline">{getRankSummaryLabel(selectedRanks, false)}</span>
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
          role="dialog"
          aria-label="Chọn bậc xếp hạng"
          className="absolute left-0 right-0 sm:right-auto sm:w-[250px] mt-1.5 z-50 rounded-xl bg-[#181a20] border border-zinc-700/90 shadow-[0_18px_45px_rgba(0,0,0,0.94)] overflow-hidden"
        >
          <div className="px-3 py-2 border-b border-zinc-800 flex items-center justify-between gap-2 bg-[#14161b]">
            <button
              type="button"
              onClick={() => setDraft(ALL_RANK_IDS)}
              className="text-[11px] font-bold text-cyan-400 hover:text-cyan-300 cursor-pointer"
            >
              Chọn tất cả
            </button>
            <button
              type="button"
              onClick={() =>
                setDraft(['PLATINUM', 'EMERALD', 'DIAMOND', 'MASTER', 'GRANDMASTER', 'CHALLENGER'])
              }
              className="text-[11px] font-bold text-amber-300 hover:text-amber-200 cursor-pointer"
            >
              Bạch Kim+
            </button>
            <button
              type="button"
              onClick={() => setDraft([])}
              className="text-[11px] font-semibold text-zinc-400 hover:text-white cursor-pointer"
            >
              Bỏ chọn
            </button>
          </div>

          <div className="max-h-[300px] overflow-y-auto custom-dark-scrollbar divide-y divide-zinc-800/50">
            {RANK_ITEMS.map((item) => {
              const checked = draft.includes(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => toggleRank(item.id)}
                  className={`w-full px-3 py-2 text-left text-xs font-semibold flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                    checked
                      ? 'bg-[#20232b] text-white'
                      : 'text-zinc-400 hover:bg-[#1e2027] hover:text-zinc-200'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <img
                      src={item.icon}
                      alt={item.label}
                      width={20}
                      height={20}
                      className="w-5 h-5 object-contain shrink-0"
                    />
                    <span className="truncate">{item.label}</span>
                  </span>
                  <span
                    className={`w-4 h-4 rounded flex items-center justify-center border shrink-0 ${
                      checked
                        ? 'bg-rose-500/15 border-rose-500/60 text-rose-400'
                        : 'border-zinc-700 bg-zinc-900'
                    }`}
                  >
                    {checked && <Check size={12} strokeWidth={3} />}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="p-2 border-t border-zinc-800 bg-[#14161b]">
            <button
              type="button"
              onClick={handleApply}
              className="w-full min-h-[36px] rounded-lg bg-zinc-800 hover:bg-cyan-600 text-white text-xs font-bold transition-colors cursor-pointer"
            >
              Áp Dụng
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

const QUEUE_OPTIONS: DropdownOption[] = [
  { value: '1100', label: 'Xếp Hạng' },
  { value: '1160', label: 'Cặp Đôi Hoàn Hảo', shortLabel: 'Cặp Đôi' },
];

const SERVER_OPTIONS: DropdownOption[] = [
  { value: 'ALL', label: 'Mọi Máy Chủ (Global)', shortLabel: 'Global' },
  { value: 'VN2', label: 'Việt Nam (VN2)', shortLabel: 'VN2' },
  { value: 'KR', label: 'Hàn Quốc (KR)', shortLabel: 'KR' },
  { value: 'NA1', label: 'Bắc Mỹ (NA1)', shortLabel: 'NA1' },
  { value: 'EUW1', label: 'Tây Âu (EUW1)', shortLabel: 'EUW1' },
  { value: 'TW2', label: 'Đài Loan (TW2)', shortLabel: 'TW2' },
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

const SORT_OPTIONS: DropdownOption[] = [
  { value: 'avg', label: 'Thứ Hạng TB' },
  { value: 'pick', label: 'Tỷ Lệ Chọn' },
  { value: 'win', label: 'Tỷ Lệ Thắng' },
  { value: 'top4', label: 'Tỷ Lệ Top 4' },
  { value: 'top4Share', label: 'Tỷ Trọng Top 4' },
  { value: 'winShare', label: 'Tỷ Trọng Thắng' },
  { value: 'top2', label: 'Tỷ Lệ Đi Tiếp Top 2' },
  { value: 'diffPlace', label: 'Biến Động Hạng TB' },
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
  const [clusterGroupId, setClusterGroupId] = useState<string | number | null>(null);
  const [positioningByComp, setPositioningByComp] = useState<
    Record<string, Record<string, Array<{ cell: string; count: number }>>>
  >({});
  const [loadingDetailId, setLoadingDetailId] = useState<string | null>(null);
  const [authChecked, setAuthChecked] = useState<boolean>(false);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [copiedCompId, setCopiedCompId] = useState<string | null>(null);
  const [showRecommended, setShowRecommended] = useState<boolean>(true);
  const [isUnitPickerOpen, setIsUnitPickerOpen] = useState<boolean>(false);
  const [unitPickerQuery, setUnitPickerQuery] = useState<string>('');
  const [selectedUnitIds, setSelectedUnitIds] = useState<string[]>([]);
  const compRowRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const handleCopyTeamCode = async (e: React.MouseEvent, comp: TftComp) => {
    e.stopPropagation();
    if (!comp.teamCode) {
      toast.error('Đội hình này chưa có mã nhập nhanh');
      return;
    }
    try {
      await navigator.clipboard.writeText(comp.teamCode);
      setCopiedCompId(comp.id);
      toast.success(`Đã sao chép mã đội hình ${comp.name}!`);
      setTimeout(() => {
        setCopiedCompId((prev) => (prev === comp.id ? null : prev));
      }, 1500);
    } catch {
      toast.error('Không thể sao chép tự động');
    }
  };
  const [showAll, setShowAll] = useState<boolean>(false);

  const [queue, setQueue] = useState<'1100' | '1160'>('1100');
  const [server, setServer] = useState<string>('ALL');
  const [patch, setPatch] = useState<string>('19.2b');
  const [days, setDays] = useState<string>('3');
  const [selectedRanks, setSelectedRanks] = useState<string[]>(ALL_RANK_IDS);
  const [sort, setSort] = useState<string>('avg');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [search, setSearch] = useState<string>('');

  useEffect(() => {
    const token =
      typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    const hasTokenCookie =
      typeof document !== 'undefined' &&
      /(?:^|;\s*)token=([^;]+)/.test(document.cookie);
    const loggedIn = Boolean(token || hasTokenCookie);
    setIsAuthenticated(loggedIn);
    setAuthChecked(true);
    if (!loggedIn) {
      setError('');
      setLoading(false);
    }
  }, []);

  const handleSortChange = (nextSort: string) => {
    setSort(nextSort);
    setSortDir(nextSort === 'avg' || nextSort === 'diffPlace' ? 'asc' : 'desc');
  };

  const fetchComps = useCallback(async () => {
    if (!authChecked || !isAuthenticated) return;
    setLoading(true);
    setError('');
    try {
      const rankParam =
        selectedRanks.length === 0 || selectedRanks.length === ALL_RANK_IDS.length
          ? 'ALL'
          : selectedRanks.join(',');
      const qs = new URLSearchParams({
        queue,
        server,
        patch,
        days,
        rank: rankParam,
        sort,
        sortDir,
        limit: String(initialLimit),
      });
      if (search.trim()) qs.set('search', search.trim());
      const token =
        typeof window !== 'undefined' ? localStorage.getItem('token') : null;
      const res = await fetch(`/api/tft/comps?${qs.toString()}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });
      if (res.status === 401 || res.status === 403) {
        setError('');
        setIsAuthenticated(false);
        return;
      }
      const rawJson = await res.json();
      if (rawJson?.statusCode === 401 || rawJson?.statusCode === 403) {
        setError('');
        setIsAuthenticated(false);
        return;
      }
      const json = decodeDynamicEnvelope(rawJson);
      if (!res.ok || !json?.success) {
        throw new Error('TFT_COMPS_UNAVAILABLE');
      }
      setComps(Array.isArray(json.data) ? json.data : []);
      setTotalMatches(Number(json.totalMatches || 0));
      if (json.tftSet) setTftSet(json.tftSet);
      if (json.clusterGroupId !== undefined) setClusterGroupId(json.clusterGroupId);
    } catch {
      setError('Không thể tải dữ liệu đội hình ĐTCL lúc này. Vui lòng thử lại sau.');
    } finally {
      setLoading(false);
    }
  }, [
    authChecked,
    isAuthenticated,
    queue,
    server,
    patch,
    days,
    selectedRanks,
    sort,
    sortDir,
    search,
    initialLimit,
  ]);

  useEffect(() => {
    if (!authChecked || !isAuthenticated) return;
    const timer = setTimeout(() => {
      fetchComps();
    }, search ? 250 : 0);
    return () => clearTimeout(timer);
  }, [fetchComps, search, authChecked, isAuthenticated]);

  useEffect(() => {
    if (!expandedId || !isAuthenticated) return;
    const cacheKey = `${expandedId}:${queue}`;
    if (positioningByComp[cacheKey]) return;

    let cancelled = false;
    setLoadingDetailId(expandedId);
    const params = new URLSearchParams({ queue });
    if (clusterGroupId) params.set('clusterGroupId', String(clusterGroupId));

    fetch(`/api/tft/comps/${expandedId}/detail?${params.toString()}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data?.success && data.positioning) {
          setPositioningByComp((prev) => ({
            ...prev,
            [cacheKey]: data.positioning,
          }));
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) {
          setLoadingDetailId((prev) => (prev === expandedId ? null : prev));
        }
      });

    return () => {
      cancelled = true;
    };
  }, [expandedId, queue, clusterGroupId, isAuthenticated, positioningByComp]);

  const hasCustomFilters =
    queue !== '1100' ||
    server !== 'ALL' ||
    patch !== '19.2b' ||
    days !== '3' ||
    selectedRanks.length !== ALL_RANK_IDS.length ||
    sort !== 'avg' ||
    sortDir !== 'asc' ||
    search.trim() !== '' ||
    selectedUnitIds.length > 0;

  const resetFilters = () => {
    setQueue('1100');
    setServer('ALL');
    setPatch('19.2b');
    setDays('3');
    setSelectedRanks(ALL_RANK_IDS);
    setSort('avg');
    setSortDir('asc');
    setSearch('');
    setSelectedUnitIds([]);
    setUnitPickerQuery('');
  };

  // Tổng hợp danh sách tướng duy nhất để người chơi chọn xoay bài
  const allUnitsCatalog = useMemo(() => {
    const map = new Map<string, { id: string; name: string; cost: number; icon: string; freq: number }>();
    for (const c of comps) {
      for (const u of c.units) {
        const existing = map.get(u.id);
        if (existing) {
          existing.freq += 1;
        } else {
          map.set(u.id, { id: u.id, name: u.name, cost: u.cost, icon: u.icon, freq: 1 });
        }
      }
    }
    return Array.from(map.values()).sort((a, b) => b.freq - a.freq || a.cost - b.cost);
  }, [comps]);

  const filteredUnitCatalog = useMemo(() => {
    const q = unitPickerQuery.trim().toLowerCase();
    if (!q) return allUnitsCatalog.slice(0, 36);
    return allUnitsCatalog.filter((u) => u.name.toLowerCase().includes(q)).slice(0, 36);
  }, [allUnitsCatalog, unitPickerQuery]);

  const toggleSelectedUnit = (unitId: string) => {
    setSelectedUnitIds((prev) => {
      if (prev.includes(unitId)) return prev.filter((id) => id !== unitId);
      if (prev.length >= 6) {
        toast.info('Tối đa chọn 6 tướng đang có trên sân');
        return prev;
      }
      return [...prev, unitId];
    });
  };

  // Tính 3 Đội Hình Đề Xuất nổi bật (không trùng nhau)
  const recommendedCards = useMemo(() => {
    if (comps.length === 0) return [];
    const usedIds = new Set<string>();
    const results: Array<{
      key: string;
      badge: string;
      reason: string;
      accent: 'emerald' | 'amber' | 'cyan';
      comp: TftComp;
    }> = [];

    const poolSA = comps.filter((c) => c.tier === 'S' || c.tier === 'A');
    const sourcePool = poolSA.length > 0 ? poolSA : comps;

    // 1. An toàn Top 4
    const safeTop4 = [...sourcePool].sort(
      (a, b) => b.top4Rate - a.top4Rate || a.avg - b.avg,
    )[0];
    if (safeTop4) {
      usedIds.add(safeTop4.id);
      results.push({
        key: 'safe-top4',
        badge: 'An Toàn Top 4',
        reason: `Top 4 đạt ${safeTop4.top4Rate.toFixed(1)}% · ${safeTop4.difficulty}`,
        accent: 'emerald',
        comp: safeTop4,
      });
    }

    // 2. Tỷ lệ Top 1 cao nhất
    const top1Best = [...sourcePool]
      .filter((c) => !usedIds.has(c.id))
      .sort((a, b) => b.winRate - a.winRate || a.avg - b.avg)[0];
    if (top1Best) {
      usedIds.add(top1Best.id);
      results.push({
        key: 'top1-carry',
        badge: 'Tỷ Lệ Thắng Cao',
        reason: `Tỷ lệ Top 1 đạt ${top1Best.winRate.toFixed(1)}%`,
        accent: 'amber',
        comp: top1Best,
      });
    }

    // 3. Dễ xoay bài / ít bị tranh
    const lowContested = [...sourcePool]
      .filter((c) => !usedIds.has(c.id))
      .sort((a, b) => a.pickRate - b.pickRate || a.avg - b.avg)[0];
    if (lowContested) {
      usedIds.add(lowContested.id);
      results.push({
        key: 'low-contested',
        badge: 'Ít Bị Tranh Bài',
        reason: `Tỷ lệ chọn chỉ ${lowContested.pickRate.toFixed(2)} · Hạng TB ${lowContested.avg.toFixed(2)}`,
        accent: 'cyan',
        comp: lowContested,
      });
    }

    return results;
  }, [comps]);

  const jumpToComp = (compId: string) => {
    setExpandedId(compId);
    setTimeout(() => {
      const el = compRowRefs.current[compId];
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 60);
  };

  // Lọc & chấm điểm độ khớp khi người chơi chọn tướng đang có trên sân
  const matchedComps = useMemo(() => {
    if (selectedUnitIds.length === 0) {
      return comps.map((c) => ({ comp: c, matchedCount: 0 }));
    }
    const selectedSet = new Set(selectedUnitIds);
    return comps
      .map((c) => {
        const matchedCount = c.units.filter((u) => selectedSet.has(u.id)).length;
        return { comp: c, matchedCount };
      })
      .filter((item) => item.matchedCount > 0)
      .sort((a, b) => b.matchedCount - a.matchedCount || a.comp.avg - b.comp.avg);
  }, [comps, selectedUnitIds]);

  const visibleComps =
    selectedUnitIds.length > 0 || showAll || search.trim().length > 0
      ? matchedComps
      : matchedComps.slice(0, 30);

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

        {authChecked && isAuthenticated && (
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
        )}
      </div>

      {/* Filter Bar */}
      {authChecked && isAuthenticated && (
      <div className="p-3 sm:p-4 rounded-2xl bg-zinc-900/85 border border-white/10 backdrop-blur-md mb-5 space-y-3 relative z-30">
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

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-2 sm:gap-2.5 items-center">
          <div>
            <FilterDropdown
              ariaLabel="Loại hàng chờ"
              value={queue}
              options={QUEUE_OPTIONS}
              onChange={(v) => setQueue(v as '1100' | '1160')}
            />
          </div>
          <div>
            <FilterDropdown
              ariaLabel="Máy chủ"
              value={server}
              options={SERVER_OPTIONS}
              onChange={setServer}
            />
          </div>
          <div>
            <FilterDropdown
              ariaLabel="Phiên bản"
              value={patch}
              options={PATCH_OPTIONS}
              onChange={setPatch}
            />
          </div>
          <div>
            <FilterDropdown
              ariaLabel="Khoảng thời gian"
              value={days}
              options={DAYS_OPTIONS}
              onChange={setDays}
            />
          </div>
          <div>
            <RankFilterDropdown
              selectedRanks={selectedRanks}
              onApply={setSelectedRanks}
            />
          </div>

          <div className="col-span-2 sm:col-span-1 flex items-center gap-1.5">
            <div className="flex-1 min-w-0">
              <FilterDropdown
                ariaLabel="Sắp xếp theo"
                value={sort}
                options={SORT_OPTIONS}
                onChange={handleSortChange}
                accent
              />
            </div>
            <button
              type="button"
              aria-label={sortDir === 'asc' ? 'Sắp xếp tăng dần' : 'Sắp xếp giảm dần'}
              title={sortDir === 'asc' ? 'Tăng dần' : 'Giảm dần'}
              onClick={() => setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))}
              className="min-h-[42px] w-[40px] shrink-0 rounded-xl bg-[#111318] hover:bg-[#181b22] border border-zinc-800 hover:border-zinc-700 flex items-center justify-center text-zinc-300 hover:text-amber-300 transition-colors cursor-pointer"
            >
              {sortDir === 'asc' ? <ArrowUp size={15} /> : <ArrowDown size={15} />}
            </button>
          </div>

          <div className="relative col-span-2 sm:col-span-2 lg:col-span-1">
            <Search
              size={14}
              className="text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            />
            <input
              type="text"
              placeholder="Tìm đội hình, tướng..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full min-h-[42px] bg-[#111318] border border-zinc-800 rounded-xl pl-8 pr-8 py-2 text-base sm:text-xs text-white placeholder:text-zinc-500 outline-none focus:border-cyan-500"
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
          <div className="pt-2 border-t border-zinc-800/70 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setIsUnitPickerOpen((v) => !v)}
                className={`inline-flex items-center gap-2 rounded-xl px-3 py-1.5 text-xs font-bold border transition-colors cursor-pointer ${
                  isUnitPickerOpen || selectedUnitIds.length > 0
                    ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                    : 'bg-[#111318] border-zinc-800 text-zinc-300 hover:border-zinc-700 hover:text-white'
                }`}
              >
                <Sparkles size={13} className="shrink-0" />
                <span>
                  Gợi ý xoay bài theo tướng đang có
                  {selectedUnitIds.length > 0 ? ` (${selectedUnitIds.length})` : ''}
                </span>
                {isUnitPickerOpen ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
              </button>

              <div className="flex items-center gap-3 text-[11px] text-zinc-400">
                <span>
                  Hiển thị{' '}
                  <strong className="text-white font-mono">{visibleComps.length}</strong> /{' '}
                  <strong className="text-zinc-200 font-mono">{comps.length}</strong> đội hình
                </span>
                <span className="hidden sm:inline-flex items-center gap-1 text-indigo-300/90">
                  <Unlock size={11} />
                  <span>Tướng mở khóa</span>
                </span>
                {hasCustomFilters && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="hidden sm:inline-flex items-center gap-1 text-[11px] font-bold text-rose-300 hover:text-rose-200 cursor-pointer"
                  >
                    <X size={12} />
                    <span>Đặt lại</span>
                  </button>
                )}
              </div>
            </div>

            {/* Selected unit chips */}
            {selectedUnitIds.length > 0 && !isUnitPickerOpen && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] text-zinc-400 mr-1">Đang chọn:</span>
                {selectedUnitIds.map((uid) => {
                  const unit = allUnitsCatalog.find((u) => u.id === uid);
                  if (!unit) return null;
                  return (
                    <button
                      key={uid}
                      type="button"
                      onClick={() => toggleSelectedUnit(uid)}
                      className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-amber-500/15 border border-amber-500/35 text-amber-200 text-[11px] font-semibold cursor-pointer hover:bg-amber-500/25"
                    >
                      <img src={unit.icon} alt={unit.name} className="w-4 h-4 rounded object-cover" />
                      <span>{unit.name}</span>
                      <X size={11} />
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => setSelectedUnitIds([])}
                  className="text-[11px] text-rose-300 hover:text-rose-200 font-semibold ml-1 cursor-pointer"
                >
                  Xóa hết
                </button>
              </div>
            )}

            {/* Unit Picker Drawer */}
            {isUnitPickerOpen && (
              <div className="p-3 rounded-xl bg-[#0d0f14] border border-zinc-800 space-y-2.5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="relative flex-1 max-w-xs">
                    <Search
                      size={13}
                      className="text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    />
                    <input
                      type="text"
                      value={unitPickerQuery}
                      onChange={(e) => setUnitPickerQuery(e.target.value)}
                      placeholder="Tìm nhanh tên tướng đang có..."
                      className="w-full rounded-lg bg-zinc-900 border border-zinc-700 pl-8 pr-7 py-1.5 text-base sm:text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-amber-500"
                    />
                    {unitPickerQuery && (
                      <button
                        type="button"
                        onClick={() => setUnitPickerQuery('')}
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white cursor-pointer"
                      >
                        <X size={12} />
                      </button>
                    )}
                  </div>
                  <div className="flex items-center gap-2 text-[11px] text-zinc-400">
                    <span>Chọn 1–6 tướng để hệ thống đề xuất bài khớp nhất</span>
                    {selectedUnitIds.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setSelectedUnitIds([])}
                        className="text-rose-300 hover:text-rose-200 font-bold cursor-pointer"
                      >
                        Bỏ chọn ({selectedUnitIds.length})
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto custom-dark-scrollbar pr-1">
                  {filteredUnitCatalog.map((u) => {
                    const active = selectedUnitIds.includes(u.id);
                    return (
                      <button
                        key={u.id}
                        type="button"
                        onClick={() => toggleSelectedUnit(u.id)}
                        className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-lg border text-xs font-semibold transition-all cursor-pointer ${
                          active
                            ? 'bg-amber-500/20 border-amber-400 text-amber-200 shadow-sm'
                            : 'bg-zinc-900/80 border-zinc-800 text-zinc-300 hover:border-zinc-600 hover:text-white'
                        }`}
                      >
                        <img
                          src={u.icon}
                          alt={u.name}
                          className={`w-5 h-5 rounded object-cover border ${
                            COST_BORDER[u.cost] || COST_BORDER[1]
                          }`}
                        />
                        <span>{u.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
      )}

      {/* Khối 3 Đội Hình Đề Xuất Nổi Bật */}
      {authChecked &&
        isAuthenticated &&
        !loading &&
        !error &&
        selectedUnitIds.length === 0 &&
        recommendedCards.length > 0 && (
          <div className="mb-5 space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-amber-300">
                <Sparkles size={14} />
                <span>Đội Hình Đề Xuất Theo Dữ Liệu Meta</span>
              </div>
              <button
                type="button"
                onClick={() => setShowRecommended((v) => !v)}
                className="text-[11px] font-semibold text-zinc-400 hover:text-white cursor-pointer"
              >
                {showRecommended ? 'Thu gọn' : 'Mở rộng'}
              </button>
            </div>

            {showRecommended && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {recommendedCards.map((item) => {
                  const accentBorder =
                    item.accent === 'emerald'
                      ? 'border-emerald-500/30 hover:border-emerald-400/60'
                      : item.accent === 'amber'
                        ? 'border-amber-500/30 hover:border-amber-400/60'
                        : 'border-cyan-500/30 hover:border-cyan-400/60';
                  const badgeStyle =
                    item.accent === 'emerald'
                      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                      : item.accent === 'amber'
                        ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                        : 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30';
                  const BadgeIcon =
                    item.accent === 'emerald'
                      ? ShieldCheck
                      : item.accent === 'amber'
                        ? Crown
                        : Sparkles;

                  return (
                    <div
                      key={item.key}
                      role="button"
                      tabIndex={0}
                      onClick={() => jumpToComp(item.comp.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          jumpToComp(item.comp.id);
                        }
                      }}
                      className={`rounded-2xl bg-zinc-900/80 border ${accentBorder} p-3.5 transition-all cursor-pointer flex flex-col justify-between gap-3`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold ${badgeStyle}`}
                          >
                            <BadgeIcon size={11} />
                            <span>{item.badge}</span>
                          </span>
                          <div className="font-extrabold text-sm text-white truncate mt-1.5">
                            {item.comp.name}
                          </div>
                          <div className="text-[11px] text-zinc-400 mt-0.5">{item.reason}</div>
                        </div>

                        {item.comp.teamCode && (
                          <button
                            type="button"
                            onClick={(e) => handleCopyTeamCode(e, item.comp)}
                            title="Sao chép mã đội hình ĐTCL"
                            className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-zinc-700/80 bg-zinc-950/80 text-zinc-300 hover:border-cyan-500/50 hover:text-cyan-300 transition-colors cursor-pointer shrink-0"
                          >
                            {copiedCompId === item.comp.id ? (
                              <Check size={14} className="text-emerald-400" />
                            ) : (
                              <Copy size={14} />
                            )}
                          </button>
                        )}
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-zinc-800/80">
                        <div className="flex items-center gap-1">
                          {item.comp.units.slice(0, 5).map((u) => (
                            <img
                              key={u.id}
                              src={u.icon}
                              alt={u.name}
                              title={u.name}
                              className={`w-7 h-7 rounded-lg object-cover border ${
                                COST_BORDER[u.cost] || COST_BORDER[1]
                              }`}
                            />
                          ))}
                        </div>
                        <div className="text-right font-mono text-[11px] shrink-0">
                          <span className="text-emerald-400 font-bold">
                            {item.comp.avg.toFixed(2)}
                          </span>
                          <span className="text-zinc-500 mx-1">·</span>
                          <span className="text-cyan-300 font-semibold">
                            {item.comp.top4Rate.toFixed(0)}% T4
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

      {/* Content */}
      {!authChecked || loading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div
              key={i}
              className="h-28 rounded-2xl bg-zinc-900/60 border border-zinc-800 animate-pulse"
            />
          ))}
        </div>
      ) : !isAuthenticated ? (
        <div className="p-8 sm:p-12 rounded-2xl bg-zinc-900/80 border border-cyan-500/25 text-center space-y-5 backdrop-blur-md">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-300 shadow-[0_0_24px_rgba(6,182,212,0.2)]">
            <Lock size={26} />
          </div>
          <div className="space-y-2 max-w-md mx-auto">
            <h2 className="text-lg sm:text-xl font-black text-white">
              Đăng nhập để xem Meta ĐTCL Thời Gian Thực
            </h2>
            <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
              Dữ liệu đội hình hàng đầu, tỷ lệ thắng, trang bị chuẩn và bộ lọc theo bậc Rank được bảo vệ dành riêng cho thành viên LeoRank.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <Link
              href="/login?redirect=/tft/comps"
              className="inline-flex items-center gap-2 min-h-[42px] px-6 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white text-xs sm:text-sm font-extrabold shadow-lg shadow-cyan-500/20 transition-all"
            >
              <LogIn size={15} />
              <span>Đăng Nhập Ngay</span>
            </Link>
            <Link
              href="/register?redirect=/tft/comps"
              className="inline-flex items-center gap-2 min-h-[42px] px-5 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-zinc-200 text-xs sm:text-sm font-bold transition-colors"
            >
              <UserPlus size={15} />
              <span>Tạo Tài Khoản</span>
            </Link>
          </div>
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
          {visibleComps.map(({ comp, matchedCount }) => {
            const isExpanded = expandedId === comp.id;
            return (
              <div
                key={comp.id}
                ref={(el) => {
                  compRowRefs.current[comp.id] = el;
                }}
                className="rounded-2xl bg-zinc-900/75 border border-zinc-800/90 hover:border-zinc-700 transition-all"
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
                          {matchedCount > 0 && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/50 text-amber-200">
                              Khớp {matchedCount}/{selectedUnitIds.length} tướng
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="lg:hidden flex items-center gap-1.5 shrink-0">
                      {comp.teamCode && (
                        <button
                          type="button"
                          onClick={(e) => handleCopyTeamCode(e, comp)}
                          title="Sao chép mã đội hình ĐTCL"
                          aria-label={`Sao chép mã đội hình ${comp.name}`}
                          className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-zinc-700/80 bg-zinc-950/80 text-zinc-300 hover:border-cyan-500/50 hover:text-cyan-300 transition-colors cursor-pointer shrink-0"
                        >
                          {copiedCompId === comp.id ? (
                            <Check size={14} className="text-emerald-400" />
                          ) : (
                            <Copy size={14} />
                          )}
                        </button>
                      )}
                      <span className="text-zinc-400 p-1 shrink-0">
                        {isExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                      </span>
                    </div>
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

                    {/* Mobile: 5-col wrap grid; Desktop: horizontal row with headroom for stars & unlock */}
                    <div className="sm:overflow-x-auto sm:no-scrollbar pt-3.5 pb-1 px-2 -mx-2">
                      <div className="grid grid-cols-5 gap-x-1.5 gap-y-3 sm:flex sm:items-start sm:gap-2 sm:min-w-max">
                        {comp.units.slice(0, 9).map((u) => (
                          <div
                            key={u.id}
                            className="flex flex-col items-center sm:w-12 sm:shrink-0"
                          >
                            <div className="relative">
                              {u.isUnlockable && (
                                <div
                                  title={
                                    u.unlockCondition
                                      ? `Tướng mở khóa: ${u.unlockCondition}`
                                      : 'Tướng mở khóa trong trận'
                                  }
                                  className="absolute -top-1.5 -left-1.5 z-20 w-4 h-4 rounded-full bg-[#12162e] border border-indigo-400/80 text-indigo-300 flex items-center justify-center shadow"
                                >
                                  <Unlock size={9} strokeWidth={2.5} />
                                </div>
                              )}
                              {u.isStar && (
                                <div
                                  title="Ưu tiên 3 sao"
                                  className="absolute -top-2.5 left-1/2 -translate-x-1/2 z-30 flex items-center gap-0.5 bg-zinc-950 border border-amber-500/50 px-1 py-[1px] rounded-full text-amber-400 shadow-sm"
                                >
                                  <Star size={7} className="fill-amber-400" />
                                  <Star size={7} className="fill-amber-400" />
                                  <Star size={7} className="fill-amber-400" />
                                </div>
                              )}
                              <img
                                src={u.icon}
                                alt={u.name}
                                width={44}
                                height={44}
                                loading="lazy"
                                className={`w-11 h-11 rounded-xl object-cover border-2 bg-zinc-950 ${
                                  selectedUnitIds.includes(u.id)
                                    ? 'border-amber-400 ring-2 ring-amber-400/50'
                                    : COST_BORDER[u.cost] || COST_BORDER[1]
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
                    <div
                      title={`${comp.count.toLocaleString('vi-VN')} người chơi cầm bài này trong ${Math.max(1, Math.round(totalMatches / 8)).toLocaleString('vi-VN')} trận ${queue === '1160' ? 'Cặp Đôi Hoàn Hảo' : 'Xếp Hạng'} (${SERVER_OPTIONS.find((s) => s.value === server)?.label || 'Global'})`}
                      className="group/stats relative w-full lg:w-auto grid grid-cols-4 gap-2 sm:gap-5 text-center bg-zinc-950/60 lg:bg-transparent rounded-xl p-2 lg:p-0 border border-zinc-800/60 lg:border-0"
                    >
                      {totalMatches > 0 && (
                        <div className="pointer-events-none hidden lg:group-hover/stats:block absolute -top-11 right-0 z-40 whitespace-nowrap rounded-lg bg-zinc-100 text-zinc-900 px-3 py-1.5 text-[11px] font-semibold shadow-xl">
                          {comp.count.toLocaleString('vi-VN')} người chơi cầm bài này trong{' '}
                          {Math.max(1, Math.round(totalMatches / 8)).toLocaleString('vi-VN')} trận{' '}
                          {queue === '1160' ? 'Cặp Đôi' : 'Xếp Hạng'} (
                          {SERVER_OPTIONS.find((s) => s.value === server)?.shortLabel || 'Global'})
                        </div>
                      )}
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

                    <div className="hidden lg:flex items-center gap-1.5 shrink-0">
                      {comp.teamCode && (
                        <button
                          type="button"
                          onClick={(e) => handleCopyTeamCode(e, comp)}
                          title="Sao chép mã đội hình ĐTCL"
                          aria-label={`Sao chép mã đội hình ${comp.name}`}
                          className="inline-flex items-center justify-center w-9 h-9 rounded-xl border border-zinc-700/80 bg-zinc-950/80 text-zinc-300 hover:border-cyan-500/50 hover:text-cyan-300 transition-colors cursor-pointer shrink-0"
                        >
                          {copiedCompId === comp.id ? (
                            <Check size={15} className="text-emerald-400" />
                          ) : (
                            <Copy size={15} />
                          )}
                        </button>
                      )}
                      <span className="hidden lg:inline-flex text-zinc-400 hover:text-white p-1">
                        {isExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Expanded Detail Panel */}
                {isExpanded && (
                  <div className="px-3.5 sm:px-4 pb-4 pt-3 border-t border-zinc-800/80 bg-zinc-950/60 rounded-b-2xl space-y-4">
                    <TftHexBoard
                      units={comp.units}
                      positioning={positioningByComp[`${comp.id}:${queue}`] || null}
                      loading={
                        loadingDetailId === comp.id && !positioningByComp[`${comp.id}:${queue}`]
                      }
                    />

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
