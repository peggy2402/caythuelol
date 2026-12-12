import React from 'react';
import Image from 'next/image';
import { Info, Sparkles, Check, Plus, X, Star, CheckCircle2, ArrowRight } from 'lucide-react';
import { AddonSelections, ScheduleDetails } from '@/lib/rank-calculator';
import { LaneMeta, RoleAccentColor } from '@/lib/lanes';
import { getLocalDateString } from '@/lib/booster-helpers';
import { ScheduleConfigPanel } from './ScheduleConfigPanel';

const ROLE_ACCENT_STYLES: Record<
  RoleAccentColor,
  {
    selectedCard: string;
    emblemRing: string;
    checkBg: string;
    subtitleText: string;
  }
> = {
  emerald: {
    selectedCard:
      'bg-emerald-500/15 border-emerald-400 text-white shadow-[0_0_20px_rgba(52,211,153,0.22)] ring-1 ring-emerald-400/70',
    emblemRing:
      'border-emerald-400/60 shadow-[0_0_16px_rgba(52,211,153,0.35)]',
    checkBg: 'bg-emerald-500 text-zinc-950',
    subtitleText: 'text-emerald-300',
  },
  blue: {
    selectedCard:
      'bg-blue-500/15 border-blue-400 text-white shadow-[0_0_20px_rgba(59,130,246,0.25)] ring-1 ring-blue-400/70',
    emblemRing:
      'border-blue-400/60 shadow-[0_0_16px_rgba(59,130,246,0.38)]',
    checkBg: 'bg-blue-500 text-white',
    subtitleText: 'text-blue-300',
  },
  purple: {
    selectedCard:
      'bg-purple-500/15 border-purple-400 text-white shadow-[0_0_20px_rgba(192,132,252,0.25)] ring-1 ring-purple-400/70',
    emblemRing:
      'border-purple-400/60 shadow-[0_0_16px_rgba(192,132,252,0.38)]',
    checkBg: 'bg-purple-500 text-white',
    subtitleText: 'text-purple-300',
  },
  amber: {
    selectedCard:
      'bg-amber-500/15 border-amber-400 text-white shadow-[0_0_20px_rgba(250,204,21,0.24)] ring-1 ring-amber-400/70',
    emblemRing:
      'border-amber-400/60 shadow-[0_0_16px_rgba(250,204,21,0.35)]',
    checkBg: 'bg-amber-400 text-zinc-950',
    subtitleText: 'text-amber-300',
  },
  cyan: {
    selectedCard:
      'bg-cyan-500/15 border-cyan-400 text-white shadow-[0_0_20px_rgba(6,182,212,0.25)] ring-1 ring-cyan-400/70',
    emblemRing:
      'border-cyan-400/60 shadow-[0_0_16px_rgba(6,182,212,0.35)]',
    checkBg: 'bg-cyan-400 text-zinc-950',
    subtitleText: 'text-cyan-300',
  },
};

interface AddonsAndRolesSectionProps {
  addons: AddonSelections;
  setAddons: React.Dispatch<React.SetStateAction<AddonSelections>>;
  scheduleCfg: { enabled: boolean; percent: number };
  specificRoleCfg: { enabled: boolean; percent: number };
  specificChampsCfg: { enabled: boolean; percent: number };
  livestreamCfg: { enabled: boolean; fee: number };
  flashCfg: { enabled: boolean; percent: number };
  duoCfg: { enabled: boolean; percent: number };
  mobaLanes: LaneMeta[];
  handleToggleLane: (laneId: string) => void;
  assignedBooster?: any;
  onRerollBooster?: () => void;
  onOpenChampionModal?: () => void;
  championsList?: any[];
  boosterChampions?: string[];
  isValorant?: boolean;
  isAov?: boolean;
}

