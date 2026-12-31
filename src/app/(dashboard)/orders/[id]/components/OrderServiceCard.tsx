'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { Trophy, Clock, Pencil, Sparkles, Shuffle, Eye } from 'lucide-react';
import ImageLightbox from '@/components/ui/ImageLightbox';
import { getLaneMeta } from '@/lib/lanes';
import { formatRankDisplayVi } from '@/lib/riotRanks';
import { formatCoachingTypeVi } from '@/lib/orderStatus';
import { calculateAovStarDifferencePricing } from '@/lib/aov';
import { formatServiceName, getOrderGameCode } from './orderHelpers';
import EditOptionsModal from './EditOptionsModal';
import NetWinsOrderView from '@/components/orders/NetWinsOrderView';
import RankBoostOrderView from '@/components/orders/RankBoostOrderView';
import PromotionOrderView from '@/components/orders/PromotionOrderView';
import PlacementsOrderView from '@/components/orders/PlacementsOrderView';
import MatchesOrderView from '@/components/orders/MatchesOrderView';
import MasteryOrderView from '@/components/orders/MasteryOrderView';
import LevelingOrderView from '@/components/orders/LevelingOrderView';
import OnBetOrderView from '@/components/orders/OnBetOrderView';
import CoachingOrderView from '@/components/orders/CoachingOrderView';
import ChampionOrAgentBadge from '@/components/orders/ChampionOrAgentBadge';

interface OrderServiceCardProps {
  order: any;
  isBooster: boolean;
  isCustomer: boolean;
  onPayRemaining?: (amount: number) => void;
  onRefund?: (amount: number) => void;
  vodLink?: string;
  setVodLink?: (val: string) => void;
  onUpdateVodLink?: () => void;
  isUpdatingVod?: boolean;
}

const optionLabels: Record<string, string> = {
  specificRole: 'Tùy chọn vị trí / đường',
  roles: 'Tùy chọn vị trí / đường',
  specificChamps: 'Tùy chọn tướng tủ',
  champions: 'Tướng chỉ định',
  schedule: 'Khung giờ chơi / cấm chơi',
  livestream: 'Phát trực tiếp (Livestream)',
  streaming: 'Phát trực tiếp (Livestream)',
  flash: 'Cày siêu tốc',
  duo: 'Duo cùng Booster',
  express: 'Cày siêu tốc',
  priority: 'Cày ưu tiên hoàn thành',
  coaching: 'Kèm riêng 1-1',
};

