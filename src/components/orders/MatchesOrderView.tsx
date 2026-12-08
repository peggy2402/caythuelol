'use client';

import { useMemo } from 'react';
import {
  CheckCircle2,
  XCircle,
  Gamepad2,
  ShieldCheck,
  Swords,
  Clock,
  Trophy,
} from 'lucide-react';
import { motion } from 'framer-motion';

interface MatchesOrderViewProps {
  order: any;
  isBooster?: boolean;
}

export default function MatchesOrderView({ order, isBooster = false }: MatchesOrderViewProps) {
  const { details, match_history } = order || {};
  const gameCode = String(
    order?.snapshot?.gameCode || details?.game || details?.gameCode || order?.game || 'LOL'
  ).toUpperCase();
  const isAov = ['AOV', 'LIENQUAN', 'LQM', 'ARENA_OF_VALOR'].some((c) => gameCode.includes(c));
  const isValorant = gameCode.includes('VAL');

  const targetWins = Math.max(
    1,
    Number(details?.match_count || details?.matches || details?.num_games || details?.steps_count || 1)
  );
  const queueType = String(details?.queue_type || details?.queueType || 'SOLO_DUO').toUpperCase();
  const modeCardTitle = isAov || isValorant ? 'Chế độ chơi' : 'Loại hàng chờ';
  const queueLabel = isAov
    ? 'Đấu Xếp Hạng'
    : isValorant
      ? 'Competitive'
      : queueType === 'FLEX'
        ? 'Linh Hoạt'
        : 'Đơn / Đôi';

  const stats = useMemo(() => {
    const matches = Array.isArray(match_history) ? match_history : [];
    const winMatches = matches.filter((m: any) => m.result === 'WIN');
    const wins = winMatches.length;
    const losses = matches.filter((m: any) => m.result === 'LOSS').length;
    const played = matches.length;
    const remainingWins = Math.max(0, targetWins - wins);
    const percent = Math.min(100, Math.round((wins / targetWins) * 100));
    return { matches, winMatches, wins, losses, played, remainingWins, percent };
  }, [match_history, targetWins]);

  const isTargetReached = stats.wins >= targetWins;

  return (
    <div className="space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Main Progress Card */}
      <div className="bg-zinc-900/90 border border-zinc-800 rounded-2xl p-4 sm:p-6 relative overflow-hidden">
        <div className="absolute -top-12 -right-12 w-44 h-44 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-5 relative z-10">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0 mt-0.5">
              <Trophy className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base sm:text-lg font-extrabold text-white tracking-tight leading-snug">
                Tiến độ Cày Theo Số Trận Thắng
              </h3>
              <p className="text-xs text-zinc-400 mt-0.5 leading-relaxed">
                Cam kết hoàn thành đủ số trận Thắng · Đánh bù miễn phí nếu phát sinh trận thua
              </p>
            </div>
          </div>

          <div className="flex flex-wrap sm:flex-nowrap items-center gap-1.5 shrink-0">
            <span
              className={`px-3 py-1 rounded-full text-xs font-extrabold border tabular-nums whitespace-nowrap ${
                isTargetReached
                  ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                  : 'bg-blue-500/15 text-blue-400 border-blue-500/30'
              }`}
            >
              {stats.wins}/{targetWins} thắng
            </span>
            <span className="px-2.5 py-1 bg-zinc-800/80 text-zinc-300 border border-white/10 rounded-full text-xs font-bold tabular-nums whitespace-nowrap">
              Đã đấu: {stats.played}
            </span>
            {stats.losses > 0 && (
              <span className="px-2.5 py-1 bg-rose-500/10 text-rose-400 border border-rose-500/20 rounded-full text-xs font-bold tabular-nums whitespace-nowrap">
                Bù: {stats.losses}
              </span>
            )}
          </div>
        </div>

        {/* Progress Bar (tính theo số trận Thắng) */}
        <div className="mb-5 relative z-10">
          <div className="flex items-center justify-between text-xs mb-2">
            <span className="text-zinc-400 font-medium">
              {isTargetReached
                ? `Đã đạt đủ ${targetWins} trận thắng theo cam kết`
                : `Còn thiếu ${stats.remainingWins} trận thắng nữa để hoàn thành`}
            </span>
            <span className="font-mono font-bold text-emerald-400 tabular-nums">{stats.percent}%</span>
          </div>
          <div className="h-2.5 w-full bg-zinc-950 rounded-full overflow-hidden border border-white/5">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${stats.percent}%` }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              className={`h-full rounded-full ${
                isTargetReached
                  ? 'bg-gradient-to-r from-emerald-500 to-teal-400'
                  : 'bg-gradient-to-r from-blue-600 to-emerald-400'
              }`}
            />
          </div>
        </div>

        {/* Visual Win Slots — Tối đa 5 cột/hàng để mỗi ô rộng rãi, căn giữa tuyệt đối không rớt chữ */}
        <div className="grid grid-cols-2 xs:grid-cols-3 sm:grid-cols-5 gap-2.5 mb-5 relative z-10">
          {Array.from({ length: targetWins }).map((_, idx) => {
            const winMatch = stats.winMatches[idx];
            if (winMatch) {
              return (
                <motion.div
                  key={winMatch._id || idx}
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ delay: Math.min(idx * 0.03, 0.3) }}
                  title={`Trận thắng #${idx + 1}: Đã hoàn thành`}
                  className="py-2.5 px-2 rounded-xl flex flex-col items-center justify-center gap-1.5 border bg-emerald-500/12 border-emerald-500/35 text-emerald-400 shadow-sm shadow-emerald-500/5 text-center"
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span className="text-[11px] font-bold leading-none whitespace-nowrap">
                    Thắng #{idx + 1}
                  </span>
                </motion.div>
              );
            }

            return (
              <div
                key={`empty-${idx}`}
                className="py-2.5 px-2 rounded-xl flex flex-col items-center justify-center gap-1.5 border border-dashed border-zinc-800 bg-zinc-950/60 text-zinc-500 text-center"
                title={`Trận thắng #${idx + 1}: Đang chờ hoàn thành`}
              >
                <span className="text-xs font-extrabold text-zinc-400 leading-none font-mono">
                  #{idx + 1}
                </span>
                <span className="text-[11px] font-medium leading-none whitespace-nowrap">
                  Chờ thắng
                </span>
              </div>
            );
          })}
        </div>

        {/* Summary Info Bar — Hiển thị đầy đủ text, tuyệt đối không bị cắt "..." */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3 relative z-10">
          <div className="bg-zinc-950/75 px-3.5 py-3 rounded-xl border border-white/5 flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 shrink-0">
              <Gamepad2 className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-[10px] text-zinc-500 uppercase font-bold tracking-wider">
                Mục tiêu đặt cày
              </div>
              <div className="text-sm font-extrabold text-white leading-snug mt-0.5">
                {targetWins} trận thắng
              </div>
            </div>
          </div>

          <div className="bg-zinc-950/75 px-3.5 py-3 rounded-xl border border-white/5 flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 shrink-0">
              <Swords className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-[10px] text-zinc-500 uppercase font-bold tracking-wider">
                {modeCardTitle}
              </div>
              <div className="text-sm font-extrabold text-zinc-100 leading-snug mt-0.5">
                {queueLabel}
              </div>
            </div>
          </div>

          <div className="bg-zinc-950/75 px-3.5 py-3 rounded-xl border border-white/5 flex items-center gap-3 min-w-0">
            <div
              className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 ${
                isTargetReached
                  ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                  : 'bg-blue-500/10 border-blue-500/20 text-blue-400'
              }`}
            >
              {isTargetReached ? <ShieldCheck className="w-4 h-4" /> : <Clock className="w-4 h-4" />}
            </div>
            <div className="min-w-0">
              <div className="text-[10px] text-zinc-500 uppercase font-bold tracking-wider">
                Tiến độ hiện tại
              </div>
              <div
                className={`text-sm font-extrabold leading-snug mt-0.5 ${
                  isTargetReached ? 'text-emerald-400' : 'text-blue-400'
                }`}
              >
                {isTargetReached ? 'Đã đủ mục tiêu' : `Còn ${stats.remainingWins} trận`}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Reassuring Guarantee Banner (Tailored for Customer & Booster) */}
      <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 flex items-start gap-3">
        <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
        <div className="text-xs leading-relaxed space-y-1">
          <div className="font-bold text-emerald-300 text-sm">
            Cam kết gói Cày Theo Số Trận Thắng — Đánh bù miễn phí nếu thua
          </div>
          {isBooster ? (
            <p className="text-zinc-300">
              Tiến độ đơn hàng được tính theo đúng{' '}
              <strong className="text-white">{targetWins} trận Thắng</strong> ({stats.wins}/{targetWins} trận thắng).
              Trường hợp phát sinh trận thua, vui lòng chủ động đánh bù để hoàn thành đủ{' '}
              <strong className="text-emerald-300">{targetWins} trận Thắng</strong> cho khách hàng.
            </p>
          ) : (
            <p className="text-zinc-300">
              Booster cam kết hoàn thành đủ đúng{' '}
              <strong className="text-white">{targetWins} trận Thắng</strong> theo gói bạn đã chọn —
              chỉ những trận Thắng mới được tính vào tiến độ. Nếu có trận thua, Booster sẽ{' '}
              <strong className="text-emerald-300">chủ động đánh bù miễn phí</strong> cho đến khi đủ{' '}
              {targetWins} trận Thắng, hoàn toàn không phát sinh thêm chi phí.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
