'use client';

import { useState } from 'react';
import { ArrowUp, ShieldCheck, RefreshCw, Loader2, CheckCircle2 } from 'lucide-react';
import { motion } from 'framer-motion';
import { toast } from 'sonner';

interface LevelingOrderViewProps {
  order: any;
  isBooster?: boolean;
}

export default function LevelingOrderView({ order, isBooster = false }: LevelingOrderViewProps) {
  const details = order?.details || {};
  const gameCode = String(
    order?.snapshot?.gameCode || details?.game || details?.gameCode || 'LOL'
  ).toUpperCase();
  const isValorant = gameCode.includes('VAL');
  const isRiotGame = ['LOL', 'LEAGUE', 'VALORANT', 'VAL', 'TFT'].some((c) => gameCode.includes(c));

  const startLevel = Math.max(1, parseInt(details.current_level || '1', 10) || 1);
  const endLevel = Math.max(startLevel + 1, parseInt(details.desired_level || details.target_level || (isValorant ? '20' : '30'), 10) || (isValorant ? 20 : 30));
  const totalLevelsToGain = Math.max(1, endLevel - startLevel);

  const initialProgress = parseInt(details.current_level_progress || details.current_level || String(startLevel), 10) || startLevel;
  const [liveLevel, setLiveLevel] = useState<number>(initialProgress);
  const [isSyncing, setIsSyncing] = useState(false);

  const currentProgressLevel = Math.max(startLevel, liveLevel);
  const levelsGained = Math.max(0, currentProgressLevel - startLevel);
  const progressPercent = Math.min(100, Math.round((levelsGained / totalLevelsToGain) * 100));
  const isTargetReached = currentProgressLevel >= endLevel;

  const ingameName = String(details.ingame_name || '').trim();

  const handleSyncLevelFromRiot = async () => {
    if (!ingameName) {
      toast.error('Đơn hàng chưa có tên Ingame Riot (Tên#Tag) để đồng bộ cấp độ!');
      return;
    }

    setIsSyncing(true);
    try {
      const res = await fetch('/api/games/player', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          game: gameCode,
          server: details.server || (isValorant ? 'ap' : 'VN'),
          name: ingameName,
          queueType: 'ALL',
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        toast.error(data?.message || 'Không thể lấy thông tin cấp độ từ Riot API');
        return;
      }

      const fetchedLevel = Number(data.accountLevel);
      if (!Number.isFinite(fetchedLevel) || fetchedLevel < 1) {
        toast.warning('Riot API chưa trả về cấp độ tài khoản. Vui lòng thử lại sau!');
        return;
      }

      setLiveLevel(fetchedLevel);

      // Lưu tiến độ cấp độ vào đơn hàng
      if (order?._id) {
        await fetch(`/api/orders/${order._id}/details`, {
          method: 'PATCH',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            current_level_progress: fetchedLevel,
          }),
        }).catch(() => {});
      }

      const gained = Math.max(0, fetchedLevel - startLevel);
      toast.success(
        `Đã đồng bộ từ Riot API: ${ingameName} hiện đạt Level ${fetchedLevel} (+${gained}/${totalLevelsToGain} cấp)!`
      );
    } catch {
      toast.error('Lỗi kết nối khi đồng bộ Level từ Riot API');
    } finally {
      setIsSyncing(false);
    }
  };

  return (
    <div className="space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Main Progress Card */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 sm:p-6 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-36 h-36 bg-emerald-500/8 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 pointer-events-none" />

        <div className="relative z-10">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
            <h3 className="text-base sm:text-lg font-extrabold text-white flex items-center gap-2">
              <ArrowUp className="w-5 h-5 text-emerald-400" />
              <span>Tiến độ Cày Cấp Độ</span>
            </h3>

            {isRiotGame && ingameName && (
              <button
                type="button"
                onClick={handleSyncLevelFromRiot}
                disabled={isSyncing}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 border border-cyan-500/35 text-xs font-bold transition-all active:scale-95 disabled:opacity-50 cursor-pointer self-start sm:self-auto"
              >
                {isSyncing ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Đang đồng bộ Riot...</span>
                  </>
                ) : (
                  <>
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Đồng bộ Level từ Riot</span>
                  </>
                )}
              </button>
            )}
          </div>

          {/* Progress Bar */}
          <div className="relative h-3.5 bg-zinc-950 rounded-full overflow-hidden mb-2 border border-white/5">
            <motion.div
              className="absolute top-0 left-0 h-full bg-gradient-to-r from-blue-500 via-cyan-400 to-emerald-400 rounded-full"
              initial={{ width: 0 }}
              animate={{ width: `${progressPercent}%` }}
              transition={{ duration: 0.7, ease: 'easeOut' }}
            />
          </div>
          <div className="flex justify-between text-xs sm:text-sm font-medium mb-5">
            <span className="text-zinc-400">
              Đã cày:{' '}
              <span className="text-white font-bold font-mono">
                {levelsGained} / {totalLevelsToGain} Cấp
              </span>
            </span>
            <span className="text-emerald-400 font-extrabold font-mono">{progressPercent}%</span>
          </div>

          {/* 3 Cards: Bắt đầu -> Hiện tại -> Mục tiêu */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="bg-zinc-950/70 px-4 py-3 rounded-xl border border-zinc-800 flex sm:flex-col justify-between items-center sm:justify-center sm:text-center">
              <span className="text-[10.5px] text-zinc-500 uppercase font-bold tracking-wider">
                Bắt đầu
              </span>
              <span className="text-lg sm:text-2xl font-extrabold font-mono text-zinc-200 sm:mt-1">
                Lv. {startLevel}
              </span>
            </div>

            <div className="bg-zinc-950/70 px-4 py-3 rounded-xl border border-cyan-500/30 flex sm:flex-col justify-between items-center sm:justify-center sm:text-center relative">
              <span className="text-[10.5px] text-cyan-400 uppercase font-bold tracking-wider">
                Hiện tại
              </span>
              <div className="flex items-center gap-1.5 sm:mt-1">
                <span className="text-lg sm:text-2xl font-black font-mono text-cyan-300">
                  Lv. {currentProgressLevel}
                </span>
                {levelsGained > 0 && (
                  <span className="text-[10px] font-bold font-mono px-1.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                    +{levelsGained}
                  </span>
                )}
              </div>
            </div>

            <div className="bg-zinc-950/70 px-4 py-3 rounded-xl border border-emerald-500/25 flex sm:flex-col justify-between items-center sm:justify-center sm:text-center">
              <span className="text-[10.5px] text-emerald-400 uppercase font-bold tracking-wider">
                Mục tiêu
              </span>
              <span className="text-lg sm:text-2xl font-black font-mono text-emerald-400 sm:mt-1">
                Lv. {endLevel}
              </span>
            </div>
          </div>

          {isTargetReached && (
            <div className="mt-4 p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-xs font-semibold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>
                {isBooster
                  ? `Tài khoản đã đạt Level ${currentProgressLevel} (đủ mục tiêu Lv. ${endLevel}) — Bạn có thể bấm "Báo cáo hoàn thành" ngay!`
                  : `Tài khoản đã đạt Level ${currentProgressLevel} — Hoàn thành mục tiêu Cày Cấp Độ!`}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Commitment Badge */}
      <div className="flex items-start gap-3 p-4 rounded-xl bg-emerald-950/20 border border-emerald-500/20 text-emerald-200/90">
        <ShieldCheck className="w-5 h-5 shrink-0 text-emerald-400 mt-0.5" />
        <p className="text-xs sm:text-sm leading-relaxed">
          Dịch vụ Cày Cấp Độ đảm bảo tài khoản của bạn đạt cấp độ mong muốn trong thời gian nhanh nhất (cày tay 100%, giữ trọn phần thưởng lên cấp). Bấm{' '}
          <strong className="text-white">&quot;Đồng bộ Level từ Riot&quot;</strong> bất kỳ lúc nào để cập nhật cấp độ thực tế trực tiếp từ máy chủ Riot.
        </p>
      </div>
    </div>
  );
}
