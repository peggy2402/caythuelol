// src/app/(dashboard)/booster/services/components/BoosterChampionPoolSection.tsx
'use client';

import React, { useState, useEffect } from 'react';
import {
  Shield,
  Plus,
  X,
  Check,
  ChevronLeft,
  ChevronRight,
  Loader2,
} from 'lucide-react';
import { GameLogo } from '@/components/GameLogo';
import { GAMES_CATALOG } from '@/lib/games';

interface ValorantAgent {
  uuid: string;
  displayName: string;
  displayIcon: string;
  role?: {
    displayName: string;
    displayIcon?: string;
  };
}

interface BoosterChampionPoolSectionProps {
  activeGameCode?: string;
  selectedGames?: string[];
  onSelectGame?: (gameCode: string) => void;
  playingChampions: string[];
  allChampionsList: any[];
  onOpenModal: () => void;
  onRemoveChampion: (champName: string) => void;
  onToggleItem?: (itemName: string) => void;
}

const VALORANT_ROLES = ['Duelist', 'Initiator', 'Controller', 'Sentinel'] as const;

const MULTI_GAME_SPECIALTIES: Record<
  string,
  {
    title: string;
    subtitle: string;
    unitLabel: string;
    accent: string;
    icon: 'fps' | 'chess' | 'moba' | 'generic';
    presets: string[];
  }
> = {
  TFT: {
    title: '5. Phong Cách & Lối Chơi Sở Trường (ĐTCL / TFT)',
    subtitle:
      'Chọn phong cách leo rank mạnh nhất của bạn để khách hàng dễ chọn đúng Booster hợp lối chơi.',
    unitLabel: 'phong cách',
    accent: 'text-purple-400',
    icon: 'chess',
    presets: [
      'Flex Meta',
      'Fast 8 / Fast 9',
      'Reroll 1-2 vàng',
      'Reroll 3 vàng',
      'Econ Control',
      'Win Streak Tempo',
      'Lose Streak Cashout',
      'Top 4 An Toàn',
    ],
  },
  AOV: {
    title: '5. Vị Trí & Phong Cách Sở Trường (Liên Quân Mobile)',
    subtitle:
      'Chọn các đường và phong cách bạn gánh team tốt nhất trong Liên Quân Mobile.',
    unitLabel: 'vị trí / phong cách',
    accent: 'text-amber-400',
    icon: 'moba',
    presets: [
      'Đi Rừng',
      'Đường Giữa (Mid)',
      'Đường Tà Thần',
      'Xạ Thủ (AD)',
      'Trợ Thủ (SP)',
      'Fill Mọi Vị Trí',
      'Sát Thủ Gánh Team',
      'Snowball Đầu Game',
    ],
  },
  WILDRIFT: {
    title: '5. Vị Trí & Phong Cách Sở Trường (Tốc Chiến)',
    subtitle:
      'Chọn các đường và phong cách bạn gánh team tốt nhất trong Liên Minh: Tốc Chiến.',
    unitLabel: 'vị trí / phong cách',
    accent: 'text-cyan-400',
    icon: 'moba',
    presets: [
      'Đường Baron',
      'Đi Rừng',
      'Đường Giữa (Mid)',
      'Đường Rồng (AD)',
      'Hỗ Trợ (SP)',
      'Fill Mọi Vị Trí',
      'Solo Carry',
    ],
  },
};

function normalizeGameKey(raw?: string): string {
  const c = (raw || 'LOL').toUpperCase().trim();
  if (c.includes('VAL')) return 'VALORANT';
  if (c === 'TFT' || c.includes('DTCL')) return 'TFT';
  if (c === 'AOV' || c.includes('LIENQUAN') || c === 'LQ') return 'AOV';
  if (c.includes('WILD') || c === 'WR' || c.includes('TOCCHIEN')) return 'WILDRIFT';
  if (c === 'LOL' || c === 'LMHT' || c.includes('LEAGUE')) return 'LOL';
  return c;
}

