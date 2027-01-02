'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Users, Crown, Zap, Star, Search, Shuffle, Clock, Sparkles, BellRing, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import UserBadge from '@/components/UserBadge';
import { getBoosterConciseScheduleText } from '@/lib/booster-helpers';
import { socket } from '@/lib/socket';

interface BoosterSelectionSectionProps {
  assignedBooster: any;
  isManualSelectBooster: boolean;
  setIsManualSelectBooster: (val: boolean) => void;
  boosterList: any[];
  setAssignedBooster: (b: any) => void;
  setAppliedCoupon: (c: any) => void;
  setCouponCode: (code: string) => void;
  setIsBoosterModalOpen: (open: boolean) => void;
  handleRandomRerollBooster: () => void;
  boosterMultiplier: number;
}

function BoosterRadarScanner() {
  return (
    <div className="p-6 rounded-2xl border border-cyan-500/40 bg-zinc-950/90 shadow-2xl flex flex-col items-center justify-center min-h-[148px] relative overflow-hidden animate-in fade-in duration-200">
      {/* Background Radar Grid */}
      <div className="absolute inset-0 bg-[radial-gradient(#06b6d4_1px,transparent_1px)] [background-size:16px_16px] opacity-15" />

      {/* Tactical Radar Display */}
      <div className="relative w-20 h-20 mb-3 flex items-center justify-center">
        {/* Radar Pulse Rings */}
        <div className="absolute inset-0 rounded-full border border-cyan-500/30 animate-ping opacity-30" />
        <div className="absolute inset-1 rounded-full border border-cyan-500/30" />
        <div className="absolute inset-4 rounded-full border border-cyan-500/40" />

        {/* Crosshairs */}
        <div className="absolute inset-x-0 top-1/2 h-px bg-cyan-500/30 -translate-y-1/2" />
        <div className="absolute inset-y-0 left-1/2 w-px bg-cyan-500/30 -translate-x-1/2" />

        {/* Rotating Radar Beam Sweep */}
        <div
          className="absolute inset-0 rounded-full animate-spin"
          style={{
            background:
              'conic-gradient(from 0deg, transparent 0deg, transparent 270deg, rgba(6, 182, 212, 0.45) 360deg)',
            animationDuration: '1s',
            animationTimingFunction: 'linear',
            animationIterationCount: 'infinite',
          }}
        />

        {/* Radar blip targets */}
        <div className="absolute top-2.5 right-3.5 w-2 h-2 rounded-full bg-cyan-400 animate-pulse shadow-[0_0_8px_#22d3ee]" />
        <div className="absolute bottom-3 left-3 w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping shadow-[0_0_8px_#34d399]" />

        {/* Radar Center Beacon */}
        <div className="w-2.5 h-2.5 rounded-full bg-cyan-400 shadow-[0_0_10px_#22d3ee] z-10" />
      </div>

      {/* Radar Text */}
      <div className="text-center relative z-10 space-y-1">
        <div className="text-xs sm:text-sm font-extrabold text-white flex items-center justify-center gap-2">
          <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
          <span>Đang quét radar Booster trực tuyến...</span>
        </div>
        <p className="text-[11px] text-zinc-400 font-mono">
          Phân tích SLA • Tỷ lệ thắng • Lịch làm việc phù hợp
        </p>
      </div>
    </div>
  );
}

