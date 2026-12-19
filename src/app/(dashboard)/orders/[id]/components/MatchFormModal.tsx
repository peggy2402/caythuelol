'use client';

import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Swords, X, Search, Loader2, History, RefreshCw, ExternalLink, HelpCircle, ChevronDown, ChevronUp, Sparkles, CheckCircle2, AlertCircle, Plus, Minus, CheckSquare, Square, PenLine } from 'lucide-react';
import { toast } from 'sonner';
import { getValorantTrackerUrl } from './orderHelpers';
import AovHeroAutocomplete from './AovHeroAutocomplete';

export interface AovCustomMatchRow {
  id: string;
  champion: string;
  result: 'WIN' | 'LOSS';
  stars: number;
  starsInput?: string;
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
  onBatchSaveMatches?: (
    items: Array<{
      matchId: string;
      champion: string;
      result: 'WIN' | 'LOSS';
      lp_change: number;
      reason?: string;
      detail?: any;
    }>
  ) => Promise<void> | void;
  isSubmittingBatch?: boolean;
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
  onBatchSaveMatches,
  isSubmittingBatch = false,
}: MatchFormModalProps) {
  const [showGuide, setShowGuide] = useState(false);
  const [riotTab, setRiotTab] = useState<'riot' | 'manual'>('riot');
  const [selectedBatchIds, setSelectedBatchIds] = useState<string[]>([]);
  const [batchLpMap, setBatchLpMap] = useState<Record<string, string>>({});
  const [aovRows, setAovRows] = useState<AovCustomMatchRow[]>([
    { id: 'row-1', champion: '', result: 'WIN', stars: 1, starsInput: '+1' },
  ]);
  const [aovSharedNote, setAovSharedNote] = useState('');
  const prevFetchingRef = useRef(false);

  useEffect(() => {
    if (!isOpen) {
      setSelectedBatchIds([]);
      setBatchLpMap({});
      setRiotTab('riot');
      setShowGuide(false);
    }
  }, [isOpen]);

  // Auto-switch to manual tab after "Lấy Info" finishes with a populated champion
  useEffect(() => {
    if (prevFetchingRef.current && !isFetchingRiot && matchForm.champion?.trim()) {
      setRiotTab('manual');
    }
    prevFetchingRef.current = isFetchingRiot;
  }, [isFetchingRiot, matchForm.champion]);

  const formatStarText = (val: number) => (val > 0 ? `+${val}` : String(val));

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
          starsInput: '+1',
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
        starsInput: '+1',
      }))
    );
  };

  const updateAovRow = (id: string, patch: Partial<AovCustomMatchRow>) => {
    setAovRows((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  };

  const updateAovRowStars = (id: string, nextVal: number) => {
    const clamped = Math.max(-10, Math.min(10, nextVal));
    updateAovRow(id, {
      stars: clamped,
      starsInput: formatStarText(clamped),
      result: clamped > 0 ? 'WIN' : 'LOSS',
    });
  };

  const handleAovStarTextChange = (id: string, raw: string) => {
    const cleaned = raw.replace(/[^0-9+-]/g, '');
    const parsed = parseInt(cleaned, 10);
    if (cleaned === '' || cleaned === '-' || cleaned === '+') {
      updateAovRow(id, {
        starsInput: cleaned,
        result: cleaned === '-' ? 'LOSS' : 'WIN',
      });
      return;
    }
    if (!Number.isNaN(parsed)) {
      const clamped = Math.max(-10, Math.min(10, parsed));
      updateAovRow(id, {
        stars: clamped,
        starsInput: cleaned,
        result: clamped > 0 ? 'WIN' : 'LOSS',
      });
    }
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
  const isLevelingOrder = order?.serviceType === 'LEVELING' || Boolean(order?.details?.is_leveling);
  const queueBadge = isLevelingOrder
    ? 'Tất cả chế độ (Thường / ARAM / Máy)'
    : isValorant
      ? 'Competitive'
      : isFlex
        ? 'Linh Hoạt'
        : 'Đơn / Đôi';

  const formatTimeAgo = (timestamp?: number | string | null) => {
    if (!timestamp) return '';
    let tsMs = typeof timestamp === 'number' ? timestamp : new Date(timestamp).getTime();
    if (!Number.isFinite(tsMs) || tsMs <= 0) return '';
    // Nếu timestamp là giây (10 chữ số), đổi sang mili-giây
    if (tsMs < 1e12) tsMs *= 1000;
    const diffSec = Math.max(0, Math.floor((Date.now() - tsMs) / 1000));
    if (diffSec < 60) return 'Vừa xong';
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return `${diffMin} phút trước`;
    const diffHour = Math.floor(diffMin / 60);
    if (diffHour < 24) return `${diffHour} giờ trước`;
    const diffDay = Math.floor(diffHour / 24);
    if (diffDay < 7) return `${diffDay} ngày trước`;
    const diffWeek = Math.floor(diffDay / 7);
    if (diffDay < 30) return `${diffWeek} tuần trước`;
    const diffMonth = Math.floor(diffDay / 30);
    return `${diffMonth} tháng trước`;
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

  if (typeof document === 'undefined') return null;

  const showRiotTabs = !editingMatchId && !isAov;
  const showRiotTabContent = showRiotTabs && riotTab === 'riot';
  const showManualForm = !isAov && (!showRiotTabs || riotTab === 'manual');

  return createPortal(
    <div
      className="fixed inset-0 z-[9990] flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-md p-0 sm:p-4 animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="bg-zinc-900 border-t sm:border border-zinc-800 rounded-t-2xl sm:rounded-2xl w-full max-w-lg max-h-[min(720px,calc(100dvh-1rem))] sm:max-h-[min(700px,calc(100dvh-2rem))] flex flex-col shadow-2xl animate-in zoom-in-95 duration-200 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header cố định */}
        <div className="flex justify-between items-center px-4 sm:px-5 py-3 sm:py-3.5 border-b border-zinc-800/80 shrink-0 bg-zinc-900/95 backdrop-blur-md">
          <h3 className="text-sm sm:text-base font-bold text-white flex items-center gap-2">
            <Swords className="w-4 h-4 sm:w-5 sm:h-5 text-blue-500 shrink-0" />
            {editingMatchId ? 'Chỉnh sửa trận đấu' : 'Cập nhật trận đấu'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="text-zinc-400 hover:text-white p-1.5 rounded-lg hover:bg-zinc-800 transition-colors cursor-pointer shrink-0"
            aria-label="Đóng"
          >
            <X size={18} />
          </button>
        </div>

        {/* Segmented Tabs cho Riot Games khi thêm mới */}
        {showRiotTabs && (
          <div className="px-4 sm:px-5 pt-3 pb-2 shrink-0 bg-zinc-900/70 border-b border-zinc-800/60">
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-zinc-950 border border-zinc-800/90">
              <button
                type="button"
                onClick={() => setRiotTab('riot')}
                className={`py-2 px-2.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  riotTab === 'riot'
                    ? 'bg-blue-600 text-white shadow-md shadow-blue-600/25'
                    : 'text-zinc-400 hover:text-white hover:bg-zinc-900'
                }`}
              >
                <History className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Từ lịch sử / Match ID</span>
              </button>
              <button
                type="button"
                onClick={() => setRiotTab('manual')}
                className={`py-2 px-2.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  riotTab === 'manual'
                    ? 'bg-blue-600 text-white shadow-md shadow-blue-600/25'
                    : 'text-zinc-400 hover:text-white hover:bg-zinc-900'
                }`}
              >
                <PenLine className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Nhập thủ công</span>
              </button>
            </div>
          </div>
        )}

        {/* Scrollable Modal Content */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain custom-dark-scrollbar px-4 sm:px-5 py-3.5 sm:py-4 space-y-3.5">
          {/* Riot Match Fetcher (Only for new matches of Riot games, hidden for AOV) */}
          {showRiotTabContent && (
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
                className="flex-1 min-w-0 bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-2 text-base sm:text-sm text-white font-mono focus:border-blue-500 outline-none"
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

            <div className="bg-zinc-950/80 border border-white/5 rounded-xl p-2.5 space-y-2">
              {(() => {
                const detailList = Array.isArray(recentMatchDetails) && recentMatchDetails.length > 0
                  ? recentMatchDetails.slice(0, 10)
                  : [];
                const selectableIds = detailList.length > 0
                  ? detailList.filter((d) => !existingMatchIds.has(d.matchId)).map((d) => d.matchId)
                  : recentMatches.slice(0, 10).filter((mId) => !existingMatchIds.has(mId));
                const allSelectableChecked =
                  selectableIds.length > 0 &&
                  selectableIds.every((id) => selectedBatchIds.includes(id));

                const toggleSelectMatchId = (mId: string) => {
                  if (existingMatchIds.has(mId)) {
                    toast.warning('Trận đấu này đã có trong danh sách, không thể thêm trùng!');
                    return;
                  }
                  setSelectedBatchIds((prev) =>
                    prev.includes(mId) ? prev.filter((id) => id !== mId) : [...prev, mId]
                  );
                };

                const toggleSelectAll = () => {
                  if (allSelectableChecked) {
                    setSelectedBatchIds([]);
                  } else {
                    setSelectedBatchIds(selectableIds);
                  }
                };

                const detailById = new Map<string, any>(
                  detailList.map((d) => [d.matchId, d])
                );

                return (
                  <>
                    <div className="text-[11px] font-semibold text-zinc-400 flex items-center justify-between gap-2 flex-wrap">
                      <span className="flex items-center gap-1.5 text-zinc-200">
                        <History className="w-3.5 h-3.5 text-blue-400" />
                        Trận đấu gần đây ({queueBadge}): <strong className="text-blue-400">{recentMatches.length}</strong>
                      </span>
                      <div className="flex items-center gap-2">
                        {onBatchSaveMatches && selectableIds.length > 0 && (
                          <button
                            type="button"
                            onClick={toggleSelectAll}
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10.5px] font-bold transition-colors cursor-pointer ${
                              allSelectableChecked
                                ? 'bg-blue-500/20 text-blue-300 border-blue-500/40'
                                : 'bg-zinc-900 text-zinc-300 border-zinc-700 hover:border-blue-500/40 hover:text-white'
                            }`}
                          >
                            {allSelectableChecked ? (
                              <CheckSquare className="w-3 h-3 text-blue-400" />
                            ) : (
                              <Square className="w-3 h-3 text-zinc-400" />
                            )}
                            <span>
                              {allSelectableChecked
                                ? 'Bỏ chọn tất cả'
                                : `Chọn tất cả (${selectableIds.length})`}
                            </span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={onRefreshRecentMatches}
                          title="Tải lại danh sách trận từ Riot"
                          className="text-zinc-400 hover:text-blue-400 transition-colors p-0.5 cursor-pointer"
                        >
                          <RefreshCw className="w-3 h-3" />
                        </button>
                      </div>
                    </div>

                    {detailList.length > 0 ? (
                      <div className="space-y-1.5 max-h-[min(300px,42dvh)] overflow-y-auto custom-dark-scrollbar pr-1">
                        {detailList.map((d) => {
                          const isCheckedBatch = selectedBatchIds.includes(d.matchId);
                          const isSelectedSingle = !onBatchSaveMatches && riotMatchId === d.matchId;
                          const isAlreadyAdded = existingMatchIds.has(d.matchId);
                          const isWin = d.result === 'WIN';
                          const heroName = d.champion || d.agent || 'Champion';

                          return (
                            <div
                              key={d.matchId}
                              onClick={() => {
                                if (isAlreadyAdded) {
                                  toast.warning('Trận đấu này đã có trong danh sách!');
                                  return;
                                }
                                if (onBatchSaveMatches) {
                                  toggleSelectMatchId(d.matchId);
                                  if (!isCheckedBatch) {
                                    handleSelectMatch(d);
                                  }
                                } else {
                                  handleSelectMatch(d);
                                  setRiotTab('manual');
                                }
                              }}
                              className={`w-full p-2.5 rounded-xl border text-left transition-all flex items-center justify-between gap-2 ${
                                isAlreadyAdded
                                  ? 'bg-zinc-900/40 border-zinc-800/60 opacity-55 cursor-not-allowed'
                                  : isCheckedBatch || isSelectedSingle
                                  ? 'bg-blue-950/40 border-blue-500/70 shadow-md shadow-blue-500/10 cursor-pointer'
                                  : 'bg-zinc-900/70 border-zinc-800 hover:border-zinc-700 hover:bg-zinc-800/60 cursor-pointer'
                              }`}
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                {onBatchSaveMatches && !isAlreadyAdded && (
                                  <span
                                    className="text-zinc-400 shrink-0 pointer-events-none"
                                    aria-hidden="true"
                                  >
                                    {isCheckedBatch ? (
                                      <CheckSquare className="w-4 h-4 text-blue-400" />
                                    ) : (
                                      <Square className="w-4 h-4 text-zinc-600" />
                                    )}
                                  </span>
                                )}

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

                                {/* Champion/Agent & KDA & Match ID */}
                                <div className="min-w-0">
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <span className="font-bold text-white text-xs truncate">
                                      {heroName}
                                    </span>
                                    {d.kda && (
                                      <span className="text-[10.5px] font-mono font-semibold text-cyan-300 bg-cyan-500/10 px-1.5 py-0.2 rounded">
                                        {d.kda}
                                      </span>
                                    )}
                                    {d.map && (
                                      <span className="text-[10.5px] text-zinc-400 truncate">
                                        {d.map}
                                      </span>
                                    )}
                                    {d.score && (
                                      <span className="text-[10px] font-mono px-1 rounded bg-zinc-800 text-zinc-300">
                                        {d.score}
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-[10px] text-zinc-500 flex items-center gap-1.5 mt-0.5 font-mono truncate">
                                    <span className="truncate">{d.matchId}</span>
                                    {d.durationMinutes > 0 && <span>• {d.durationMinutes}p</span>}
                                  </div>
                                </div>
                              </div>

                              {/* Status / Time */}
                              <div className="text-right shrink-0 flex flex-col items-end gap-1">
                                <span className="text-[10px] text-zinc-400 whitespace-nowrap">
                                  {formatTimeAgo(d.gameStart)}
                                </span>
                                {isAlreadyAdded ? (
                                  <span className="inline-flex items-center gap-1 text-[10px] text-emerald-400 font-medium bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-500/20">
                                    <CheckCircle2 size={10} />
                                    Đã nhập
                                  </span>
                                ) : isCheckedBatch ? (
                                  <span className="text-[10px] text-blue-300 font-bold bg-blue-500/20 px-1.5 py-0.5 rounded border border-blue-500/30">
                                    Đã tích
                                  </span>
                                ) : isSelectedSingle ? (
                                  <span className="text-[10px] text-cyan-300 font-bold bg-cyan-500/15 px-1.5 py-0.5 rounded border border-cyan-500/30">
                                    Đang chọn
                                  </span>
                                ) : null}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ) : recentMatches.length > 0 ? (
                      /* Fallback khi chỉ có danh sách chuỗi Match ID */
                      <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto pr-1">
                        {recentMatches.slice(0, 10).map((mId) => {
                          const isAlreadyAdded = existingMatchIds.has(mId);
                          const isCheckedBatch = selectedBatchIds.includes(mId);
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
                                if (onBatchSaveMatches) {
                                  toggleSelectMatchId(mId);
                                } else {
                                  setRiotMatchId(mId);
                                }
                              }}
                              className={`text-[11px] font-mono px-2 py-1 rounded border transition-colors flex items-center gap-1.5 ${
                                isAlreadyAdded
                                  ? 'bg-zinc-900/50 text-zinc-500 border-white/5 opacity-55 cursor-not-allowed'
                                  : isCheckedBatch || riotMatchId === mId
                                  ? 'bg-blue-600/30 text-blue-300 border-blue-500/60 font-bold cursor-pointer'
                                  : 'bg-zinc-900 text-zinc-300 border-white/5 hover:border-blue-500/30 hover:text-white cursor-pointer'
                              }`}
                            >
                              {isAlreadyAdded ? (
                                <CheckCircle2 size={11} className="text-emerald-400" />
                              ) : isCheckedBatch ? (
                                <CheckSquare size={11} className="text-blue-400" />
                              ) : (
                                <Square size={11} className="text-zinc-600" />
                              )}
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

                    {/* Thanh hành động lưu nhanh nhiều trận đã tích chọn */}
                    {onBatchSaveMatches && selectedBatchIds.length > 0 && (
                      <div className="pt-2 mt-1 border-t border-blue-500/25 space-y-2">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-bold text-blue-300">
                            Đã tích chọn {selectedBatchIds.length} trận (nhập nhanh hàng loạt)
                          </span>
                          <button
                            type="button"
                            onClick={() => setSelectedBatchIds([])}
                            className="text-zinc-400 hover:text-white text-[10.5px] cursor-pointer"
                          >
                            Hủy chọn
                          </button>
                        </div>

                        <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                          {selectedBatchIds.map((mId) => {
                            const d = detailById.get(mId);
                            const hasKnownResult = Boolean(d && (d.result === 'WIN' || d.result === 'LOSS'));
                            const isWin = d?.result === 'WIN';
                            const label = d ? `${d.champion || d.agent} (${d.kda || ''})` : mId;
                            return (
                              <div
                                key={`sel-${mId}`}
                                className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-zinc-900/90 border border-zinc-800 text-xs"
                              >
                                <div className="flex items-center gap-1.5 min-w-0">
                                  <span
                                    className={`px-1.5 py-0.5 rounded text-[9.5px] font-extrabold shrink-0 ${
                                      !hasKnownResult
                                        ? 'bg-zinc-800 text-zinc-400'
                                        : isWin
                                          ? 'bg-emerald-500/15 text-emerald-400'
                                          : 'bg-rose-500/15 text-rose-400'
                                    }`}
                                  >
                                    {!hasKnownResult ? '?' : isWin ? 'W' : 'L'}
                                  </span>
                                  <span className="text-zinc-200 font-semibold truncate">{label}</span>
                                </div>
                                <div className="flex items-center gap-1.5 shrink-0">
                                  {!isLevelingOrder && (
                                    <>
                                      <input
                                        type="text"
                                        inputMode="numeric"
                                        placeholder={!hasKnownResult ? '±LP' : isWin ? '+LP' : '-LP'}
                                        value={batchLpMap[mId] ?? ''}
                                        onChange={(e) => {
                                          const cleaned = e.target.value.replace(/[^0-9+-]/g, '');
                                          setBatchLpMap((prev) => ({ ...prev, [mId]: cleaned }));
                                        }}
                                        className="w-16 bg-zinc-950 border border-zinc-700 rounded-md px-2 py-1 text-center text-base sm:text-[11px] font-mono text-white focus:outline-none focus:border-blue-500"
                                      />
                                      <span className="text-[10px] text-zinc-500">{isValorant ? 'RR' : 'LP'}</span>
                                    </>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => toggleSelectMatchId(mId)}
                                    className="text-zinc-500 hover:text-rose-400 p-0.5 cursor-pointer"
                                  >
                                    <X className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        <button
                          type="button"
                          disabled={isSubmittingBatch}
                          onClick={async () => {
                            const payload = selectedBatchIds.map((mId) => {
                              const d = detailById.get(mId);
                              const rawLp = parseInt(batchLpMap[mId] || '0', 10);
                              return {
                                matchId: mId,
                                champion: d?.champion || d?.agent || '',
                                result: (d?.result === 'LOSS' ? 'LOSS' : 'WIN') as 'WIN' | 'LOSS',
                                lp_change: Number.isNaN(rawLp) ? 0 : rawLp,
                                reason: d?.kda ? `KDA: ${d.kda}${d.score ? ` (${d.score})` : ''}` : '',
                                detail: d?.detail || null,
                              };
                            });
                            await onBatchSaveMatches(payload);
                            setSelectedBatchIds([]);
                            setBatchLpMap({});
                          }}
                          className="w-full py-2.5 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-2 shadow-lg shadow-blue-600/20 disabled:opacity-50 cursor-pointer"
                        >
                          {isSubmittingBatch ? (
                            <>
                              <Loader2 className="w-4 h-4 animate-spin" />
                              <span>Đang lưu {selectedBatchIds.length} trận...</span>
                            </>
                          ) : (
                            <span>Lưu {selectedBatchIds.length} trận đã chọn</span>
                          )}
                        </button>
                      </div>
                    )}
                  </>
                );
              })()}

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
            /* CHỈNH SỬA 1 TRẬN AOV (Số dương = Thắng, Số âm/0 = Thua) */
            (() => {
              const editStarsNum = Number(matchForm.lp_change) || 0;
              const isEditWin = editStarsNum > 0;
              const setEditStars = (nextVal: number) => {
                const clamped = Math.max(-10, Math.min(10, nextVal));
                setMatchForm((prev: any) => ({
                  ...prev,
                  lp_change: String(clamped),
                  result: clamped > 0 ? 'WIN' : 'LOSS',
                }));
              };
              return (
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

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                        Số Sao (+ Thắng / − Thua)
                      </label>
                      <span
                        className={`text-[11px] font-extrabold px-2 py-0.5 rounded-md border ${
                          isEditWin
                            ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
                            : 'bg-rose-500/15 border-rose-500/35 text-rose-300'
                        }`}
                      >
                        {isEditWin ? 'Tự động: Thắng (Win)' : 'Tự động: Thua (Loss)'}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <div className="inline-flex items-center rounded-xl bg-zinc-950 border border-zinc-700 overflow-hidden">
                        <button
                          type="button"
                          tabIndex={-1}
                          onClick={() => setEditStars(editStarsNum - 1)}
                          className="w-9 h-9 flex items-center justify-center text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <input
                          type="text"
                          inputMode="numeric"
                          value={matchForm.lp_change}
                          onChange={(e) => {
                            const cleaned = e.target.value.replace(/[^0-9+-]/g, '');
                            const parsed = parseInt(cleaned, 10);
                            setMatchForm((prev: any) => ({
                              ...prev,
                              lp_change: cleaned,
                              result: !Number.isNaN(parsed)
                                ? parsed > 0
                                  ? 'WIN'
                                  : 'LOSS'
                                : cleaned === '-'
                                ? 'LOSS'
                                : prev.result,
                            }));
                          }}
                          className={`w-14 h-9 bg-transparent text-center font-mono font-black text-base sm:text-sm outline-none ${
                            isEditWin ? 'text-emerald-400' : 'text-rose-400'
                          }`}
                          required
                        />
                        <button
                          type="button"
                          tabIndex={-1}
                          onClick={() => setEditStars(editStarsNum + 1)}
                          className="w-9 h-9 flex items-center justify-center text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <span className="text-xs font-semibold text-zinc-400">Sao</span>
                    </div>
                  </div>

                  <input
                    type="text"
                    placeholder="Ghi chú nhanh (Tùy chọn — VD: MVP 12/1/5)"
                    className="w-full bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-2.5 text-base sm:text-sm text-white focus:border-blue-500 outline-none"
                    value={matchForm.reason}
                    onChange={(e) => setMatchForm((prev: any) => ({ ...prev, reason: e.target.value }))}
                  />

                  <button
                    type="submit"
                    disabled={isAddingMatch}
                    className="w-full py-3 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl transition-colors flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
                  >
                    {isAddingMatch ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Lưu thay đổi'}
                  </button>
                </form>
              );
            })()
          ) : (
            /* NHẬP NHIỀU TRẬN AOV SIÊU GỌN 1 HÀNG/TRẬN: Dương = Thắng, Âm/0 = Thua */
            (() => {
              const normalizedRows = aovRows.map((r) => ({
                ...r,
                result: (r.stars > 0 ? 'WIN' : 'LOSS') as 'WIN' | 'LOSS',
              }));
              const totalWins = normalizedRows.filter((r) => r.result === 'WIN').length;
              const totalLosses = normalizedRows.length - totalWins;
              const totalStars = normalizedRows.reduce((sum, r) => sum + (Number(r.stars) || 0), 0);

              return (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (onSaveAovCustomMatches) {
                      await onSaveAovCustomMatches(normalizedRows, aovSharedNote.trim());
                      setAovRows([
                        { id: `row-${Date.now()}`, champion: '', result: 'WIN', stars: 1, starsInput: '+1' },
                      ]);
                      setAovSharedNote('');
                      onClose();
                    }
                  }}
                  className="space-y-3"
                >
                  {/* Thanh chọn nhanh số lượng trận */}
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                      Danh sách trận ({aovRows.length})
                    </span>
                    <div className="flex items-center gap-1.5">
                      {[1, 3, 5].map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => resetAovRowsToCount(preset)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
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
                        className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-700 inline-flex items-center gap-0.5 cursor-pointer"
                        title="Thêm 1 hàng trận đấu"
                      >
                        <Plus className="w-3 h-3" />
                        <span>Thêm</span>
                      </button>
                    </div>
                  </div>

                  {/* Gợi ý ngắn gọn */}
                  <div className="text-[11px] text-zinc-500 flex items-center justify-between gap-2 flex-wrap px-0.5">
                    <span>
                      Gõ tên tướng + <kbd className="px-1 py-0.5 rounded bg-zinc-800 text-zinc-300 font-mono text-[10px]">Tab</kbd> ➔ nhập Sao (<b className="text-emerald-400">+1/+2/+3</b> = Thắng, <b className="text-rose-400">-1/0</b> = Thua)
                    </span>
                  </div>

                  {/* Danh sách từng trận — GỌN TRÊN 1 HÀNG DUY NHẤT */}
                  <div className="space-y-2">
                    {aovRows.map((row, idx) => {
                      const isWin = row.stars > 0;
                      return (
                        <div
                          key={row.id}
                          className={`flex items-center gap-2 p-2 rounded-xl border transition-colors ${
                            isWin
                              ? 'bg-emerald-950/15 border-emerald-500/25'
                              : 'bg-rose-950/15 border-rose-500/25'
                          }`}
                        >
                          {/* Badge STT + W/L tự động */}
                          <span
                            className={`w-7 h-7 rounded-lg text-[11px] font-mono font-black flex items-center justify-center shrink-0 border ${
                              isWin
                                ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
                                : 'bg-rose-500/15 border-rose-500/35 text-rose-300'
                            }`}
                            title={isWin ? 'Trận Thắng (Số sao dương)' : 'Trận Thua (Số sao âm hoặc 0)'}
                          >
                            {isWin ? 'W' : 'L'}
                          </span>

                          {/* Ô Autocomplete Tướng (Gõ + Tab + X) */}
                          <div className="flex-1 min-w-0">
                            <AovHeroAutocomplete
                              compact
                              value={row.champion}
                              onChange={(val) => updateAovRow(row.id, { champion: val })}
                              placeholder={`Trận #${idx + 1}: Tên tướng + Tab`}
                            />
                          </div>

                          {/* Custom Stepper Số Sao (Không có mũi tên trình duyệt) */}
                          <div
                            className={`inline-flex items-center rounded-lg bg-zinc-950 border overflow-hidden shrink-0 ${
                              isWin ? 'border-emerald-500/35' : 'border-rose-500/35'
                            }`}
                          >
                            <button
                              type="button"
                              tabIndex={-1}
                              onClick={() => updateAovRowStars(row.id, row.stars - 1)}
                              className="w-7 h-8 flex items-center justify-center text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors cursor-pointer"
                              title="Giảm 1 Sao"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <input
                              type="text"
                              inputMode="numeric"
                              value={row.starsInput ?? formatStarText(row.stars)}
                              onFocus={(e) => e.currentTarget.select()}
                              onChange={(e) => handleAovStarTextChange(row.id, e.target.value)}
                              onBlur={() => updateAovRowStars(row.id, row.stars)}
                              className={`w-10 h-8 bg-transparent text-center font-mono font-black text-base sm:text-xs outline-none ${
                                isWin ? 'text-emerald-400' : 'text-rose-400'
                              }`}
                              title="Nhập số Sao (+1, +2, +3 = Thắng; -1, 0 = Thua)"
                            />
                            <button
                              type="button"
                              tabIndex={-1}
                              onClick={() => updateAovRowStars(row.id, row.stars + 1)}
                              className="w-7 h-8 flex items-center justify-center text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors cursor-pointer"
                              title="Tăng 1 Sao"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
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
                      );
                    })}
                  </div>

                  {/* Ghi chú chung tùy chọn */}
                  <input
                    type="text"
                    placeholder="Ghi chú chung (Tùy chọn — VD: MVP +2 Sao, chuỗi thắng)"
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-base sm:text-xs text-white focus:border-blue-500 outline-none"
                    value={aovSharedNote}
                    onChange={(e) => setAovSharedNote(e.target.value)}
                  />

                  {/* Tổng kết nhanh + Nút Lưu */}
                  <div className="flex items-center justify-between text-xs px-3.5 py-2.5 rounded-xl bg-zinc-950/90 border border-zinc-800">
                    <div className="flex items-center gap-2 font-mono font-bold">
                      <span className="text-emerald-400">{totalWins} Thắng</span>
                      <span className="text-zinc-600">•</span>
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

                  <button
                    type="submit"
                    disabled={isAddingMatch || isQuickAddingAov}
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
        ) : showManualForm ? (
          <form id="manual-match-form" onSubmit={onSaveMatch} className="space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
            <div className="space-y-1">
              <label className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                {isValorant ? 'Đặc vụ (Agent)' : 'Tướng'}
              </label>
              <input
                type="text"
                placeholder={isValorant ? "VD: Jett, Reyna" : "VD: Lee Sin"}
                className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-3 py-2.5 text-base sm:text-sm text-white focus:border-blue-500 outline-none"
                value={matchForm.champion}
                onChange={(e) => setMatchForm((prev: any) => ({ ...prev, champion: e.target.value }))}
                required
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                Kết quả
              </label>
              <select
                className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-3 py-2.5 text-base sm:text-sm text-white focus:border-blue-500 outline-none"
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
          </div>
          {!isLevelingOrder && (
          <div className="space-y-1">
            <label className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
              Điểm ({pointUnit})
            </label>
            <input
              type="number"
              min={matchForm.result === 'WIN' ? 0 : undefined}
              placeholder={
                matchForm.result === 'WIN'
                  ? `Điểm (+${pointUnit}, bắt buộc ≥ 0)`
                  : `Điểm (+/- ${pointUnit})`
              }
              className={`w-full bg-zinc-950 border rounded-xl px-3 py-2.5 text-base sm:text-sm text-white outline-none transition-colors ${
                isInvalidNegativeWin
                  ? 'border-rose-500 focus:border-rose-500'
                  : 'border-zinc-700 focus:border-blue-500'
              }`}
              value={matchForm.lp_change}
              onChange={(e) => setMatchForm((prev: any) => ({ ...prev, lp_change: e.target.value }))}
              required
            />
            {isInvalidNegativeWin && (
              <p className="text-xs text-rose-400 flex items-center gap-1.5 font-medium pt-0.5">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>Trận đấu Thắng (WIN) không thể điền giá trị {pointUnit} là số âm!</span>
              </p>
            )}
          </div>
          )}
          {isDuplicateMatchId && (
            <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300 flex items-center gap-2 font-medium">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
              <span>Match ID này đã tồn tại trong danh sách Tiến độ & Trận đấu. Không thể thêm trùng!</span>
            </div>
          )}
          <div className="space-y-1">
            <label className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
              Ghi chú (Tùy chọn)
            </label>
            <input
              type="text"
              placeholder="VD: KDA đẹp, gặp afk..."
              className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-3 py-2.5 text-base sm:text-sm text-white focus:border-blue-500 outline-none"
              value={matchForm.reason}
              onChange={(e) => setMatchForm((prev: any) => ({ ...prev, reason: e.target.value }))}
            />
          </div>
        </form>
        ) : null}
      </div>

      {/* Sticky Footer Action Bar cho Form Thủ Công */}
      {showManualForm && (
        <div className="px-4 sm:px-5 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] sm:pb-3.5 border-t border-zinc-800/80 bg-zinc-900/95 shrink-0">
          <button
            type="submit"
            form="manual-match-form"
            disabled={isAddingMatch || isDuplicateMatchId || isInvalidNegativeWin}
            className="w-full py-2.5 sm:py-3 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl text-sm transition-colors flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer shadow-lg shadow-blue-500/25"
          >
            {isAddingMatch ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : editingMatchId ? (
              'Lưu thay đổi'
            ) : (
              'Thêm trận đấu'
            )}
          </button>
        </div>
      )}
    </div>
  </div>,
  document.body
);
}
