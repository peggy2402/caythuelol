'use client';

import React, { useState } from 'react';
import { Trophy, RefreshCw, Loader2, ExternalLink, Lock, Gamepad2, Zap, Copy, Check } from 'lucide-react';
import { toast } from 'sonner';
import { formatRankDisplayVi } from '@/lib/riotRanks';
import { calculateAovStarDifferencePricing } from '@/lib/aov';
import {
  getGameMeta,
  formatServiceName,
  getValorantTrackerUrl,
  getLolOpggUrl,
  getOrderGameCode,
  getRankBadgeImage,
  getValorantRankBadgeImage,
} from './orderHelpers';

interface OrderGameProgressCardProps {
  order: any;
  liveLeagueInfo: any;
  isBooster: boolean;
  ingameName: string;
  setIngameName: (name: string) => void;
  handleCheckAndSaveRank: () => void;
  isCheckingRank: boolean;
  availableLeagues: any[];
  applySelectedLeague: (league: any) => void;
}

export const OrderGameProgressCard: React.FC<OrderGameProgressCardProps> = ({
  order,
  liveLeagueInfo,
  isBooster,
  ingameName,
  setIngameName,
  handleCheckAndSaveRank,
  isCheckingRank,
  availableLeagues,
  applySelectedLeague,
}) => {
  const [copiedIngame, setCopiedIngame] = useState(false);

  const handleCopyIngame = async (value: string) => {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopiedIngame(true);
      toast.success('Đã sao chép tên Ingame');
      setTimeout(() => setCopiedIngame(false), 1800);
    } catch {
      toast.error('Không thể sao chép, vui lòng thử lại');
    }
  };
  const gameCode = getOrderGameCode(order);
  const isRiotGame = ['LOL', 'LEAGUE_OF_LEGENDS', 'VALORANT', 'VAL', 'TFT'].some((code) =>
    gameCode.includes(code)
  );
  const gameMeta = getGameMeta(gameCode);
  const serviceName = formatServiceName(order.serviceType || order.snapshot?.serviceSlug);
  const isLevelingOrder = order.serviceType === 'LEVELING' || Boolean(order.details?.is_leveling);
  const isCoachingOrder = order.serviceType === 'COACHING' || Boolean(order.details?.is_coaching);

  return (
    <div className="bg-zinc-900 border border-zinc-800 p-3 sm:p-5 rounded-xl sm:rounded-2xl animate-in fade-in duration-300 space-y-3 sm:space-y-4">
      <div className="flex items-start justify-between gap-2">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 min-w-0 flex-1">
          <div className="flex items-center gap-2 min-w-0">
            <Trophy className="w-4 h-4 text-yellow-500 shrink-0" />
            <h3 className="text-xs sm:text-sm font-bold text-zinc-300 uppercase tracking-wide leading-snug">
              {isCoachingOrder
                ? 'Hồ sơ & Lộ trình Coaching 1-1'
                : isLevelingOrder
                  ? 'Hồ sơ Game & Lộ trình Cày Cấp Độ'
                  : 'Hồ sơ Game & Lộ trình Cày Rank'}
            </h3>
          </div>
          <span
            className="px-2 py-0.5 rounded text-[10px] sm:text-[11px] font-bold uppercase border whitespace-nowrap shrink-0"
            style={{
              backgroundColor: `${gameMeta.accentColor}15`,
              color: gameMeta.accentColor,
              borderColor: `${gameMeta.accentColor}30`,
            }}
          >
            <span className="sm:hidden">{gameMeta.shortName || gameCode}</span>
            <span className="hidden sm:inline">{gameMeta.name}</span>
          </span>
        </div>

        {order.details?.ingame_name && isRiotGame && !isCoachingOrder && (
          <button
            onClick={handleCheckAndSaveRank}
            disabled={isCheckingRank}
            className="p-1.5 bg-zinc-800 hover:bg-zinc-700 rounded-lg text-zinc-400 hover:text-white transition-colors disabled:opacity-50 shrink-0 cursor-pointer"
            title={isLevelingOrder ? 'Đồng bộ Cấp độ từ Riot' : 'Làm mới Rank từ Riot'}
          >
            {isCheckingRank ? <Loader2 size={14} className="animate-spin" /> : <RefreshCw size={14} />}
          </button>
        )}
      </div>

      {/* Rank / Match / Level / Coaching Progression Display */}
      <div className="bg-zinc-950/70 p-3 sm:p-4 rounded-xl border border-zinc-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
        {isCoachingOrder ? (() => {
          const hours = Number(order.details?.hours || order.details?.steps_count || 1);
          const unit = order.details?.unit || 'Giờ';
          const modeLabel =
            order.details?.coaching_type_label ||
            order.details?.coaching_type ||
            'Kèm Trực Tiếp (Live)';
          const scheduleArr = Array.isArray(order.details?.schedule) ? order.details.schedule : [];
          const completedSessions = scheduleArr.filter((s: any) => s?.isCompleted).length;

          return (
            <>
              <div className="space-y-1.5 min-w-0">
                <span className="text-xs text-zinc-500 block">Mục tiêu Coaching 1-1:</span>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xl sm:text-2xl font-black text-white whitespace-nowrap">
                    {hours} {unit}
                  </span>
                  <span className="text-xs font-bold px-2.5 py-0.5 rounded-lg bg-sky-500/15 text-sky-300 border border-sky-500/30 whitespace-nowrap">
                    {modeLabel}
                  </span>
                </div>
                <div className="text-xs text-zinc-400 flex items-center gap-x-3 gap-y-1 flex-wrap">
                  {order.details?.discord_id && (
                    <span className="whitespace-nowrap">
                      Discord:{' '}
                      <strong className="text-indigo-300 font-mono">{order.details.discord_id}</strong>
                    </span>
                  )}
                  {scheduleArr.length > 0 && (
                    <span className="whitespace-nowrap">
                      Tiến độ buổi học:{' '}
                      <strong className="text-emerald-400 font-mono">
                        {completedSessions}/{scheduleArr.length}
                      </strong>
                    </span>
                  )}
                </div>
              </div>

              <div className="w-full sm:w-auto sm:min-w-[205px] space-y-1.5 text-xs text-zinc-400 bg-zinc-900/70 px-3.5 py-2.5 rounded-xl border border-zinc-800 shrink-0">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-zinc-500 whitespace-nowrap">Hình thức:</span>
                  <span className="text-sky-300 font-bold whitespace-nowrap">Coaching 1-1</span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-zinc-500 whitespace-nowrap">Thời lượng:</span>
                  <span className="text-white font-bold font-mono whitespace-nowrap">{hours} {unit}</span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-zinc-500 whitespace-nowrap">Mật khẩu:</span>
                  <span className="text-emerald-400 font-semibold whitespace-nowrap">Không yêu cầu</span>
                </div>
              </div>
            </>
          );
        })() : isLevelingOrder ? (() => {
          const startLv = Number(order.details?.current_level ?? order.details?.start_level ?? 1);
          const targetLv = Number(order.details?.desired_level ?? order.details?.target_level ?? 30);
          const currentLv = Math.max(startLv, Number(order.details?.current_level_progress ?? startLv));
          const totalNeeded = Math.max(1, targetLv - startLv);
          const gained = Math.max(0, currentLv - startLv);
          const percent = Math.min(100, Math.round((gained / totalNeeded) * 100));

          return (
            <>
              <div className="space-y-1.5">
                <span className="text-xs text-zinc-500 block">Mục tiêu cày cấp độ:</span>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xl sm:text-2xl font-black text-white font-mono">
                    Lv. {startLv}
                  </span>
                  <span className="text-blue-400 font-bold text-lg">&rarr;</span>
                  <span className="text-xl sm:text-2xl font-black text-emerald-400 font-mono">
                    Lv. {targetLv}
                  </span>
                  <span className="text-xs font-bold px-2.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                    +{totalNeeded} cấp
                  </span>
                </div>
                <div className="flex items-center gap-2 mt-1 flex-wrap text-xs">
                  <span className="text-zinc-400">Tiến độ thực tế:</span>
                  <span className="font-bold text-emerald-400 font-mono bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-0.5 rounded-lg inline-flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    Lv. {currentLv} / Lv. {targetLv} (+{gained}/{totalNeeded} cấp)
                  </span>
                </div>
              </div>

              <div className="text-right text-xs text-zinc-400 bg-zinc-900/60 px-3 py-2.5 rounded-lg border border-zinc-800 shrink-0">
                <div>Hiện tại: <span className="text-cyan-400 font-bold font-mono">Lv. {currentLv}</span></div>
                <div>Mục tiêu: <span className="text-emerald-400 font-bold font-mono">Lv. {targetLv}</span></div>
                <div>Hoàn thành: <span className="text-white font-bold font-mono">{percent}%</span></div>
              </div>
            </>
          );
        })() : (order.serviceType === 'MATCHES' || order.details?.is_matches) ? (() => {
          const isAovOrder = ['AOV', 'LIENQUAN', 'LQM', 'ARENA_OF_VALOR'].some((c) =>
            gameCode.includes(c)
          );
          const isValOrder = gameCode.includes('VAL');
          const targetMatchCount = Number(
            order.details?.match_count || order.details?.matches || order.details?.num_games || 1
          );
          const winCount = Array.isArray(order.match_history)
            ? order.match_history.filter((m: any) => m.result === 'WIN').length
            : 0;
          const modeBadgeLabel = isAovOrder
            ? 'Đấu Xếp Hạng (Cày Rank)'
            : isValOrder
              ? 'Competitive (Đấu Hạng)'
              : order.details?.queue_type === 'FLEX'
                ? 'Linh Hoạt (Flex)'
                : 'Đơn / Đôi';

          return (
            <div className="space-y-1.5">
              <span className="text-xs text-zinc-500 block">Mục tiêu cày số trận thắng:</span>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xl sm:text-2xl font-black text-white">
                  Cày {targetMatchCount} Trận Thắng
                </span>
                <span className="text-xs font-bold px-2.5 py-0.5 rounded bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                  {modeBadgeLabel}
                </span>
              </div>
              <div className="text-xs text-zinc-400">
                Tiến độ hiện tại:{' '}
                <span className="text-emerald-400 font-bold font-mono">{winCount}</span> /{' '}
                <span className="font-bold font-mono text-white">{targetMatchCount}</span> trận thắng
                <span className="text-zinc-500">
                  {' '}• Chỉ tính trận Thắng (nếu thua Booster đánh bù miễn phí)
                </span>
              </div>
              {isAovOrder && (
                <div className="inline-flex items-center gap-1.5 text-[11px] font-medium text-emerald-300/90 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 rounded-lg">
                  <Zap className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span>
                    Bắt buộc chơi trong <strong className="text-white">Chế độ Đấu Xếp Hạng (Cày Rank)</strong> của Liên Quân Mobile.
                  </span>
                </div>
              )}
            </div>
          );
        })() : (order.serviceType === 'PLACEMENTS' || order.details?.is_placements) ? (
          <div>
            <span className="text-xs text-zinc-500 block mb-1">Mục tiêu phân hạng:</span>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xl sm:text-2xl font-black text-white">
                {order.details?.placement_matches || order.details?.matches || 5} Trận Phân Hạng
              </span>
              <span className="text-xs font-bold px-2 py-0.5 rounded bg-amber-500/15 text-amber-400 border border-amber-500/30">
                Rank cũ: {formatRankDisplayVi(order.details?.previous_rank_label || order.details?.previous_season_rank || 'Chưa có')}
              </span>
            </div>
            <div className="text-xs text-zinc-400 mt-1">
              Tiến độ hiện tại: <span className="text-emerald-400 font-bold font-mono">{order.match_history?.length || 0}</span> / <span className="font-bold font-mono">{order.details?.placement_matches || order.details?.matches || 5}</span> trận phân hạng
            </div>
          </div>
        ) : (
          <div>
            <span className="text-xs text-zinc-500 block mb-1">Mục tiêu cày rank:</span>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xl sm:text-2xl font-black text-white">
                {formatRankDisplayVi(
                  order.snapshot?.initialState?.rankLabel ||
                  order.snapshot?.initialState?.rankId ||
                  order.details?.start_rank ||
                  order.details?.initial_rank ||
                  order.details?.current_rank ||
                  order.details?.segment_label ||
                  (order.details?.is_point_boost ? 'Cao Thủ' : 'Khởi điểm'),
                  gameCode
                )}
              </span>
              {(order.details?.desired_rank || order.details?.is_point_boost || order.snapshot?.targetState?.rankLabel) && (
                <>
                  <span className="text-blue-400 font-bold text-lg">&rarr;</span>
                  <span className="text-xl sm:text-2xl font-black text-cyan-300">
                    {order.details?.desired_rank
                      ? formatRankDisplayVi(order.details.desired_rank, gameCode)
                      : order.snapshot?.targetState?.rankLabel
                        ? formatRankDisplayVi(order.snapshot.targetState.rankLabel, gameCode)
                        : `${order.details?.segment_label || 'Cao Thủ'} (${order.details?.desired_points ?? order.details?.target_points ?? 0} ${order.details?.unit || 'LP'})`
                    }
                  </span>
                </>
              )}
            </div>

            {/* Tiến độ thực tế hiện tại */}
            <div className="flex items-center gap-2 mt-2 flex-wrap text-xs">
              <span className="text-zinc-400">Tiến độ thực tế:</span>
              <span className="font-bold text-emerald-400 font-mono bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-0.5 rounded-lg flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                {liveLeagueInfo
                  ? (['MASTER', 'GRANDMASTER', 'CHALLENGER', 'RADIANT'].includes(liveLeagueInfo.tier?.toUpperCase())
                    ? `${formatRankDisplayVi(liveLeagueInfo.tier, gameCode)} (${liveLeagueInfo.leaguePoints ?? 0} ${gameCode.includes('VAL') ? 'RR' : 'LP'})`
                    : `${formatRankDisplayVi(liveLeagueInfo.tier, gameCode)} ${liveLeagueInfo.rank || ''} (${liveLeagueInfo.leaguePoints ?? 0} ${gameCode.includes('VAL') ? 'RR' : 'LP'})`)
                  : order.details?.is_odd_star && order.details?.current_rank && order.details?.desired_rank
                    ? (() => {
                        const calc = calculateAovStarDifferencePricing(
                          order.details.current_rank,
                          order.details.desired_rank,
                        );
                        const targetStars = calc.totalStars > 0
                          ? calc.totalStars
                          : Number(order.details?.gained_points || 0);
                        const matchHistory = Array.isArray(order.match_history) ? order.match_history : [];
                        const gained = matchHistory.reduce(
                          (sum: number, m: any) => sum + (Number(m?.lp_change) || 0),
                          0,
                        );
                        return `Đã cày thêm ${gained > 0 ? '+' : ''}${gained} / ${targetStars} Sao`;
                      })()
                  : order.details?.is_point_boost
                    ? `${order.details?.current_points ?? 0} / ${order.details?.desired_points ?? order.details?.target_points ?? 0} ${order.details?.unit || 'LP'} (+${order.details?.gained_points ?? 0} ${order.details?.unit || 'LP'})`
                    : (order.details?.current_rank
                      ? `${formatRankDisplayVi(order.details.current_rank, gameCode)}${order.details?.current_lp !== undefined && order.details?.current_lp !== null ? ` (${order.details.current_lp} ${gameCode.includes('VAL') ? 'RR' : 'LP'})` : ''}`
                      : 'Chưa cập nhật')
                }
              </span>
            </div>
          </div>
        )}

        {!isLevelingOrder && !isCoachingOrder && liveLeagueInfo && ((Number(liveLeagueInfo.wins) || 0) + (Number(liveLeagueInfo.losses) || 0) > 0) && (
          <div className="text-right text-xs text-zinc-400 bg-zinc-900/60 p-2.5 rounded-lg border border-zinc-800">
            <div>Thắng: <span className="text-green-400 font-bold">{liveLeagueInfo.wins}</span></div>
            <div>Thua: <span className="text-red-400 font-bold">{liveLeagueInfo.losses}</span></div>
            <div>Tỉ lệ: <span className="text-white">{Math.round((liveLeagueInfo.wins / (liveLeagueInfo.wins + liveLeagueInfo.losses)) * 100)}%</span></div>
          </div>
        )}
      </div>

      {/* Booster Input Area */}
      {isBooster && !isCoachingOrder && ['IN_PROGRESS', 'APPROVED'].includes(order.status) && (
        <div className="pt-3 border-t border-zinc-800">
          {isRiotGame ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                <label className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider">
                  {isLevelingOrder ? 'Cập nhật & Đồng bộ tiến độ Cấp độ' : 'Cập nhật & Đồng bộ tiến độ Rank'}
                </label>
                {order.details?.ingame_name && (
                  <span className="text-[11px] text-emerald-400 font-semibold inline-flex items-center gap-1.5 bg-emerald-500/10 border border-emerald-500/25 px-2.5 py-0.5 rounded-full">
                    <Lock size={11} className="shrink-0 text-emerald-400" />
                    <span>Đã khóa Ingame của khách</span>
                  </span>
                )}
              </div>

              {order.details?.ingame_name ? (
                <div className="p-3.5 bg-zinc-950/90 rounded-xl border border-zinc-800/90 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-inner">
                  {/* Left: Account Identity */}
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <div className="w-9 h-9 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center justify-center text-cyan-400 shrink-0">
                      <Gamepad2 size={17} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 leading-none mb-1">
                        Tài khoản Ingame
                      </div>
                      <div className="flex items-center gap-1.5 min-w-0">
                        <div
                          className="font-mono font-bold text-white text-sm truncate"
                          title={order.details.ingame_name}
                        >
                          {order.details.ingame_name}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleCopyIngame(order.details.ingame_name)}
                          className="text-zinc-400 hover:text-cyan-300 p-1 rounded hover:bg-zinc-800/80 transition-colors cursor-pointer shrink-0"
                          title="Sao chép tên Ingame"
                        >
                          {copiedIngame ? (
                            <Check size={14} className="text-emerald-400" />
                          ) : (
                            <Copy size={14} />
                          )}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Right: Clean Single-Row Action Buttons */}
                  <div className="flex items-center gap-2 shrink-0">
                    {isRiotGame && (
                      gameCode.includes('VAL') ? (
                        <a
                          href={getValorantTrackerUrl(order.details.ingame_name)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-zinc-900 hover:bg-rose-500/15 text-rose-400 border border-zinc-700/80 hover:border-rose-500/40 rounded-lg text-xs font-bold transition-all active:scale-95 whitespace-nowrap"
                          title="Xem lịch sử đấu thời gian thực trên Tracker.gg"
                        >
                          <ExternalLink size={13} className="shrink-0" />
                          <span>Tracker.gg</span>
                        </a>
                      ) : (
                        <a
                          href={getLolOpggUrl(
                            order.details?.ingame_name,
                            order.details?.queueType || order.details?.queue_type || order.serviceType || order.details?.service_name,
                            order.details?.server
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-zinc-900 hover:bg-blue-500/15 text-blue-400 border border-zinc-700/80 hover:border-blue-500/40 rounded-lg text-xs font-bold transition-all active:scale-95 whitespace-nowrap"
                          title="Xem hồ sơ & lịch sử đấu trên OP.GG"
                        >
                          <ExternalLink size={13} className="shrink-0" />
                          <span>OP.GG</span>
                        </a>
                      )
                    )}

                    <button
                      type="button"
                      onClick={handleCheckAndSaveRank}
                      disabled={isCheckingRank}
                      className="flex-1 sm:flex-none bg-blue-600 hover:bg-blue-500 active:scale-95 text-white px-4 py-2 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 disabled:opacity-50 transition-all shadow-md shadow-blue-600/20 whitespace-nowrap cursor-pointer"
                    >
                      {isCheckingRank ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                      ) : (
                        <RefreshCw className="w-3.5 h-3.5 shrink-0" />
                      )}
                      <span>{isLevelingOrder ? 'Đồng bộ Level' : 'Đồng bộ Rank'}</span>
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={ingameName}
                      onChange={(e) => setIngameName(e.target.value)}
                      className="flex-1 min-w-0 bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-2 text-base sm:text-sm text-white focus:border-blue-500 outline-none"
                      placeholder="Tên Ingame#Tag..."
                    />
                    <button
                      onClick={handleCheckAndSaveRank}
                      disabled={isCheckingRank}
                      className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-lg text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-50 whitespace-nowrap w-full sm:w-auto"
                    >
                      {isCheckingRank ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Xác nhận Ingame'}
                    </button>
                  </div>
                  <p className="text-[10px] text-zinc-500 mt-2">
                    * Nhập tên ingame chính xác của tài khoản để đồng bộ. Sau khi lưu, Ingame sẽ được cố định với đơn hàng để bảo vệ dữ liệu khách.
                  </p>
                </>
              )}
            </>
          ) : (
            <>
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs font-bold text-zinc-400 uppercase block">
                  Tên nhân vật / Ingame trong tài khoản ({gameCode || 'Game'})
                </label>
                {order.details?.ingame_name && (
                  <span className="text-[11px] text-emerald-400 font-medium flex items-center gap-1.5 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-md">
                    <Lock size={12} className="shrink-0 text-emerald-400" />
                    <span>Đã cố định</span>
                  </span>
                )}
              </div>
              {order.details?.ingame_name ? (
                <div className="p-3 bg-zinc-950/90 rounded-xl border border-zinc-800 flex items-center gap-2 min-w-0">
                  <span className="text-xs text-zinc-400 whitespace-nowrap shrink-0">Tên nhân vật:</span>
                  <span className="font-mono font-bold text-white text-sm bg-zinc-900 px-3 py-1 rounded-lg border border-zinc-700/80 min-w-0 truncate">
                    {order.details.ingame_name}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopyIngame(order.details.ingame_name)}
                    className="text-zinc-400 hover:text-cyan-300 p-1.5 rounded-lg hover:bg-zinc-800 transition-colors cursor-pointer shrink-0"
                    title="Sao chép tên Ingame"
                  >
                    {copiedIngame ? (
                      <Check size={14} className="text-emerald-400" />
                    ) : (
                      <Copy size={14} />
                    )}
                  </button>
                </div>
              ) : (
                <>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={ingameName}
                      onChange={(e) => setIngameName(e.target.value)}
                      className="flex-1 min-w-0 bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-2 text-base sm:text-sm text-white focus:border-amber-500 outline-none"
                      placeholder="Nhập tên nhân vật trong game..."
                    />
                    <button
                      onClick={handleCheckAndSaveRank}
                      disabled={isCheckingRank}
                      className="bg-zinc-800 hover:bg-zinc-700 text-zinc-200 hover:text-white px-4 py-2 rounded-lg text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-50 whitespace-nowrap w-full sm:w-auto border border-zinc-700"
                    >
                      {isCheckingRank ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Lưu Tên Ingame'}
                    </button>
                  </div>
                  <p className="text-[10px] text-zinc-500 mt-2">
                    * Booster đăng nhập tài khoản khách hàng để cày và cập nhật tiến độ theo số Sao / Trận thắng.
                  </p>
                </>
              )}
            </>
          )}

          {/* Danh sách các bậc xếp hạng tìm thấy */}
          {!isLevelingOrder && availableLeagues.length > 0 && (
            <div className="mt-3 p-3 bg-zinc-900/90 rounded-xl border border-zinc-800/80 space-y-2">
              <span className="text-[11px] font-semibold text-zinc-400 flex items-center gap-1.5">
                <Zap size={13} className="text-amber-400 shrink-0" />
                <span>Bậc xếp hạng tìm thấy:</span>
              </span>
              <div className="flex flex-wrap gap-2">
                {availableLeagues.map((l: any, idx: number) => {
                  const isVal = (order.snapshot?.gameCode || order.details?.game || order.details?.gameCode || '').toUpperCase().includes('VAL');
                  const isSolo = l.queueType === 'RANKED_SOLO_5x5';
                  const isCompVal = l.queueType === 'COMPETITIVE';
                  const queueLabel = isCompVal ? 'Competitive' : (isSolo ? 'Đơn / Đôi' : 'Linh Hoạt');
                  const isApex = ['MASTER', 'GRANDMASTER', 'CHALLENGER', 'RADIANT'].includes(l.tier?.toUpperCase());
                  const tierVi = formatRankDisplayVi(l.tier, gameCode);
                  const rankText = isApex ? tierVi : `${tierVi} ${l.rank || ''}`.trim();
                  const isSelected = liveLeagueInfo?.queueType === l.queueType;
                  const unit = isVal ? 'RR' : 'LP';

                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => applySelectedLeague(l)}
                      className={`px-3 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-3 transition-all border ${isSelected
                        ? 'bg-blue-600/20 border-blue-500 text-blue-300 ring-1 ring-blue-500/40 shadow-sm'
                        : 'bg-zinc-950/80 border-zinc-800 hover:border-zinc-700 text-zinc-300 hover:text-white'
                        }`}
                    >
                      <div className="w-8 h-8 rounded-lg bg-zinc-900 border border-zinc-700/80 p-0.5 flex items-center justify-center shrink-0 shadow-inner">
                        <img
                          src={getRankBadgeImage(l, gameCode, l.rank)}
                          alt={rankText || l.tier}
                          className="w-full h-full object-contain drop-shadow"
                          onError={(e: any) => { e.currentTarget.style.display = 'none'; }}
                        />
                      </div>
                      <div className="text-left">
                        <div className="text-[10px] text-zinc-400 font-medium">{queueLabel}</div>
                        <div className="font-bold text-white text-xs">{rankText} <span className="text-cyan-400 font-normal">({l.leaguePoints ?? 0} {unit})</span></div>
                      </div>
                      {l.wins > 0 && (
                        <span className="text-[10px] text-zinc-500 border-l border-zinc-800 pl-2">
                          {l.wins}W {l.losses > 0 ? `/ ${l.losses}L` : ''}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Customer View of Ingame Name */}
      {!isBooster && (
        <div className="pt-3 border-t border-zinc-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <span className="text-zinc-500 whitespace-nowrap shrink-0">Tên Ingame:</span>
            <span className="font-medium text-white font-mono bg-zinc-950 px-2.5 py-1 rounded border border-zinc-800 min-w-0 truncate">
              {order.details?.ingame_name || 'Chưa cập nhật'}
            </span>
          </div>
          {order.details?.ingame_name && isRiotGame && !isCoachingOrder && (
            (gameCode.includes('VAL')) ? (
              <a
                href={getValorantTrackerUrl(order.details.ingame_name)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[11px] text-rose-400 hover:underline font-semibold whitespace-nowrap shrink-0"
              >
                <span>Xem trên Tracker.gg</span>
                <ExternalLink size={11} className="shrink-0" />
              </a>
            ) : (
              <a
                href={getLolOpggUrl(
                  order.details?.ingame_name,
                  order.details?.queueType || order.details?.queue_type || order.serviceType || order.details?.service_name,
                  order.details?.server
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[11px] text-blue-400 hover:underline font-semibold whitespace-nowrap shrink-0"
              >
                <span>Xem trên OP.GG</span>
                <ExternalLink size={11} className="shrink-0" />
              </a>
            )
          )}
        </div>
      )}
    </div>
  );
};
