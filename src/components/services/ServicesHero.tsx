'use client';

import React, { useState, useRef, useEffect } from 'react';
import { ShieldCheck, Search, Swords, Crosshair, Gamepad2, Trophy, Layers, X, type LucideIcon } from 'lucide-react';
import { useSearchHistory } from '@/hooks/useSearchHistory';
import SearchHistoryDropdown, { SearchSuggestionItem } from '@/components/common/SearchHistoryDropdown';

export type CategoryKey = 'ALL' | 'MOBA' | 'FPS' | 'TACTICS' | 'ACTION';

interface CategoryTab {
  id: CategoryKey;
  label: string;
  icon: LucideIcon;
}

export const CATEGORIES: CategoryTab[] = [
  { id: 'ALL', label: 'Tất cả tựa game', icon: Layers },
  { id: 'MOBA', label: 'MOBA', icon: Swords },
  { id: 'FPS', label: 'FPS / Bắn súng', icon: Crosshair },
  { id: 'TACTICS', label: 'Chiến thuật', icon: Gamepad2 },
  { id: 'ACTION', label: 'Sinh tồn / Nhập vai', icon: Trophy },
];

const GAME_SUGGESTIONS: SearchSuggestionItem[] = [
  { label: 'Liên Minh Huyền Thoại', subLabel: 'LOL, LMHT, Rank Boost, Duo', category: 'MOBA' },
  { label: 'Valorant', subLabel: 'FPS, Ranked, Competitive, Đấu Xếp Hạng', category: 'FPS' },
  { label: 'Đấu Trường Chân Lý', subLabel: 'TFT, ĐTCL, Cờ Nhân Phẩm', category: 'Chiến thuật' },
  { label: 'Liên Quân Mobile', subLabel: 'AOV, LQM, Cày Sao, Thách Đấu', category: 'MOBA' },
  { label: 'Tốc Chiến', subLabel: 'Wild Rift, LMHT Tốc Chiến Mobile', category: 'MOBA' },
  { label: 'CS:GO 2', subLabel: 'Counter-Strike 2, Premier, Faceit', category: 'FPS' },
  { label: 'FC Online', subLabel: 'FO4, FIFA Online, Xếp Hạng 1vs1', category: 'Thể thao' },
];

interface ServicesHeroProps {
  searchTerm: string;
  setSearchTerm: (term: string) => void;
  selectedCategory: CategoryKey;
  setSelectedCategory: (cat: CategoryKey) => void;
}

export default function ServicesHero({
  searchTerm,
  setSearchTerm,
  selectedCategory,
  setSelectedCategory,
}: ServicesHeroProps) {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const { history, addSearch, removeSearch, clearHistory } = useSearchHistory('recent_games_search');

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelect = (val: string) => {
    setSearchTerm(val);
    addSearch(val);
    setIsDropdownOpen(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && searchTerm.trim()) {
      addSearch(searchTerm.trim());
      setIsDropdownOpen(false);
    } else if (e.key === 'Escape') {
      setIsDropdownOpen(false);
    }
  };

  return (
    <div className="text-center max-w-4xl mx-auto mb-6 sm:mb-14">
      <div className="inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-1 sm:py-1.5 rounded-full bg-cyan-950/60 border border-cyan-500/30 text-cyan-300 text-[10px] sm:text-xs font-bold uppercase tracking-wider mb-3.5 sm:mb-5 shadow-[0_0_16px_rgba(6,182,212,0.18)] whitespace-nowrap max-w-full">
        <ShieldCheck className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-cyan-400 shrink-0" />
        <span className="sm:hidden">LeoRank • Bảo Chứng 100% Escrow</span>
        <span className="hidden sm:inline">LeoRank Esports Services • Bảo Chứng 100% Escrow</span>
      </div>

      <h1 className="text-[26px] leading-[1.15] sm:text-5xl md:text-6xl font-black text-white mb-2.5 sm:mb-4 tracking-tight uppercase">
        Trung Tâm Dịch Vụ <br />
        <span className="bg-gradient-to-r from-cyan-400 via-sky-300 to-amber-300 bg-clip-text text-transparent">
          Cày Thuê Đa Game Chuyên Nghiệp
        </span>
      </h1>

      <p className="text-zinc-400 text-xs sm:text-base leading-relaxed max-w-2xl mx-auto mb-5 sm:mb-8 px-1 sm:px-0">
        Chọn tựa game của bạn để khám phá danh sách gói dịch vụ chi tiết, bảng giá niêm yết minh bạch và bảng xếp hạng Booster Thách Đấu sẵn sàng nhận đơn.
      </p>

      {/* Search Bar */}
      <div ref={containerRef} className="relative max-w-lg mx-auto mb-4 sm:mb-7 z-30 text-left">
        <Search className="absolute left-3.5 sm:left-4 top-1/2 -translate-y-1/2 z-10 w-4 h-4 text-zinc-400 pointer-events-none" />
        <input
          id="services-game-search"
          name="search"
          type="text"
          placeholder="Tìm game (LMHT, Valorant, Liên Quân...)"
          value={searchTerm}
          onFocus={() => setIsDropdownOpen(true)}
          onChange={(e) => {
            setSearchTerm(e.target.value);
            setIsDropdownOpen(true);
          }}
          onKeyDown={handleKeyDown}
          className="w-full bg-zinc-900/95 border border-zinc-800 rounded-2xl pl-10 sm:pl-11 pr-10 py-3 sm:py-3.5 text-base sm:text-sm text-white placeholder-zinc-500 focus:border-cyan-500 outline-none transition-colors shadow-xl"
        />
        {searchTerm && (
          <button
            type="button"
            onClick={() => setSearchTerm('')}
            aria-label="Xóa từ khóa tìm kiếm"
            className="absolute right-3.5 top-1/2 -translate-y-1/2 z-10 p-1 text-zinc-400 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}

        {/* Dropdown Lịch Sử & Gợi Ý Tựa Game */}
        <SearchHistoryDropdown
          isOpen={isDropdownOpen}
          onClose={() => setIsDropdownOpen(false)}
          query={searchTerm}
          history={history}
          onSelect={handleSelect}
          onRemove={removeSearch}
          onClearAll={clearHistory}
          liveSuggestions={GAME_SUGGESTIONS}
          title="Tựa game tìm gần đây"
        />
      </div>

      {/* Category Filter Tabs (1 hàng cuộn ngang mượt trên Mobile có hiệu ứng fade mép phải, wrap căn giữa trên Tablet/Desktop) */}
      <div className="relative -mx-3.5 sm:mx-0">
        <div className="flex items-center sm:justify-center gap-2 overflow-x-auto sm:overflow-visible sm:flex-wrap no-scrollbar py-1 px-3.5 pr-10 sm:px-0">
          {CATEGORIES.map((cat) => {
            const isSelected = selectedCategory === cat.id;
            const TabIcon = cat.icon;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`inline-flex items-center gap-1.5 sm:gap-2 px-3.5 sm:px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow-[0_0_14px_rgba(6,182,212,0.3)]'
                    : 'bg-zinc-900/90 border border-zinc-800 text-zinc-400 hover:text-white hover:border-zinc-700'
                }`}
              >
                <TabIcon className="w-3.5 h-3.5 shrink-0" />
                <span>{cat.label}</span>
              </button>
            );
          })}
        </div>
        <div className="sm:hidden pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-[#050608] via-[#050608]/80 to-transparent" />
      </div>
    </div>
  );
}
