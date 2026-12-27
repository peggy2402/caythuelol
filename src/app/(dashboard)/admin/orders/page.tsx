'use client';

import { useState, useEffect, useMemo } from 'react';
import { toast } from 'sonner';
import { 
  Loader2, 
  Search, 
  Filter, 
  ChevronLeft, 
  ChevronRight, 
  ExternalLink, 
  ClipboardList,
  Calendar,
  Gamepad2,
  X,
  RotateCcw,
  Clock,
  User,
  ShieldAlert,
  CheckCircle2,
  Flame,
  ArrowRight,
  FlaskConical
} from 'lucide-react';
import Link from 'next/link';
import { getOrderStatusInfo, formatServiceNameVi } from '@/lib/orderStatus';
import { GAMES_CATALOG, GameDefinition } from '@/lib/games';
import GameLogo from '@/components/GameLogo';
import { formatRankDisplayVi } from '@/lib/riotRanks';
import AdminTimeFilterBar, {
  AdminTimePreset,
  AdminDateRange,
  computeAdminTimeRange,
} from '@/components/admin/AdminTimeFilterBar';

const STATUS_OPTIONS = [
  { value: 'ALL', label: 'Tất cả trạng thái' },
  { value: 'AWAITING_QUOTE', label: 'Chờ báo giá' },
  { value: 'QUOTE_SUBMITTED', label: 'Chờ khách duyệt giá' },
  { value: 'QUOTE_REJECTED', label: 'Từ chối báo giá' },
  { value: 'PENDING_PAYMENT', label: 'Chờ thanh toán' },
  { value: 'PAID', label: 'Đã thanh toán / Chờ Booster' },
  { value: 'APPROVED', label: 'Đã nhận đơn' },
  { value: 'IN_PROGRESS', label: 'Đang cày (In Progress)' },
  { value: 'RANK_MISMATCH', label: 'Sai lệch Rank' },
  { value: 'DISPUTED', label: 'Khiếu nại' },
  { value: 'COMPLETED', label: 'Hoàn thành' },
  { value: 'SETTLED', label: 'Đã quyết toán' },
  { value: 'REFUNDED', label: 'Đã hoàn tiền' },
  { value: 'CANCELLED', label: 'Đã hủy' },
];

const TIME_OPTIONS = [
  { value: 'ALL', label: 'Toàn thời gian' },
  { value: 'TODAY', label: 'Hôm nay' },
  { value: 'YESTERDAY', label: 'Hôm qua' },
  { value: '7DAYS', label: '7 ngày qua' },
  { value: '30DAYS', label: '30 ngày qua' },
  { value: 'THIS_MONTH', label: 'Tháng này' },
];

// Helper format thời gian chi tiết
function formatOrderDateTime(dateStr?: string | Date) {
  if (!dateStr) return { time: '---', date: '---', full: '---' };
  const d = new Date(dateStr);
  const time = d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
  const date = d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
  return { time, date, full: `${time} ${date}` };
}

// Helper lấy metadata tựa game & badge màu sắc
function getGameBadge(gameCode?: string) {
  const code = (gameCode || 'LOL').toUpperCase().trim();
  const game = GAMES_CATALOG.find((g: GameDefinition) => 
    g.id.toUpperCase() === code || 
    g.shortName.toUpperCase() === code || 
    (g as any).code?.toUpperCase() === code
  );

  const shortName = game?.shortName || code;
  const fullName = game?.name || code;

  let badgeStyle = 'bg-blue-500/10 text-blue-400 border-blue-500/30';
  if (code === 'LOL') {
    badgeStyle = 'bg-cyan-500/10 text-cyan-400 border-cyan-500/30';
  } else if (code === 'TFT') {
    badgeStyle = 'bg-purple-500/10 text-purple-400 border-purple-500/30';
  } else if (code === 'VALORANT' || code === 'VAL') {
    badgeStyle = 'bg-rose-500/10 text-rose-400 border-rose-500/30';
  } else if (code === 'AOV' || code === 'LIENQUAN') {
    badgeStyle = 'bg-amber-500/10 text-amber-400 border-amber-500/30';
  } else if (code === 'WILDRIFT') {
    badgeStyle = 'bg-sky-500/10 text-sky-400 border-sky-500/30';
  } else if (code === 'CS2') {
    badgeStyle = 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30';
  } else if (code === 'DOTA2') {
    badgeStyle = 'bg-red-500/10 text-red-400 border-red-500/30';
  }

  return { shortName, fullName, badgeStyle };
}

