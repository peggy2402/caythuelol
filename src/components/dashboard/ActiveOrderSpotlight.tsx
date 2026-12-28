'use client';

import Link from 'next/link';
import { ArrowRight, ShieldCheck, Headphones } from 'lucide-react';
import { formatServiceNameVi, formatCoachingTypeVi } from '@/lib/orderStatus';
import GameLogo from '@/components/GameLogo';
import { DashboardPulseDot } from './DashboardMotion';

interface ActiveOrderSpotlightProps {
  order?: any;
  spotlightOrder?: any;
}

function getGamePointUnit(gameCode?: string | null): string {
  const code = String(gameCode || 'LOL').toUpperCase().trim();
  if (code === 'VALORANT' || code === 'VAL' || code === 'VALMOBILE') return 'RR';
  if (
    code === 'AOV' ||
    code === 'LIENQUAN' ||
    code === 'LQM' ||
    code === 'WILDRIFT' ||
    code === 'FREEFIRE'
  ) {
    return 'Sao';
  }
  if (code === 'DOTA2') return 'MMR';
  if (code === 'CS2') return 'Rating';
  if (code === 'LOL' || code === 'TFT') return 'LP';
  return 'Điểm';
}

function normalizeRankText(rank?: string | null): string {
  if (!rank) return '';
  return rank
    .replace(/\s*[\u2605\u2B50]\s*/g, ' Sao ')
    .replace(/\(\s+/g, '(')
    .replace(/\s+\)/g, ')')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

export default function ActiveOrderSpotlight({
  order,
  spotlightOrder,
}: ActiveOrderSpotlightProps) {
  const active = spotlightOrder || order;
  if (!active) return null;

  const gameCode = active.snapshot?.gameCode || active.details?.gameCode || 'LOL';
  const pointUnit = active.details?.unit || getGamePointUnit(gameCode);
  const isCoaching = active.serviceType === 'COACHING' || Boolean(active.details?.is_coaching);
  const isPointBoost = Boolean(
    active.details?.is_point_boost ||
      active.details?.calc_mode === 'BY_LP' ||
      active.details?.segment
  );
  const serviceDisplayName =
    active.snapshot?.serviceName ||
    active.details?.service_name ||
    formatServiceNameVi(active.serviceType, active.details);

  const coachingLabel = isCoaching
    ? formatCoachingTypeVi(active.details?.coaching_type, active.details?.coaching_type_label)
    : null;
  const coachingHours = active.details?.hours || 1;
  const coachingUnit = active.details?.unit || 'Giờ';

  const fromRank = normalizeRankText(
    active.snapshot?.initialState?.rankLabel || active.details?.current_rank
  );
  const toRank = normalizeRankText(
    active.snapshot?.targetState?.rankLabel ||
      active.details?.desired_rank ||
      active.details?.target_rank
  );

  return (
    <div className="relative rounded-2xl sm:rounded-3xl bg-gradient-to-br from-cyan-500/[0.13] via-[#0B1320] to-[#090D16] border border-cyan-500/30 p-4 sm:p-6 backdrop-blur-xl shadow-[0_10px_35px_rgba(6,182,212,0.14)] overflow-hidden">
      <div className="absolute top-0 right-0 w-96 h-full bg-cyan-500/5 blur-3xl pointer-events-none" />

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 sm:gap-6 relative z-10">
        <div>
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 mb-2.5">
            <DashboardPulseDot color="cyan" size="sm" />
            <span className="text-[10.5px] sm:text-xs font-extrabold uppercase tracking-wider text-cyan-400">
              {isCoaching
                ? active.status === 'IN_PROGRESS'
                  ? 'Đang Coaching 1-1'
                  : 'Lịch Coaching 1-1'
                : 'Đang cày (Live Tracking)'}
            </span>
            <span className="text-zinc-600">•</span>
            <span className="font-mono text-[11px] sm:text-xs text-zinc-400 font-bold">
              #{active.orderCode || active._id.slice(-6).toUpperCase()}
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/12 border border-emerald-500/30 text-emerald-400 text-[10px] font-bold">
              <ShieldCheck className="w-3 h-3 text-emerald-400 shrink-0" />
              Bảo đảm Ký quỹ
            </span>
          </div>

          <h3 className="text-base sm:text-2xl font-black text-white tracking-tight flex flex-wrap items-center gap-2 sm:gap-3">
            <GameLogo game={gameCode} size="xs" />
            <span>{serviceDisplayName}</span>
            {isCoaching ? (
              <span className="text-xs sm:text-sm font-semibold text-cyan-300 bg-black/45 px-2.5 py-1 rounded-lg border border-white/10 font-sans inline-flex items-center gap-1.5">
                <Headphones className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                <span>
                  {coachingLabel} • {coachingHours} {coachingUnit}
                </span>
              </span>
            ) : isPointBoost ? (
              <span className="text-xs sm:text-sm font-semibold text-zinc-400 flex items-center gap-1.5 font-sans bg-black/45 px-2.5 py-1 rounded-lg border border-white/10">
                <span className="text-zinc-200">
                  {active.details?.start_lp ?? active.details?.current_points ?? 0} {pointUnit}
                </span>
                <ArrowRight className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-cyan-400" />
                <span className="text-cyan-300 font-bold">
                  {active.details?.target_lp ??
                    active.details?.desired_points ??
                    active.details?.target_points ??
                    100}{' '}
                  {pointUnit}
                </span>
              </span>
            ) : fromRank && toRank ? (
              <span className="text-xs sm:text-sm font-semibold text-zinc-400 flex items-center gap-1.5 font-sans bg-black/45 px-2.5 py-1 rounded-lg border border-white/10">
                <span className="text-zinc-100">{fromRank}</span>
                <ArrowRight className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-cyan-400" />
                <span className="text-cyan-400 font-extrabold">{toRank}</span>
              </span>
            ) : active.details?.num_games ? (
              <span className="text-xs sm:text-sm font-semibold text-cyan-300 bg-black/45 px-2.5 py-1 rounded-lg border border-white/10 font-sans">
                +{active.details.num_games} Trận thắng
              </span>
            ) : null}
          </h3>
          <p className="text-[11.5px] sm:text-xs text-zinc-400 mt-1.5 leading-relaxed">
            {isCoaching
              ? 'Buổi huấn luyện 1-1 diễn ra qua phòng Voice Discord riêng, được Bot tự động ghi nhận thời lượng và bảo vệ 100%.'
              : `Booster đang được hệ thống giám sát tự động qua VPN riêng. Mọi trận đấu đều cập nhật điểm ${pointUnit} trực tiếp.`}
          </p>
        </div>

        <div className="flex items-center shrink-0 w-full md:w-auto">
          <Link
            href={`/orders/${active._id}`}
            className="w-full md:w-auto flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-[#05080F] font-black text-xs sm:text-sm shadow-[0_0_22px_rgba(6,182,212,0.38)] transition-all hover:scale-[1.02] active:scale-[0.97]"
          >
            <span>{isCoaching ? 'Vào Phòng & Chat' : 'Xem Trận Đấu & Chat'}</span>
            <ArrowRight className="w-4 h-4 stroke-[2.5]" />
          </Link>
        </div>
      </div>
    </div>
  );
}
