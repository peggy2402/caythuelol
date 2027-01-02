'use client';

import { useState, useEffect, useMemo } from 'react';
import { User as UserIcon, Loader2 } from 'lucide-react';
import Navbar from '@/components/Navbar';
import { toast } from 'sonner';
import BoosterCard, { getBoosterGameEntries } from '@/components/BoosterCard';
import BoostersHero from '@/components/boosters/BoostersHero';
import BoostersFilterBar, {
  RatingFilterValue,
  FavoriteFilterValue,
} from '@/components/boosters/BoostersFilterBar';
import BoostersPagination from '@/components/boosters/BoostersPagination';
import Banner from '@/components/home/Banner';

interface Booster {
  _id: string;
  username: string;
  avatar?: string;
  displayName?: string;
  rating: number;
  favoritesCount?: number;
  completedOrders: number;
  services: string[];
  games: {
    gameCode: string;
    ranks: string[];
    servers: string[];
  }[];
}

function normalizeGameCodeForFilter(rawCode: string): string {
  const c = (rawCode || '').toUpperCase().trim().replace(/[\s-]+/g, '_');
  if (c === 'LOL' || c === 'LMHT' || c === 'LEAGUE' || c === 'LEAGUE_OF_LEGENDS') return 'LOL';
  if (c === 'VALMOBILE' || c === 'VALORANT_MOBILE') return 'VALMOBILE';
  if (c === 'VALORANT' || c === 'VAL') return 'VALORANT';
  if (c === 'AOV' || c === 'LQM' || c === 'LIENQUAN' || c === 'ARENA_OF_VALOR' || c === 'LIÊN_QUÂN') return 'AOV';
  if (c === 'TFT' || c === 'DTCL' || c === 'ĐTCL') return 'TFT';
  if (c === 'WILDRIFT' || c === 'WILD_RIFT' || c === 'WR' || c === 'TOCCHIEN' || c === 'TỐC_CHIẾN') return 'WILDRIFT';
  if (c === 'CS2' || c === 'CS' || c === 'CSGO') return 'CS2';
  if (c === 'DOTA2' || c === 'DOTA') return 'DOTA2';
  if (c === 'OVERWATCH2' || c === 'OW2') return 'OVERWATCH2';
  if (c === 'PUBGMOBILE' || c === 'PUBG_MOBILE' || c === 'PUBGM' || c === 'PUBG_M') return 'PUBGMOBILE';
  if (c === 'PUBG') return 'PUBG';
  if (c === 'FREEFIRE' || c === 'FREE_FIRE' || c === 'FF') return 'FREEFIRE';
  if (c === 'CODM') return 'CODM';
  if (c === 'DELTAFORCE' || c === 'DELTA_FORCE' || c === 'DF') return 'DELTAFORCE';
  if (c === 'MARVELRIVALS' || c === 'MARVEL_RIVALS' || c === 'MR') return 'MARVELRIVALS';
  if (c === 'POE2') return 'POE2';
  if (c === 'NARAKA') return 'NARAKA';
  if (c === 'TRUYKICH2' || c === 'TRUY_KÍCH_2' || c === 'TK2') return 'TRUYKICH2';
  return c;
}

