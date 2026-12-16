'use client';

import { useState, useEffect, useMemo } from 'react';
import { toast } from 'sonner';
import {
  Shield,
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
  CheckCircle2,
  RefreshCw,
  Loader2,
  Lock,
  Globe,
  Database,
  Activity,
  CalendarClock,
  Check,
  Clock,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';

type SecurityCheckStatus = 'PASS' | 'WARNING' | 'CRITICAL';
type MaintenanceCycle = 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'SEMI_ANNUAL' | 'ANNUAL';

interface SecurityCheckItem {
  id: string;
  pillar: 'MALWARE' | 'GOOGLE_SAFE' | 'DATA_PRIVACY' | 'SEO_UPTIME';
  title: string;
  status: SecurityCheckStatus;
  summary: string;
  recommendation?: string;
  checkedAt: string;
}

interface MaintenanceChecklistItem {
  id: string;
  cycle: MaintenanceCycle;
  title: string;
  description: string;
  autoChecked?: boolean;
  lastCompletedAt?: string | null;
  completedBy?: string | null;
}

const CYCLE_TABS: Array<{ id: MaintenanceCycle; label: string; shortLabel: string }> = [
  { id: 'DAILY', label: 'Hàng ngày', shortLabel: 'Ngày' },
  { id: 'WEEKLY', label: 'Hàng tuần', shortLabel: 'Tuần' },
  { id: 'MONTHLY', label: 'Hàng tháng', shortLabel: 'Tháng' },
  { id: 'SEMI_ANNUAL', label: '6 tháng', shortLabel: '6 Tháng' },
  { id: 'ANNUAL', label: '12 tháng', shortLabel: '12 Tháng' },
];

const PILLAR_META = {
  MALWARE: { label: 'Mã độc & XSS', icon: ShieldAlert, color: 'text-rose-400' },
  GOOGLE_SAFE: { label: 'An toàn Google & SSL', icon: Globe, color: 'text-cyan-400' },
  DATA_PRIVACY: { label: 'Bảo vệ Dữ liệu', icon: Lock, color: 'text-emerald-400' },
  SEO_UPTIME: { label: 'SEO & Ổn định', icon: Activity, color: 'text-amber-400' },
};

export default function AdminSecurityHealthPage() {
  const [loading, setLoading] = useState(true);
  const [scanning, setScanning] = useState(false);
  const [completingId, setCompletingId] = useState<string | null>(null);
  const [score, setScore] = useState<number | null>(null);
  const [lastScannedAt, setLastScannedAt] = useState<string | null>(null);
  const [checks, setChecks] = useState<SecurityCheckItem[]>([]);
  const [checklist, setChecklist] = useState<MaintenanceChecklistItem[]>([]);
  const [activeCycle, setActiveCycle] = useState<MaintenanceCycle>('DAILY');

  const fetchOverview = async () => {
    setLoading(true);
    try {
      const data = await apiFetch<any>('/admin/security/overview');
      setScore(typeof data?.score === 'number' ? data.score : null);
      setLastScannedAt(data?.lastScannedAt || null);
      setChecks(Array.isArray(data?.checks) ? data.checks : []);
      setChecklist(Array.isArray(data?.checklist) ? data.checklist : []);
    } catch {
      toast.error('Không thể tải dữ liệu Trung tâm Bảo mật');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOverview();
  }, []);

  const handleRunScan = async () => {
    setScanning(true);
    try {
      const data = await apiFetch<any>('/admin/security/scan', { method: 'POST' });
      setScore(typeof data?.score === 'number' ? data.score : null);
      setLastScannedAt(data?.lastScannedAt || null);
      setChecks(Array.isArray(data?.checks) ? data.checks : []);
      setChecklist(Array.isArray(data?.checklist) ? data.checklist : []);
      toast.success(`Quét hoàn tất! Điểm an toàn hệ thống: ${data?.score ?? 100}/100`);
    } catch (err: any) {
      toast.error(err?.message || 'Lỗi khi quét bảo mật hệ thống');
    } finally {
      setScanning(false);
    }
  };

  const handleCompleteChecklist = async (itemId: string) => {
    setCompletingId(itemId);
    try {
      const data = await apiFetch<any>(`/admin/security/checklist/${itemId}/complete`, {
        method: 'POST',
      });
      if (data?.checklist) {
        setChecklist(data.checklist);
        toast.success('Đã ghi nhận hoàn thành kiểm tra định kỳ!');
      }
    } catch (err: any) {
      toast.error(err?.message || 'Không thể cập nhật trạng thái kiểm tra');
    } finally {
      setCompletingId(null);
    }
  };

  const visibleChecklist = useMemo(
    () => checklist.filter((item) => item.cycle === activeCycle),
    [checklist, activeCycle],
  );

  const scoreTone =
    score === null
      ? 'text-zinc-400 border-zinc-700 bg-zinc-900'
      : score >= 90
      ? 'text-emerald-400 border-emerald-500/40 bg-emerald-500/10'
      : score >= 70
      ? 'text-amber-400 border-amber-500/40 bg-amber-500/10'
      : 'text-rose-400 border-rose-500/40 bg-rose-500/10';

  return (
    <div className="space-y-5 sm:space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl font-black text-white flex items-center gap-2.5">
            <Shield className="text-emerald-400 shrink-0" size={24} />
            <span className="truncate">Trung Tâm Bảo Mật &amp; Sức Khỏe Website</span>
          </h1>
          <p className="text-zinc-400 text-xs sm:text-sm mt-0.5">
            Quét mã độc/XSS, chống cảnh báo Google Safe Browsing, bảo vệ dữ liệu khách hàng &amp; lịch bảo trì định kỳ.
          </p>
        </div>

        <button
          type="button"
          onClick={handleRunScan}
          disabled={scanning}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-600 hover:from-emerald-400 hover:to-cyan-500 text-white text-xs sm:text-sm font-bold transition cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50 shadow-lg shadow-emerald-500/20"
        >
          {scanning ? <Loader2 size={16} className="animate-spin" /> : <RefreshCw size={16} />}
          <span>{scanning ? 'Đang quét toàn diện...' : 'Quét Toàn Diện Ngay'}</span>
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center p-20">
          <Loader2 className="animate-spin text-emerald-400 w-7 h-7" />
        </div>
      ) : (
        <>
          {/* Health Score Overview Banner */}
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/80 p-4 sm:p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-5">
            <div className="flex items-center gap-4 min-w-0">
              <div
                className={`w-16 h-16 sm:w-20 sm:h-20 rounded-2xl border-2 flex flex-col items-center justify-center shrink-0 ${scoreTone}`}
              >
                <span className="text-2xl sm:text-3xl font-black tabular-nums leading-none">
                  {score !== null ? score : '--'}
                </span>
                <span className="text-[10px] font-bold uppercase opacity-80 mt-0.5">/ 100</span>
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-base sm:text-lg font-black text-white">
                    {score === null
                      ? 'Chưa có dữ liệu quét'
                      : score >= 90
                      ? 'Hệ thống an toàn & ổn định cao'
                      : score >= 70
                      ? 'Có một vài cảnh báo cần chú ý'
                      : 'Cảnh báo rủi ro bảo mật cần xử lý ngay'}
                  </h2>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 whitespace-nowrap">
                    <Clock size={11} /> Tự động quét 08:00 sáng mỗi ngày
                  </span>
                </div>
                <p className="text-xs text-zinc-400 mt-1">
                  {lastScannedAt
                    ? `Lần quét gần nhất: ${new Date(lastScannedAt).toLocaleString('vi-VN')}`
                    : 'Bấm "Quét Toàn Diện Ngay" để thực hiện kiểm tra lần đầu cho 4 trụ cột bảo mật.'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 text-xs text-zinc-400 shrink-0">
              <Database size={14} className="text-cyan-400 shrink-0" />
              <span>Phạm vi: DB Blogs/Comments • HTTPS/Headers • RBAC • SEO</span>
            </div>
          </div>

          {/* 4 Security Pillars Scan Results */}
          {checks.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {checks.map((item) => {
                const meta = PILLAR_META[item.pillar] || PILLAR_META.SEO_UPTIME;
                const Icon = meta.icon;
                const statusBadge =
                  item.status === 'PASS'
                    ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
                    : item.status === 'WARNING'
                    ? 'bg-amber-500/15 border-amber-500/35 text-amber-300'
                    : 'bg-rose-500/15 border-rose-500/35 text-rose-300';

                return (
                  <div
                    key={item.id}
                    className="rounded-2xl border border-zinc-800 bg-zinc-900/75 p-4 sm:p-5 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-9 h-9 rounded-xl bg-zinc-950 border border-zinc-800 flex items-center justify-center shrink-0">
                          <Icon size={18} className={meta.color} />
                        </div>
                        <div className="min-w-0">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                            {meta.label}
                          </span>
                          <h3 className="text-sm font-bold text-white leading-snug">{item.title}</h3>
                        </div>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black border whitespace-nowrap shrink-0 ${statusBadge}`}
                      >
                        {item.status === 'PASS' ? (
                          <CheckCircle2 size={11} />
                        ) : (
                          <AlertTriangle size={11} />
                        )}
                        {item.status}
                      </span>
                    </div>

                    <p className="text-xs text-zinc-300 leading-relaxed">{item.summary}</p>

                    {item.recommendation && (
                      <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/25 text-[11px] text-amber-200 leading-relaxed">
                        <strong>Khuyến nghị:</strong> {item.recommendation}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Periodic Maintenance Checklist (Daily / Weekly / Monthly / 6 Months / 12 Months) */}
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/75 p-4 sm:p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <CalendarClock className="text-cyan-400 shrink-0" size={20} />
                <div>
                  <h2 className="text-sm sm:text-base font-black text-white">
                    Lịch Kiểm Tra &amp; Bảo Trì Định Kỳ
                  </h2>
                  <p className="text-xs text-zinc-400">
                    Theo dõi và đánh dấu hoàn thành các hạng mục vận hành an toàn theo từng chu kỳ.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {CYCLE_TABS.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveCycle(tab.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition cursor-pointer whitespace-nowrap shrink-0 ${
                      activeCycle === tab.id
                        ? 'bg-cyan-500/20 border-cyan-500/40 text-cyan-300'
                        : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-white'
                    }`}
                  >
                    <span className="sm:hidden">{tab.shortLabel}</span>
                    <span className="hidden sm:inline">{tab.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2.5">
              {visibleChecklist.map((item) => {
                const isDone = Boolean(item.lastCompletedAt);
                const isBusy = completingId === item.id;
                return (
                  <div
                    key={item.id}
                    className="p-3.5 sm:p-4 rounded-xl bg-zinc-950/80 border border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="text-xs sm:text-sm font-bold text-white">{item.title}</h4>
                        {item.autoChecked && (
                          <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[10px] font-bold whitespace-nowrap">
                            Tự động chạy
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-zinc-400 mt-1 leading-relaxed">{item.description}</p>
                      {isDone && item.lastCompletedAt && (
                        <p className="text-[11px] text-emerald-400 mt-1.5 flex items-center gap-1">
                          <ShieldCheck size={12} className="shrink-0" />
                          <span>
                            Đã kiểm tra lúc {new Date(item.lastCompletedAt).toLocaleString('vi-VN')} (
                            {item.completedBy || 'admin'})
                          </span>
                        </p>
                      )}
                    </div>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleCompleteChecklist(item.id)}
                      className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-zinc-900 hover:bg-emerald-500/15 border border-zinc-700 hover:border-emerald-500/40 text-zinc-200 hover:text-emerald-300 text-xs font-bold transition cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50"
                    >
                      {isBusy ? <Loader2 size={13} className="animate-spin" /> : <Check size={13} />}
                      <span>{isDone ? 'Xác nhận lại' : 'Đánh dấu đã kiểm tra'}</span>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
