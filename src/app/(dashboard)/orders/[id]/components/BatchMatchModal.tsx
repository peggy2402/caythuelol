'use client';

import React from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Zap, History, Search, Loader2, X, CheckCircle2 } from 'lucide-react';

interface ParsedBatchMatch {
  matchId: string;
  result: 'WIN' | 'LOSS';
  lp_change: number;
  champion?: string;
  reason?: string;
  riotMatchDetail?: any;
}

interface BatchMatchModalProps {
  isOpen: boolean;
  onClose: () => void;
  order: any;
  recentMatches: string[];
  recentMatchDetails?: any[];
  batchInputText: string;
  onParseBatchText: (text: string) => void;
  parsedBatchMatches: ParsedBatchMatch[];
  setParsedBatchMatches: React.Dispatch<React.SetStateAction<ParsedBatchMatch[]>>;
  isFetchingRiotBatch: boolean;
  onAutoFetchRiotForBatch: () => void;
  isSubmittingBatch: boolean;
  onSaveBatchMatches: () => void;
}

export default function BatchMatchModal({
  isOpen,
  onClose,
  order,
  recentMatches,
  recentMatchDetails = [],
  batchInputText,
  onParseBatchText,
  parsedBatchMatches,
  setParsedBatchMatches,
  isFetchingRiotBatch,
  onAutoFetchRiotForBatch,
  isSubmittingBatch,
  onSaveBatchMatches,
}: BatchMatchModalProps) {
  const [selectedBatchIds, setSelectedBatchIds] = React.useState<string[]>([]);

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

  const handleToggleSelectMatch = (mId: string) => {
    setSelectedBatchIds((prev) =>
      prev.includes(mId) ? prev.filter((id) => id !== mId) : [...prev, mId]
    );
  };

  const handleApplySelectedMatches = () => {
    if (selectedBatchIds.length === 0) return;
    const selectedDetails = recentMatchDetails.filter((d) => selectedBatchIds.includes(d.matchId));

    const newParsedMatches: ParsedBatchMatch[] = selectedDetails.map((d) => {
      const isWin = d.result === 'WIN';
      return {
        matchId: d.matchId,
        result: isWin ? 'WIN' : 'LOSS',
        lp_change: isWin ? 20 : -16,
        champion: d.agent !== 'Unknown' ? d.agent : (isValorant ? 'Valorant' : 'LoL'),
        reason: `${d.map} (${d.score}) • KDA: ${d.kda}`,
      };
    });

    setParsedBatchMatches(newParsedMatches);

    const generatedText = selectedDetails
      .map((d) => `${d.matchId} ${d.result === 'WIN' ? '+20' : '-16'}`)
      .join('\n');
    onParseBatchText(generatedText);
  };

  const isValorant = (
    order?.snapshot?.gameCode ||
    order?.details?.game ||
    order?.details?.gameCode ||
    ''
  )
    .toUpperCase()
    .includes('VAL');

  const rawQueue = String(
    order?.details?.queueType || order?.details?.queue_type || order?.serviceType || ''
  ).toUpperCase();
  const isFlex = rawQueue.includes('FLEX') || rawQueue.includes('LINH');
  const queueLabel = isFlex ? 'Linh Hoạt' : 'Đơn / Đôi';

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[620px] max-h-[min(680px,calc(100dvh-2rem))] flex flex-col bg-zinc-950 border border-white/10 text-white p-4 sm:p-6 rounded-2xl shadow-2xl backdrop-blur-xl overflow-hidden">
        <DialogHeader className="space-y-1.5 pb-2 border-b border-white/10 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/30 text-blue-400 flex items-center justify-center shadow-lg shadow-blue-500/10 shrink-0">
              <Zap className="w-5 h-5 text-blue-400" />
            </div>
            <div className="min-w-0">
              <DialogTitle className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                Nhập nhanh danh sách trận đấu
              </DialogTitle>
              <DialogDescription className="text-xs text-zinc-400">
                Dán chuỗi Match ID hoặc tích chọn nhanh các trận vừa cày xong
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain space-y-4 py-2 pr-1">
          {/* Quick Helper Button / Selector */}
          {recentMatchDetails && recentMatchDetails.length > 0 ? (
            <div className="bg-zinc-900/70 border border-white/5 rounded-xl p-3 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-zinc-300 flex items-center gap-1.5">
                  <History className="w-3.5 h-3.5 text-blue-400" />
                  Chọn nhanh từ các trận vừa cày xong:
                </span>
                {selectedBatchIds.length > 0 && (
                  <button
                    type="button"
                    onClick={handleApplySelectedMatches}
                    className="px-2.5 py-1 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-[11px] font-bold transition-all shadow-md shadow-blue-600/20 cursor-pointer"
                  >
                    Nạp {selectedBatchIds.length} trận đã chọn
                  </button>
                )}
              </div>

              <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
                {recentMatchDetails.slice(0, 8).map((d) => {
                  const isChecked = selectedBatchIds.includes(d.matchId);
                  const isAlreadyAdded = existingMatchIds.has(d.matchId);
                  const isWin = d.result === 'WIN';

                  return (
                    <div
                      key={d.matchId}
                      onClick={() => !isAlreadyAdded && handleToggleSelectMatch(d.matchId)}
                      className={`w-full p-2 rounded-lg border text-left transition-all flex items-center justify-between gap-2 text-xs ${
                        isAlreadyAdded
                          ? 'bg-zinc-950/40 border-zinc-800/40 opacity-50 cursor-not-allowed'
                          : isChecked
                          ? 'bg-blue-950/40 border-blue-500/70 cursor-pointer'
                          : 'bg-zinc-950/70 border-white/5 hover:border-zinc-700 cursor-pointer'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          disabled={isAlreadyAdded}
                          onChange={() => handleToggleSelectMatch(d.matchId)}
                          onClick={(e) => e.stopPropagation()}
                          className="rounded border-zinc-700 text-blue-600 focus:ring-0 cursor-pointer"
                        />
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] font-extrabold ${
                            isWin
                              ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                              : 'bg-rose-500/15 text-rose-400 border border-rose-500/30'
                          }`}
                        >
                          {isWin ? 'THẮNG' : 'THUA'}
                        </span>
                        <span className="font-bold text-white text-xs truncate">{d.agent}</span>
                        <span className="text-[11px] text-zinc-400">{d.map}</span>
                        <span className="text-[10px] font-mono px-1 rounded bg-zinc-800 text-zinc-300">
                          {d.score}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-[10px] text-zinc-500 font-mono">
                          {d.kda}
                        </span>
                        <span className="text-[10px] text-zinc-400">
                          {formatTimeAgo(d.gameStart)}
                        </span>
                        {isAlreadyAdded && (
                          <span className="text-[10px] text-emerald-400 bg-emerald-500/10 px-1 py-0.5 rounded border border-emerald-500/20">
                            Đã có
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : recentMatches.length > 0 ? (
            <div className="flex items-center justify-between bg-zinc-900/60 border border-white/5 rounded-xl p-2.5 text-xs">
              <div className="flex items-center gap-1.5 text-zinc-300">
                <History className="w-3.5 h-3.5 text-blue-400" />
                <span>
                  Có <strong>{recentMatches.length}</strong> trận {queueLabel} gần nhất:
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  const sampleText = recentMatches
                    .slice(0, 5)
                    .map((id) => `${id} +20`)
                    .join('\n');
                  onParseBatchText(sampleText);
                }}
                className="px-2.5 py-1 bg-blue-600/20 hover:bg-blue-600/30 text-blue-300 border border-blue-500/30 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer"
              >
                Dán nhanh {Math.min(5, recentMatches.length)} trận
              </button>
            </div>
          ) : null}

          {/* Textarea dán dữ liệu */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-zinc-300 flex items-center justify-between">
              <span>Dán danh sách trận (Mỗi trận 1 dòng):</span>
              <span className="text-[11px] text-zinc-500 font-mono">
                {isValorant ? 'Định dạng: MatchID [+/-RR]' : 'Định dạng: MatchID [+/-LP]'}
              </span>
            </label>
            <textarea
              rows={5}
              value={batchInputText}
              onChange={(e) => onParseBatchText(e.target.value)}
              placeholder={
                isValorant
                  ? `ba7a9a92-be79-494e-bdad-483131edb85c +18\nba7a9a92-be79-494e-bdad-483131edb85c -14`
                  : `VN2_1640656388 +25\nVN2_1640608730 -14\nVN2_1640571634 +20\nVN2_1640492570 +21\nVN2_1640449961 -16`
              }
              className="w-full bg-zinc-900/90 border border-zinc-800 rounded-xl p-3 text-base sm:text-sm font-mono text-white placeholder-zinc-600 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all resize-none"
            />
          </div>

          {/* Parsed Preview Table */}
          {parsedBatchMatches.length > 0 && (
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-white">
                    Xem trước ({parsedBatchMatches.length} trận):
                  </span>
                  <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[11px] font-bold">
                    {parsedBatchMatches.filter((m) => m.result === 'WIN').length} Thắng
                  </span>
                  <span className="px-2 py-0.5 rounded bg-rose-500/10 text-rose-400 border border-rose-500/20 text-[11px] font-bold">
                    {parsedBatchMatches.filter((m) => m.result === 'LOSS').length} Thua
                  </span>
                  <span className="font-mono text-zinc-400 text-[11px]">
                    Tổng:{' '}
                    <strong
                      className={
                        parsedBatchMatches.reduce((acc, m) => acc + m.lp_change, 0) >= 0
                          ? 'text-emerald-400'
                          : 'text-rose-400'
                      }
                    >
                      {parsedBatchMatches.reduce((acc, m) => acc + m.lp_change, 0) >= 0 ? '+' : ''}
                      {parsedBatchMatches.reduce((acc, m) => acc + m.lp_change, 0)}{' '}
                      {isValorant ? 'RR' : 'LP'}
                    </strong>
                  </span>
                </div>

                <button
                  type="button"
                  disabled={isFetchingRiotBatch}
                  onClick={onAutoFetchRiotForBatch}
                  className="px-2.5 py-1 bg-zinc-900 hover:bg-zinc-800 text-blue-300 border border-blue-500/30 rounded-lg text-[11px] font-semibold flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                >
                  {isFetchingRiotBatch ? (
                    <>
                      <Loader2 className="w-3 h-3 animate-spin" />
                      <span>Đang kéo trận...</span>
                    </>
                  ) : (
                    <>
                      <Search className="w-3 h-3" />
                      <span>{isValorant ? 'Lấy KDA & Agent' : 'Lấy KDA & Tướng'}</span>
                    </>
                  )}
                </button>
              </div>

              <div className="bg-zinc-900/70 border border-white/5 rounded-xl max-h-48 overflow-y-auto divide-y divide-white/5">
                {parsedBatchMatches.map((m, idx) => (
                  <div
                    key={idx}
                    className="p-2.5 flex items-center justify-between text-xs hover:bg-white/[0.02]"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="text-zinc-500 font-mono text-[11px] w-4">{idx + 1}.</span>
                      <div>
                        <div className="font-mono font-bold text-white text-xs">{m.matchId}</div>
                        <div className="text-[11px] text-zinc-400 flex items-center gap-1.5 mt-0.5">
                          {m.champion && (
                            <span className="text-blue-300 font-semibold">{m.champion}</span>
                          )}
                          {m.reason && <span className="text-zinc-500">• {m.reason}</span>}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <span
                        className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                          m.result === 'WIN'
                            ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                            : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                        }`}
                      >
                        {m.result === 'WIN' ? 'Thắng' : 'Thua'}
                      </span>
                      <span
                        className={`font-mono font-bold text-xs w-16 text-right ${
                          m.lp_change >= 0 ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {m.lp_change > 0 ? `+${m.lp_change}` : m.lp_change}{' '}
                        {isValorant ? 'RR' : 'LP'}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setParsedBatchMatches((prev) => prev.filter((_, i) => i !== idx));
                        }}
                        className="text-zinc-500 hover:text-rose-400 p-1 cursor-pointer transition-colors"
                        title="Xóa trận này khỏi danh sách dán"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <DialogFooter className="flex items-center justify-end gap-2.5 pt-3 border-t border-white/10 sm:space-x-0 shrink-0">
          <button
            type="button"
            disabled={isSubmittingBatch}
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl text-xs font-semibold text-zinc-300 hover:text-white bg-zinc-900 hover:bg-zinc-800 border border-white/10 transition-colors cursor-pointer disabled:opacity-50"
          >
            Hủy
          </button>
          <button
            type="button"
            disabled={isSubmittingBatch || parsedBatchMatches.length === 0}
            onClick={onSaveBatchMatches}
            className="px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 shadow-lg shadow-blue-600/25 transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSubmittingBatch ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Đang lưu...</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="w-4 h-4" />
                <span>Lưu tất cả ({parsedBatchMatches.length} trận)</span>
              </>
            )}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
