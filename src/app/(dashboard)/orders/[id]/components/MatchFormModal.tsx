'use client';

import React, { useState } from 'react';
import { Swords, X, Search, Loader2, History, RefreshCw, ExternalLink, HelpCircle, ChevronDown, ChevronUp, Sparkles, CheckCircle2, AlertCircle, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { getValorantTrackerUrl } from './orderHelpers';
import AovHeroAutocomplete from './AovHeroAutocomplete';

export interface AovCustomMatchRow {
  id: string;
  champion: string;
  result: 'WIN' | 'LOSS';
  stars: number;
  reason?: string;
}

interface MatchFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  editingMatchId: string | null;
  order: any;
  riotMatchId: string;
  setRiotMatchId: (val: string) => void;
  isFetchingRiot: boolean;
  onFetchRiotMatch: () => void;
  recentMatches: string[];
  recentMatchDetails?: any[];
  onRefreshRecentMatches: () => void;
  matchForm: {
    champion: string;
    result: string;
    lp_change: string | number;
    reason: string;
    mode?: string;
  };
  setMatchForm: React.Dispatch<React.SetStateAction<any>>;
  isAddingMatch: boolean;
  onSaveMatch: (e: React.FormEvent) => void;
  onQuickAddAovMatches?: (payload: {
    result: 'WIN' | 'LOSS';
    count: number;
    champion?: string;
    starsPerMatch?: number;
    reason?: string;
  }) => Promise<void> | void;
  onSaveAovCustomMatches?: (rows: AovCustomMatchRow[], sharedNote?: string) => Promise<void> | void;
  isQuickAddingAov?: boolean;
}

