// src/app/(dashboard)/booster/services/components/AddonsConfigSection.tsx
'use client';

import React from 'react';
import { Sparkles, Clock } from 'lucide-react';
import { formatWorkingDays, BoosterWorkingSchedule } from '@/lib/booster-helpers';
import { VALORANT_ROLES } from '@/lib/lanes';
import { GameLogo } from '@/components/GameLogo';
import { AddonsConfig } from './servicesTypes';

interface AddonsConfigSectionProps {
  addonsConfig: AddonsConfig;
  workingSchedule: BoosterWorkingSchedule;
  onChangeAddons: (updated: AddonsConfig) => void;
  activeGameCode?: string;
  selectedGames?: string[];
}

interface GameAddonsMeta {
  gameLabel: string;
  roleTitle: string;
  roleDesc: string;
  champsTitle: string;
  champsDesc: string;
  duoTitle: string;
  duoDesc: string;
  showValorantRoleIcons?: boolean;
}

function getGameAddonsMeta(gameCode?: string): GameAddonsMeta {
  const code = (gameCode || 'LOL').toUpperCase();
  if (code.includes('VAL')) {
    return {
      gameLabel: 'Valorant',
      roleTitle: 'Tùy chọn vai trò (Role)',
      roleDesc: 'Duelist, Initiator, Controller, Sentinel',
      champsTitle: 'Tùy chọn Đặc vụ (Agent)',
      champsDesc: 'Chỉ chơi các Đặc vụ khách yêu cầu (Jett, Reyna, Omen...)',
      duoTitle: 'Chơi cùng Booster (Duo Queue)',
      duoDesc: 'Bắn chung tổ đội trực tiếp, không đưa tài khoản',
      showValorantRoleIcons: true,
    };
  }
  if (code === 'AOV' || code.includes('LIENQUAN')) {
    return {
      gameLabel: 'Liên Quân Mobile',
      roleTitle: 'Tùy chọn vị trí / đường',
      roleDesc: 'Caesar, Rừng, Mid, Xạ Thủ, Trợ Thủ',
      champsTitle: 'Tùy chọn tướng',
      champsDesc: 'Chỉ chơi các vị tướng khách chỉ định',
      duoTitle: 'Chơi cùng Booster (Kéo rank)',
      duoDesc: 'Kéo rank trực tiếp cùng khách, không đưa tài khoản',
    };
  }
  if (code.includes('TFT') || code.includes('DTCL')) {
    return {
      gameLabel: 'Đấu Trường Chân Lý',
      roleTitle: 'Tùy chọn lối chơi / chiến thuật',
      roleDesc: 'Flex Meta, Fast 8/9, Reroll theo yêu cầu',
      champsTitle: 'Chỉ định đội hình / Tộc hệ',
      champsDesc: 'Ưu tiên đánh đội hình hoặc tộc hệ khách chọn',
      duoTitle: 'Đấu cặp Double Up',
      duoDesc: 'Đánh chung Double Up cùng Booster',
    };
  }
  if (code.includes('WILDRIFT') || code.includes('WR')) {
    return {
      gameLabel: 'Tốc Chiến',
      roleTitle: 'Tùy chọn vị trí / đường',
      roleDesc: 'Baron, Rừng, Giữa, Rồng, Hỗ Trợ',
      champsTitle: 'Tùy chọn tướng',
      champsDesc: 'Chỉ chơi các tướng khách yêu cầu',
      duoTitle: 'Chơi cùng Booster (Duo)',
      duoDesc: 'Leo rank cùng tổ đội, không đưa tài khoản',
    };
  }
  return {
    gameLabel: 'Liên Minh Huyền Thoại',
    roleTitle: 'Tùy chọn vị trí / đường',
    roleDesc: 'Top, Rừng, Mid, AD, SP',
    champsTitle: 'Tùy chọn tướng',
    champsDesc: 'Chỉ chơi các tướng khách yêu cầu',
    duoTitle: 'Chơi cùng Booster (Duo)',
    duoDesc: 'Duo trực tiếp, không đưa tài khoản',
  };
}

