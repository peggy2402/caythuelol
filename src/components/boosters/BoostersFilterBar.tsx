'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Search, X, ChevronDown, RotateCcw, Star, Heart, Check } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { useSearchHistory } from '@/hooks/useSearchHistory';
import SearchHistoryDropdown, { SearchSuggestionItem } from '@/components/common/SearchHistoryDropdown';

export type RatingFilterValue = 'rating_desc' | 'min_4_5' | 'min_4_0' | 'min_3_5' | 'rating_asc';
export type FavoriteFilterValue = 'all' | 'favorites_desc' | 'only_bookmarked';

export const RATING_FILTER_OPTIONS: Array<{ value: RatingFilterValue; label: string; shortLabel: string }> = [
  { value: 'rating_desc', label: 'Đánh giá cao nhất', shortLabel: 'Đánh giá cao nhất' },
  { value: 'min_4_5', label: 'Từ 4.5 sao trở lên', shortLabel: 'Từ 4.5 sao' },
  { value: 'min_4_0', label: 'Từ 4.0 sao trở lên', shortLabel: 'Từ 4.0 sao' },
  { value: 'min_3_5', label: 'Từ 3.5 sao trở lên', shortLabel: 'Từ 3.5 sao' },
  { value: 'rating_asc', label: 'Đánh giá thấp nhất', shortLabel: 'Đánh giá thấp nhất' },
];

export const FAVORITE_FILTER_OPTIONS: Array<{ value: FavoriteFilterValue; label: string; shortLabel: string }> = [
  { value: 'all', label: 'Tất cả lượt yêu thích', shortLabel: 'Yêu thích' },
  { value: 'favorites_desc', label: 'Yêu thích nhiều nhất', shortLabel: 'Nhiều yêu thích nhất' },
  { value: 'only_bookmarked', label: 'Booster tôi đã yêu thích', shortLabel: 'Đã yêu thích' },
];

interface BoosterItem {
  _id?: string;
  username: string;
  displayName?: string;
  avatar?: string;
  rating?: number;
  completedOrders?: number;
}

interface BoostersFilterBarProps {
  searchTerm: string;
  setSearchTerm: (term: string) => void;
  ratingFilter: RatingFilterValue;
  setRatingFilter: (val: RatingFilterValue) => void;
  favoriteFilter: FavoriteFilterValue;
  setFavoriteFilter: (val: FavoriteFilterValue) => void;
  selectedGame: string;
  onResetAll: () => void;
  boosters?: BoosterItem[];
}

