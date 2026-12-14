'use client';

import React, { useState, useMemo, useEffect } from 'react';
import Image from 'next/image';
import { Shield, Crosshair, Layers, Gamepad2 } from 'lucide-react';
import GameLogo from '@/components/GameLogo';

const TAG_VI_MAP: Record<string, string> = {
  Fighter: 'Đấu Sĩ',
  Tank: 'Đỡ Đòn',
  Mage: 'Pháp Sư',
  Assassin: 'Sát Thủ',
  Marksman: 'Xạ Thủ',
  Support: 'Hỗ Trợ',
};

interface DDragonChampInfo {
  name: string;
  title: string;
  tags: string[];
  blurb: string;
}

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
  const [selectedChamp, setSelectedChamp] = useState<string>(championPool[0] || '');
  const [champMetaMap, setChampMetaMap] = useState<Record<string, DDragonChampInfo>>({});

  useEffect(() => {
    if (!championPool || championPool.length === 0) return;
    let cancelled = false;
    fetch(`https://ddragon.leagueoflegends.com/cdn/${ddragonVersion}/data/vi_VN/champion.json`)
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (cancelled || !json?.data) return;
        const map: Record<string, DDragonChampInfo> = {};
        for (const [id, item] of Object.entries<any>(json.data)) {
          map[id] = {
            name: item.name || id,
            title: item.title || '',
            tags: Array.isArray(item.tags) ? item.tags : [],
            blurb: item.blurb || '',
          };
        }
        setChampMetaMap(map);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [championPool, ddragonVersion]);

  const activeEntry =
    uniqueGames.find((g) => g.code === selectedCode) || uniqueGames[0];
  const config = getGameSpecialtyConfig(activeEntry.code, activeEntry.roles);
  const showLolChampionPool = activeEntry.code === 'LOL' && championPool.length > 0;
  const activeChampId = selectedChamp && championPool.includes(selectedChamp)
    ? selectedChamp
    : championPool[0] || '';
  const activeChampMeta = activeChampId ? champMetaMap[activeChampId] : undefined;

  return (
    <section className="bg-[#11131A] border border-[#232734] rounded-2xl p-5 sm:p-6 shadow-xl space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-1.5 h-5 bg-cyan-400 rounded-full shrink-0" />
          <h2 className="text-base sm:text-lg font-bold text-white uppercase tracking-wide truncate">
            {showLolChampionPool ? `Tướng tủ & Vị trí (${championPool.length})` : config.title}
          </h2>
        </div>
        <span
          className={`text-xs font-semibold border px-3 py-1 rounded-lg whitespace-nowrap shrink-0 ${config.accentBadge}`}
        >
          {config.badge}
        </span>
      </div>

      {/* Multi-game Switcher Pills */}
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
                    : 'bg-[#090A0F]/60 border-white/5 text-zinc-400 hover:text-white hover:border-white/15'
                }`}
              >
                <GameLogo game={g.code} size="2xs" className="rounded-full border-0 shrink-0" />
                <span>{gConf.shortName}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Body: 2-column Tactical Layout when Champion Pool exists */}
      {showLolChampionPool ? (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
          {/* Left: Clickable Champion Cards + Note below */}
          <div className="md:col-span-7 space-y-3 min-w-0">
            <div className="grid grid-cols-4 sm:grid-cols-5 gap-2">
              {championPool.slice(0, 10).map((champ: string) => {
                const isSelected = champ === activeChampId;
                const displayName = champMetaMap[champ]?.name || champ;
                return (
                  <button
                    key={champ}
                    type="button"
                    onClick={() => setSelectedChamp(champ)}
                    className={`flex flex-col items-center p-1.5 sm:p-2 rounded-xl border transition-all cursor-pointer min-w-0 ${
                      isSelected
                        ? 'bg-[#090A0F] border-blue-500 ring-1 ring-blue-500/40 shadow-[0_0_20px_rgba(59,130,246,0.2)]'
                        : 'bg-[#090A0F]/60 border-[#232734] hover:border-zinc-600'
                    }`}
                  >
                    <div className="relative w-11 h-11 sm:w-12 sm:h-12 rounded-lg overflow-hidden bg-zinc-900 shrink-0">
                      <Image
                        src={`https://ddragon.leagueoflegends.com/cdn/${ddragonVersion}/img/champion/${champ}.png`}
                        alt={displayName}
                        fill
                        sizes="48px"
                        className="object-cover"
                      />
                    </div>
                    <span
                      className={`text-[11px] font-bold truncate max-w-full mt-1.5 transition-colors ${
                        isSelected ? 'text-blue-400' : 'text-zinc-300'
                      }`}
                    >
                      {displayName}
                    </span>
                  </button>
                );
              })}
            </div>
            <p className="text-xs text-zinc-400 leading-relaxed">{config.description}</p>
          </div>

          {/* Right: Selected Champion Info + Role Pills */}
          <div className="md:col-span-5 space-y-3.5 min-w-0">
            {activeChampId && (
              <div className="rounded-xl bg-[#090A0F] border border-[#232734] p-3.5 text-xs sm:text-sm leading-relaxed">
                <span className="font-bold text-blue-400">
                  {activeChampMeta?.name || activeChampId}:
                </span>{' '}
                <span className="text-zinc-200 font-medium">
                  {activeChampMeta?.tags?.length
                    ? activeChampMeta.tags.map((t) => TAG_VI_MAP[t] || t).join(' / ')
                    : 'Tướng sở trường'}
                </span>
                {activeChampMeta?.title && (
                  <span className="text-zinc-400"> — {activeChampMeta.title}.</span>
                )}
                {activeChampMeta?.blurb && (
                  <p className="text-xs text-zinc-400 mt-1.5 line-clamp-2">{activeChampMeta.blurb}</p>
                )}
              </div>
            )}

            <div className="flex flex-wrap gap-2">
              {config.roles.map((role) => (
                <div
                  key={role}
                  className="py-1.5 px-3 rounded-lg bg-[#090A0F] border border-[#232734] text-xs font-bold text-zinc-200 whitespace-nowrap"
                >
                  {role}
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-3.5">
          <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">{config.description}</p>
          <div className="flex flex-wrap gap-2">
            {config.roles.map((role) => (
              <div
                key={role}
                className="py-1.5 px-3 rounded-lg bg-[#090A0F] border border-[#232734] text-xs font-bold text-zinc-200 whitespace-nowrap"
              >
                {role}
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
