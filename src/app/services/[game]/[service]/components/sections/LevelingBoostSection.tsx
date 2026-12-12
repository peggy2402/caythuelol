'use client';

import React from 'react';
import { Users, Minus, Plus, Lock, Sparkles, ShieldCheck, ArrowRight } from 'lucide-react';

interface LevelingBoostSectionProps {
  isLeveling: boolean;
  isValorant: boolean;
  isRiotGame: boolean;
  currentLevel: number;
  setCurrentLevel: (val: number) => void;
  desiredLevel: number;
  setDesiredLevel: (val: number) => void;
  maxLevel: number;
  unitPrice: number;
  checkedAccount?: {
    riotId: string;
    accountLevel?: number | null;
  } | null;
}

export function LevelingBoostSection({
  isLeveling,
  isValorant,
  isRiotGame,
  currentLevel,
  setCurrentLevel,
  desiredLevel,
  setDesiredLevel,
  maxLevel,
  unitPrice,
  checkedAccount = null,
}: LevelingBoostSectionProps) {
  if (!isLeveling) return null;

  const hasValidRiotLevel = Boolean(
    isRiotGame &&
      checkedAccount &&
      typeof checkedAccount.accountLevel === 'number' &&
      Number.isFinite(checkedAccount.accountLevel) &&
      checkedAccount.accountLevel < maxLevel
  );

  const levelsToBoost = Math.max(0, desiredLevel - currentLevel);
  const currentPercent = Math.min(100, Math.round((currentLevel / maxLevel) * 100));
  const targetPercent = Math.min(100, Math.round((desiredLevel / maxLevel) * 100));

  const presets = isValorant
    ? [
        { label: 'Lên Lv. 10', target: 10 },
        { label: 'Lên Lv. 15', target: 15 },
        { label: 'Lv. 20 (Mở Rank)', target: 20 },
      ]
    : [
        { label: 'Lên Lv. 15', target: 15 },
        { label: 'Lên Lv. 20', target: 20 },
        { label: 'Lv. 30 (Mở Rank)', target: 30 },
      ];

  const handleChangeCurrent = (next: number) => {
    if (hasValidRiotLevel) return;
    const clamped = Math.max(1, Math.min(maxLevel - 1, next));
    setCurrentLevel(clamped);
    if (desiredLevel <= clamped) {
      setDesiredLevel(Math.min(maxLevel, clamped + 1));
    }
  };

  const handleChangeDesired = (next: number) => {
    const clamped = Math.max(currentLevel + 1, Math.min(maxLevel, next));
    setDesiredLevel(clamped);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-blue-500/15 border border-blue-500/30 flex items-center justify-center text-blue-400 shrink-0">
            <Users size={16} />
          </div>
          <div>
            <h3 className="text-sm sm:text-base font-extrabold text-white leading-snug">
              Thiết Lập Cấp Độ Tài Khoản (Level 1 → {maxLevel})
            </h3>
            <p className="text-[11px] text-zinc-400">
              {isValorant
                ? 'Cày cấp độ lên Level 20 mở khóa chế độ Competitive (Đấu Xếp Hạng).'
                : 'Cày cấp độ lên Level 30 mở khóa Đấu Xếp Hạng LMHT, giữ trọn Tinh Hoa Lam.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <span className="px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-300 text-xs font-extrabold font-mono whitespace-nowrap shrink-0">
            Cần cày: +{levelsToBoost} cấp
          </span>
          <span className="px-2.5 py-1 rounded-full bg-zinc-950 border border-zinc-800 text-cyan-300 text-xs font-bold font-mono whitespace-nowrap shrink-0">
            {unitPrice.toLocaleString('vi-VN')} đ/cấp
          </span>
        </div>
      </div>

      {/* 2 Stepper Cards: Cấp hiện tại -> Cấp mục tiêu */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        {/* Cấp hiện tại */}
        <div className="p-3.5 sm:p-4 rounded-2xl bg-zinc-950/80 border border-zinc-800 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
              Cấp độ hiện tại
            </span>
            {hasValidRiotLevel ? (
              <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-cyan-300 bg-cyan-500/10 border border-cyan-500/25 px-2 py-0.5 rounded-full whitespace-nowrap shrink-0">
                <Lock size={10} className="shrink-0" />
                <span className="sm:hidden">Khóa Riot</span>
                <span className="hidden sm:inline">Đã khóa theo Riot</span>
              </span>
            ) : (
              <span className="text-[10.5px] text-zinc-500 whitespace-nowrap shrink-0">1 – {maxLevel - 1}</span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={hasValidRiotLevel || currentLevel <= 1}
              onClick={() => handleChangeCurrent(currentLevel - 1)}
              className="w-10 h-11 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 hover:text-white flex items-center justify-center disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer shrink-0"
              aria-label="Giảm cấp hiện tại"
            >
              <Minus size={15} />
            </button>
            <div className="flex-1 flex items-center justify-center gap-1.5 h-11 rounded-xl bg-zinc-900/90 border border-zinc-800 px-3">
              <span className="text-xs font-bold text-zinc-500">Lv.</span>
              <input
                type="text"
                inputMode="numeric"
                readOnly={hasValidRiotLevel}
                value={currentLevel}
                onChange={(e) => {
                  const num = parseInt(e.target.value.replace(/\D/g, ''), 10);
                  if (!Number.isNaN(num)) handleChangeCurrent(num);
                }}
                className={`w-14 bg-transparent text-center text-lg font-black font-mono focus:outline-none ${
                  hasValidRiotLevel ? 'text-cyan-300 cursor-not-allowed' : 'text-white'
                }`}
              />
            </div>
            <button
              type="button"
              disabled={hasValidRiotLevel || currentLevel >= maxLevel - 1}
              onClick={() => handleChangeCurrent(currentLevel + 1)}
              className="w-10 h-11 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 hover:text-white flex items-center justify-center disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer shrink-0"
              aria-label="Tăng cấp hiện tại"
            >
              <Plus size={15} />
            </button>
          </div>
        </div>

        {/* Cấp mục tiêu */}
        <div className="p-3.5 sm:p-4 rounded-2xl bg-zinc-950/80 border border-emerald-500/25 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">
              Cấp độ mong muốn
            </span>
            <span className="text-[10.5px] text-zinc-400 whitespace-nowrap shrink-0">Tối đa Lv. {maxLevel}</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={desiredLevel <= currentLevel + 1}
              onClick={() => handleChangeDesired(desiredLevel - 1)}
              className="w-10 h-11 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 hover:text-white flex items-center justify-center disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer shrink-0"
              aria-label="Giảm cấp mục tiêu"
            >
              <Minus size={15} />
            </button>
            <div className="flex-1 flex items-center justify-center gap-1.5 h-11 rounded-xl bg-zinc-900/90 border border-emerald-500/30 px-3">
              <span className="text-xs font-bold text-emerald-400/70">Lv.</span>
              <input
                type="text"
                inputMode="numeric"
                value={desiredLevel}
                onChange={(e) => {
                  const num = parseInt(e.target.value.replace(/\D/g, ''), 10);
                  if (!Number.isNaN(num)) handleChangeDesired(num);
                }}
                className="w-14 bg-transparent text-center text-lg font-black font-mono text-emerald-400 focus:outline-none"
              />
            </div>
            <button
              type="button"
              disabled={desiredLevel >= maxLevel}
              onClick={() => handleChangeDesired(desiredLevel + 1)}
              className="w-10 h-11 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 hover:text-white flex items-center justify-center disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer shrink-0"
              aria-label="Tăng cấp mục tiêu"
            >
              <Plus size={15} />
            </button>
          </div>

          {/* Preset nhanh */}
          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
            {presets.map((preset) => {
              const disabled = preset.target <= currentLevel;
              const active = desiredLevel === preset.target;
              return (
                <button
                  key={preset.target}
                  type="button"
                  disabled={disabled}
                  onClick={() => handleChangeDesired(preset.target)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all ${
                    disabled
                      ? 'bg-zinc-900/40 text-zinc-600 border-zinc-800/50 cursor-not-allowed'
                      : active
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 cursor-pointer'
                        : 'bg-zinc-900 text-zinc-300 border-zinc-800 hover:border-emerald-500/30 hover:text-white cursor-pointer'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Thanh lộ trình cấp độ trực quan */}
      <div className="p-3.5 sm:p-4 rounded-2xl bg-zinc-950/70 border border-zinc-800/80 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 font-bold text-white whitespace-nowrap shrink-0">
            <span className="font-mono text-zinc-300">Level {currentLevel}</span>
            <ArrowRight size={14} className="text-cyan-400 shrink-0" />
            <span className="font-mono text-emerald-400">Level {desiredLevel}</span>
          </div>
          <span className="text-[11px] text-zinc-400 font-mono whitespace-nowrap shrink-0">
            {levelsToBoost} × {unitPrice.toLocaleString('vi-VN')}đ ={' '}
            <strong className="text-white">
              {(levelsToBoost * unitPrice).toLocaleString('vi-VN')} đ
            </strong>
          </span>
        </div>

        <div className="relative h-2.5 w-full rounded-full bg-zinc-900 overflow-hidden border border-white/5">
          {/* Phần cấp đã có */}
          <div
            className="absolute inset-y-0 left-0 bg-zinc-700/80 transition-all duration-300"
            style={{ width: `${currentPercent}%` }}
          />
          {/* Phần cấp cần cày */}
          <div
            className="absolute inset-y-0 bg-gradient-to-r from-blue-500 via-cyan-400 to-emerald-400 transition-all duration-300"
            style={{
              left: `${currentPercent}%`,
              width: `${Math.max(0, targetPercent - currentPercent)}%`,
            }}
          />
        </div>

        <div className="flex items-center justify-between gap-2 text-[10.5px] text-zinc-500">
          <span className="whitespace-nowrap shrink-0">Lv. 1</span>
          <span className="inline-flex items-center gap-1 text-emerald-400/90 font-medium text-center min-w-0">
            <ShieldCheck size={12} className="shrink-0" />
            <span className="truncate sm:whitespace-normal">Cày tay 100% · Không dùng tool · Giữ nguyên phần thưởng</span>
          </span>
          <span className="whitespace-nowrap shrink-0">Lv. {maxLevel}</span>
        </div>
      </div>
    </div>
  );
}

export default LevelingBoostSection;
