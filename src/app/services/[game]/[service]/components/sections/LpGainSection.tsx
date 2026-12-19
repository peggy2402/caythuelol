import React from 'react';
import { Info, X, Lock, ShieldCheck, AlertTriangle, Activity } from 'lucide-react';

export interface GainAnalysisInfo {
  recommendedGainId: '25_PLUS' | '20_24' | '15_19' | 'UNDER_15';
  lockMode: 'STRICT' | 'FLOOR';
  source: 'valorant_mmr_history' | 'valorant_fallback' | 'lol_league_stats' | 'lol_default';
  sampleSize: number;
  medianWinGain?: number;
  avgLossDrop?: number;
  recentWinGains?: number[];
  winRate?: number;
  totalGames?: number;
  isVeteran?: boolean;
  isHotStreak?: boolean;
  summary: string;
}

export const GAIN_TIER_ORDER: Array<'25_PLUS' | '20_24' | '15_19' | 'UNDER_15'> = [
  '25_PLUS',
  '20_24',
  '15_19',
  'UNDER_15',
];

interface LpGainOption {
  id: string;
  label: string;
  desc: string;
  subLabel: string;
  discountLabel: string;
  badgeClass: string;
  multiplier: number;
}

interface LpGainSectionProps {
  isPromotion: boolean;
  isAov: boolean;
  isMatches: boolean;
  isPlacements: boolean;
  isLeveling?: boolean;
  isValorant: boolean;
  showGainTooltip: boolean;
  setShowGainTooltip: React.Dispatch<React.SetStateAction<boolean>>;
  activeGainOptions: LpGainOption[];
  lpGain: string;
  setLpGain: (gain: string) => void;
  gainAnalysis?: GainAnalysisInfo | null;
}

