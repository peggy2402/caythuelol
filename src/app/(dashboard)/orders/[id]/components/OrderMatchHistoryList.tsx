'use client';

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Eye,
  Loader2,
  Pencil,
  Trash2,
  CheckCircle2,
  Zap,
  Plus,
  ExternalLink,
  Gamepad2,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
} from 'lucide-react';
import { getValorantTrackerUrl, getLolOpggUrl } from './orderHelpers';
import {
  extractLolMatchSummary,
  extractValorantMatchSummary,
} from './matchCardHelpers';
import { loadValorantAgentsMap, resolveAovHeroImage } from '@/components/orders/ChampionOrAgentBadge';

interface OrderMatchHistoryListProps {
  order: any;
  isBooster: boolean;
  dDragonVersion?: string;
  loadingDetailMatchId: string | null;
  onViewMatchDetail: (match: any) => void;
  onEditMatch: (match: any) => void;
  onPromptDeleteMatch: (match: any) => void;
  onDeleteAllMatches?: () => Promise<void> | void;
  onOpenBatchModal: () => void;
  onOpenAddMatchModal: () => void;
  onQuickAddAovMatches?: (payload: {
    result: 'WIN' | 'LOSS';
    count: number;
    champion?: string;
    starsPerMatch?: number;
    reason?: string;
  }) => Promise<void> | void;
  isQuickAddingAov?: boolean;
}