export default function MatchFormModal({
  isOpen,
  onClose,
  editingMatchId,
  order,
  riotMatchId,
  setRiotMatchId,
  isFetchingRiot,
  onFetchRiotMatch,
  recentMatches,
  recentMatchDetails = [],
  onRefreshRecentMatches,
  matchForm,
  setMatchForm,
  isAddingMatch,
  onSaveMatch,
  onQuickAddAovMatches,
  onSaveAovCustomMatches,
  isQuickAddingAov = false,
}: MatchFormModalProps) {
  const [showGuide, setShowGuide] = useState(false);
  const [aovRows, setAovRows] = useState<AovCustomMatchRow[]>([
    { id: 'row-1', champion: '', result: 'WIN', stars: 1 },
  ]);
  const [aovSharedNote, setAovSharedNote] = useState('');

  const addAovRows = (count: number) => {
    setAovRows((prev) => {
      const next = [...prev];
      const baseTs = Date.now();
      for (let i = 0; i < count; i++) {
        next.push({
          id: `row-${baseTs}-${i}-${Math.random().toString(36).slice(2, 6)}`,
          champion: '',
          result: 'WIN',
          stars: 1,
        });
      }
      return next.slice(0, 15);
    });
  };

  const resetAovRowsToCount = (count: number) => {
    const baseTs = Date.now();
    setAovRows(
      Array.from({ length: count }).map((_, i) => ({
        id: `row-${baseTs}-${i}`,
        champion: '',
        result: 'WIN',
        stars: 1,
      }))
    );
  };

  const updateAovRow = (id: string, patch: Partial<AovCustomMatchRow>) => {
    setAovRows((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  };

  const removeAovRow = (id: string) => {
    setAovRows((prev) => (prev.length > 1 ? prev.filter((r) => r.id !== id) : prev));
  };

  const existingMatchIds = React.useMemo(() => {
    const ids = new Set<string>();
    const historyList = Array.isArray(order?.match_history) ? order.match_history : [];
    const detailsList = Array.isArray(order?.details?.matches) ? order.details.matches : [];
    [...historyList, ...detailsList].forEach((m: any) => {
      const candidates = [
        m?.riotMatchId,
        m?.matchId,
        m?.detail?.metadata?.matchid,
        m?.detail?.metadata?.matchId,
      ];
      candidates.forEach((c) => {
        if (c && String(c).trim()) ids.add(String(c).trim());
      });
    });
    return ids;
  }, [order?.match_history, order?.details?.matches]);

  if (!isOpen) return null;

  const upperGameCode = String(
    order?.snapshot?.gameCode ||
      order?.details?.game ||
      order?.details?.gameCode ||
      ''
  ).toUpperCase();
  const isValorant = upperGameCode.includes('VAL');
  const isAov =
    upperGameCode === 'AOV' ||
    upperGameCode.includes('LIENQUAN') ||
    upperGameCode.includes('LQM') ||
    upperGameCode.includes('ARENA_OF_VALOR');

  const pointUnit = isValorant ? 'RR' : isAov ? 'Sao' : 'LP';
  const normalizedRiotId = String(riotMatchId || '').trim();
  const isDuplicateMatchId = !editingMatchId && Boolean(normalizedRiotId) && existingMatchIds.has(normalizedRiotId);
  const parsedLpChange = Number(matchForm.lp_change);
  const isInvalidNegativeWin =
    matchForm.result === 'WIN' &&
    matchForm.lp_change !== '' &&
    !Number.isNaN(parsedLpChange) &&
    parsedLpChange < 0;

  const rawQueue = String(
    order?.details?.queueType || order?.details?.queue_type || order?.serviceType || ''
  ).toUpperCase();
  const isFlex = rawQueue.includes('FLEX') || rawQueue.includes('LINH');
  const queueBadge = isFlex ? 'Linh Hoạt' : 'Đơn / Đôi';

  const formatTimeAgo = (timestamp?: number | null) => {
    if (!timestamp) return '';
    const diffSec = Math.floor((Date.now() - timestamp) / 1000);
    if (diffSec < 60) return 'Vừa xong';
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return `${diffMin} phút trước`;
    const diffHour = Math.floor(diffMin / 60);
    if (diffHour < 24) return `${diffHour} giờ trước`;
    const diffDay = Math.floor(diffHour / 24);
    return `${diffDay} ngày trước`;
  };

  const handleSelectMatch = (detail: any) => {
    if (existingMatchIds.has(String(detail.matchId || '').trim())) {
      toast.warning('Trận đấu này đã có trong danh sách Tiến độ & Trận đấu, không thể chọn trùng!');
      return;
    }
    const nextResult = detail.result || matchForm.result;
    setRiotMatchId(detail.matchId);
    setMatchForm((prev: any) => {
      const currentLp = Number(prev.lp_change);
      const safeLp =
        nextResult === 'WIN' && prev.lp_change !== '' && !Number.isNaN(currentLp) && currentLp < 0
          ? String(Math.abs(currentLp))
          : prev.lp_change;
      return {
        ...prev,
        champion: detail.agent !== 'Unknown' ? detail.agent : prev.champion,
        result: nextResult,
        lp_change: safeLp,
        reason: `${detail.map} (${detail.score}) • KDA: ${detail.kda}`,
      };
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-3 sm:p-4 animate-in fade-in duration-200">
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-lg max-h-[92vh] sm:max-h-[88vh] flex flex-col shadow-2xl animate-in zoom-in-95 duration-200 overflow-hidden">
        {/* Modal Header cố định */}
        <div className="flex justify-between items-center px-5 py-4 border-b border-zinc-800/80 shrink-0 bg-zinc-900/90 backdrop-blur-md">
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            <Swords className="w-5 h-5 text-blue-500" />
            {editingMatchId ? 'Chỉnh sửa trận đấu' : 'Cập nhật trận đấu'}
          </h3>
          <button
            onClick={onClose}
            className="text-zinc-400 hover:text-white p-1 rounded-lg hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Scrollable Modal Content */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {/* Riot Match Fetcher (Only for new matches of Riot games, hidden for AOV) */}
          {!editingMatchId && !isAov && (
            <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium text-zinc-300">
                {isValorant ? 'Match ID Valorant' : 'Match ID'}
              </label>
              {isValorant && (
                <button
                  type="button"
                  onClick={() => setShowGuide(!showGuide)}
                  className="text-amber-400 hover:text-amber-300 flex items-center gap-1 text-[11px] font-medium transition-colors cursor-pointer"
                >
                  <HelpCircle size={13} />
                  <span>Lấy Match ID ở đâu?</span>
                  {showGuide ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                </button>
              )}
            </div>

            {/* Guide Tooltip / Explainer for Valorant Boosters */}
            {showGuide && isValorant && (
              <div className="bg-amber-950/20 border border-amber-500/25 rounded-xl p-3 text-[11.5px] text-zinc-300 space-y-2 animate-in fade-in duration-200">
                <div className="font-semibold text-amber-400 flex items-center gap-1.5">
                  <Sparkles size={13} />
                  <span>3 cách lấy Match ID Valorant cực nhanh:</span>
                </div>
                <div className="space-y-1.5 pl-1 leading-relaxed text-zinc-300">
                  <div className="flex items-start gap-1.5">
                    <span className="w-4 h-4 rounded-full bg-blue-500/20 text-blue-400 font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5">1</span>
                    <div>
                      <strong className="text-white">Cách 1 (Nhanh nhất - 1 chạm):</strong> Bấm chọn 1 mã trận trong danh sách <span className="text-blue-400 font-medium">"Trận đấu gần đây"</span> bên dưới, hệ thống sẽ tự điền và tự lấy Đặc vụ, Thắng/Thua, RR.
                    </div>
                  </div>
                  <div className="flex items-start gap-1.5">
                    <span className="w-4 h-4 rounded-full bg-rose-500/20 text-rose-400 font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5">2</span>
                    <div>
                      <strong className="text-white">Cách 2 (Qua Tracker.gg):</strong> Bấm nút <span className="text-rose-400 font-medium">"Mở Tracker.gg"</span> bên dưới &gt; Chọn trận đấu vừa đánh &gt; Copy mã trận (dãy số UUID dạng <code className="bg-black/50 text-amber-300 px-1 py-0.5 rounded text-[10px] font-mono">ba7a9a92-...</code>) trên thanh URL trình duyệt &gt; Dán vào ô rồi bấm <span className="text-blue-400 font-medium">"Lấy Info"</span>.
                    </div>
                  </div>
                  <div className="flex items-start gap-1.5">
                    <span className="w-4 h-4 rounded-full bg-emerald-500/20 text-emerald-400 font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5">3</span>
                    <div>
                      <strong className="text-white">Cách 3 (Khi trận vừa xong):</strong> Nếu trận vừa đánh xong chưa hiện, bấm nút <span className="text-blue-400 font-medium">"Quét lại"</span> <RefreshCw className="inline w-3 h-3 text-blue-400" /> để đồng bộ danh sách mới nhất từ Riot.
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                placeholder={
                  isValorant
                    ? 'Nhập Match ID Valorant (VD: ba7a9a92-be79-494e-bdad-483131edb85c)'
                    : 'Nhập Match ID (VD: 1640656388 hoặc VN2_1640656388)'
                }
                className="flex-1 bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-white font-mono focus:border-blue-500 outline-none"
                value={riotMatchId}
                onChange={(e) => setRiotMatchId(e.target.value)}
              />
              <button
                type="button"
                onClick={onFetchRiotMatch}
                disabled={isFetchingRiot}
                className="bg-blue-600 hover:bg-blue-500 text-white px-3.5 py-2 rounded-lg text-sm font-bold flex items-center justify-center gap-2 w-full sm:w-auto transition-colors disabled:opacity-50 cursor-pointer"
              >
                {isFetchingRiot ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                Lấy Info
              </button>
            </div>

            <div className="bg-zinc-950/80 border border-white/5 rounded-xl p-2.5 space-y-1.5">
              <div className="text-[11px] font-semibold text-zinc-400 flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-zinc-200">
                  <History className="w-3.5 h-3.5 text-blue-400" />
                  Trận đấu gần đây ({queueBadge}): <strong className="text-blue-400">{recentMatches.length}</strong>
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onRefreshRecentMatches}
                    title="Tải lại danh sách trận từ Riot"
                    className="text-zinc-400 hover:text-blue-400 transition-colors p-0.5 cursor-pointer"
                  >
                    <RefreshCw className="w-3 h-3" />
                  </button>
                  <span className="text-[10px] text-zinc-500">Bấm để tự điền</span>
                </div>
              </div>
              {recentMatchDetails && recentMatchDetails.length > 0 ? (
                <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                  {recentMatchDetails.slice(0, 10).map((d) => {
                    const isSelected = riotMatchId === d.matchId;
                    const isAlreadyAdded = existingMatchIds.has(d.matchId);
                    const isWin = d.result === 'WIN';

                    return (
                      <div
                        key={d.matchId}
                        onClick={() => handleSelectMatch(d)}
                        className={`w-full p-2.5 rounded-xl border text-left transition-all flex items-center justify-between gap-3 ${
                          isAlreadyAdded
                            ? 'bg-zinc-900/40 border-zinc-800/60 opacity-55 cursor-not-allowed'
                            : isSelected
                            ? 'bg-blue-950/40 border-blue-500 shadow-md shadow-blue-500/10 cursor-pointer'
                            : 'bg-zinc-900/70 border-zinc-800 hover:border-zinc-700 hover:bg-zinc-850 cursor-pointer'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          {/* Win/Loss Tag */}
                          <span
                            className={`px-1.5 py-0.5 rounded text-[10px] font-extrabold tracking-wide shrink-0 ${
                              isWin
                                ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                                : 'bg-rose-500/15 text-rose-400 border border-rose-500/30'
                            }`}
                          >
                            {isWin ? 'THẮNG' : 'THUA'}
                          </span>

                          {/* Agent & Map & Score */}
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="font-bold text-white text-xs truncate">
                                {d.agent}
                              </span>
                              <span className="text-[11px] text-zinc-400">
                                {d.map}
                              </span>
                              <span className="text-[10px] font-mono px-1 rounded bg-zinc-800 text-zinc-300">
                                {d.score}
                              </span>
                            </div>
                            <div className="text-[10px] text-zinc-500 flex items-center gap-2 mt-0.5">
                              <span>KDA: <strong className="text-zinc-400 font-mono">{d.kda || '--'}</strong></span>
                              {d.durationMinutes > 0 && <span>• {d.durationMinutes} phút</span>}
                            </div>
                          </div>
                        </div>

                        {/* Status / Time / Action */}
                        <div className="text-right shrink-0 flex flex-col items-end gap-1">
                          <span className="text-[10px] text-zinc-400">
                            {formatTimeAgo(d.gameStart)}
                          </span>
                          {isAlreadyAdded ? (
                            <span className="inline-flex items-center gap-1 text-[10px] text-emerald-400 font-medium bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-500/20">
                              <CheckCircle2 size={10} />
                              Đã nhập
                            </span>
                          ) : isSelected ? (
                            <span className="text-[10px] text-blue-400 font-bold bg-blue-500/20 px-1.5 py-0.5 rounded border border-blue-500/30">
                              Đang chọn
                            </span>
                          ) : (
                            <span className="text-[10px] text-zinc-500 hover:text-blue-400">
                              Bấm để điền
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : recentMatches.length > 0 ? (
                /* Fallback cho LMHT hoặc khi chỉ có chuỗi match ID */
                <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto pr-1">
                  {recentMatches.slice(0, 10).map((mId) => {
                    const isAlreadyAdded = existingMatchIds.has(mId);
                    return (
                      <button
                        key={mId}
                        type="button"
                        disabled={isAlreadyAdded}
                        onClick={() => {
                          if (isAlreadyAdded) {
                            toast.warning('Trận đấu này đã có trong danh sách, không thể thêm trùng!');
                            return;
                          }
                          setRiotMatchId(mId);
                        }}
                        className={`text-[11px] font-mono px-2 py-1 rounded border transition-colors flex items-center gap-1 ${
                          isAlreadyAdded
                            ? 'bg-zinc-900/50 text-zinc-500 border-white/5 opacity-55 cursor-not-allowed'
                            : riotMatchId === mId
                            ? 'bg-blue-600/30 text-blue-300 border-blue-500/50 font-bold cursor-pointer'
                            : 'bg-zinc-900 text-zinc-300 border-white/5 hover:border-blue-500/30 hover:text-white cursor-pointer'
                        }`}
                      >
                        {isAlreadyAdded && <CheckCircle2 size={10} className="text-emerald-400" />}
                        <span>{mId}</span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="text-[11px] text-zinc-500 py-0.5 italic flex items-center justify-between">
                  <span>Chưa có trận {queueBadge} gần đây của tài khoản này.</span>
                  <button
                    type="button"
                    onClick={onRefreshRecentMatches}
                    className="text-blue-400 hover:underline text-[10px] cursor-pointer"
                  >
                    Quét lại
                  </button>
                </div>
              )}

              {isValorant && order.details?.ingame_name && (
                <div className="pt-1.5 border-t border-zinc-800/60 flex items-center justify-between text-[11px]">
                  <span className="text-zinc-500">Xem trực tiếp từ Tracker.gg:</span>
                  <a
                    href={getValorantTrackerUrl(order.details.ingame_name, 'matches')}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-rose-400 hover:underline flex items-center gap-1 font-semibold"
                  >
                    <span>Mở Tracker.gg (/matches)</span>
                    <ExternalLink size={10} />
                  </a>
                </div>
              )}
            </div>
          </div>
        )}

        {isAov ? (
          editingMatchId ? (
            /* CHỈNH SỬA 1 TRẬN AOV */
            <form onSubmit={onSaveMatch} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                  Tướng Liên Quân (Gõ + Tab để chọn nhanh)
                </label>
                <AovHeroAutocomplete
                  value={matchForm.champion}
                  onChange={(val) => setMatchForm((prev: any) => ({ ...prev, champion: val }))}
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() =>
                    setMatchForm((prev: any) => ({
                      ...prev,
                      result: 'WIN',
                      lp_change: Number(prev.lp_change) <= 0 ? '1' : prev.lp_change,
                    }))
                  }
                  className={`py-2.5 rounded-xl font-bold text-xs border transition-all cursor-pointer ${
                    matchForm.result === 'WIN'
                      ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                      : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-white'
                  }`}
                >
                  Thắng (Win)
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setMatchForm((prev: any) => ({
                      ...prev,
                      result: 'LOSS',
                      lp_change: Number(prev.lp_change) > 0 ? '-1' : prev.lp_change,
                    }))
                  }
                  className={`py-2.5 rounded-xl font-bold text-xs border transition-all cursor-pointer ${
                    matchForm.result === 'LOSS'
                      ? 'bg-rose-500/20 border-rose-500/50 text-rose-300'
                      : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-white'
                  }`}
                >
                  Thua (Loss)
                </button>
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                  Số Sao trận này
                </label>
                <div className="flex items-center gap-2">
                  {(matchForm.result === 'WIN' ? [1, 2, 3] : [-1, 0]).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setMatchForm((prev: any) => ({ ...prev, lp_change: String(s) }))}
                      className={`px-3 py-2 rounded-lg text-xs font-mono font-bold border transition-all cursor-pointer ${
                        Number(matchForm.lp_change) === s
                          ? 'bg-blue-600/25 border-blue-500/60 text-blue-300'
                          : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-white'
                      }`}
                    >
                      {s > 0 ? `+${s}` : s} Sao
                    </button>
                  ))}
                  <input
                    type="number"
                    min={matchForm.result === 'WIN' ? 0 : undefined}
                    value={matchForm.lp_change}
                    onChange={(e) => setMatchForm((prev: any) => ({ ...prev, lp_change: e.target.value }))}
                    className="w-20 bg-zinc-950 border border-zinc-700 rounded-lg px-2.5 py-2 text-xs font-mono text-white outline-none focus:border-blue-500"
                    required
                  />
                </div>
              </div>

              <input
                type="text"
                placeholder="Ghi chú nhanh (Tùy chọn — VD: MVP 12/1/5)"
                className="w-full bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-2.5 text-sm text-white focus:border-blue-500 outline-none"
                value={matchForm.reason}
                onChange={(e) => setMatchForm((prev: any) => ({ ...prev, reason: e.target.value }))}
              />

              <button
                type="submit"
                disabled={isAddingMatch || isInvalidNegativeWin}
                className="w-full py-3 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl transition-colors flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
              >
                {isAddingMatch ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Lưu thay đổi'}
              </button>
            </form>
          ) : (
            /* NHẬP NHIỀU TRẬN AOV ĐỘC LẬP (MỖI TRẬN CHỌN RIÊNG TƯỚNG, THẮNG/THUA, +1/+2/+3 SAO HOẶC -1/0 SAO) */
            (() => {
              const totalWins = aovRows.filter((r) => r.result === 'WIN').length;
              const totalLosses = aovRows.length - totalWins;
              const totalStars = aovRows.reduce((sum, r) => sum + (Number(r.stars) || 0), 0);
              const hasInvalidRow = aovRows.some((r) => r.result === 'WIN' && Number(r.stars) < 0);

              return (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (hasInvalidRow) return;
                    if (onSaveAovCustomMatches) {
                      await onSaveAovCustomMatches(aovRows, aovSharedNote.trim());
                      setAovRows([{ id: `row-${Date.now()}`, champion: '', result: 'WIN', stars: 1 }]);
                      setAovSharedNote('');
                      onClose();
                    }
                  }}
                  className="space-y-3.5"
                >
                  {/* Thanh chọn nhanh số lượng hàng */}
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                      Danh sách trận ({aovRows.length} trận)
                    </span>
                    <div className="flex items-center gap-1.5">
                      {[1, 3, 5].map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => resetAovRowsToCount(preset)}
                          className={`px-2 py-1 rounded-md text-[11px] font-bold border transition-colors cursor-pointer ${
                            aovRows.length === preset
                              ? 'bg-blue-600/25 border-blue-500/60 text-blue-300'
                              : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-white'
                          }`}
                        >
                          {preset} trận
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => addAovRows(1)}
                        className="px-2 py-1 rounded-md text-[11px] font-bold bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-700 inline-flex items-center gap-0.5 cursor-pointer"
                        title="Thêm 1 hàng trận đấu"
                      >
                        <Plus className="w-3 h-3" />
                        <span>Thêm</span>
                      </button>
                    </div>
                  </div>

                  {/* Gợi ý thao tác bàn phím */}
                  <div className="text-[11px] text-zinc-500 bg-zinc-950/70 border border-zinc-800/80 rounded-lg px-3 py-1.5 flex items-center justify-between gap-2 flex-wrap">
                    <span>
                      Mẹo: Gõ vài chữ tên tướng rồi bấm <kbd className="px-1 py-0.5 rounded bg-zinc-800 text-zinc-300 font-mono text-[10px]">Tab</kbd> để chọn nhanh. Chỉnh riêng <b className="text-zinc-300">W/L</b> và <b className="text-zinc-300">+1/+2/+3 Sao</b> cho từng trận.
                    </span>
                  </div>

                  {/* Danh sách từng trận chỉnh độc lập */}
                  <div className="space-y-2">
                    {aovRows.map((row, idx) => {
                      const isWin = row.result === 'WIN';
                      const starPresets = isWin ? [1, 2, 3] : [-1, 0];
                      return (
                        <div
                          key={row.id}
                          className={`p-2.5 rounded-xl border space-y-2 transition-colors ${
                            isWin
                              ? 'bg-emerald-950/15 border-emerald-500/20'
                              : 'bg-rose-950/15 border-rose-500/20'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <span className="w-6 h-6 rounded-md bg-zinc-900 border border-zinc-800 text-[11px] font-mono font-bold text-zinc-400 flex items-center justify-center shrink-0">
                              #{idx + 1}
                            </span>

                            <div className="flex-1 min-w-0">
                              <AovHeroAutocomplete
                                compact
                                value={row.champion}
                                onChange={(val) => updateAovRow(row.id, { champion: val })}
                                placeholder="Tên tướng (tùy chọn) + Tab"
                              />
                            </div>

                            {aovRows.length > 1 && (
                              <button
                                type="button"
                                tabIndex={-1}
                                onClick={() => removeAovRow(row.id)}
                                className="p-1.5 rounded-lg text-zinc-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors shrink-0 cursor-pointer"
                                title="Xóa trận này"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>

                          {/* Hàng dưới: Toggle Thắng/Thua + Chọn nhanh Sao (+1/+2/+3 hoặc -1/0) */}
                          <div className="flex items-center justify-between gap-2 flex-wrap pl-8">
                            <div className="inline-flex rounded-lg overflow-hidden border border-zinc-800 bg-zinc-950">
                              <button
                                type="button"
                                onClick={() =>
                                  updateAovRow(row.id, {
                                    result: 'WIN',
                                    stars: row.stars <= 0 ? 1 : row.stars,
                                  })
                                }
                                className={`px-2.5 py-1 text-[11px] font-bold transition-colors cursor-pointer ${
                                  isWin
                                    ? 'bg-emerald-500/25 text-emerald-300'
                                    : 'text-zinc-500 hover:text-zinc-300'
                                }`}
                              >
                                Thắng
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  updateAovRow(row.id, {
                                    result: 'LOSS',
                                    stars: row.stars > 0 ? -1 : row.stars,
                                  })
                                }
                                className={`px-2.5 py-1 text-[11px] font-bold transition-colors cursor-pointer ${
                                  !isWin
                                    ? 'bg-rose-500/25 text-rose-300'
                                    : 'text-zinc-500 hover:text-zinc-300'
                                }`}
                              >
                                Thua
                              </button>
                            </div>

                            <div className="flex items-center gap-1">
                              {starPresets.map((s) => (
                                <button
                                  key={s}
                                  type="button"
                                  onClick={() => updateAovRow(row.id, { stars: s })}
                                  title={
                                    s === 0
                                      ? 'Thua có Thẻ bảo hộ sao (0 Sao)'
                                      : s > 1
                                      ? `Thắng cộng ${s} Sao (MVP / Chuỗi thắng)`
                                      : undefined
                                  }
                                  className={`px-2 py-1 rounded-md text-[11px] font-mono font-bold border transition-colors cursor-pointer ${
                                    row.stars === s
                                      ? isWin
                                        ? 'bg-emerald-500/25 border-emerald-400/50 text-emerald-200'
                                        : 'bg-rose-500/25 border-rose-400/50 text-rose-200'
                                      : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-white'
                                  }`}
                                >
                                  {s > 0 ? `+${s}` : s}
                                </button>
                              ))}
                              <input
                                type="number"
                                min={isWin ? 0 : undefined}
                                value={row.stars}
                                onChange={(e) =>
                                  updateAovRow(row.id, { stars: Number(e.target.value) })
                                }
                                className="w-12 bg-zinc-950 border border-zinc-700 rounded-md px-1.5 py-1 text-[11px] font-mono text-center text-white outline-none focus:border-blue-500"
                                title="Nhập số Sao tùy chỉnh"
                              />
                              <span className="text-[10px] text-zinc-500 font-medium">Sao</span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Ghi chú chung tùy chọn */}
                  <input
                    type="text"
                    placeholder="Ghi chú chung (Tùy chọn — VD: Chuỗi thắng đêm, có 1 trận MVP +2 Sao)"
                    className="w-full bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-2 text-xs text-white focus:border-blue-500 outline-none"
                    value={aovSharedNote}
                    onChange={(e) => setAovSharedNote(e.target.value)}
                  />

                  {/* Tổng kết nhanh + Nút Lưu */}
                  <div className="flex items-center justify-between text-xs px-3 py-2 rounded-xl bg-zinc-950/90 border border-zinc-800">
                    <div className="flex items-center gap-2 font-mono font-bold">
                      <span className="text-emerald-400">{totalWins} Thắng</span>
                      <span className="text-zinc-600">/</span>
                      <span className="text-rose-400">{totalLosses} Thua</span>
                    </div>
                    <div
                      className={`font-mono font-black ${
                        totalStars >= 0 ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      Tổng: {totalStars > 0 ? `+${totalStars}` : totalStars} Sao
                    </div>
                  </div>

                  {hasInvalidRow && (
                    <p className="text-xs text-rose-400 flex items-center gap-1.5 font-medium">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>Trận Thắng không thể điền số Sao là số âm!</span>
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={isAddingMatch || isQuickAddingAov || hasInvalidRow}
                    className="w-full py-3 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl transition-colors flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer shadow-lg shadow-blue-500/25"
                  >
                    {isAddingMatch || isQuickAddingAov ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                      `Lưu ${aovRows.length} trận đấu (${totalStars > 0 ? `+${totalStars}` : totalStars} Sao)`
                    )}
                  </button>
                </form>
              );
            })()
          )
        ) : (
          <form onSubmit={onSaveMatch} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <input
              type="text"
              placeholder={isValorant ? "Đặc vụ (VD: Jett, Reyna)" : "Tướng (VD: Lee Sin)"}
              className="bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-3 text-sm text-white focus:border-blue-500 outline-none"
              value={matchForm.champion}
              onChange={(e) => setMatchForm((prev: any) => ({ ...prev, champion: e.target.value }))}
              required
            />
            <select
              className="bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-3 text-sm text-white focus:border-blue-500 outline-none"
              value={matchForm.result}
              onChange={(e) => {
                const nextResult = e.target.value;
                setMatchForm((prev: any) => {
                  const curVal = Number(prev.lp_change);
                  const nextLp =
                    nextResult === 'WIN' && prev.lp_change !== '' && !Number.isNaN(curVal) && curVal < 0
                      ? String(Math.abs(curVal))
                      : prev.lp_change;
                  return { ...prev, result: nextResult, lp_change: nextLp };
                });
              }}
            >
              <option value="WIN">Thắng (Win)</option>
              <option value="LOSS">Thua (Loss)</option>
            </select>
          </div>
          <div className="space-y-1.5">
            <input
              type="number"
              min={matchForm.result === 'WIN' ? 0 : undefined}
              placeholder={
                matchForm.result === 'WIN'
                  ? `Điểm (+${pointUnit}, bắt buộc ≥ 0)`
                  : `Điểm (+/- ${pointUnit})`
              }
              className={`w-full bg-zinc-950 border rounded-lg px-3 py-3 text-sm text-white outline-none transition-colors ${
                isInvalidNegativeWin
                  ? 'border-rose-500 focus:border-rose-500'
                  : 'border-zinc-700 focus:border-blue-500'
              }`}
              value={matchForm.lp_change}
              onChange={(e) => setMatchForm((prev: any) => ({ ...prev, lp_change: e.target.value }))}
              required
            />
            {isInvalidNegativeWin && (
              <p className="text-xs text-rose-400 flex items-center gap-1.5 font-medium">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>Trận đấu Thắng (WIN) không thể điền giá trị {pointUnit} là số âm!</span>
              </p>
            )}
          </div>
          {isDuplicateMatchId && (
            <div className="p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300 flex items-center gap-2 font-medium">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
              <span>Match ID này đã tồn tại trong danh sách Tiến độ & Trận đấu. Không thể thêm trùng!</span>
            </div>
          )}
          <input
            type="text"
            placeholder="Ghi chú (Tùy chọn)"
            className="w-full bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-3 text-sm text-white focus:border-blue-500 outline-none"
            value={matchForm.reason}
            onChange={(e) => setMatchForm((prev: any) => ({ ...prev, reason: e.target.value }))}
          />

          <button
            type="submit"
            disabled={isAddingMatch || isDuplicateMatchId || isInvalidNegativeWin}
            className="w-full py-3 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl transition-colors flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed mt-2 cursor-pointer shadow-lg shadow-blue-500/25"
          >
            {isAddingMatch ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : editingMatchId ? (
              'Lưu thay đổi'
            ) : (
              'Thêm trận đấu'
            )}
          </button>
        </form>
        )}
      </div>
    </div>
  </div>
);
}
