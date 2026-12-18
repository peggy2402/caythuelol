'use client';

import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Loader2,
  ShieldAlert,
} from 'lucide-react';
import { toast } from 'sonner';
import { apiFetch } from '@/lib/api';

interface MyInactivityStatus {
  daysInactive: number;
  status: 'ACTIVE' | 'OVERDUE' | 'WARNED' | 'LOCK_DUE' | 'TEMP_LOCKED';
  isReady: boolean;
  lastOrderAt: string | null;
  warnedAt: string | null;
  responseDeadlineAt: string | null;
  hoursUntilLock: number | null;
}

function formatDeadlineVi(iso: string | null): string {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  } catch {
    return iso;
  }
}

export default function BoosterInactivityBanner() {
  const [status, setStatus] = useState<MyInactivityStatus | null>(null);
  const [meta, setMeta] = useState({
    enabled: false,
    inactivityThresholdLabel: '1 tháng (30 ngày)',
    responseWindowDays: 3,
  });
  const [dismissed, setDismissed] = useState(false);
  const [acknowledging, setAcknowledging] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await apiFetch('/boosters/inactivity-status');
        if (!active) return;
        if (res?.config) {
          setMeta({
            enabled: Boolean(res.config.enabled),
            inactivityThresholdLabel: res.config.inactivityThresholdLabel || '1 tháng (30 ngày)',
            responseWindowDays: res.config.responseWindowDays || 3,
          });
        }
        if (res?.status) {
          setStatus(res.status as MyInactivityStatus);
        }
      } catch {
        // Silent
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  if (
    dismissed ||
    !meta.enabled ||
    !status ||
    status.status === 'ACTIVE' ||
    status.status === 'TEMP_LOCKED'
  ) {
    return null;
  }

  const isUrgent = status.status === 'WARNED' || status.status === 'LOCK_DUE';
  const deadlineText = formatDeadlineVi(status.responseDeadlineAt);

  const handleConfirmActivity = async () => {
    setAcknowledging(true);
    try {
      const res = await apiFetch('/boosters/inactivity-status/acknowledge', {
        method: 'POST',
        body: JSON.stringify({ resumeReady: true }),
      });
      toast.success(
        res?.message || 'Đã xác nhận vẫn hoạt động! Cảnh báo khóa tạm thời đã được gỡ bỏ.',
      );
      setDismissed(true);
    } catch (err: any) {
      toast.error(err?.message || 'Không thể gửi xác nhận hoạt động.');
    } finally {
      setAcknowledging(false);
    }
  };

  return (
    <div
      className={`rounded-2xl border p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-lg ${
        isUrgent
          ? 'border-rose-500/45 bg-gradient-to-r from-rose-950/65 via-zinc-900/95 to-zinc-900/95'
          : 'border-amber-500/40 bg-gradient-to-r from-amber-950/50 via-zinc-900/95 to-zinc-900/95'
      }`}
    >
      <div className="flex items-start gap-3 min-w-0">
        <div
          className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 mt-0.5 ${
            isUrgent
              ? 'bg-rose-500/15 border-rose-500/40 text-rose-400'
              : 'bg-amber-500/15 border-amber-500/40 text-amber-400'
          }`}
        >
          {isUrgent ? (
            <ShieldAlert className="w-5 h-5" />
          ) : (
            <AlertTriangle className="w-5 h-5" />
          )}
        </div>
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3
              className={`text-sm sm:text-base font-extrabold ${
                isUrgent ? 'text-rose-200' : 'text-amber-200'
              }`}
            >
              {isUrgent
                ? `Cảnh báo khóa tạm: Vui lòng phản hồi xác nhận hoạt động`
                : `Bạn đã ${status.daysInactive} ngày chưa có hoạt động nhận đơn`}
            </h3>
            {deadlineText && (
              <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-rose-500/20 border border-rose-500/35 text-rose-200 whitespace-nowrap">
                <Clock className="w-3 h-3" />
                Hạn phản hồi: {deadlineText}
              </span>
            )}
          </div>
          <p className="text-xs text-zinc-300 leading-relaxed">
            {isUrgent
              ? `Tài khoản Booster của bạn đã không hoạt động ${status.daysInactive} ngày (vượt mốc ${meta.inactivityThresholdLabel}). Hãy bấm "Xác nhận vẫn hoạt động" hoặc nhận đơn mới trước hạn, nếu không hệ thống sẽ khóa tạm thời tài khoản của bạn.`
              : `Hệ thống áp dụng mốc kiểm tra không hoạt động ${meta.inactivityThresholdLabel}. Hãy bấm xác nhận hoặc nhận đơn mới để duy trì trạng thái Booster đang hoạt động.`}
          </p>
        </div>
      </div>

      <button
        type="button"
        disabled={acknowledging}
        onClick={handleConfirmActivity}
        className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold shadow-lg shadow-emerald-600/25 transition cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
      >
        {acknowledging ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : (
          <CheckCircle2 className="w-4 h-4" />
        )}
        <span>Xác nhận vẫn hoạt động</span>
      </button>
    </div>
  );
}
