'use client';

import React, { useState } from 'react';
import { Swords, X, Search, Loader2, History, RefreshCw, ExternalLink, HelpCircle, ChevronDown, ChevronUp, Sparkles, CheckCircle2 } from 'lucide-react';
import { getValorantTrackerUrl } from './orderHelpers';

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
}: MatchFormModalProps) {
  const [showGuide, setShowGuide] = useState(false);

  const existingMatchIds = React.useMemo(() => {
    const ids = new Set<string>();
    if (Array.isArray(order?.details?.matches)) {
      order.details.matches.forEach((m: any) => {
        if (m?.matchId) ids.add(String(m.matchId).trim());
      });
    }
    return ids;
  }, [order?.details?.matches]);

  if (!isOpen) return null;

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
    setRiotMatchId(detail.matchId);
    setMatchForm((prev: any) => ({
      ...prev,
      champion: detail.agent !== 'Unknown' ? detail.agent : prev.champion,
      result: detail.result || prev.result,
      reason: `${detail.map} (${detail.score}) • KDA: ${detail.kda}`,
    }));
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
          {/* Riot Match Fetcher (Only for new matches) */}
          {!editingMatchId && (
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
                        className={`w-full p-2.5 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between gap-3 ${
                          isSelected
                            ? 'bg-blue-950/40 border-blue-500 shadow-md shadow-blue-500/10'
                            : isAlreadyAdded
                            ? 'bg-zinc-900/40 border-zinc-800/60 opacity-60 hover:opacity-100'
                            : 'bg-zinc-900/70 border-zinc-800 hover:border-zinc-700 hover:bg-zinc-850'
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
                        onClick={() => setRiotMatchId(mId)}
                        className={`text-[11px] font-mono px-2 py-1 rounded border transition-colors cursor-pointer flex items-center gap-1 ${
                          riotMatchId === mId
                            ? 'bg-blue-600/30 text-blue-300 border-blue-500/50 font-bold'
                            : isAlreadyAdded
                            ? 'bg-zinc-900/50 text-zinc-500 border-white/5 opacity-60'
                            : 'bg-zinc-900 text-zinc-300 border-white/5 hover:border-blue-500/30 hover:text-white'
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
              onChange={(e) => setMatchForm((prev: any) => ({ ...prev, result: e.target.value }))}
            >
              <option value="WIN">Thắng (Win)</option>
              <option value="LOSS">Thua (Loss)</option>
            </select>
          </div>
          <input
            type="number"
            placeholder={isValorant ? "Điểm (+/- RR)" : "Điểm (+/- LP)"}
            className="w-full bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-3 text-sm text-white focus:border-blue-500 outline-none"
            value={matchForm.lp_change}
            onChange={(e) => setMatchForm((prev: any) => ({ ...prev, lp_change: e.target.value }))}
            required
          />
          <input
            type="text"
            placeholder="Ghi chú (Tùy chọn)"
            className="w-full bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-3 text-sm text-white focus:border-blue-500 outline-none"
            value={matchForm.reason}
            onChange={(e) => setMatchForm((prev: any) => ({ ...prev, reason: e.target.value }))}
          />

          <button
            type="submit"
            disabled={isAddingMatch}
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
      </div>
    </div>
  </div>
);
}
