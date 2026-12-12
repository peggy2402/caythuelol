'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  Receipt,
  Plus,
  Trash2,
  Calculator,
  Server,
  Globe,
  Image as ImageIcon,
  Smartphone,
  Cpu,
  Megaphone,
  Users,
  MoreHorizontal,
  Loader2,
  Save,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { toast } from 'sonner';
import { DateRangeValue, formatDateVN } from './DatePresetBar';

const EXPENSE_CATEGORIES = [
  { value: 'SERVER_HOSTING', label: 'Server / VPS / DB / Hosting', icon: Server, color: 'text-blue-400' },
  { value: 'DOMAIN_DNS', label: 'Tên miền / SSL / DNS', icon: Globe, color: 'text-cyan-400' },
  { value: 'MEDIA_STORAGE', label: 'Cloudinary / Media / CDN', icon: ImageIcon, color: 'text-purple-400' },
  { value: 'APP_STORE_FEES', label: 'App Store Connect / Google Play', icon: Smartphone, color: 'text-emerald-400' },
  { value: 'API_SERVICES', label: 'Dịch vụ API / Email / SMS', icon: Cpu, color: 'text-amber-400' },
  { value: 'MARKETING_ADS', label: 'Quảng cáo / Marketing / Seeding', icon: Megaphone, color: 'text-pink-400' },
  { value: 'STAFF_SALARY', label: 'Nhân sự / CTV vận hành', icon: Users, color: 'text-indigo-400' },
  { value: 'OTHER', label: 'Chi phí vận hành khác', icon: MoreHorizontal, color: 'text-zinc-400' },
] as const;

const CYCLE_LABELS: Record<string, string> = {
  ONE_TIME: 'Chi 1 lần',
  MONTHLY: 'Định kỳ tháng',
  YEARLY: 'Định kỳ năm',
};

interface ExpensesTaxTabProps {
  stats: any;
  dateRange: DateRangeValue;
  onDataChanged: () => void;
}

