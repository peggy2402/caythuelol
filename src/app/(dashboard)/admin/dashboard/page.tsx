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
  Trophy,
  Crown,
  TrendingUp,
  Wallet,
  Clock,
  Lock,
  AlertTriangle,
  Landmark,
  SlidersHorizontal,
  Receipt,
  Scale,
  LayoutDashboard,
  BadgeCheck,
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
  LabelList,
} from 'recharts';
import { toast } from 'sonner';
import Link from 'next/link';
import FinancialResetModal from './components/FinancialResetModal';
import DatePresetBar, {
  DatePresetKey,
  DateRangeValue,
  computePresetRange,
  formatDateVN,
} from './components/DatePresetBar';
import ExpensesTaxTab from './components/ExpensesTaxTab';
import DebtManagementTab from './components/DebtManagementTab';
import Top100RankingsTab from './components/Top100RankingsTab';
import MobileAdminOverview from '@/components/dashboard/MobileAdminOverview';

type DashboardTab = 'OVERVIEW' | 'OPEX_TAX' | 'DEBT' | 'TOP_100';

export default function AdminDashboard() {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());
  const [isResetModalOpen, setIsResetModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<DashboardTab>('OVERVIEW');
  const [activeServiceIdx, setActiveServiceIdx] = useState<number | null>(null);
  const [activePreset, setActivePreset] = useState<DatePresetKey>('this_month');
  const [dateRange, setDateRange] = useState<DateRangeValue>(() =>
    computePresetRange('this_month'),
  );

  const handleSelectPreset = (preset: DatePresetKey) => {
    setActivePreset(preset);
    if (preset !== 'custom') {
      setDateRange(computePresetRange(preset));
    }
  };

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
  const allTimeBoosterRegFees = Number(stats.allTimeBoosterRegFees ?? 0);
  const realBankWithdrawals = Number(stats.realBankWithdrawals ?? stats.totalWithdrawals ?? 0);
  const allTimeOperatingExpenses = Number(stats.allTimeOperatingExpenses ?? 0);
  const realBankNetCash = Number(
    stats.realBankNetCash ??
      realBankDeposits + allTimeBoosterRegFees - (realBankWithdrawals + allTimeOperatingExpenses),
  );

  const adminManualAdds = Number(stats.adminManualAdds ?? 0);
  const adminManualSubtracts = Number(stats.adminManualSubtracts ?? 0);
  const adminManualNet = Number(stats.adminManualNet ?? adminManualAdds - adminManualSubtracts);

  const totalAvailableUserWallet = Number(stats.totalAvailableUserWallet ?? stats.totalUserBalance ?? 0);
  const totalPendingBoosterBalance = Number(stats.totalPendingBoosterBalance ?? 0);
  const totalEscrow = Number(stats.totalEscrow ?? 0);
  const activeEscrowOrderCount = Number(stats.activeEscrowOrderCount ?? 0);
  const totalPendingWithdrawals = Number(stats.totalPendingWithdrawals ?? 0);
  const financeV2 = stats.financeV2 || {
    v2Enabled: false,
    allTimePaidOrders: 0,
    allTimePaidOrdersCount: 0,
    allTimePayoutsNet: 0,
    allTimePitWithheld: 0,
    allTimeRefundsOut: 0,
    allTimeNetCash: 0,
    periodPaidOrders: 0,
    periodPaidOrdersCount: 0,
    periodPayoutsNet: 0,
    periodPitWithheld: 0,
    periodRefundsOut: 0,
    periodNetCash: 0,
    awaitingPaymentsCount: 0,
  };
  const pendingWithdrawalsCount = Number(
    stats.pendingWithdrawalsCount ?? stats.pendingWithdrawals ?? 0,
  );
  const totalBoosterDebt = Number(stats.totalBoosterDebt ?? 0);
  const boostersInDebtCount = Number(stats.boostersInDebtCount ?? 0);

  const totalLiabilities = Number(
    stats.totalLiabilities ??
      totalAvailableUserWallet +
        totalPendingBoosterBalance +
        totalEscrow +
        totalPendingWithdrawals,
  );
  const bankSolvency = Number(stats.bankSolvency ?? realBankNetCash - totalLiabilities);
  const ledgerSolvency = Number(
    stats.ledgerSolvency ?? realBankNetCash + totalBoosterDebt - totalLiabilities,
  );
  const isBankSolvent = bankSolvency >= 0;

  // --- SỐ LIỆU TRONG KỲ LỌC (PERIOD P&L & CASH FLOW) ---
  const periodBankDeposits = Number(stats.periodBankDeposits ?? 0);
  const periodBankWithdrawals = Number(stats.periodBankWithdrawals ?? 0);
  const periodOperatingExpenses = Number(stats.periodOperatingExpenses ?? 0);
  const netAdminRevenue = Number(stats.netAdminRevenue ?? stats.adminRevenue ?? 0);
  const estimatedTax = Number(stats.estimatedTax ?? 0);
  const netProfitAfterTax = Number(
    stats.netProfitAfterTax ?? netAdminRevenue - periodOperatingExpenses - estimatedTax,
  );
  const totalPlatformFees = Number(stats.totalPlatformFees ?? 0);
  const totalVipRevenue = Number(stats.totalVipRevenue ?? 0);
  const vipPurchaseCount = Number(stats.vipPurchaseCount ?? 0);
  const totalBoosterRegFees = Number(stats.totalBoosterRegFees ?? 0);
  const boosterRegCount = Number(stats.boosterRegCount ?? 0);
  const totalWithdrawalFees = Number(stats.totalWithdrawalFees ?? 0);
  const totalPlatformSubsidy = Number(stats.totalPlatformSubsidy ?? 0);
  const totalGmv = Number(stats.totalGmv ?? 0);
  const completedOrdersCount = Number(stats.completedOrdersCount ?? 0);
  const pendingDisputes = Number(stats.pendingDisputes ?? 0);
  const pendingWithdrawals = Number(stats.pendingWithdrawals ?? 0);

  const rawMonthlyRevenue = Array.isArray(stats.monthlyRevenue) ? stats.monthlyRevenue : [];
  const chartData = (() => {
    if (rawMonthlyRevenue.length === 0) return [];
    const byKey = new Map<string, number>();
    let latestYear = 0;
    let latestMonth = 0;

    rawMonthlyRevenue.forEach((item: any) => {
      const y = Number(item?._id?.year || 0);
      const m = Number(item?._id?.month || 0);
      if (y > 0 && m > 0) {
        byKey.set(`${y}-${m}`, Number(item.total || 0));
        if (y > latestYear || (y === latestYear && m > latestMonth)) {
          latestYear = y;
          latestMonth = m;
        }
      }
    });

    // Nếu dữ liệu ít hơn 6 tháng, tự động bổ sung đủ 6 tháng liên tiếp gần nhất để biểu đồ luôn cân đối
    if (rawMonthlyRevenue.length < 6 && latestYear > 0 && latestMonth > 0) {
      const padded: Array<{ name: string; DoanhThu: number; isPlaceholder?: boolean }> = [];
      for (let offset = 5; offset >= 0; offset--) {
        const d = new Date(latestYear, latestMonth - 1 - offset, 1);
        const y = d.getFullYear();
        const m = d.getMonth() + 1;
        const key = `${y}-${m}`;
        padded.push({
          name: `${String(m).padStart(2, '0')}/${y}`,
          DoanhThu: byKey.get(key) ?? 0,
          isPlaceholder: !byKey.has(key),
        });
      }
      return padded;
    }

    return rawMonthlyRevenue.map((item: any) => ({
      name: `${String(item._id.month).padStart(2, '0')}/${item._id.year}`,
      DoanhThu: Number(item.total || 0),
      isPlaceholder: false,
    }));
  })();

  const chartTotalRevenue = chartData.reduce((sum: number, item: any) => sum + Number(item.DoanhThu || 0), 0);
  const chartPeakMonth = chartData.reduce(
    (best: { name: string; DoanhThu: number } | null, item: any) =>
      !best || item.DoanhThu > best.DoanhThu ? item : best,
    null
  );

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

  const TABS: Array<{ key: DashboardTab; label: string; icon: any; badge?: number }> = [
    { key: 'OVERVIEW', label: 'Tổng quan & Sổ cái', icon: LayoutDashboard },
    { key: 'OPEX_TAX', label: 'Quỹ Thu-Chi & Thuế', icon: Receipt },
    {
      key: 'DEBT',
      label: 'Công nợ Đối tác & Khách',
      icon: Scale,
      badge: boostersInDebtCount > 0 ? boostersInDebtCount : undefined,
    },
    { key: 'TOP_100', label: 'Bảng xếp hạng Top 100', icon: Trophy },
  ];

  const financeDashboardNode = (
    <div className="space-y-6 animate-fade-in">
      {/* Page Title */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Trung tâm Tài chính &amp; Kế toán
          </h1>
          <p className="text-xs sm:text-sm text-zinc-400 mt-1">
            Cập nhật lúc {lastUpdated.toLocaleTimeString('vi-VN')} • Kỳ đối soát:{' '}
            <span className="font-mono text-zinc-200 font-semibold">
              {formatDateVN(dateRange.from)} → {formatDateVN(dateRange.to)}
            </span>
          </p>
        </div>
      </div>

      {/* Unified Preset Date Filter & Actions Bar */}
      <DatePresetBar
        activePreset={activePreset}
        dateRange={dateRange}
        onSelectPreset={handleSelectPreset}
        onChangeCustomRange={(next) => {
          setActivePreset('custom');
          setDateRange(next);
        }}
        onRefresh={() => fetchStats(true)}
        onExport={handleExport}
        onOpenReset={() => setIsResetModalOpen(true)}
        refreshing={refreshing}
      />

      {/* Primary Module Sub-Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar border-b border-zinc-800/90">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`px-4 py-2.5 rounded-t-xl text-xs sm:text-sm font-bold flex items-center gap-2 whitespace-nowrap border-b-2 transition-all cursor-pointer ${
                isActive
                  ? 'border-blue-500 text-white bg-zinc-900/90'
                  : 'border-transparent text-zinc-400 hover:text-white hover:bg-zinc-900/40'
              }`}
            >
              <Icon size={15} className={isActive ? 'text-blue-400' : 'text-zinc-500'} />
              <span>{tab.label}</span>
              {tab.badge !== undefined && (
                <span className="px-1.5 py-0.5 text-[10px] font-mono font-bold rounded-full bg-rose-500/20 text-rose-400 border border-rose-500/30">
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* TAB 1: TỔNG QUAN & SỔ CÁI */}
      {activeTab === 'OVERVIEW' && (
        <div className="space-y-6">
          {/* SỔ CÁI DÒNG TIỀN CHUẨN KẾ TOÁN (BALANCE SHEET SNAPSHOT) */}
          <div className="bg-zinc-900/90 border border-zinc-800 rounded-2xl p-5 sm:p-6 shadow-xl space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2.5">
                  {isBankSolvent ? (
                    <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0" />
                  ) : (
                    <ShieldAlert className="w-5 h-5 text-rose-400 shrink-0" />
                  )}
                  <span>Sổ cái Quỹ tiền mặt &amp; Thanh khoản — Luồng Ví cũ (V1)</span>
                </h2>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Tách biệt tiền ngân hàng thật (Nạp SePay + Phí Booster − Rút − Chi OPEX) với tiền Admin điều chỉnh tay.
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
                    Quỹ tiền mặt ngân hàng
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
                      Thu ngân hàng (Nạp + Phí Booster):
                    </span>
                    <span className="font-mono font-semibold text-emerald-400">
                      +{(realBankDeposits + allTimeBoosterRegFees).toLocaleString('vi-VN')} đ
                    </span>
                  </div>
                  <div className="flex justify-between text-zinc-400">
                    <span className="flex items-center gap-1">
                      <ArrowDownLeft size={13} className="text-rose-400" />
                      Chi rút tiền User ra bank:
                    </span>
                    <span className="font-mono font-semibold text-rose-400">
                      -{realBankWithdrawals.toLocaleString('vi-VN')} đ
                    </span>
                  </div>
                  <div className="flex justify-between text-zinc-400">
                    <span className="flex items-center gap-1">
                      <Receipt size={12} className="text-amber-400" />
                      Chi vận hành hệ thống (OPEX):
                    </span>
                    <span className="font-mono font-semibold text-amber-400">
                      -{allTimeOperatingExpenses.toLocaleString('vi-VN')} đ
                    </span>
                  </div>
                  {(adminManualAdds > 0 || adminManualSubtracts > 0) && (
                    <div className="flex justify-between text-amber-300/90 pt-1 border-t border-zinc-800/60">
                      <span className="flex items-center gap-1">
                        <SlidersHorizontal size={12} />
                        Admin cộng/trừ tay (tách riêng):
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
                    <span>Ví khả dụng (Khách + Booster):</span>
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
                  <div className="flex justify-between">
                    <span>Lệnh rút chờ duyệt ({pendingWithdrawalsCount} lệnh):</span>
                    <span className="font-mono text-rose-400 font-semibold">
                      {totalPendingWithdrawals.toLocaleString('vi-VN')} đ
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
                    <span className="font-mono text-zinc-300">Quỹ bank − Nghĩa vụ</span>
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

              <button
                type="button"
                onClick={() => setActiveTab('DEBT')}
                className={`text-left p-4 rounded-xl border transition-all cursor-pointer ${
                  totalBoosterDebt > 0
                    ? 'bg-rose-950/20 border-rose-500/30 hover:border-rose-500/50'
                    : 'bg-zinc-950/70 border-zinc-800/90 hover:border-zinc-700'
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
                    ? `${boostersInDebtCount} Booster đang âm ví (bấm xem chi tiết)`
                    : 'Không có Booster nào đang nợ sàn'}
                </p>
              </button>
            </div>
          </div>

          {/* DÒNG TIỀN ZERO-WALLET (V2 — TÁCH BẠCH HOÀN TOÀN VỚI VÍ CŨ V1) */}
          <div className="bg-zinc-900/90 border border-cyan-500/25 rounded-2xl p-5 sm:p-6 shadow-xl space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base sm:text-lg font-bold text-white flex flex-wrap items-center gap-2">
                  <Landmark className="w-5 h-5 text-cyan-400 shrink-0" />
                  <span>Dòng tiền Zero-Wallet (V2 — Thanh toán trực tiếp theo đơn)</span>
                  <span
                    className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${
                      financeV2.v2Enabled
                        ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                        : 'bg-zinc-800 text-zinc-400 border-zinc-700'
                    }`}
                  >
                    {financeV2.v2Enabled ? 'ĐANG BẬT' : 'ĐANG TẮT'}
                  </span>
                </h2>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Tách bạch 100% với luồng Ví cũ (V1): theo dõi tiền khách chuyển khoản từng đơn (`LR...`), chi trả CTV, thuế TNCN 10% và hoàn tiền về TK gốc.
                </p>
              </div>
              <Link
                href="/admin/finance-v2"
                className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/30 px-3.5 py-2 text-xs font-bold text-cyan-300 transition w-fit shrink-0"
              >
                <span>Mở Đối soát V2</span>
                <ArrowUpRight size={14} />
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
              <div className="p-4 bg-zinc-950/80 rounded-xl border border-zinc-800/90">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[11px] font-bold uppercase text-zinc-400">Thu QR trực tiếp (V2)</span>
                  <ArrowUpRight size={15} className="text-emerald-400" />
                </div>
                <p className="text-lg font-mono font-black text-emerald-400">
                  +{Number(financeV2.periodPaidOrders || 0).toLocaleString('vi-VN')} đ
                </p>
                <p className="text-[11px] text-zinc-500 mt-1">
                  Trong kỳ ({financeV2.periodPaidOrdersCount || 0} đơn) • Lũy kế: {Number(financeV2.allTimePaidOrders || 0).toLocaleString('vi-VN')} đ
                </p>
              </div>

              <div className="p-4 bg-zinc-950/80 rounded-xl border border-zinc-800/90">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[11px] font-bold uppercase text-zinc-400">Chi trả CTV Net (V2)</span>
                  <ArrowDownLeft size={15} className="text-cyan-400" />
                </div>
                <p className="text-lg font-mono font-black text-cyan-300">
                  -{Number(financeV2.periodPayoutsNet || 0).toLocaleString('vi-VN')} đ
                </p>
                <p className="text-[11px] text-zinc-500 mt-1">
                  Thuế TNCN 10% giữ trong kỳ: <span className="text-amber-300">{Number(financeV2.periodPitWithheld || 0).toLocaleString('vi-VN')} đ</span>
                </p>
              </div>

              <div className="p-4 bg-zinc-950/80 rounded-xl border border-zinc-800/90">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[11px] font-bold uppercase text-zinc-400">Hoàn tiền TK gốc (V2)</span>
                  <Receipt size={15} className="text-rose-400" />
                </div>
                <p className="text-lg font-mono font-black text-rose-400">
                  -{Number(financeV2.periodRefundsOut || 0).toLocaleString('vi-VN')} đ
                </p>
                <p className="text-[11px] text-zinc-500 mt-1">
                  Lũy kế đã hoàn: {Number(financeV2.allTimeRefundsOut || 0).toLocaleString('vi-VN')} đ
                </p>
              </div>

              <div className="p-4 bg-zinc-950/80 rounded-xl border border-zinc-800/90">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[11px] font-bold uppercase text-zinc-400">Dòng tiền ròng V2</span>
                  <DollarSign size={15} className="text-white" />
                </div>
                <p className="text-lg font-mono font-black text-white">
                  {Number(financeV2.periodNetCash || 0).toLocaleString('vi-VN')} đ
                </p>
                <p className="text-[11px] text-zinc-500 mt-1">
                  Lũy kế: {Number(financeV2.allTimeNetCash || 0).toLocaleString('vi-VN')} đ • {financeV2.awaitingPaymentsCount || 0} chờ QR
                </p>
              </div>
            </div>
          </div>

          {/* KẾT QUẢ KINH DOANH TRONG KỲ (4 NGUỒN DOANH THU + OPEX + THUẾ) */}
          <div>
            <h3 className="text-xs sm:text-sm uppercase font-bold text-zinc-400 tracking-wider mb-3 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-emerald-400" />
              <span>
                Kết quả kinh doanh trong kỳ ({formatDateVN(dateRange.from)} → {formatDateVN(dateRange.to)})
              </span>
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Card 1: Tổng Doanh Thu Sàn (4 nguồn minh bạch) */}
              <div className="bg-zinc-900 border border-emerald-500/30 rounded-2xl p-5 flex flex-col justify-between bg-gradient-to-br from-emerald-500/5 to-transparent shadow-lg">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider">
                      Doanh thu ròng sàn
                    </span>
                    <div className="p-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
                      <DollarSign className="w-4 h-4" />
                    </div>
                  </div>
                  <p className="text-2xl font-mono font-black text-white">
                    {netAdminRevenue.toLocaleString('vi-VN')} đ
                  </p>
                </div>
                <div className="mt-3 pt-3 border-t border-zinc-800/80 text-[11px] text-zinc-400 space-y-1">
                  <div className="flex justify-between">
                    <span>1. Phí sàn đơn hàng:</span>
                    <span className="text-white font-mono font-medium">
                      +{totalPlatformFees.toLocaleString('vi-VN')} đ
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>2. LeoRank VIP Pass ({vipPurchaseCount}):</span>
                    <span className="text-amber-400 font-mono font-medium">
                      +{totalVipRevenue.toLocaleString('vi-VN')} đ
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>3. Phí kích hoạt Booster ({boosterRegCount}):</span>
                    <span className="text-cyan-400 font-mono font-medium">
                      +{totalBoosterRegFees.toLocaleString('vi-VN')} đ
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>4. Phí rút tiền:</span>
                    <span className="text-blue-400 font-mono font-medium">
                      +{totalWithdrawalFees.toLocaleString('vi-VN')} đ
                    </span>
                  </div>
                  {totalPlatformSubsidy > 0 && (
                    <div className="flex justify-between text-rose-400 pt-1 border-t border-zinc-800/60">
                      <span>Trừ Voucher sàn tài trợ:</span>
                      <span className="font-mono font-medium">
                        -{totalPlatformSubsidy.toLocaleString('vi-VN')} đ
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Card 2: Lợi nhuận sau chi phí OPEX & Thuế */}
              <button
                type="button"
                onClick={() => setActiveTab('OPEX_TAX')}
                className="text-left bg-zinc-900 border border-zinc-800 hover:border-blue-500/40 rounded-2xl p-5 flex flex-col justify-between transition-all shadow-lg cursor-pointer"
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-blue-400 uppercase tracking-wider">
                      Lợi nhuận sau OPEX &amp; Thuế
                    </span>
                    <div className="p-2 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-400">
                      <BadgeCheck className="w-4 h-4" />
                    </div>
                  </div>
                  <p
                    className={`text-2xl font-mono font-black ${
                      netProfitAfterTax >= 0 ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {netProfitAfterTax >= 0 ? '+' : ''}
                    {netProfitAfterTax.toLocaleString('vi-VN')} đ
                  </p>
                </div>
                <div className="mt-3 pt-3 border-t border-zinc-800/80 text-[11px] text-zinc-400 space-y-1">
                  <div className="flex justify-between">
                    <span>Chi phí vận hành (OPEX):</span>
                    <span className="text-rose-400 font-mono font-medium">
                      -{periodOperatingExpenses.toLocaleString('vi-VN')} đ
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Thuế dự kiến:</span>
                    <span className="text-amber-400 font-mono font-medium">
                      -{estimatedTax.toLocaleString('vi-VN')} đ
                    </span>
                  </div>
                  <div className="text-[10px] text-blue-400 pt-1">Bấm để quản lý Quỹ Thu-Chi &amp; Thuế →</div>
                </div>
              </button>

              {/* Card 3: Tổng GMV & Dòng tiền trong kỳ */}
              <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 flex flex-col justify-between shadow-lg">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-cyan-400 uppercase tracking-wider">
                      Tổng giá trị đơn (GMV)
                    </span>
                    <div className="p-2 rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-400">
                      <Crown className="w-4 h-4" />
                    </div>
                  </div>
                  <p className="text-2xl font-mono font-black text-white">
                    {totalGmv.toLocaleString('vi-VN')} đ
                  </p>
                  <p className="text-[11px] text-zinc-500 mt-1">
                    Từ {completedOrdersCount} đơn hoàn thành trong kỳ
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

              {/* Card 4: Đơn Đang Chạy & Người Dùng */}
              <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 flex flex-col justify-between shadow-lg">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-purple-400 uppercase tracking-wider">
                      Vận hành &amp; Nhân sự
                    </span>
                    <div className="p-2 rounded-xl bg-purple-500/10 border border-purple-500/20 text-purple-400">
                      <Activity className="w-4 h-4" />
                    </div>
                  </div>
                  <p className="text-2xl font-mono font-black text-white">
                    {stats.activeOrders}{' '}
                    <span className="text-xs font-normal text-zinc-400 font-sans">đơn đang chạy</span>
                  </p>
                </div>
                <div className="mt-3 pt-3 border-t border-zinc-800/80 text-[11px] text-zinc-400 space-y-1">
                  <div className="flex justify-between">
                    <span>Thành viên (Khách / Booster):</span>
                    <span className="font-mono text-white">
                      {stats.totalUsers || 0} / {stats.totalBoosters || 0}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <Link
                      href="/admin/disputes"
                      className={pendingDisputes > 0 ? 'text-rose-400 font-bold hover:underline' : 'hover:text-white'}
                    >
                      Khiếu nại: {pendingDisputes}
                    </Link>
                    <Link
                      href="/admin/withdrawals"
                      className={pendingWithdrawals > 0 ? 'text-amber-400 font-bold hover:underline' : 'hover:text-white'}
                    >
                      Rút chờ duyệt: {pendingWithdrawals}
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* CHARTS SECTION */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Revenue Chart */}
            <div className="lg:col-span-2 bg-zinc-900 border border-zinc-800 rounded-2xl p-5 sm:p-6 shadow-xl relative overflow-hidden">
              <div className="absolute -top-16 -right-16 w-48 h-48 bg-blue-500/8 rounded-full blur-3xl pointer-events-none" />
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-5 relative z-10">
                <div>
                  <h3 className="text-base sm:text-lg font-bold text-white mb-1 flex items-center gap-2">
                    <BarChart className="text-blue-400 w-5 h-5" />
                    <span>Doanh thu Phí sàn ròng theo tháng</span>
                  </h3>
                  <p className="text-xs text-zinc-400">
                    Đã trừ các đơn hoàn tiền tranh chấp &amp; voucher sàn tài trợ.
                  </p>
                </div>
                {chartData.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <div className="px-3 py-1.5 rounded-xl bg-zinc-950/80 border border-zinc-800 text-xs">
                      <span className="text-zinc-500 mr-1.5">Tổng biểu đồ:</span>
                      <span className="font-mono font-bold text-cyan-300">
                        {chartTotalRevenue.toLocaleString('vi-VN')} đ
                      </span>
                    </div>
                    {chartPeakMonth && chartPeakMonth.DoanhThu > 0 && (
                      <div className="px-3 py-1.5 rounded-xl bg-blue-500/10 border border-blue-500/25 text-xs">
                        <span className="text-zinc-400 mr-1.5">Cao nhất:</span>
                        <span className="font-bold text-blue-300">Tháng {chartPeakMonth.name}</span>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {chartData.length === 0 ? (
                <div className="h-72 flex flex-col items-center justify-center text-zinc-500 text-sm border border-dashed border-zinc-800 rounded-xl bg-zinc-950/40">
                  <BarChart className="w-8 h-8 text-zinc-700 mb-2" />
                  <span>Chưa có dữ liệu doanh thu trong kỳ {formatDateVN(dateRange.from)} → {formatDateVN(dateRange.to)}</span>
                </div>
              ) : (
                <div className="h-72 relative z-10">
                  <ResponsiveContainer width="100%" height="100%">
                    <RechartsBarChart
                      data={chartData}
                      margin={{ top: 24, right: 12, left: -12, bottom: 4 }}
                      barCategoryGap="28%"
                    >
                      <defs>
                        <linearGradient id="revenueBarGradient" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#38bdf8" stopOpacity={1} />
                          <stop offset="55%" stopColor="#3b82f6" stopOpacity={0.95} />
                          <stop offset="100%" stopColor="#1d4ed8" stopOpacity={0.85} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#27272a" />
                      <XAxis
                        dataKey="name"
                        stroke="#71717a"
                        tick={{ fill: '#a1a1aa', fontSize: 12, fontWeight: 600 }}
                        tickLine={false}
                        axisLine={{ stroke: '#27272a' }}
                        dy={6}
                      />
                      <YAxis
                        stroke="#71717a"
                        tick={{ fill: '#71717a', fontSize: 11 }}
                        tickLine={false}
                        axisLine={false}
                        tickFormatter={formatCurrencyForChart}
                      />
                      <Tooltip
                        cursor={{ fill: 'rgba(59, 130, 246, 0.08)', radius: 8 }}
                        content={({ active, payload, label }) => {
                          if (!active || !payload || !payload.length) return null;
                          const val = Number(payload[0]?.value || 0);
                          return (
                            <div className="rounded-xl bg-zinc-950/95 backdrop-blur-md border border-zinc-700/80 px-3.5 py-2.5 shadow-2xl shadow-black/60">
                              <div className="text-[11px] font-bold uppercase tracking-wider text-zinc-400 mb-1">
                                Tháng {label}
                              </div>
                              <div className="flex items-center gap-2">
                                <span className="w-2 h-2 rounded-full bg-cyan-400" />
                                <span className="text-xs text-zinc-300">Phí sàn ròng:</span>
                                <span className="text-sm font-mono font-extrabold text-cyan-300">
                                  {val.toLocaleString('vi-VN')} đ
                                </span>
                              </div>
                            </div>
                          );
                        }}
                      />
                      <Bar
                        dataKey="DoanhThu"
                        fill="url(#revenueBarGradient)"
                        radius={[8, 8, 2, 2]}
                        maxBarSize={44}
                      >
                        <LabelList
                          dataKey="DoanhThu"
                          position="top"
                          formatter={(value: any) => {
                            const num = Number(value || 0);
                            if (num <= 0) return '';
                            return formatCurrencyForChart(num);
                          }}
                          style={{
                            fill: '#93c5fd',
                            fontSize: 11,
                            fontWeight: 700,
                            fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                          }}
                          offset={8}
                        />
                      </Bar>
                    </RechartsBarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            {/* Service Distribution Chart */}
            {(() => {
              const totalServiceOrders = serviceChartData.reduce(
                (sum: number, item: any) => sum + Number(item.value || 0),
                0
              );
              const hoveredItem =
                activeServiceIdx !== null && serviceChartData[activeServiceIdx]
                  ? serviceChartData[activeServiceIdx]
                  : null;
              const hoveredPercent =
                hoveredItem && totalServiceOrders > 0
                  ? Math.round((Number(hoveredItem.value || 0) / totalServiceOrders) * 100)
                  : 100;

              return (
                <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 sm:p-6 shadow-xl flex flex-col justify-between relative">
                  <div>
                    <h3 className="text-base sm:text-lg font-bold text-white mb-1 flex items-center gap-2">
                      <PieChartIcon className="text-purple-400 w-5 h-5" />
                      <span>Tỷ lệ Dịch vụ &amp; Tựa Game</span>
                    </h3>
                    <p className="text-xs text-zinc-400 mb-4">
                      Phân loại động theo tựa game và mô hình dịch vụ
                    </p>
                    {serviceChartData.length === 0 ? (
                      <div className="h-56 flex flex-col items-center justify-center text-zinc-500 text-sm border border-dashed border-zinc-800 rounded-xl bg-zinc-950/40">
                        <PieChartIcon className="w-8 h-8 text-zinc-700 mb-2" />
                        <span>Chưa có đơn hàng trong kỳ</span>
                      </div>
                    ) : (
                      <div className="h-52 relative">
                        {/* Center KPI Label */}
                        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-10">
                          <span className="text-2xl font-black font-mono text-white leading-none">
                            {hoveredItem ? `${hoveredPercent}%` : totalServiceOrders}
                          </span>
                          <span className="text-[11px] font-semibold text-zinc-400 mt-1 truncate max-w-[110px]">
                            {hoveredItem ? `${hoveredItem.value} đơn` : 'tổng đơn'}
                          </span>
                        </div>

                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie
                              data={serviceChartData}
                              cx="50%"
                              cy="50%"
                              innerRadius={56}
                              outerRadius={82}
                              paddingAngle={3}
                              dataKey="value"
                              stroke="#18181b"
                              strokeWidth={2}
                              onMouseEnter={(_, idx) => setActiveServiceIdx(idx)}
                              onMouseLeave={() => setActiveServiceIdx(null)}
                            >
                              {serviceChartData.map((_: any, index: number) => (
                                <Cell
                                  key={`cell-${index}`}
                                  fill={PIE_COLORS[index % PIE_COLORS.length]}
                                  fillOpacity={
                                    activeServiceIdx === null || activeServiceIdx === index ? 1 : 0.35
                                  }
                                  style={{ transition: 'fill-opacity 180ms ease', cursor: 'pointer' }}
                                />
                              ))}
                            </Pie>
                            <Tooltip
                              wrapperStyle={{ zIndex: 40, pointerEvents: 'none' }}
                              content={({ active, payload }) => {
                                if (!active || !payload || !payload.length) return null;
                                const p = payload[0]?.payload;
                                const val = Number(p?.value || 0);
                                const pct =
                                  totalServiceOrders > 0
                                    ? Math.round((val / totalServiceOrders) * 100)
                                    : 0;
                                const color =
                                  payload[0]?.payload?.fill ||
                                  PIE_COLORS[
                                    Math.max(
                                      0,
                                      serviceChartData.findIndex((x: any) => x.name === p?.name)
                                    ) % PIE_COLORS.length
                                  ];
                                return (
                                  <div className="max-w-[220px] rounded-xl bg-zinc-950/95 backdrop-blur-md border border-zinc-700/80 px-3 py-2.5 shadow-2xl shadow-black/70 space-y-1.5">
                                    <div className="flex items-start gap-2">
                                      <span
                                        className="w-2.5 h-2.5 rounded-full shrink-0 mt-1"
                                        style={{ backgroundColor: color }}
                                      />
                                      <span className="text-xs font-bold text-white leading-snug break-words">
                                        {p?.name}
                                      </span>
                                    </div>
                                    <div className="pt-1 border-t border-zinc-800 space-y-0.5 text-[11px]">
                                      <div className="flex items-center justify-between gap-3">
                                        <span className="text-zinc-400">Số lượng:</span>
                                        <span className="font-mono font-bold text-white">
                                          {val} đơn ({pct}%)
                                        </span>
                                      </div>
                                      <div className="flex items-center justify-between gap-3">
                                        <span className="text-zinc-400">Giá trị GMV:</span>
                                        <span className="font-mono font-bold text-cyan-300">
                                          {Number(p?.amount || 0).toLocaleString('vi-VN')} đ
                                        </span>
                                      </div>
                                    </div>
                                  </div>
                                );
                              }}
                            />
                          </PieChart>
                        </ResponsiveContainer>
                      </div>
                    )}
                  </div>

                  {serviceChartData.length > 0 && (
                    <div className="mt-3 pt-3 border-t border-zinc-800 space-y-2 max-h-52 overflow-y-auto pr-1">
                      {serviceChartData.map((item: any, idx: number) => {
                        const color = PIE_COLORS[idx % PIE_COLORS.length];
                        const pct =
                          totalServiceOrders > 0
                            ? Math.round((Number(item.value || 0) / totalServiceOrders) * 100)
                            : 0;
                        const isHighlighted = activeServiceIdx === idx;
                        return (
                          <div
                            key={idx}
                            onMouseEnter={() => setActiveServiceIdx(idx)}
                            onMouseLeave={() => setActiveServiceIdx(null)}
                            className={`rounded-xl px-3 py-2 border transition-all cursor-pointer ${
                              isHighlighted
                                ? 'bg-zinc-800/80 border-zinc-700'
                                : 'bg-zinc-950/60 border-white/5 hover:border-zinc-800'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2 text-xs">
                              <div className="flex items-center gap-2 min-w-0">
                                <span
                                  className="w-2.5 h-2.5 rounded-full shrink-0"
                                  style={{ backgroundColor: color }}
                                />
                                <span className="truncate text-zinc-200 font-semibold" title={item.name}>
                                  {item.name}
                                </span>
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0 font-mono">
                                <span className="text-white font-bold">{item.value} đơn</span>
                                <span className="text-[10.5px] px-1.5 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-zinc-300 font-bold">
                                  {pct}%
                                </span>
                              </div>
                            </div>
                            <div className="flex items-center justify-between gap-2 mt-1.5">
                              <div className="flex-1 h-1.5 bg-zinc-900 rounded-full overflow-hidden">
                                <div
                                  className="h-full rounded-full transition-all duration-300"
                                  style={{
                                    width: `${Math.max(4, pct)}%`,
                                    backgroundColor: color,
                                  }}
                                />
                              </div>
                              <span className="text-[10.5px] font-mono text-zinc-400 shrink-0">
                                {Number(item.amount || 0).toLocaleString('vi-VN')} đ
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })()}
          </div>
        </div>
      )}

      {/* TAB 2: QUỸ THU - CHI VẬN HÀNH (OPEX) & KẾ TOÁN THUẾ */}
      {activeTab === 'OPEX_TAX' && (
        <ExpensesTaxTab
          stats={stats}
          dateRange={dateRange}
          onDataChanged={() => fetchStats(true)}
        />
      )}

      {/* TAB 3: CÔNG NỢ NHÀ CUNG CẤP (BOOSTER) & KHÁCH HÀNG */}
      {activeTab === 'DEBT' && <DebtManagementTab stats={stats} />}

      {/* TAB 4: BẢNG XẾP HẠNG TOP 100 */}
      {activeTab === 'TOP_100' && <Top100RankingsTab dateRange={dateRange} />}

      {/* 2-Step Protected Financial Reset Modal */}
      <FinancialResetModal
        isOpen={isResetModalOpen}
        onClose={() => setIsResetModalOpen(false)}
        onResetSuccess={() => fetchStats(true)}
      />
    </div>
  );

  return (
    <>
      {/* Mobile (< lg): Đồng bộ 1:1 với giao diện Tổng quan App Mobile + chuyển mượt sang Tài chính & Kế toán */}
      <MobileAdminOverview financeContent={financeDashboardNode} />

      {/* Desktop (>= lg): Giữ nguyên Trung tâm Tài chính & Kế toán đầy đủ */}
      <div className="hidden lg:block">{financeDashboardNode}</div>
    </>
  );
}