export const AddonsConfigSection: React.FC<AddonsConfigSectionProps> = ({
  addonsConfig,
  workingSchedule,
  onChangeAddons,
  activeGameCode = 'LOL',
  selectedGames = [],
}) => {
  const meta = getGameAddonsMeta(activeGameCode);
  const isMultiGame = selectedGames.length > 1;

  return (
    <div className="pt-5 sm:pt-6 border-t border-zinc-800 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div>
          <h3 className="text-sm sm:text-base font-black text-white flex items-center gap-2">
            <Sparkles className="text-amber-400 w-4 h-4 shrink-0" />
            <span>Phụ phí mở rộng (Add-ons)</span>
          </h3>
          <p className="text-[11px] sm:text-xs text-zinc-400 mt-0.5">
            Bật / Tắt tiện ích bạn hỗ trợ và tùy chỉnh tỷ lệ % phụ phí khi khách đặt cày.
            {isMultiGame && ' Tự động đổi thuật ngữ theo từng tựa game.'}
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <span className="inline-flex items-center gap-1.5 text-[11px] text-cyan-300 font-bold bg-cyan-500/10 pl-1.5 pr-2.5 py-1 rounded-full border border-cyan-500/25 w-fit whitespace-nowrap">
            <GameLogo game={activeGameCode} size="2xs" />
            <span>{meta.gameLabel}</span>
          </span>
          <span className="hidden sm:inline-flex text-[11px] text-emerald-400 font-bold bg-emerald-500/10 px-3 py-1 rounded-full border border-emerald-500/20 w-fit whitespace-nowrap">
            Tự động áp dụng cho khách hàng
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
        {/* 1. Tùy chọn vị trí / đường hoặc Vai trò (Role) tùy game */}
        <div className="p-3.5 sm:p-4 rounded-2xl bg-zinc-950/80 border border-zinc-800 space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <span className="text-xs font-bold text-white block">{meta.roleTitle}</span>
              <span className="text-[10px] text-zinc-400 block mt-0.5">{meta.roleDesc}</span>
              {meta.showValorantRoleIcons && (
                <div className="flex items-center gap-1.5 mt-2">
                  {VALORANT_ROLES.map((r) => (
                    <span
                      key={r.id}
                      title={r.name}
                      className="w-6 h-6 rounded-full bg-zinc-900 border border-zinc-700/80 flex items-center justify-center p-1"
                    >
                      <img src={r.image} alt={r.shortName} className="w-full h-full object-contain" />
                    </span>
                  ))}
                </div>
              )}
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={addonsConfig.specificRole.enabled}
              onClick={() => {
                onChangeAddons({
                  ...addonsConfig,
                  specificRole: {
                    ...addonsConfig.specificRole,
                    enabled: !addonsConfig.specificRole.enabled,
                  },
                });
              }}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ${
                addonsConfig.specificRole.enabled
                  ? 'bg-cyan-500 shadow-[0_0_12px_rgba(6,182,212,0.4)]'
                  : 'bg-zinc-800'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition duration-200 ${
                  addonsConfig.specificRole.enabled ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
          <div>
            <label className="text-[10px] text-zinc-400 uppercase font-semibold block mb-1">
              Phụ phí cộng thêm
            </label>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min="0"
                max="100"
                disabled={!addonsConfig.specificRole.enabled}
                value={addonsConfig.specificRole.percent}
                onChange={(e) => {
                  onChangeAddons({
                    ...addonsConfig,
                    specificRole: {
                      ...addonsConfig.specificRole,
                      percent: Number(e.target.value) || 0,
                    },
                  });
                }}
                className="w-full min-h-[42px] sm:min-h-[36px] bg-zinc-900 border border-zinc-700 disabled:opacity-40 rounded-xl px-3 py-2 sm:py-1.5 text-base sm:text-xs text-white font-bold font-mono tabular-nums outline-none focus:border-cyan-500"
              />
              <span className="text-xs text-cyan-400 font-bold">%</span>
            </div>
          </div>
        </div>

        {/* 2. Đặt lịch cày (Giờ chơi) */}
        <div className="p-3.5 sm:p-4 rounded-2xl bg-zinc-950/80 border border-zinc-800 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-xs font-bold text-white block">Đặt lịch cày (Giờ chơi)</span>
              <span className="text-[10px] text-zinc-400">Khung giờ khách chỉ định</span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={addonsConfig.schedule.enabled}
              onClick={() => {
                onChangeAddons({
                  ...addonsConfig,
                  schedule: {
                    ...addonsConfig.schedule,
                    enabled: !addonsConfig.schedule.enabled,
                  },
                });
              }}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ${
                addonsConfig.schedule.enabled
                  ? 'bg-cyan-500 shadow-[0_0_12px_rgba(6,182,212,0.4)]'
                  : 'bg-zinc-800'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition duration-200 ${
                  addonsConfig.schedule.enabled ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
          <div>
            <label className="text-[10px] text-zinc-400 uppercase font-semibold block mb-1">
              Phụ phí cộng thêm
            </label>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min="0"
                max="100"
                disabled={!addonsConfig.schedule.enabled}
                value={addonsConfig.schedule.percent}
                onChange={(e) => {
                  onChangeAddons({
                    ...addonsConfig,
                    schedule: {
                      ...addonsConfig.schedule,
                      percent: Number(e.target.value) || 0,
                    },
                  });
                }}
                className="w-full min-h-[42px] sm:min-h-[36px] bg-zinc-900 border border-zinc-700 disabled:opacity-40 rounded-xl px-3 py-2 sm:py-1.5 text-base sm:text-xs text-white font-bold font-mono tabular-nums outline-none focus:border-cyan-500"
              />
              <span className="text-xs text-cyan-400 font-bold">%</span>
            </div>
          </div>

          {/* Thông tin lịch áp dụng */}
          <div className="pt-2 border-t border-zinc-800/80 space-y-1.5">
            <span className="text-[10px] text-zinc-400 uppercase font-semibold block">
              Lịch trực đang áp dụng:
            </span>
            <div className="flex items-center gap-1.5 px-2 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-[11px] text-cyan-300 font-medium">
              <Clock size={12} className="text-cyan-400 shrink-0" />
              <span className="truncate">
                {workingSchedule.note ||
                  `${formatWorkingDays(workingSchedule.daysOfWeek)}: ${workingSchedule.fromTime} – ${workingSchedule.toTime}`}
              </span>
            </div>
          </div>
        </div>

        {/* 3. Tùy chọn tướng / Đặc vụ / Đội hình theo game */}
        <div className="p-3.5 sm:p-4 rounded-2xl bg-zinc-950/80 border border-zinc-800 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <span className="text-xs font-bold text-white block">{meta.champsTitle}</span>
              <span className="text-[10px] text-zinc-400">{meta.champsDesc}</span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={addonsConfig.specificChamps.enabled}
              onClick={() => {
                onChangeAddons({
                  ...addonsConfig,
                  specificChamps: {
                    ...addonsConfig.specificChamps,
                    enabled: !addonsConfig.specificChamps.enabled,
                  },
                });
              }}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ${
                addonsConfig.specificChamps.enabled
                  ? 'bg-cyan-500 shadow-[0_0_12px_rgba(6,182,212,0.4)]'
                  : 'bg-zinc-800'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition duration-200 ${
                  addonsConfig.specificChamps.enabled ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
          <div>
            <label className="text-[10px] text-zinc-400 uppercase font-semibold block mb-1">
              Phụ phí cộng thêm
            </label>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min="0"
                max="100"
                disabled={!addonsConfig.specificChamps.enabled}
                value={addonsConfig.specificChamps.percent}
                onChange={(e) => {
                  onChangeAddons({
                    ...addonsConfig,
                    specificChamps: {
                      ...addonsConfig.specificChamps,
                      percent: Number(e.target.value) || 0,
                    },
                  });
                }}
                className="w-full min-h-[42px] sm:min-h-[36px] bg-zinc-900 border border-zinc-700 disabled:opacity-40 rounded-xl px-3 py-2 sm:py-1.5 text-base sm:text-xs text-white font-bold font-mono tabular-nums outline-none focus:border-cyan-500"
              />
              <span className="text-xs text-cyan-400 font-bold">%</span>
            </div>
          </div>
        </div>

        {/* 4. Xem trực tiếp (Livestream) */}
        <div className="p-3.5 sm:p-4 rounded-2xl bg-zinc-950/80 border border-zinc-800 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-xs font-bold text-white block">Xem trực tiếp</span>
              <span className="text-[10px] text-zinc-400">Stream riêng tư qua Discord</span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={addonsConfig.livestream.enabled}
              onClick={() => {
                onChangeAddons({
                  ...addonsConfig,
                  livestream: {
                    ...addonsConfig.livestream,
                    enabled: !addonsConfig.livestream.enabled,
                  },
                });
              }}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ${
                addonsConfig.livestream.enabled
                  ? 'bg-cyan-500 shadow-[0_0_12px_rgba(6,182,212,0.4)]'
                  : 'bg-zinc-800'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition duration-200 ${
                  addonsConfig.livestream.enabled ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
          <div>
            <label className="text-[10px] text-zinc-400 uppercase font-semibold block mb-1">
              Phí dịch vụ cố định (VNĐ)
            </label>
            <div className="relative">
              <input
                type="number"
                step="10000"
                min="0"
                disabled={!addonsConfig.livestream.enabled}
                value={addonsConfig.livestream.fee}
                onChange={(e) => {
                  onChangeAddons({
                    ...addonsConfig,
                    livestream: {
                      ...addonsConfig.livestream,
                      fee: Number(e.target.value) || 0,
                    },
                  });
                }}
                className="w-full min-h-[42px] sm:min-h-[36px] bg-zinc-900 border border-zinc-700 disabled:opacity-40 rounded-xl px-3 py-2 sm:py-1.5 text-base sm:text-xs text-white font-bold font-mono tabular-nums outline-none focus:border-cyan-500"
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 text-[11px] font-bold">
                đ
              </span>
            </div>
          </div>
        </div>

        {/* 5. Cày siêu tốc */}
        <div className="p-3.5 sm:p-4 rounded-2xl bg-zinc-950/80 border border-zinc-800 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-xs font-bold text-white block">Cày siêu tốc</span>
              <span className="text-[10px] text-zinc-400">Ưu tiên hàng đầu, hoàn thành gấp</span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={addonsConfig.flash.enabled}
              onClick={() => {
                onChangeAddons({
                  ...addonsConfig,
                  flash: {
                    ...addonsConfig.flash,
                    enabled: !addonsConfig.flash.enabled,
                  },
                });
              }}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ${
                addonsConfig.flash.enabled
                  ? 'bg-cyan-500 shadow-[0_0_12px_rgba(6,182,212,0.4)]'
                  : 'bg-zinc-800'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition duration-200 ${
                  addonsConfig.flash.enabled ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
          <div>
            <label className="text-[10px] text-zinc-400 uppercase font-semibold block mb-1">
              Phụ phí cộng thêm
            </label>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min="0"
                max="100"
                disabled={!addonsConfig.flash.enabled}
                value={addonsConfig.flash.percent}
                onChange={(e) => {
                  onChangeAddons({
                    ...addonsConfig,
                    flash: {
                      ...addonsConfig.flash,
                      percent: Number(e.target.value) || 0,
                    },
                  });
                }}
                className="w-full min-h-[42px] sm:min-h-[36px] bg-zinc-900 border border-zinc-700 disabled:opacity-40 rounded-xl px-3 py-2 sm:py-1.5 text-base sm:text-xs text-white font-bold font-mono tabular-nums outline-none focus:border-cyan-500"
              />
              <span className="text-xs text-cyan-400 font-bold">%</span>
            </div>
          </div>
        </div>

        {/* 6. Chơi cùng Booster (Duo) theo game */}
        <div className="p-3.5 sm:p-4 rounded-2xl bg-zinc-950/80 border border-zinc-800 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <span className="text-xs font-bold text-white block">{meta.duoTitle}</span>
              <span className="text-[10px] text-zinc-400">{meta.duoDesc}</span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={addonsConfig.duo.enabled}
              onClick={() => {
                onChangeAddons({
                  ...addonsConfig,
                  duo: {
                    ...addonsConfig.duo,
                    enabled: !addonsConfig.duo.enabled,
                  },
                });
              }}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ${
                addonsConfig.duo.enabled
                  ? 'bg-cyan-500 shadow-[0_0_12px_rgba(6,182,212,0.4)]'
                  : 'bg-zinc-800'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition duration-200 ${
                  addonsConfig.duo.enabled ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
          <div>
            <label className="text-[10px] text-zinc-400 uppercase font-semibold block mb-1">
              Phụ phí cộng thêm
            </label>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min="0"
                max="100"
                disabled={!addonsConfig.duo.enabled}
                value={addonsConfig.duo.percent}
                onChange={(e) => {
                  onChangeAddons({
                    ...addonsConfig,
                    duo: {
                      ...addonsConfig.duo,
                      percent: Number(e.target.value) || 0,
                    },
                  });
                }}
                className="w-full min-h-[42px] sm:min-h-[36px] bg-zinc-900 border border-zinc-700 disabled:opacity-40 rounded-xl px-3 py-2 sm:py-1.5 text-base sm:text-xs text-white font-bold font-mono tabular-nums outline-none focus:border-cyan-500"
              />
              <span className="text-xs text-cyan-400 font-bold">%</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
