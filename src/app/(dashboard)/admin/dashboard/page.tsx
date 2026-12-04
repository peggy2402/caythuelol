'use client';
import BarLoader from '@/components/ui/BarLoader';

import { useState, useEffect, useCallback } from 'react';
import {
  Users,
  DollarSign,
  Activity,
  ShieldAlert,
  ShieldCheck,
  ArrowUpRight,
  ArrowDownLeft,
  BarChart,
  PieChart as PieChartIcon,
  Download,
  Trophy,
  Crown,
  TrendingUp,
  Wallet,
  Clock,
  Lock,
  AlertTriangle,
  RotateCcw,
  RefreshCw,
  Landmark,
  SlidersHorizontal,
} from 'lucide-react';
import {
  BarChart as RechartsBarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { toast } from 'sonner';
import Link from 'next/link';
import UserBadge from '@/components/UserBadge';
import FinancialResetModal from './components/FinancialResetModal';

const formatDateForAPI = (date: Date) => date.toISOString().split('T')[0];

export default function AdminDashboard() {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());
  const [isResetModalOpen, setIsResetModalOpen] = useState(false);
  const [dateRange, setDateRange] = useState({
    from: formatDateForAPI(new Date(new Date().setMonth(new Date().getMonth() - 6))),
    to: formatDateForAPI(new Date()),
  });

  const fetchStats = useCallback(
    async (silent = false) => {
      if (silent) setRefreshing(true);
      try {
        const params = new URLSearchParams({
          startDate: dateRange.from,
          endDate: dateRange.to,
        });
        const res = await fetch(`/api/admin/stats?${params.toString()}`);
        const data = await res.json();
        if (res.ok && data?.stats) {
          setStats(data.stats);
          setLastUpdated(new Date());
        } else {
          toast.error(data?.message || 'Lỗi tải thống kê');
        }
      } catch (error) {
        console.error(error);
        toast.error('Lỗi tải thống kê');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [dateRange],
  );

  useEffect(() => {
    fetchStats(false);
  }, [fetchStats]);

  const handleExport = async () => {
    toast.info('Đang tạo báo cáo...');
    try {
      const params = new URLSearchParams({
        startDate: dateRange.from,
        endDate: dateRange.to,
      });
      const res = await fetch(`/api/admin/export/financials?${params.toString()}`);
      if (!res.ok) throw new Error('Lỗi khi tạo file');

      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `financial_report_${dateRange.from}_to_${dateRange.to}.csv`;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch {
      toast.error('Lỗi khi xuất báo cáo');
    }
  };

  if (loading) {
    return <BarLoader className="h-[50vh]" />;
  }

  if (!stats) return null;

  // --- SỐ LIỆU SỔ CÁI CHUẨN KẾ TOÁN (POINT-IN-TIME BALANCE SHEET) ---
  const realBankDeposits = Number(stats.realBankDeposits ?? stats.totalDeposits ?? 0);
  const realBankWithdrawals = Number(stats.realBankWithdrawals ?? stats.totalWithdrawals ?? 0);
  const realBankNetCash = Number(stats.realBankNetCash ?? realBankDeposits - realBankWithdrawals);

  const adminManualAdds = Number(stats.adminManualAdds ?? 0);
  const adminManualSubtracts = Number(stats.adminManualSubtracts ?? 0);
  const adminManualNet = Number(stats.adminManualNet ?? adminManualAdds - adminManualSubtracts);

  const totalAvailableUserWallet = Number(stats.totalAvailableUserWallet ?? stats.totalUserBalance ?? 0);
  const totalPendingBoosterBalance = Number(stats.totalPendingBoosterBalance ?? 0);
  const totalEscrow = Number(stats.totalEscrow ?? 0);
  const activeEscrowOrderCount = Number(stats.activeEscrowOrderCount ?? 0);
  const totalBoosterDebt = Number(stats.totalBoosterDebt ?? 0);
  const boostersInDebtCount = Number(stats.boostersInDebtCount ?? 0);

  const totalLiabilities = Number(
    stats.totalLiabilities ??
      totalAvailableUserWallet + totalPendingBoosterBalance + totalEscrow,
  );
  const bankSolvency = Number(stats.bankSolvency ?? realBankNetCash - totalLiabilities);
  const ledgerSolvency = Number(
    stats.ledgerSolvency ?? realBankNetCash + totalBoosterDebt - totalLiabilities,
  );
  const isBankSolvent = bankSolvency >= 0;

  // --- SỐ LIỆU TRONG KỲ LỌC (PERIOD P&L & CASH FLOW) ---
  const periodBankDeposits = Number(stats.periodBankDeposits ?? 0);
  const periodBankWithdrawals = Number(stats.periodBankWithdrawals ?? 0);
  const netAdminRevenue = Number(stats.netAdminRevenue ?? stats.adminRevenue ?? 0);
  const totalPlatformFees = Number(stats.totalPlatformFees ?? 0);
  const totalVipRevenue = Number(stats.totalVipRevenue ?? 0);
  const totalWithdrawalFees = Number(stats.totalWithdrawalFees ?? 0);
  const totalPlatformSubsidy = Number(stats.totalPlatformSubsidy ?? 0);
  const totalGmv = Number(stats.totalGmv ?? 0);
  const completedOrdersCount = Number(stats.completedOrdersCount ?? 0);
  const pendingDisputes = Number(stats.pendingDisputes ?? 0);
  const pendingWithdrawals = Number(stats.pendingWithdrawals ?? 0);

  const chartData = (stats.monthlyRevenue || []).map((item: any) => ({
    name: `T${item._id.month}/${item._id.year.toString().slice(-2)}`,
    DoanhThu: item.total,
  }));

  const formatCurrencyForChart = (value: number) => {
    if (Math.abs(value) >= 1000000) return `${(value / 1000000).toFixed(1)}Tr`;
    if (Math.abs(value) >= 1000) return `${(value / 1000).toFixed(0)}K`;
    return value.toString();
  };

  const serviceChartData = (stats.ordersByService || []).map((item: any) => ({
    name: item.name || item._id || 'Dịch vụ khác',
    value: item.count,
    amount: item.totalAmount || 0,
    game: item.game || 'LMHT',
    service: item.service || 'Cày Rank',
  }));

  const PIE_COLORS = [
    '#3b82f6',
    '#10b981',
    '#f59e0b',
    '#ec4899',
    '#8b5cf6',
    '#06b6d4',
    '#f97316',
    '#6366f1',
  ];

  const hasAnyLeaderboard =
    (stats.topBoosters && stats.topBoosters.length > 0) ||
    (stats.topSpenders && stats.topSpenders.length > 0) ||
    (stats.topDepositors && stats.topDepositors.length > 0);

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Tổng quan tài chính &amp; vận hành
          </h1>
          <p className="text-xs sm:text-sm text-zinc-400 mt-1">
            Cập nhật lúc: {lastUpdated.toLocaleTimeString('vi-VN')} • Sổ cái tách bạch tiền ngân hàng thật &amp; điều chỉnh thủ công
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2 bg-zinc-900 p-2 rounded-xl border border-zinc-800">
            <input
              type="date"
              value={dateRange.from}
              onChange={(e) => setDateRange((prev) => ({ ...prev, from: e.target.value }))}
              className="bg-zinc-950 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-xs text-white"
            />
            <span className="text-zinc-500">-</span>
            <input
              type="date"
              value={dateRange.to}
              onChange={(e) => setDateRange((prev) => ({ ...prev, to: e.target.value }))}
              className="bg-zinc-950 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-xs text-white"
            />
            <button
              type="button"
              onClick={() => fetchStats(true)}
              disabled={refreshing}
              className="p-2 bg-zinc-800 hover:bg-zinc-700 text-white rounded-lg transition-colors cursor-pointer disabled:opacity-50"
              title="Làm mới số liệu"
            >
              <RefreshCw size={15} className={refreshing ? 'animate-spin' : ''} />
            </button>
            <button
              type="button"
              onClick={handleExport}
              className="p-2 bg-zinc-800 hover:bg-zinc-700 text-white rounded-lg transition-colors cursor-pointer"
              title="Xuất báo cáo tài chính CSV"
            >
              <Download size={15} />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setIsResetModalOpen(true)}
            className="px-3.5 py-2.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 text-xs font-bold flex items-center gap-2 transition-all cursor-pointer"
            title="Reset toàn bộ số dư ví & dữ liệu test về 0 đ"
          >
            <RotateCcw size={14} />
            <span>Reset số liệu về 0 đ</span>
          </button>
        </div>
      </div>

      {/* SECTION 1: SỔ CÁI DÒNG TIỀN CHUẨN KẾ TOÁN (BALANCE SHEET SNAPSHOT) */}
      <div className="bg-zinc-900/90 border border-zinc-800 rounded-2xl p-5 sm:p-6 shadow-xl space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-white flex items-center gap-2.5">
              {isBankSolvent ? (
                <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0" />
              ) : (
                <ShieldAlert className="w-5 h-5 text-rose-400 shrink-0" />
              )}
              <span>Sổ cái dòng tiền &amp; Đối soát thanh khoản (Thời điểm hiện tại)</span>
            </h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              Tách biệt hoàn toàn tiền thật qua Ngân hàng / SePay với tiền Admin cộng/trừ thủ công.
            </p>
          </div>
          <span
            className={`text-xs font-bold px-3 py-1 rounded-full border w-fit ${
              isBankSolvent
                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                : 'bg-rose-500/10 text-rose-400 border-rose-500/30'
            }`}
          >
            {isBankSolvent ? 'Thanh khoản ngân hàng an toàn' : 'Lệch sổ / Cần đối soát'}
          </span>
        </div>

        {/* Row 1: 3 Big Accounting Pillars */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Pillar 1: Real Bank Net Cash */}
          <div className="p-4 sm:p-5 bg-zinc-950/90 rounded-xl border border-zinc-800 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
                <Landmark size={14} className="text-cyan-400" />
                Tiền mặt ngân hàng thực tế
              </span>
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                Real Bank
              </span>
            </div>
            <p className="text-2xl font-mono font-black text-white">
              {realBankNetCash.toLocaleString('vi-VN')} đ
            </p>
            <div className="pt-2.5 border-t border-zinc-800/80 space-y-1 text-xs">
              <div className="flex justify-between text-zinc-400">
                <span className="flex items-center gap-1">
                  <ArrowUpRight size={13} className="text-emerald-400" />
                  Nạp ngân hàng thật:
                </span>
                <span className="font-mono font-semibold text-emerald-400">
                  +{realBankDeposits.toLocaleString('vi-VN')} đ
                </span>
              </div>
              <div className="flex justify-between text-zinc-400">
                <span className="flex items-center gap-1">
                  <ArrowDownLeft size={13} className="text-rose-400" />
                  Rút tiền ra ngân hàng:
                </span>
                <span className="font-mono font-semibold text-rose-400">
                  -{realBankWithdrawals.toLocaleString('vi-VN')} đ
                </span>
              </div>
              {(adminManualAdds > 0 || adminManualSubtracts > 0) && (
                <div className="flex justify-between text-amber-300/90 pt-1 border-t border-zinc-800/60">
                  <span className="flex items-center gap-1">
                    <SlidersHorizontal size={12} />
                    Admin điều chỉnh tay (tách riêng):
                  </span>
                  <span className="font-mono font-semibold">
                    {adminManualNet >= 0 ? '+' : ''}
                    {adminManualNet.toLocaleString('vi-VN')} đ
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Pillar 2: Total Liabilities */}
          <div className="p-4 sm:p-5 bg-zinc-950/90 rounded-xl border border-zinc-800 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
                <Lock size={14} className="text-amber-400" />
                Tổng nghĩa vụ phải trả (Liabilities)
              </span>
            </div>
            <p className="text-2xl font-mono font-black text-amber-400">
              {totalLiabilities.toLocaleString('vi-VN')} đ
            </p>
            <div className="pt-2.5 border-t border-zinc-800/80 space-y-1 text-xs text-zinc-400">
              <div className="flex justify-between">
                <span>Ví khả dụng Users:</span>
                <span className="font-mono text-blue-400 font-semibold">
                  {totalAvailableUserWallet.toLocaleString('vi-VN')} đ
                </span>
              </div>
              <div className="flex justify-between">
                <span>Tạm giữ 24h Booster:</span>
                <span className="font-mono text-purple-400 font-semibold">
                  {totalPendingBoosterBalance.toLocaleString('vi-VN')} đ
                </span>
              </div>
              <div className="flex justify-between">
                <span>Tiền cọc Escrow ({activeEscrowOrderCount} đơn):</span>
                <span className="font-mono text-amber-300 font-semibold">
                  {totalEscrow.toLocaleString('vi-VN')} đ
                </span>
              </div>
            </div>
          </div>

          {/* Pillar 3: Solvency */}
          <div
            className={`p-4 sm:p-5 rounded-xl border space-y-3 ${
              isBankSolvent
                ? 'bg-emerald-950/20 border-emerald-500/30'
                : 'bg-rose-950/20 border-rose-500/30'
            }`}
          >
            <div className="flex items-center justify-between">
              <span
                className={`text-xs font-bold uppercase tracking-wider ${
                  isBankSolvent ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {isBankSolvent ? 'Thặng dư thanh khoản (Solvent)' : 'Cảnh báo lệch / Thâm hụt'}
              </span>
            </div>
            <p
              className={`text-2xl font-mono font-black ${
                isBankSolvent ? 'text-emerald-400' : 'text-rose-400'
              }`}
            >
              {bankSolvency >= 0 ? '+' : ''}
              {bankSolvency.toLocaleString('vi-VN')} đ
            </p>
            <div className="pt-2.5 border-t border-white/10 space-y-1 text-xs text-zinc-400">
              <div className="flex justify-between">
                <span>Công thức ngân hàng:</span>
                <span className="font-mono text-zinc-300">Tiền thật − Nghĩa vụ</span>
              </div>
              {totalBoosterDebt > 0 && (
                <div className="flex justify-between text-cyan-300">
                  <span>Sổ sách (gồm nợ Booster thu hồi):</span>
                  <span className="font-mono font-bold">
                    {ledgerSolvency >= 0 ? '+' : ''}
                    {ledgerSolvency.toLocaleString('vi-VN')} đ
                  </span>
                </div>
              )}
              {!isBankSolvent && adminManualNet > 0 && (
                <p className="text-[11px] text-amber-300/90 pt-1">
                  Lưu ý: Có {adminManualNet.toLocaleString('vi-VN')} đ tiền cộng tay test chưa có tiền thật vào ngân hàng.
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Row 2: 4 Granular Sub-Ledgers */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
          <div className="p-4 bg-zinc-950/70 rounded-xl border border-zinc-800/90">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[11px] font-bold uppercase text-zinc-500">Ví khả dụng Users</span>
              <Wallet size={15} className="text-blue-400" />
            </div>
            <p className="text-lg font-mono font-bold text-blue-400">
              {totalAvailableUserWallet.toLocaleString('vi-VN')} đ
            </p>
            <p className="text-[11px] text-zinc-500 mt-1">Số dư dương có thể rút / đặt đơn ngay</p>
          </div>

          <div className="p-4 bg-zinc-950/70 rounded-xl border border-zinc-800/90">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[11px] font-bold uppercase text-zinc-500">Tạm giữ 24h Booster</span>
              <Clock size={15} className="text-purple-400" />
            </div>
            <p className="text-lg font-mono font-bold text-purple-400">
              {totalPendingBoosterBalance.toLocaleString('vi-VN')} đ
            </p>
            <p className="text-[11px] text-zinc-500 mt-1">Tiền công đơn đã xong chờ hết 24h đối soát</p>
          </div>

          <div className="p-4 bg-zinc-950/70 rounded-xl border border-zinc-800/90">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[11px] font-bold uppercase text-zinc-500">Escrow đơn đang chạy</span>
              <Link href="/admin/deposits" className="text-[11px] text-amber-400 hover:underline font-medium">
                Chi tiết →
              </Link>
            </div>
            <p className="text-lg font-mono font-bold text-amber-400">
              {totalEscrow.toLocaleString('vi-VN')} đ
            </p>
            <p className="text-[11px] text-zinc-500 mt-1">
              {activeEscrowOrderCount} đơn đang cày / chờ nhận / tranh chấp
            </p>
          </div>

          <div
            className={`p-4 rounded-xl border ${
              totalBoosterDebt > 0
                ? 'bg-rose-950/20 border-rose-500/30'
                : 'bg-zinc-950/70 border-zinc-800/90'
            }`}
          >
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[11px] font-bold uppercase text-zinc-400">Công nợ Booster</span>
              <AlertTriangle
                size={15}
                className={totalBoosterDebt > 0 ? 'text-rose-400' : 'text-zinc-500'}
              />
            </div>
            <p
              className={`text-lg font-mono font-bold ${
                totalBoosterDebt > 0 ? 'text-rose-400' : 'text-zinc-300'
              }`}
            >
              {totalBoosterDebt.toLocaleString('vi-VN')} đ
            </p>
            <p className="text-[11px] text-zinc-500 mt-1">
              {boostersInDebtCount > 0
                ? `${boostersInDebtCount} Booster đang âm ví (tạm khóa rút & nhận đơn)`
                : 'Không có Booster nào đang nợ sàn'}
            </p>
          </div>
        </div>
      </div>

      {/* SECTION 2: KẾT QUẢ KINH DOANH & DÒNG TIỀN TRONG KỲ LỌC */}
      <div>
        <h3 className="text-xs sm:text-sm uppercase font-bold text-zinc-400 tracking-wider mb-3 flex items-center gap-2">
          <TrendingUp className="w-4 h-4 text-emerald-400" />
          <span>
            Kết quả kinh doanh trong kỳ ({dateRange.from} → {dateRange.to})
          </span>
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Card 1: Lợi nhuận ròng Admin */}
          <div className="bg-zinc-900 border border-emerald-500/30 rounded-2xl p-5 flex flex-col justify-between bg-gradient-to-br from-emerald-500/5 to-transparent shadow-lg">
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider">
                  Lợi nhuận ròng Admin
                </span>
                <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
                  <DollarSign className="w-5 h-5" />
                </div>
              </div>
              <p className="text-2xl font-mono font-black text-white">
                {netAdminRevenue.toLocaleString('vi-VN')} đ
              </p>
            </div>
            <div className="mt-3 pt-3 border-t border-zinc-800/80 text-[11px] text-zinc-400 space-y-1">
              <div className="flex justify-between">
                <span>Phí sàn (2%):</span>
                <span className="text-white font-mono font-medium">
                  +{totalPlatformFees.toLocaleString('vi-VN')} đ
                </span>
              </div>
              <div className="flex justify-between">
                <span>Hội viên VIP:</span>
                <span className="text-amber-400 font-mono font-medium">
                  +{totalVipRevenue.toLocaleString('vi-VN')} đ
                </span>
              </div>
              <div className="flex justify-between">
                <span>Phí rút tiền:</span>
                <span className="text-blue-400 font-mono font-medium">
                  +{totalWithdrawalFees.toLocaleString('vi-VN')} đ
                </span>
              </div>
              {totalPlatformSubsidy > 0 && (
                <div className="flex justify-between text-rose-400">
                  <span>Trừ Voucher sàn tài trợ:</span>
                  <span className="font-mono font-medium">
                    -{totalPlatformSubsidy.toLocaleString('vi-VN')} đ
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Card 2: Dòng tiền & GMV trong kỳ */}
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 flex flex-col justify-between hover:border-zinc-700 transition-all shadow-lg">
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold text-cyan-400 uppercase tracking-wider">
                  Tổng giá trị đơn (GMV)
                </span>
                <div className="p-2.5 rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-400">
                  <Crown className="w-5 h-5" />
                </div>
              </div>
              <p className="text-2xl font-mono font-black text-white">
                {totalGmv.toLocaleString('vi-VN')} đ
              </p>
              <p className="text-[11px] text-zinc-500 mt-1">
                Từ {completedOrdersCount} đơn đã hoàn thành trong kỳ
              </p>
            </div>
            <div className="mt-3 pt-3 border-t border-zinc-800/80 text-[11px] text-zinc-400 space-y-1">
              <div className="flex justify-between">
                <span>Nạp bank trong kỳ:</span>
                <span className="text-emerald-400 font-mono font-medium">
                  +{periodBankDeposits.toLocaleString('vi-VN')} đ
                </span>
              </div>
              <div className="flex justify-between">
                <span>Rút bank trong kỳ:</span>
                <span className="text-rose-400 font-mono font-medium">
                  -{periodBankWithdrawals.toLocaleString('vi-VN')} đ
                </span>
              </div>
            </div>
          </div>

          {/* Card 3: Đơn Đang Chạy & Cảnh báo */}
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 flex flex-col justify-between hover:border-zinc-700 transition-all shadow-lg">
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold text-purple-400 uppercase tracking-wider">
                  Đơn Đang Chạy (Active)
                </span>
                <div className="p-2.5 rounded-xl bg-purple-500/10 border border-purple-500/20 text-purple-400">
                  <Activity className="w-5 h-5" />
                </div>
              </div>
              <p className="text-2xl font-mono font-black text-white">
                {stats.activeOrders}{' '}
                <span className="text-sm font-normal text-zinc-400 font-sans">đơn</span>
              </p>
            </div>
            <div className="mt-3 pt-3 border-t border-zinc-800/80 text-[11px] flex items-center justify-between gap-2">
              <Link
                href="/admin/disputes"
                className={pendingDisputes > 0 ? 'text-rose-400 font-bold hover:underline' : 'text-zinc-400'}
              >
                Khiếu nại: {pendingDisputes}
              </Link>
              <Link
                href="/admin/withdrawals"
                className={pendingWithdrawals > 0 ? 'text-amber-400 font-bold hover:underline' : 'text-zinc-400'}
              >
                Rút chờ duyệt: {pendingWithdrawals}
              </Link>
            </div>
          </div>

          {/* Card 4: Tổng Người Dùng & Booster */}
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 flex flex-col justify-between hover:border-zinc-700 transition-all shadow-lg">
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold text-blue-400 uppercase tracking-wider">
                  Tổng Người Dùng
                </span>
                <div className="p-2.5 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-400">
                  <Users className="w-5 h-5" />
                </div>
              </div>
              <p className="text-2xl font-mono font-black text-white">
                {(stats.totalUsers || 0) + (stats.totalBoosters || 0)}
              </p>
            </div>
            <div className="mt-3 pt-3 border-t border-zinc-800/80 text-[11px] text-zinc-400 flex justify-between">
              <span>Khách hàng: {stats.totalUsers || 0}</span>
              <span className="text-purple-400 font-medium">Boosters: {stats.totalBoosters || 0}</span>
            </div>
          </div>
        </div>
      </div>

      {/* SECTION 3: LEADERBOARDS */}
      {hasAnyLeaderboard && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5 lg:gap-6">
          {/* Top Boosters */}
          {stats.topBoosters && stats.topBoosters.length > 0 && (
            <div className="bg-zinc-900/90 border border-zinc-800/80 rounded-2xl p-4 sm:p-5 shadow-xl backdrop-blur-sm">
              <h3 className="text-base sm:text-lg font-bold text-white mb-4 flex items-center gap-2">
                <Trophy className="text-yellow-500 w-5 h-5 shrink-0" />
                <span>Top Boosters</span>
              </h3>
              <div className="space-y-2.5">
                {stats.topBoosters.map((booster: any, index: number) => (
                  <div
                    key={booster._id}
                    className="flex items-center justify-between gap-3 p-3 bg-zinc-950/80 hover:bg-zinc-950 rounded-xl border border-zinc-800/70 hover:border-zinc-700/80 transition-all duration-200"
                  >
                    <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
                      <span
                        className={`w-6 text-center font-black text-sm shrink-0 ${
                          index === 0
                            ? 'text-amber-400'
                            : index === 1
                            ? 'text-zinc-300'
                            : index === 2
                            ? 'text-amber-600'
                            : 'text-zinc-500'
                        }`}
                      >
                        {index + 1}
                      </span>
                      <img
                        src={booster.avatar || '/default-avatar.png'}
                        alt={booster.username}
                        className="w-9 h-9 sm:w-10 sm:h-10 rounded-full object-cover shrink-0 ring-1 ring-white/10"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="font-bold text-white text-xs sm:text-sm flex items-center gap-1.5 leading-snug">
                          <span className="truncate" title={booster.username}>
                            {booster.username}
                          </span>
                          <UserBadge role="BOOSTER" size="xs" />
                        </div>
                        <div className="text-[11px] text-zinc-400 font-medium">
                          {booster.orderCount} đơn hoàn thành
                        </div>
                      </div>
                    </div>
                    <div className="text-right shrink-0 pl-2">
                      <div className="font-bold text-emerald-400 text-xs sm:text-sm font-mono whitespace-nowrap">
                        {(booster.totalEarnings || 0).toLocaleString('vi-VN')} đ
                      </div>
                      <div className="text-[10px] sm:text-[11px] text-zinc-500 font-medium whitespace-nowrap">
                        Thực nhận
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Top Spenders */}
          {stats.topSpenders && stats.topSpenders.length > 0 && (
            <div className="bg-zinc-900/90 border border-zinc-800/80 rounded-2xl p-4 sm:p-5 shadow-xl backdrop-blur-sm">
              <h3 className="text-base sm:text-lg font-bold text-white mb-4 flex items-center gap-2">
                <DollarSign className="text-green-500 w-5 h-5 shrink-0" />
                <span>Top Khách hàng chi tiêu</span>
              </h3>
              <div className="space-y-2.5">
                {stats.topSpenders.map((user: any, index: number) => (
                  <div
                    key={user._id}
                    className="flex items-center justify-between gap-3 p-3 bg-zinc-950/80 hover:bg-zinc-950 rounded-xl border border-zinc-800/70 hover:border-zinc-700/80 transition-all duration-200"
                  >
                    <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
                      <span
                        className={`w-6 text-center font-black text-sm shrink-0 ${
                          index === 0
                            ? 'text-amber-400'
                            : index === 1
                            ? 'text-zinc-300'
                            : index === 2
                            ? 'text-amber-600'
                            : 'text-zinc-500'
                        }`}
                      >
                        {index + 1}
                      </span>
                      <img
                        src={user.avatar || '/default-avatar.png'}
                        alt={user.username}
                        className="w-9 h-9 sm:w-10 sm:h-10 rounded-full object-cover shrink-0 ring-1 ring-white/10"
                      />
                      <div className="min-w-0 flex-1">
                        <div
                          className="font-bold text-white text-xs sm:text-sm flex items-center gap-1.5 leading-snug"
                          title={user.username}
                        >
                          <span className="truncate">{user.username}</span>
                          <UserBadge role="CUSTOMER" totalSpent={user.totalSpent} size="xs" />
                        </div>
                        <div className="text-[11px] text-zinc-400 font-medium">
                          {user.orderCount} đơn hoàn thành
                        </div>
                      </div>
                    </div>
                    <div className="text-right shrink-0 pl-2">
                      <div className="font-bold text-blue-400 text-xs sm:text-sm font-mono whitespace-nowrap">
                        {(user.totalSpent || 0).toLocaleString('vi-VN')} đ
                      </div>
                      <div className="text-[10px] sm:text-[11px] text-zinc-500 font-medium whitespace-nowrap">
                        Thực chi
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Top Depositors (Real Bank only) */}
          {stats.topDepositors && stats.topDepositors.length > 0 && (
            <div className="bg-zinc-900/90 border border-zinc-800/80 rounded-2xl p-4 sm:p-5 shadow-xl backdrop-blur-sm md:col-span-2 xl:col-span-1">
              <h3 className="text-base sm:text-lg font-bold text-white mb-4 flex items-center gap-2">
                <ArrowUpRight className="text-emerald-500 w-5 h-5 shrink-0" />
                <span>Top Khách nạp ngân hàng thật</span>
              </h3>
              <div className="space-y-2.5">
                {stats.topDepositors.map((user: any, index: number) => (
                  <div
                    key={user._id}
                    className="flex items-center justify-between gap-3 p-3 bg-zinc-950/80 hover:bg-zinc-950 rounded-xl border border-zinc-800/70 hover:border-zinc-700/80 transition-all duration-200"
                  >
                    <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
                      <span
                        className={`w-6 text-center font-black text-sm shrink-0 ${
                          index === 0
                            ? 'text-amber-400'
                            : index === 1
                            ? 'text-zinc-300'
                            : index === 2
                            ? 'text-amber-600'
                            : 'text-zinc-500'
                        }`}
                      >
                        {index + 1}
                      </span>
                      <img
                        src={user.avatar || '/default-avatar.png'}
                        alt={user.username}
                        className="w-9 h-9 sm:w-10 sm:h-10 rounded-full object-cover shrink-0 ring-1 ring-white/10"
                      />
                      <div className="min-w-0 flex-1">
                        <div
                          className="font-bold text-white text-xs sm:text-sm flex items-center gap-1.5 leading-snug"
                          title={user.username}
                        >
                          <span className="truncate">{user.username}</span>
                          <UserBadge role="CUSTOMER" totalSpent={user.totalDeposited} size="xs" />
                        </div>
                        <div className="text-[11px] text-zinc-400 font-medium">Nạp ngân hàng</div>
                      </div>
                    </div>
                    <div className="text-right shrink-0 pl-2">
                      <div className="font-bold text-emerald-400 text-xs sm:text-sm font-mono whitespace-nowrap">
                        {(user.totalDeposited || 0).toLocaleString('vi-VN')} đ
                      </div>
                      <div className="text-[10px] sm:text-[11px] text-zinc-500 font-medium whitespace-nowrap">
                        Đã nạp
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* SECTION 4: CHARTS */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Revenue Chart */}
        <div className="lg:col-span-2 bg-zinc-900 border border-zinc-800 rounded-2xl p-6 shadow-xl">
          <h3 className="text-lg font-bold text-white mb-2 flex items-center gap-2">
            <BarChart className="text-blue-500 w-5 h-5" />
            <span>Doanh thu Phí sàn ròng theo tháng</span>
          </h3>
          <p className="text-xs text-zinc-400 mb-4">
            Đã trừ các đơn hoàn tiền tranh chấp &amp; voucher sàn tài trợ. Phản ánh đúng lợi nhuận sàn thu được.
          </p>
          {chartData.length === 0 ? (
            <div className="h-72 flex flex-col items-center justify-center text-zinc-500 text-sm border border-dashed border-zinc-800 rounded-xl">
              <BarChart className="w-8 h-8 text-zinc-700 mb-2" />
              <span>Chưa có dữ liệu doanh thu trong khoảng thời gian này</span>
            </div>
          ) : (
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <RechartsBarChart
                  data={chartData}
                  margin={{ top: 5, right: 20, left: -10, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#3f3f46" />
                  <XAxis
                    dataKey="name"
                    stroke="#a1a1aa"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    stroke="#a1a1aa"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={formatCurrencyForChart}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#18181b',
                      border: '1px solid #3f3f46',
                      borderRadius: '0.75rem',
                    }}
                    labelStyle={{ color: '#a1a1aa' }}
                    formatter={(value: any) => {
                      if (typeof value === 'number')
                        return [`${value.toLocaleString('vi-VN')} đ`, 'Phí sàn ròng'];
                      return [value, 'Doanh thu'];
                    }}
                  />
                  <Bar dataKey="DoanhThu" fill="#3b82f6" radius={[6, 6, 0, 0]} />
                </RechartsBarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Service Distribution Chart */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 shadow-xl flex flex-col justify-between">
          <div>
            <h3 className="text-lg font-bold text-white mb-1 flex items-center gap-2">
              <PieChartIcon className="text-purple-500 w-5 h-5" />
              <span>Tỷ lệ Dịch vụ &amp; Tựa Game</span>
            </h3>
            <p className="text-xs text-zinc-400 mb-4">
              Phân loại động theo tựa game và mô hình dịch vụ
            </p>
            {serviceChartData.length === 0 ? (
              <div className="h-60 flex flex-col items-center justify-center text-zinc-500 text-sm border border-dashed border-zinc-800 rounded-xl">
                <PieChartIcon className="w-8 h-8 text-zinc-700 mb-2" />
                <span>Chưa có đơn hàng trong kỳ</span>
              </div>
            ) : (
              <div className="h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={serviceChartData}
                      cx="50%"
                      cy="50%"
                      innerRadius={55}
                      outerRadius={80}
                      paddingAngle={4}
                      dataKey="value"
                    >
                      {serviceChartData.map((_: any, index: number) => (
                        <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#18181b',
                        border: '1px solid #3f3f46',
                        borderRadius: '0.75rem',
                      }}
                      itemStyle={{ color: '#fff' }}
                      formatter={(value: any, name: any, item: any) => [
                        `${value} đơn (${(item.payload.amount || 0).toLocaleString('vi-VN')} đ)`,
                        name,
                      ]}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          {/* Breakdown List */}
          {serviceChartData.length > 0 && (
            <div className="mt-4 pt-4 border-t border-zinc-800 space-y-2 max-h-40 overflow-y-auto pr-1">
              {serviceChartData.map((item: any, idx: number) => (
                <div
                  key={idx}
                  className="flex items-center justify-between text-xs py-1 px-2 rounded-lg bg-zinc-950/60"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }}
                    />
                    <span className="truncate text-zinc-300 font-medium">{item.name}</span>
                  </div>
                  <div className="text-right shrink-0 pl-2">
                    <span className="text-white font-mono font-bold">{item.value}</span>{' '}
                    <span className="text-[10px] text-zinc-500">đơn</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* 2-Step Protected Financial Reset Modal */}
      <FinancialResetModal
        isOpen={isResetModalOpen}
        onClose={() => setIsResetModalOpen(false)}
        onResetSuccess={() => fetchStats(true)}
      />
    </div>
  );
}
