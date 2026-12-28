'use client';

import { useState, useMemo, useRef, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Gamepad2,
  ArrowUpRight,
  ChevronRight,
  ChevronLeft,
  Clock,
  ChevronDown,
  Check,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { getOrderStatusInfo, formatServiceNameVi } from '@/lib/orderStatus';
import { GAMES_CATALOG, GameDefinition } from '@/lib/games';
import GameLogo from '@/components/GameLogo';
import { formatRankDisplayVi } from '@/lib/riotRanks';

export interface Order {
  _id: string;
  orderCode?: string;
  serviceType: string;
  status: string;
  details?: any;
  pricing: {
    total_amount: number;
    deposit_amount?: number;
  };
  snapshot?: {
    gameCode?: string;
    serviceSlug?: string;
    serviceName?: string;
    initialState?: {
      rankId?: string;
      rankLabel?: string;
      lp?: number;
    };
    targetState?: {
      rankId?: string;
      rankLabel?: string;
      lp?: number;
    };
  };
  createdAt: string;
}

interface RecentOrdersTableProps {
  orders: Order[];
  ordersHref?: string;
}

// Helper lấy metadata tựa game, đảm bảo huy hiệu đẹp mắt, không bao giờ bị nhảy dòng
function getGameMeta(gameCode?: string) {
  const code = (gameCode || 'LOL').toUpperCase().trim();
  const game = GAMES_CATALOG.find((g: GameDefinition) => 
    g.id.toUpperCase() === code || 
    g.shortName.toUpperCase() === code || 
    (g as any).code?.toUpperCase() === code
  );

  let shortTag = code;
  let accentColor = '#06b6d4';
  let badgeStyle = 'bg-cyan-500/10 text-cyan-400 border-cyan-500/30';

  if (code === 'LOL') {
    shortTag = 'LMHT';
    accentColor = '#06b6d4';
    badgeStyle = 'bg-cyan-500/15 text-cyan-400 border-cyan-500/30 shadow-[0_0_12px_rgba(6,182,212,0.15)]';
  } else if (code === 'AOV' || code === 'LIENQUAN' || code === 'LQM') {
    shortTag = 'LQM';
    accentColor = '#f59e0b';
    badgeStyle = 'bg-amber-500/15 text-amber-400 border-amber-500/30 shadow-[0_0_12px_rgba(245,158,11,0.15)]';
  } else if (code === 'TFT' || code === 'DTCL') {
    shortTag = 'ĐTCL';
    accentColor = '#a855f7';
    badgeStyle = 'bg-purple-500/15 text-purple-400 border-purple-500/30 shadow-[0_0_12px_rgba(168,85,247,0.15)]';
  } else if (code === 'VALORANT' || code === 'VAL') {
    shortTag = 'VAL';
    accentColor = '#f43f5e';
    badgeStyle = 'bg-rose-500/15 text-rose-400 border-rose-500/30 shadow-[0_0_12px_rgba(244,63,94,0.15)]';
  } else if (code === 'WILDRIFT' || code === 'WR') {
    shortTag = 'TỐC CHIẾN';
    accentColor = '#0284c7';
    badgeStyle = 'bg-sky-500/15 text-sky-400 border-sky-500/30 shadow-[0_0_12px_rgba(2,132,199,0.15)]';
  } else if (code === 'CS2') {
    shortTag = 'CS2';
    accentColor = '#10b981';
    badgeStyle = 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30 shadow-[0_0_12px_rgba(16,185,129,0.15)]';
  } else if (code === 'DOTA2') {
    shortTag = 'DOTA 2';
    accentColor = '#ef4444';
    badgeStyle = 'bg-red-500/15 text-red-400 border-red-500/30 shadow-[0_0_12px_rgba(239,68,68,0.15)]';
  } else if (game) {
    shortTag = game.shortName || code;
    accentColor = game.accentColor || '#3b82f6';
    badgeStyle = 'bg-blue-500/15 text-blue-400 border-blue-500/30';
  }

  return {
    name: game?.name || code,
    shortName: shortTag,
    accentColor,
    badgeStyle,
  };
}

// Helper chuẩn hóa tên dịch vụ
function resolveServiceName(order: Order): string {
  const rawCandidate = order.snapshot?.serviceName || order.serviceType || order.snapshot?.serviceSlug;
  const isRawEnum = /^(NET_WINS|RANK_BOOST|PLACEMENT|PLACEMENTS|PROMOTION|CHAMPION_RANK|MASTERY|CHAMPION_MASTERY|POINT_BOOST|COACHING|LEVELING|ONBET)$/i.test(
    (rawCandidate || '').trim()
  );

  if (order.snapshot?.serviceName && !isRawEnum) {
    return order.snapshot.serviceName;
  }
  return formatServiceNameVi(rawCandidate, order.details);
}

// Helper mô tả mục tiêu
function resolveOrderObjective(order: Order): string | null {
  const current = order.snapshot?.initialState?.rankLabel || order.details?.current_rank;
  const desired = order.snapshot?.targetState?.rankLabel || order.details?.desired_rank;

  if (current && desired) {
    const formattedCurrent = formatRankDisplayVi(current);
    const formattedDesired = formatRankDisplayVi(desired);
    return `${formattedCurrent} → ${formattedDesired}`;
  }
  if (order.details?.net_wins) {
    return `Mục tiêu: +${order.details.net_wins} trận thắng ròng`;
  }
  if (order.details?.placement_matches) {
    return `Mục tiêu: ${order.details.placement_matches} trận phân hạng`;
  }
  if (desired) {
    return `Mục tiêu: ${formatRankDisplayVi(desired)}`;
  }
  return null;
}

// Format ngày giờ chi tiết
function formatOrderDateTime(dateStr?: string | Date) {
  if (!dateStr) return { time: '', date: '---', full: '---' };
  const d = new Date(dateStr);
  const time = d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
  const date = d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
  return { time, date, full: `${time} ${date}` };
}

const TIME_FILTER_OPTIONS = [
  { key: 'ALL', label: 'Toàn thời gian' },
  { key: 'TODAY', label: 'Hôm nay' },
  { key: '7DAYS', label: '7 ngày qua' },
  { key: '30DAYS', label: '30 ngày qua' },
  { key: 'THIS_MONTH', label: 'Tháng này' },
] as const;

export default function RecentOrdersTable({
  orders,
  ordersHref = '/orders',
}: RecentOrdersTableProps) {
  const router = useRouter();
  const [timeFilter, setTimeFilter] = useState<string>('ALL');
  const [timeMenuOpen, setTimeMenuOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const timeMenuRef = useRef<HTMLDivElement>(null);
  const pageSize = 6;

  useEffect(() => {
    if (!timeMenuOpen) return;
    const onDocClick = (e: MouseEvent) => {
      if (timeMenuRef.current && !timeMenuRef.current.contains(e.target as Node)) {
        setTimeMenuOpen(false);
      }
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setTimeMenuOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onEsc);
    };
  }, [timeMenuOpen]);

  const selectedTimeLabel =
    TIME_FILTER_OPTIONS.find((opt) => opt.key === timeFilter)?.label || 'Toàn thời gian';

  // Lọc theo mốc thời gian
  const filteredOrders = useMemo(() => {
    if (!orders || orders.length === 0) return [];
    if (timeFilter === 'ALL') return orders;

    const now = new Date();
    return orders.filter((order) => {
      const orderDate = new Date(order.createdAt);
      if (timeFilter === 'TODAY') {
        const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0);
        return orderDate >= start;
      }
      if (timeFilter === '7DAYS') {
        const start = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        return orderDate >= start;
      }
      if (timeFilter === '30DAYS') {
        const start = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        return orderDate >= start;
      }
      if (timeFilter === 'THIS_MONTH') {
        const start = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0);
        return orderDate >= start;
      }
      return true;
    });
  }, [orders, timeFilter]);

  const totalPages = Math.ceil(filteredOrders.length / pageSize) || 1;

  // Cắt danh sách theo trang
  const paginatedOrders = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredOrders.slice(start, start + pageSize);
  }, [filteredOrders, currentPage, pageSize]);

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);

  return (
    <div className="rounded-[20px] sm:rounded-3xl border border-white/[0.08] bg-[#0C1018] backdrop-blur-xl shadow-[0_15px_40px_rgba(0,0,0,0.5)]">
      {/* 1. Header Bar: Tiêu đề + Bộ lọc thời gian Animated + Phân trang nhanh + Xem tất cả */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-white/[0.06] p-4 sm:p-5 gap-3 sm:gap-4">
        <div>
          <h3 className="text-[17px] sm:text-lg font-black text-white flex items-center gap-2.5 tracking-tight">
            <div className="w-[34px] h-[34px] rounded-[10px] bg-cyan-500/[0.14] border border-cyan-500/[0.25] flex items-center justify-center text-cyan-400 shadow-sm shrink-0">
              <Gamepad2 className="w-[17px] h-[17px]" />
            </div>
            <span>Lịch Sử Đơn Hàng Gần Đây</span>
          </h3>
          <p className="text-[12px] text-zinc-400 mt-1">Tiền cọc bảo đảm an toàn qua hệ thống Escrow.</p>
        </div>

        {/* Cụm điều khiển: Bộ lọc thời gian custom animated + Phân trang (Desktop) + Nút xem tất cả */}
        <div className="flex items-center gap-2.5 justify-between sm:justify-end">
          {/* Custom Animated Time Filter Dropdown (không dùng native select thô) */}
          <div className="relative" ref={timeMenuRef}>
            <button
              type="button"
              onClick={() => setTimeMenuOpen((prev) => !prev)}
              className="h-[38px] inline-flex items-center gap-2 px-3.5 rounded-[12px] bg-[#111520] hover:bg-[#171c2b] border border-white/[0.10] text-[12.5px] font-bold text-zinc-100 transition-all active:scale-[0.96] cursor-pointer"
            >
              <span>{selectedTimeLabel}</span>
              <ChevronDown
                className={`w-3.5 h-3.5 text-zinc-400 transition-transform duration-200 ${
                  timeMenuOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            <AnimatePresence>
              {timeMenuOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 6, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 4, scale: 0.96 }}
                  transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                  className="absolute left-0 sm:left-auto sm:right-0 top-full mt-2 z-50 w-48 rounded-2xl bg-[#141824] border border-white/[0.12] p-1.5 shadow-[0_18px_40px_rgba(0,0,0,0.75)]"
                >
                  {TIME_FILTER_OPTIONS.map((opt) => {
                    const active = opt.key === timeFilter;
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => {
                          setTimeFilter(opt.key);
                          setCurrentPage(1);
                          setTimeMenuOpen(false);
                        }}
                        className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                          active
                            ? 'bg-cyan-500/15 text-cyan-300'
                            : 'text-zinc-300 hover:bg-white/[0.06] hover:text-white'
                        }`}
                      >
                        <span>{opt.label}</span>
                        {active ? <Check className="w-3.5 h-3.5 text-cyan-400" /> : null}
                      </button>
                    );
                  })}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Phân trang nhanh trên Desktop */}
          {totalPages > 1 && (
            <div className="hidden sm:flex items-center gap-1 bg-zinc-950 border border-zinc-800 rounded-xl p-1 text-xs font-mono shadow-sm">
              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="w-7 h-7 rounded-lg flex items-center justify-center text-zinc-400 hover:text-white hover:bg-zinc-800 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                title="Trang trước"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="px-1.5 text-[11px] text-zinc-400">
                <strong className="text-white font-bold">{currentPage}</strong>/{totalPages}
              </span>
              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                className="w-7 h-7 rounded-lg flex items-center justify-center text-zinc-400 hover:text-white hover:bg-zinc-800 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                title="Trang sau"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Link Xem tất cả */}
          <Link
            href={ordersHref}
            className="h-[38px] inline-flex items-center gap-1.5 px-3.5 rounded-[12px] bg-cyan-500/[0.12] hover:bg-cyan-500/20 text-cyan-400 border border-cyan-500/30 text-[12.5px] font-bold transition-all shadow-sm shrink-0 active:scale-[0.95]"
          >
            <span>Xem tất cả</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* 2. Nội dung bảng & danh sách */}
      <div>
        {filteredOrders.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center px-4">
            <div className="mb-4 rounded-2xl bg-zinc-950 border border-zinc-800 p-5 shadow-inner">
              <Gamepad2 className="h-10 w-10 text-zinc-600" />
            </div>
            <h3 className="text-base font-bold text-white mb-1">
              {timeFilter === 'ALL' ? 'Bạn chưa có đơn cày nào' : 'Không có đơn nào trong mốc thời gian này'}
            </h3>
            <p className="text-xs text-zinc-500 max-w-sm mb-6">
              Bắt đầu hành trình bứt phá xếp hạng với Booster Thách Đấu ngay hôm nay.
            </p>
            {timeFilter !== 'ALL' ? (
              <button
                onClick={() => { setTimeFilter('ALL'); setCurrentPage(1); }}
                className="px-5 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white font-bold text-xs transition-colors"
              >
                Xem tất cả thời gian
              </button>
            ) : (
              <Link
                href="/services/lol/rank-boost"
                className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 text-white font-bold text-xs shadow-md hover:scale-105 transition-all"
              >
                Đặt Đơn Cày Đầu Tiên
              </Link>
            )}
          </div>
        ) : (
          <>
            {/* Mobile & Tablet View: High-tech Card List (1:1 Mobile App) */}
            <div className="grid gap-2.5 p-3.5 sm:p-4 lg:hidden">
              {paginatedOrders.map((order) => {
                const statusInfo = getOrderStatusInfo(order.status, undefined, order.serviceType);
                const gameCode = order.snapshot?.gameCode || order.details?.game || 'LOL';
                const gameMeta = getGameMeta(gameCode);
                const serviceName = resolveServiceName(order);
                const objective = resolveOrderObjective(order);
                const dateTime = formatOrderDateTime(order.createdAt);

                return (
                  <div
                    key={order._id}
                    className="flex flex-col gap-3 rounded-[16px] border border-white/[0.08] bg-[#0A0D14] p-[14px] active:scale-[0.98] transition-transform cursor-pointer"
                    onClick={() => router.push(`/orders/${order._id}`)}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-bold text-white text-sm">
                        #{order.orderCode || order._id.slice(-6).toUpperCase()}
                      </span>
                      <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider border ${statusInfo.style}`}>
                        {['IN_PROGRESS', 'PAID', 'APPROVED', 'DISPUTED'].includes(order.status) ? (
                          <span className="relative inline-flex h-1.5 w-1.5 shrink-0">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-current opacity-75" />
                            <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-current" />
                          </span>
                        ) : (
                          <span className="h-1.5 w-1.5 rounded-full bg-current shrink-0" />
                        )}
                        <span>{statusInfo.label}</span>
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-xs gap-2">
                      <span className="text-zinc-500 shrink-0">Dịch vụ</span>
                      <div className="flex items-center justify-end gap-2.5 min-w-0">
                        <GameLogo game={gameCode} size="sm" />
                        <div className="text-right min-w-0">
                          <div className="flex items-center justify-end gap-1.5">
                            <span className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider border whitespace-nowrap shrink-0 inline-flex items-center ${gameMeta.badgeStyle}`}>
                              {gameMeta.shortName}
                            </span>
                            <span className="font-bold text-zinc-100 truncate">
                              {serviceName}
                            </span>
                          </div>
                          {objective && (
                            <div className="text-[11px] text-cyan-400 font-medium mt-0.5">
                              {objective}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-xs">
                      <span className="text-zinc-500">Tổng thanh toán</span>
                      <span className="font-mono font-black text-emerald-400 text-sm">
                        {formatCurrency(order.pricing?.total_amount || 0)}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-zinc-500 pt-3 border-t border-zinc-900 mt-1">
                      <span className="flex items-center gap-1 font-mono">
                        <Clock className="w-3 h-3 text-zinc-600" />
                        <span>{dateTime.full}</span>
                      </span>
                      <div className="w-7 h-7 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center justify-center text-cyan-400">
                        <ChevronRight className="w-4 h-4" />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop View: Styled Table */}
            <div className="hidden lg:block overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-zinc-950/80 text-zinc-400 text-xs uppercase tracking-wider border-b border-zinc-800">
                  <tr>
                    <th className="px-6 py-4 font-bold">Mã Đơn</th>
                    <th className="px-6 py-4 font-bold">Dịch Vụ Cày</th>
                    <th className="px-6 py-4 font-bold">Trạng Thái Đơn Hàng</th>
                    <th className="px-6 py-4 font-bold">Tổng Chi Phí</th>
                    <th className="px-6 py-4 font-bold">Ngày Khởi Tạo</th>
                    <th className="px-6 py-4 text-right w-16"><span className="sr-only">Thao tác</span></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/60 text-xs">
                  {paginatedOrders.map((order) => {
                    const statusInfo = getOrderStatusInfo(order.status, undefined, order.serviceType);
                    const gameCode = order.snapshot?.gameCode || order.details?.game || 'LOL';
                    const gameMeta = getGameMeta(gameCode);
                    const serviceName = resolveServiceName(order);
                    const objective = resolveOrderObjective(order);
                    const dateTime = formatOrderDateTime(order.createdAt);

                    return (
                      <tr
                        key={order._id}
                        className="group cursor-pointer transition-colors hover:bg-zinc-800/40"
                        onClick={() => router.push(`/orders/${order._id}`)}
                      >
                        {/* Cột 1: Mã đơn */}
                        <td className="px-6 py-4 font-mono font-bold text-white whitespace-nowrap">
                          #{order.orderCode || order._id.slice(-6).toUpperCase()}
                        </td>

                        {/* Cột 2: Tựa game & Dịch vụ */}
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <GameLogo game={gameCode} size="sm" />
                            <div>
                              <div className="flex items-center gap-2 mb-1 flex-wrap">
                                {/* Huy hiệu Game đẹp mắt, viền phát sáng, KHÔNG BAO GIỜ bị rớt dòng */}
                                <span className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider border whitespace-nowrap shrink-0 inline-flex items-center ${gameMeta.badgeStyle}`}>
                                  {gameMeta.shortName}
                                </span>
                                <span className="font-bold text-zinc-100 text-xs sm:text-sm">
                                  {serviceName}
                                </span>
                              </div>
                              {objective && (
                                <div className="text-[11px] text-cyan-400 font-medium pl-0.5">
                                  {objective}
                                </div>
                              )}
                            </div>
                          </div>
                        </td>

                        {/* Cột 3: Trạng thái */}
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold border ${statusInfo.style}`}>
                            <span className="h-1.5 w-1.5 rounded-full bg-current animate-pulse" />
                            <span>{statusInfo.label}</span>
                          </span>
                        </td>

                        {/* Cột 4: Tổng chi phí */}
                        <td className="px-6 py-4 font-mono font-bold text-emerald-400 text-sm whitespace-nowrap">
                          {formatCurrency(order.pricing?.total_amount || 0)}
                        </td>

                        {/* Cột 5: Ngày giờ */}
                        <td className="px-6 py-4 text-zinc-400 whitespace-nowrap">
                          <div className="font-mono text-zinc-300 font-medium">{dateTime.date}</div>
                          <div className="text-[10px] text-zinc-500 font-mono mt-0.5">{dateTime.time}</div>
                        </td>

                        {/* Cột 6: Nút mũi tên > tinh tế (bỏ chữ "Chi tiết" theo đúng yêu cầu) */}
                        <td className="px-6 py-4 text-right">
                          <div 
                            title="Xem chi tiết đơn hàng"
                            className="w-8 h-8 rounded-xl bg-zinc-950 border border-zinc-800 group-hover:border-cyan-500/60 group-hover:bg-cyan-500/15 text-zinc-400 group-hover:text-cyan-400 flex items-center justify-center transition-all ml-auto shadow-sm group-hover:translate-x-0.5"
                          >
                            <ChevronRight className="w-4 h-4" />
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
