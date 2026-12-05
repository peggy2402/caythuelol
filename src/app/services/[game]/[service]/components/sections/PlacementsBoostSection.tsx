import React from 'react';
import { Medal, Crown, Gamepad2, Swords, Users, ChevronDown, Check, Shield } from 'lucide-react';
import ServerFlag from '@/components/ServerFlag';
import { getPlacementTiers } from '@/lib/games';
import {
  LolServer,
  TIER_CONFIG,
  VALORANT_TIER_CONFIG,
} from '../../constants/bookingConfig';

interface PlacementsBoostSectionProps {
  isPlacements: boolean;
  placementMatches: number;
  setPlacementMatches: (m: number) => void;
  previousSeasonRank: string;
  setPreviousSeasonRank: (rank: string) => void;
  getPlacementTierPrice: (tier: string) => number;
  placementEffectivePricePerMatch: number;
  queueType: string;
  setQueueType: (q: string) => void;
  isValorant: boolean;
  isAov: boolean;
  currentServerObj: LolServer;
  setIsServerModalOpen: (open: boolean) => void;
}

export function PlacementsBoostSection({
  isPlacements,
  placementMatches,
  setPlacementMatches,
  previousSeasonRank,
  setPreviousSeasonRank,
  getPlacementTierPrice,
  placementEffectivePricePerMatch,
  queueType,
  setQueueType,
  isValorant,
  isAov,
  currentServerObj,
  setIsServerModalOpen,
}: PlacementsBoostSectionProps) {
  if (!isPlacements) return null;

  const placementTiers = getPlacementTiers(isValorant ? 'VALORANT' : 'LOL');
  const activeTierMetaMap = isValorant ? VALORANT_TIER_CONFIG : TIER_CONFIG;
  const selectedPlacementTier =
    placementTiers.find((t) => t.id === previousSeasonRank) || placementTiers[0];

  return (
    <div className="p-4 sm:p-6 rounded-2xl sm:rounded-3xl bg-zinc-900/80 border border-white/10 shadow-2xl backdrop-blur-md space-y-5 sm:space-y-6">
      {/* Header Cấu hình Phân Hạng Đầu Mùa */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 pb-4 border-b border-white/5">
        <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
          <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 shrink-0 shadow-[0_0_15px_rgba(245,158,11,0.15)]">
            <Medal className="w-5 h-5" />
          </div>
          <div className="min-w-0 flex-1 space-y-0.5">
            <h3 className="font-extrabold text-white text-[15px] sm:text-base leading-snug flex items-center gap-1.5 flex-wrap">
              <span>{isValorant ? 'Cấu Hình Phân Hạng Valorant' : 'Cấu Hình Phân Hạng Đầu Mùa'}</span>
              <span className="text-red-500">*</span>
            </h3>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Chọn mức Rank mùa trước (hoặc Acc mới chưa từng có Rank) và số trận phân hạng cần cày (1 đến 5 trận)
            </p>
          </div>
        </div>

        <div className="self-start sm:self-center inline-flex items-center gap-1.5 bg-gradient-to-r from-amber-500/15 to-yellow-500/10 border border-amber-500/30 px-3 sm:px-3.5 py-1.5 rounded-xl shadow-[0_0_15px_rgba(245,158,11,0.1)] whitespace-nowrap shrink-0">
          <span className="text-[11px] sm:text-xs text-zinc-400 font-medium whitespace-nowrap">Đã chọn:</span>
          <span className="text-xs sm:text-sm font-black text-amber-400 font-mono whitespace-nowrap">
            {placementMatches} trận
          </span>
        </div>
      </div>

      {/* 1. Chọn Rank Mùa Trước (Hỗ trợ cả Acc mới Unrated/Unranked & đúng hệ thống Rank theo tựa game) */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-2">
          <label className="text-xs font-bold text-zinc-200 flex items-center gap-2">
            <Crown size={14} className="text-amber-400 shrink-0" />
            <span>Mức Rank Mùa Trước Của Bạn</span>
            <span className="text-red-500">*</span>
          </label>
          <span className="text-[11px] text-zinc-500">
            {isValorant ? 'Unrated (Acc mới Lv.20) đến Immortal' : 'Chưa có Rank (Acc mới Lv.30) đến Cao Thủ'}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3">
          {placementTiers.map((tier) => {
            const tierMeta = activeTierMetaMap[tier.id];
            const isSelected = previousSeasonRank === tier.id;
            const matchPriceForTier = getPlacementTierPrice(tier.id);
            const isUnrankedTier = tier.id === 'UNRANKED';
            const parenIdx = tier.name.indexOf('(');
            const primaryLabel = parenIdx > 0 ? tier.name.slice(0, parenIdx).trim() : tier.name;
            const subLabel =
              parenIdx > 0 ? tier.name.slice(parenIdx + 1).replace(/\)$/, '').trim() : null;

            return (
              <button
                key={tier.id}
                type="button"
                onClick={() => setPreviousSeasonRank(tier.id)}
                className={`relative p-3 sm:p-4 rounded-2xl border text-center transition-all duration-200 cursor-pointer flex flex-col items-center justify-center gap-2 group overflow-hidden ${
                  isSelected
                    ? isUnrankedTier
                      ? 'bg-gradient-to-b from-cyan-950/60 via-zinc-900/95 to-zinc-950 border-cyan-400/90 shadow-[0_0_24px_rgba(6,182,212,0.22)] ring-1 ring-cyan-400/30'
                      : `bg-gradient-to-b ${tierMeta?.bgGradient || 'from-amber-950/50 to-zinc-950'} ${tierMeta?.activeBorder || 'border-amber-400'} ${tierMeta?.glowClass || 'shadow-[0_0_24px_rgba(245,158,11,0.18)]'}`
                    : 'bg-zinc-950/75 border-zinc-800/80 hover:border-zinc-700 hover:bg-zinc-900/70 hover:-translate-y-0.5'
                }`}
              >
                {/* Micro-tag cho Acc mới (Unranked/Unrated) */}
                {subLabel && (
                  <span className="absolute top-2 left-2 text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-md bg-cyan-500/15 text-cyan-300 border border-cyan-500/25 leading-none">
                    {subLabel}
                  </span>
                )}

                {/* Dấu tick xác nhận góc trên phải */}
                {isSelected && (
                  <div
                    className={`absolute top-2.5 right-2.5 w-5 h-5 rounded-full flex items-center justify-center shadow-md ${
                      isUnrankedTier
                        ? 'bg-cyan-400 text-zinc-950'
                        : 'bg-amber-400 text-zinc-950'
                    }`}
                  >
                    <Check size={11} strokeWidth={3} />
                  </div>
                )}

                {/* Khung huy hiệu Rank căn giữa */}
                <div
                  className={`w-12 h-12 sm:w-14 sm:h-14 rounded-2xl flex items-center justify-center p-1.5 transition-all duration-200 group-hover:scale-105 ${
                    isSelected
                      ? 'bg-black/45 border border-white/15 shadow-inner'
                      : 'bg-black/35 border border-white/5 shadow-inner'
                  }`}
                >
                  {tier.icon ? (
                    <img
                      src={tier.icon}
                      alt={tier.name}
                      className="w-full h-full object-contain filter drop-shadow-[0_4px_10px_rgba(0,0,0,0.6)]"
                    />
                  ) : (
                    <Shield className="w-6 h-6 sm:w-7 sm:h-7 text-cyan-400 drop-shadow-[0_0_8px_rgba(34,211,238,0.4)]" />
                  )}
                </div>

                {/* Tên bậc Rank + Giá mỗi trận */}
                <div className="space-y-1.5 w-full flex flex-col items-center">
                  <div
                    className={`text-xs sm:text-[13px] font-extrabold leading-tight tracking-tight truncate max-w-full ${
                      isSelected
                        ? isUnrankedTier
                          ? 'text-cyan-300'
                          : tierMeta?.textColor || 'text-white'
                        : 'text-zinc-200 group-hover:text-white'
                    }`}
                  >
                    {primaryLabel}
                  </div>
                  <div
                    className={`inline-flex items-center px-2 py-0.5 rounded-lg text-[10px] sm:text-[11px] font-mono font-semibold whitespace-nowrap border transition-colors ${
                      isSelected
                        ? 'bg-black/45 border-white/15 text-zinc-100'
                        : 'bg-zinc-900/80 border-white/5 text-zinc-400 group-hover:text-zinc-300'
                    }`}
                  >
                    {matchPriceForTier.toLocaleString('vi-VN')} đ/trận
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Chọn Số Trận Phân Hạng (1 đến 5 Trận) */}
      <div className="space-y-3">
        <label className="text-xs font-bold text-zinc-200 flex items-center gap-2">
          <Gamepad2 size={14} className="text-blue-400 shrink-0" />
          <span>Số Trận Phân Hạng Cần Cày (1 đến 5 Trận)</span>
          <span className="text-red-500">*</span>
        </label>

        <div className="p-4 sm:p-5 rounded-2xl bg-zinc-950/80 border border-white/5 space-y-4 sm:space-y-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] sm:text-xs font-bold text-zinc-400 whitespace-nowrap shrink-0">
              1 trận <span className="hidden sm:inline font-medium text-zinc-500">(Tối thiểu)</span>
            </span>
            <div className="text-center min-w-0 flex-1">
              <span className="text-xl sm:text-2xl font-black text-white tracking-tight whitespace-nowrap">
                {placementMatches} <span className="text-xs sm:text-sm font-bold text-amber-400">TRẬN</span>
              </span>
              <div className="text-[11px] text-zinc-400 mt-0.5 font-mono truncate">
                {placementEffectivePricePerMatch.toLocaleString('vi-VN')} đ/trận · {selectedPlacementTier?.name || previousSeasonRank}
              </div>
            </div>
            <span className="text-[11px] sm:text-xs font-bold text-zinc-400 whitespace-nowrap shrink-0">
              5 trận <span className="hidden sm:inline font-medium text-zinc-500">(Tối đa)</span>
            </span>
          </div>

          {/* Range Input Slider (1 -> 5) */}
          <div className="relative px-1">
            <input
              type="range"
              min={1}
              max={5}
              step={1}
              value={placementMatches}
              onChange={(e) => setPlacementMatches(Number(e.target.value))}
              className="w-full h-3 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-amber-500 focus:outline-none transition-all"
              style={{
                background: `linear-gradient(to right, #f59e0b 0%, #eab308 ${((placementMatches - 1) / 4) * 100}%, #27272a ${((placementMatches - 1) / 4) * 100}%, #27272a 100%)`,
              }}
            />
          </div>

          {/* 5 Nút Chọn Nhanh 1..5 */}
          <div className="grid grid-cols-5 gap-1.5 sm:gap-2 pt-1">
            {[1, 2, 3, 4, 5].map((num) => {
              const isSelected = placementMatches === num;
              return (
                <button
                  key={num}
                  type="button"
                  onClick={() => setPlacementMatches(num)}
                  className={`py-2.5 rounded-xl text-xs font-bold transition-all flex flex-col items-center justify-center cursor-pointer ${
                    isSelected
                      ? 'bg-amber-500 text-zinc-950 shadow-lg shadow-amber-500/30 scale-[1.03] border border-amber-400'
                      : 'bg-zinc-900/90 text-zinc-400 hover:text-white hover:bg-zinc-800 border border-white/5'
                  }`}
                >
                  <span>{num}</span>
                  <span className="text-[9px] opacity-75 whitespace-nowrap">{num === 5 ? 'Đầy đủ' : 'trận'}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 3. Khối Chọn Hàng Đợi (Chỉ hiển thị cho LMHT; Valorant dùng mặc định Competitive) */}
      {!isValorant && !isAov && (
      <div className="space-y-2.5">
        <label className="text-xs font-bold text-zinc-300 flex items-center gap-2">
          <Swords size={14} className="text-blue-400" />
          <span>Chọn Loại Xếp Hạng</span>
          <span className="text-red-500">*</span>
        </label>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setQueueType('SOLO_DUO')}
            className={`p-4 rounded-2xl border text-left transition-all flex items-center gap-3.5 cursor-pointer ${
              queueType === 'SOLO_DUO'
                ? 'bg-gradient-to-r from-blue-950/40 via-blue-900/20 to-zinc-950 border-blue-500 ring-1 ring-blue-500/50 shadow-[0_0_20px_rgba(59,130,246,0.15)]'
                : 'bg-zinc-950/70 border-zinc-800 hover:border-zinc-700 text-zinc-400 hover:text-white'
            }`}
          >
            <div
              className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                queueType === 'SOLO_DUO'
                  ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30'
                  : 'bg-zinc-900 text-zinc-500 border border-white/5'
              }`}
            >
              <Swords size={20} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between">
                <h4 className={`text-sm font-extrabold ${queueType === 'SOLO_DUO' ? 'text-white' : 'text-zinc-300'}`}>
                  Đơn / Đôi
                </h4>
                {queueType === 'SOLO_DUO' && (
                  <span className="w-2 h-2 rounded-full bg-blue-400 animate-pulse" />
                )}
              </div>
              <p className="text-xs text-zinc-400 mt-0.5">Xếp hạng Solo / Duo 5v5</p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setQueueType('FLEX')}
            className={`p-4 rounded-2xl border text-left transition-all flex items-center gap-3.5 cursor-pointer ${
              queueType === 'FLEX'
                ? 'bg-gradient-to-r from-blue-950/40 via-blue-900/20 to-zinc-950 border-blue-500 ring-1 ring-blue-500/50 shadow-[0_0_20px_rgba(59,130,246,0.15)]'
                : 'bg-zinc-950/70 border-zinc-800 hover:border-zinc-700 text-zinc-400 hover:text-white'
            }`}
          >
            <div
              className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                queueType === 'FLEX'
                  ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30'
                  : 'bg-zinc-900 text-zinc-500 border border-white/5'
              }`}
            >
              <Users size={20} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between">
                <h4 className={`text-sm font-extrabold ${queueType === 'FLEX' ? 'text-white' : 'text-zinc-300'}`}>
                  Linh Hoạt (Flex)
                </h4>
                {queueType === 'FLEX' && (
                  <span className="w-2 h-2 rounded-full bg-blue-400 animate-pulse" />
                )}
              </div>
              <p className="text-xs text-zinc-400 mt-0.5">Xếp hạng Linh Hoạt 5v5</p>
            </div>
          </button>
        </div>
      </div>
      )}

      {/* 4. Chọn Server cho LOL (Valorant tự động nhận diện khu vực theo Riot ID) */}
      {!isValorant && !isAov && (
        <div className="space-y-2">
          <label className="text-xs font-bold text-zinc-300 flex items-center justify-between">
            <span>
              Chọn Máy Chủ (Server) <span className="text-red-500">*</span>
            </span>
            <span
              className="text-[11px] text-blue-400 cursor-pointer font-semibold"
              onClick={() => setIsServerModalOpen(true)}
            >
              16 máy chủ
            </span>
          </label>
          <button
            type="button"
            onClick={() => setIsServerModalOpen(true)}
            className="w-full bg-zinc-950 border border-zinc-800 hover:border-zinc-700 rounded-xl px-3.5 py-2.5 text-xs text-white font-medium flex items-center justify-between transition-all group shadow-inner cursor-pointer"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <ServerFlag code={currentServerObj.code} size="sm" />
              <span className="font-bold truncate text-white">{currentServerObj.name}</span>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-400 font-mono whitespace-nowrap shrink-0">
                {currentServerObj.code} · {currentServerObj.platformId}
              </span>
            </div>
            <ChevronDown
              size={14}
              className="text-zinc-500 group-hover:text-white shrink-0 ml-1 transition-colors"
            />
          </button>
        </div>
      )}
    </div>
  );
}

export default PlacementsBoostSection;