export default function OrderServiceCard({
  order,
  isBooster,
  isCustomer,
  onPayRemaining,
  onRefund,
  vodLink,
  setVodLink,
  onUpdateVodLink,
  isUpdatingVod,
}: OrderServiceCardProps) {
  const gameCode = getOrderGameCode(order);
  const isValorant = gameCode.includes('VAL');
  const router = useRouter();
  const [isEditOptionsOpen, setIsEditOptionsOpen] = useState(false);
  const [proofLightboxUrl, setProofLightboxUrl] = useState<string | null>(null);

  // Trích xuất các tùy chọn addons
  const activeOptions = Object.entries(
    order.details?.addons ||
      order.options ||
      order.details?.service_data?.addons ||
      {}
  ).filter(([, val]) => val === true || (Array.isArray(val) && val.length > 0));

  const extractedRoles: string[] = (() => {
    const raw =
      order.options?.roles ||
      order.options?.selectedRoles ||
      order.details?.roles ||
      order.details?.selectedRoles ||
      order.details?.addons?.roles ||
      order.details?.addons?.selectedRoles ||
      order.details?.service_data?.roles;
    if (Array.isArray(raw) && raw.length > 0) return raw.map(String);
    if (typeof raw === 'string' && raw.trim()) return [raw.trim()];
    return [];
  })();

  const hasSpecificRole = Boolean(
    order.options?.specificRole ||
      order.details?.addons?.specificRole ||
      order.details?.specificRole ||
      extractedRoles.length > 0
  );

  const extractedChampions: string[] = (() => {
    const raw =
      order.options?.champions ||
      order.options?.selectedChampions ||
      order.details?.champions ||
      order.details?.selectedChampions ||
      order.details?.addons?.champions ||
      order.details?.addons?.selectedChampions ||
      order.details?.service_data?.champions;
    if (Array.isArray(raw) && raw.length > 0) return raw.map(String);
    if (typeof raw === 'string' && raw.trim()) return [raw.trim()];
    return [];
  })();

  const hasSpecificChamps = Boolean(
    order.options?.specificChamps ||
      order.details?.addons?.specificChamps ||
      order.details?.specificChamps ||
      extractedChampions.length > 0
  );

  const scheduleDetails =
    order.options?.scheduleDetails ||
    order.details?.scheduleDetails ||
    order.details?.addons?.scheduleDetails ||
    order.details?.service_data?.scheduleDetails;

  const hasSchedule = Boolean(
    order.options?.schedule ||
      order.details?.addons?.schedule ||
      order.details?.schedule ||
      scheduleDetails
  );

  const scheduleOption = activeOptions.find(([k]) => k === 'schedule');
  const simpleOptions = activeOptions.filter(([k]) => {
    if (k === 'schedule' || k === 'scheduleDetails') return false;
    if (k === 'roles' || k === 'selectedRoles' || k === 'specificRole' || k === 'rolesDisplay') return false;
    if (k === 'champions' || k === 'selectedChampions' || k === 'specificChamps') return false;
    return true;
  });

  const renderWithStarIcons = (content: string) => {
    if (!content) return content;
    const parts = content.split(/(\b(?:sao|Sao)\b)/);
    if (parts.length === 1) return content;

    return (
      <>
        {parts.map((part, index) => {
          if (part.toLowerCase() === 'sao') {
            return (
              <span key={index} className="inline-flex items-center align-middle mx-0.5">
                <Image
                  src="/images/icons/star.png"
                  alt="⭐"
                  width={14}
                  height={14}
                  className="w-3.5 h-3.5 object-contain inline-block -mt-0.5"
                />
              </span>
            );
          }
          return <React.Fragment key={index}>{part}</React.Fragment>;
        })}
      </>
    );
  };

  const canEditOptions =
    isCustomer &&
    ['PAID', 'ACCEPTED'].includes(order.status) &&
    (hasSpecificRole || hasSpecificChamps || hasSchedule);

  return (
    <>
      {/* Service Info */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-bold text-zinc-400 uppercase flex items-center gap-2">
            <Trophy className="w-4 h-4" /> Dịch vụ
          </h3>
          {canEditOptions && (
            <button
              type="button"
              onClick={() => setIsEditOptionsOpen(true)}
              className="px-2.5 py-1 rounded-lg bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 hover:text-blue-300 border border-blue-500/25 text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer shadow-sm active:scale-95 whitespace-nowrap shrink-0"
            >
              <Pencil className="w-3.5 h-3.5 shrink-0" /> Điều chỉnh tùy chọn
            </button>
          )}
        </div>
        <div className="bg-zinc-950 p-3 sm:p-4 rounded-xl border border-zinc-800 space-y-2.5 sm:space-y-3 text-xs sm:text-sm">
          <div className="flex justify-between items-start gap-3">
            <span className="text-zinc-500 whitespace-nowrap shrink-0">Loại dịch vụ:</span>
            <span className="text-white font-bold text-right leading-snug">
              {formatServiceName(order.serviceType || order.snapshot?.serviceSlug, order.details)}
            </span>
          </div>
          {(order.details?.selected_champion || order.details?.target_badge) && (
            <div className="pt-2 border-t border-zinc-800/80 space-y-2.5">
              {order.details?.selected_champion?.name && (
                <div className="flex justify-between items-center gap-3">
                  <span className="text-zinc-500 whitespace-nowrap shrink-0">Tướng cày Top:</span>
                  <div className="flex items-center gap-2 font-bold text-white">
                    {order.details.selected_champion.imageUrl && (
                      <img
                        src={order.details.selected_champion.imageUrl}
                        alt={order.details.selected_champion.name}
                        className="w-6 h-6 rounded-full object-cover border border-amber-400/50 shrink-0"
                      />
                    )}
                    <span>{order.details.selected_champion.name}</span>
                  </div>
                </div>
              )}
              {(order.details?.target_badge_label || order.details?.target_badge) && (
                <div className="flex justify-between items-center gap-3">
                  <span className="text-zinc-500 whitespace-nowrap shrink-0">Cục Top mục tiêu:</span>
                  <div className="flex items-center gap-1.5 font-bold text-amber-300">
                    {order.details?.target_badge_image && (
                      <img
                        src={order.details.target_badge_image}
                        alt={order.details?.target_badge_label || ''}
                        className="w-5 h-5 object-contain shrink-0"
                      />
                    )}
                    <span>{order.details?.target_badge_label || order.details?.target_badge}</span>
                  </div>
                </div>
              )}
              {order.details?.current_rank && (
                <div className="flex justify-between items-center gap-3">
                  <span className="text-zinc-500 whitespace-nowrap shrink-0">Rank hiện tại:</span>
                  <span className="font-semibold text-zinc-200">{order.details.current_rank}</span>
                </div>
              )}
              {Number(order.details?.current_power) > 0 && (
                <div className="flex justify-between items-center gap-3">
                  <span className="text-zinc-500 whitespace-nowrap shrink-0">Lực chiến hiện tại:</span>
                  <span className="font-mono font-bold text-cyan-300">
                    {Number(order.details.current_power).toLocaleString('vi-VN')} điểm
                  </span>
                </div>
              )}
              {order.details?.proof_image && (
                <div className="flex justify-between items-center gap-3 pt-1">
                  <span className="text-zinc-500 whitespace-nowrap shrink-0">Ảnh xác minh:</span>
                  <button
                    type="button"
                    onClick={() => setProofLightboxUrl(order.details.proof_image)}
                    className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs font-bold text-emerald-400 cursor-pointer"
                  >
                    <img
                      src={order.details.proof_image}
                      alt="Ảnh xác minh"
                      className="w-6 h-6 rounded object-cover border border-zinc-700"
                    />
                    <span className="inline-flex items-center gap-1">
                      <Eye size={12} /> Xem ảnh
                    </span>
                  </button>
                </div>
              )}
            </div>
          )}
          <div className="flex justify-between items-start gap-3">
            <span className="text-zinc-500 whitespace-nowrap shrink-0">Mục tiêu:</span>
            <span className="text-blue-400 font-bold text-right leading-snug">
              {renderWithStarIcons(
                (() => {
                  if (order.details?.selected_champion || order.details?.target_badge) {
                    const champName = order.details?.selected_champion?.name || 'Tướng';
                    const badgeLabel = order.details?.target_badge_label || order.details?.target_badge || 'Cục Top';
                    return `${champName} ➜ ${badgeLabel}`;
                  }
                  if (order.details?.pricingModel === 'BY_RANK_TIER' && order.details?.current_rank && order.details?.desired_rank) {
                    return `${order.details.current_rank} ➜ ${order.details.desired_rank}`;
                  }
                  if (order.serviceType === 'MATCHES' || order.details?.is_matches) {
                    const queue = order.details?.queue_type === 'FLEX' ? 'Linh hoạt' : 'Đơn / Đôi';
                    const count =
                      order.details?.match_count ||
                      order.details?.matches ||
                      order.details?.steps_count ||
                      order.details?.num_games ||
                      1;
                    return `Cày ${count} trận (${queue})`;
                  }
                  if (order.serviceType === 'PLACEMENTS' || order.details?.is_placements) {
                    const queue = order.details?.queue_type === 'FLEX' ? 'Linh hoạt' : 'Đơn / Đôi';
                    const count =
                      order.details?.placement_matches ||
                      order.details?.matches ||
                      order.details?.steps_count ||
                      order.details?.num_games ||
                      5;
                    const prevRank =
                      order.details?.previous_rank_label ||
                      formatRankDisplayVi(order.details?.previous_season_rank || order.details?.prev_rank, gameCode) ||
                      'Chưa có';
                    return `Cày ${count} trận (${queue} • Mùa trước: ${prevRank})`;
                  }
                  if (order.serviceType === 'NET_WINS') {
                    const isPointBoost = Boolean(
                      order.details?.is_point_boost ||
                        order.details?.calc_mode === 'BY_LP' ||
                        order.details?.segment
                    );
                    const unit = order.details?.unit || 'LP';
                    const segmentLabel =
                      order.details?.segment_label ||
                      (order.details?.segment ? formatRankDisplayVi(order.details.segment, gameCode) : null);
                    const rankLabel =
                      segmentLabel ||
                      formatRankDisplayVi(order.details?.current_rank || order.details?.rank, gameCode) ||
                      'Khởi điểm';

                    if (order.details?.is_odd_star && order.details?.current_rank && order.details?.desired_rank) {
                      const calc = calculateAovStarDifferencePricing(
                        order.details.current_rank,
                        order.details.desired_rank,
                      );
                      const displayStars = calc.totalStars > 0
                        ? calc.totalStars
                        : Number(order.details.gained_points || 0);
                      return `${order.details.current_rank} ➜ ${order.details.desired_rank} (+${displayStars} Sao)`;
                    }

                    if (isPointBoost) {
                      const start =
                        order.details?.start_lp ??
                        order.details?.current_points ??
                        order.details?.current_lp ??
                        0;
                      const target =
                        order.details?.target_lp ??
                        order.details?.desired_points ??
                        order.details?.target_points ??
                        start + (order.details?.gained_points || 0);
                      return `${start} ${unit} ➜ ${target} ${unit} (${rankLabel})`;
                    }

                    return order.details?.calc_mode === 'BY_GAMES' || order.details?.num_games
                      ? `+${order.details?.num_games || 0} Trận thắng (${rankLabel})`
                      : `${order.details?.start_lp ?? order.details?.current_lp ?? 0} LP ➜ ${
                          order.details?.target_lp ?? 0
                        } LP (${rankLabel})`;
                  }
                  if (order.serviceType === 'MASTERY') {
                    return `${order.details.champion} (Lv.${order.details.current_mastery} ➜ Lv.${order.details.desired_mastery})`;
                  }
                  if (order.serviceType === 'ONBET') {
                    return `${order.details.game_count} Trận (${order.details.rank_label})`;
                  }
                  if (order.serviceType === 'COACHING') {
                    return `${formatCoachingTypeVi(order.details.coaching_type, order.details.coaching_type_label)} • ${order.details.hours} ${order.details.unit || 'Giờ'}`;
                  }
                  // Default (Rank Boost, Leveling, Promotion)
                  const curr = order.details.current_rank
                    ? formatRankDisplayVi(order.details.current_rank, gameCode)
                    : order.details.current_level;
                  const des = order.details.desired_rank
                    ? formatRankDisplayVi(order.details.desired_rank, gameCode)
                    : order.details.desired_level;
                  return `${curr} ➜ ${des}`;
                })()
              )}
            </span>
          </div>

          {/* Vị trí / Đường hoặc Vai trò (Role) chỉ định */}
          {hasSpecificRole && (
            <div className="flex justify-between items-start pt-3 border-t border-zinc-800 gap-3">
              <span className="text-zinc-500 shrink-0">
                {isValorant ? 'Vai trò (Role):' : 'Vị trí / Đường:'}
              </span>
              <div className="flex items-center gap-1.5 flex-wrap justify-end">
                {extractedRoles.length > 0 ? (
                  extractedRoles.map((roleId: string) => {
                    const meta = getLaneMeta(roleId, gameCode);
                    const badgeColorClass =
                      meta.accentColor === 'emerald'
                        ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                        : meta.accentColor === 'purple'
                          ? 'bg-purple-500/10 border-purple-500/30 text-purple-300'
                          : meta.accentColor === 'amber'
                            ? 'bg-amber-500/10 border-amber-500/30 text-amber-300'
                            : 'bg-blue-500/10 border-blue-500/25 text-blue-300';
                    return (
                      <span
                        key={roleId}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl border font-bold text-xs shadow-sm ${badgeColorClass}`}
                      >
                        {meta.image && (
                          <span
                            className={
                              isValorant
                                ? 'w-5 h-5 rounded-full bg-zinc-950 border border-white/10 flex items-center justify-center p-0.5 shrink-0'
                                : 'w-4 h-4 flex items-center justify-center shrink-0'
                            }
                          >
                            <Image
                              src={meta.image}
                              alt={meta.name}
                              width={16}
                              height={16}
                              className="w-full h-full object-contain"
                            />
                          </span>
                        )}
                        <span>{meta.name}</span>
                      </span>
                    );
                  })
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-purple-500/10 border border-purple-500/25 text-purple-300 font-bold text-xs shadow-sm">
                    <Shuffle className="w-3.5 h-3.5 text-purple-400" />
                    <span>{isValorant ? 'Vai trò Bất Kỳ (Linh hoạt)' : 'Đường Bất Kỳ (Linh hoạt)'}</span>
                  </span>
                )}
              </div>
            </div>
          )}

          {/* Tướng / Đặc vụ chỉ định (ẩn nếu đã hiển thị ở khối Top Tướng phía trên) */}
          {hasSpecificChamps && !order.details?.selected_champion && (
            <div className="flex justify-between items-center pt-3 border-t border-zinc-800 gap-3">
              <span className="text-zinc-500 shrink-0">
                {isValorant ? 'Đặc vụ chỉ định:' : 'Tướng chỉ định:'}
              </span>
              <div className="flex items-center gap-1.5 flex-wrap justify-end">
                {extractedChampions.length > 0 ? (
                  extractedChampions.map((champ: string) => (
                    <ChampionOrAgentBadge
                      key={champ}
                      name={champ}
                      gameCode={gameCode}
                      size="md"
                    />
                  ))
                ) : (
                  <span className="text-xs text-zinc-400">Booster tự chọn</span>
                )}
              </div>
            </div>
          )}

          {/* Các tùy chọn mở rộng khác (Cày siêu tốc, Duo, Stream, Đặt lịch) */}
          {simpleOptions.length > 0 && (
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center pt-2.5 border-t border-zinc-800 gap-2">
              <span className="text-zinc-500 shrink-0">Tùy chọn khác:</span>
              <div className="flex items-center gap-1.5 flex-wrap justify-start sm:justify-end">
                {simpleOptions.map(([key, val]) => (
                  <span
                    key={key}
                    className="px-2.5 py-1 bg-zinc-900 border border-zinc-700/80 rounded-xl text-xs text-zinc-300 font-medium whitespace-nowrap"
                  >
                    {isValorant && (key === 'specificRole' || key === 'roles')
                      ? 'Tùy chọn vai trò (Role)'
                      : isValorant && (key === 'specificChamps' || key === 'champions')
                        ? 'Tùy chọn Đặc vụ'
                        : optionLabels[key] || key}
                    {Array.isArray(val) && typeof val[0] !== 'object' ? `: ${val.join(', ')}` : ''}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Lịch Cày Cam Kết (Scheduled Boosting - SLA) */}
          {hasSchedule && (
            <div className="pt-2.5 border-t border-zinc-800">
              <div className="bg-blue-500/10 rounded-xl p-3 sm:p-3.5 border border-blue-500/30 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-blue-400 text-xs flex items-center gap-1.5 font-bold min-w-0">
                    <Clock size={14} className="shrink-0" />
                    <span className="truncate">Lịch Cày Đặt Trước (SLA)</span>
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-300 font-mono text-[10px] font-bold border border-blue-500/30 whitespace-nowrap shrink-0">
                    <span className="sm:hidden">GMT+7</span>
                    <span className="hidden sm:inline">{scheduleDetails?.timezone || 'GMT+7'}</span>
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="p-2 rounded-lg bg-zinc-900/80 border border-white/5">
                    <span className="text-zinc-500 text-[11px] block">Ngày bắt đầu cày:</span>
                    <span className="font-bold text-white font-mono">
                      {scheduleDetails?.startDate
                        ? scheduleDetails.startDate.split('-').reverse().join('/')
                        : 'Theo thỏa thuận'}
                    </span>
                  </div>

                  <div className="p-2 rounded-lg bg-zinc-900/80 border border-white/5">
                    <span className="text-zinc-500 text-[11px] block">Khung giờ thực hiện:</span>
                    <span className="font-bold text-cyan-300 font-mono">
                      {scheduleDetails?.timeWindow === 'CUSTOM'
                        ? `${scheduleDetails.customStartTime || '20:00'} – ${scheduleDetails.customEndTime || '23:00'}`
                        : (scheduleDetails?.timeWindow || '19:00 – 23:00 (Ca Tối)')}
                    </span>
                  </div>
                </div>

                {scheduleDetails?.customerNote && (
                  <div className="text-[11px] text-zinc-300 bg-black/40 p-2 rounded-lg border border-white/5">
                    <strong className="text-zinc-400">Ghi chú của khách:</strong> {scheduleDetails.customerNote}
                  </div>
                )}

                <p className="text-[11px] text-zinc-400 pt-1.5 border-t border-blue-500/20 leading-relaxed">
                  <span className="text-emerald-400 font-bold">Cam kết: </span>
                  Booster đăng nhập đúng giờ • Khách không vào game trong khung giờ này.
                </p>
              </div>
            </div>
          )}

          {/* Khung giờ nghỉ cũ nếu có */}
          {scheduleOption && Array.isArray(scheduleOption[1]) && scheduleOption[1].length > 0 && (
            <div className="pt-2.5 border-t border-zinc-800">
              <div className="bg-red-500/5 rounded-xl p-3 border border-red-500/15">
                <span className="text-red-400 text-xs mb-2 flex items-center gap-1.5 font-bold">
                  <Clock size={12} /> Khung giờ nghỉ (Cấm Booster chơi):
                </span>
                <div className="flex flex-wrap gap-2">
                  {scheduleOption[1].map((w: any, idx: number) => (
                    <span
                      key={idx}
                      className="text-xs font-bold px-2.5 py-1 bg-red-500/10 text-red-400 border border-red-500/25 rounded-lg flex items-center gap-1.5"
                    >
                      {w.start} - {w.end}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* NET WINS SPECIAL VIEW */}
      {order.serviceType === 'NET_WINS' && (
        <NetWinsOrderView
          order={order}
          isBooster={isBooster}
          isCustomer={isCustomer}
          onPayRemaining={onPayRemaining}
          onRefund={onRefund}
        />
      )}

      {/* RANK BOOST SPECIAL VIEW (NEW) */}
      {order.serviceType === 'RANK_BOOST' && <RankBoostOrderView order={order} />}

      {/* PROMOTION SPECIAL VIEW */}
      {order.serviceType === 'PROMOTION' && <PromotionOrderView order={order} />}

      {/* PLACEMENTS SPECIAL VIEW */}
      {order.serviceType === 'PLACEMENTS' && (
        <PlacementsOrderView order={order} isBooster={isBooster} />
      )}

      {/* MATCHES SPECIAL VIEW (CÀY THEO SỐ TRẬN) */}
      {(order.serviceType === 'MATCHES' || order.details?.is_matches) && (
        <MatchesOrderView order={order} isBooster={isBooster} />
      )}

      {/* MASTERY SPECIAL VIEW */}
      {order.serviceType === 'MASTERY' && <MasteryOrderView order={order} />}

      {/* LEVELING SPECIAL VIEW */}
      {order.serviceType === 'LEVELING' && <LevelingOrderView order={order} isBooster={isBooster} />}

      {/* ONBET SPECIAL VIEW */}
      {order.serviceType === 'ONBET' && <OnBetOrderView order={order} />}

      {/* COACHING SPECIAL VIEW */}
      {order.serviceType === 'COACHING' && (
        <CoachingOrderView
          order={order}
          isBooster={isBooster}
          vodLink={vodLink}
          setVodLink={setVodLink}
          onUpdateVodLink={onUpdateVodLink}
          isUpdatingVod={isUpdatingVod}
        />
      )}

      {/* MODAL ĐIỀU CHỈNH TÙY CHỌN MỞ RỘNG (DÀNH CHO KHÁCH HÀNG KHI CHƯA IN_PROGRESS) */}
      <EditOptionsModal
        isOpen={isEditOptionsOpen}
        onClose={() => setIsEditOptionsOpen(false)}
        order={order}
        onSuccess={() => router.refresh()}
      />
      <ImageLightbox
        isOpen={Boolean(proofLightboxUrl)}
        src={proofLightboxUrl || ''}
        alt="Ảnh chụp màn hình Tướng trong game"
        title="Ảnh xác minh thông số Tướng & Rank"
        onClose={() => setProofLightboxUrl(null)}
      />
    </>
  );
}
