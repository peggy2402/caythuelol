'use client';

import React, { useMemo, useState } from 'react';
import Image from 'next/image';
import {
  Gamepad2,
  Trophy,
  Sparkles,
  ArrowRight,
  ChevronDown,
  Swords,
  Crosshair,
  Layers,
} from 'lucide-react';
import { GAMES_CATALOG, type GameDefinition } from '@/lib/games';
import GameLogo from '@/components/GameLogo';

interface BoosterGameItem {
  gameCode: string;
  ranks?: string[];
  servers?: string[];
}

interface BoosterGameSelectorModalProps {
  boosterUsername: string;
  boosterName: string;
  boosterAvatar?: string;
  boosterGames?: BoosterGameItem[];
  customServices?: any[];
  onSelectGameToHire?: (gameId: string) => void;
}

function getGameBanner(gameId: string, defaultBanner?: string): string {
  const id = gameId.toLowerCase();
  const map: Record<string, string> = {
    lol: '/images/games/lol-card.jpg',
    valorant: '/images/games/val-card.jpg',
    val: '/images/games/val-card.jpg',
    tft: '/images/games/tft-card.jpg',
    aov: '/images/games/aov-card.jpg',
    cs2: '/images/games/cs2-card.jpg',
    deltaforce: '/images/games/deltaforce-card.jpg',
    poe2: '/images/games/poe2-card.jpg',
    pubg: '/images/games/pubg-card.jpg',
    pubgm: '/images/games/pubgmobile-card.jpg',
    codm: '/images/games/codm-card.jpg',
    overwatch2: '/images/games/overwatch2-card.jpg',
    naraka: '/images/games/naraka-card.jpg',
    wildrift: '/images/games/wildrift-card.jpg',
    wr: '/images/games/wildrift-card.jpg',
    freefire: '/images/games/freefire-card.jpg',
    dota2: '/images/games/dota2-card.jpg',
    truykich2: '/images/games/truykich2-card.jpg',
    valmobile: '/images/games/valmobile-card.jpg',
    marvelrivals: '/images/games/marvelrivals-card.jpg',
  };
  return map[id] || defaultBanner || '/images/games/lol-card.jpg';
}

function normalizeGameCode(code?: string): string {
  const c = (code || '').toUpperCase().trim();
  if (c === 'LMHT' || c === 'LOL') return 'LOL';
  if (c === 'LIENQUAN' || c === 'AOV') return 'AOV';
  if (c === 'VAL' || c === 'VALORANT') return 'VALORANT';
  if (c === 'DTCL' || c === 'TFT') return 'TFT';
  if (c === 'TOCCHIEN' || c === 'WR' || c === 'WILDRIFT') return 'WILDRIFT';
  return c;
}

type GenreKey = 'MOBA' | 'FPS' | 'STRATEGY' | 'SURVIVAL_RPG';
type FilterCategoryType = 'SERVICES' | 'ALL' | GenreKey;

function getGameGenre(game: GameDefinition): GenreKey | null {
  const code = game.id.toUpperCase();
  if (['LOL', 'LMHT', 'AOV', 'LIENQUAN', 'WR', 'WILDRIFT', 'TOCCHIEN', 'DOTA2'].includes(code)) {
    return 'MOBA';
  }
  if (['VALORANT', 'VAL', 'CS2', 'OVERWATCH2', 'DELTAFORCE', 'TRUYKICH2', 'CODM', 'VALMOBILE'].includes(code)) {
    return 'FPS';
  }
  if (['TFT', 'DTCL'].includes(code)) {
    return 'STRATEGY';
  }
  if (['PUBG', 'PUBGM', 'PUBGMOBILE', 'NARAKA', 'FREEFIRE', 'POE2', 'MARVELRIVALS'].includes(code)) {
    return 'SURVIVAL_RPG';
  }
  return null;
}

const GENRE_META: Record<GenreKey, { label: string; icon: React.ComponentType<{ size?: number }> }> = {
  MOBA: { label: 'MOBA', icon: Swords },
  FPS: { label: 'FPS / Bắn súng', icon: Crosshair },
  STRATEGY: { label: 'Chiến thuật', icon: Layers },
  SURVIVAL_RPG: { label: 'Sinh tồn / Nhập vai', icon: Trophy },
};

