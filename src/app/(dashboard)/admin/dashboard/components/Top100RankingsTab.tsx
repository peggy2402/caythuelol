'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Trophy,
  Star,
  DollarSign,
  ShoppingBag,
  ArrowUpRight,
  Search,
  Loader2,
  ChevronLeft,
  ChevronRight,
  Award,
} from 'lucide-react';
import { toast } from 'sonner';
import UserBadge from '@/components/UserBadge';
import { DateRangeValue, formatDateVN } from './DatePresetBar';

interface Top100RankingsTabProps {
  dateRange: DateRangeValue;
}

const CUSTOMER_SORTS = [
  { key: 'spent', label: 'Chi tiêu nhiều nhất', icon: DollarSign },
  { key: 'orders', label: 'Nhiều đơn nhất', icon: ShoppingBag },
  { key: 'deposits', label: 'Nạp ngân hàng nhiều nhất', icon: ArrowUpRight },
] as const;

const BOOSTER_SORTS = [
  { key: 'rating', label: 'Đánh giá chất lượng nhất', icon: Star },
  { key: 'orders', label: 'Nhiều đơn hoàn thành nhất', icon: Award },
  { key: 'earnings', label: 'Doanh thu thực nhận cao nhất', icon: Trophy },
] as const;

const PAGE_SIZE = 10;