export default function BoostersFilterBar({
  searchTerm,
  setSearchTerm,
  ratingFilter,
  setRatingFilter,
  favoriteFilter,
  setFavoriteFilter,
  selectedGame,
  onResetAll,
  boosters = [],
}: BoostersFilterBarProps) {
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [openMenu, setOpenMenu] = useState<'rating' | 'favorite' | null>(null);
  const [fetchedSuggestions, setFetchedSuggestions] = useState<SearchSuggestionItem[]>([]);
  const searchRef = useRef<HTMLDivElement>(null);
  const filtersRef = useRef<HTMLDivElement>(null);
  const { history, addSearch, removeSearch, clearHistory } = useSearchHistory('recent_boosters_page_search');

  // Đóng dropdown khi click ngoài hoặc nhấn ESC
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node;
      if (searchRef.current && !searchRef.current.contains(target)) {
        setIsSearchOpen(false);
      }
      if (filtersRef.current && !filtersRef.current.contains(target)) {
        setOpenMenu(null);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsSearchOpen(false);
        setOpenMenu(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  // Live search booster từ API
  useEffect(() => {
    const q = searchTerm.trim();
    if (!q) {
      setFetchedSuggestions([]);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/boosters?search=${encodeURIComponent(q)}&limit=6`);
        if (!res.ok) return;
        const data = await res.json();
        const list: BoosterItem[] = data.boosters || [];
        const items: SearchSuggestionItem[] = list.map((b) => ({
          label: b.displayName || b.username,
          subLabel: `@${b.username} • ${(b.rating ?? 5).toFixed(1)} sao (${b.completedOrders ?? 0} đơn)`,
          category: 'Booster',
          avatar: b.avatar,
        }));
        setFetchedSuggestions(items);
      } catch (err) {
        console.error('Error fetching booster suggestions:', err);
      }
    }, 150);

    return () => clearTimeout(timer);
  }, [searchTerm]);

  // Kết hợp data suggestions
  const liveSuggestions: SearchSuggestionItem[] = React.useMemo(() => {
    const map = new Map<string, SearchSuggestionItem>();

    (boosters || []).forEach((b) => {
      const name = b.displayName || b.username;
      map.set(name.toLowerCase(), {
        label: name,
        subLabel: `@${b.username} • ${(b.rating ?? 5).toFixed(1)} sao (${b.completedOrders ?? 0} đơn)`,
        category: 'Booster',
        avatar: b.avatar,
      });
    });

    fetchedSuggestions.forEach((s) => {
      if (!map.has(s.label.toLowerCase())) {
        map.set(s.label.toLowerCase(), s);
      }
    });

    return Array.from(map.values());
  }, [boosters, fetchedSuggestions]);

  const handleSelectSearch = (val: string) => {
    setSearchTerm(val);
    addSearch(val);
    setIsSearchOpen(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && searchTerm.trim()) {
      addSearch(searchTerm.trim());
      setIsSearchOpen(false);
    } else if (e.key === 'Escape') {
      setIsSearchOpen(false);
    }
  };

  const currentRatingOpt =
    RATING_FILTER_OPTIONS.find((o) => o.value === ratingFilter) || RATING_FILTER_OPTIONS[0];
  const currentFavoriteOpt =
    FAVORITE_FILTER_OPTIONS.find((o) => o.value === favoriteFilter) || FAVORITE_FILTER_OPTIONS[0];

  const hasActiveFilters = Boolean(
    searchTerm.trim() ||
      selectedGame !== 'ALL' ||
      ratingFilter !== 'rating_desc' ||
      favoriteFilter !== 'all',
  );

  return (
    <div className="relative z-30 mb-7 sm:mb-8">
      {/* Thanh Console Lọc & Tìm Kiếm Tối Giản (Đồng bộ Windows / iOS / Mobile, z-30 luôn nổi trên lưới BoosterCard) */}
      <div className="relative z-30 bg-zinc-900/90 border border-white/10 rounded-2xl p-2.5 sm:p-3 shadow-xl backdrop-blur-xl flex flex-col md:flex-row items-stretch md:items-center justify-between gap-2.5">
        {/* 1. Ô Tìm Kiếm Booster (Live Suggestions + History) */}
        <div ref={searchRef} className="relative flex-1 z-30">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400 pointer-events-none" />
          <input
            type="text"
            placeholder="Tìm kiếm Booster theo tên hoặc nickname..."
            value={searchTerm}
            onFocus={() => {
              setIsSearchOpen(true);
              setOpenMenu(null);
            }}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setIsSearchOpen(true);
            }}
            onKeyDown={handleKeyDown}
            className="w-full h-10 bg-zinc-950/80 border border-white/10 rounded-xl pl-10 pr-9 text-xs sm:text-sm text-white placeholder:text-zinc-500 focus:border-cyan-500/80 focus:ring-1 focus:ring-cyan-500/20 outline-none transition-all"
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => setSearchTerm('')}
              aria-label="Xóa từ khóa"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}

          {/* Dropdown Lịch Sử & Gợi Ý Booster Trực Tuyến */}
          <SearchHistoryDropdown
            isOpen={isSearchOpen}
            onClose={() => setIsSearchOpen(false)}
            query={searchTerm}
            history={history}
            onSelect={handleSelectSearch}
            onRemove={removeSearch}
            onClearAll={clearHistory}
            liveSuggestions={liveSuggestions}
            title="Booster tìm gần đây"
          />
        </div>

        {/* 2. Hai Bộ Lọc Chính: Đánh Giá & Lượt Yêu Thích (2 cột gọn trên Mobile/iOS, ngang hàng trên Desktop) */}
        <div ref={filtersRef} className="grid grid-cols-2 md:flex items-center gap-2 w-full md:w-auto z-20">
          {/* Lọc theo Đánh giá */}
          <div className="relative md:w-52">
            <button
              type="button"
              onClick={() => setOpenMenu((prev) => (prev === 'rating' ? null : 'rating'))}
              aria-expanded={openMenu === 'rating'}
              aria-haspopup="listbox"
              className={`w-full h-10 px-3 rounded-xl border text-xs sm:text-[13px] font-semibold flex items-center justify-between gap-2 transition-all cursor-pointer touch-manipulation ${
                openMenu === 'rating' || ratingFilter !== 'rating_desc'
                  ? 'bg-amber-500/10 border-amber-500/40 text-white'
                  : 'bg-zinc-950/80 border-white/10 text-zinc-200 hover:border-white/20'
              }`}
            >
              <span className="flex items-center gap-2 min-w-0">
                <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400 shrink-0" />
                <span className="truncate">{currentRatingOpt.shortLabel}</span>
              </span>
              <ChevronDown
                className={`w-3.5 h-3.5 shrink-0 transition-transform duration-200 ${
                  openMenu === 'rating' ? 'rotate-180 text-amber-400' : 'text-zinc-500'
                }`}
              />
            </button>

            <AnimatePresence>
              {openMenu === 'rating' && (
                <motion.div
                  key="rating-dropdown"
                  role="listbox"
                  initial={{ opacity: 0, y: -6, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -4, scale: 0.98 }}
                  transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                  className="absolute left-0 top-full mt-1.5 w-full min-w-[220px] z-50 rounded-2xl bg-[#0e1017] border border-white/15 shadow-[0_20px_50px_rgba(0,0,0,0.92)] p-1.5 space-y-0.5"
                >
                  {RATING_FILTER_OPTIONS.map((opt) => {
                    const isSelected = ratingFilter === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        onClick={() => {
                          setRatingFilter(opt.value);
                          setOpenMenu(null);
                        }}
                        className={`w-full text-left px-2.5 py-2 rounded-xl text-xs font-semibold flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                            : 'text-zinc-300 hover:bg-white/[0.06] hover:text-white border border-transparent'
                        }`}
                      >
                        <span className="flex items-center gap-2 truncate">
                          <Star className={`w-3.5 h-3.5 shrink-0 ${isSelected ? 'text-amber-400 fill-amber-400' : 'text-zinc-500'}`} />
                          <span className="truncate">{opt.label}</span>
                        </span>
                        {isSelected && <Check className="w-3.5 h-3.5 text-amber-400 shrink-0" />}
                      </button>
                    );
                  })}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Lọc theo Lượt yêu thích */}
          <div className="relative md:w-52">
            <button
              type="button"
              onClick={() => setOpenMenu((prev) => (prev === 'favorite' ? null : 'favorite'))}
              aria-expanded={openMenu === 'favorite'}
              aria-haspopup="listbox"
              className={`w-full h-10 px-3 rounded-xl border text-xs sm:text-[13px] font-semibold flex items-center justify-between gap-2 transition-all cursor-pointer touch-manipulation ${
                openMenu === 'favorite' || favoriteFilter !== 'all'
                  ? 'bg-rose-500/10 border-rose-500/40 text-white'
                  : 'bg-zinc-950/80 border-white/10 text-zinc-200 hover:border-white/20'
              }`}
            >
              <span className="flex items-center gap-2 min-w-0">
                <Heart
                  className={`w-3.5 h-3.5 shrink-0 ${
                    favoriteFilter !== 'all' ? 'text-rose-400 fill-rose-400' : 'text-rose-400'
                  }`}
                />
                <span className="truncate">{currentFavoriteOpt.shortLabel}</span>
              </span>
              <ChevronDown
                className={`w-3.5 h-3.5 shrink-0 transition-transform duration-200 ${
                  openMenu === 'favorite' ? 'rotate-180 text-rose-400' : 'text-zinc-500'
                }`}
              />
            </button>

            <AnimatePresence>
              {openMenu === 'favorite' && (
                <motion.div
                  key="favorite-dropdown"
                  role="listbox"
                  initial={{ opacity: 0, y: -6, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -4, scale: 0.98 }}
                  transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                  className="absolute right-0 top-full mt-1.5 w-full min-w-[225px] z-50 rounded-2xl bg-[#0e1017] border border-white/15 shadow-[0_20px_50px_rgba(0,0,0,0.92)] p-1.5 space-y-0.5"
                >
                  {FAVORITE_FILTER_OPTIONS.map((opt) => {
                    const isSelected = favoriteFilter === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        onClick={() => {
                          setFavoriteFilter(opt.value);
                          setOpenMenu(null);
                        }}
                        className={`w-full text-left px-2.5 py-2 rounded-xl text-xs font-semibold flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-rose-500/15 text-rose-300 border border-rose-500/30'
                            : 'text-zinc-300 hover:bg-white/[0.06] hover:text-white border border-transparent'
                        }`}
                      >
                        <span className="flex items-center gap-2 truncate">
                          <Heart className={`w-3.5 h-3.5 shrink-0 ${isSelected ? 'text-rose-400 fill-rose-400' : 'text-zinc-500'}`} />
                          <span className="truncate">{opt.label}</span>
                        </span>
                        {isSelected && <Check className="w-3.5 h-3.5 text-rose-400 shrink-0" />}
                      </button>
                    );
                  })}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Nút Reset bộ lọc (khi có lọc đang kích hoạt) */}
          {hasActiveFilters && (
            <button
              type="button"
              onClick={onResetAll}
              title="Đặt lại bộ lọc"
              className="col-span-2 md:col-span-1 h-10 px-3 rounded-xl bg-zinc-800/90 hover:bg-zinc-700 border border-white/10 text-zinc-300 hover:text-white transition-colors flex items-center justify-center shrink-0 text-xs font-bold gap-1.5 cursor-pointer touch-manipulation"
            >
              <RotateCcw className="w-3.5 h-3.5 shrink-0" />
              <span>Đặt lại</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