export default function BoosterGameSelectorModal({
  boosterName,
  boosterGames = [],
  customServices = [],
  onSelectGameToHire,
}: BoosterGameSelectorModalProps) {
  const displayGames = useMemo(() => {
    const registeredCodes =
      boosterGames.length > 0
        ? boosterGames
            .map((g) => normalizeGameCode(g?.gameCode || (g as any)?.game))
            .filter(Boolean)
        : ['LOL'];

    const matched = GAMES_CATALOG.filter(
      (g) =>
        registeredCodes.includes(normalizeGameCode(g.id)) ||
        registeredCodes.includes(normalizeGameCode(g.shortName)),
    );
    return matched.length > 0 ? matched : [GAMES_CATALOG[0]];
  }, [boosterGames]);

  const gamesWithServices = useMemo(() => {
    return displayGames.filter((game) =>
      (customServices || []).some(
        (s: any) =>
          s.isActive !== false && normalizeGameCode(s.gameCode) === normalizeGameCode(game.id),
      ),
    );
  }, [displayGames, customServices]);

  // Chỉ hiển thị các thể loại THỰC SỰ có game của Booster (tuyệt đối không hiển thị tab rỗng gây nhiễu)
  const availableGenres = useMemo(() => {
    const set = new Set<GenreKey>();
    for (const g of displayGames) {
      const genre = getGameGenre(g);
      if (genre) set.add(genre);
    }
    return Array.from(set);
  }, [displayGames]);

  const hasPartialServices =
    gamesWithServices.length > 0 && gamesWithServices.length < displayGames.length;
  const shouldShowFilterTabs =
    displayGames.length > 1 && (hasPartialServices || availableGenres.length > 1);

  const [filterCategory, setFilterCategory] = useState<FilterCategoryType>(
    hasPartialServices ? 'SERVICES' : 'ALL',
  );
  const [showAllCards, setShowAllCards] = useState(false);

  const filteredGames = useMemo(() => {
    if (!shouldShowFilterTabs) return displayGames;
    return displayGames.filter((g) => {
      if (filterCategory === 'SERVICES') {
        return (customServices || []).some(
          (s: any) =>
            s.isActive !== false && normalizeGameCode(s.gameCode) === normalizeGameCode(g.id),
        );
      }
      if (filterCategory === 'ALL') return true;
      return getGameGenre(g) === filterCategory;
    });
  }, [displayGames, filterCategory, customServices, shouldShowFilterTabs]);

  const visibleGames =
    filterCategory === 'ALL' && !showAllCards && filteredGames.length > 4
      ? filteredGames.slice(0, 4)
      : filteredGames;

  const otherGames = displayGames.filter(
    (g) => !gamesWithServices.some((sg) => sg.id === g.id),
  );

  const isSingleCard = visibleGames.length === 1;

  return (
    <div className="space-y-4">
      {/* SECTION HEADER */}
      <div className="flex items-center justify-between gap-3 pb-3 border-b border-zinc-800/80">
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <div className="w-8 h-8 rounded-xl bg-cyan-500/12 border border-cyan-500/30 text-cyan-400 flex items-center justify-center shrink-0">
            <Gamepad2 size={16} />
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="text-sm sm:text-base font-extrabold text-white tracking-tight truncate">
              Tựa Game &amp; Dịch Vụ Cung Cấp
            </h3>
            <p className="text-[11px] text-zinc-400 truncate">
              Chọn tựa game bên dưới để xem bảng giá và đặt đơn cùng {boosterName}
            </p>
          </div>
        </div>

        <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-zinc-900 text-zinc-300 border border-zinc-800 shrink-0 whitespace-nowrap">
          {displayGames.length} <span className="hidden sm:inline">tựa </span>game
        </span>
      </div>

      {/* SMART FILTER TABS: Chỉ hiện khi Booster có từ 2 tựa game trở lên & chỉ hiện thể loại có game */}
      {shouldShowFilterTabs && (
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar sm:flex-wrap sm:overflow-visible sm:pb-0">
          {hasPartialServices && (
            <button
              type="button"
              onClick={() => {
                setFilterCategory('SERVICES');
                setShowAllCards(false);
              }}
              className={`shrink-0 cursor-pointer px-3 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap flex items-center gap-1.5 border ${
                filterCategory === 'SERVICES'
                  ? 'bg-blue-600 text-white border-blue-400 shadow-sm shadow-blue-500/30'
                  : 'bg-zinc-900 text-zinc-400 border-zinc-800 hover:text-white hover:bg-zinc-800'
              }`}
            >
              <Sparkles size={12} className="text-amber-300 shrink-0" />
              <span>Có dịch vụ ({gamesWithServices.length})</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setFilterCategory('ALL');
              setShowAllCards(false);
            }}
            className={`shrink-0 cursor-pointer px-3 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap border ${
              filterCategory === 'ALL'
                ? 'bg-blue-600 text-white border-blue-400 shadow-sm shadow-blue-500/25'
                : 'bg-zinc-900 text-zinc-400 border-zinc-800 hover:text-white hover:bg-zinc-800'
            }`}
          >
            Tất cả ({displayGames.length})
          </button>

          {availableGenres.length > 1 &&
            availableGenres.map((genre) => {
              const meta = GENRE_META[genre];
              const Icon = meta.icon;
              return (
                <button
                  key={genre}
                  type="button"
                  onClick={() => {
                    setFilterCategory(genre);
                    setShowAllCards(false);
                  }}
                  className={`shrink-0 cursor-pointer px-3 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap flex items-center gap-1.5 border ${
                    filterCategory === genre
                      ? 'bg-blue-600 text-white border-blue-400 shadow-sm shadow-blue-500/25'
                      : 'bg-zinc-900 text-zinc-400 border-zinc-800 hover:text-white hover:bg-zinc-800'
                  }`}
                >
                  <Icon size={12} />
                  <span>{meta.label}</span>
                </button>
              );
            })}
        </div>
      )}

      {/* GAME CARDS GRID: 1 cột đầy đặn nếu chỉ có 1 game; 2 cột cân đối nếu có từ 2 game trở lên */}
      <div className={`grid gap-3.5 ${isSingleCard ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'}`}>
        {visibleGames.map((game) => {
          const boosterGameInfo = boosterGames.find(
            (g) => normalizeGameCode(g.gameCode) === normalizeGameCode(game.id),
          );
          const rawRank = boosterGameInfo?.ranks?.find(
            (r) =>
              r &&
              r.trim() !== '' &&
              r.trim().toUpperCase() !== 'N/A' &&
              r.trim().toLowerCase() !== 'đã xác thực',
          );

          const gameServices = (customServices || []).filter(
            (s: any) =>
              s.isActive !== false &&
              normalizeGameCode(s.gameCode) === normalizeGameCode(game.id),
          );
          const servicesCount = gameServices.length;
          const bannerSrc = getGameBanner(game.id, game.banner);

          const isLol = game.id.toLowerCase() === 'lol';
          const isVal = game.id.toLowerCase() === 'valorant' || game.id.toLowerCase() === 'val';

          const borderColor = isLol
            ? 'rgba(6, 182, 212, 0.35)'
            : isVal
              ? 'rgba(244, 63, 94, 0.35)'
              : 'rgba(59, 130, 246, 0.32)';

          const actionColor = isLol ? '#22d3ee' : isVal ? '#fb7185' : '#60a5fa';

          return (
            <div
              key={game.id}
              role="button"
              tabIndex={0}
              onClick={() => onSelectGameToHire?.(game.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectGameToHire?.(game.id);
                }
              }}
              className={`group relative bg-[#0B0D14] hover:bg-[#0F131E] border rounded-2xl p-4 sm:p-5 transition-all duration-300 flex flex-col justify-between overflow-hidden cursor-pointer ${
                isSingleCard ? 'min-h-[176px]' : 'min-h-[188px]'
              }`}
              style={{ borderColor }}
            >
              {/* Artwork nhân vật bên phải với fade gradient mượt không che chữ */}
              <div
                className={`absolute top-0 right-0 bottom-0 pointer-events-none overflow-hidden select-none ${
                  isSingleCard ? 'w-[46%] sm:w-[44%]' : 'w-[54%]'
                }`}
              >
                <Image
                  src={bannerSrc}
                  alt={game.name}
                  fill
                  sizes="(max-width: 768px) 100vw, 420px"
                  className="object-cover object-right opacity-55 group-hover:opacity-80 group-hover:scale-105 transition-all duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-[#0B0D14] via-[#0B0D14]/80 to-transparent z-10" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0B0D14] via-transparent to-transparent opacity-85 z-10" />
              </div>

              {/* Nội dung bên trái */}
              <div
                className={`space-y-3 relative z-20 ${
                  isSingleCard ? 'max-w-full sm:max-w-[74%]' : 'max-w-[92%] xl:max-w-[82%]'
                }`}
              >
                <div className="flex items-center gap-3">
                  <GameLogo game={game.id} size="sm" className="shrink-0 shadow-md" />
                  <div className="min-w-0 flex-1">
                    <h4 className="font-extrabold text-white text-base sm:text-lg tracking-tight group-hover:text-cyan-300 transition-colors leading-snug truncate">
                      {game.name}
                    </h4>
                    <div className="flex flex-wrap items-center gap-2 mt-0.5">
                      <span
                        className={`text-[11px] font-semibold inline-flex items-center gap-1.5 whitespace-nowrap ${
                          servicesCount > 0 ? 'text-cyan-400' : 'text-zinc-500'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                            servicesCount > 0 ? 'bg-cyan-400' : 'bg-zinc-600'
                          }`}
                        />
                        {servicesCount > 0
                          ? `${servicesCount} gói dịch vụ đang mở`
                          : 'Nhận cày theo yêu cầu'}
                      </span>

                      {rawRank && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-500/10 border border-amber-500/30 text-amber-300 text-[11px] font-bold whitespace-nowrap">
                          <Trophy size={11} className="text-amber-400 shrink-0" />
                          <span>{rawRank}</span>
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Danh sách tên gói dịch vụ thực tế (giúp khách nắm ngay Booster làm dịch vụ gì) */}
                {servicesCount > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {gameServices.slice(0, isSingleCard ? 4 : 2).map((svc: any) => (
                      <span
                        key={svc.id || svc.name}
                        className="px-2.5 py-1 rounded-lg bg-zinc-900/90 border border-zinc-800 text-[11px] font-semibold text-zinc-200 whitespace-nowrap"
                      >
                        {svc.name}
                      </span>
                    ))}
                    {servicesCount > (isSingleCard ? 4 : 2) && (
                      <span className="px-2 py-1 rounded-lg bg-zinc-900/70 border border-zinc-800/80 text-[11px] font-semibold text-zinc-400 whitespace-nowrap">
                        +{servicesCount - (isSingleCard ? 4 : 2)} gói khác
                      </span>
                    )}
                  </div>
                ) : (
                  <p className="text-xs text-zinc-400 leading-relaxed line-clamp-2">
                    {game.desc}
                  </p>
                )}
              </div>

              {/* Footer CTA */}
              <div className="pt-3.5 mt-3.5 border-t border-white/5 relative z-20 flex items-center justify-between gap-2">
                <span
                  className="text-xs font-extrabold flex items-center gap-1.5 group-hover:translate-x-1 transition-all whitespace-nowrap"
                  style={{ color: actionColor }}
                >
                  <span>{servicesCount > 0 ? 'Xem bảng giá & Đặt đơn' : 'Xem chi tiết dịch vụ'}</span>
                  <ArrowRight size={13} className="shrink-0" />
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Nút mở rộng khi có trên 4 tựa game */}
      {filterCategory === 'ALL' && filteredGames.length > 4 && (
        <div className="pt-1 text-center">
          <button
            type="button"
            onClick={() => setShowAllCards(!showAllCards)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-white border border-zinc-800 text-xs font-semibold transition-all cursor-pointer"
          >
            <span>
              {showAllCards
                ? 'Thu gọn danh sách game'
                : `Xem thêm (${filteredGames.length - 4} tựa game khác)`}
            </span>
            <ChevronDown
              size={14}
              className={`transition-transform duration-200 ${showAllCards ? 'rotate-180' : ''}`}
            />
          </button>
        </div>
      )}

      {/* Chip phụ cho các game còn lại khi đang lọc "Có dịch vụ" */}
      {otherGames.length > 0 && filterCategory === 'SERVICES' && shouldShowFilterTabs && (
        <div className="pt-2.5 border-t border-zinc-800/70 flex flex-wrap items-center gap-1.5 text-xs">
          <span className="text-[11px] text-zinc-500 font-medium">
            Nhận cày thêm theo yêu cầu:
          </span>
          {otherGames.map((og) => (
            <button
              key={og.id}
              type="button"
              onClick={() => onSelectGameToHire?.(og.id)}
              className="px-2.5 py-1 rounded-lg bg-zinc-900/70 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 hover:text-white text-[11px] font-medium transition-all cursor-pointer"
            >
              {og.shortName || og.name}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