export function BoosterSelectionSection({
  assignedBooster,
  isManualSelectBooster,
  setIsManualSelectBooster,
  boosterList,
  setAssignedBooster,
  setAppliedCoupon,
  setCouponCode,
  setIsBoosterModalOpen,
  handleRandomRerollBooster,
  boosterMultiplier,
}: BoosterSelectionSectionProps) {
  const params = useParams<{ game?: string; service?: string }>();
  const [isRadarScanning, setIsRadarScanning] = useState(false);
  const [liveOnlineMap, setLiveOnlineMap] = useState<Record<string, boolean>>({});
  const [isPinging, setIsPinging] = useState(false);
  const [pingCooldownMap, setPingCooldownMap] = useState<Record<string, number>>({});
  const [pingRemainingMap, setPingRemainingMap] = useState<Record<string, number>>({});

  const selectedBoosterId = String(assignedBooster?.user?._id || '').trim();

  // Đồng bộ trạng thái Chưa sẵn sàng <-> Đã sẵn sàng realtime qua Socket.io trên mọi game/dịch vụ
  useEffect(() => {
    if (!socket.connected) {
      socket.connect();
    }

    const handleUserStatus = (payload: { userId?: string; status?: string }) => {
      const uid = String(payload?.userId || '').trim();
      if (!uid) return;
      setLiveOnlineMap((prev) => ({
        ...prev,
        [uid]: payload.status === 'online',
      }));
    };

    const querySelected = () => {
      if (selectedBoosterId) {
        socket.emit('check_online', selectedBoosterId);
      }
    };

    socket.on('user_status', handleUserStatus);
    socket.on('connect', querySelected);
    querySelected();

    return () => {
      socket.off('user_status', handleUserStatus);
      socket.off('connect', querySelected);
    };
  }, [selectedBoosterId]);

  // Đếm ngược cooldown 30 giây giữa các lần Ping Booster
  useEffect(() => {
    const activeEntries = Object.entries(pingCooldownMap).filter(([, sec]) => sec > 0);
    if (activeEntries.length === 0) return;

    const timer = setInterval(() => {
      setPingCooldownMap((prev) => {
        const next: Record<string, number> = {};
        let changed = false;
        for (const [k, v] of Object.entries(prev)) {
          if (v > 1) {
            next[k] = v - 1;
            changed = true;
          } else if (v === 1) {
            changed = true;
          }
        }
        return changed ? next : prev;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [pingCooldownMap]);

  const isSelectedBoosterOnline = selectedBoosterId
    ? selectedBoosterId in liveOnlineMap
      ? liveOnlineMap[selectedBoosterId]
      : assignedBooster?.user?.isOnline === true
    : false;

  const currentCooldown = selectedBoosterId ? pingCooldownMap[selectedBoosterId] || 0 : 0;
  const currentRemaining = selectedBoosterId
    ? selectedBoosterId in pingRemainingMap
      ? pingRemainingMap[selectedBoosterId]
      : 10
    : 10;

  const handlePingBooster = async () => {
    if (!selectedBoosterId || isPinging || currentCooldown > 0 || currentRemaining <= 0) return;
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    if (!token) {
      toast.error('Vui lòng đăng nhập để gửi Ping gọi Booster qua Email');
      return;
    }

    setIsPinging(true);
    try {
      const res = await fetch(`/api/boosters/${selectedBoosterId}/ping`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          gameCode: params?.game || 'LOL',
          serviceType: params?.service || 'rank-boost',
        }),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        if (typeof data?.retryAfterSeconds === 'number' && data.retryAfterSeconds > 0) {
          setPingCooldownMap((prev) => ({
            ...prev,
            [selectedBoosterId]: data.retryAfterSeconds,
          }));
        }
        if (typeof data?.remainingPings === 'number') {
          setPingRemainingMap((prev) => ({
            ...prev,
            [selectedBoosterId]: data.remainingPings,
          }));
        }
        toast.error(data?.message || 'Không thể gửi ping lúc này, vui lòng thử lại');
        return;
      }

      if (data?.alreadyOnline) {
        setLiveOnlineMap((prev) => ({ ...prev, [selectedBoosterId]: true }));
        toast.success(data?.message || 'Booster hiện đang trực tuyến và Đã sẵn sàng!');
        return;
      }

      const nextCooldown = Number(data?.cooldownSeconds || 30);
      setPingCooldownMap((prev) => ({ ...prev, [selectedBoosterId]: nextCooldown }));
      if (typeof data?.remainingPings === 'number') {
        setPingRemainingMap((prev) => ({
          ...prev,
          [selectedBoosterId]: data.remainingPings,
        }));
      }
      toast.success(data?.message || 'Đã gửi Ping tới Booster qua Email & Thông báo!');
    } catch {
      toast.error('Lỗi kết nối khi gửi Ping tới Booster');
    } finally {
      setIsPinging(false);
    }
  };

  const handleRerollWithRadar = () => {
    if (isRadarScanning) return;
    setIsRadarScanning(true);
    setTimeout(() => {
      handleRandomRerollBooster();
      setIsRadarScanning(false);
    }, 700);
  };

  const avatarUrl =
    assignedBooster?.user?.profile?.avatar ||
    assignedBooster?.user?.avatar ||
    assignedBooster?.boosterData?.avatar ||
    assignedBooster?.booster?.avatar ||
    assignedBooster?.avatar ||
    '';

  const displayName =
    assignedBooster?.boosterData?.displayName ||
    assignedBooster?.booster?.displayName ||
    assignedBooster?.user?.displayName ||
    assignedBooster?.user?.username ||
    'Booster';

  const username =
    assignedBooster?.user?.username ||
    assignedBooster?.boosterData?.username ||
    assignedBooster?.booster?.username ||
    '';

  const rating =
    assignedBooster?.boosterData?.rating ||
    assignedBooster?.booster?.rating ||
    assignedBooster?.user?.rating ||
    assignedBooster?.user?.booster_info?.rating ||
    5.0;

  const completedCount =
    assignedBooster?.boosterData?.completedOrders ||
    assignedBooster?.boosterData?.completed_orders ||
    assignedBooster?.booster?.completed_orders ||
    assignedBooster?.user?.completedOrders ||
    assignedBooster?.user?.booster_info?.completed_orders ||
    0;

  return (
    <div className="bg-zinc-900/60 border border-white/10 rounded-2xl sm:rounded-3xl p-3.5 sm:p-6 shadow-xl backdrop-blur-md space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0 flex-1">
          <h3 className="text-sm sm:text-base font-extrabold text-white flex items-center gap-2">
            <Users className="text-blue-400 w-4 h-4 shrink-0" />
            <span>Lựa Chọn Booster</span>
          </h3>
          <p className="text-xs text-zinc-400 mt-0.5">
            Chọn ghép nhanh tự động hoặc chỉ định Booster bạn tin tưởng
          </p>
        </div>
        {assignedBooster && (
          <span
            className={`text-[11px] font-bold px-2.5 py-1 rounded-full flex items-center gap-1 whitespace-nowrap shrink-0 ${
              isManualSelectBooster
                ? 'bg-purple-500/10 border border-purple-500/20 text-purple-400'
                : 'bg-blue-500/10 border border-blue-500/20 text-blue-400'
            }`}
          >
            {isManualSelectBooster ? <Crown size={12} className="shrink-0" /> : <Zap size={12} className="shrink-0" />}
            <span>{isManualSelectBooster ? 'Đang chỉ định' : 'Ghép nhanh'}</span>
          </span>
        )}
      </div>

      {/* 2 Lựa chọn: Ghép nhanh vs Chỉ định */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => {
            setIsManualSelectBooster(false);
            if (boosterList.length > 0) {
              const currentId = assignedBooster?.user?._id || assignedBooster?._id;
              const onlinePool = boosterList.filter((b) => b.isOnline && b._id !== currentId);
              const others = boosterList.filter((b) => b._id !== currentId);
              const pool = onlinePool.length > 0 ? onlinePool : others.length > 0 ? others : boosterList;
              const randomIndex = Math.floor(Math.random() * pool.length);
              const picked = pool[randomIndex];
              const nextBoosterData = picked.boosterProfile || picked.booster_info || picked;
              setAssignedBooster({
                user: picked,
                boosterData: nextBoosterData,
              });
              setAppliedCoupon((prev: any) => {
                if (!prev?.isBooster) return prev;
                const nextCoupon = nextBoosterData?.service_settings?.coupon;
                const currentCode = String(prev?.code || '').toUpperCase();
                if (nextCoupon?.isActive && String(nextCoupon?.code || '').toUpperCase() === currentCode) {
                  return prev;
                }
                setCouponCode('');
                return null;
              });
              toast.info(`Hệ thống ghép tự động Booster: @${picked.username}`);
            }
          }}
          className={`p-3.5 rounded-2xl border text-left transition-all relative ${
            !isManualSelectBooster
              ? 'bg-blue-600/10 border-blue-500/80 shadow-[0_0_20px_rgba(59,130,246,0.15)] ring-1 ring-blue-500/50'
              : 'bg-zinc-950/60 border-zinc-800 hover:border-zinc-700'
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <div className="w-8 h-8 rounded-xl bg-blue-500/20 text-blue-400 border border-blue-500/30 flex items-center justify-center">
              <Zap size={16} />
            </div>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20">
              Khuyên dùng
            </span>
          </div>
          <div className="font-bold text-white text-xs sm:text-sm">Ghép Nhanh Tự Động</div>
          <div className="text-[11px] text-zinc-400 mt-1 leading-relaxed">
            Hệ thống tự động ghép ngẫu nhiên Booster đủ điều kiện với mức giá minh bạch.
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            setIsManualSelectBooster(true);
            setIsBoosterModalOpen(true);
            if (!assignedBooster && boosterList.length > 0) {
              const first = boosterList[0];
              setAssignedBooster({
                user: first,
                boosterData: first.boosterProfile || first.booster_info || first,
              });
            }
          }}
          className={`p-3.5 rounded-2xl border text-left transition-all relative ${
            isManualSelectBooster
              ? 'bg-purple-600/10 border-purple-500/80 shadow-[0_0_20px_rgba(168,85,247,0.15)] ring-1 ring-purple-500/50'
              : 'bg-zinc-950/60 border-zinc-800 hover:border-zinc-700'
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <div className="w-8 h-8 rounded-xl bg-purple-500/20 text-purple-400 border border-purple-500/30 flex items-center justify-center">
              <Crown size={16} />
            </div>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-500/10 text-purple-400 border border-purple-500/20">
              Theo yêu cầu
            </span>
          </div>
          <div className="font-bold text-white text-xs sm:text-sm">Chỉ Định Booster</div>
          <div className="text-[11px] text-zinc-400 mt-1 leading-relaxed">
            Tùy chọn Booster cụ thể bạn yêu thích, xem đánh giá và áp dụng ưu đãi riêng.
          </div>
        </button>
      </div>

      {/* Card Booster Đang Chọn / Được Ghép (Model Ảnh 2) */}
      {assignedBooster ? (
        isRadarScanning ? (
          <BoosterRadarScanner />
        ) : (
          <div
            className={`p-3.5 sm:p-5 rounded-2xl border space-y-3.5 relative overflow-visible transition-all duration-300 animate-in fade-in zoom-in-95 ${
              isManualSelectBooster
                ? 'bg-purple-950/20 border-purple-500/40 shadow-[0_0_20px_rgba(168,85,247,0.12)]'
                : 'bg-zinc-950/80 border-zinc-800 shadow-xl'
            }`}
          >
            {/* Top row: Avatar + Info + Actions */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
              {/* Left: Avatar + Info */}
              <div className="flex items-center gap-3.5 min-w-0">
                {/* Avatar with realtime readiness border */}
                <div className="relative shrink-0">
                  {isSelectedBoosterOnline && (
                    <>
                      <div className="absolute -inset-1 rounded-full bg-emerald-500/25 animate-pulse blur-sm" />
                      <div className="absolute -inset-0.5 rounded-full border-2 border-emerald-400 animate-pulse" />
                    </>
                  )}
                  <div
                    className={`relative w-12 h-12 rounded-full overflow-hidden border-2 flex items-center justify-center text-white font-bold text-base bg-zinc-900 ${
                      isSelectedBoosterOnline
                        ? 'border-emerald-400 shadow-[0_0_12px_rgba(52,211,153,0.5)]'
                        : 'border-amber-500/60 shadow-[0_0_10px_rgba(245,158,11,0.2)]'
                    }`}
                  >
                    {avatarUrl ? (
                      <img
                        src={avatarUrl}
                        alt={displayName}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = '/default-avatar.png';
                        }}
                      />
                    ) : (
                      (displayName || username || 'B').slice(0, 1).toUpperCase()
                    )}
                  </div>
                  {/* Status Indicator Dot */}
                  <span
                    className={`absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full border-2 border-zinc-950 ${
                      isSelectedBoosterOnline
                        ? 'bg-emerald-500 shadow-[0_0_8px_#10b981]'
                        : 'bg-amber-500 shadow-[0_0_6px_#f59e0b]'
                    }`}
                  />
                </div>

                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-extrabold text-white text-base truncate">
                      {displayName}
                    </span>
                    <UserBadge role="BOOSTER" size="sm" tooltipPosition="top" />
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border whitespace-nowrap ${
                        isSelectedBoosterOnline
                          ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35'
                          : 'bg-amber-500/15 text-amber-300 border-amber-500/35'
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          isSelectedBoosterOnline ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'
                        }`}
                      />
                      {isSelectedBoosterOnline ? 'Đã sẵn sàng' : 'Chưa sẵn sàng'}
                    </span>
                  </div>

                  <div className="flex items-center gap-x-2.5 gap-y-1 text-xs text-zinc-400 mt-1 flex-wrap">
                    <span className="font-mono text-zinc-300 whitespace-nowrap">@{username}</span>
                    <span className="flex items-center gap-0.5 text-amber-400 font-bold whitespace-nowrap">
                      <Star size={12} fill="currentColor" className="shrink-0" />
                      {rating > 0 ? rating.toFixed(1) : '5.0'}
                    </span>
                    <span className="text-zinc-300 whitespace-nowrap">{completedCount} đơn hoàn thành</span>
                    {username && (
                      <Link
                        href={`/b/${username}`}
                        target="_blank"
                        className="text-cyan-400 hover:text-cyan-300 font-semibold inline-flex items-center gap-0.5 hover:underline whitespace-nowrap"
                      >
                        <span>Xem hồ sơ</span>
                        <span className="text-xs">➔</span>
                      </Link>
                    )}
                  </div>
                </div>
              </div>

              {/* Right: Actions */}
              <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
                <button
                  type="button"
                  onClick={handleRerollWithRadar}
                  disabled={isRadarScanning}
                  className="px-3.5 py-2 rounded-xl bg-zinc-900/90 hover:bg-zinc-800 text-zinc-200 border border-zinc-700/70 text-xs font-bold transition-all flex items-center justify-center gap-1.5 shadow-sm active:scale-95 cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
                  title="Tìm và ghép Booster khác"
                >
                  <Shuffle size={13} className={isRadarScanning ? 'animate-spin text-cyan-400' : ''} />
                  <span>Đổi người khác</span>
                </button>
              </div>
            </div>

            {/* Bottom Bar: Schedule & Auto-match SLA status */}
            <div className="px-3.5 py-2 rounded-xl bg-zinc-900/50 border border-white/5 flex flex-col sm:flex-row sm:items-center justify-between text-xs text-zinc-400 gap-2">
              <div className="flex items-center gap-1.5 text-zinc-300">
                <Sparkles size={13} className="text-amber-400 shrink-0" />
                <span>
                  {isManualSelectBooster
                    ? 'Booster được chỉ định và giữ theo yêu cầu của bạn'
                    : 'Hệ thống đã tự động ghép Booster phù hợp nhất'}
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-cyan-300 font-mono text-[11px] sm:text-xs">
                <Clock size={13} className="text-cyan-400 shrink-0" />
                <span>{getBoosterConciseScheduleText(assignedBooster)}</span>
              </div>
            </div>

            {!isSelectedBoosterOnline && (
              <div className="px-3.5 py-2.5 rounded-xl bg-amber-500/10 border border-amber-500/25 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-[11.5px] text-amber-200">
                <div className="flex items-start gap-2 min-w-0">
                  <Clock size={14} className="text-amber-400 shrink-0 mt-0.5" />
                  <span>
                    Booster hiện đang <strong>Chưa sẵn sàng</strong> (ngoại tuyến). Bạn có thể <strong>Ping qua Email</strong> để gọi Booster mở web, hoặc đặt đơn (nếu sau <strong>15 phút</strong> chưa nhận sẽ tự chuyển ra Sàn việc chung).
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handlePingBooster}
                  disabled={isPinging || currentCooldown > 0 || currentRemaining <= 0}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:bg-zinc-800 disabled:text-zinc-400 text-zinc-950 font-extrabold text-xs px-3.5 py-2 transition shrink-0 min-h-[38px] cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
                >
                  {isPinging ? (
                    <Loader2 size={14} className="animate-spin shrink-0" />
                  ) : (
                    <BellRing size={14} className="shrink-0" />
                  )}
                  <span>
                    {currentRemaining <= 0
                      ? 'Hết lượt Ping (10/10)'
                      : currentCooldown > 0
                        ? `Đợi ${currentCooldown}s`
                        : `Ping Email (${currentRemaining}/10)`}
                  </span>
                </button>
              </div>
            )}
          </div>
        )
      ) : (
        <div className="p-3.5 sm:p-4 rounded-2xl bg-zinc-950/60 border border-zinc-800 flex items-center gap-3 text-xs text-zinc-400">
          <Users size={18} className="text-zinc-500 shrink-0" />
          <span>
            Chưa có Booster online cho dịch vụ này. Hệ thống sẽ áp dụng bảng giá tiêu chuẩn của sàn và đưa đơn lên bảng tin tuyển dụng.
          </span>
        </div>
      )}
    </div>
  );
}

export default BoosterSelectionSection;
