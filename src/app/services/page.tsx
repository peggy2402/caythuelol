'use client';

import { useState, useMemo, useEffect } from 'react';
import Navbar from '@/components/Navbar';
import { Gamepad2, ChevronDown, ChevronUp } from 'lucide-react';
import {
  fetchPublicGamesCatalog,
  getMaxOrdersFromGames,
  GAMES_CATALOG,
  getStoredGamesCatalog,
  type GameDefinition,
} from '@/lib/games';
import ServicesHero, { CategoryKey } from '@/components/services/ServicesHero';
import GameCard from '@/components/services/GameCard';
import EscrowGuarantees from '@/components/services/EscrowGuarantees';
import Banner from '@/components/home/Banner';
import EsportsFooter from '@/components/home/EsportsFooter';

const INITIAL_DISPLAY_COUNT = 8; // 2 hàng x 4 cards trên Desktop

export default function ServicesHubPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<CategoryKey>('ALL');
  const [displayCount, setDisplayCount] = useState<number>(INITIAL_DISPLAY_COUNT);
  const [games, setGames] = useState<GameDefinition[]>(GAMES_CATALOG);

  // Đồng bộ cấu hình Game & metrics thực tế từ Public API
  useEffect(() => {
    let active = true;
    const loadGames = async () => {
      setGames(getStoredGamesCatalog());
      const liveGames = await fetchPublicGamesCatalog();
      if (active) setGames(liveGames);
    };
    loadGames();

    window.addEventListener('games-catalog-updated', loadGames);
    window.addEventListener('storage', loadGames);
    return () => {
      active = false;
      window.removeEventListener('games-catalog-updated', loadGames);
      window.removeEventListener('storage', loadGames);
    };
  }, []);

  const maxOrders = useMemo(() => getMaxOrdersFromGames(games), [games]);

  // Filter games based on search, category and active status
  const filteredGames = useMemo(() => {
    return games
      .filter((g) => g.active !== false)
      .filter((game) => {
        const q = searchTerm.toLowerCase().trim();
        const matchesSearch =
          !q ||
          game.name.toLowerCase().includes(q) ||
          game.shortName.toLowerCase().includes(q) ||
          game.desc.toLowerCase().includes(q);

        if (!matchesSearch) return false;

        if (selectedCategory === 'ALL') return true;
        if (selectedCategory === 'MOBA') {
          return ['lol', 'dota2', 'aov', 'wildrift'].includes(game.id);
        }
        if (selectedCategory === 'FPS') {
          return [
            'valorant',
            'cs2',
            'valmobile',
            'deltaforce',
            'marvelrivals',
            'pubg',
            'pubgmobile',
            'codm',
            'freefire',
            'truykich2',
            'overwatch2',
          ].includes(game.id);
        }
        if (selectedCategory === 'TACTICS') {
          return ['tft'].includes(game.id);
        }
        if (selectedCategory === 'ACTION') {
          return ['poe2', 'naraka'].includes(game.id);
        }

        return true;
      });
  }, [games, searchTerm, selectedCategory]);

  // Khi tìm kiếm hoặc chọn category, hiển thị toàn bộ kết quả lọc; khi ở trang All thì phân trang xem thêm
  const isFiltered = searchTerm.trim().length > 0 || selectedCategory !== 'ALL';
  const visibleGames = isFiltered ? filteredGames : filteredGames.slice(0, displayCount);
  const remainingCount = filteredGames.length - visibleGames.length;
  const isExpanded = displayCount >= filteredGames.length;

  return (
    <div
      className="min-h-screen bg-[#050608] text-zinc-100 font-sans selection:bg-cyan-500/30 overflow-x-clip pt-20 sm:pt-28"
      style={{
        backgroundImage:
          'radial-gradient(ellipse 80% 40% at 50% 0%, rgba(6, 182, 212, 0.14), transparent 70%), radial-gradient(ellipse 50% 35% at 95% 95%, rgba(245, 158, 11, 0.08), transparent 70%)',
      }}
    >
      <Navbar />

      <main className="relative z-10 max-w-7xl mx-auto px-3.5 sm:px-6 pb-16 sm:pb-24">
        {/* 0. Promotional Banner (Cấu hình từ Admin Settings -> banner_config) */}
        <Banner className="mb-4 sm:mb-8" />

        {/* 1. Hero & Filters */}
        <ServicesHero
          searchTerm={searchTerm}
          setSearchTerm={setSearchTerm}
          selectedCategory={selectedCategory}
          setSelectedCategory={setSelectedCategory}
        />

        {/* 2. Games Grid (2 Cột gọn mượt trên Mobile, 4 Cột trên Desktop) */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
          {visibleGames.map((game, idx) => (
            <GameCard key={game.id} game={game} priority={idx < 4} maxOrders={maxOrders} />
          ))}
        </div>

        {/* 3. Nút "Xem thêm" & "Thu gọn" */}
        {!isFiltered && filteredGames.length > INITIAL_DISPLAY_COUNT && (
          <div className="flex justify-center items-center gap-3 mt-10">
            {!isExpanded ? (
              <button
                type="button"
                onClick={() => setDisplayCount((prev) => Math.min(prev + 8, filteredGames.length))}
                className="px-6 py-3 rounded-2xl bg-zinc-900/90 hover:bg-zinc-800 border border-zinc-700/80 hover:border-cyan-500/50 text-white font-bold text-xs sm:text-sm transition-all duration-200 flex items-center gap-2 shadow-xl hover:shadow-cyan-500/10 active:scale-95 group"
              >
                <span>Xem thêm tựa game khác</span>
                <span className="px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 text-xs font-mono">
                  +{remainingCount}
                </span>
                <ChevronDown size={16} className="text-zinc-400 group-hover:text-cyan-300 group-hover:translate-y-0.5 transition-transform" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setDisplayCount(INITIAL_DISPLAY_COUNT)}
                className="px-5 py-2.5 rounded-2xl bg-zinc-900/80 hover:bg-zinc-800 border border-zinc-800 text-zinc-400 hover:text-white font-bold text-xs transition-colors flex items-center gap-1.5"
              >
                <span>Thu gọn danh sách</span>
                <ChevronUp size={15} />
              </button>
            )}
          </div>
        )}

        {/* Empty Search Result */}
        {filteredGames.length === 0 && (
          <div className="text-center py-20 border border-dashed border-zinc-800 rounded-3xl bg-zinc-900/30 mt-8">
            <Gamepad2 className="w-12 h-12 text-zinc-600 mx-auto mb-3" />
            <h3 className="text-base font-bold text-white mb-1">Không tìm thấy tựa game nào</h3>
            <p className="text-xs text-zinc-500 mb-6">Thử tìm kiếm với từ khóa khác hoặc xóa bộ lọc danh mục.</p>
            <button
              onClick={() => {
                setSearchTerm('');
                setSelectedCategory('ALL');
              }}
              className="px-5 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white font-bold text-xs transition-colors"
            >
              Xem Tất Cả Game
            </button>
          </div>
        )}

        {/* 4. Escrow Guarantees */}
        <EscrowGuarantees />
      </main>

      <EsportsFooter />
    </div>
  );
}