// Helper chuẩn hóa tên dịch vụ sang tiếng Việt chuẩn
function getOrderServiceName(order: any): string {
  const rawCandidate = order.snapshot?.serviceName || order.serviceType || order.service_type || order.snapshot?.serviceSlug;
  const isRawEnum = /^(NET_WINS|RANK_BOOST|PLACEMENT|PLACEMENTS|PROMOTION|CHAMPION_RANK|MASTERY|CHAMPION_MASTERY|POINT_BOOST|COACHING|LEVELING|ONBET)$/i.test(
    (rawCandidate || '').trim()
  );

  if (order.snapshot?.serviceName && !isRawEnum) {
    return order.snapshot.serviceName;
  }
  return formatServiceNameVi(rawCandidate, order.details);
}

// Helper lấy mô tả mục tiêu/bậc xếp hạng
function getOrderObjective(order: any): string {
  if (order.details?.selected_champion?.name || order.details?.target_badge_label) {
    const champ = order.details?.selected_champion?.name || 'Tướng';
    const badge = order.details?.target_badge_label || order.details?.target_badge || 'Top';
    const power = order.details?.current_power ? ` (${Number(order.details.current_power).toLocaleString('vi-VN')} LC)` : '';
    return `${champ} → ${badge}${power}`;
  }
  const current = order.details?.current_rank || order.snapshot?.initialState?.rankLabel;
  const desired = order.details?.desired_rank || order.snapshot?.targetState?.rankLabel;

  if (current && desired) {
    return `${formatRankDisplayVi(current)} → ${formatRankDisplayVi(desired)}`;
  }
  if (order.details?.net_wins) {
    return `Mục tiêu: +${order.details.net_wins} trận thắng ròng`;
  }
  if (order.details?.placement_matches) {
    return `Mục tiêu: ${order.details.placement_matches} trận phân hạng`;
  }
  if (order.details?.target_level) {
    return `Cấp độ: ${order.details.current_level || 1} → ${order.details.target_level}`;
  }
  if (desired) {
    return `Mục tiêu: ${formatRankDisplayVi(desired)}`;
  }
  if (order.details?.hours) {
    return `Thời lượng: ${order.details.hours} giờ coaching`;
  }
  return 'Đơn tiêu chuẩn';
}

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(15);
  const [totalPages, setTotalPages] = useState(1);
  const [totalOrders, setTotalOrders] = useState(0);
  const [summaryStats, setSummaryStats] = useState<Record<string, number>>({});

  // Filters state
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [gameFilter, setGameFilter] = useState('ALL');
  const [envFilter, setEnvFilter] = useState<'ALL' | 'PRODUCTION' | 'TEST'>('ALL');
  const [timePreset, setTimePreset] = useState<AdminTimePreset>('all');
  const [dateRange, setDateRange] = useState<AdminDateRange>({ from: '', to: '' });

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 400);
    return () => clearTimeout(timer);
  }, [search]);

  // Reset page về 1 khi đổi bộ lọc
  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, statusFilter, gameFilter, envFilter, timePreset, dateRange.from, dateRange.to, limit]);

  useEffect(() => {
    const fetchOrders = async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams({
          page: page.toString(),
          limit: limit.toString(),
          status: statusFilter,
          game: gameFilter,
          env: envFilter,
          timeRange: 'ALL',
          search: debouncedSearch,
        });
        if (dateRange.from) params.set('startDate', dateRange.from);
        if (dateRange.to) params.set('endDate', dateRange.to);

        const res = await fetch(`/api/admin/orders?${params.toString()}`);
        const data = await res.json();
        if (res.ok) {
          setOrders(data.orders || []);
          setTotalPages(data.pagination?.totalPages || 1);
          setTotalOrders(data.pagination?.total || 0);
          if (data.summaryStats) {
            setSummaryStats(data.summaryStats);
          }
        } else {
          toast.error(data.message || 'Lỗi tải danh sách đơn hàng');
        }
      } catch (error) {
        toast.error('Lỗi kết nối server');
      } finally {
        setLoading(false);
      }
    };
    fetchOrders();
  }, [page, limit, debouncedSearch, statusFilter, gameFilter, envFilter, dateRange.from, dateRange.to]);

  const resetAllFilters = () => {
    setSearch('');
    setStatusFilter('ALL');
    setGameFilter('ALL');
    setEnvFilter('ALL');
    setTimePreset('all');
    setDateRange({ from: '', to: '' });
    setPage(1);
  };

  const isFiltered = useMemo(() => {
    return (
      search.trim() !== '' ||
      statusFilter !== 'ALL' ||
      gameFilter !== 'ALL' ||
      envFilter !== 'ALL' ||
      timePreset !== 'all'
    );
  }, [search, statusFilter, gameFilter, timePreset]);

  return (
    <div className="space-y-6">
      {/* 1. Header & Quick KPI Stats */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-white flex items-center gap-2.5 tracking-tight">
            <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400 shadow-[0_0_20px_rgba(59,130,246,0.15)]">
              <ClipboardList className="w-5 h-5" />
            </div>
            <span>Quản lý Đơn hàng</span>
          </h1>
          <p className="text-xs text-zinc-400 mt-1">
            Theo dõi, lọc tựa game, kiểm soát tiến độ và trạng thái thanh toán Escrow toàn sàn.
          </p>
        </div>

        {/* Quick KPI Counters */}
        <div className="flex items-center gap-2 flex-wrap">
          <div className="px-3.5 py-2 rounded-xl bg-zinc-900 border border-zinc-800 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-blue-500"></span>
            <span className="text-xs text-zinc-400">Đang cày:</span>
            <span className="text-sm font-bold text-blue-400 font-mono">{summaryStats.IN_PROGRESS || 0}</span>
          </div>
          <div className="px-3.5 py-2 rounded-xl bg-zinc-900 border border-zinc-800 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-amber-500"></span>
            <span className="text-xs text-zinc-400">Lệch rank / Khiếu nại:</span>
            <span className="text-sm font-bold text-amber-400 font-mono">
              {(summaryStats.RANK_MISMATCH || 0) + (summaryStats.DISPUTED || 0)}
            </span>
          </div>
          <div className="px-3.5 py-2 rounded-xl bg-zinc-900 border border-zinc-800 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
            <span className="text-xs text-zinc-400">Hoàn thành:</span>
            <span className="text-sm font-bold text-emerald-400 font-mono">
              {(summaryStats.COMPLETED || 0) + (summaryStats.SETTLED || 0)}
            </span>
          </div>
        </div>
      </div>

      {/* 2. Bộ lọc thời gian rõ ràng (dd/MM/yyyy + Preset nhanh + Tùy chỉnh) */}
      <AdminTimeFilterBar
        label="Thời gian tạo đơn"
        preset={timePreset}
        dateRange={dateRange}
        onSelectPreset={(nextPreset) => {
          setTimePreset(nextPreset);
          if (nextPreset === 'custom') {
            if (!dateRange.from && !dateRange.to) {
              setDateRange(computeAdminTimeRange('this_month'));
            }
          } else {
            setDateRange(computeAdminTimeRange(nextPreset));
          }
        }}
        onChangeCustomRange={(nextRange) => {
          setTimePreset('custom');
          setDateRange(nextRange);
        }}
      />

      {/* 2b. Filters Bar: Search, Game, Status */}
      <div className="bg-zinc-900/90 border border-zinc-800/80 rounded-2xl p-4 shadow-xl backdrop-blur-sm space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3">
          {/* Search box */}
          <div className="sm:col-span-2 lg:col-span-4 relative">
            <Search className="absolute left-3.5 top-3 w-4 h-4 text-zinc-500" />
            <input 
              type="text" 
              placeholder="Tìm theo ID, Tên User, Tên Ingame..." 
              className="w-full bg-zinc-950/90 border border-zinc-800 rounded-xl pl-10 pr-9 py-2.5 text-base sm:text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/20 transition-all font-medium"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {search && (
              <button 
                onClick={() => setSearch('')}
                className="absolute right-3 top-2.5 p-1 text-zinc-500 hover:text-white rounded-lg transition-colors"
                title="Xóa tìm kiếm"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Filter Tựa game */}
          <div className="lg:col-span-3 relative">
            <Gamepad2 className="absolute left-3.5 top-3 w-4 h-4 text-cyan-500 pointer-events-none" />
            <select 
              className="w-full bg-zinc-950/90 border border-zinc-800 rounded-xl pl-10 pr-8 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-500 transition-all cursor-pointer font-medium appearance-none"
              value={gameFilter}
              onChange={(e) => setGameFilter(e.target.value)}
            >
              <option value="ALL">Tất cả tựa game</option>
              {GAMES_CATALOG.map((g) => (
                <option key={g.id} value={g.id.toUpperCase()}>
                  {g.shortName} - {g.name}
                </option>
              ))}
            </select>
          </div>

          {/* Filter Trạng thái */}
          <div className="lg:col-span-3 relative">
            <Filter className="absolute left-3.5 top-3 w-4 h-4 text-purple-500 pointer-events-none" />
            <select 
              className="w-full bg-zinc-950/90 border border-zinc-800 rounded-xl pl-10 pr-8 py-2.5 text-base sm:text-sm text-white focus:outline-none focus:border-purple-500 transition-all cursor-pointer font-medium appearance-none"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              {STATUS_OPTIONS.map(s => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>

          {/* Filter Môi trường (Production / Sandbox Test) */}
          <div className="lg:col-span-2 relative">
            <FlaskConical className="absolute left-3.5 top-3 w-4 h-4 text-fuchsia-400 pointer-events-none" />
            <select
              className="w-full bg-zinc-950/90 border border-zinc-800 rounded-xl pl-10 pr-8 py-2.5 text-base sm:text-sm text-white focus:outline-none focus:border-fuchsia-500 transition-all cursor-pointer font-medium appearance-none"
              value={envFilter}
              onChange={(e) => setEnvFilter(e.target.value as 'ALL' | 'PRODUCTION' | 'TEST')}
            >
              <option value="ALL">Mọi đơn</option>
              <option value="PRODUCTION">Đơn Thật</option>
              <option value="TEST">Đơn Test</option>
            </select>
          </div>
        </div>

        {/* Nút Reset bộ lọc khi đang có filter */}
        {isFiltered && (
          <div className="flex items-center justify-between pt-1 border-t border-zinc-800/50 text-xs">
            <span className="text-zinc-500">
              Đang áp dụng bộ lọc tùy chỉnh
            </span>
            <button
              onClick={resetAllFilters}
              className="flex items-center gap-1.5 text-blue-400 hover:text-blue-300 font-medium transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Đặt lại tất cả bộ lọc</span>
            </button>
          </div>
        )}
      </div>

      {/* 3. BỘ LỌC PHÂN TRANG NẰM TRÊN (TOP PAGINATION BAR - BẮT BUỘC NẰM TRÊN) */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-2.5 sm:gap-3 bg-zinc-900/60 border border-zinc-800/80 px-3.5 sm:px-4 py-3 rounded-2xl">
        <div className="flex items-center gap-2 sm:gap-3 text-xs text-zinc-400 w-full sm:w-auto justify-between sm:justify-start">
          <div className="whitespace-nowrap">
            Tìm thấy <strong className="text-white font-mono text-sm">{totalOrders}</strong> đơn hàng
            {totalOrders > 0 && (
              <span className="hidden sm:inline text-zinc-500 ml-1.5">
                (Hiển thị {(page - 1) * limit + 1} - {Math.min(page * limit, totalOrders)})
              </span>
            )}
          </div>
          <div className="flex items-center gap-1.5 sm:border-l sm:border-zinc-800 sm:pl-3 shrink-0">
            <span className="hidden sm:inline whitespace-nowrap">Hiển thị:</span>
            <select 
              value={limit}
              onChange={(e) => setLimit(Number(e.target.value))}
              className="bg-zinc-950 border border-zinc-800 rounded-lg px-2 py-1 text-xs text-white focus:outline-none cursor-pointer"
            >
              <option value={15}>15 / trang</option>
              <option value={30}>30 / trang</option>
              <option value={50}>50 / trang</option>
            </select>
          </div>
        </div>

        {/* Cụm nút chuyển trang */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setPage(p => Math.max(1, p - 1))}
            disabled={page === 1 || loading}
            className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-zinc-950 border border-zinc-800 hover:border-zinc-700 text-xs font-medium text-zinc-300 hover:text-white disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-sm"
          >
            <ChevronLeft className="w-4 h-4" />
            <span className="hidden sm:inline">Trang trước</span>
          </button>

          <div className="px-3 py-1.5 rounded-xl bg-zinc-950 border border-zinc-800 text-xs font-mono">
            <span className="text-blue-400 font-bold">{page}</span>
            <span className="text-zinc-600 mx-1">/</span>
            <span className="text-zinc-400">{totalPages}</span>
          </div>

          <button
            onClick={() => setPage(p => Math.min(totalPages, p + 1))}
            disabled={page === totalPages || loading}
            className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-zinc-950 border border-zinc-800 hover:border-zinc-700 text-xs font-medium text-zinc-300 hover:text-white disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-sm"
          >
            <span className="hidden sm:inline">Trang sau</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 4A. Mobile Card View (< md) — không cuộn ngang, đọc rõ mọi thông tin trên điện thoại */}
      <div className="md:hidden space-y-3">
        {loading ? (
          [...Array(3)].map((_, i) => (
            <div key={i} className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 animate-pulse space-y-3">
              <div className="h-4 bg-zinc-800 rounded w-1/2" />
              <div className="h-10 bg-zinc-800/60 rounded w-full" />
              <div className="h-4 bg-zinc-800/50 rounded w-2/3" />
            </div>
          ))
        ) : orders.length > 0 ? (
          orders.map((order) => {
            const gameCode = (
              order.snapshot?.gameCode ||
              order.details?.game ||
              order.details?.gameCode ||
              order.game ||
              'LOL'
            ).toUpperCase();
            const gameBadge = getGameBadge(gameCode);
            const serviceName = getOrderServiceName(order);
            const objective = getOrderObjective(order);
            const dateTime = formatOrderDateTime(order.createdAt);
            const statusInfo = getOrderStatusInfo(order.status, !!order.boosterId);
            const orderCodeDisplay = order.orderCode || `#${order._id?.toString()?.slice(-6) || '---'}`;
            const totalAmount = order.pricing?.total_amount || order.pricing?.deposit_amount || 0;
            const depositAmount = order.pricing?.deposit_amount;

            return (
              <div
                key={order._id}
                className="bg-zinc-900 border border-zinc-800 rounded-2xl p-3.5 space-y-3 shadow-lg"
              >
                {/* Row 1: Order Code + Status */}
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <Link
                        href={`/orders/${order._id}`}
                        className="inline-flex items-center gap-1.5 font-mono font-bold text-blue-400 text-sm"
                      >
                        <span>{orderCodeDisplay}</span>
                        <ExternalLink size={12} className="opacity-70 shrink-0" />
                      </Link>
                      {order.isTest && (
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider bg-purple-500/15 text-purple-300 border border-purple-500/35 whitespace-nowrap shrink-0">
                          <FlaskConical className="w-3 h-3 shrink-0" />
                          <span>SANDBOX</span>
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-zinc-400 mt-0.5 flex items-center gap-1 font-mono whitespace-nowrap">
                      <Clock className="w-3 h-3 text-zinc-500 shrink-0" />
                      <span>{dateTime.full}</span>
                    </div>
                  </div>
                  <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border whitespace-nowrap shrink-0 ${statusInfo.style}`}>
                    <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" />
                    <span>{statusInfo.label}</span>
                  </span>
                </div>

                {/* Row 2: Game + Service + Objective */}
                <div className="flex items-start gap-2.5 bg-zinc-950/70 border border-zinc-800/70 rounded-xl p-2.5">
                  <GameLogo game={gameCode} size="sm" className="mt-0.5 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className={`px-1.5 py-0.5 rounded text-[10px] font-black border uppercase tracking-wider whitespace-nowrap ${gameBadge.badgeStyle}`}>
                        {gameBadge.shortName}
                      </span>
                      <span className="text-white font-bold text-xs leading-snug">
                        {serviceName}
                      </span>
                    </div>
                    <div className="text-xs text-zinc-400 mt-1 break-words">
                      {objective}
                    </div>
                  </div>
                </div>

                {/* Row 3: Customer & Booster */}
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="w-4 h-4 rounded-full bg-blue-500/20 text-blue-400 flex items-center justify-center text-[10px] font-bold shrink-0">C</span>
                    <span className="text-white font-semibold truncate">
                      {order.customerId?.username || 'N/A'}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="w-4 h-4 rounded-full bg-amber-500/20 text-amber-400 flex items-center justify-center text-[10px] font-bold shrink-0">B</span>
                    {order.boosterId?.username ? (
                      <span className="text-zinc-300 font-medium truncate">
                        {order.boosterId.username}
                      </span>
                    ) : (
                      <span className="text-zinc-500 italic text-[11px] truncate">Chưa nhận đơn</span>
                    )}
                  </div>
                </div>

                {/* Row 4: Price + Action */}
                <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-zinc-800/80">
                  <div className="min-w-0">
                    <div className="font-mono text-emerald-400 font-extrabold text-sm whitespace-nowrap">
                      {totalAmount.toLocaleString('vi-VN')} đ
                    </div>
                    {Number(depositAmount || 0) > 0 && Number(depositAmount) < totalAmount && (
                      <div className="text-[11px] text-zinc-500 font-mono whitespace-nowrap">
                        Cọc: {Number(depositAmount).toLocaleString('vi-VN')} đ
                      </div>
                    )}
                  </div>
                  <Link
                    href={`/orders/${order._id}`}
                    className="inline-flex items-center justify-center px-3.5 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white text-xs font-bold border border-zinc-700 whitespace-nowrap shrink-0"
                  >
                    Xem chi tiết
                  </Link>
                </div>
              </div>
            );
          })
        ) : (
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-8 text-center text-sm text-zinc-500">
            Không tìm thấy đơn hàng nào phù hợp.
          </div>
        )}
      </div>

      {/* 4B. Table Đơn Hàng Desktop (md+) */}
      <div className="hidden md:block bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden shadow-2xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-zinc-950 text-zinc-400 uppercase text-[11px] font-bold tracking-wider border-b border-zinc-800">
              <tr>
                <th className="px-5 py-4">Mã đơn & Thời gian</th>
                <th className="px-5 py-4">Tựa Game & Dịch vụ</th>
                <th className="px-5 py-4">Khách hàng / Booster</th>
                <th className="px-5 py-4">Trạng thái</th>
                <th className="px-5 py-4 text-right">Giá trị (VNĐ)</th>
                <th className="px-5 py-4 text-center">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/70">
              {loading ? (
                [...Array(limit)].map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td colSpan={6} className="px-5 py-4">
                      <div className="h-5 bg-zinc-800/60 rounded-lg w-full"></div>
                    </td>
                  </tr>
                ))
              ) : orders.length > 0 ? (
                orders.map((order) => {
                  const gameCode = (
                    order.snapshot?.gameCode || 
                    order.details?.game || 
                    order.details?.gameCode || 
                    order.game || 
                    'LOL'
                  ).toUpperCase();
                  const gameBadge = getGameBadge(gameCode);
                  const serviceName = getOrderServiceName(order);
                  const objective = getOrderObjective(order);
                  const dateTime = formatOrderDateTime(order.createdAt);
                  const statusInfo = getOrderStatusInfo(order.status, !!order.boosterId);
                  const orderCodeDisplay = order.orderCode || `#${order._id?.toString()?.slice(-6) || '---'}`;
                  const totalAmount = order.pricing?.total_amount || order.pricing?.deposit_amount || 0;
                  const depositAmount = order.pricing?.deposit_amount;

                  return (
                    <tr key={order._id} className="hover:bg-zinc-800/40 transition-colors group">
                      {/* Cột 1: Mã đơn & Thời gian */}
                      <td className="px-5 py-4 align-top">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <Link 
                            href={`/orders/${order._id}`} 
                            className="inline-flex items-center gap-1.5 font-mono font-bold text-blue-400 hover:text-blue-300 transition-colors group-hover:underline text-sm"
                          >
                            <span>{orderCodeDisplay}</span>
                            <ExternalLink size={12} className="opacity-70 group-hover:opacity-100" />
                          </Link>
                          {order.isTest && (
                            <span
                              title="Đơn hàng Sandbox / Tài khoản Test (không tính vào doanh thu thật)"
                              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider bg-purple-500/15 text-purple-300 border border-purple-500/35 whitespace-nowrap shrink-0"
                            >
                              <FlaskConical className="w-3 h-3 shrink-0" />
                              <span>SANDBOX</span>
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-zinc-400 mt-1 flex items-center gap-1 font-mono">
                          <Clock className="w-3 h-3 text-zinc-500" />
                          <span>{dateTime.full}</span>
                        </div>
                      </td>

                      {/* Cột 2: Tựa Game & Dịch vụ */}
                      <td className="px-5 py-4 align-top max-w-[300px]">
                        <div className="flex items-start gap-2.5">
                          <GameLogo game={gameCode} size="sm" className="mt-0.5" />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2 mb-1 flex-wrap">
                              {/* Badge Game rõ ràng */}
                              <span className={`px-2 py-0.5 rounded-md text-[10px] font-black border uppercase tracking-wider ${gameBadge.badgeStyle}`}>
                                {gameBadge.shortName}
                              </span>
                              {/* Tên dịch vụ tiếng Việt */}
                              <span className="text-white font-bold text-sm tracking-tight">
                                {serviceName}
                              </span>
                            </div>
                            {/* Chi tiết mục tiêu / rank */}
                            <div className="text-xs text-zinc-400 font-normal truncate" title={objective}>
                              {objective}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Cột 3: Khách hàng / Booster */}
                      <td className="px-5 py-4 align-top">
                        <div className="text-white text-xs font-semibold flex items-center gap-1.5">
                          <span className="w-4 h-4 rounded-full bg-blue-500/20 text-blue-400 flex items-center justify-center text-[10px] font-bold">C</span>
                          <span className="truncate max-w-[150px]" title={order.customerId?.username || 'N/A'}>
                            {order.customerId?.username || 'N/A'}
                          </span>
                        </div>
                        <div className="text-xs mt-1 flex items-center gap-1.5">
                          <span className="w-4 h-4 rounded-full bg-amber-500/20 text-amber-400 flex items-center justify-center text-[10px] font-bold">B</span>
                          {order.boosterId?.username ? (
                            <span className="text-zinc-300 font-medium truncate max-w-[150px]" title={order.boosterId.username}>
                              {order.boosterId.username}
                            </span>
                          ) : (
                            <span className="text-zinc-500 italic text-[11px]">Chưa nhận đơn</span>
                          )}
                        </div>
                        {(order.game_account?.ingame_name || order.details?.ingame_name) && (
                          <div className="text-[11px] text-zinc-500 mt-1 truncate max-w-[180px]">
                            Ingame: <span className="text-zinc-400">{order.game_account?.ingame_name || order.details?.ingame_name}</span>
                          </div>
                        )}
                      </td>

                      {/* Cột 4: Trạng thái */}
                      <td className="px-5 py-4 align-top">
                        <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold border ${statusInfo.style}`}>
                          <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse"></span>
                          <span>{statusInfo.label}</span>
                        </span>
                      </td>

                      {/* Cột 5: Giá trị */}
                      <td className="px-5 py-4 align-top text-right">
                        <div className="font-mono text-emerald-400 font-extrabold text-sm tracking-tight">
                          {totalAmount.toLocaleString('vi-VN')} đ
                        </div>
                        {Number(depositAmount || 0) > 0 && Number(depositAmount) < totalAmount && (
                          <div className="text-[11px] text-zinc-500 font-mono mt-0.5">
                            Cọc: {Number(depositAmount).toLocaleString('vi-VN')} đ
                          </div>
                        )}
                      </td>

                      {/* Cột 6: Thao tác */}
                      <td className="px-5 py-4 align-top text-center">
                        <Link
                          href={`/orders/${order._id}`}
                          className="inline-flex items-center justify-center px-3 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white text-xs font-bold transition-all border border-zinc-700 hover:border-zinc-600 shadow-sm"
                        >
                          Chi tiết
                        </Link>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={6} className="p-12 text-center">
                    <div className="w-12 h-12 rounded-2xl bg-zinc-800/50 border border-zinc-700/50 flex items-center justify-center mx-auto text-zinc-500 mb-3">
                      <ClipboardList className="w-6 h-6" />
                    </div>
                    <p className="text-white font-bold text-sm">Không tìm thấy đơn hàng nào</p>
                    <p className="text-xs text-zinc-500 mt-1">
                      Thử thay đổi từ khóa tìm kiếm hoặc điều chỉnh lại các bộ lọc bên trên.
                    </p>
                    {isFiltered && (
                      <button
                        onClick={resetAllFilters}
                        className="mt-3.5 px-4 py-2 rounded-xl bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 border border-blue-500/30 text-xs font-bold transition-colors"
                      >
                        Đặt lại bộ lọc
                      </button>
                    )}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