export function AddonsAndRolesSection({
  addons,
  setAddons,
  scheduleCfg,
  specificRoleCfg,
  specificChampsCfg,
  livestreamCfg,
  flashCfg,
  duoCfg,
  mobaLanes,
  handleToggleLane,
  assignedBooster,
  onRerollBooster,
  onOpenChampionModal,
  championsList = [],
  boosterChampions = [],
  isValorant = false,
  isAov = false,
}: AddonsAndRolesSectionProps) {
  const hasRandom = mobaLanes.some((l) => l.id === 'random');
  const defaultFirstRole = hasRandom ? 'random' : (mobaLanes[0]?.id || 'jungle');

  // Ràng buộc loại trừ lẫn nhau: Cày siêu tốc (cày liên tục) không thể dùng cùng Đặt lịch cày (giới hạn khung giờ)
  const isScheduleBlockedByFlash = Boolean(addons.flash && flashCfg.enabled);
  const isFlashBlockedBySchedule = Boolean(addons.schedule && scheduleCfg.enabled);
  const canToggleSchedule = scheduleCfg.enabled && !isScheduleBlockedByFlash;
  const canToggleFlash = flashCfg.enabled && !isFlashBlockedBySchedule;

  return (
    <div className="pt-2 border-t border-zinc-800/80">
      <span className="text-xs font-bold text-zinc-300 block mb-3 uppercase tracking-wider">
        Tùy chọn mở rộng
      </span>

      <div className="space-y-2.5">
        <label
          title={
            isScheduleBlockedByFlash
              ? 'Không thể chọn Đặt lịch cày khi đang bật Cày siêu tốc (cày liên tục).'
              : 'Chọn khung giờ Booster vào cày. Không dùng đồng thời với Cày siêu tốc.'
          }
          className={`flex items-center gap-3 p-2.5 rounded-xl border select-none transition-colors ${
            canToggleSchedule
              ? 'bg-zinc-950/60 border-zinc-800/80 hover:border-zinc-700 cursor-pointer'
              : 'bg-zinc-950/20 border-zinc-900 opacity-50 cursor-not-allowed'
          }`}
        >
          <input
            type="checkbox"
            disabled={!canToggleSchedule}
            checked={addons.schedule && canToggleSchedule}
            onChange={(e) => {
              const checked = e.target.checked;
              setAddons({
                ...addons,
                schedule: checked,
                flash: checked ? false : addons.flash,
                scheduleDetails: checked
                  ? addons.scheduleDetails || {
                      mode: 'TIME_WINDOW',
                      startDate: getLocalDateString(),
                      timeWindow: '19:00 - 23:00',
                      customStartTime: '19:00',
                      customEndTime: '23:00',
                      timezone: 'GMT+7 (Việt Nam)',
                      customerNote: '',
                    }
                  : addons.scheduleDetails,
              });
            }}
            className="w-4 h-4 rounded bg-zinc-900 border-zinc-700 text-blue-600 focus:ring-0 disabled:opacity-40"
          />
          <div className="flex items-center gap-1.5 text-xs text-zinc-200 font-medium flex-wrap">
            <span>Đặt lịch cày</span>
            {!scheduleCfg.enabled ? (
              <span className="text-zinc-500 text-[11px] font-semibold">(Booster không nhận)</span>
            ) : isScheduleBlockedByFlash ? (
              <span className="text-amber-400/90 text-[11px] font-semibold">
                (Không dùng cùng Cày siêu tốc)
              </span>
            ) : (
              <span className="text-blue-400 font-bold">
                +{Math.round(scheduleCfg.percent)}%
              </span>
            )}
            <Info size={13} className="text-blue-400 shrink-0" />
          </div>
        </label>

        {/* Khối Cấu Hình Đặt Lịch Cày Chi Tiết (SLA Cam Kết) */}
        {addons.schedule && scheduleCfg.enabled && (
          <ScheduleConfigPanel
            scheduleDetails={
              addons.scheduleDetails || {
                mode: 'TIME_WINDOW',
                startDate: getLocalDateString(),
                timeWindow: '19:00 - 23:00',
                customStartTime: '19:00',
                customEndTime: '23:00',
                timezone: 'GMT+7 (Việt Nam)',
                customerNote: '',
              }
            }
            onChangeSchedule={(updated: ScheduleDetails) =>
              setAddons((prev) => ({
                ...prev,
                scheduleDetails: updated,
              }))
            }
            percent={Math.round(scheduleCfg.percent)}
            assignedBooster={assignedBooster}
            onRerollBooster={onRerollBooster}
          />
        )}

        <label
          className={`flex items-center gap-3 p-2.5 rounded-xl border select-none transition-colors ${
            specificRoleCfg.enabled
              ? 'bg-zinc-950/60 border-zinc-800/80 hover:border-zinc-700 cursor-pointer'
              : 'bg-zinc-950/20 border-zinc-900 opacity-50 cursor-not-allowed'
          }`}
        >
          <input
            type="checkbox"
            disabled={!specificRoleCfg.enabled}
            checked={addons.specificRole && specificRoleCfg.enabled}
            onChange={(e) => {
              const checked = e.target.checked;
              const currentValid = (addons.selectedRoles || []).filter((r) =>
                mobaLanes.some((l) => l.id === r)
              );
              setAddons({
                ...addons,
                specificRole: checked,
                selectedRoles:
                  checked && currentValid.length === 0
                    ? [defaultFirstRole]
                    : currentValid.length > 0
                    ? currentValid
                    : [defaultFirstRole],
              });
            }}
            className="w-4 h-4 rounded bg-zinc-900 border-zinc-700 text-blue-600 focus:ring-0 disabled:opacity-40"
          />
          <div className="flex items-center gap-1.5 text-xs text-zinc-200 font-medium flex-wrap">
            <span>{isValorant ? 'Tùy chọn vai trò (Role)' : 'Tùy chọn vị trí / đường'}</span>
            {specificRoleCfg.enabled ? (
              <span className="text-blue-400 font-bold whitespace-nowrap">
                +{Math.round(specificRoleCfg.percent)}%
              </span>
            ) : (
              <span className="text-zinc-500 text-[11px] font-semibold">(Booster không nhận)</span>
            )}
            <Info size={13} className="text-blue-400 shrink-0" />
          </div>
        </label>

        {/* Khối chọn Vị trí / Vai trò chi tiết */}
        {addons.specificRole && specificRoleCfg.enabled && (
          <div className="p-3.5 sm:p-4 rounded-2xl bg-zinc-950/90 border border-blue-500/30 space-y-3 shadow-lg shadow-blue-500/5 transition-all">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Sparkles size={14} className="text-blue-400 shrink-0" />
                <span className="text-xs font-bold text-white">
                  {isValorant ? 'Chỉ định vai trò Đặc vụ bạn muốn cày' : 'Chỉ định vị trí bạn muốn cày'}
                </span>
              </div>
              <span className="text-[11px] text-zinc-400">
                {isValorant ? '(Chọn tối đa 2 vai trò ưu tiên)' : '(Chọn tối đa 2 vị trí ưu tiên)'}
              </span>
            </div>

            <div
              className={`grid gap-2 sm:gap-2.5 ${
                mobaLanes.length === 4
                  ? 'grid-cols-2 sm:grid-cols-4'
                  : mobaLanes.length === 5
                    ? 'grid-cols-3 sm:grid-cols-5'
                    : 'grid-cols-2 sm:grid-cols-3 md:grid-cols-6'
              }`}
            >
              {mobaLanes.map((lane) => {
                const isSelected = (addons.selectedRoles || []).includes(lane.id);
                const isRandomActive = hasRandom && (addons.selectedRoles || []).includes('random');
                const specificCount = (addons.selectedRoles || []).filter((id) => id !== 'random').length;
                const isMax2Reached = !isRandomActive && specificCount >= 2;

                const isDisabled =
                  (!isSelected && isRandomActive && lane.id !== 'random') ||
                  (!isSelected && isMax2Reached && lane.id !== 'random') ||
                  (lane.id === 'random' && specificCount > 0);

                const accent = lane.accentColor ? ROLE_ACCENT_STYLES[lane.accentColor] : null;
                const selectedCardClass = accent
                  ? accent.selectedCard
                  : 'bg-blue-500/20 border-blue-400 text-white shadow-md shadow-blue-500/20 ring-1 ring-blue-400';

                return (
                  <button
                    key={lane.id}
                    type="button"
                    disabled={isDisabled}
                    onClick={() => handleToggleLane(lane.id)}
                    title={lane.description}
                    className={`flex flex-col items-center justify-center p-2.5 sm:p-3 rounded-xl border text-center transition-all relative ${
                      isSelected
                        ? selectedCardClass
                        : isDisabled
                        ? 'bg-zinc-950/40 border-zinc-900 opacity-30 cursor-not-allowed grayscale pointer-events-none'
                        : 'bg-zinc-900/80 border-zinc-800 hover:border-zinc-700 hover:bg-zinc-800/90 text-zinc-300 cursor-pointer active:scale-95'
                    }`}
                  >
                    <div
                      className={`w-10 h-10 sm:w-12 sm:h-12 flex items-center justify-center shrink-0 mb-1.5 transition-all ${
                        isValorant
                          ? `rounded-full bg-zinc-950 border-2 p-2 ${
                              isSelected && accent
                                ? accent.emblemRing
                                : 'border-zinc-800 group-hover:border-zinc-700'
                            }`
                          : 'rounded-xl bg-black/50 border border-white/10 p-1 shadow-inner'
                      }`}
                    >
                      <Image
                        src={lane.image}
                        alt={lane.name}
                        width={36}
                        height={36}
                        className="w-full h-full object-contain drop-shadow"
                      />
                    </div>
                    <div className="text-[11px] sm:text-xs font-extrabold truncate max-w-full">
                      {lane.shortName}
                    </div>
                    {lane.subtitle && (
                      <div
                        className={`text-[10px] font-medium truncate max-w-full mt-0.5 ${
                          isSelected && accent ? accent.subtitleText : 'text-zinc-500'
                        }`}
                      >
                        {lane.subtitle}
                      </div>
                    )}
                    {isSelected && (
                      <div
                        className={`absolute top-1.5 right-1.5 w-4 h-4 rounded-full flex items-center justify-center shrink-0 shadow ${
                          accent ? accent.checkBg : 'bg-blue-500 text-white'
                        }`}
                      >
                        <Check size={10} strokeWidth={3} />
                      </div>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Thanh trạng thái chỉ dẫn */}
            <div className="pt-2 border-t border-white/5 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 text-[11px]">
              {hasRandom && (addons.selectedRoles || []).includes('random') ? (
                <span className="text-purple-300 font-medium flex items-center gap-1.5">
                  <CheckCircle2 size={13} className="shrink-0" />
                  <span>
                    Đã chọn <strong>Đường Bất Kỳ</strong> (Booster sẽ chọn vị trí tối ưu).
                  </span>
                </span>
              ) : (addons.selectedRoles || []).length === 2 ? (
                <span className="text-emerald-400 font-medium flex items-center gap-1.5">
                  <CheckCircle2 size={13} className="shrink-0" />
                  <span>
                    Đã chọn 2 {isValorant ? 'vai trò' : 'vị trí'}:{' '}
                    <strong>
                      {(addons.selectedRoles || [])
                        .map((id) => mobaLanes.find((l) => l.id === id)?.shortName || id)
                        .join(' & ')}
                    </strong>{' '}
                    (Bấm lại để bỏ chọn).
                  </span>
                </span>
              ) : (addons.selectedRoles || []).length === 1 ? (
                <span className="text-emerald-400 font-medium flex items-center gap-1.5">
                  <CheckCircle2 size={13} className="shrink-0" />
                  <span>
                    Đã chọn:{' '}
                    <strong>
                      {mobaLanes.find((l) => l.id === addons.selectedRoles?.[0])?.name ||
                        addons.selectedRoles?.[0]}
                    </strong>{' '}
                    (Có thể chọn thêm {isValorant ? 'vai trò' : 'vị trí'} thứ 2).
                  </span>
                </span>
              ) : (
                <span className="text-zinc-400 flex items-center gap-1.5">
                  <ArrowRight size={13} className="text-cyan-400 shrink-0" />
                  <span>
                    Vui lòng chọn 1–2 {isValorant ? 'vai trò Đặc vụ' : 'vị trí'} ưu tiên.
                  </span>
                </span>
              )}

              {isValorant && (addons.selectedRoles || []).length > 0 && (
                <span className="text-[10.5px] text-cyan-400/90 font-medium">
                  Tự động đồng bộ bộ lọc khi mở Tùy chọn Đặc vụ
                </span>
              )}
            </div>
          </div>
        )}

        <label
          className={`flex items-center gap-3 p-2.5 rounded-xl border select-none transition-colors ${
            specificChampsCfg.enabled
              ? 'bg-zinc-950/60 border-zinc-800/80 hover:border-zinc-700 cursor-pointer'
              : 'bg-zinc-950/20 border-zinc-900 opacity-50 cursor-not-allowed'
          }`}
        >
          <input
            type="checkbox"
            disabled={!specificChampsCfg.enabled}
            checked={addons.specificChamps && specificChampsCfg.enabled}
            onChange={(e) => {
              const checked = e.target.checked;
              setAddons({ ...addons, specificChamps: checked });
              if (checked && (!addons.selectedChampions || addons.selectedChampions.length === 0)) {
                onOpenChampionModal?.();
              }
            }}
            className="w-4 h-4 rounded bg-zinc-900 border-zinc-700 text-blue-600 focus:ring-0 disabled:opacity-40 cursor-pointer"
          />
          <div className="flex items-center gap-1.5 text-xs text-zinc-200 font-medium flex-wrap">
            <span>{isValorant ? 'Tùy chọn Đặc vụ' : 'Tùy chọn tướng'}</span>
            {specificChampsCfg.enabled ? (
              <span className="text-blue-400 font-bold whitespace-nowrap">
                +{Math.round(specificChampsCfg.percent)}%
              </span>
            ) : (
              <span className="text-zinc-500 text-[11px] font-semibold">(Booster không nhận)</span>
            )}
            <Info size={13} className="text-blue-400 shrink-0" />
          </div>
        </label>

        {/* KHỐI HIỂN THỊ DANH SÁCH TƯỚNG / ĐẶC VỤ ĐÃ CHỈ ĐỊNH */}
        {addons.specificChamps && specificChampsCfg.enabled && (
          <div className="p-3.5 sm:p-4 rounded-2xl bg-zinc-950/90 border border-cyan-500/30 space-y-3 shadow-lg shadow-cyan-950/20 animate-in fade-in duration-200">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-xs font-bold text-white flex items-center gap-2">
                <Sparkles size={15} className="text-cyan-400" />
                <span>
                  {isValorant
                    ? 'Chỉ định Đặc vụ muốn Booster chơi (1 – 3 Đặc vụ)'
                    : 'Chỉ định tướng muốn Booster đánh (1 – 3 tướng)'}
                </span>
              </span>

              <button
                type="button"
                onClick={onOpenChampionModal}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-cyan-600/20 hover:bg-cyan-600/30 text-cyan-300 border border-cyan-500/40 text-xs font-bold transition-all cursor-pointer shadow-sm active:scale-95"
              >
                <Plus size={13} />
                <span>
                  {addons.selectedChampions && addons.selectedChampions.length > 0
                    ? isValorant
                      ? 'Đổi danh sách Đặc vụ'
                      : 'Đổi danh sách tướng'
                    : isValorant
                    ? 'Mở bảng chọn Đặc vụ'
                    : 'Mở bảng chọn tướng'}
                </span>
              </button>
            </div>

            {/* Danh sách tướng đã chọn */}
            {addons.selectedChampions && addons.selectedChampions.length > 0 ? (
              <div className="flex items-center gap-2.5 flex-wrap">
                {addons.selectedChampions.map((champName, idx) => {
                  const champObj = championsList.find(
                    (c) =>
                      c.name?.toLowerCase() === champName?.toLowerCase() ||
                      c.id?.toLowerCase() === champName?.toLowerCase()
                  );
                  return (
                    <div
                      key={champName}
                      className="inline-flex items-center gap-2.5 p-1.5 pr-3 rounded-xl bg-zinc-900 border border-cyan-500/40 text-white text-xs shadow-md group"
                    >
                      <div className="w-9 h-9 rounded-lg overflow-hidden border border-cyan-400/50 shrink-0 bg-zinc-800 shadow-inner">
                        {champObj?.imageUrl ? (
                          <img
                            src={champObj.imageUrl}
                            alt={champName}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-[10px] font-bold bg-zinc-800 text-cyan-400">
                            #{idx + 1}
                          </div>
                        )}
                      </div>
                      <div className="flex flex-col">
                        <span className="text-[10px] text-cyan-400 font-extrabold uppercase">
                          Ưu tiên {idx + 1}
                        </span>
                        <span className="font-extrabold text-xs text-white">
                          {champObj?.name || champName}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setAddons((prev) => ({
                            ...prev,
                            selectedChampions: (prev.selectedChampions || []).filter(
                              (c) => c !== champName
                            ),
                          }));
                        }}
                        className="ml-1 text-zinc-500 hover:text-red-400 hover:bg-zinc-800 p-1 rounded-lg transition-colors cursor-pointer"
                        title={isValorant ? 'Bỏ Đặc vụ này' : 'Bỏ tướng này'}
                      >
                        <X size={13} />
                      </button>
                    </div>
                  );
                })}
              </div>
            ) : (
              <button
                type="button"
                onClick={onOpenChampionModal}
                className="w-full py-4 px-3 border-2 border-dashed border-zinc-800 hover:border-cyan-500/50 rounded-xl text-center text-xs text-zinc-400 hover:text-cyan-300 transition-all flex flex-col items-center justify-center gap-1.5 cursor-pointer bg-zinc-900/40 group"
              >
                <div className="w-9 h-9 rounded-full bg-cyan-500/10 text-cyan-400 flex items-center justify-center group-hover:scale-110 transition-transform">
                  <Plus size={18} />
                </div>
                <span className="font-bold text-white group-hover:text-cyan-300">
                  {isValorant
                    ? 'Bấm vào đây để chọn 1 – 3 Đặc vụ yêu thích của bạn'
                    : 'Bấm vào đây để chọn 1 – 3 tướng yêu thích của bạn'}
                </span>
                <span className="text-[10px] text-zinc-500">
                  {isValorant
                    ? 'Hệ thống hỗ trợ tìm kiếm theo tên và lọc theo vai trò (Đối đầu, Khởi tranh, Kiểm soát, Hộ vệ)'
                    : 'Hệ thống hỗ trợ tìm kiếm theo tên và lọc theo đặc tính (Sát thủ, Đấu sĩ, Pháp sư...)'}
                </span>
              </button>
            )}

            {/* Gợi ý tướng tủ của Booster nếu có */}
            {boosterChampions && boosterChampions.length > 0 && (
              <div className="pt-2.5 border-t border-zinc-800/80 flex items-center gap-2 text-xs text-zinc-400 flex-wrap">
                <span className="text-amber-400 font-bold flex items-center gap-1 shrink-0">
                  <Star size={12} className="fill-amber-400" />
                  <span>
                    {isValorant ? 'Đặc vụ tủ' : 'Tướng tủ'}{' '}
                    {assignedBooster?.displayName || assignedBooster?.username || 'Booster'}:
                  </span>
                </span>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {boosterChampions.map((bChamp) => {
                    const isSelected = (addons.selectedChampions || []).includes(bChamp);
                    return (
                      <button
                        key={bChamp}
                        type="button"
                        onClick={() => {
                          setAddons((prev) => {
                            const current = prev.selectedChampions || [];
                            if (current.includes(bChamp)) {
                              return {
                                ...prev,
                                selectedChampions: current.filter((c) => c !== bChamp),
                              };
                            }
                            if (current.length >= 3) {
                              return prev;
                            }
                            return {
                              ...prev,
                              selectedChampions: [...current, bChamp],
                            };
                          });
                        }}
                        className={`px-2 py-0.5 rounded-md text-[11px] font-bold border transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-amber-500/20 border-amber-500/60 text-amber-300'
                            : 'bg-zinc-900 border-zinc-800 hover:border-amber-500/40 text-zinc-300 hover:text-amber-300'
                        }`}
                      >
                        {isSelected ? '✓ ' : '+ '}
                        {bChamp}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        <label
          className={`flex items-center gap-3 p-2.5 rounded-xl border select-none transition-colors ${
            livestreamCfg.enabled
              ? 'bg-zinc-950/60 border-zinc-800/80 hover:border-zinc-700 cursor-pointer'
              : 'bg-zinc-950/20 border-zinc-900 opacity-50 cursor-not-allowed'
          }`}
        >
          <input
            type="checkbox"
            disabled={!livestreamCfg.enabled}
            checked={addons.livestream && livestreamCfg.enabled}
            onChange={(e) => setAddons({ ...addons, livestream: e.target.checked })}
            className="w-4 h-4 rounded bg-zinc-900 border-zinc-700 text-blue-600 focus:ring-0 disabled:opacity-40"
          />
          <div className="flex items-center gap-1.5 text-xs text-zinc-200 font-medium flex-wrap">
            <span>Xem trực tiếp</span>
            {livestreamCfg.enabled ? (
              <span className="text-amber-400 font-bold whitespace-nowrap">
                +{livestreamCfg.fee.toLocaleString('vi-VN')}đ
              </span>
            ) : (
              <span className="text-zinc-500 text-[11px] font-semibold">(Booster không nhận)</span>
            )}
            <Info size={13} className="text-blue-400 shrink-0" />
          </div>
        </label>

        <label
          title={
            isFlashBlockedBySchedule
              ? 'Không thể chọn Cày siêu tốc khi đang bật Đặt lịch cày.'
              : 'Ưu tiên cày liên tục cho đến khi hoàn thành. Không dùng đồng thời với Đặt lịch cày.'
          }
          className={`flex items-center gap-3 p-2.5 rounded-xl border select-none transition-colors ${
            canToggleFlash
              ? 'bg-zinc-950/60 border-zinc-800/80 hover:border-zinc-700 cursor-pointer'
              : 'bg-zinc-950/20 border-zinc-900 opacity-50 cursor-not-allowed'
          }`}
        >
          <input
            type="checkbox"
            disabled={!canToggleFlash}
            checked={addons.flash && canToggleFlash}
            onChange={(e) => {
              const checked = e.target.checked;
              setAddons({
                ...addons,
                flash: checked,
                schedule: checked ? false : addons.schedule,
              });
            }}
            className="w-4 h-4 rounded bg-zinc-900 border-zinc-700 text-blue-600 focus:ring-0 disabled:opacity-40"
          />
          <div className="flex items-center gap-1.5 text-xs text-zinc-200 font-medium flex-wrap">
            <span>Cày siêu tốc</span>
            {!flashCfg.enabled ? (
              <span className="text-zinc-500 text-[11px] font-semibold">(Booster không nhận)</span>
            ) : isFlashBlockedBySchedule ? (
              <span className="text-amber-400/90 text-[11px] font-semibold">
                (Không dùng cùng Đặt lịch cày)
              </span>
            ) : (
              <span className="text-emerald-400 font-bold">
                +{Math.round(flashCfg.percent)}%
              </span>
            )}
            <Info size={13} className="text-blue-400 shrink-0" />
          </div>
        </label>

        <label
          className={`flex items-center gap-3 p-2.5 rounded-xl border select-none transition-colors ${
            duoCfg.enabled
              ? 'bg-zinc-950/60 border-zinc-800/80 hover:border-zinc-700 cursor-pointer'
              : 'bg-zinc-950/20 border-zinc-900 opacity-50 cursor-not-allowed'
          }`}
        >
          <input
            type="checkbox"
            disabled={!duoCfg.enabled}
            checked={addons.duo && duoCfg.enabled}
            onChange={(e) => setAddons({ ...addons, duo: e.target.checked })}
            className="w-4 h-4 rounded bg-zinc-900 border-zinc-700 text-blue-600 focus:ring-0 disabled:opacity-40"
          />
          <div className="flex items-center gap-1.5 text-xs text-zinc-200 font-medium flex-wrap">
            <span>Chơi cùng Booster (Duo)</span>
            {duoCfg.enabled ? (
              <span className="text-purple-400 font-bold whitespace-nowrap">
                +{Math.round(duoCfg.percent)}%
              </span>
            ) : (
              <span className="text-zinc-500 text-[11px] font-semibold">(Booster không nhận)</span>
            )}
            <Info size={13} className="text-blue-400 shrink-0" />
          </div>
        </label>
      </div>
    </div>
  );
}

export default AddonsAndRolesSection;