export default function OrderMatchHistoryList({
  order,
  isBooster,
  dDragonVersion = '16.5.1',
  loadingDetailMatchId,
  onViewMatchDetail,
  onEditMatch,
  onPromptDeleteMatch,
  onDeleteAllMatches,
  onOpenBatchModal,
  onOpenAddMatchModal,
  onQuickAddAovMatches,
  isQuickAddingAov = false,
}: OrderMatchHistoryListProps) {
  const isMatchesCheck = order.serviceType === 'MATCHES' || order.details?.is_matches;
  const isPlacementsCheck = order.serviceType === 'PLACEMENTS' || order.details?.is_placements;
  const isLevelingOrder = order.serviceType === 'LEVELING' || Boolean(order.details?.is_leveling);
  const maxAllowed =
    isMatchesCheck || isPlacementsCheck
      ? Number(
          order.details?.match_count ||
            order.details?.placement_matches ||
            order.details?.matches ||
            order.details?.steps_count ||
            order.details?.num_games ||
            (isMatchesCheck ? 10 : 5)
        )
      : null;
  const currentProgress = isMatchesCheck
    ? (order.match_history || []).filter((m: any) => m.result === 'WIN').length
    : order.match_history?.length || 0;
  const isLimitReached = maxAllowed !== null && currentProgress >= maxAllowed;

  const gameCode = String(
    order?.snapshot?.gameCode || order?.details?.game || order?.details?.gameCode || 'LOL'
  ).toUpperCase();
  const isValorant = gameCode.includes('VAL');
  const isAov =
    gameCode === 'AOV' ||
    gameCode.includes('LIENQUAN') ||
    gameCode.includes('LQM') ||
    gameCode.includes('ARENA_OF_VALOR');
  const isLol = gameCode === 'LOL' || gameCode === 'LMHT' || gameCode.includes('LEAGUE');

  const [valAgentsMap, setValAgentsMap] = useState<Record<string, string>>({});
  const [isDeleteAllModalOpen, setIsDeleteAllModalOpen] = useState(false);
  const [isDeletingAll, setIsDeletingAll] = useState(false);

  useEffect(() => {
    if (!isDeleteAllModalOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isDeletingAll) setIsDeleteAllModalOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isDeleteAllModalOpen, isDeletingAll]);

  useEffect(() => {
    if (!isValorant) return;
    let mounted = true;
    loadValorantAgentsMap().then((map) => {
      if (mounted && map) setValAgentsMap(map);
    });
    return () => {
      mounted = false;
    };
  }, [isValorant]);

  const totalMatches = order.match_history?.length || 0;
  const totalWins = (order.match_history || []).filter((m: any) => m.result === 'WIN').length;
  const totalLosses = totalMatches - totalWins;

  const totalAmountNum = Number(order?.pricing?.total_amount || 0);
  const depositAmountNum = Number(order?.pricing?.deposit_amount || 0);
  const isFinalPaid = Boolean(
    order?.payment?.final_paid || (totalAmountNum > 0 && depositAmountNum >= totalAmountNum)
  );
  const isAwaitingRemainingPayment =
    order?.status === 'IN_PROGRESS' &&
    !isFinalPaid &&
    Boolean(
      order?.details?.booster_completion_reported ||
        order?.pricing?.settlement_status === 'CUSTOMER_OWES'
    );
  const canBoosterEditMatches = isBooster && order.status === 'IN_PROGRESS' && !isAwaitingRemainingPayment;

  const renderActionButtons = (match: any) => {
    const isLoadingThis =
      loadingDetailMatchId !== null &&
      loadingDetailMatchId === (match.match_id || match.riotMatchId);
    const hasDetail = Boolean(match.detail || match.riotMatchId);

    return (
      <div className="flex items-center gap-1.5 shrink-0">
        {hasDetail ? (
          <button
            type="button"
            onClick={() => onViewMatchDetail(match)}
            disabled={isLoadingThis}
            className="p-2 bg-zinc-900/90 hover:bg-blue-600 hover:text-white text-blue-400 rounded-lg transition-colors border border-white/10 hover:border-blue-500 cursor-pointer disabled:opacity-50"
            title="Xem chi tiết trận đấu"
          >
            {isLoadingThis ? (
              <Loader2 size={15} className="animate-spin text-blue-400" />
            ) : (
              <Eye size={15} />
            )}
          </button>
        ) : (
          <div
            className="p-2 text-zinc-700 bg-zinc-900/50 border border-zinc-800/80 rounded-lg cursor-not-allowed"
            title="Trận đấu nhập thủ công không có dữ liệu chi tiết"
          >
            <Eye size={15} />
          </div>
        )}

        {canBoosterEditMatches && (
          <>
            <button
              type="button"
              onClick={() => onEditMatch(match)}
              className="p-2 bg-zinc-900/90 hover:bg-amber-600 hover:text-white text-zinc-400 rounded-lg transition-colors border border-white/10 cursor-pointer"
              title="Sửa trận đấu"
            >
              <Pencil size={15} />
            </button>
            <button
              type="button"
              onClick={() => onPromptDeleteMatch(match)}
              className="p-2 bg-zinc-900/90 hover:bg-rose-600 hover:text-white text-zinc-400 rounded-lg transition-colors border border-white/10 cursor-pointer"
              title="Xóa trận đấu"
            >
              <Trash2 size={15} />
            </button>
          </>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Tracker.gg / OP.GG live check banner (Chỉ hiển thị cho LMHT / Valorant có API công khai) */}
      {order.details?.ingame_name && !isAov && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between p-3.5 bg-zinc-950/90 rounded-2xl border border-zinc-800 gap-3 shadow-inner">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs text-zinc-400">Kiểm tra trực tiếp thời gian thực:</span>
            <span className="font-mono font-bold text-white text-xs bg-zinc-900 px-2.5 py-1 rounded-lg border border-zinc-700/80 shadow-inner flex items-center gap-1.5">
              <Gamepad2 size={13} className="text-zinc-400 shrink-0" />
              {order.details.ingame_name}
            </span>
          </div>
          {isValorant ? (
            <a
              href={getValorantTrackerUrl(order.details.ingame_name, 'matches')}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 rounded-xl text-xs font-bold transition-all hover:scale-105 active:scale-95 whitespace-nowrap self-start sm:self-auto cursor-pointer"
              title="Xem lịch sử đấu, K/D, round đấu trên Tracker.gg"
            >
              <span>Xem Tracker.gg Live</span>
              <ExternalLink size={12} />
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
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 border border-blue-500/30 rounded-xl text-xs font-bold transition-all hover:scale-105 active:scale-95 whitespace-nowrap self-start sm:self-auto cursor-pointer"
              title="Xem lịch sử đấu trên OP.GG"
            >
              <span>Xem OP.GG Live</span>
              <ExternalLink size={12} />
            </a>
          )}
        </div>
      )}

      {/* Thông báo dành riêng cho đơn Cày Cấp Độ (LEVELING) */}
      {isLevelingOrder && (
        <div className="p-3.5 rounded-xl bg-cyan-500/10 border border-cyan-500/25 text-cyan-200 flex items-center gap-2.5 text-xs">
          <CheckCircle2 className="w-4 h-4 shrink-0 text-cyan-400" />
          <span>
            Tiến độ <strong>Cày Cấp Độ</strong> được đồng bộ trực tiếp từ Riot API qua nút <strong>&quot;Đồng bộ Level từ Riot&quot;</strong> ở tab Thông tin đơn hàng. Lịch sử trận đấu bên dưới chỉ mang tính bổ sung (không tính LP).
          </span>
        </div>
      )}

      {/* Thông báo khóa cập nhật trận đấu khi đã báo cáo hoàn thành chờ khách thanh toán nốt */}
      {isBooster && isAwaitingRemainingPayment && (
        <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/25 text-amber-200 flex items-center gap-2.5 text-xs">
          <CheckCircle2 className="w-4 h-4 shrink-0 text-amber-400" />
          <span>
            Bạn đã gửi báo cáo hoàn thành. Lịch sử trận đấu tạm khóa để giữ nguyên số tiền quyết toán trong lúc chờ Khách hàng thanh toán nốt.
          </span>
        </div>
      )}

      {/* Top Action Bar (Booster Only) — Luôn nằm trên cùng để thêm trận không phải cuộn xuống cuối */}
      {canBoosterEditMatches && (
        <>
          {isLimitReached ? (
            <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 flex items-center gap-3 shadow-lg shadow-emerald-500/5">
              <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-400" />
              <div className="text-xs">
                <p className="font-bold text-emerald-400 text-sm">
                  {isMatchesCheck
                    ? `Đã đạt đủ ${currentProgress}/${maxAllowed} trận thắng theo cam kết đơn hàng!`
                    : `Đã cập nhật đủ ${currentProgress}/${maxAllowed} trận theo yêu cầu đơn hàng!`}
                </p>
                <p className="text-zinc-400 mt-0.5">
                  Tiến độ trận đấu đã đủ số lượng. Bạn có thể chỉnh sửa các trận đã lưu hoặc nhấn &quot;Báo cáo
                  hoàn thành&quot;.
                </p>
              </div>
            </div>
          ) : isAov && onQuickAddAovMatches ? (
            <div className="p-3.5 sm:p-4 rounded-2xl bg-zinc-950/90 border border-orange-500/25 space-y-3 shadow-lg">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2 text-xs font-bold text-orange-300">
                  <Zap className="w-4 h-4 text-orange-400 shrink-0" />
                  <span>Cập nhật tiến độ Liên Quân siêu tốc (1 chạm)</span>
                </div>
                <span className="text-[11px] text-zinc-500">
                  Bấm nhanh số trận thắng/thua — không cần nhập tay từng trận
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <button
                  type="button"
                  disabled={isQuickAddingAov}
                  onClick={() => onQuickAddAovMatches({ result: 'WIN', count: 1, starsPerMatch: 1 })}
                  className="py-2.5 px-3 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-emerald-300 font-bold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer disabled:opacity-50 active:scale-[0.98]"
                >
                  {isQuickAddingAov ? <Loader2 size={13} className="animate-spin" /> : <TrendingUp size={13} />}
                  <span>+1 Thắng (+1 Sao)</span>
                </button>
                <button
                  type="button"
                  disabled={isQuickAddingAov}
                  onClick={() => onQuickAddAovMatches({ result: 'WIN', count: 3, starsPerMatch: 1 })}
                  className="py-2.5 px-3 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-emerald-300 font-bold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer disabled:opacity-50 active:scale-[0.98]"
                >
                  <TrendingUp size={13} />
                  <span>+3 Thắng (+3 Sao)</span>
                </button>
                <button
                  type="button"
                  disabled={isQuickAddingAov}
                  onClick={() => onQuickAddAovMatches({ result: 'WIN', count: 5, starsPerMatch: 1 })}
                  className="py-2.5 px-3 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-400/40 text-emerald-200 font-bold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer disabled:opacity-50 active:scale-[0.98]"
                >
                  <TrendingUp size={13} />
                  <span>+5 Thắng (+5 Sao)</span>
                </button>
                <button
                  type="button"
                  disabled={isQuickAddingAov}
                  onClick={() => onQuickAddAovMatches({ result: 'LOSS', count: 1, starsPerMatch: -1 })}
                  className="py-2.5 px-3 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/35 text-rose-300 font-bold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer disabled:opacity-50 active:scale-[0.98]"
                >
                  <TrendingDown size={13} />
                  <span>-1 Thua (-1 Sao)</span>
                </button>
              </div>

              <button
                type="button"
                onClick={onOpenAddMatchModal}
                className="w-full py-2 border border-dashed border-zinc-700 hover:border-zinc-500 bg-zinc-900/60 hover:bg-zinc-900 rounded-xl text-zinc-300 hover:text-white transition-all flex items-center justify-center gap-1.5 font-semibold text-xs cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                <span>Nhập chi tiết (Chọn tướng / Số sao / Ghi chú)</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2 sm:gap-3">
              <button
                type="button"
                onClick={onOpenBatchModal}
                className="w-full py-2.5 sm:py-3 px-2.5 sm:px-4 bg-gradient-to-r from-blue-600/25 via-blue-600/15 to-indigo-600/25 border border-blue-500/40 hover:border-blue-400 rounded-xl text-blue-300 hover:text-white transition-all flex items-center justify-center gap-1.5 sm:gap-2 font-bold text-xs sm:text-sm shadow-lg shadow-blue-500/10 cursor-pointer active:scale-[0.99]"
              >
                <Zap className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-blue-400 shrink-0" />
                <span className="sm:hidden truncate">Paste nhanh</span>
                <span className="hidden sm:inline truncate">Nhập nhanh danh sách (Paste)</span>
              </button>
              <button
                type="button"
                onClick={onOpenAddMatchModal}
                className="w-full py-2.5 sm:py-3 px-2.5 sm:px-4 border border-dashed border-zinc-700 hover:border-zinc-500 bg-zinc-950/60 hover:bg-zinc-900 rounded-xl text-zinc-300 hover:text-white transition-all flex items-center justify-center gap-1.5 sm:gap-2 font-bold text-xs sm:text-sm cursor-pointer active:scale-[0.99]"
              >
                <Plus className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-zinc-400 shrink-0" />
                <span className="sm:hidden truncate">Thêm 1 trận</span>
                <span className="hidden sm:inline truncate">Thêm thủ công 1 trận</span>
              </button>
            </div>
          )}
        </>
      )}

      {/* Match Count Header */}
      {totalMatches > 0 && (
        <div className="flex items-center justify-between gap-2 flex-wrap text-xs text-zinc-400 px-1 pt-1">
          <span className="font-semibold uppercase tracking-wider text-zinc-500">
            Lịch sử trận đấu ({totalMatches} trận)
          </span>
          <div className="flex items-center gap-3 font-mono font-bold">
            <span className="text-emerald-400">{totalWins} Thắng</span>
            <span className="text-rose-400">{totalLosses} Thua</span>
            {canBoosterEditMatches && onDeleteAllMatches && (
              <button
                type="button"
                onClick={() => setIsDeleteAllModalOpen(true)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 hover:text-rose-300 border border-rose-500/25 font-sans font-bold text-[11px] transition-colors cursor-pointer"
                title="Xóa toàn bộ lịch sử trận đấu"
              >
                <Trash2 className="w-3 h-3" />
                <span>Xóa tất cả</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Custom Dark Gaming Confirm Modal — Xóa tất cả trận đấu */}
      {isDeleteAllModalOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[9990] flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-in fade-in duration-200"
            onClick={() => {
              if (!isDeletingAll) setIsDeleteAllModalOpen(false);
            }}
          >
            <div
              className="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-md p-6 shadow-2xl animate-in zoom-in-95 duration-200 space-y-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start gap-3.5">
                <div className="w-11 h-11 rounded-xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-400 shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-base font-extrabold text-white">
                    Xác nhận xóa tất cả trận đấu?
                  </h3>
                  <p className="text-xs text-zinc-400 leading-relaxed">
                    Hành động này sẽ xóa toàn bộ{' '}
                    <strong className="text-rose-300">{totalMatches} trận đấu</strong> đang hiển thị trong lịch sử đơn hàng và đặt lại tiến độ trận về ban đầu. Bạn không thể hoàn tác thao tác này.
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  disabled={isDeletingAll}
                  onClick={() => setIsDeleteAllModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors disabled:opacity-50 cursor-pointer"
                >
                  Hủy bỏ
                </button>
                <button
                  type="button"
                  disabled={isDeletingAll}
                  onClick={async () => {
                    if (!onDeleteAllMatches) return;
                    setIsDeletingAll(true);
                    try {
                      await onDeleteAllMatches();
                      setIsDeleteAllModalOpen(false);
                    } finally {
                      setIsDeletingAll(false);
                    }
                  }}
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-lg shadow-rose-600/25 disabled:opacity-50 transition-all cursor-pointer"
                >
                  {isDeletingAll ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Đang xóa...</span>
                    </>
                  ) : (
                    <>
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Xóa tất cả ({totalMatches} trận)</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Match History List */}
      <div className="space-y-2.5">
        <AnimatePresence mode="popLayout">
          {order.match_history?.length > 0 ? (
            order.match_history.map((match: any, idx: number) => {
              /* ===================== 1. VALORANT — TRACKER.GG PRO CARD ===================== */
              if (isValorant) {
                const v = extractValorantMatchSummary(match, order);
                const normAgent = v.agentName.toLowerCase().replace(/[^a-z0-9]/g, '');
                const resolvedAgentIcon =
                  v.agentIconUrl ||
                  valAgentsMap[v.agentName.toLowerCase().trim()] ||
                  valAgentsMap[normAgent] ||
                  '';
                const kdColor =
                  v.kdRatio === null
                    ? 'text-zinc-400'
                    : v.kdRatio >= 1.3
                    ? 'text-emerald-400'
                    : v.kdRatio >= 1.0
                    ? 'text-amber-300'
                    : 'text-rose-400';

                return (
                  <motion.div
                    key={match._id || match.match_id || idx}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.96 }}
                    transition={{ duration: 0.25, delay: Math.min(idx * 0.03, 0.2) }}
                    className={`relative rounded-xl border overflow-hidden transition-all ${
                      v.isWin
                        ? 'bg-gradient-to-r from-emerald-950/40 via-[#101822]/95 to-zinc-950 border-emerald-500/25 hover:border-emerald-500/45'
                        : 'bg-gradient-to-r from-rose-950/35 via-[#17131d]/95 to-zinc-950 border-rose-500/25 hover:border-rose-500/45'
                    }`}
                  >
                    {/* Left Result Stripe */}
                    <div
                      className={`absolute left-0 top-0 bottom-0 w-1 ${
                        v.isWin ? 'bg-emerald-500' : 'bg-rose-500'
                      }`}
                    />

                    <div className="pl-3.5 pr-3 sm:px-4 py-3 flex flex-col md:flex-row md:items-center justify-between gap-3">
                      {/* Left: Agent Portrait + Map + Mode + Placement */}
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="relative w-11 h-11 sm:w-12 sm:h-12 rounded-xl overflow-hidden bg-zinc-900 border border-white/10 shrink-0 shadow-md">
                          {resolvedAgentIcon ? (
                            <img
                              src={resolvedAgentIcon}
                              alt={v.agentName}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-xs font-black text-zinc-400 uppercase">
                              {v.agentName.slice(0, 2)}
                            </div>
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="text-[11px] text-zinc-400 truncate">
                            {v.relativeTime ? `${v.relativeTime} // ` : ''}
                            <span className="text-zinc-300 font-medium">{v.modeLabel}</span>
                          </div>
                          <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                            <span className="text-sm sm:text-base font-extrabold text-white truncate">
                              {v.mapName}
                            </span>
                            {v.placementLabel && (
                              <span
                                className={`px-1.5 py-0.5 rounded text-[10px] font-black uppercase tracking-wide whitespace-nowrap ${
                                  v.isMvp
                                    ? 'bg-amber-500/20 text-amber-300 border border-amber-400/40'
                                    : 'bg-zinc-800/90 text-zinc-300 border border-zinc-700/80'
                                }`}
                              >
                                {v.placementLabel}
                              </span>
                            )}
                            {v.rrChange !== 0 && (
                              <span
                                className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-mono font-bold whitespace-nowrap ${
                                  v.rrChange > 0
                                    ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                                    : 'bg-rose-500/15 text-rose-400 border border-rose-500/30'
                                }`}
                              >
                                {v.rrChange > 0 ? `+${v.rrChange}` : v.rrChange} RR
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Middle + Right: Score + Tracker.gg Metrics + Actions */}
                      <div className="flex items-center justify-between md:justify-end gap-3 sm:gap-5 pt-2 md:pt-0 border-t md:border-t-0 border-white/5 flex-wrap sm:flex-nowrap">
                        {/* Score */}
                        <div className="text-left sm:text-center shrink-0">
                          <div className="text-[10px] uppercase tracking-wider text-zinc-500 font-semibold">
                            Score
                          </div>
                          {v.myRounds !== null && v.enemyRounds !== null ? (
                            <div className="font-mono font-black text-sm sm:text-base whitespace-nowrap">
                              <span className="text-emerald-400">{v.myRounds}</span>
                              <span className="text-zinc-500 mx-1">:</span>
                              <span className="text-rose-400">{v.enemyRounds}</span>
                            </div>
                          ) : (
                            <div
                              className={`text-xs font-extrabold uppercase ${
                                v.isWin ? 'text-emerald-400' : 'text-rose-400'
                              }`}
                            >
                              {v.isWin ? 'WIN' : 'LOSS'}
                            </div>
                          )}
                        </div>

                        {/* Metric Columns: K/D, K/D/A, DDΔ, HS%, ACS */}
                        <div className="flex items-center gap-3 sm:gap-4 text-right font-mono">
                          {v.kdRatio !== null && (
                            <div className="shrink-0">
                              <div className="text-[10px] font-sans text-zinc-500">K/D</div>
                              <div className={`text-xs sm:text-sm font-black ${kdColor}`}>
                                {v.kdRatio.toFixed(1)}
                              </div>
                            </div>
                          )}

                          {v.kills !== null && v.deaths !== null && v.assists !== null && (
                            <div className="shrink-0">
                              <div className="text-[10px] font-sans text-zinc-500">K/D/A</div>
                              <div className="text-xs sm:text-sm font-bold text-white whitespace-nowrap">
                                {v.kills}
                                <span className="text-zinc-500 mx-0.5">/</span>
                                <span className="text-rose-400">{v.deaths}</span>
                                <span className="text-zinc-500 mx-0.5">/</span>
                                {v.assists}
                              </div>
                            </div>
                          )}

                          {v.ddDelta !== null && (
                            <div className="hidden sm:block shrink-0">
                              <div className="text-[10px] font-sans text-zinc-500">DDΔ</div>
                              <div
                                className={`text-xs sm:text-sm font-bold ${
                                  v.ddDelta >= 0 ? 'text-emerald-400' : 'text-rose-400'
                                }`}
                              >
                                {v.ddDelta > 0 ? `+${v.ddDelta}` : v.ddDelta}
                              </div>
                            </div>
                          )}

                          {v.hsPercent !== null && (
                            <div className="shrink-0">
                              <div className="text-[10px] font-sans text-zinc-500">HS%</div>
                              <div className="text-xs sm:text-sm font-bold text-zinc-200">
                                {v.hsPercent}%
                              </div>
                            </div>
                          )}

                          {v.acs !== null && (
                            <div className="shrink-0">
                              <div className="text-[10px] font-sans text-zinc-500">ACS</div>
                              <div className="text-xs sm:text-sm font-black text-white">
                                {v.acs}
                              </div>
                            </div>
                          )}
                        </div>

                        {renderActionButtons(match)}
                      </div>
                    </div>
                  </motion.div>
                );
              }

              /* ===================== 2. LOL — OP.GG PRO CARD ===================== */
              if (isLol) {
                const lol = extractLolMatchSummary(match, order, dDragonVersion);
                const kdaValue =
                  lol.kills !== null && lol.deaths !== null && lol.assists !== null
                    ? lol.deaths === 0
                      ? 99
                      : (lol.kills + lol.assists) / lol.deaths
                    : null;
                const kdaRatioColor =
                  kdaValue === null
                    ? 'text-zinc-400'
                    : kdaValue >= 4
                    ? 'text-amber-400'
                    : kdaValue >= 2.5
                    ? 'text-emerald-400'
                    : 'text-zinc-400';

                return (
                  <motion.div
                    key={match._id || match.match_id || idx}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.96 }}
                    transition={{ duration: 0.25, delay: Math.min(idx * 0.03, 0.2) }}
                    className={`relative rounded-xl border overflow-hidden transition-all ${
                      lol.isWin
                        ? 'bg-gradient-to-r from-blue-950/45 via-[#111624]/95 to-zinc-950 border-blue-500/25 hover:border-blue-500/45'
                        : 'bg-gradient-to-r from-rose-950/40 via-[#1c1218]/95 to-zinc-950 border-rose-500/25 hover:border-rose-500/45'
                    }`}
                  >
                    {/* Left Result Accent Bar */}
                    <div
                      className={`absolute left-0 top-0 bottom-0 w-1.5 ${
                        lol.isWin ? 'bg-blue-500' : 'bg-rose-500'
                      }`}
                    />

                    <div className="pl-4 pr-3 sm:pr-4 py-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                      {/* Left & Center Content */}
                      <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 min-w-0 flex-1">
                        {/* Block 1: Queue, Time, Win/Loss, LP, Duration */}
                        <div className="flex sm:flex-col items-center sm:items-start justify-between sm:justify-center gap-1.5 sm:gap-1 sm:w-[132px] shrink-0 sm:border-r sm:border-white/[0.06] sm:pr-3">
                          <div className="min-w-0">
                            <div
                              className={`text-xs font-extrabold truncate ${
                                lol.isWin ? 'text-blue-400' : 'text-rose-400'
                              }`}
                            >
                              {isLevelingOrder &&
                              (lol.queueLabel === 'Rank Đơn/Đôi' || lol.queueLabel === 'Xếp hạng Đơn/Đôi')
                                ? 'Đấu Thường / ARAM / Máy'
                                : lol.queueLabel}
                            </div>
                            {lol.relativeTime && (
                              <div className="text-[11px] text-zinc-400 leading-tight">
                                {lol.relativeTime}
                              </div>
                            )}
                          </div>

                          <div className="flex items-center gap-1.5 flex-wrap sm:pt-1">
                            <span
                              className={`text-xs font-extrabold ${
                                lol.isWin ? 'text-blue-300' : 'text-rose-300'
                              }`}
                            >
                              {lol.isWin ? 'Thắng' : 'Thua'}
                            </span>
                            {!isLevelingOrder && lol.lpChange !== 0 && (
                              <span
                                className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-mono font-black whitespace-nowrap ${
                                  lol.lpChange > 0
                                    ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                                    : 'bg-rose-500/15 text-rose-400 border border-rose-500/30'
                                }`}
                              >
                                {lol.lpChange > 0 ? (
                                  <TrendingUp size={10} className="shrink-0" />
                                ) : (
                                  <TrendingDown size={10} className="shrink-0" />
                                )}
                                {lol.lpChange > 0 ? `+${lol.lpChange}` : lol.lpChange}
                              </span>
                            )}
                          </div>

                          {lol.durationText && (
                            <div className="hidden sm:block text-[11px] font-mono text-zinc-500">
                              {lol.durationText}
                            </div>
                          )}
                        </div>

                        {/* Block 2: Champion + Spells + Runes + KDA + Items */}
                        <div className="flex flex-col gap-2 min-w-0 flex-1">
                          {/* Top Sub-row: Champion + Spells/Runes + KDA + KP/CS */}
                          <div className="flex items-center gap-3 flex-wrap sm:flex-nowrap">
                            {/* Champion Circle + Level */}
                            <div className="flex items-center gap-1.5 shrink-0">
                              <div className="relative w-11 h-11 sm:w-12 sm:h-12 shrink-0">
                                <div className="w-full h-full rounded-full overflow-hidden bg-zinc-900 ring-2 ring-white/15 shadow-md">
                                  {lol.championIconUrl ? (
                                    <img
                                      src={lol.championIconUrl}
                                      alt={lol.championName}
                                      className="w-full h-full object-cover scale-110"
                                    />
                                  ) : (
                                    <div className="w-full h-full flex items-center justify-center text-xs font-black text-zinc-400">
                                      {lol.championName.slice(0, 2)}
                                    </div>
                                  )}
                                </div>
                                {lol.champLevel !== null && (
                                  <span className="absolute -bottom-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-zinc-950 border border-zinc-700 text-[10px] font-mono font-bold text-white flex items-center justify-center shadow">
                                    {lol.champLevel}
                                  </span>
                                )}
                              </div>

                              {/* 2x2 Spells & Runes */}
                              {(lol.spell1 || lol.spell2 || lol.keystone || lol.subStyle) && (
                                <div className="flex items-center gap-1">
                                  {(lol.spell1 || lol.spell2) && (
                                    <div className="flex flex-col gap-0.5">
                                      {lol.spell1 ? (
                                        <img
                                          src={lol.spell1.url}
                                          alt={lol.spell1.name}
                                          title={lol.spell1.name}
                                          className="w-5 h-5 rounded border border-white/15 bg-zinc-900"
                                        />
                                      ) : (
                                        <div className="w-5 h-5 rounded bg-zinc-900/80 border border-white/5" />
                                      )}
                                      {lol.spell2 ? (
                                        <img
                                          src={lol.spell2.url}
                                          alt={lol.spell2.name}
                                          title={lol.spell2.name}
                                          className="w-5 h-5 rounded border border-white/15 bg-zinc-900"
                                        />
                                      ) : (
                                        <div className="w-5 h-5 rounded bg-zinc-900/80 border border-white/5" />
                                      )}
                                    </div>
                                  )}
                                  {(lol.keystone || lol.subStyle) && (
                                    <div className="flex flex-col gap-0.5">
                                      {lol.keystone ? (
                                        <div
                                          className="w-5 h-5 rounded-full bg-zinc-950 border border-amber-500/30 flex items-center justify-center p-0.5"
                                          title={lol.keystone.name}
                                        >
                                          <img
                                            src={lol.keystone.url}
                                            alt={lol.keystone.name}
                                            className="w-full h-full object-contain"
                                          />
                                        </div>
                                      ) : (
                                        <div className="w-5 h-5 rounded-full bg-zinc-900/80 border border-white/5" />
                                      )}
                                      {lol.subStyle ? (
                                        <div
                                          className="w-5 h-5 rounded-full bg-zinc-900/90 border border-white/10 flex items-center justify-center p-0.5"
                                          title={lol.subStyle.name}
                                        >
                                          <img
                                            src={lol.subStyle.url}
                                            alt={lol.subStyle.name}
                                            className="w-full h-full object-contain"
                                          />
                                        </div>
                                      ) : (
                                        <div className="w-5 h-5 rounded-full bg-zinc-900/80 border border-white/5" />
                                      )}
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>

                            {/* KDA + Ratio */}
                            <div className="min-w-0">
                              {lol.kills !== null && lol.deaths !== null && lol.assists !== null ? (
                                <>
                                  <div className="font-mono font-black text-sm sm:text-base text-white tracking-tight whitespace-nowrap">
                                    <span>{lol.kills}</span>
                                    <span className="text-zinc-500 mx-1">/</span>
                                    <span className="text-rose-400">{lol.deaths}</span>
                                    <span className="text-zinc-500 mx-1">/</span>
                                    <span>{lol.assists}</span>
                                  </div>
                                  {lol.kdaRatioText && (
                                    <div className={`text-[11px] font-semibold ${kdaRatioColor}`}>
                                      {lol.kdaRatioText}
                                    </div>
                                  )}
                                </>
                              ) : (
                                <div className="text-sm font-bold text-white truncate">
                                  {lol.championName}
                                </div>
                              )}
                            </div>

                            {/* KP% & CS (only when real API detail exists) */}
                            {lol.hasRichDetail && (
                              <div className="sm:ml-auto text-left sm:text-right text-[11px] text-zinc-400 space-y-0.5 pl-3 border-l border-white/[0.06] shrink-0">
                                {lol.kpPercent !== null && (
                                  <div className="whitespace-nowrap">
                                    Tham gia hạ gục{' '}
                                    <span className="font-mono font-bold text-rose-300">
                                      {lol.kpPercent}%
                                    </span>
                                  </div>
                                )}
                                {lol.csTotal !== null && (
                                  <div className="whitespace-nowrap font-mono text-zinc-300">
                                    CS <b className="text-white">{lol.csTotal}</b>
                                    {lol.csPerMin ? (
                                      <span className="text-zinc-500"> ({lol.csPerMin})</span>
                                    ) : null}
                                  </div>
                                )}
                              </div>
                            )}
                          </div>

                          {/* Bottom Sub-row: 6 Items + Trinket + MultiKill / MVP Badges */}
                          {(() => {
                            let displayFallbackNote = !lol.hasRichDetail ? lol.fallbackNote : '';
                            if (displayFallbackNote && lol.kills !== null && lol.deaths !== null && lol.assists !== null) {
                              const kdaNoteMatch = displayFallbackNote.match(/^KDA:\s*\d+\/\d+\/\d+(?:\s*\(([^)]+)\))?$/i);
                              if (kdaNoteMatch) {
                                displayFallbackNote = kdaNoteMatch[1]?.trim() || '';
                              }
                            }
                            if (!(lol.items.length > 0 || lol.multiKillLabel || lol.mvpBadge || displayFallbackNote)) {
                              return null;
                            }
                            return (
                            <div className="flex items-center justify-between gap-2 flex-wrap">
                              {/* 6 Items + Trinket */}
                              {lol.items.length > 0 && (
                                <div className="flex items-center gap-1">
                                  {lol.items.map((itemId, i) => (
                                    <div
                                      key={i}
                                      className={`w-6 h-6 rounded-md overflow-hidden border ${
                                        itemId > 0
                                          ? 'border-white/15 bg-zinc-900'
                                          : lol.isWin
                                          ? 'border-blue-500/15 bg-blue-950/30'
                                          : 'border-rose-500/15 bg-rose-950/30'
                                      }`}
                                    >
                                      {itemId > 0 && (
                                        <img
                                          src={`https://ddragon.leagueoflegends.com/cdn/${dDragonVersion}/img/item/${itemId}.png`}
                                          alt={`Item ${itemId}`}
                                          className="w-full h-full object-cover"
                                        />
                                      )}
                                    </div>
                                  ))}
                                  {/* Trinket */}
                                  <div className="w-6 h-6 rounded-full overflow-hidden border border-white/15 bg-zinc-900 ml-0.5">
                                    {lol.trinket ? (
                                      <img
                                        src={`https://ddragon.leagueoflegends.com/cdn/${dDragonVersion}/img/item/${lol.trinket}.png`}
                                        alt="Trinket"
                                        className="w-full h-full object-cover"
                                      />
                                    ) : null}
                                  </div>
                                </div>
                              )}

                              {/* Multi-kill & MVP/ACE Badges */}
                              {(lol.multiKillLabel || lol.mvpBadge) && (
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  {lol.multiKillLabel && (
                                    <span className="px-2 py-0.5 rounded-full bg-rose-500/20 border border-rose-500/40 text-rose-300 text-[10px] font-extrabold whitespace-nowrap">
                                      {lol.multiKillLabel}
                                    </span>
                                  )}
                                  {lol.mvpBadge && (
                                    <span
                                      className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wide whitespace-nowrap border ${
                                        lol.mvpBadge === 'MVP'
                                          ? 'bg-amber-500/20 border-amber-400/45 text-amber-300'
                                          : 'bg-purple-500/20 border-purple-400/45 text-purple-300'
                                      }`}
                                    >
                                      {lol.mvpBadge}
                                    </span>
                                  )}
                                </div>
                              )}

                              {displayFallbackNote && (
                                <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-white/[0.04] border border-white/10 text-[11px] font-mono text-zinc-300 truncate max-w-full">
                                  {displayFallbackNote}
                                </span>
                              )}
                            </div>
                            );
                          })()}
                        </div>
                      </div>

                      {/* Right Action Buttons */}
                      <div className="flex items-center justify-end pt-2 lg:pt-0 border-t lg:border-t-0 border-white/5 shrink-0">
                        {renderActionButtons(match)}
                      </div>
                    </div>
                  </motion.div>
                );
              }

              /* ===================== 3. AOV & OTHER GAMES CARD ===================== */
              const isWin = match.result === 'WIN';
              const aovHeroImg = isAov ? resolveAovHeroImage(match.champion) : null;
              return (
                <motion.div
                  key={match._id || idx}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  transition={{ duration: 0.25, delay: Math.min(idx * 0.03, 0.2) }}
                  className={`relative flex flex-col sm:flex-row sm:items-center justify-between pl-4 pr-3.5 py-3 rounded-xl border overflow-hidden gap-3 ${
                    isWin
                      ? 'bg-gradient-to-r from-emerald-950/35 via-zinc-950 to-zinc-950 border-emerald-500/20'
                      : 'bg-gradient-to-r from-rose-950/35 via-zinc-950 to-zinc-950 border-rose-500/20'
                  }`}
                >
                  <div
                    className={`absolute left-0 top-0 bottom-0 w-1 ${
                      isWin ? 'bg-emerald-500' : 'bg-rose-500'
                    }`}
                  />
                  <div className="flex items-center gap-3 min-w-0">
                    {aovHeroImg ? (
                      <img
                        src={aovHeroImg}
                        alt={match.champion}
                        className="w-10 h-10 rounded-xl object-cover shrink-0 border border-white/15 bg-zinc-900"
                      />
                    ) : (
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center text-xs font-black shrink-0 border ${
                          isWin
                            ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400'
                            : 'bg-rose-500/15 border-rose-500/30 text-rose-400'
                        }`}
                      >
                        {isWin ? 'W' : 'L'}
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-bold text-white truncate">
                          {match.champion || (isAov ? 'Đấu Hạng Liên Quân' : 'Trận đấu')}
                        </span>
                        <span
                          className={`text-[10px] font-extrabold uppercase px-1.5 py-0.5 rounded border ${
                            isWin
                              ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                              : 'bg-rose-500/15 border-rose-500/30 text-rose-300'
                          }`}
                        >
                          {isWin ? 'Thắng' : 'Thua'}
                        </span>
                      </div>
                      <div className="text-xs text-zinc-400 mt-0.5">
                        {match.mode || (isAov ? 'Đấu Hạng' : '')} •{' '}
                        {new Date(match.timestamp).toLocaleString('vi-VN')}
                      </div>
                      {match.reason && (
                        <div className="text-xs text-zinc-500 mt-0.5 italic line-clamp-1">
                          {match.reason}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3 border-t sm:border-t-0 border-white/5 pt-2.5 sm:pt-0 shrink-0">
                    <div
                      className={`text-sm font-mono font-black whitespace-nowrap ${
                        match.lp_change >= 0 ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {match.lp_change > 0 ? '+' : ''}
                      {match.lp_change}
                      {isAov ? ' Sao' : ''}
                    </div>
                    {renderActionButtons(match)}
                  </div>
                </motion.div>
              );
            })
          ) : (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center py-8 text-zinc-500 border border-dashed border-zinc-800 rounded-xl"
            >
              Chưa có trận đấu nào được cập nhật.
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
