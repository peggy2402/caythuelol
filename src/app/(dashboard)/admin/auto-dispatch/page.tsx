'use client';

import React, { useEffect, useState, useCallback } from 'react';
import {
  Zap,
  Save,
  RefreshCw,
  CheckCircle2,
  Clock,
  ShieldAlert,
  Loader2,
} from 'lucide-react';
import { toast } from 'sonner';

interface AdminDispatchConfig {
  queueProgressThresholdPercent: number;
  offerCountdownSeconds: number;
  kpiWindowDays: number;
  kpiMinOrders: number;
  bonusTiers: Array<{ maxRejectionPercent: number; bonusPercent: number }>;
}

interface AdminOverview {
  config: AdminDispatchConfig;
  waitingQueue: Array<{
    _id: string;
    orderCode?: string;
    serviceType?: string;
    pricing?: { total_amount?: number };
    createdAt: string;
  }>;
  pendingExcuses: Array<{
    orderId: string;
    orderCode: string;
    boosterId: string;
    reason: string;
    at: string;
  }>;
}

export default function AdminAutoDispatchPage() {
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [config, setConfig] = useState<AdminDispatchConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/auto-dispatch/overview', { credentials: 'include' });
      if (!res.ok) throw new Error('Không thể tải dữ liệu');
      const json: AdminOverview = await res.json();
      setOverview(json);
      setConfig(json.config);
    } catch {
      toast.error('Không thể tải cấu hình Tự động nhận đơn.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSaveConfig = async () => {
    if (!config || saving) return;
    setSaving(true);
    try {
      const res = await fetch('/api/admin/auto-dispatch/config', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(config),
      });
      if (!res.ok) throw new Error('Lưu thất bại');
      toast.success('Đã lưu cấu hình Tự động nhận đơn thành công!');
      await loadData();
    } catch {
      toast.error('Lỗi khi lưu cấu hình.');
    } finally {
      setSaving(false);
    }
  };

  const handleApproveExcuse = async (orderId: string, boosterId: string) => {
    try {
      const res = await fetch('/api/admin/auto-dispatch/excuse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ orderId, boosterId }),
      });
      if (!res.ok) throw new Error('Duyệt thất bại');
      toast.success('Đã duyệt miễn phạt KPI cho Booster.');
      await loadData();
    } catch {
      toast.error('Không thể duyệt lý do từ chối.');
    }
  };

  if (loading || !config || !overview) {
    return (
      <div className="p-6 flex items-center justify-center text-zinc-400 gap-2">
        <Loader2 className="animate-spin" size={18} />
        <span>Đang tải trung tâm điều phối Tự Động Nhận Đơn...</span>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto p-3 sm:p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-400 shrink-0">
            <Zap size={22} />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-white">
              Điều Phối Tự Động & KPI Thưởng
            </h1>
            <p className="text-xs text-zinc-400">
              Chỉnh thông số nổ đơn trực tiếp không cần sửa code, duyệt lý do từ chối & theo dõi hàng chờ.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={loadData}
          className="inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs font-bold text-zinc-300 hover:text-white cursor-pointer whitespace-nowrap"
        >
          <RefreshCw size={14} />
          <span>Làm mới</span>
        </button>
      </div>

      {/* Live Config Form */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-extrabold text-white uppercase tracking-wider">
            Cấu hình thông số hệ thống
          </h2>
          <button
            type="button"
            onClick={handleSaveConfig}
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold cursor-pointer whitespace-nowrap"
          >
            {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
            <span>Lưu cấu hình</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <label className="space-y-1.5 block">
            <span className="text-xs text-zinc-400 font-semibold">Ngưỡng tiến độ nhận đơn chờ (%)</span>
            <input
              type="number"
              min={50}
              max={100}
              value={config.queueProgressThresholdPercent}
              onChange={(e) =>
                setConfig({ ...config, queueProgressThresholdPercent: Number(e.target.value) })
              }
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-base sm:text-sm text-white font-mono"
            />
          </label>

          <label className="space-y-1.5 block">
            <span className="text-xs text-zinc-400 font-semibold">Đếm ngược từ chối (giây)</span>
            <input
              type="number"
              min={30}
              max={600}
              value={config.offerCountdownSeconds}
              onChange={(e) =>
                setConfig({ ...config, offerCountdownSeconds: Number(e.target.value) })
              }
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-base sm:text-sm text-white font-mono"
            />
          </label>

          <label className="space-y-1.5 block">
            <span className="text-xs text-zinc-400 font-semibold">Chu kỳ tính KPI (ngày)</span>
            <input
              type="number"
              min={7}
              max={90}
              value={config.kpiWindowDays}
              onChange={(e) => setConfig({ ...config, kpiWindowDays: Number(e.target.value) })}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-base sm:text-sm text-white font-mono"
            />
          </label>

          <label className="space-y-1.5 block">
            <span className="text-xs text-zinc-400 font-semibold">Số đơn tối thiểu áp phạt</span>
            <input
              type="number"
              min={1}
              max={50}
              value={config.kpiMinOrders}
              onChange={(e) => setConfig({ ...config, kpiMinOrders: Number(e.target.value) })}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-base sm:text-sm text-white font-mono"
            />
          </label>
        </div>
      </div>

      {/* 2-Column Queues */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Waiting Queue */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-extrabold text-white flex items-center gap-2">
              <Clock size={16} className="text-amber-400" />
              <span>Hàng chờ chưa có Booster ({overview.waitingQueue.length})</span>
            </h2>
          </div>
          {overview.waitingQueue.length === 0 ? (
            <p className="text-xs text-zinc-500 py-4 text-center">
              Không có đơn nào đang nằm trong hàng chờ.
            </p>
          ) : (
            <div className="space-y-2">
              {overview.waitingQueue.map((o) => (
                <div
                  key={o._id}
                  className="flex items-center justify-between gap-2 p-3 rounded-xl bg-zinc-950 border border-zinc-800"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-mono font-bold text-blue-400 truncate">
                      {o.orderCode || o._id.slice(-6)}
                    </div>
                    <div className="text-xs text-zinc-400 truncate">{o.serviceType || 'Dịch vụ'}</div>
                  </div>
                  <span className="font-mono text-xs font-bold text-emerald-400 whitespace-nowrap">
                    {(o.pricing?.total_amount || 0).toLocaleString('vi-VN')} đ
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Pending Excuses */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 sm:p-5 space-y-3">
          <h2 className="text-sm font-extrabold text-white flex items-center gap-2">
            <ShieldAlert size={16} className="text-rose-400" />
            <span>Duyệt lý do từ chối chính đáng ({overview.pendingExcuses.length})</span>
          </h2>
          {overview.pendingExcuses.length === 0 ? (
            <p className="text-xs text-zinc-500 py-4 text-center">
              Chưa có lượt từ chối nào cần xét duyệt miễn phạt.
            </p>
          ) : (
            <div className="space-y-2">
              {overview.pendingExcuses.map((ex, idx) => (
                <div
                  key={`${ex.orderId}-${idx}`}
                  className="flex items-center justify-between gap-2 p-3 rounded-xl bg-zinc-950 border border-zinc-800"
                >
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold text-white truncate">
                      Đơn {ex.orderCode}
                    </div>
                    <div className="text-xs text-zinc-400 break-words">{ex.reason}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleApproveExcuse(ex.orderId, ex.boosterId)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-xs font-bold cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <CheckCircle2 size={13} />
                    <span>Miễn phạt</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