export default function BoostersPage() {
  const [boosters, setBoosters] = useState<Booster[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedGame, setSelectedGame] = useState('ALL');
  const [gameCounts, setGameCounts] = useState<Record<string, number>>({});
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [ratingFilter, setRatingFilter] = useState<RatingFilterValue>('rating_desc');
  const [favoriteFilter, setFavoriteFilter] = useState<FavoriteFilterValue>('all');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [bookmarks, setBookmarks] = useState<string[]>([]);

  // Tính toán chính xác số lượng Booster cho từng tựa game (khử trùng mỗi booster 1 lần/game)
  useEffect(() => {
    const fetchDistribution = async () => {
      try {
        const res = await fetch('/api/boosters?limit=100');
        if (!res.ok) return;
        const data = await res.json();
        const list = data.boosters || [];
        const counts: Record<string, number> = { ALL: list.length };

        list.forEach((b: any) => {
          const uniqueCodesForBooster = new Set<string>();
          getBoosterGameEntries(b).forEach((entry) => {
            const norm = normalizeGameCodeForFilter(entry.code || entry.label);
            if (norm) uniqueCodesForBooster.add(norm);
          });
          uniqueCodesForBooster.forEach((code) => {
            counts[code] = (counts[code] || 0) + 1;
          });
        });

        setGameCounts(counts);
      } catch (err) {
        console.error('Failed to calculate game counts', err);
      }
    };

    fetchDistribution();
  }, []);

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchTerm), 350);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  useEffect(() => {
    const fetchBoosters = async () => {
      setLoading(true);
      try {
        // Xác định sort & minRating gửi xuống Backend
        let sortParam = 'rating_desc';
        let minRatingParam = '';

        if (ratingFilter === 'rating_asc') {
          sortParam = 'rating_asc';
        } else if (ratingFilter === 'min_4_5') {
          minRatingParam = '4.5';
        } else if (ratingFilter === 'min_4_0') {
          minRatingParam = '4.0';
        } else if (ratingFilter === 'min_3_5') {
          minRatingParam = '3.5';
        }

        if (favoriteFilter === 'favorites_desc') {
          sortParam = 'favorites_desc';
        }

        const query = new URLSearchParams({
          page: favoriteFilter === 'only_bookmarked' ? '1' : page.toString(),
          limit: favoriteFilter === 'only_bookmarked' ? '100' : '12',
          search: debouncedSearch,
          sort: sortParam,
          onlineOnly: 'true',
          ...(minRatingParam ? { minRating: minRatingParam } : {}),
          ...(selectedGame !== 'ALL' ? { game: selectedGame } : {}),
        });

        const res = await fetch(`/api/boosters?${query.toString()}`);
        if (!res.ok) throw new Error('Failed to fetch');
        const data = await res.json();
        if (data.success || data.boosters) {
          setBoosters(data.boosters || []);
          setTotalPages(
            favoriteFilter === 'only_bookmarked' ? 1 : (data.pagination?.totalPages || 1),
          );
        }
      } catch (error) {
        console.error('Failed to fetch boosters', error);
      } finally {
        setLoading(false);
      }
    };

    fetchBoosters();
  }, [debouncedSearch, ratingFilter, favoriteFilter, selectedGame, page]);

  // Fetch bookmarks
  useEffect(() => {
    const fetchBookmarks = async () => {
      try {
        const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
        const res = await fetch('/api/user/bookmarks', {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        if (res.ok) {
          const data = await res.json();
          const raw = Array.isArray(data) ? data : (data.bookmarks || []);
          const ids = raw.map((item: any) => (typeof item === 'string' ? item : item?._id)).filter(Boolean);
          setBookmarks(ids);
        }
      } catch (e) {}
    };
    fetchBookmarks();
  }, []);

  const visibleBoosters = useMemo(() => {
    if (favoriteFilter === 'only_bookmarked') {
      return boosters.filter((b) => bookmarks.includes(b._id));
    }
    return boosters;
  }, [boosters, favoriteFilter, bookmarks]);

  const handleResetAll = () => {
    setSelectedGame('ALL');
    setSearchTerm('');
    setRatingFilter('rating_desc');
    setFavoriteFilter('all');
    setPage(1);
  };

  const toggleBookmark = async (boosterId: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    const isBookmarked = bookmarks.includes(boosterId);
    const newBookmarks = isBookmarked
      ? bookmarks.filter((id) => id !== boosterId)
      : [...bookmarks, boosterId];

    setBookmarks(newBookmarks);

    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
      const res = await fetch('/api/user/bookmarks', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ boosterId }),
      });
      if (!res.ok) {
        if (res.status === 401) toast.error('Vui lòng đăng nhập để lưu Booster');
        else toast.error('Lỗi khi lưu Booster');
        setBookmarks(bookmarks);
      } else {
        toast.success(isBookmarked ? 'Đã bỏ lưu Booster' : 'Đã lưu Booster vào mục yêu thích');
      }
    } catch {
      setBookmarks(bookmarks);
    }
  };

  return (
    <div className="min-h-screen bg-[#050608] text-zinc-100 font-sans selection:bg-cyan-500/30 overflow-x-hidden pt-28 pb-32">
      <Navbar />

      {/* Dynamic Ambient Background Glows */}
      <div className="fixed inset-0 z-0 pointer-events-none opacity-[0.03] mix-blend-overlay" style={{ backgroundImage: 'url("/noise.png")' }} />
      <div className="fixed top-0 left-1/2 -translate-x-1/2 w-[1100px] h-[550px] bg-gradient-to-b from-cyan-600/15 via-blue-600/10 to-transparent blur-[140px] pointer-events-none rounded-full" />
      <div className="fixed bottom-0 right-0 w-[600px] h-[500px] bg-amber-500/10 blur-[150px] pointer-events-none rounded-full" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 relative z-10">
        {/* 0. Banner Thông báo (chỉ hiển thị nếu Admin cấu hình cho /boosters hoặc *) */}
        <Banner className="mb-6 sm:mb-8" />

        {/* 1. Hero & Lọc theo Tựa Game */}
        <BoostersHero
          selectedGame={selectedGame}
          onSelectGame={(gameId) => {
            setSelectedGame(gameId);
            setPage(1);
          }}
          totalBoosters={gameCounts['ALL'] || boosters.length}
          gameCounts={gameCounts}
        />

        {/* 2. Bộ Lọc: Tìm kiếm + Lọc theo Đánh giá + Lọc theo Lượt Yêu thích */}
        <BoostersFilterBar
          searchTerm={searchTerm}
          setSearchTerm={(term) => {
            setSearchTerm(term);
            setPage(1);
          }}
          ratingFilter={ratingFilter}
          setRatingFilter={(val) => {
            setRatingFilter(val);
            setPage(1);
          }}
          favoriteFilter={favoriteFilter}
          setFavoriteFilter={(val) => {
            setFavoriteFilter(val);
            setPage(1);
          }}
          selectedGame={selectedGame}
          onResetAll={handleResetAll}
          boosters={boosters}
        />

        {/* 3. Booster Grid (Responsive 1 col mobile, 2 col sm, 3 col lg, 4 col xl) */}
        {loading ? (
          <div className="flex flex-col justify-center items-center h-80 gap-4 text-cyan-400">
            <Loader2 className="w-10 h-10 animate-spin" />
            <span className="text-xs uppercase tracking-wider font-bold text-zinc-500">Đang tải danh sách Booster...</span>
          </div>
        ) : (
          <>
            <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5 items-stretch">
              {visibleBoosters.length > 0 ? (
                visibleBoosters.map((booster) => (
                  <BoosterCard
                    key={booster._id}
                    booster={booster}
                    isBookmarked={bookmarks.includes(booster._id)}
                    onToggleBookmark={toggleBookmark}
                  />
                ))
              ) : (
                <div className="col-span-full text-center py-20 text-zinc-500 border border-dashed border-zinc-800 rounded-3xl bg-zinc-900/40">
                  <UserIcon className="w-12 h-12 text-zinc-700 mx-auto mb-3" />
                  <h3 className="text-base font-bold text-white mb-1">
                    {favoriteFilter === 'only_bookmarked'
                      ? 'Bạn chưa yêu thích Booster nào'
                      : 'Không tìm thấy Booster nào'}
                  </h3>
                  <p className="text-xs text-zinc-500 mb-6">
                    {favoriteFilter === 'only_bookmarked'
                      ? 'Hãy bấm biểu tượng trái tim trên thẻ Booster để lưu lại những Booster bạn thích.'
                      : 'Thử thay đổi từ khóa tìm kiếm hoặc đặt lại bộ lọc.'}
                  </p>
                  <button
                    type="button"
                    onClick={handleResetAll}
                    className="px-5 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white font-bold text-xs transition-colors cursor-pointer"
                  >
                    Xóa Bộ Lọc
                  </button>
                </div>
              )}
            </div>

            {/* 4. Pagination */}
            {favoriteFilter !== 'only_bookmarked' && (
              <BoostersPagination page={page} totalPages={totalPages} onPageChange={setPage} />
            )}
          </>
        )}
      </div>
    </div>
  );
}
