'use client';

import { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  BellRing,
  CheckCircle2,
  Clock,
  Loader2,
  Lock,
  Mail,
  Pause,
  Play,
  RefreshCw,
  Save,
  Search,
  Send,
  ShieldAlert,
  SlidersHorizontal,
  Unlock,
  Users,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { apiFetch } from '@/lib/api';
import ConfirmModal from '@/components/ui/confirm-modal';

export type InactivityUnit = 'DAYS' | 'MONTHS';
export type BoosterInactivityStatus =
  | 'ACTIVE'
  | 'OVERDUE'
  | 'WARNED'
  | 'LOCK_DUE'
  | 'TEMP_LOCKED';

export interface BoosterInactivityConfig {
  enabled: boolean;
  inactivityValue: number;
  inactivityUnit: InactivityUnit;
  responseWindowDays: number;
  autoLockOnNoResponse: boolean;
  tempLockDurationDays: number;
  notifyInApp: boolean;
  notifyEmail: boolean;
  notifyAdminsOnLock: boolean;
}

interface InactivitySummary {
  totalBoosters: number;
  activeCount: number;
  overdueCount: number;
  warnedCount: number;
  lockDueCount: number;
  tempLockedCount: number;
  thresholdDays: number;
  thresholdLabel: string;
  lastScanAt: string | null;
  lastScanTrigger: string | null;
  lastScanWarnedCount: number;
  lastScanLockedCount: number;
}

interface BoosterInactivityRow {
  boosterId: string;
  username: string;
  displayName: string;
  email: string;
  avatar: string;
  games: string[];
  isReady: boolean;
  isBanned: boolean;
  hasActiveOrder: boolean;
  activeOrdersCount: number;
  completedOrders: number;
  lastOrderAt: string | null;
  hasNeverTakenOrder: boolean;
  daysInactive: number;
  status: BoosterInactivityStatus;
  warnCount: number;
  warnedAt: string | null;
  responseDeadlineAt: string | null;
  hoursUntilLock: number | null;
  acknowledgedAt: string | null;
  lockedAt: string | null;
  bannedUntil: string | null;
  lockReason: string | null;
}

interface Props {
  onStatusSummaryChange?: (info: { enabled: boolean; atRiskCount: number }) => void;
}

function formatDateTimeVi(iso: string | null): string {
  if (!iso) return 'Chưa có';
  try {
    return new Date(iso).toLocaleString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

function formatShortDateVi(iso: string | null): string {
  if (!iso) return 'Chưa nhận đơn';
  try {
    return new Date(iso).toLocaleDateString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  } catch {
    return iso;
  }
}

function formatRemainingHours(hours: number | null): string {
  if (hours === null) return '';
  if (hours <= 0) return 'Đã hết hạn phản hồi';
  if (hours < 24) return `Còn ~${hours} giờ`;
  const days = Math.floor(hours / 24);
  const rem = hours % 24;
  return rem > 0 ? `Còn ${days} ngày ${rem} giờ` : `Còn ${days} ngày`;
}

export default function BoosterInactivityPanel({ onStatusSummaryChange }: Props) {
  const [loading, setLoading] = useState(true);
  const [savingConfig, setSavingConfig] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [confirmScanOpen, setConfirmScanOpen] = useState(false);

  const [statusFilter, setStatusFilter] = useState<
    'ALL' | 'AT_RISK' | 'LOCK_DUE' | 'WARNED' | 'OVERDUE' | 'TEMP_LOCKED' | 'ACTIVE'
  >('ALL');
  const [gameFilter, setGameFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const [config, setConfig] = useState<BoosterInactivityConfig>({
    enabled: false,
    inactivityValue: 1,
    inactivityUnit: 'MONTHS',
    responseWindowDays: 3,
    autoLockOnNoResponse: true,
    tempLockDurationDays: 0,
    notifyInApp: true,
    notifyEmail: true,
    notifyAdminsOnLock: true,
  });

  const [summary, setSummary] = useState<InactivitySummary>({
    totalBoosters: 0,
    activeCount: 0,
    overdueCount: 0,
    warnedCount: 0,
    lockDueCount: 0,
    tempLockedCount: 0,
    thresholdDays: 30,
    thresholdLabel: '1 tháng (30 ngày)',
    lastScanAt: null,
    lastScanTrigger: null,
    lastScanWarnedCount: 0,
    lastScanLockedCount: 0,
  });

  const [availableGames, setAvailableGames] = useState<string[]>([]);
  const [boosters, setBoosters] = useState<BoosterInactivityRow[]>([]);

  // Modals (Warn / Lock / Unlock — Strict No Native Dialogs)
  const [mounted, setMounted] = useState(false);
  const [warnTarget, setWarnTarget] = useState<BoosterInactivityRow | null>(null);
  const [customWarnNote, setCustomWarnNote] = useState('');
  const [sendingWarn, setSendingWarn] = useState(false);

  const [lockTarget, setLockTarget] = useState<BoosterInactivityRow | null>(null);
  const [locking, setLocking] = useState(false);

  const [unlockTarget, setUnlockTarget] = useState<BoosterInactivityRow | null>(null);
  const [unlocking, setUnlocking] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!warnTarget || sendingWarn) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setWarnTarget(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [warnTarget, sendingWarn]);

  const loadOverview = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (statusFilter !== 'ALL') params.set('status', statusFilter);
      if (gameFilter !== 'ALL') params.set('game', gameFilter);
      if (searchQuery.trim()) params.set('search', searchQuery.trim());

      const res = await apiFetch(`/admin/boosters/inactivity?${params.toString()}`);
      const nextCfg = (res?.config || null) as BoosterInactivityConfig | null;
      if (nextCfg) setConfig(nextCfg);
      if (res?.summary) {
        const s = res.summary as InactivitySummary;
        setSummary(s);
        onStatusSummaryChange?.({
          enabled: Boolean(nextCfg?.enabled),
          atRiskCount:
            (s.overdueCount || 0) +
            (s.warnedCount || 0) +
            (s.lockDueCount || 0) +
            (s.tempLockedCount || 0),
        });
      }
      if (Array.isArray(res?.availableGames)) setAvailableGames(res.availableGames);
      if (Array.isArray(res?.boosters)) setBoosters(res.boosters as BoosterInactivityRow[]);
    } catch (err: any) {
      toast.error(err?.message || 'Không thể tải dữ liệu cảnh báo Booster.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, gameFilter, searchQuery, onStatusSummaryChange]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadOverview();
    }, 150);
    return () => window.clearTimeout(timer);
  }, [loadOverview]);

  const computedThresholdDays =
    config.inactivityUnit === 'MONTHS'
      ? Math.max(1, config.inactivityValue) * 30
      : Math.max(1, config.inactivityValue);

  const computedThresholdLabel =
    config.inactivityUnit === 'MONTHS'
      ? `${config.inactivityValue} tháng (${computedThresholdDays} ngày)`
      : `${config.inactivityValue} ngày`;

  const handleSaveConfig = async () => {
    if (config.inactivityUnit === 'MONTHS' && (config.inactivityValue < 1 || config.inactivityValue > 12)) {
      toast.error('Thời gian theo tháng phải từ 1 đến 12 tháng.');
      return;
    }
    if (config.inactivityUnit === 'DAYS' && (config.inactivityValue < 1 || config.inactivityValue > 365)) {
      toast.error('Thời gian theo ngày phải từ 1 đến 365 ngày.');
      return;
    }
    if (config.responseWindowDays < 1 || config.responseWindowDays > 30) {
      toast.error('Thời gian chờ phản hồi phải từ 1 đến 30 ngày.');
      return;
    }

    setSavingConfig(true);
    try {
      const res = await apiFetch('/admin/boosters/inactivity/config', {
        method: 'PUT',
        body: JSON.stringify(config),
      });
      if (res?.config) setConfig(res.config as BoosterInactivityConfig);
      toast.success(res?.message || 'Đã lưu cấu hình cảnh báo & khóa tạm Booster.');
      await loadOverview();
    } catch (err: any) {
      toast.error(err?.message || 'Không thể lưu cấu hình.');
    } finally {
      setSavingConfig(false);
    }
  };

  const handleManualScan = async () => {
    setScanning(true);
    try {
      // Lưu cấu hình hiện tại trước để đảm bảo trạng thái Bật/Tắt & ngưỡng ngày mới nhất được áp dụng ngay
      await apiFetch('/admin/boosters/inactivity/config', {
        method: 'PUT',
        body: JSON.stringify(config),
      });
      const res = await apiFetch('/admin/boosters/inactivity/scan', {
        method: 'POST',
      });
      setConfirmScanOpen(false);
      if (res?.success) {
        toast.success(res.message || 'Đã hoàn tất quét Booster không hoạt động.');
      } else {
        toast.warning(res?.message || 'Tính năng đang tắt.');
      }
      await loadOverview();
    } catch (err: any) {
      toast.error(err?.message || 'Lỗi khi chạy quét cảnh báo Booster.');
    } finally {
      setScanning(false);
    }
  };

  const handleWarnSingle = async () => {
    if (!warnTarget || sendingWarn) return;
    setSendingWarn(true);
    try {
      const res = await apiFetch(`/admin/boosters/inactivity/${warnTarget.boosterId}/warn`, {
        method: 'POST',
        body: JSON.stringify({ customNote: customWarnNote.trim() || undefined }),
      });
      toast.success(res?.message || `Đã gửi cảnh báo & Email tới @${warnTarget.username}.`);
      setWarnTarget(null);
      setCustomWarnNote('');
      await loadOverview();
    } catch (err: any) {
      toast.error(err?.message || 'Không thể gửi cảnh báo.');
    } finally {
      setSendingWarn(false);
    }
  };

  const handleLockSingle = async () => {
    if (!lockTarget || locking) return;
    setLocking(true);
    try {
      const res = await apiFetch(`/admin/boosters/inactivity/${lockTarget.boosterId}/lock`, {
        method: 'POST',
        body: JSON.stringify({}),
      });
      toast.success(res?.message || `Đã khóa tạm thời @${lockTarget.username}.`);
      setLockTarget(null);
      await loadOverview();
    } catch (err: any) {
      toast.error(err?.message || 'Không thể khóa tạm thời Booster.');
    } finally {
      setLocking(false);
    }
  };

  const handleUnlockSingle = async () => {
    if (!unlockTarget || unlocking) return;
    setUnlocking(true);
    try {
      const res = await apiFetch(`/admin/boosters/inactivity/${unlockTarget.boosterId}/unlock`, {
        method: 'POST',
      });
      toast.success(res?.message || `Đã mở khóa Booster @${unlockTarget.username}.`);
      setUnlockTarget(null);
      await loadOverview();
    } catch (err: any) {
      toast.error(err?.message || 'Không thể mở khóa Booster.');
    } finally {
      setUnlocking(false);
    }
  };

  const renderStatusBadge = (item: BoosterInactivityRow) => {
    if (item.status === 'TEMP_LOCKED') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-rose-500/20 border border-rose-500/45 text-rose-300 whitespace-nowrap">
          <Lock className="w-3 h-3 shrink-0" />
          <span>Đã khóa tạm thời</span>
        </span>
      );
    }
    if (item.status === 'LOCK_DUE') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-red-500/20 border border-red-500/45 text-red-300 whitespace-nowrap">
          <ShieldAlert className="w-3 h-3 shrink-0" />
          <span>Quá hạn phản hồi (Chờ khóa)</span>
        </span>
      );
    }
    if (item.status === 'WARNED') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-amber-500/15 border border-amber-500/40 text-amber-300 whitespace-nowrap">
          <Clock className="w-3 h-3 shrink-0" />
          <span>Đã cảnh báo • {formatRemainingHours(item.hoursUntilLock)}</span>
        </span>
      );
    }
    if (item.status === 'OVERDUE') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-orange-500/15 border border-orange-500/40 text-orange-300 whitespace-nowrap">
          <AlertTriangle className="w-3 h-3 shrink-0" />
          <span>Không hoạt động {item.daysInactive} ngày</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 whitespace-nowrap">
        <CheckCircle2 className="w-3 h-3 shrink-0" />
        <span>
          {item.hasActiveOrder
            ? `Đang cày ${item.activeOrdersCount} đơn`
            : `Hoạt động tốt (${item.daysInactive} ngày)`}
        </span>
      </span>
    );
  };

  if (loading) {
    return (
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-14 flex items-center justify-center gap-2.5 text-zinc-400 text-xs">
        <Loader2 className="w-5 h-5 text-amber-400 animate-spin" />
        <span>Đang tải cấu hình cảnh báo &amp; khóa tạm Booster...</span>
      </div>
    );
  }

  const atRiskTotal =
    summary.overdueCount + summary.warnedCount + summary.lockDueCount + summary.tempLockedCount;

  return (
    <div className="space-y-5 min-w-0">
      {/* ==================== MASTER SWITCH & CONFIG CARD ==================== */}
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/90 p-4 sm:p-5 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3 min-w-0">
            <div
              className={`w-11 h-11 rounded-2xl border flex items-center justify-center shrink-0 ${
                config.enabled
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400'
                  : 'bg-zinc-800 border-zinc-700 text-zinc-400'
              }`}
            >
              <SlidersHorizontal className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm sm:text-base font-black text-white">
                  Cơ chế Cảnh báo &amp; Khóa tạm thời Booster không hoạt động
                </h2>
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold border whitespace-nowrap ${
                    config.enabled
                      ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                      : 'bg-zinc-800 border-zinc-700 text-zinc-400'
                  }`}
                >
                  {config.enabled ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
                  <span>{config.enabled ? 'Đang BẬT (Tự động mỗi giờ)' : 'Đang TẮT (Chưa bật)'}</span>
                </span>
              </div>
              <p className="text-xs text-zinc-400 mt-1">
                Không hoạt động vượt <strong className="text-amber-300">{computedThresholdLabel}</strong> &rarr; gửi cảnh báo
                (Hệ thống + Email) &rarr; sau <strong className="text-rose-300">{config.responseWindowDays} ngày</strong> không phản hồi sẽ{' '}
                <strong className="text-rose-300">khóa tạm thời tài khoản Booster</strong>.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {/* Master ON/OFF Toggle Button */}
            <button
              type="button"
              role="switch"
              aria-checked={config.enabled}
              onClick={() => setConfig((prev) => ({ ...prev, enabled: !prev.enabled }))}
              className={`inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-extrabold border transition cursor-pointer whitespace-nowrap ${
                config.enabled
                  ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300 hover:bg-emerald-500/30'
                  : 'bg-zinc-800 border-zinc-700 text-zinc-300 hover:bg-zinc-700'
              }`}
            >
              {config.enabled ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{config.enabled ? 'Tắt tính năng' : 'Bật tính năng'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (!config.enabled) {
                  toast.warning('Vui lòng BẬT tính năng và bấm Lưu cấu hình trước khi quét.');
                  return;
                }
                setConfirmScanOpen(true);
              }}
              disabled={scanning || savingConfig}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 text-xs font-extrabold transition cursor-pointer disabled:opacity-50 whitespace-nowrap"
            >
              {scanning ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
              <span>Quét &amp; Thực thi ngay</span>
            </button>

            <button
              type="button"
              onClick={handleSaveConfig}
              disabled={savingConfig}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white text-xs font-extrabold shadow-lg shadow-cyan-500/20 transition cursor-pointer disabled:opacity-50 whitespace-nowrap"
            >
              {savingConfig ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              <span>Lưu cấu hình</span>
            </button>
          </div>
        </div>

        {/* Notice when OFF */}
        {!config.enabled && (
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 flex items-start gap-2.5 text-xs text-amber-200">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              Tính năng cảnh báo &amp; khóa tạm thời Booster không hoạt động hiện đang ở trạng thái{' '}
              <strong className="text-white">TẮT</strong>. Hệ thống sẽ không tự động gửi email hay khóa bất kỳ tài khoản nào
              cho đến khi bạn bật công tắc và bấm <strong className="text-white">Lưu cấu hình</strong>.
            </p>
          </div>
        )}

        {/* Timing Config Controls (3 main columns) */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* 1. Inactivity Period (Months / Days) */}
          <div className="rounded-xl bg-zinc-950/80 border border-zinc-800 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-extrabold text-amber-300 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 shrink-0" />
                <span>1. Khoảng thời gian không hoạt động</span>
              </label>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={1}
                max={config.inactivityUnit === 'MONTHS' ? 12 : 365}
                value={config.inactivityValue}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    inactivityValue: Math.max(1, Number(e.target.value) || 1),
                  }))
                }
                className="w-24 rounded-xl bg-zinc-900 border border-zinc-700 px-3 py-2 text-base sm:text-sm font-black text-white text-center focus:outline-none focus:border-amber-500"
              />
              <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-zinc-900 border border-zinc-800 flex-1">
                {(
                  [
                    { id: 'MONTHS' as const, label: 'Tháng' },
                    { id: 'DAYS' as const, label: 'Ngày' },
                  ] as const
                ).map((u) => (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() =>
                      setConfig((prev) => ({
                        ...prev,
                        inactivityUnit: u.id,
                        inactivityValue:
                          u.id === 'MONTHS'
                            ? Math.max(1, Math.min(12, Math.round(prev.inactivityValue / 30) || 1))
                            : prev.inactivityUnit === 'MONTHS'
                              ? prev.inactivityValue * 30
                              : prev.inactivityValue,
                      }))
                    }
                    className={`py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                      config.inactivityUnit === u.id
                        ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                        : 'text-zinc-400 hover:text-white border border-transparent'
                    }`}
                  >
                    {u.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {[
                { v: 15, u: 'DAYS' as const, label: '15 ngày' },
                { v: 1, u: 'MONTHS' as const, label: '1 tháng' },
                { v: 2, u: 'MONTHS' as const, label: '2 tháng' },
                { v: 3, u: 'MONTHS' as const, label: '3 tháng' },
              ].map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() =>
                    setConfig((prev) => ({
                      ...prev,
                      inactivityValue: preset.v,
                      inactivityUnit: preset.u,
                    }))
                  }
                  className={`px-2 py-1 rounded-lg text-[11px] font-bold border transition cursor-pointer ${
                    config.inactivityValue === preset.v && config.inactivityUnit === preset.u
                      ? 'bg-amber-500/20 border-amber-500/45 text-amber-300'
                      : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
            <p className="text-[11px] text-zinc-400">
              Quy đổi: <strong className="text-white">{computedThresholdDays} ngày</strong> không nhận đơn mới sẽ phát cảnh báo.
            </p>
          </div>

          {/* 2. Response Window Days */}
          <div className="rounded-xl bg-zinc-950/80 border border-zinc-800 p-4 space-y-3">
            <label className="text-xs font-extrabold text-rose-300 flex items-center gap-1.5">
              <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
              <span>2. Thời gian chờ phản hồi sau cảnh báo</span>
            </label>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={1}
                max={30}
                value={config.responseWindowDays}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    responseWindowDays: Math.max(1, Math.min(30, Number(e.target.value) || 3)),
                  }))
                }
                className="w-24 rounded-xl bg-zinc-900 border border-zinc-700 px-3 py-2 text-base sm:text-sm font-black text-white text-center focus:outline-none focus:border-rose-500"
              />
              <span className="text-xs font-bold text-zinc-300">ngày chờ phản hồi</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {[2, 3, 5, 7, 14].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setConfig((prev) => ({ ...prev, responseWindowDays: d }))}
                  className={`px-2 py-1 rounded-lg text-[11px] font-bold border transition cursor-pointer ${
                    config.responseWindowDays === d
                      ? 'bg-rose-500/20 border-rose-500/45 text-rose-300'
                      : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white'
                  }`}
                >
                  {d} ngày
                </button>
              ))}
            </div>
            <p className="text-[11px] text-zinc-400">
              Quá <strong className="text-white">{config.responseWindowDays} ngày</strong> không phản hồi xác nhận hoặc không nhận đơn &rarr; Khóa tạm.
            </p>
          </div>

          {/* 3. Temp Lock Duration & Channels */}
          <div className="rounded-xl bg-zinc-950/80 border border-zinc-800 p-4 space-y-3">
            <label className="text-xs font-extrabold text-cyan-300 flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 shrink-0" />
              <span>3. Thời hạn khóa tạm thời</span>
            </label>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={0}
                max={365}
                value={config.tempLockDurationDays}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    tempLockDurationDays: Math.max(0, Math.min(365, Number(e.target.value) || 0)),
                  }))
                }
                className="w-24 rounded-xl bg-zinc-900 border border-zinc-700 px-3 py-2 text-base sm:text-sm font-black text-white text-center focus:outline-none focus:border-cyan-500"
              />
              <span className="text-xs text-zinc-300 font-semibold">
                {config.tempLockDurationDays === 0 ? 'Đến khi Admin mở' : 'ngày khóa tạm'}
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {[
                { d: 0, label: 'Admin mở' },
                { d: 7, label: '7 ngày' },
                { d: 14, label: '14 ngày' },
                { d: 30, label: '30 ngày' },
              ].map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => setConfig((prev) => ({ ...prev, tempLockDurationDays: p.d }))}
                  className={`px-2 py-1 rounded-lg text-[11px] font-bold border transition cursor-pointer ${
                    config.tempLockDurationDays === p.d
                      ? 'bg-cyan-500/20 border-cyan-500/45 text-cyan-300'
                      : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
            <p className="text-[11px] text-zinc-400">
              {summary.lastScanAt
                ? `Lần quét gần nhất: ${formatDateTimeVi(summary.lastScanAt)}`
                : 'Chưa chạy lần quét tự động nào.'}
            </p>
          </div>
        </div>

        {/* Notification & Lock Toggles */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
          <label className="flex items-center gap-2 rounded-xl bg-zinc-950/65 border border-zinc-800 px-3 py-2.5 cursor-pointer text-zinc-200">
            <input
              type="checkbox"
              checked={config.autoLockOnNoResponse}
              onChange={(e) =>
                setConfig((prev) => ({ ...prev, autoLockOnNoResponse: e.target.checked }))
              }
              className="rounded border-zinc-600 bg-zinc-900 text-rose-500"
            />
            <Lock className="w-3.5 h-3.5 text-rose-400 shrink-0" />
            <span>Tự khóa tạm khi quá hạn</span>
          </label>

          <label className="flex items-center gap-2 rounded-xl bg-zinc-950/65 border border-zinc-800 px-3 py-2.5 cursor-pointer text-zinc-200">
            <input
              type="checkbox"
              checked={config.notifyEmail}
              onChange={(e) => setConfig((prev) => ({ ...prev, notifyEmail: e.target.checked }))}
              className="rounded border-zinc-600 bg-zinc-900 text-blue-500"
            />
            <Mail className="w-3.5 h-3.5 text-blue-400 shrink-0" />
            <span>Gửi Email cảnh báo &amp; khóa</span>
          </label>

          <label className="flex items-center gap-2 rounded-xl bg-zinc-950/65 border border-zinc-800 px-3 py-2.5 cursor-pointer text-zinc-200">
            <input
              type="checkbox"
              checked={config.notifyInApp}
              onChange={(e) => setConfig((prev) => ({ ...prev, notifyInApp: e.target.checked }))}
              className="rounded border-zinc-600 bg-zinc-900 text-cyan-500"
            />
            <BellRing className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
            <span>Thông báo hệ thống &amp; Push</span>
          </label>

          <label className="flex items-center gap-2 rounded-xl bg-zinc-950/65 border border-zinc-800 px-3 py-2.5 cursor-pointer text-zinc-200">
            <input
              type="checkbox"
              checked={config.notifyAdminsOnLock}
              onChange={(e) =>
                setConfig((prev) => ({ ...prev, notifyAdminsOnLock: e.target.checked }))
              }
              className="rounded border-zinc-600 bg-zinc-900 text-amber-500"
            />
            <ShieldAlert className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span>Báo Admin khi tự khóa tạm</span>
          </label>
        </div>
      </div>

      {/* ==================== KPI STRIP ==================== */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/80 p-3.5 space-y-1">
          <div className="flex items-center justify-between text-[11px] text-zinc-400">
            <span>Tổng Booster</span>
            <Users className="w-3.5 h-3.5 text-cyan-400" />
          </div>
          <div className="text-2xl font-black text-white">{summary.totalBoosters}</div>
        </div>
        <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/5 p-3.5 space-y-1">
          <div className="flex items-center justify-between text-[11px] text-emerald-300">
            <span>Hoạt động tốt</span>
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
          </div>
          <div className="text-2xl font-black text-emerald-300">{summary.activeCount}</div>
        </div>
        <div className="rounded-2xl border border-orange-500/30 bg-orange-500/5 p-3.5 space-y-1">
          <div className="flex items-center justify-between text-[11px] text-orange-300">
            <span>Quá hạn chưa nhắc</span>
            <AlertTriangle className="w-3.5 h-3.5 text-orange-400" />
          </div>
          <div className="text-2xl font-black text-orange-300">{summary.overdueCount}</div>
        </div>
        <div className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-3.5 space-y-1">
          <div className="flex items-center justify-between text-[11px] text-amber-300">
            <span>Đang chờ phản hồi</span>
            <Clock className="w-3.5 h-3.5 text-amber-400" />
          </div>
          <div className="text-2xl font-black text-amber-300">
            {summary.warnedCount + summary.lockDueCount}
          </div>
        </div>
        <div className="col-span-2 sm:col-span-1 rounded-2xl border border-rose-500/35 bg-rose-500/5 p-3.5 space-y-1">
          <div className="flex items-center justify-between text-[11px] text-rose-300">
            <span>Đã khóa tạm thời</span>
            <Lock className="w-3.5 h-3.5 text-rose-400" />
          </div>
          <div className="text-2xl font-black text-rose-300">{summary.tempLockedCount}</div>
        </div>
      </div>

      {/* ==================== FILTER TOOLBAR ==================== */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'ALL', label: `Tất cả (${summary.totalBoosters})` },
              { id: 'AT_RISK', label: `Cần xử lý (${atRiskTotal})` },
              { id: 'LOCK_DUE', label: `Quá hạn phản hồi (${summary.lockDueCount})` },
              { id: 'WARNED', label: `Chờ phản hồi (${summary.warnedCount})` },
              { id: 'OVERDUE', label: `Quá hạn chưa nhắc (${summary.overdueCount})` },
              { id: 'TEMP_LOCKED', label: `Đang khóa tạm (${summary.tempLockedCount})` },
              { id: 'ACTIVE', label: `Hoạt động tốt (${summary.activeCount})` },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setStatusFilter(f.id)}
              className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition cursor-pointer whitespace-nowrap ${
                statusFilter === f.id
                  ? 'bg-cyan-500/15 border-cyan-500/45 text-cyan-300'
                  : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto">
          {availableGames.length > 0 && (
            <select
              value={gameFilter}
              onChange={(e) => setGameFilter(e.target.value)}
              className="rounded-xl bg-zinc-900 border border-zinc-800 px-3 py-2 text-base sm:text-xs font-bold text-zinc-200 focus:outline-none focus:border-cyan-500"
            >
              <option value="ALL">Mọi tựa game</option>
              {availableGames.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          )}

          <div className="relative flex-1 md:w-56">
            <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm username, email..."
              className="w-full rounded-xl bg-zinc-900 border border-zinc-800 pl-9 pr-3 py-2 text-base sm:text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-cyan-500"
            />
          </div>

          <button
            type="button"
            onClick={loadOverview}
            className="p-2 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-white cursor-pointer shrink-0"
            title="Làm mới"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* ==================== LIST (DESKTOP TABLE + MOBILE CARDS) ==================== */}
      {boosters.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-800 bg-zinc-900/40 p-12 text-center text-xs text-zinc-400">
          Không tìm thấy Booster nào phù hợp với bộ lọc hiện tại.
        </div>
      ) : (
        <>
          <div className="hidden lg:block rounded-2xl border border-zinc-800 bg-zinc-900/75 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-zinc-950/90 border-b border-zinc-800 text-zinc-400 uppercase text-[11px]">
                  <tr>
                    <th className="py-3 px-4 font-bold">Booster</th>
                    <th className="py-3 px-3 font-bold">Tựa game</th>
                    <th className="py-3 px-3 font-bold">Hoạt động cuối</th>
                    <th className="py-3 px-3 font-bold">Trạng thái</th>
                    <th className="py-3 px-3 font-bold">Hạn phản hồi / Khóa</th>
                    <th className="py-3 px-4 font-bold text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/70">
                  {boosters.map((item) => (
                    <tr key={item.boosterId} className="hover:bg-white/[0.02] transition-colors">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <img
                            src={item.avatar || '/default-avatar.png'}
                            alt={item.username}
                            className="w-9 h-9 rounded-full object-cover border border-zinc-700 shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="font-bold text-white truncate">{item.displayName}</div>
                            <div className="text-[11px] text-zinc-400 truncate">
                              @{item.username} • {item.email}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex flex-wrap gap-1 max-w-[150px]">
                          {item.games.length > 0 ? (
                            item.games.map((g) => (
                              <span
                                key={g}
                                className="px-1.5 py-0.5 rounded bg-zinc-800 border border-zinc-700 text-[10px] font-bold text-zinc-200"
                              >
                                {g}
                              </span>
                            ))
                          ) : (
                            <span className="text-zinc-500 text-[11px]">—</span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <div className="font-semibold text-zinc-200">
                          {formatShortDateVi(item.lastOrderAt)}
                        </div>
                        <div className="text-[11px] text-zinc-500">
                          {item.daysInactive} ngày không hoạt động
                        </div>
                      </td>
                      <td className="py-3 px-3">{renderStatusBadge(item)}</td>
                      <td className="py-3 px-3 whitespace-nowrap text-[11px]">
                        {item.status === 'TEMP_LOCKED' ? (
                          <div className="text-rose-300">
                            <div>Khóa lúc: {formatDateTimeVi(item.lockedAt)}</div>
                            <div className="text-zinc-400">
                              {item.bannedUntil ? `Đến: ${formatDateTimeVi(item.bannedUntil)}` : 'Chờ Admin mở'}
                            </div>
                          </div>
                        ) : item.responseDeadlineAt && (item.status === 'WARNED' || item.status === 'LOCK_DUE') ? (
                          <div className="text-amber-300">
                            <div>Hạn: {formatDateTimeVi(item.responseDeadlineAt)}</div>
                            <div className="text-zinc-400">Đã nhắc {item.warnCount} lần</div>
                          </div>
                        ) : (
                          <span className="text-zinc-500">
                            {item.acknowledgedAt
                              ? `Đã phản hồi ${formatShortDateVi(item.acknowledgedAt)}`
                              : 'Chưa cảnh báo'}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          {item.status === 'TEMP_LOCKED' ? (
                            <button
                              type="button"
                              onClick={() => setUnlockTarget(item)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-300 text-xs font-bold transition cursor-pointer"
                            >
                              <Unlock className="w-3.5 h-3.5" />
                              <span>Mở khóa</span>
                            </button>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  setWarnTarget(item);
                                  setCustomWarnNote('');
                                }}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 text-xs font-bold transition cursor-pointer"
                              >
                                <Send className="w-3.5 h-3.5" />
                                <span>Cảnh báo</span>
                              </button>
                              {(item.status === 'LOCK_DUE' || item.status === 'WARNED' || item.status === 'OVERDUE') && (
                                <button
                                  type="button"
                                  onClick={() => setLockTarget(item)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-rose-300 text-xs font-bold transition cursor-pointer"
                                >
                                  <Lock className="w-3.5 h-3.5" />
                                  <span>Khóa tạm</span>
                                </button>
                              )}
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile & Tablet Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 lg:hidden">
            {boosters.map((item) => (
              <div
                key={item.boosterId}
                className="rounded-2xl border border-zinc-800 bg-zinc-900/80 p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <img
                      src={item.avatar || '/default-avatar.png'}
                      alt={item.username}
                      className="w-10 h-10 rounded-full object-cover border border-zinc-700 shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="text-sm font-extrabold text-white truncate">
                        {item.displayName}
                      </div>
                      <div className="text-[11px] text-zinc-400 truncate">@{item.username}</div>
                    </div>
                  </div>
                  {renderStatusBadge(item)}
                </div>

                <div className="grid grid-cols-2 gap-2 rounded-xl bg-zinc-950/75 border border-zinc-800/80 p-2.5 text-[11px]">
                  <div>
                    <span className="text-zinc-500 block">Đơn gần nhất</span>
                    <span className="font-bold text-zinc-200">{formatShortDateVi(item.lastOrderAt)}</span>
                  </div>
                  <div>
                    <span className="text-zinc-500 block">Không hoạt động</span>
                    <span className="font-bold text-amber-300">{item.daysInactive} ngày</span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {item.status === 'TEMP_LOCKED' ? (
                    <button
                      type="button"
                      onClick={() => setUnlockTarget(item)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-xs font-extrabold cursor-pointer"
                    >
                      <Unlock className="w-3.5 h-3.5" />
                      <span>Mở khóa tài khoản</span>
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setWarnTarget(item);
                          setCustomWarnNote('');
                        }}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-amber-500/15 border border-amber-500/40 text-amber-300 text-xs font-extrabold cursor-pointer"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>Gửi cảnh báo</span>
                      </button>
                      {item.status !== 'ACTIVE' && (
                        <button
                          type="button"
                          onClick={() => setLockTarget(item)}
                          className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-300 text-xs font-extrabold cursor-pointer"
                        >
                          <Lock className="w-3.5 h-3.5" />
                          <span>Khóa tạm</span>
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Confirm Scan Modal */}
      <ConfirmModal
        isOpen={confirmScanOpen}
        onClose={() => setConfirmScanOpen(false)}
        onConfirm={handleManualScan}
        title="Quét & thực thi cảnh báo / khóa tạm ngay?"
        description={`Hệ thống sẽ gửi cảnh báo (In-App${config.notifyEmail ? ' + Email' : ''}) cho các Booster không hoạt động vượt ${computedThresholdLabel}${config.autoLockOnNoResponse ? ` và tự động khóa tạm thời các Booster quá hạn phản hồi ${config.responseWindowDays} ngày` : ''}.`}
        confirmText="Thực thi ngay"
        cancelText="Hủy bỏ"
        variant="warning"
        isLoading={scanning}
      />

      {/* Confirm Manual Temp Lock Modal */}
      <ConfirmModal
        isOpen={Boolean(lockTarget)}
        onClose={() => setLockTarget(null)}
        onConfirm={handleLockSingle}
        title={`Khóa tạm thời Booster @${lockTarget?.username || ''}?`}
        description={`Tài khoản Booster sẽ bị khóa tạm thời (${config.tempLockDurationDays === 0 ? 'cho đến khi Admin mở khóa' : `${config.tempLockDurationDays} ngày`}), đăng xuất ngay khỏi phiên hiện tại và gửi Email thông báo tới ${lockTarget?.email || ''}.`}
        confirmText="Khóa tạm thời"
        cancelText="Hủy bỏ"
        variant="danger"
        isLoading={locking}
      />

      {/* Confirm Unlock Modal */}
      <ConfirmModal
        isOpen={Boolean(unlockTarget)}
        onClose={() => setUnlockTarget(null)}
        onConfirm={handleUnlockSingle}
        title={`Mở khóa Booster @${unlockTarget?.username || ''}?`}
        description="Tài khoản sẽ được mở khóa, bật lại trạng thái Sẵn sàng nhận đơn, làm mới chu kỳ hoạt động và gửi Email thông báo cho Booster."
        confirmText="Mở khóa ngay"
        cancelText="Hủy bỏ"
        variant="success"
        isLoading={unlocking}
      />

      {/* Custom Dark Gaming Modal: Send Warning + Email */}
      {mounted &&
        warnTarget &&
        createPortal(
          <div
            className="fixed inset-0 z-[9998] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-150"
            role="dialog"
            aria-modal="true"
            onClick={() => {
              if (!sendingWarn) setWarnTarget(null);
            }}
          >
            <div
              className="w-full max-w-md rounded-2xl border border-zinc-800 bg-zinc-950 shadow-2xl overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-5 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/35 flex items-center justify-center text-amber-400 shrink-0">
                      <AlertTriangle className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-base font-extrabold text-white truncate">
                        Cảnh báo Booster @{warnTarget.username}
                      </h3>
                      <p className="text-xs text-zinc-400">
                        Không hoạt động {warnTarget.daysInactive} ngày • Hạn phản hồi {config.responseWindowDays} ngày
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={sendingWarn}
                    onClick={() => setWarnTarget(null)}
                    className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="rounded-xl bg-zinc-900/80 border border-zinc-800 p-3 text-xs text-zinc-300 space-y-1">
                  <div className="font-bold text-amber-300">Quy trình sau khi gửi:</div>
                  <p className="text-zinc-400 leading-relaxed">
                    Gửi thông báo hệ thống + Email tới <strong className="text-white">{warnTarget.email}</strong>. Nếu sau{' '}
                    <strong className="text-rose-300">{config.responseWindowDays} ngày</strong> Booster không phản hồi xác nhận
                    hoặc không nhận đơn mới, tài khoản sẽ đủ điều kiện khóa tạm thời.
                  </p>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-zinc-300">
                    Lời nhắn bổ sung từ Admin (tùy chọn)
                  </label>
                  <textarea
                    rows={3}
                    value={customWarnNote}
                    onChange={(e) => setCustomWarnNote(e.target.value)}
                    placeholder="VD: Vui lòng bấm xác nhận vẫn hoạt động trước hạn để tránh khóa tạm tài khoản..."
                    className="w-full rounded-xl bg-zinc-900 border border-zinc-800 px-3 py-2 text-base sm:text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-amber-500 resize-none"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    disabled={sendingWarn}
                    onClick={() => setWarnTarget(null)}
                    className="px-4 py-2 rounded-xl text-xs font-bold text-zinc-400 hover:text-white transition cursor-pointer"
                  >
                    Hủy bỏ
                  </button>
                  <button
                    type="button"
                    disabled={sendingWarn}
                    onClick={handleWarnSingle}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-black text-xs font-extrabold transition cursor-pointer disabled:opacity-50"
                  >
                    {sendingWarn ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Send className="w-3.5 h-3.5" />
                    )}
                    <span>Gửi cảnh báo &amp; Email</span>
                  </button>
                </div>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
