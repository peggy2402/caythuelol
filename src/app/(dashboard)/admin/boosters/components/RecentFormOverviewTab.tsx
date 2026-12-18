'use client';

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import Image from 'next/image';
import {
  TrendingUp,
  TrendingDown,
  Minus,
  Activity,
  Search,
  X,
  Star,
  ExternalLink,
  BarChart3,
  User as UserIcon,
  ArrowUpDown,
  Users,
  AlertTriangle,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import { toast } from 'sonner';
import { apiFetch } from '@/lib/api';
import BarLoader from '@/components/ui/BarLoader';
import BoosterRecentForm from '@/components/BoosterRecentForm';
import AdminModalShell from './AdminModalShell';
import {
  RecentFormOverviewItem,
  RecentFormSummary,
  isSafeImageSrc,
} from '../types';

interface RecentFormOverviewTabProps {
  refreshNonce: number;
}

type SortKey = 'trend_desc' | 'trend_asc' | 'orders_desc' | 'rating_desc' | 'complaint_desc';

export default function RecentFormOverviewTab({ refreshNonce }: RecentFormOverviewTabProps) {
  const [days, setDays] = useState<7 | 30 | 90>(30);
  const [trendFilter, setTrendFilter] = useState<'ALL' | 'IMPROVING' | 'STABLE' | 'DECLINING'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortKey>('trend_desc');
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<RecentFormOverviewItem[]>([]);
  const [summary, setSummary] = useState<RecentFormSummary>({
    total: 0,
    improving: 0,
    stable: 0,
    declining: 0,
  });
  const [selectedBooster, setSelectedBooster] = useState<RecentFormOverviewItem | null>(null);

  const requestSeqRef = useRef(0);

  const loadOverview = useCallback(async () => {
    const seq = ++requestSeqRef.current;
    setLoading(true);
    try {
      const res = await apiFetch(`/api/ranking/admin/recent-form-overview?days=${days}`);
      if (seq !== requestSeqRef.current) return;
      setItems(Array.isArray(res.items) ? res.items : []);
      setSummary(res.summary || { total: 0, improving: 0, stable: 0, declining: 0 });
    } catch (err: any) {
      if (seq !== requestSeqRef.current) return;
      toast.error(err?.message || 'Không thể tải dữ liệu phong độ Booster');
    } finally {
      if (seq === requestSeqRef.current) {
        setLoading(false);
      }
    }
  }, [days]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview, refreshNonce]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    const list = items.filter((item) => {
      if (trendFilter !== 'ALL' && item.trend !== trendFilter) return false;
      if (q) {
        const hay = `${item.displayName || ''} ${item.username || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      switch (sortBy) {
        case 'trend_asc':
          return (a.trendScore ?? 0) - (b.trendScore ?? 0);
        case 'orders_desc':
          return (b.completedOrders ?? 0) - (a.completedOrders ?? 0);
        case 'rating_desc':
          return (b.customerRating ?? -1) - (a.customerRating ?? -1);
        case 'complaint_desc':
          return (b.complaintRate ?? -1) - (a.complaintRate ?? -1);
        case 'trend_desc':
        default:
          return (b.trendScore ?? 0) - (a.trendScore ?? 0);
      }
    });
  }, [items, trendFilter, searchQuery, sortBy]);

  const renderTrendBadge = (trend: RecentFormOverviewItem['trend'], label: string) => {
    if (trend === 'IMPROVING') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/35 whitespace-nowrap shrink-0">
          <TrendingUp className="w-3 h-3 shrink-0" />
          <span>{label}</span>
        </span>
      );
    }
    if (trend === 'DECLINING') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-500/15 text-rose-300 border border-rose-500/35 whitespace-nowrap shrink-0">
          <TrendingDown className="w-3 h-3 shrink-0" />
          <span>{label}</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-500/15 text-blue-300 border border-blue-500/35 whitespace-nowrap shrink-0">
        <Minus className="w-3 h-3 shrink-0" />
        <span>{label}</span>
      </span>
    );
  };

  const renderComplaintValue = (rate?: number | null) => {
    if (rate === null || rate === undefined) {
      return <span className="text-zinc-500">--</span>;
    }
    return (
      <span className={rate > 0 ? 'text-rose-400 font-bold' : 'text-emerald-400 font-semibold'}>
        {rate}%
      </span>
    );
  };

  return (
    <div className="space-y-4 sm:space-y-5 animate-in fade-in duration-200">
      {/* 4 Clickable Summary Filter Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3.5">
        {(
          [
            {
              key: 'ALL' as const,
              label: 'Tổng theo dõi',
              value: summary.total,
              icon: Users,
              activeCls: 'bg-cyan-500/10 border-cyan-500/60',
              iconCls: 'bg-cyan-500/15 text-cyan-400 border-cyan-500/25',
              valCls: 'text-white',
            },
            {
              key: 'IMPROVING' as const,
              label: 'Cải thiện',
              value: summary.improving,
              icon: TrendingUp,
              activeCls: 'bg-emerald-500/10 border-emerald-500/60',
              iconCls: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/25',
              valCls: 'text-emerald-400',
            },
            {
              key: 'STABLE' as const,
              label: 'Ổn định',
              value: summary.stable,
              icon: Minus,
              activeCls: 'bg-blue-500/10 border-blue-500/60',
              iconCls: 'bg-blue-500/15 text-blue-400 border-blue-500/25',
              valCls: 'text-blue-400',
            },
            {
              key: 'DECLINING' as const,
              label: 'Suy giảm',
              value: summary.declining,
              icon: TrendingDown,
              activeCls: 'bg-rose-500/10 border-rose-500/60',
              iconCls: 'bg-rose-500/15 text-rose-400 border-rose-500/25',
              valCls: 'text-rose-400',
            },
          ]
        ).map((card) => {
          const Icon = card.icon;
          const isActive = trendFilter === card.key;
          return (
            <button
              key={card.key}
              type="button"
              onClick={() => setTrendFilter(card.key)}
              className={`text-left p-3.5 sm:p-4 rounded-2xl border flex items-center justify-between gap-2.5 transition-all cursor-pointer ${
                isActive
                  ? card.activeCls
                  : 'bg-zinc-900/65 border-zinc-800 hover:border-zinc-700'
              }`}
            >
              <div className="min-w-0">
                <div className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider truncate">
                  {card.label}
                </div>
                <div className={`text-xl sm:text-2xl font-black mt-1 tabular-nums ${card.valCls}`}>
                  {card.value}
                </div>
              </div>
              <div
                className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl border flex items-center justify-center shrink-0 ${card.iconCls}`}
              >
                <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
            </button>
          );
        })}
      </div>

      {/* Controls Toolbar: Search + Sort + Period Segmented Selector */}
      <div className="bg-zinc-900/50 border border-zinc-800/90 rounded-2xl p-3 sm:p-3.5 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-2.5 sm:gap-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-1 min-w-0">
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Tìm booster theo tên hoặc @username..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full min-h-[40px] bg-zinc-950 border border-zinc-800 rounded-xl pl-9 pr-9 py-2 text-base sm:text-xs text-white placeholder:text-zinc-500 focus:border-cyan-500/60 outline-none"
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

          <div className="relative flex items-center shrink-0">
            <ArrowUpDown className="w-3.5 h-3.5 text-zinc-500 absolute left-3 pointer-events-none" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortKey)}
              aria-label="Sắp xếp phong độ"
              className="w-full sm:w-auto min-h-[40px] bg-zinc-950 border border-zinc-800 rounded-xl pl-8 pr-8 py-2 text-base sm:text-xs font-semibold text-zinc-200 focus:border-cyan-500 outline-none cursor-pointer"
            >
              <option value="trend_desc">Xu hướng tốt nhất</option>
              <option value="trend_asc">Cần chú ý (suy giảm)</option>
              <option value="orders_desc">Đơn hoàn thành nhiều</option>
              <option value="rating_desc">Rating cao nhất</option>
              <option value="complaint_desc">Khiếu nại cao nhất</option>
            </select>
          </div>
        </div>

        {/* Timeframe Selector */}
        <div className="grid grid-cols-3 sm:inline-flex items-center rounded-xl bg-zinc-950 border border-zinc-800 p-1 shrink-0">
          {([7, 30, 90] as const).map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setDays(d)}
              className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                days === d
                  ? 'bg-cyan-500 text-zinc-950 shadow-sm'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              {d} ngày
            </button>
          ))}
        </div>
      </div>

      {/* Main Content */}
      {loading ? (
        <div className="bg-zinc-900/50 border border-zinc-800 rounded-2xl p-6">
          <BarLoader className="py-12" label={`Đang tổng hợp phong độ ${days} ngày...`} />
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="bg-zinc-900/40 border border-zinc-800 rounded-2xl py-14 px-4 text-center space-y-2">
          <div className="w-11 h-11 rounded-2xl bg-zinc-800/80 text-zinc-400 flex items-center justify-center mx-auto">
            <Activity className="w-5 h-5" />
          </div>
          <p className="text-sm font-bold text-zinc-300">Không có Booster nào khớp bộ lọc</p>
          <p className="text-xs text-zinc-500">
            Thử chọn nhóm xu hướng khác hoặc xóa từ khóa tìm kiếm.
          </p>
        </div>
      ) : (
        <>
          {/* Desktop Table (xl+: 1280px+) */}
          <div className="hidden xl:block rounded-2xl bg-zinc-900/60 border border-zinc-800 overflow-hidden shadow-xl">
            <div className="overflow-x-auto custom-dark-scrollbar">
              <table className="w-full text-left text-sm">
                <thead className="bg-zinc-950/90 text-zinc-400 text-[11px] uppercase font-bold tracking-wider border-b border-zinc-800">
                  <tr>
                    <th className="px-4 py-3.5">Booster</th>
                    <th className="px-4 py-3.5">Xu hướng</th>
                    <th className="px-4 py-3.5 text-right whitespace-nowrap">Đơn ({days}N / Trước)</th>
                    <th className="px-4 py-3.5 text-right whitespace-nowrap">Thành công</th>
                    <th className="px-4 py-3.5 text-right whitespace-nowrap">Rating</th>
                    <th className="px-4 py-3.5 text-right whitespace-nowrap">Đúng hạn</th>
                    <th className="px-4 py-3.5 text-right whitespace-nowrap">Khiếu nại</th>
                    <th className="px-4 py-3.5 text-right whitespace-nowrap">Chi tiết</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/70 text-xs">
                  {filteredItems.map((item) => {
                    const dispName = item.displayName || item.username;
                    const deltaOrders = (item.completedOrders ?? 0) - (item.prevCompletedOrders ?? 0);

                    return (
                      <tr key={item.boosterId} className="hover:bg-zinc-800/35 transition-colors">
                        <td className="px-4 py-3.5 max-w-[230px]">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-8 h-8 rounded-full bg-zinc-800 overflow-hidden relative shrink-0 border border-zinc-700">
                              {isSafeImageSrc(item.avatar) ? (
                                <Image
                                  src={item.avatar!}
                                  alt={item.username}
                                  fill
                                  sizes="32px"
                                  className="object-cover"
                                />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center text-zinc-400">
                                  <UserIcon className="w-3.5 h-3.5" />
                                </div>
                              )}
                            </div>
                            <div className="min-w-0 flex-1">
                              <a
                                href={`/b/${item.username}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="font-bold text-white hover:text-cyan-400 transition-colors inline-flex items-center gap-1 max-w-full"
                              >
                                <span className="truncate">{dispName}</span>
                                <ExternalLink className="w-3 h-3 text-zinc-500 shrink-0" />
                              </a>
                              {dispName !== item.username && (
                                <div className="text-[11px] text-zinc-500 font-mono truncate">
                                  @{item.username}
                                </div>
                              )}
                            </div>
                          </div>
                        </td>

                        <td className="px-4 py-3.5">
                          {renderTrendBadge(item.trend, item.trendLabel)}
                        </td>

                        <td className="px-4 py-3.5 text-right font-mono whitespace-nowrap tabular-nums">
                          <span className="text-white font-bold">{item.completedOrders}</span>
                          <span className="text-zinc-500"> / {item.prevCompletedOrders}</span>
                          {deltaOrders !== 0 && (
                            <span
                              className={`ml-1.5 text-[10px] font-bold ${
                                deltaOrders > 0 ? 'text-emerald-400' : 'text-rose-400'
                              }`}
                            >
                              ({deltaOrders > 0 ? `+${deltaOrders}` : deltaOrders})
                            </span>
                          )}
                        </td>

                        <td className="px-4 py-3.5 text-right font-mono text-zinc-200 whitespace-nowrap tabular-nums">
                          {item.successRate !== null && item.successRate !== undefined
                            ? `${item.successRate}%`
                            : '--'}
                        </td>

                        <td className="px-4 py-3.5 text-right font-mono whitespace-nowrap tabular-nums">
                          {item.customerRating !== null && item.customerRating !== undefined ? (
                            <span className="inline-flex items-center justify-end gap-1 text-amber-400 font-bold">
                              <span>{Number(item.customerRating).toFixed(1)}</span>
                              <Star className="w-3 h-3 fill-current shrink-0" />
                            </span>
                          ) : (
                            <span className="text-zinc-500">--</span>
                          )}
                        </td>

                        <td className="px-4 py-3.5 text-right font-mono text-zinc-200 whitespace-nowrap tabular-nums">
                          {item.onTimeRate !== null && item.onTimeRate !== undefined
                            ? `${item.onTimeRate}%`
                            : '--'}
                        </td>

                        <td className="px-4 py-3.5 text-right font-mono whitespace-nowrap tabular-nums">
                          {renderComplaintValue(item.complaintRate)}
                        </td>

                        <td className="px-4 py-3.5 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => setSelectedBooster(item)}
                            className="min-h-[34px] px-3 py-1.5 rounded-xl bg-zinc-800 hover:bg-cyan-500/20 text-cyan-300 border border-zinc-700 hover:border-cyan-500/40 font-bold transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <BarChart3 className="w-3.5 h-3.5 shrink-0" />
                            <span>Chi tiết</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile / Tablet / Small Laptop Cards (< xl) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 xl:hidden">
            {filteredItems.map((item) => {
              const dispName = item.displayName || item.username;
              const deltaOrders = (item.completedOrders ?? 0) - (item.prevCompletedOrders ?? 0);

              return (
                <div
                  key={item.boosterId}
                  className="bg-zinc-900/65 border border-zinc-800/90 hover:border-zinc-700 rounded-2xl p-3.5 sm:p-4 flex flex-col justify-between gap-3 transition-colors"
                >
                  <div className="space-y-3">
                    {/* Header: Avatar + Name + Trend */}
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="flex items-center gap-2.5 min-w-0 flex-1">
                        <div className="w-10 h-10 rounded-full bg-zinc-800 overflow-hidden relative shrink-0 border border-zinc-700">
                          {isSafeImageSrc(item.avatar) ? (
                            <Image
                              src={item.avatar!}
                              alt={item.username}
                              fill
                              sizes="40px"
                              className="object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-zinc-400">
                              <UserIcon className="w-4 h-4" />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <a
                            href={`/b/${item.username}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-extrabold text-white hover:text-cyan-400 text-sm inline-flex items-center gap-1 max-w-full transition-colors"
                          >
                            <span className="truncate">{dispName}</span>
                            <ExternalLink className="w-3 h-3 text-zinc-500 shrink-0" />
                          </a>
                          <div className="text-[11px] text-zinc-500 font-mono truncate">
                            @{item.username}
                          </div>
                        </div>
                      </div>

                      {renderTrendBadge(item.trend, item.trendLabel)}
                    </div>

                    {/* 4-cell KPI Mini Grid */}
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="bg-zinc-950/90 px-3 py-2 rounded-xl border border-zinc-800/90">
                        <span className="block text-[10px] text-zinc-500 font-semibold uppercase">
                          Đơn ({days}N / Trước)
                        </span>
                        <div className="mt-0.5 font-mono tabular-nums flex items-center gap-1 whitespace-nowrap">
                          <span className="text-white font-bold">{item.completedOrders}</span>
                          <span className="text-zinc-500">/ {item.prevCompletedOrders}</span>
                          {deltaOrders !== 0 && (
                            <span
                              className={`text-[10px] font-bold ${
                                deltaOrders > 0 ? 'text-emerald-400' : 'text-rose-400'
                              }`}
                            >
                              ({deltaOrders > 0 ? `+${deltaOrders}` : deltaOrders})
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="bg-zinc-950/90 px-3 py-2 rounded-xl border border-zinc-800/90">
                        <span className="block text-[10px] text-zinc-500 font-semibold uppercase">
                          Đánh giá
                        </span>
                        <div className="mt-0.5 font-mono tabular-nums whitespace-nowrap">
                          {item.customerRating !== null && item.customerRating !== undefined ? (
                            <span className="inline-flex items-center gap-1 text-amber-400 font-bold">
                              <span>{Number(item.customerRating).toFixed(1)}</span>
                              <Star className="w-3 h-3 fill-current shrink-0" />
                            </span>
                          ) : (
                            <span className="text-zinc-500">--</span>
                          )}
                        </div>
                      </div>

                      <div className="bg-zinc-950/90 px-3 py-2 rounded-xl border border-zinc-800/90">
                        <span className="text-[10px] text-zinc-500 font-semibold uppercase inline-flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3 text-cyan-400 shrink-0" />
                          <span>Thành công</span>
                        </span>
                        <div className="mt-0.5 font-mono font-bold text-zinc-100 whitespace-nowrap tabular-nums">
                          {item.successRate !== null && item.successRate !== undefined
                            ? `${item.successRate}%`
                            : '--'}
                        </div>
                      </div>

                      <div className="bg-zinc-950/90 px-3 py-2 rounded-xl border border-zinc-800/90">
                        <span className="text-[10px] text-zinc-500 font-semibold uppercase inline-flex items-center gap-1">
                          <Clock className="w-3 h-3 text-blue-400 shrink-0" />
                          <span>Đúng hạn</span>
                        </span>
                        <div className="mt-0.5 font-mono font-bold text-zinc-100 whitespace-nowrap tabular-nums">
                          {item.onTimeRate !== null && item.onTimeRate !== undefined
                            ? `${item.onTimeRate}%`
                            : '--'}
                        </div>
                      </div>
                    </div>

                    {/* Complaint rate inline row */}
                    <div className="flex items-center justify-between px-3 py-1.5 rounded-xl bg-zinc-950/60 border border-zinc-800/70 text-xs">
                      <span className="text-zinc-400 inline-flex items-center gap-1.5">
                        <AlertTriangle className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
                        <span>Tỉ lệ khiếu nại</span>
                      </span>
                      <span className="font-mono tabular-nums whitespace-nowrap">
                        {renderComplaintValue(item.complaintRate)}
                      </span>
                    </div>
                  </div>

                  {/* Detail CTA */}
                  <button
                    type="button"
                    onClick={() => setSelectedBooster(item)}
                    className="w-full min-h-[40px] px-3 rounded-xl bg-zinc-800 hover:bg-cyan-500/20 text-cyan-300 border border-zinc-700 hover:border-cyan-500/40 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <BarChart3 className="w-4 h-4 shrink-0" />
                    <span>Xem biểu đồ &amp; KPI chi tiết</span>
                  </button>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* BOOSTER RECENT FORM DETAIL MODAL (Portal, Sticky Header, Zero Double Padding) */}
      <AdminModalShell
        isOpen={Boolean(selectedBooster)}
        onClose={() => setSelectedBooster(null)}
        size="5xl"
        bodyClassName="p-3.5 sm:p-6"
        title={
          selectedBooster
            ? `Phong độ: ${selectedBooster.displayName || selectedBooster.username}`
            : ''
        }
        subtitle={
          selectedBooster ? `@${selectedBooster.username} · Khung phân tích ${days} ngày` : undefined
        }
        icon={
          <div className="w-10 h-10 rounded-full bg-zinc-800 overflow-hidden relative border border-zinc-700 shrink-0">
            {isSafeImageSrc(selectedBooster?.avatar) ? (
              <Image
                src={selectedBooster!.avatar!}
                alt={selectedBooster!.username}
                fill
                sizes="40px"
                className="object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-cyan-400">
                <Activity className="w-5 h-5" />
              </div>
            )}
          </div>
        }
        headerActions={
          selectedBooster ? (
            <a
              href={`/b/${selectedBooster.username}`}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[36px] px-2.5 sm:px-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-cyan-300 text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">Hồ sơ công khai</span>
            </a>
          ) : undefined
        }
      >
        {selectedBooster && (
          <BoosterRecentForm
            boosterId={selectedBooster.boosterId}
            initialDays={days}
            embedded
          />
        )}
      </AdminModalShell>
    </div>
  );
}