export default function ExpensesTaxTab({
  stats,
  dateRange,
  onDataChanged,
}: ExpensesTaxTabProps) {
  const [expenses, setExpenses] = useState<any[]>([]);
  const [loadingExpenses, setLoadingExpenses] = useState(true);
  const [creating, setCreating] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Add Expense Form
  const [form, setForm] = useState({
    title: '',
    category: 'SERVER_HOSTING',
    amount: '',
    cycle: 'MONTHLY',
    expenseDate: new Date().toISOString().split('T')[0],
    note: '',
  });

  // Tax Configuration Form
  const [taxMode, setTaxMode] = useState<'REVENUE_PERCENT' | 'PROFIT_PERCENT'>(
    stats?.taxConfig?.mode || 'REVENUE_PERCENT',
  );
  const [revenueTaxRate, setRevenueTaxRate] = useState<string>(
    String(stats?.taxConfig?.revenueTaxRate ?? 7),
  );
  const [profitTaxRate, setProfitTaxRate] = useState<string>(
    String(stats?.taxConfig?.profitTaxRate ?? 20),
  );
  const [savingTax, setSavingTax] = useState(false);

  useEffect(() => {
    if (stats?.taxConfig) {
      setTaxMode(stats.taxConfig.mode || 'REVENUE_PERCENT');
      setRevenueTaxRate(String(stats.taxConfig.revenueTaxRate ?? 7));
      setProfitTaxRate(String(stats.taxConfig.profitTaxRate ?? 20));
    }
  }, [stats?.taxConfig]);

  const fetchExpenses = useCallback(async () => {
    setLoadingExpenses(true);
    try {
      const params = new URLSearchParams({
        startDate: dateRange.from,
        endDate: dateRange.to,
      });
      const res = await fetch(`/api/admin/expenses?${params.toString()}`);
      const data = await res.json();
      if (res.ok && data.success) {
        setExpenses(data.expenses || []);
      }
    } catch {
      toast.error('Không thể tải danh sách chi phí vận hành');
    } finally {
      setLoadingExpenses(false);
    }
  }, [dateRange]);

  useEffect(() => {
    fetchExpenses();
  }, [fetchExpenses]);

  const handleCreateExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    const numAmount = Number(form.amount);
    if (!form.title.trim()) return toast.error('Vui lòng nhập tên khoản chi');
    if (Number.isNaN(numAmount) || numAmount <= 0) {
      return toast.error('Số tiền chi phải lớn hơn 0 đ');
    }

    setCreating(true);
    try {
      const res = await fetch('/api/admin/expenses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          amount: numAmount,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Không thể lưu khoản chi');
      }
      toast.success('Đã ghi nhận khoản chi phí vận hành');
      setForm({
        title: '',
        category: 'SERVER_HOSTING',
        amount: '',
        cycle: 'MONTHLY',
        expenseDate: new Date().toISOString().split('T')[0],
        note: '',
      });
      await fetchExpenses();
      onDataChanged();
    } catch (err: any) {
      toast.error(err.message || 'Lỗi khi tạo khoản chi');
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteExpense = async (id: string) => {
    setDeletingId(id);
    try {
      const res = await fetch(`/api/admin/expenses/${id}`, { method: 'DELETE' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Không thể xóa khoản chi');
      }
      toast.success('Đã xóa khoản chi phí');
      setConfirmDeleteId(null);
      await fetchExpenses();
      onDataChanged();
    } catch (err: any) {
      toast.error(err.message || 'Lỗi khi xóa khoản chi');
    } finally {
      setDeletingId(null);
    }
  };

  const handleSaveTaxConfig = async () => {
    setSavingTax(true);
    try {
      const res = await fetch('/api/admin/tax-config', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: taxMode,
          revenueTaxRate: Number(revenueTaxRate) || 0,
          profitTaxRate: Number(profitTaxRate) || 0,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Không thể lưu cấu hình thuế');
      }
      toast.success('Đã lưu cấu hình kế toán thuế');
      onDataChanged();
    } catch (err: any) {
      toast.error(err.message || 'Lỗi khi lưu cấu hình thuế');
    } finally {
      setSavingTax(false);
    }
  };

  const netRevenue = Number(stats?.netAdminRevenue ?? 0);
  const periodOpex = Number(stats?.periodOperatingExpenses ?? 0);
  const profitBeforeTax = Number(stats?.operatingProfitBeforeTax ?? netRevenue - periodOpex);
  const revRateNum = Math.min(100, Math.max(0, Number(revenueTaxRate) || 0));
  const profRateNum = Math.min(100, Math.max(0, Number(profitTaxRate) || 0));
  const previewTax =
    taxMode === 'REVENUE_PERCENT'
      ? Math.round(Math.max(0, netRevenue) * (revRateNum / 100))
      : Math.round(Math.max(0, profitBeforeTax) * (profRateNum / 100));
  const previewNetAfterTax = profitBeforeTax - previewTax;

  return (
    <div className="space-y-6">
      {/* Row 1: P&L + Tax Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-zinc-900 border border-zinc-800">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold uppercase text-emerald-400">Tổng Doanh Thu Sàn</span>
            <TrendingUp size={16} className="text-emerald-400" />
          </div>
          <p className="text-2xl font-mono font-black text-white">
            {netRevenue.toLocaleString('vi-VN')} đ
          </p>
          <p className="text-[11px] text-zinc-500 mt-1.5">
            Phí sàn + VIP + Phí Booster + Phí rút − Voucher
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-zinc-900 border border-zinc-800">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold uppercase text-rose-400">Tổng Chi Vận Hành (OPEX)</span>
            <TrendingDown size={16} className="text-rose-400" />
          </div>
          <p className="text-2xl font-mono font-black text-rose-400">
            -{periodOpex.toLocaleString('vi-VN')} đ
          </p>
          <p className="text-[11px] text-zinc-500 mt-1.5">
            Server, Domain, Cloudinary, App Store, Marketing...
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-zinc-900 border border-zinc-800">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold uppercase text-amber-400">Thuế Dự Kiến Phải Nộp</span>
            <Calculator size={16} className="text-amber-400" />
          </div>
          <p className="text-2xl font-mono font-black text-amber-400">
            -{previewTax.toLocaleString('vi-VN')} đ
          </p>
          <p className="text-[11px] text-zinc-500 mt-1.5">
            {taxMode === 'REVENUE_PERCENT'
              ? `Áp dụng ${revRateNum}% trên Doanh thu`
              : `Áp dụng ${profRateNum}% trên Lợi nhuận trước thuế`}
          </p>
        </div>

        <div
          className={`p-5 rounded-2xl border ${
            previewNetAfterTax >= 0
              ? 'bg-emerald-950/20 border-emerald-500/30'
              : 'bg-rose-950/20 border-rose-500/30'
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <span
              className={`text-xs font-bold uppercase ${
                previewNetAfterTax >= 0 ? 'text-emerald-400' : 'text-rose-400'
              }`}
            >
              Lợi Nhuận Sau Thuế (Ròng)
            </span>
          </div>
          <p
            className={`text-2xl font-mono font-black ${
              previewNetAfterTax >= 0 ? 'text-emerald-400' : 'text-rose-400'
            }`}
          >
            {previewNetAfterTax >= 0 ? '+' : ''}
            {previewNetAfterTax.toLocaleString('vi-VN')} đ
          </p>
          <p className="text-[11px] text-zinc-400 mt-1.5">
            = Doanh thu − Chi phí OPEX − Thuế dự kiến
          </p>
        </div>
      </div>

      {/* Row 2: Tax Config Card + Add Expense Form */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Kế toán Thuế (5 cols) */}
        <div className="lg:col-span-5 bg-zinc-900 border border-zinc-800 rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400">
              <Calculator size={18} />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">Cấu hình Kế toán Thuế</h3>
              <p className="text-xs text-zinc-400">Chọn mô hình tính thuế phù hợp pháp nhân của bạn</p>
            </div>
          </div>

          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => setTaxMode('REVENUE_PERCENT')}
              className={`w-full text-left p-3.5 rounded-xl border transition-all cursor-pointer ${
                taxMode === 'REVENUE_PERCENT'
                  ? 'bg-blue-600/10 border-blue-500/50 text-white'
                  : 'bg-zinc-950/70 border-zinc-800 text-zinc-400 hover:border-zinc-700'
              }`}
            >
              <div className="font-bold text-sm">1. Thuế trực tiếp trên Doanh thu (Hộ KD / Khoán)</div>
              <p className="text-xs text-zinc-400 mt-0.5">
                Công thức: <span className="font-mono text-zinc-200">Doanh thu × % thuế</span> (VD: 5% GTGT + 2% TNCN = 7%)
              </p>
            </button>

            <button
              type="button"
              onClick={() => setTaxMode('PROFIT_PERCENT')}
              className={`w-full text-left p-3.5 rounded-xl border transition-all cursor-pointer ${
                taxMode === 'PROFIT_PERCENT'
                  ? 'bg-blue-600/10 border-blue-500/50 text-white'
                  : 'bg-zinc-950/70 border-zinc-800 text-zinc-400 hover:border-zinc-700'
              }`}
            >
              <div className="font-bold text-sm">2. Thuế trên Lợi nhuận (Công ty / Doanh nghiệp)</div>
              <p className="text-xs text-zinc-400 mt-0.5">
                Công thức: <span className="font-mono text-zinc-200">(Doanh thu − Chi phí OPEX) × % TNDN</span> (VD: 20%)
              </p>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-1">
            <div>
              <label className="block text-xs text-zinc-400 mb-1">% Thuế trên Doanh thu</label>
              <input
                type="number"
                step="0.5"
                min="0"
                max="100"
                value={revenueTaxRate}
                onChange={(e) => setRevenueTaxRate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-700 text-sm font-mono text-white focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">% Thuế trên Lợi nhuận</label>
              <input
                type="number"
                step="0.5"
                min="0"
                max="100"
                value={profitTaxRate}
                onChange={(e) => setProfitTaxRate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-700 text-sm font-mono text-white focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>

          <button
            type="button"
            onClick={handleSaveTaxConfig}
            disabled={savingTax}
            className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50"
          >
            {savingTax ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
            <span>Lưu cấu hình thuế</span>
          </button>
        </div>

        {/* Right: Thêm khoản chi vận hành (7 cols) */}
        <form
          onSubmit={handleCreateExpense}
          className="lg:col-span-7 bg-zinc-900 border border-zinc-800 rounded-2xl p-5 space-y-4"
        >
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400">
              <Receipt size={18} />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">Ghi nhận Chi phí Vận hành (OPEX)</h3>
              <p className="text-xs text-zinc-400">
                Domain, VPS/Server, Cloudinary, Apple Developer ($99/năm), Google Play ($25), Ads...
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs text-zinc-400 mb-1">Tên khoản chi *</label>
              <input
                type="text"
                value={form.title}
                onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
                placeholder="VD: Gia hạn tên miền leorankgg.vn / Phí Apple Developer hàng năm"
                className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-zinc-700 text-sm text-white placeholder:text-zinc-600 focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs text-zinc-400 mb-1">Hạng mục chi phí</label>
              <select
                value={form.category}
                onChange={(e) => setForm((prev) => ({ ...prev, category: e.target.value }))}
                className="w-full px-3 py-2.5 rounded-xl bg-zinc-950 border border-zinc-700 text-sm text-white focus:border-blue-500 focus:outline-none"
              >
                {EXPENSE_CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs text-zinc-400 mb-1">Số tiền (VNĐ) *</label>
              <input
                type="number"
                min="1000"
                step="1000"
                value={form.amount}
                onChange={(e) => setForm((prev) => ({ ...prev, amount: e.target.value }))}
                placeholder="VD: 2500000"
                className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-zinc-700 text-sm font-mono text-white placeholder:text-zinc-600 focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs text-zinc-400 mb-1">Chu kỳ</label>
              <select
                value={form.cycle}
                onChange={(e) => setForm((prev) => ({ ...prev, cycle: e.target.value }))}
                className="w-full px-3 py-2.5 rounded-xl bg-zinc-950 border border-zinc-700 text-sm text-white focus:border-blue-500 focus:outline-none"
              >
                <option value="ONE_TIME">Chi 1 lần</option>
                <option value="MONTHLY">Định kỳ hàng tháng</option>
                <option value="YEARLY">Định kỳ hàng năm</option>
              </select>
            </div>

            <div>
              <label className="block text-xs text-zinc-400 mb-1">Ngày chi</label>
              <input
                type="date"
                value={form.expenseDate}
                onChange={(e) => setForm((prev) => ({ ...prev, expenseDate: e.target.value }))}
                className="w-full px-3 py-2.5 rounded-xl bg-zinc-950 border border-zinc-700 text-sm font-mono text-white focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs text-zinc-400 mb-1">Ghi chú / Hóa đơn</label>
              <input
                type="text"
                value={form.note}
                onChange={(e) => setForm((prev) => ({ ...prev, note: e.target.value }))}
                placeholder="Số hóa đơn, thẻ thanh toán, nhà cung cấp..."
                className="w-full px-3.5 py-2 rounded-xl bg-zinc-950 border border-zinc-700 text-sm text-white placeholder:text-zinc-600 focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={creating}
            className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50"
          >
            {creating ? <Loader2 size={15} className="animate-spin" /> : <Plus size={16} />}
            <span>Thêm khoản chi phí</span>
          </button>
        </form>
      </div>

      {/* Row 3: Sổ Chi Tiết Chi Phí Vận Hành Trong Kỳ */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h3 className="text-base font-bold text-white">
            Sổ chi phí vận hành trong kỳ ({formatDateVN(dateRange.from)} → {formatDateVN(dateRange.to)})
          </h3>
          <span className="text-xs font-mono font-bold text-rose-400">
            Tổng: -{periodOpex.toLocaleString('vi-VN')} đ ({expenses.length} khoản)
          </span>
        </div>

        {loadingExpenses ? (
          <div className="py-10 flex items-center justify-center text-zinc-400 gap-2 text-sm">
            <Loader2 size={18} className="animate-spin" />
            <span>Đang tải sổ chi phí...</span>
          </div>
        ) : expenses.length === 0 ? (
          <div className="py-10 text-center text-zinc-500 text-sm border border-dashed border-zinc-800 rounded-xl">
            Chưa có khoản chi phí vận hành nào trong kỳ này. Bạn có thể ghi nhận ở biểu mẫu phía trên.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-zinc-800 text-zinc-400 text-[11px] uppercase">
                  <th className="py-2.5 pr-3">Ngày chi</th>
                  <th className="py-2.5 pr-3">Hạng mục</th>
                  <th className="py-2.5 pr-3">Khoản chi &amp; Ghi chú</th>
                  <th className="py-2.5 pr-3">Chu kỳ</th>
                  <th className="py-2.5 pr-3 text-right">Số tiền</th>
                  <th className="py-2.5 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/70">
                {expenses.map((item) => {
                  const cat =
                    EXPENSE_CATEGORIES.find((c) => c.value === item.category) ||
                    EXPENSE_CATEGORIES[EXPENSE_CATEGORIES.length - 1];
                  const CatIcon = cat.icon;
                  const isoDate = item.expenseDate
                    ? new Date(item.expenseDate).toISOString().split('T')[0]
                    : '';

                  return (
                    <tr key={item._id} className="hover:bg-zinc-950/60 transition-colors">
                      <td className="py-3 pr-3 font-mono text-zinc-300 whitespace-nowrap">
                        {formatDateVN(isoDate)}
                      </td>
                      <td className="py-3 pr-3 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-zinc-950 border border-zinc-800 text-xs">
                          <CatIcon size={13} className={cat.color} />
                          <span className="text-zinc-300">{cat.label}</span>
                        </span>
                      </td>
                      <td className="py-3 pr-3">
                        <div className="font-semibold text-white">{item.title}</div>
                        {item.note && <div className="text-[11px] text-zinc-500 mt-0.5">{item.note}</div>}
                      </td>
                      <td className="py-3 pr-3 text-zinc-400 whitespace-nowrap">
                        {CYCLE_LABELS[item.cycle] || item.cycle}
                      </td>
                      <td className="py-3 pr-3 text-right font-mono font-bold text-rose-400 whitespace-nowrap">
                        -{Number(item.amount || 0).toLocaleString('vi-VN')} đ
                      </td>
                      <td className="py-3 text-right whitespace-nowrap">
                        {confirmDeleteId === item._id ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleDeleteExpense(item._id)}
                              disabled={deletingId === item._id}
                              className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer"
                            >
                              {deletingId === item._id ? '...' : 'Xóa'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2 py-1 rounded-lg bg-zinc-800 text-zinc-300 text-xs cursor-pointer"
                            >
                              Hủy
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(item._id)}
                            className="p-1.5 rounded-lg text-zinc-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                            title="Xóa khoản chi"
                          >
                            <Trash2 size={15} />
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