export default function Top100RankingsTab({ dateRange }: Top100RankingsTabProps) {
  const [entityType, setEntityType] = useState<'customers' | 'boosters'>('customers');
  const [sortBy, setSortBy] = useState<string>('spent');
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const handleSwitchEntity = (nextType: 'customers' | 'boosters') => {
    setEntityType(nextType);
    setSortBy(nextType === 'customers' ? 'spent' : 'rating');
    setPage(1);
    setSearch('');
  };

  const fetchTop100 = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        type: entityType,
        sortBy,
        startDate: dateRange.from,
        endDate: dateRange.to,
      });
      const res = await fetch(`/api/admin/rankings/top100?${params.toString()}`);
      const data = await res.json();
      if (res.ok && data.success) {
        setItems(data.items || []);
        setPage(1);
      } else {
        toast.error(data.message || 'Không thể tải Bảng xếp hạng Top 100');
      }
    } catch {
      toast.error('Lỗi tải Bảng xếp hạng Top 100');
    } finally {
      setLoading(false);
    }
  }, [entityType, sortBy, dateRange]);

  useEffect(() => {
    fetchTop100();
  }, [fetchTop100]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        String(item.username || '').toLowerCase().includes(q) ||
        String(item.email || '').toLowerCase().includes(q),
    );
  }, [items, search]);

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / PAGE_SIZE));
  const pagedItems = filteredItems.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const sortOptions = entityType === 'customers' ? CUSTOMER_SORTS : BOOSTER_SORTS;

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 sm:p-6 space-y-5 shadow-xl">
      {/* Header Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-2 bg-zinc-950 p-1.5 rounded-xl border border-zinc-800 w-fit">
          <button
            type="button"
            onClick={() => handleSwitchEntity('customers')}
            className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-bold transition-all cursor-pointer ${
              entityType === 'customers'
                ? 'bg-blue-600 text-white shadow'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            Top 100 Khách hàng
          </button>
          <button
            type="button"
            onClick={() => handleSwitchEntity('boosters')}
            className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-bold transition-all cursor-pointer ${
              entityType === 'boosters'
                ? 'bg-purple-600 text-white shadow'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            Top 100 Boosters
          </button>
        </div>

        <div className="relative w-full lg:w-72">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Tìm theo username hoặc email..."
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-xs sm:text-sm text-white placeholder:text-zinc-500 focus:border-blue-500 focus:outline-none"
          />
        </div>
      </div>

      {/* Sort Criteria Pills */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {sortOptions.map((opt) => {
            const Icon = opt.icon;
            const active = sortBy === opt.key;
            return (
              <button
                key={opt.key}
                type="button"
                onClick={() => setSortBy(opt.key)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 border transition-all cursor-pointer ${
                  active
                    ? 'bg-zinc-800 text-white border-zinc-600'
                    : 'bg-zinc-950/60 text-zinc-400 border-zinc-800 hover:text-white'
                }`}
              >
                <Icon size={14} className={active ? 'text-amber-400' : 'text-zinc-500'} />
                <span>{opt.label}</span>
              </button>
            );
          })}
        </div>
        <span className="text-xs text-zinc-500">
          Kỳ: {formatDateVN(dateRange.from)} → {formatDateVN(dateRange.to)} • {filteredItems.length} kết quả
        </span>
      </div>

      {/* Ranking Table */}
      {loading ? (
        <div className="py-14 flex items-center justify-center gap-2 text-zinc-400 text-sm">
          <Loader2 size={18} className="animate-spin text-blue-400" />
          <span>Đang tải bảng xếp hạng Top 100...</span>
        </div>
      ) : pagedItems.length === 0 ? (
        <div className="py-14 text-center text-zinc-500 text-sm border border-dashed border-zinc-800 rounded-xl">
          Chưa có dữ liệu xếp hạng trong khoảng thời gian đã chọn.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-zinc-800 text-zinc-400 text-[11px] uppercase">
                <th className="py-3 pr-3 w-14 text-center">Hạng</th>
                <th className="py-3 pr-3">Tài khoản</th>
                {entityType === 'customers' ? (
                  sortBy === 'deposits' ? (
                    <>
                      <th className="py-3 pr-3 text-right">Số lần nạp</th>
                      <th className="py-3 text-right">Tổng nạp ngân hàng</th>
                    </>
                  ) : (
                    <>
                      <th className="py-3 pr-3 text-right">Số đơn hoàn thành</th>
                      <th className="py-3 text-right">Tổng thực chi</th>
                    </>
                  )
                ) : (
                  <>
                    <th className="py-3 pr-3 text-right">Đánh giá chất lượng</th>
                    <th className="py-3 pr-3 text-right">Đơn hoàn thành</th>
                    <th className="py-3 text-right">Thu nhập thực nhận</th>
                  </>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/70">
              {pagedItems.map((row, idx) => {
                const rank = (page - 1) * PAGE_SIZE + idx + 1;
                return (
                  <tr key={row._id} className="hover:bg-zinc-950/60 transition-colors">
                    <td className="py-3 pr-3 text-center font-black font-mono">
                      <span
                        className={
                          rank === 1
                            ? 'text-amber-400'
                            : rank === 2
                              ? 'text-zinc-300'
                              : rank === 3
                                ? 'text-amber-600'
                                : 'text-zinc-500'
                        }
                      >
                        #{rank}
                      </span>
                    </td>
                    <td className="py-3 pr-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={row.avatar || '/default-avatar.png'}
                          alt={row.username}
                          className="w-9 h-9 rounded-full object-cover ring-1 ring-white/10 shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="font-bold text-white flex items-center gap-1.5">
                            <span className="truncate">{row.username}</span>
                            <UserBadge
                              role={entityType === 'boosters' ? 'BOOSTER' : 'CUSTOMER'}
                              totalSpent={row.totalSpent || row.totalDeposited}
                              size="xs"
                            />
                          </div>
                          <div className="text-[11px] text-zinc-500 truncate">{row.email}</div>
                        </div>
                      </div>
                    </td>

                    {entityType === 'customers' ? (
                      sortBy === 'deposits' ? (
                        <>
                          <td className="py-3 pr-3 text-right font-mono text-zinc-300">
                            {row.depositCount || 0} lần
                          </td>
                          <td className="py-3 text-right font-mono font-bold text-emerald-400 whitespace-nowrap">
                            {Number(row.totalDeposited || 0).toLocaleString('vi-VN')} đ
                          </td>
                        </>
                      ) : (
                        <>
                          <td className="py-3 pr-3 text-right font-mono text-zinc-300">
                            {row.orderCount || 0} đơn
                          </td>
                          <td className="py-3 text-right font-mono font-bold text-blue-400 whitespace-nowrap">
                            {Number(row.totalSpent || 0).toLocaleString('vi-VN')} đ
                          </td>
                        </>
                      )
                    ) : (
                      <>
                        <td className="py-3 pr-3 text-right whitespace-nowrap">
                          <span className="inline-flex items-center gap-1 font-mono font-bold text-amber-400">
                            <Star size={13} className="fill-amber-400 text-amber-400" />
                            {Number(row.avgRating || 0).toFixed(2)}
                          </span>
                          <span className="text-[11px] text-zinc-500 ml-1">
                            ({row.ratingCount || 0} lượt)
                          </span>
                        </td>
                        <td className="py-3 pr-3 text-right font-mono text-zinc-300">
                          {row.orderCount || 0} đơn
                        </td>
                        <td className="py-3 text-right font-mono font-bold text-emerald-400 whitespace-nowrap">
                          {Number(row.totalEarnings || 0).toLocaleString('vi-VN')} đ
                        </td>
                      </>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="pt-3 border-t border-zinc-800 flex items-center justify-between text-xs text-zinc-400">
          <span>
            Trang <strong className="text-white">{page}</strong> / {totalPages}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
              className="px-3 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 hover:border-zinc-700 disabled:opacity-40 inline-flex items-center gap-1 cursor-pointer"
            >
              <ChevronLeft size={14} /> Trước
            </button>
            <button
              type="button"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages}
              className="px-3 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 hover:border-zinc-700 disabled:opacity-40 inline-flex items-center gap-1 cursor-pointer"
            >
              Sau <ChevronRight size={14} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
