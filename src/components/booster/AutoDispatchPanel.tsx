'use client';

import React, { useEffect, useState, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  Zap,
  ShieldCheck,
  AlertTriangle,
  Clock,
  CheckCircle2,
  XCircle,
  Award,
  Layers,
  Loader2,
  Volume2,
} from 'lucide-react';
import { toast } from 'sonner';

interface AutoDispatchDashboardData {
  autoAcceptEnabled: boolean;
  config: {
    queueProgressThresholdPercent: number;
    offerCountdownSeconds: number;
    kpiWindowDays: number;
    kpiMinOrders: number;
  };
  activeOrder: {
    _id: string;
    orderCode?: string;
    gameCode: string;
    serviceType: string;
    progressPercent: number;
    status: string;
    totalAmount: number;
  } | null;
  queuedOrder: {
    _id: string;
    orderCode?: string;
    gameCode: string;
    serviceType: string;
    totalAmount: number;
  } | null;
  pendingOffer: {
    _id: string;
    orderCode?: string;
    gameCode: string;
    serviceType: string;
    totalAmount: number;
    offerExpiresAt: string;
    dispatchSlot: 'ACTIVE' | 'QUEUED';
  } | null;
  kpi: {
    windowDays: number;
    totalCountedOrders: number;
    rejectedCount: number;
    rejectionRatePercent: number;
    bonusPercent: number;
    penaltyApplied: boolean;
    nearDropWarning: boolean;
    nextDropThresholdPercent: number | null;
  };
}

function playOfferChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(1320, ctx.currentTime + 0.18);
    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.45);
  } catch {
    // Bỏ qua nếu trình duyệt chặn autoplay audio
  }
}

