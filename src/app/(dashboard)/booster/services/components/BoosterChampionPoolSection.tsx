// src/app/(dashboard)/booster/services/components/BoosterChampionPoolSection.tsx
'use client';

import React from 'react';
import { Shield, Plus, X, Crosshair, Layers, Gamepad2, Check } from 'lucide-react';

interface BoosterChampionPoolSectionProps {
  activeGameCode?: string;
  playingChampions: string[];
  allChampionsList: any[];
  onOpenModal: () => void;
  onRemoveChampion: (champName: string) => void;
  onToggleItem?: (itemName: string) => void;
}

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
  VALORANT: {
    title: '5. Đặc Vụ & Vai Trò Sở Trường (Valorant)',
    subtitle:
      'Chọn các Đặc vụ (Agent) và vai trò bạn bắn tự tin nhất (tối đa 10 mục). Hiển thị trực tiếp trên hồ sơ Booster công khai.',
    unitLabel: 'đặc vụ / vai trò',
    accent: 'text-rose-400',
    icon: 'fps',
    presets: [
      'Duelist',
      'Initiator',
      'Controller',
      'Sentinel',
      'Jett',
      'Reyna',
      'Raze',
      'Neon',
      'Iso',
      'Clove',
      'Omen',
      'Viper',
      'Sova',
      'Gekko',
      'Cypher',
      'Killjoy',
      'Chamber',
      'Sage',
    ],
  },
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
  playingChampions,
  allChampionsList,
  onOpenModal,
  onRemoveChampion,
  onToggleItem,
}) => {
  const gameKey = normalizeGameKey(activeGameCode);
  const isLol = gameKey === 'LOL';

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

    const IconComp =
      cfg.icon === 'fps'
        ? Crosshair
        : cfg.icon === 'chess'
        ? Layers
        : cfg.icon === 'moba'
        ? Shield
        : Gamepad2;

    return (
      <div className="bg-zinc-900/60 border border-zinc-800/80 rounded-3xl p-5 sm:p-6 shadow-xl backdrop-blur-md space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-zinc-800 gap-2">
          <div>
            <h3 className="text-base sm:text-lg font-black text-white flex items-center gap-2">
              <IconComp size={18} className={`${cfg.accent} shrink-0`} />
              <span>{cfg.title}</span>
            </h3>
            <p className="text-xs text-zinc-400 mt-0.5">{cfg.subtitle}</p>
          </div>
          <span className="text-xs font-mono text-zinc-400 whitespace-nowrap shrink-0">
            Đã chọn: <strong className="text-white">{playingChampions.length}/10</strong> {cfg.unitLabel}
          </span>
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

  return (
    <div className="bg-zinc-900/60 border border-zinc-800/80 rounded-3xl p-5 sm:p-6 shadow-xl backdrop-blur-md space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-zinc-800 gap-3">
        <div>
          <h3 className="text-base sm:text-lg font-black text-white flex items-center gap-2">
            <Shield size={18} className="text-cyan-400 shrink-0" />
            <span>5. Bể Tướng Tủ Sở Trường (Champion Pool • LMHT)</span>
          </h3>
          <p className="text-xs text-zinc-400 mt-0.5">
            Chọn các tướng bạn tự tin đạt tỷ lệ thắng cao nhất (3 – 10 tướng). Khách hàng sẽ nhìn thấy danh sách này trên hồ sơ cá nhân và được gợi ý ưu tiên chọn khi đặt gói &quot;Tùy chọn tướng (+30%)&quot;.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs shadow-lg shadow-cyan-600/20 transition-all cursor-pointer self-start sm:self-auto shrink-0 active:scale-95 whitespace-nowrap"
        >
          <Plus size={15} className="shrink-0" />
          <span>{playingChampions.length > 0 ? 'Thêm / Đổi tướng tủ' : 'Chọn tướng tủ'}</span>
        </button>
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
                    className="p-1 rounded-lg text-zinc-500 hover:text-red-400 hover:bg-zinc-800 transition-colors cursor-pointer"
                    title="Xóa tướng này"
                  >
                    <X size={13} />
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
