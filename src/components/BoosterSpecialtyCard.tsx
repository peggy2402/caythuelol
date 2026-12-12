'use client';

import React, { useState, useMemo } from 'react';
import Image from 'next/image';
import { Shield, Crosshair, Layers, Gamepad2 } from 'lucide-react';
import GameLogo from '@/components/GameLogo';

interface BoosterGameEntry {
  gameCode: string;
  ranks?: string[];
  servers?: string[];
  roles?: string[];
}

interface BoosterSpecialtyCardProps {
  boosterGames: BoosterGameEntry[];
  championPool?: string[];
  ddragonVersion?: string;
}

interface GameSpecialtyConfig {
  code: string;
  shortName: string;
  title: string;
  badge: string;
  description: string;
  roles: string[];
  accentText: string;
  accentBadge: string;
  tabActive: string;
  gridCols: string;
  iconType: 'moba' | 'fps' | 'chess' | 'generic';
}

function normalizeGameCode(raw?: string): string {
  const code = (raw || 'LOL').toUpperCase().trim();
  if (code.includes('VAL')) return 'VALORANT';
  if (code === 'LMHT' || code === 'LOL' || code.includes('LEAGUE')) return 'LOL';
  if (code === 'AOV' || code.includes('LIENQUAN') || code.includes('LIÊN QUÂN') || code === 'LQ') return 'AOV';
  if (code === 'TFT' || code.includes('DTCL')) return 'TFT';
  if (code.includes('WILD') || code === 'WR' || code.includes('TOCCHIEN')) return 'WILDRIFT';
  return code;
}

function getGameSpecialtyConfig(rawCode: string, customRoles?: string[]): GameSpecialtyConfig {
  const code = normalizeGameCode(rawCode);

  switch (code) {
    case 'VALORANT':
      return {
        code,
        shortName: 'Valorant',
        title: 'Vai trò Đặc vụ (Agent Roles)',
        badge: 'Mọi vai trò',
        description:
          'Booster thành thạo tất cả vai trò đặc vụ và hỗ trợ chỉ định Agent theo yêu cầu của bạn.',
        roles: customRoles && customRoles.length > 0
          ? customRoles
          : ['Duelist', 'Initiator', 'Controller', 'Sentinel'],
        accentText: 'text-rose-400',
        accentBadge: 'bg-rose-500/10 border-rose-500/25 text-rose-300',
        tabActive: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
        gridCols: 'grid-cols-2 sm:grid-cols-4',
        iconType: 'fps',
      };
    case 'AOV':
      return {
        code,
        shortName: 'Liên Quân',
        title: 'Vị trí sở trường (Lane)',
        badge: 'Mọi vị trí',
        description:
          'Booster thành thạo tất cả đường trong Liên Quân Mobile và hỗ trợ chỉ định tướng theo yêu cầu.',
        roles: customRoles && customRoles.length > 0
          ? customRoles
          : ['Tà Thần', 'Rừng', 'Mid', 'Xạ Thủ', 'Trợ Thủ'],
        accentText: 'text-amber-400',
        accentBadge: 'bg-amber-500/10 border-amber-500/25 text-amber-300',
        tabActive: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
        gridCols: 'grid-cols-3 sm:grid-cols-5',
        iconType: 'moba',
      };
    case 'WILDRIFT':
      return {
        code,
        shortName: 'Tốc Chiến',
        title: 'Vị trí sở trường (Lane)',
        badge: 'Mọi vị trí',
        description:
          'Booster thành thạo tất cả đường trong Tốc Chiến và hỗ trợ chỉ định tướng theo yêu cầu.',
        roles: customRoles && customRoles.length > 0
          ? customRoles
          : ['Baron', 'Rừng', 'Mid', 'Rồng', 'Hỗ Trợ'],
        accentText: 'text-cyan-400',
        accentBadge: 'bg-cyan-500/10 border-cyan-500/25 text-cyan-300',
        tabActive: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40',
        gridCols: 'grid-cols-3 sm:grid-cols-5',
        iconType: 'moba',
      };
    case 'TFT':
      return {
        code,
        shortName: 'ĐTCL (TFT)',
        title: 'Phong cách chiến thuật',
        badge: 'Đa đội hình',
        description:
          'Booster linh hoạt xoay bài theo meta mới nhất, tối ưu tỉ lệ vào Top 4 và tranh Top 1 ổn định.',
        roles: customRoles && customRoles.length > 0
          ? customRoles
          : ['Flex Meta', 'Fast 8/9', 'Reroll', 'Econ Control'],
        accentText: 'text-purple-400',
        accentBadge: 'bg-purple-500/10 border-purple-500/25 text-purple-300',
        tabActive: 'bg-purple-500/20 text-purple-300 border-purple-500/40',
        gridCols: 'grid-cols-2 sm:grid-cols-4',
        iconType: 'chess',
      };
    case 'LOL':
      return {
        code,
        shortName: 'LMHT',
        title: 'Vị trí sở trường (Lane)',
        badge: 'Mọi vị trí',
        description:
          'Booster thành thạo tất cả các lane và hỗ trợ chỉ định tướng theo yêu cầu của bạn.',
        roles: customRoles && customRoles.length > 0
          ? customRoles
          : ['Top', 'Rừng', 'Mid', 'AD', 'SP'],
        accentText: 'text-blue-400',
        accentBadge: 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400',
        tabActive: 'bg-blue-500/20 text-blue-300 border-blue-500/40',
        gridCols: 'grid-cols-5',
        iconType: 'moba',
      };
    default:
      return {
        code,
        shortName: code,
        title: 'Chuyên môn cày thuê',
        badge: 'Đa dạng',
        description:
          'Booster giàu kinh nghiệm thực chiến, linh hoạt đáp ứng nhiều gói dịch vụ theo yêu cầu của bạn.',
        roles: customRoles && customRoles.length > 0
          ? customRoles
          : ['Cày Rank', 'Leo Điểm', 'Đánh Thuê', 'Theo yêu cầu'],
        accentText: 'text-emerald-400',
        accentBadge: 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400',
        tabActive: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
        gridCols: 'grid-cols-2 sm:grid-cols-4',
        iconType: 'generic',
      };
  }
}

