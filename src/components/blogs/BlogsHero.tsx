'use client';

import { useRef } from 'react';
import Link from 'next/link';
import { Flame, Search, X, Loader2, ArrowRight, LayoutGrid, BookOpen, Trophy, Bell, Clock, Trash2 } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { useSearchHistory } from '@/hooks/useSearchHistory';

export const BLOG_CATEGORIES = [
  { id: 'All', label: 'Tất Cả', icon: LayoutGrid },
  { id: 'Meta & Guide', label: 'Cẩm Nang Meta', icon: BookOpen },
  { id: 'Esports', label: 'Tin Tức Esports', icon: Trophy },
  { id: 'System', label: 'Thông Báo Hệ Thống', icon: Bell }
];

interface BlogsHeroProps {
  searchTerm: string;
  setSearchTerm: (term: string) => void;
  debouncedSearch: string;
  activeCategory: string;
  onCategoryChange: (cat: string) => void;
  searchResults: any[];
  isSearching: boolean;
  isDropdownOpen: boolean;
  setIsDropdownOpen: (open: boolean) => void;
  searchContainerRef: React.RefObject<HTMLDivElement | null>;
}

export default function BlogsHero({
  searchTerm,
  setSearchTerm,
  debouncedSearch,
  activeCategory,
  onCategoryChange,
  searchResults,
  isSearching,
  isDropdownOpen,
  setIsDropdownOpen,
  searchContainerRef
}: BlogsHeroProps) {
  const { history, addSearch, removeSearch, clearHistory } = useSearchHistory('recent_blogs_search');

  const Highlight = ({ text, highlight }: { text: string; highlight: string }) => {
    if (!highlight.trim() || !text) {
      return <span>{text}</span>;
    }
    const regex = new RegExp(`(${highlight.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
    return (
      <>
        {text.split(regex).map((part, i) =>
          part.toLowerCase() === highlight.toLowerCase() ? (
            <span key={i} className="bg-amber-400/20 text-amber-300 font-extrabold px-0.5 rounded">
              {part}
            </span>
          ) : (
            part
          )
        )}
      </>
    );
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      if (searchTerm.trim()) {
        addSearch(searchTerm.trim());
      }
      setIsDropdownOpen(false);
    } else if (e.key === 'Escape') {
      setIsDropdownOpen(false);
    }
  };

  return (
    <div>
      {/* 1. Header Banner */}
      <div className="text-center max-w-4xl mx-auto mb-12 sm:mb-16">
        <div className="inline-flex items-center gap-2 px-3.5 sm:px-4 py-1.5 rounded-full bg-cyan-950/40 border border-cyan-500/30 text-cyan-300 text-xs font-bold uppercase tracking-wider mb-5 backdrop-blur-md shadow-[0_0_20px_rgba(6,182,212,0.2)] whitespace-nowrap">
          <Flame className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          <span className="sm:hidden">LeoRank Meta Guide Hub</span>
          <span className="hidden sm:inline">LeoRank Esports Media & Meta Guide Hub</span>
        </div>

        <h1 className="text-3xl sm:text-5xl md:text-6xl font-black text-white mb-4 tracking-tight uppercase">
          Cẩm Nang Meta & <br />
          <span className="bg-gradient-to-r from-cyan-400 via-sky-300 to-amber-300 bg-clip-text text-transparent">
            Chiến Thuật Leo Rank Pro
          </span>
        </h1>

        <p className="text-zinc-400 text-sm sm:text-base leading-relaxed max-w-2xl mx-auto mb-8">
          Phân tích chuyên sâu meta LMHT, Valorant, ĐTCL, Liên Quân từ cựu tuyển thủ và chuyên viên phân tích. Hướng dẫn mẹo leo rank, lối lên đồ và thông báo cập nhật hệ thống.
        </p>
      </div>

      {/* 2. Search & Category Controls */}
      <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4 mb-10" ref={searchContainerRef}>
        {/* Search Input with Live Dropdown */}
        <div className="relative w-full lg:max-w-sm">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400 pointer-events-none" />
          <input
            type="text"
            placeholder="Tìm kiếm bài viết, giáo án meta..."
            value={searchTerm}
            onFocus={() => setIsDropdownOpen(true)}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setIsDropdownOpen(true);
            }}
            onKeyDown={handleSearchKeyDown}
            className="w-full h-12 bg-zinc-900/90 border border-white/10 rounded-2xl pl-11 pr-10 text-base sm:text-sm text-white placeholder-zinc-500 focus:border-cyan-500/70 focus:ring-2 focus:ring-cyan-500/20 outline-none transition-all shadow-xl backdrop-blur-md"
          />
          {searchTerm && (
            <button
              onClick={() => setSearchTerm('')}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white"
            >
              <X size={15} />
            </button>
          )}

          {/* Live Search Suggestions Dropdown */}
          <AnimatePresence>
            {isDropdownOpen && (
              <motion.div
                initial={{ opacity: 0, y: -8, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6, scale: 0.98 }}
                transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                className="absolute top-full mt-2 w-full lg:w-[150%] lg:max-w-lg flex flex-col max-h-[min(420px,calc(100dvh-10rem))] bg-zinc-900/95 border border-zinc-800 rounded-3xl shadow-[0_20px_50px_rgba(0,0,0,0.7)] z-30 overflow-hidden backdrop-blur-xl origin-top"
              >
                {!searchTerm.trim() ? (
                  history.length > 0 ? (
                    <div className="p-3 flex flex-col min-h-0">
                      <div className="flex items-center justify-between gap-2 px-3 py-2 text-xs font-bold text-zinc-400 border-b border-zinc-800/80 mb-1 shrink-0">
                        <span className="flex items-center gap-1.5 text-zinc-300 min-w-0 truncate">
                          <Clock className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                          Tìm kiếm gần đây
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            clearHistory();
                          }}
                          className="text-[11px] font-medium text-zinc-500 hover:text-red-400 flex items-center gap-1 transition-colors whitespace-nowrap shrink-0"
                        >
                          <Trash2 className="w-3 h-3 shrink-0" />
                          Xoá tất cả
                        </button>
                      </div>
                      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain custom-dark-scrollbar py-1">
                        {history.map((term, index) => (
                          <div
                            key={index}
                            onClick={() => {
                              setSearchTerm(term);
                              addSearch(term);
                            }}
                            className="group flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs text-zinc-300 hover:bg-zinc-800/70 hover:text-white cursor-pointer transition-colors"
                          >
                            <span className="flex items-center gap-2 min-w-0 flex-1">
                              <Clock className="w-3.5 h-3.5 text-zinc-500 group-hover:text-cyan-400 shrink-0" />
                              <span className="truncate">{term}</span>
                            </span>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                removeSearch(term);
                              }}
                              className="opacity-70 sm:opacity-0 sm:group-hover:opacity-100 p-1 hover:text-red-400 text-zinc-500 transition-all rounded shrink-0"
                              title="Xoá mục này"
                              aria-label="Xoá mục tìm kiếm này"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="p-5 text-center text-zinc-500 text-xs">
                      <Search className="w-5 h-5 text-zinc-600 mx-auto mb-1.5 opacity-60" />
                      Nhập từ khoá để tìm bài viết, cẩm nang meta...
                    </div>
                  )
                ) : isSearching ? (
                  <div className="p-5 flex items-center justify-center text-cyan-400">
                    <Loader2 className="w-5 h-5 animate-spin" />
                  </div>
                ) : searchResults.length > 0 ? (
                  <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain custom-dark-scrollbar divide-y divide-zinc-800">
                    {searchResults.map((post) => (
                      <Link
                        key={post._id}
                        href={`/blogs/${post.slug}`}
                        onClick={() => {
                          if (searchTerm.trim()) addSearch(searchTerm.trim());
                          setIsDropdownOpen(false);
                        }}
                        className="block p-4 hover:bg-zinc-800/60 transition-colors"
                      >
                        <div className="flex justify-between items-start gap-2 mb-1">
                          <h4 className="font-bold text-white text-xs sm:text-sm min-w-0 flex-1">
                            <Highlight text={post.title} highlight={debouncedSearch} />
                          </h4>
                          {post.tags?.[0] && (
                            <span className="text-[10px] bg-cyan-950/60 text-cyan-300 px-2 py-0.5 rounded-full border border-cyan-500/30 whitespace-nowrap shrink-0">
                              {post.tags[0]}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-zinc-400 line-clamp-2 mb-2">
                          <Highlight text={post.excerpt} highlight={debouncedSearch} />
                        </p>
                        <div className="flex justify-between items-center gap-2 text-[10px] text-zinc-500">
                          <span className="whitespace-nowrap shrink-0">{new Date(post.createdAt).toLocaleDateString('vi-VN')}</span>
                          <span className="text-cyan-400 font-bold flex items-center gap-1 whitespace-nowrap shrink-0">Đọc bài <ArrowRight className="w-3 h-3 shrink-0" /></span>
                        </div>
                      </Link>
                    ))}
                  </div>
                ) : (
                  <div className="p-5 text-center text-zinc-500 text-xs">Không tìm thấy bài viết phù hợp.</div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Category Filter Tabs (Segmented Glass Bar - Không bị cắt viền/shadow) */}
        <div className="w-full lg:w-auto overflow-x-auto no-scrollbar">
          <div className="inline-flex items-center gap-1.5 p-1.5 rounded-2xl bg-zinc-900/80 border border-white/10 backdrop-blur-md shadow-xl min-w-max">
            {BLOG_CATEGORIES.map((category) => {
              const isSelected = activeCategory === category.id;
              const IconComp = category.icon;
              return (
                <button
                  key={category.id}
                  type="button"
                  onClick={() => onCategoryChange(category.id)}
                  className={`relative px-4 py-2 rounded-xl text-xs sm:text-[13px] font-bold transition-colors whitespace-nowrap flex items-center gap-2 cursor-pointer ${
                    isSelected
                      ? 'text-white'
                      : 'text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.04]'
                  }`}
                >
                  {isSelected && (
                    <motion.span
                      layoutId="activeBlogCategoryPill"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 shadow-[0_4px_16px_rgba(6,182,212,0.35)]"
                    />
                  )}
                  <IconComp size={14} className={`relative z-10 shrink-0 ${isSelected ? 'text-white' : 'text-zinc-500'}`} />
                  <span className="relative z-10">{category.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