export default function AutoDispatchPanel() {
  const [data, setData] = useState<AutoDispatchDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [toggling, setToggling] = useState(false);
  const [responding, setResponding] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(0);
  const lastOfferIdRef = useRef<string | null>(null);

  const fetchDashboard = useCallback(async () => {
    try {
      const res = await fetch('/api/auto-dispatch/me', { credentials: 'include' });
      if (!res.ok) return;
      const json: AutoDispatchDashboardData = await res.json();
      setData(json);

      if (json.pendingOffer && json.pendingOffer._id !== lastOfferIdRef.current) {
        lastOfferIdRef.current = json.pendingOffer._id;
        playOfferChime();
      }
    } catch {
      // Ignore transient poll errors
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboard();
    const poll = setInterval(fetchDashboard, 10000);
    const heartbeat = setInterval(() => {
      fetch('/api/auto-dispatch/heartbeat', { method: 'POST', credentials: 'include' }).catch(() => {});
    }, 60000);
    return () => {
      clearInterval(poll);
      clearInterval(heartbeat);
    };
  }, [fetchDashboard]);

  useEffect(() => {
    if (!data?.pendingOffer?.offerExpiresAt) {
      setSecondsLeft(0);
      return;
    }
    const updateTimer = () => {
      const diff = Math.max(
        0,
        Math.ceil((new Date(data.pendingOffer!.offerExpiresAt).getTime() - Date.now()) / 1000),
      );
      setSecondsLeft(diff);
    };
    updateTimer();
    const timer = setInterval(updateTimer, 1000);
    return () => clearInterval(timer);
  }, [data?.pendingOffer]);

  const handleToggle = async () => {
    if (!data || toggling) return;
    setToggling(true);
    try {
      const next = !data.autoAcceptEnabled;
      const res = await fetch('/api/auto-dispatch/toggle', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ enabled: next }),
      });
      if (!res.ok) throw new Error('Không thể cập nhật trạng thái');
      setData({ ...data, autoAcceptEnabled: next });
      toast.success(
        next
          ? 'Đã BẬT Tự động nhận đơn. Hệ thống sẽ tự nổ đơn phù hợp!'
          : 'Đã TẮT Tự động nhận đơn. Các đơn đang có vẫn được giữ nguyên.',
      );
    } catch {
      toast.error('Không thể đổi trạng thái công tắc. Vui lòng thử lại.');
    } finally {
      setToggling(false);
    }
  };

  const handleRespondOffer = async (action: 'ACCEPT' | 'REJECT') => {
    if (!data?.pendingOffer || responding) return;
    setResponding(true);
    try {
      const res = await fetch(`/api/auto-dispatch/offers/${data.pendingOffer._id}/respond`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ action, reason: rejectReason }),
      });
      if (!res.ok) throw new Error('Thao tác thất bại');
      toast.success(
        action === 'ACCEPT'
          ? 'Đã xác nhận nhận đơn thành công!'
          : 'Đã từ chối đơn. Hệ thống đã chuyển đơn cho Booster phù hợp khác.',
      );
      setRejectReason('');
      await fetchDashboard();
    } catch {
      toast.error('Không thể xử lý lời mời đơn hàng.');
    } finally {
      setResponding(false);
    }
  };

  if (loading || !data) {
    return (
      <div className="bg-zinc-900/80 border border-zinc-800 rounded-2xl p-4 animate-pulse h-36" />
    );
  }

  const { kpi, activeOrder, queuedOrder, pendingOffer, config } = data;

  return (
    <>
      <div className="bg-zinc-900/90 border border-zinc-800 rounded-2xl p-4 sm:p-5 space-y-4 shadow-xl">
        {/* Header + Toggle Switch */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-400 shrink-0">
              <Zap size={20} />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-extrabold text-white tracking-tight">
                Tự Động Nhận Đơn (Auto-Dispatch)
              </h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                Tối đa 1 đơn đang làm + 1 đơn chờ (khi tiến độ đạt {config.queueProgressThresholdPercent}%).
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleToggle}
            disabled={toggling}
            className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-extrabold border transition-all cursor-pointer whitespace-nowrap shrink-0 ${
              data.autoAcceptEnabled
                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/25'
                : 'bg-zinc-800 border-zinc-700 text-zinc-300 hover:text-white'
            }`}
          >
            {toggling ? (
              <Loader2 size={14} className="animate-spin shrink-0" />
            ) : (
              <span
                className={`w-2.5 h-2.5 rounded-full ${
                  data.autoAcceptEnabled ? 'bg-emerald-400 animate-pulse' : 'bg-zinc-500'
                }`}
              />
            )}
            <span>{data.autoAcceptEnabled ? 'ĐANG BẬT TỰ ĐỘNG' : 'ĐANG TẮT (THỦ CÔNG)'}</span>
          </button>
        </div>

        {/* KPI Warning Banner */}
        {kpi.nearDropWarning && (
          <div className="flex items-start gap-2.5 p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs">
            <AlertTriangle size={16} className="text-amber-400 shrink-0 mt-0.5" />
            <span>
              Cảnh báo KPI: Tỷ lệ từ chối hiện tại là <strong>{kpi.rejectionRatePercent}%</strong>, sắp chạm ngưỡng{' '}
              <strong>{kpi.nextDropThresholdPercent}%</strong> khiến mức thưởng bị giảm!
            </span>
          </div>
        )}

        {/* 3-Card Status Row */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {/* Active Order */}
          <div className="bg-zinc-950/70 border border-zinc-800/80 rounded-xl p-3.5 space-y-2">
            <div className="flex items-center justify-between text-[11px] text-zinc-400 font-semibold uppercase">
              <span>Đơn đang làm (1/1)</span>
              <Layers size={13} className="text-cyan-400 shrink-0" />
            </div>
            {activeOrder ? (
              <>
                <div className="text-sm font-bold text-white truncate">
                  {activeOrder.orderCode || activeOrder._id.slice(-6)} • {activeOrder.gameCode}
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-zinc-400">Tiến độ</span>
                    <span className="font-mono font-bold text-cyan-400">{activeOrder.progressPercent}%</span>
                  </div>
                  <div className="w-full h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-cyan-500 to-emerald-400 rounded-full transition-all"
                      style={{ width: `${Math.min(100, activeOrder.progressPercent)}%` }}
                    />
                  </div>
                </div>
              </>
            ) : (
              <div className="text-xs text-emerald-400 font-semibold">Đang rảnh — sẵn sàng nhận đơn</div>
            )}
          </div>

          {/* Queued Order */}
          <div className="bg-zinc-950/70 border border-zinc-800/80 rounded-xl p-3.5 space-y-2">
            <div className="flex items-center justify-between text-[11px] text-zinc-400 font-semibold uppercase">
              <span>Đơn chờ kế tiếp</span>
              <Clock size={13} className="text-amber-400 shrink-0" />
            </div>
            {queuedOrder ? (
              <>
                <div className="text-sm font-bold text-white truncate">
                  {queuedOrder.orderCode || queuedOrder._id.slice(-6)} • {queuedOrder.gameCode}
                </div>
                <div className="text-xs text-amber-300 font-mono font-bold">
                  {queuedOrder.totalAmount.toLocaleString('vi-VN')} đ
                </div>
              </>
            ) : (
              <div className="text-xs text-zinc-500">
                Trống (mở khóa khi đơn hiện tại ≥ {config.queueProgressThresholdPercent}%)
              </div>
            )}
          </div>

          {/* KPI Bonus */}
          <div className="bg-zinc-950/70 border border-zinc-800/80 rounded-xl p-3.5 space-y-2">
            <div className="flex items-center justify-between text-[11px] text-zinc-400 font-semibold uppercase">
              <span>KPI Thưởng ({kpi.windowDays} ngày)</span>
              <Award size={13} className="text-emerald-400 shrink-0" />
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-lg font-black text-emerald-400 font-mono">
                {kpi.bonusPercent}% thưởng
              </span>
              <span className="text-xs text-zinc-400 font-mono whitespace-nowrap">
                Từ chối: {kpi.rejectionRatePercent}%
              </span>
            </div>
            <div className="text-[11px] text-zinc-500">
              {kpi.penaltyApplied
                ? `${kpi.rejectedCount}/${kpi.totalCountedOrders} đơn từ chối`
                : `Chưa áp phạt (${kpi.totalCountedOrders}/${config.kpiMinOrders} đơn)`}
            </div>
          </div>
        </div>
      </div>

      {/* Popup Đơn Mới Có Đếm Ngược 2 Phút + Âm Thanh */}
      {pendingOffer &&
        typeof document !== 'undefined' &&
        createPortal(
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
            <div className="w-full max-w-md bg-[#11131A] border border-cyan-500/40 rounded-2xl p-5 shadow-2xl space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
                    <Volume2 size={20} />
                  </div>
                  <div>
                    <h3 className="text-base font-extrabold text-white">Đơn Hàng Mới Nổ!</h3>
                    <p className="text-xs text-zinc-400">
                      Hết giờ hệ thống tự xác nhận nhận đơn
                    </p>
                  </div>
                </div>
                <div className="px-3 py-1.5 rounded-xl bg-amber-500/15 border border-amber-500/35 text-amber-300 font-mono font-black text-sm whitespace-nowrap">
                  {Math.floor(secondsLeft / 60)}:{String(secondsLeft % 60).padStart(2, '0')}
                </div>
              </div>

              <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-3.5 space-y-1.5 text-sm">
                <div className="flex justify-between">
                  <span className="text-zinc-400">Mã đơn:</span>
                  <span className="font-mono font-bold text-white">
                    {pendingOffer.orderCode || pendingOffer._id.slice(-6)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-400">Tựa game:</span>
                  <span className="font-bold text-cyan-400">{pendingOffer.gameCode}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-400">Vị trí nhận:</span>
                  <span className="font-bold text-white">
                    {pendingOffer.dispatchSlot === 'QUEUED' ? 'Đơn chờ kế tiếp' : 'Làm ngay'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-400">Giá trị đơn:</span>
                  <span className="font-mono font-black text-emerald-400">
                    {pendingOffer.totalAmount.toLocaleString('vi-VN')} đ
                  </span>
                </div>
              </div>

              <input
                type="text"
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="Lý do từ chối (nếu từ chối, Admin sẽ duyệt miễn phạt nếu chính đáng)"
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2.5 text-base sm:text-xs text-white placeholder-zinc-500 outline-none focus:border-cyan-500"
              />

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => handleRespondOffer('REJECT')}
                  disabled={responding}
                  className="py-2.5 px-3 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/35 text-rose-300 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <XCircle size={15} />
                  <span>Từ chối</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleRespondOffer('ACCEPT')}
                  disabled={responding}
                  className="py-2.5 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {responding ? <Loader2 size={15} className="animate-spin" /> : <CheckCircle2 size={15} />}
                  <span>Nhận đơn ngay</span>
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