export function LpGainSection({
  isPromotion,
  isAov,
  isMatches,
  isPlacements,
  isLeveling = false,
  isValorant,
  showGainTooltip,
  setShowGainTooltip,
  activeGainOptions,
  lpGain,
  setLpGain,
  gainAnalysis = null,
}: LpGainSectionProps) {
  if (isPromotion || isAov || isMatches || isPlacements || isLeveling) {
    return null;
  }

  const unitLabel = isValorant ? 'RR' : 'LP';
  const recIdx = gainAnalysis ? GAIN_TIER_ORDER.indexOf(gainAnalysis.recommendedGainId) : -1;
  const isStrictLocked = gainAnalysis?.lockMode === 'STRICT';
  const isFloorLocked = gainAnalysis?.lockMode === 'FLOOR';
  const isHellEloDetected =
    gainAnalysis?.recommendedGainId === 'UNDER_15' || gainAnalysis?.recommendedGainId === '15_19';

  return (
    <div className="relative space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="relative inline-flex items-center gap-1.5">
          <label className="text-xs font-bold text-zinc-300 flex items-center gap-1.5">
            <span>Điểm cộng mỗi ván ({isValorant ? 'RR Gain' : 'LP Gain'})</span>
            <span className="text-red-500">*</span>
          </label>

          {/* Nút bật/tắt Tooltip giải thích trên cả Desktop & Mobile */}
          <button
            type="button"
            onClick={() => setShowGainTooltip((prev) => !prev)}
            onMouseEnter={() => setShowGainTooltip(true)}
            className="p-1 rounded-full text-cyan-400 hover:text-cyan-300 hover:bg-cyan-500/10 transition-colors cursor-pointer"
            title="Bấm để xem giải thích chi tiết"
            aria-label="Xem giải thích điểm cộng mỗi ván"
          >
            <Info size={14} />
          </button>

          {/* Popover Tooltip Floating Card */}
          {showGainTooltip && (
            <div
              onMouseLeave={() => setShowGainTooltip(false)}
              className="absolute left-0 top-7 z-50 w-[min(18rem,calc(100vw-2.5rem))] sm:w-80 p-3.5 sm:p-4 rounded-2xl bg-zinc-950/95 border border-cyan-500/40 shadow-2xl backdrop-blur-xl text-xs space-y-2.5 animate-in fade-in zoom-in-95"
            >
              <div className="flex items-center justify-between pb-2 border-b border-zinc-800">
                <span className="font-extrabold text-white flex items-center gap-1.5">
                  <Info size={14} className="text-cyan-400" />
                  <span>Điểm cộng ({unitLabel}) là gì?</span>
                </span>
                <button
                  type="button"
                  onClick={() => setShowGainTooltip(false)}
                  className="p-1 rounded-lg text-zinc-400 hover:text-white cursor-pointer"
                >
                  <X size={14} />
                </button>
              </div>

              <p className="text-[11px] text-zinc-300 leading-relaxed">
                Là số điểm <strong>{isValorant ? 'Rank Rating (RR)' : 'League Points (LP)'}</strong> tài khoản nhận được sau mỗi trận thắng xếp hạng.{' '}
                {isValorant
                  ? 'Hệ thống tự động đọc lịch sử RR thật từ Riot Games để tính chính xác và chống sai lệch.'
                  : 'Hệ thống tự động đánh giá chỉ số MMR từ lịch sử xếp hạng để chặn chọn sai mức Hell Elo.'}
              </p>

              <div className="space-y-1.5 text-[11px] pt-1 border-t border-zinc-800/80">
                <div className="flex items-start gap-1.5">
                  <span className="font-bold text-emerald-400 shrink-0">≥ 25 điểm (-10%):</span>
                  <span className="text-zinc-400">MMR ẩn rất cao, Booster leo cực nhanh nên bạn được chiết khấu giá.</span>
                </div>
                <div className="flex items-start gap-1.5">
                  <span className="font-bold text-blue-400 shrink-0">20-24 điểm (0%):</span>
                  <span className="text-zinc-400">Mức điểm chuẩn thông thường của hệ thống Riot Games.</span>
                </div>
                <div className="flex items-start gap-1.5">
                  <span className="font-bold text-amber-400 shrink-0">15-19 điểm (+10%):</span>
                  <span className="text-zinc-400">MMR trung bình, cần thêm số trận thắng để hoàn thành mốc rank.</span>
                </div>
                <div className="flex items-start gap-1.5">
                  <span className="font-bold text-rose-400 shrink-0">&lt; 15 điểm (+15%):</span>
                  <span className="text-zinc-400">Tài khoản bị kẹt điểm (Hell Elo), Booster phải gánh thêm nhiều trận đấu hơn.</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {gainAnalysis ? (
          <span
            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10.5px] font-bold border whitespace-nowrap shrink-0 ${
              isStrictLocked
                ? 'bg-cyan-500/10 text-cyan-300 border-cyan-500/30'
                : 'bg-blue-500/10 text-blue-300 border-blue-500/30'
            }`}
          >
            <Lock size={10} className="shrink-0" />
            <span className="sm:hidden">{isStrictLocked ? 'Khóa Riot API' : 'Đã xác thực'}</span>
            <span className="hidden sm:inline">{isStrictLocked ? 'Đã khóa theo Riot API' : 'Đã xác thực MMR'}</span>
          </span>
        ) : (
          <span className="text-[11px] text-zinc-400 hidden sm:inline">
            Tự động xác thực khi dán Riot ID
          </span>
        )}
      </div>

      {/* Thẻ dẫn chứng minh bạch kết quả phân tích Elo / Gain */}
      {gainAnalysis && (
        <div
          className={`p-3 rounded-xl border text-[11px] flex flex-col gap-2 animate-in fade-in duration-200 ${
            isHellEloDetected
              ? 'bg-amber-950/25 border-amber-500/35 text-amber-200'
              : 'bg-cyan-950/20 border-cyan-500/30 text-cyan-100'
          }`}
        >
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2.5">
            <div className="flex items-start gap-2 min-w-0 flex-1">
              {isHellEloDetected ? (
                <AlertTriangle size={15} className="text-amber-400 shrink-0 mt-0.5" />
              ) : (
                <ShieldCheck size={15} className="text-cyan-400 shrink-0 mt-0.5" />
              )}
              <div className="space-y-0.5 min-w-0 flex-1">
                <div className="font-bold leading-snug text-white break-words">
                  {gainAnalysis.summary}
                </div>
                <div className="text-[10.5px] text-zinc-400 leading-relaxed">
                  {isStrictLocked
                    ? 'Mức RR Gain được khóa tự động theo dữ liệu trận đấu thực tế từ Riot Games.'
                    : 'Không thể chọn mức tốt hơn ước lượng MMR (bạn vẫn có thể chọn mức thấp hơn nếu nick bị Hell Elo nặng hơn).'}
                </div>
              </div>
            </div>

            {isValorant &&
              Array.isArray(gainAnalysis.recentWinGains) &&
              gainAnalysis.recentWinGains.length > 0 && (
                <div className="flex items-center gap-1 flex-wrap pl-6 sm:pl-0 sm:shrink-0">
                  <Activity size={12} className="text-cyan-400 mr-0.5 shrink-0" />
                  {gainAnalysis.recentWinGains.map((g, idx) => (
                    <span
                      key={idx}
                      className="px-1.5 py-0.5 rounded bg-zinc-900/90 border border-zinc-700/80 font-mono text-[10px] font-bold text-emerald-400 whitespace-nowrap"
                    >
                      +{g}
                    </span>
                  ))}
                </div>
              )}
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
        {activeGainOptions.map((opt) => {
          const isSelected = lpGain === opt.id;
          const optIdx = GAIN_TIER_ORDER.indexOf(opt.id as any);
          const isOptionLocked =
            Boolean(gainAnalysis) &&
            ((isStrictLocked && opt.id !== gainAnalysis?.recommendedGainId) ||
              (isFloorLocked && recIdx >= 0 && optIdx >= 0 && optIdx < recIdx));

          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => setLpGain(opt.id)}
              title={
                isOptionLocked
                  ? isStrictLocked
                    ? 'Đã khóa theo lịch sử RR thực tế từ Riot Games'
                    : 'Tài khoản chưa đạt ngưỡng MMR để chọn mức chiết khấu/điểm cộng này'
                  : opt.desc
              }
              className={`p-3 sm:p-3.5 rounded-2xl border text-left transition-all relative flex flex-col justify-start gap-2 h-full min-h-[82px] group ${
                isSelected
                  ? 'bg-cyan-950/20 border-cyan-500 shadow-[0_0_15px_rgba(6,182,212,0.18)] ring-1 ring-cyan-500/50 cursor-pointer'
                  : isOptionLocked
                    ? 'bg-zinc-950/40 border-zinc-900 opacity-40 cursor-not-allowed grayscale-[40%]'
                    : 'bg-zinc-950/60 border-zinc-800/80 hover:border-zinc-700 hover:bg-zinc-900/40 cursor-pointer'
              }`}
            >
              <div className="flex items-center justify-between gap-1 w-full">
                <span
                  className={`font-black text-[13px] sm:text-sm tracking-tight flex items-center gap-1 whitespace-nowrap ${
                    isSelected ? 'text-cyan-300' : isOptionLocked ? 'text-zinc-500' : 'text-white'
                  }`}
                >
                  <span>{opt.label}</span>
                  {isOptionLocked && <Lock size={11} className="text-zinc-500 shrink-0" />}
                </span>
                <span className={`text-[9.5px] sm:text-[10px] font-black px-1.5 py-0.5 rounded-md border font-mono whitespace-nowrap shrink-0 ${opt.badgeClass}`}>
                  {opt.discountLabel === 'Chuẩn 0%' ? (
                    <>
                      <span className="sm:hidden">0%</span>
                      <span className="hidden sm:inline">{opt.discountLabel}</span>
                    </>
                  ) : (
                    opt.discountLabel
                  )}
                </span>
              </div>
              <div className="space-y-0.5">
                <div className="text-[11px] text-zinc-300 font-medium leading-tight">
                  {opt.desc}
                </div>
                <div className="text-[10px] text-zinc-500 font-mono">
                  {opt.subLabel}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default LpGainSection;
