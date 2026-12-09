'use client';

import { useState, useEffect, useMemo } from 'react';
import { Heart, ArrowRight, Search, X, Gamepad2 } from 'lucide-react';
import Link from 'next/link';
import { toast } from 'sonner';
import { getBoosterActiveGames } from '@/components/BoosterCard';
import GameLogo from '@/components/GameLogo';
import FavoriteBoosterAvatar from './components/FavoriteBoosterAvatar';

export default function FavoritesPage() {
  const [boosters, setBoosters] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGame, setSelectedGame] = useState<string>('ALL');

  const fetchFavorites = async () => {
    setLoading(true);
    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
      const res = await fetch('/api/user/bookmarks', {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (res.ok) {
        const data = await res.json();
        const raw = Array.isArray(data) ? data : (data.bookmarks || []);
        const list = raw.filter((b: any) => b && typeof b === 'object' && b._id);
        setBoosters(list);
      } else {
        setBoosters([]);
      }
    } catch (error) {
      console.error('Failed to fetch favorites', error);
      setBoosters([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFavorites();
  }, []);

  const removeBookmark = async (boosterId: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    // Optimistic update
    setBoosters((prev) => prev.filter((b) => b._id !== boosterId));
    toast.success('Đã bỏ lưu Booster khỏi danh sách yêu thích');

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
        toast.error('Lỗi khi cập nhật danh sách yêu thích');
        fetchFavorites();
      }
    } catch {
      toast.error('Lỗi kết nối máy chủ');
      fetchFavorites();
    }
  };

  // Danh sách các tựa game xuất hiện trong danh sách Booster yêu thích (chuẩn All-to-All)
  const availableGames = useMemo(() => {
    const set = new Set<string>();
    boosters.forEach((b) => {
      getBoosterActiveGames(b).forEach((g) => set.add(g));
    });
    return Array.from(set);
  }, [boosters]);

  const filteredBoosters = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return boosters.filter((b) => {
      if (selectedGame !== 'ALL') {
        const games = getBoosterActiveGames(b);
        if (!games.includes(selectedGame)) return false;
      }
      if (q) {
        const name = (b.displayName || '').toLowerCase();
        const username = (b.username || '').toLowerCase();
        if (!name.includes(q) && !username.includes(q)) return false;
      }
      return true;
    });
  }, [boosters, searchQuery, selectedGame]);

  return (
    <div className="space-y-6 sm:space-y-7 animate-fade-in max-w-6xl mx-auto">
      {/* Header gọn gàng chuẩn Mobile & Desktop */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-white/5 pb-5">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-white mb-1.5 flex items-center gap-2.5">
            <span className="p-2 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-500 flex items-center justify-center shrink-0">
              <Heart className="w-5 h-5 fill-current" />
            </span>
            <span>Booster Yêu Thích</span>
            {!loading && boosters.length > 0 && (
              <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-full bg-zinc-800/90 text-zinc-300 border border-white/10">
                {boosters.length}
              </span>
            )}
          </h1>
          <p className="text-zinc-400 text-xs sm:text-sm">
            Chạm vào Booster để mở trang hồ sơ, bảng giá và đặt đơn nhanh.
          </p>
        </div>

        {/* Ô tìm nhanh khi danh sách có từ 4 Booster trở lên */}
        {!loading && boosters.length >= 4 && (
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm tên Booster..."
              className="w-full h-10 bg-zinc-900/90 border border-zinc-800 rounded-xl pl-9 pr-8 text-xs sm:text-sm text-white placeholder-zinc-500 outline-none focus:border-cyan-500 transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white cursor-pointer"
                aria-label="Xóa từ khóa tìm kiếm"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}
      </div>

      {/* Bộ lọc nhanh theo Tựa Game (All-to-All, chỉ hiện khi có >= 2 tựa game) */}
      {!loading && availableGames.length > 1 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
          <button
            type="button"
            onClick={() => setSelectedGame('ALL')}
            className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-all whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1.5 ${
              selectedGame === 'ALL'
                ? 'bg-cyan-500/15 border-cyan-500/50 text-cyan-300 shadow-sm shadow-cyan-500/10'
                : 'bg-zinc-900/80 border-zinc-800 text-zinc-400 hover:text-white hover:border-zinc-700'
            }`}
          >
            <Gamepad2 className="w-3.5 h-3.5 shrink-0" />
            <span>Tất cả ({boosters.length})</span>
          </button>

          {availableGames.map((gameLabel) => {
            const count = boosters.filter((b) => getBoosterActiveGames(b).includes(gameLabel)).length;
            const active = selectedGame === gameLabel;
            return (
              <button
                key={gameLabel}
                type="button"
                onClick={() => setSelectedGame(gameLabel)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-all whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1.5 ${
                  active
                    ? 'bg-cyan-500/15 border-cyan-500/50 text-cyan-300 shadow-sm shadow-cyan-500/10'
                    : 'bg-zinc-900/80 border-zinc-800 text-zinc-400 hover:text-white hover:border-zinc-700'
                }`}
              >
                <GameLogo game={gameLabel} size="2xs" className="rounded-full border-0 shrink-0" />
                <span>{gameLabel} ({count})</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Nội dung chính */}
      {loading ? (
        /* Circular Avatar Skeleton mượt mà */
        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7 gap-3 sm:gap-5 pt-2">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="flex flex-col items-center p-2.5 sm:p-3 animate-pulse">
              <div className="w-[76px] h-[76px] sm:w-[92px] sm:h-[92px] md:w-[100px] md:h-[100px] rounded-full bg-zinc-800/80 mb-3" />
              <div className="w-20 h-3.5 rounded-full bg-zinc-800/80" />
            </div>
          ))}
        </div>
      ) : boosters.length === 0 ? (
        /* Empty State */
        <div className="text-center py-16 sm:py-20 px-6 border-2 border-dashed border-white/10 rounded-3xl bg-[#090d16]/50 backdrop-blur-md max-w-xl mx-auto">
          <div className="w-16 h-16 rounded-full bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400 mx-auto mb-4 shadow-inner">
            <Heart className="w-7 h-7" />
          </div>
          <h3 className="text-base sm:text-lg font-bold text-white mb-1.5">
            Chưa có Booster yêu thích nào
          </h3>
          <p className="text-zinc-400 text-xs sm:text-sm mb-6 leading-relaxed">
            Bạn chưa lưu Booster nào. Hãy dạo quanh danh sách cao thủ và bấm vào biểu tượng trái tim để lưu lại nhé!
          </p>
          <Link
            href="/boosters"
            className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-blue-600/30 transition-all hover:scale-105 active:scale-95"
          >
            <span>Khám phá danh sách Booster</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      ) : filteredBoosters.length === 0 ? (
        <div className="text-center py-14 px-6 border border-zinc-800/80 rounded-3xl bg-zinc-950/60 max-w-md mx-auto">
          <Search className="w-8 h-8 text-zinc-600 mx-auto mb-2.5" />
          <p className="text-sm font-semibold text-zinc-300">Không tìm thấy Booster phù hợp</p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setSelectedGame('ALL');
            }}
            className="mt-3 text-xs font-bold text-cyan-400 hover:text-cyan-300 underline cursor-pointer"
          >
            Đặt lại bộ lọc
          </button>
        </div>
      ) : (
        /* Lưới Avatar Tròn Tối Giản (3 cột Mobile -> 7 cột Desktop) */
        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7 gap-2.5 sm:gap-4 md:gap-5">
          {filteredBoosters.map((booster) => (
            <FavoriteBoosterAvatar
              key={booster._id}
              booster={booster}
              onRemoveBookmark={removeBookmark}
            />
          ))}
        </div>
      )}
    </div>
  );
}