export const BoosterChampionPoolSection: React.FC<BoosterChampionPoolSectionProps> = ({
  activeGameCode = 'LOL',
  selectedGames = [],
  onSelectGame,
  playingChampions,
  allChampionsList,
  onOpenModal,
  onRemoveChampion,
  onToggleItem,
}) => {
  const gameKey = normalizeGameKey(activeGameCode);
  const isLol = gameKey === 'LOL';
  const isValorant = gameKey === 'VALORANT';

  // Fetch danh sách Đặc vụ Valorant thật từ valorant-api.com (có ảnh avatar & role chuẩn)
  const [valAgents, setValAgents] = useState<ValorantAgent[]>([]);
  const [loadingValAgents, setLoadingValAgents] = useState(false);
  const [valRoleFilter, setValRoleFilter] = useState<string>('ALL');

  useEffect(() => {
    if (!isValorant || valAgents.length > 0) return;
    let cancelled = false;
    setLoadingValAgents(true);
    fetch('https://valorant-api.com/v1/agents?isPlayableCharacter=true')
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (cancelled || !Array.isArray(json?.data)) return;
        const list: ValorantAgent[] = json.data
          .filter((a: any) => a.displayName && a.displayIcon)
          .map((a: any) => ({
            uuid: a.uuid,
            displayName: a.displayName,
            displayIcon: a.displayIcon,
            role: a.role
              ? { displayName: a.role.displayName, displayIcon: a.role.displayIcon }
              : undefined,
          }))
          .sort((a: ValorantAgent, b: ValorantAgent) => a.displayName.localeCompare(b.displayName));
        setValAgents(list);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoadingValAgents(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isValorant, valAgents.length]);

  // Thanh chuyển game nhanh < > khi Booster bật từ 2 tựa game trở lên
  const activeIdx = selectedGames.findIndex(
    (g) => g.toUpperCase() === (activeGameCode || '').toUpperCase()
  );
  const canSwitchGames = selectedGames.length > 1 && Boolean(onSelectGame);
  const handlePrevGame = () => {
    if (!canSwitchGames || !onSelectGame) return;
    const prevIdx = activeIdx <= 0 ? selectedGames.length - 1 : activeIdx - 1;
    onSelectGame(selectedGames[prevIdx]);
  };
  const handleNextGame = () => {
    if (!canSwitchGames || !onSelectGame) return;
    const nextIdx = activeIdx < 0 || activeIdx >= selectedGames.length - 1 ? 0 : activeIdx + 1;
    onSelectGame(selectedGames[nextIdx]);
  };

  const activeGameMeta = GAMES_CATALOG.find(
    (g) => g.id.toUpperCase() === (activeGameCode || '').toUpperCase()
  );

  const gameSwitcherControl = canSwitchGames ? (
    <div className="inline-flex items-center gap-1 bg-zinc-950 border border-zinc-800 rounded-xl p-1 shrink-0">
      <button
        type="button"
        onClick={handlePrevGame}
        className="w-8 h-8 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 flex items-center justify-center transition cursor-pointer"
        title="Tựa game trước"
        aria-label="Tựa game trước"
      >
        <ChevronLeft size={14} />
      </button>
      <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold text-cyan-300 px-1.5 whitespace-nowrap">
        <GameLogo game={activeGameCode} size="xs" />
        <span className="hidden sm:inline">
          {activeGameMeta?.shortName || activeGameCode}
        </span>
        <span className="text-zinc-500">
          {activeIdx >= 0 ? activeIdx + 1 : 1}/{selectedGames.length}
        </span>
      </span>
      <button
        type="button"
        onClick={handleNextGame}
        className="w-8 h-8 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 flex items-center justify-center transition cursor-pointer"
        title="Tựa game tiếp theo"
        aria-label="Tựa game tiếp theo"
      >
        <ChevronRight size={14} />
      </button>
    </div>
  ) : null;

  // 1. GIAO DIỆN RIÊNG CHO VALORANT (TÁCH RÕ VAI TRÒ + ĐẶC VỤ CÓ AVATAR TỪ API)
  if (isValorant) {
    const visibleAgents =
      valRoleFilter === 'ALL'
        ? valAgents
        : valAgents.filter(
            (a) => a.role?.displayName?.toLowerCase() === valRoleFilter.toLowerCase()
          );

    return (
      <div className="bg-zinc-900/60 border border-zinc-800/80 rounded-3xl p-4 sm:p-6 shadow-xl backdrop-blur-md space-y-4 sm:space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-zinc-800 gap-3">
          <div className="flex items-start gap-2.5 min-w-0">
            <GameLogo
              game={activeGameCode}
              size="sm"
              className="border border-rose-500/30 shrink-0 mt-0.5"
            />
            <div className="min-w-0">
              <h3 className="text-sm sm:text-lg font-black text-white leading-tight">
                Đặc Vụ &amp; Vai Trò Sở Trường
              </h3>
              <p className="text-[11px] sm:text-xs text-zinc-400 mt-0.5">
                Chọn Vai trò và Đặc vụ bạn bắn tự tin nhất (tối đa 10 mục).
              </p>
            </div>
          </div>
          <div className="flex items-center justify-between sm:justify-end gap-2.5 flex-wrap">
            {gameSwitcherControl}
            <span className="text-xs font-mono text-zinc-400 whitespace-nowrap">
              Đã chọn: <strong className="text-white">{playingChampions.length}/10</strong>
            </span>
          </div>
        </div>

        {/* Khu vực 1: Vai trò (Role) */}
        <div className="space-y-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400 block">
            Vai trò sở trường (Role)
          </span>
          <div className="flex flex-wrap gap-2">
            {VALORANT_ROLES.map((role) => {
              const active = playingChampions.includes(role);
              return (
                <button
                  key={role}
                  type="button"
                  onClick={() => onToggleItem?.(role)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                    active
                      ? 'bg-rose-500/20 border-rose-500/50 text-rose-200 shadow-sm'
                      : 'bg-zinc-950/80 border-zinc-800 text-zinc-400 hover:text-white hover:border-zinc-700'
                  }`}
                >
                  {active && <Check size={13} className="text-rose-400 shrink-0" />}
                  <span>{role}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Khu vực 2: Danh sách Đặc vụ từ API (có Avatar + lọc theo Role) */}
        <div className="space-y-3 pt-2 border-t border-zinc-800/70">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
              Đặc vụ sở trường (Agents • {valAgents.length})
            </span>
            <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
              {(['ALL', ...VALORANT_ROLES] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setValRoleFilter(r)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border whitespace-nowrap shrink-0 cursor-pointer transition ${
                    valRoleFilter === r
                      ? 'bg-cyan-500/15 border-cyan-500/40 text-cyan-300'
                      : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-white'
                  }`}
                >
                  {r === 'ALL' ? 'Tất cả' : r}
                </button>
              ))}
            </div>
          </div>

          {loadingValAgents ? (
            <div className="py-8 flex items-center justify-center gap-2 text-xs text-zinc-400">
              <Loader2 size={16} className="animate-spin text-rose-400" />
              <span>Đang tải danh sách Đặc vụ Valorant từ Riot API...</span>
            </div>
          ) : (
            <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-6 lg:grid-cols-8 gap-2 max-h-[340px] sm:max-h-none overflow-y-auto sm:overflow-visible custom-dark-scrollbar pr-1 sm:pr-0">
              {visibleAgents.map((agent) => {
                const active = playingChampions.includes(agent.displayName);
                return (
                  <button
                    key={agent.uuid}
                    type="button"
                    onClick={() => onToggleItem?.(agent.displayName)}
                    className={`relative flex flex-col items-center p-2 rounded-xl border transition-all cursor-pointer ${
                      active
                        ? 'bg-cyan-500/15 border-cyan-500/60 text-white shadow-md'
                        : 'bg-zinc-950/70 border-zinc-800 text-zinc-400 hover:border-zinc-700 hover:text-white'
                    }`}
                  >
                    {active && (
                      <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-cyan-500 text-zinc-950 flex items-center justify-center">
                        <Check size={10} strokeWidth={3} />
                      </span>
                    )}
                    <img
                      src={agent.displayIcon}
                      alt={agent.displayName}
                      className="w-10 h-10 rounded-lg object-cover bg-zinc-900"
                    />
                    <span className="text-[11px] font-bold truncate max-w-full mt-1.5">
                      {agent.displayName}
                    </span>
                    {agent.role?.displayName && (
                      <span className="text-[9px] text-zinc-500 truncate max-w-full">
                        {agent.role.displayName}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    );
  }

  // 2. CÁC TỰA GAME KHÁC (TFT, AOV, WILDRIFT, CS2, PUBG...)
  if (!isLol) {
    const cfg = MULTI_GAME_SPECIALTIES[gameKey] || {
      title: `5. Vai Trò & Sở Trường (${activeGameCode})`,
      subtitle:
        'Chọn các vai trò / phong cách bạn tự tin nhất (tối đa 10 mục) để hiển thị trên hồ sơ công khai.',
      unitLabel: 'sở trường',
      accent: 'text-emerald-400',
      icon: 'generic' as const,
      presets: [
        'Entry Fragger',
        'AWPer / Sniper',
        'IGL / Shotcaller',
        'Support / Utility',
        'Clutch Master',
        'Solo Carry',
        'Duo Queue',
      ],
    };

    return (
      <div className="bg-zinc-900/60 border border-zinc-800/80 rounded-3xl p-4 sm:p-6 shadow-xl backdrop-blur-md space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-zinc-800 gap-2.5">
          <div className="flex items-start gap-2.5 min-w-0">
            <GameLogo
              game={activeGameCode}
              size="sm"
              className="border border-white/10 shrink-0 mt-0.5"
            />
            <div className="min-w-0">
              <h3 className="text-sm sm:text-lg font-black text-white leading-tight">
                {cfg.title.replace(/^5\.\s*/, '')}
              </h3>
              <p className="text-[11px] sm:text-xs text-zinc-400 mt-0.5">{cfg.subtitle}</p>
            </div>
          </div>
          <div className="flex items-center justify-between sm:justify-end gap-2.5 flex-wrap">
            {gameSwitcherControl}
            <span className="text-xs font-mono text-zinc-400 whitespace-nowrap shrink-0">
              Đã chọn: <strong className="text-white">{playingChampions.length}/10</strong> {cfg.unitLabel}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {cfg.presets.map((item) => {
            const active = playingChampions.includes(item);
            return (
              <button
                key={item}
                type="button"
                onClick={() => onToggleItem?.(item)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                  active
                    ? 'bg-cyan-500/15 border-cyan-500/50 text-cyan-200 shadow-sm'
                    : 'bg-zinc-950/70 border-zinc-800 text-zinc-400 hover:text-white hover:border-zinc-700'
                }`}
              >
                {active && <Check size={13} className="text-cyan-400 shrink-0" />}
                <span>{item}</span>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // 3. LIÊN MINH HUYỀN THOẠI (LOL)
  return (
    <div className="bg-zinc-900/60 border border-zinc-800/80 rounded-3xl p-4 sm:p-6 shadow-xl backdrop-blur-md space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-zinc-800 gap-3">
        <div className="flex items-start gap-2.5 min-w-0">
          <GameLogo
            game={activeGameCode}
            size="sm"
            className="border border-cyan-500/30 shrink-0 mt-0.5"
          />
          <div className="min-w-0">
            <h3 className="text-sm sm:text-lg font-black text-white leading-tight">
              Bể Tướng Tủ Sở Trường (Champion Pool)
            </h3>
            <p className="text-[11px] sm:text-xs text-zinc-400 mt-0.5 leading-relaxed">
              Chọn 3 – 10 tướng bạn tự tin nhất để hiển thị trên hồ sơ và gợi ý khi khách đặt gói &quot;Tùy chọn tướng&quot;.
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-2.5 flex-wrap shrink-0">
          {gameSwitcherControl}
          <button
            type="button"
            onClick={onOpenModal}
            className="min-h-[40px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs shadow-lg shadow-cyan-600/20 transition-all cursor-pointer shrink-0 active:scale-95 whitespace-nowrap"
          >
            <Plus size={15} className="shrink-0" />
            <span>{playingChampions.length > 0 ? 'Đổi tướng tủ' : 'Chọn tướng tủ'}</span>
          </button>
        </div>
      </div>

      {/* Danh sách tướng tủ hiện tại */}
      {playingChampions.length > 0 ? (
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="text-zinc-400 font-medium">
              Đang cấu hình: <strong className="text-white font-bold">{playingChampions.length}/10</strong> tướng tủ
            </span>
            <span className="text-[11px] text-cyan-400 font-bold">
              ✓ Đã đồng bộ lên hồ sơ công khai &amp; gợi ý khi khách đặt đơn
            </span>
          </div>

          <div className="grid grid-cols-1 min-[440px]:grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5 sm:gap-3">
            {playingChampions.map((champName) => {
              const champObj = allChampionsList.find(
                (c) =>
                  c.name?.toLowerCase() === champName?.toLowerCase() ||
                  c.id?.toLowerCase() === champName?.toLowerCase()
              );
              return (
                <div
                  key={champName}
                  className="p-2.5 rounded-2xl bg-zinc-950/80 border border-zinc-800/80 hover:border-cyan-500/40 flex items-center gap-3 transition-colors group relative"
                >
                  <div className="w-10 h-10 rounded-xl overflow-hidden border border-cyan-400/40 shrink-0 bg-zinc-900 shadow-inner">
                    {champObj?.imageUrl ? (
                      <img
                        src={champObj.imageUrl}
                        alt={champName}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-xs font-bold text-cyan-400 bg-zinc-800">
                        {champName.slice(0, 2).toUpperCase()}
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <span className="text-xs font-black text-white block truncate">
                      {champObj?.name || champName}
                    </span>
                    <span className="text-[10px] text-zinc-400 block truncate">
                      {champObj?.tags?.join(', ') || 'Tướng tủ'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onRemoveChampion(champName)}
                    aria-label={`Xóa tướng ${champName}`}
                    className="w-8 h-8 rounded-lg text-zinc-500 hover:text-red-400 hover:bg-zinc-800 flex items-center justify-center transition-colors cursor-pointer shrink-0"
                    title="Xóa tướng này"
                  >
                    <X size={14} />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div
          onClick={onOpenModal}
          className="p-8 border-2 border-dashed border-zinc-800 hover:border-cyan-500/50 rounded-2xl flex flex-col items-center justify-center gap-2 text-center cursor-pointer bg-zinc-950/30 transition-all group"
        >
          <div className="w-12 h-12 rounded-2xl bg-cyan-500/10 text-cyan-400 flex items-center justify-center group-hover:scale-110 transition-transform">
            <Shield size={24} />
          </div>
          <span className="text-sm font-bold text-white group-hover:text-cyan-300">
            Bạn chưa cấu hình Tướng tủ nào
          </span>
          <span className="text-xs text-zinc-400 max-w-md">
            Bấm vào đây để chọn các vị tướng bạn có kỹ năng cao nhất. Tướng tủ sẽ được hiển thị với huy hiệu nổi bật trên hồ sơ Booster và được gợi ý cho khách hàng.
          </span>
        </div>
      )}
    </div>
  );
};