export default function BoosterSpecialtyCard({
  boosterGames,
  championPool = [],
  ddragonVersion = '15.1.1',
}: BoosterSpecialtyCardProps) {
  // Khử trùng lặp gameCode theo thứ tự
  const uniqueGames = useMemo(() => {
    const seen = new Set<string>();
    const list: { code: string; roles?: string[] }[] = [];
    for (const g of boosterGames || []) {
      const code = normalizeGameCode(g?.gameCode);
      if (!seen.has(code)) {
        seen.add(code);
        list.push({ code, roles: g?.roles });
      }
    }
    if (list.length === 0) {
      list.push({ code: 'LOL' });
    }
    return list;
  }, [boosterGames]);

  const [selectedCode, setSelectedCode] = useState<string>(uniqueGames[0].code);

  const activeEntry =
    uniqueGames.find((g) => g.code === selectedCode) || uniqueGames[0];
  const config = getGameSpecialtyConfig(activeEntry.code, activeEntry.roles);

  const renderIcon = () => {
    switch (config.iconType) {
      case 'fps':
        return <Crosshair size={16} className={`${config.accentText} shrink-0`} />;
      case 'chess':
        return <Layers size={16} className={`${config.accentText} shrink-0`} />;
      case 'generic':
        return <Gamepad2 size={16} className={`${config.accentText} shrink-0`} />;
      default:
        return <Shield size={16} className={`${config.accentText} shrink-0`} />;
    }
  };

  const showLolChampionPool = activeEntry.code === 'LOL' && championPool.length > 0;

  return (
    <div className="bg-zinc-900/70 border border-white/10 rounded-2xl p-3.5 sm:p-5 shadow-lg backdrop-blur-md space-y-3.5">
      {/* Header */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <h3 className="text-sm font-bold text-zinc-200 flex items-center gap-2 min-w-0">
          {renderIcon()}
          <span className="truncate">{showLolChampionPool ? `Tướng tủ & Vị trí (${championPool.length})` : config.title}</span>
        </h3>
        <span
          className={`text-[10px] font-semibold border px-2 py-0.5 rounded whitespace-nowrap shrink-0 ${config.accentBadge}`}
        >
          {config.badge}
        </span>
      </div>

      {/* Multi-game Switcher Pills (Hiển thị khi Booster nhận cày từ 2 tựa game trở lên) */}
      {uniqueGames.length > 1 && (
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {uniqueGames.map((g) => {
            const gConf = getGameSpecialtyConfig(g.code);
            const isActive = g.code === activeEntry.code;
            return (
              <button
                key={g.code}
                type="button"
                onClick={() => setSelectedCode(g.code)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? gConf.tabActive
                    : 'bg-zinc-950/60 border-white/5 text-zinc-400 hover:text-white hover:border-white/15'
                }`}
              >
                <GameLogo game={g.code} size="2xs" className="rounded-full border-0 shrink-0" />
                <span>{gConf.shortName}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Bể Tướng tủ LMHT nếu Booster có cấu hình & đang xem tab LMHT */}
      {showLolChampionPool && (
        <div className="flex flex-wrap items-center gap-3 pt-0.5 pb-1">
          {championPool.slice(0, 10).map((champ: string) => (
            <div key={champ} className="group flex flex-col items-center cursor-default">
              <div className="relative w-11 h-11 rounded-xl overflow-hidden border border-zinc-700/80 group-hover:border-blue-400 group-hover:ring-2 group-hover:ring-blue-500/40 transition-all duration-200 bg-zinc-800/90 shadow-md">
                <Image
                  src={`https://ddragon.leagueoflegends.com/cdn/${ddragonVersion}/img/champion/${champ}.png`}
                  alt={champ}
                  fill
                  sizes="44px"
                  className="object-cover"
                />
              </div>
              <span className="text-[10.5px] font-semibold text-zinc-300 group-hover:text-blue-400 truncate max-w-[60px] text-center mt-1 transition-colors">
                {champ}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Mô tả theo đúng tựa game */}
      <p className="text-xs text-zinc-400 leading-relaxed">{config.description}</p>

      {/* Danh sách Vai trò / Vị trí / Phong cách tương ứng tựa game */}
      <div className="flex flex-wrap gap-1.5">
        {config.roles.map((role) => (
          <div
            key={role}
            className="py-1.5 px-2.5 rounded-lg bg-zinc-950/70 border border-white/5 text-[11px] font-bold text-zinc-200 whitespace-nowrap"
          >
            {role}
          </div>
        ))}
      </div>
    </div>
  );
}
