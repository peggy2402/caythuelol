'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Gamepad2, ArrowRight, Sparkles } from 'lucide-react';
import {
  fetchPublicGamesCatalog,
  getMaxOrdersFromGames,
  getStoredGamesCatalog,
  GAMES_CATALOG,
  type GameDefinition,
} from '@/lib/games';
import GameCard from '@/components/services/GameCard';

const FEATURED_HOME_LIMIT = 6;

export default function EsportsGamesGrid() {
  // Khởi tạo đồng nhất với SSR (GAMES_CATALOG), sau đó đồng bộ từ localStorage trong useEffect để tránh Hydration Mismatch
  const [games, setGames] = useState<GameDefinition[]>(GAMES_CATALOG);

  useEffect(() => {
    let active = true;
    const syncGames = async () => {
      setGames(getStoredGamesCatalog());
      const liveGames = await fetchPublicGamesCatalog();
      if (active) setGames(liveGames);
    };

    syncGames();
    window.addEventListener('games-catalog-updated', syncGames);
    return () => {
      active = false;
      window.removeEventListener('games-catalog-updated', syncGames);
    };
  }, []);

  // Chỉ lấy các tựa game đang được bật (active !== false)
  const activeGames = games.filter((g) => g.active !== false);
  const maxOrders = getMaxOrdersFromGames(activeGames);

  // Chỉ hiển thị 6 tựa game nổi bật nhất trên Trang Chủ để tối ưu tốc độ cuộn Mobile,
  // toàn bộ kho game đầy đủ + bộ lọc tìm kiếm được chuyển sang trang /services.
  const featuredGames = activeGames.slice(0, FEATURED_HOME_LIMIT);
  const totalCount = activeGames.length;

  return (
    <section
      id="esports-games"
      className="py-12 sm:py-20 relative z-10 border-t border-zinc-800/60 bg-[#06080d] scroll-mt-24"
    >
      <div className="container mx-auto px-3.5 sm:px-6 max-w-7xl">
        {/* Header Section */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-6 sm:mb-10 gap-3.5 sm:gap-4">
          <div>
            <div className="inline-flex items-center gap-2 text-[11px] sm:text-xs font-bold uppercase tracking-widest text-cyan-400 mb-2 px-3 py-1 rounded-full bg-cyan-950/40 border border-cyan-800/40">
              <Gamepad2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-cyan-400" />
              Hệ Sinh Thái Game Hỗ Trợ
            </div>
            <h2 className="text-2xl sm:text-4xl font-black text-white tracking-tight">
              Chọn Tựa Game Của Bạn
            </h2>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-3 md:items-end md:flex-col">
            <p className="text-zinc-400 text-xs sm:text-sm max-w-md md:text-right">
              Hơn 500+ Booster chuyên nghiệp đạt bậc xếp hạng cao nhất sẵn sàng đồng hành cùng bạn 24/7.
            </p>
            <Link
              href="/services"
              className="hidden md:inline-flex items-center gap-1.5 text-xs font-bold text-cyan-400 hover:text-cyan-300 transition-colors group whitespace-nowrap"
            >
              <span>Xem toàn bộ {totalCount} tựa game</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
            </Link>
          </div>
        </div>

        {/* 2 Cột trên Mobile (3 hàng gọn nhẹ), 3 Cột trên Desktop (2 hàng cân đối) */}
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-5">
          {featuredGames.map((game, idx) => (
            <GameCard key={game.id} game={game} priority={idx < 4} maxOrders={maxOrders} />
          ))}
        </div>

        {/* CTA chính dẫn sang trang Trung Tâm Dịch Vụ (/services) thay vì sổ 18 game gây lag trang chủ */}
        <div className="mt-7 sm:mt-11 flex justify-center">
          <Link
            href="/services"
            className="group w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-6 sm:px-8 py-3.5 rounded-2xl bg-gradient-to-r from-cyan-500/15 via-blue-600/20 to-cyan-500/15 hover:from-cyan-500/25 hover:to-blue-600/30 border border-cyan-500/40 hover:border-cyan-400 text-white font-bold text-xs sm:text-sm transition-colors transition-transform duration-200 hover:shadow-[0_0_24px_rgba(6,182,212,0.28)] active:scale-[0.98]"
          >
            <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
            <span>Xem tất cả {totalCount} tựa game &amp; Dịch vụ</span>
            <ArrowRight className="w-4 h-4 text-cyan-400 group-hover:translate-x-1 transition-transform shrink-0" />
          </Link>
        </div>
      </div>
    </section>
  );
}
