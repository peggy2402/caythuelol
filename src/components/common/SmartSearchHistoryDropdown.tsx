'use client';

import React, { useState } from 'react';
import { Clock, Star, X, Trash2, Search, Lightbulb } from 'lucide-react';

export interface SearchHistoryItem {
  id: string;
  riotId: string;
  server?: string;
  tier?: string;
  rank?: string;
  isFavorite?: boolean;
  timestamp?: number;
}

export function HighlightText({ text, query }: { text: string; query: string }) {
  if (!query || !query.trim()) return <span>{text}</span>;

  try {
    const escaped = query.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(${escaped})`, 'gi');
    const parts = text.split(regex);

    return (
      <span>
        {parts.map((part, i) =>
          regex.test(part) ? (
            <span
              key={i}
              className="text-amber-400 font-black bg-amber-400/20 px-0.5 py-0.2 rounded text-shadow-sm"
            >
              {part}
            </span>
          ) : (
            <span key={i}>{part}</span>
          )
        )}
      </span>
    );
  } catch {
    return <span>{text}</span>;
  }
}

interface SmartSearchHistoryDropdownProps {
  isOpen: boolean;
  onClose: () => void;
  query: string;
  recentItems: SearchHistoryItem[];
  onSelect: (item: SearchHistoryItem) => void;
  onRemove: (id: string, e: React.MouseEvent) => void;
  onToggleFavorite: (id: string, e: React.MouseEvent) => void;
  onClearAll: () => void;
}

export default function SmartSearchHistoryDropdown({
  isOpen,
  onClose,
  query,
  recentItems,
  onSelect,
  onRemove,
  onToggleFavorite,
  onClearAll,
}: SmartSearchHistoryDropdownProps) {
  const [activeTab, setActiveTab] = useState<'RECENT' | 'FAVORITE'>('RECENT');

  if (!isOpen) return null;

  // Lọc theo Tab (Gần đây hoặc Yêu thích)
  const baseItems = activeTab === 'FAVORITE'
    ? recentItems.filter((item) => item.isFavorite)
    : recentItems;

  // Tìm kiếm tức thì theo query nếu đang gõ
  const filteredItems = query.trim()
    ? baseItems.filter((item) =>
        item.riotId.toLowerCase().includes(query.trim().toLowerCase())
      )
    : baseItems;

  const favoriteCount = recentItems.filter((item) => item.isFavorite).length;

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      className="absolute top-full left-0 right-0 mt-2 bg-[#0c0f17] border border-zinc-700/80 rounded-2xl shadow-[0_20px_50px_rgba(0,0,0,0.92)] ring-1 ring-white/5 z-50 flex flex-col max-h-[min(460px,calc(100dvh-10rem))] overflow-hidden animate-in fade-in zoom-in-95 duration-150"
    >
      {/* Top Banner Thông Báo (Gọn gàng 1 dòng trên mobile, không vỡ chữ RIOT ID) */}
      <div className="shrink-0 px-3.5 py-2.5 bg-blue-950/50 border-b border-blue-500/20 flex items-center gap-2">
        <span className="px-2 py-0.5 rounded-md bg-blue-600 text-white font-extrabold text-[10px] tracking-wide whitespace-nowrap shrink-0 shadow-sm">
          RIOT ID
        </span>
        <span className="text-[11px] text-zinc-300 leading-snug truncate">
          Nhập <strong className="text-white">Tên Ingame #Tagline</strong> để tìm nhanh
        </span>
      </div>

      {/* Tabs Chuyển Đổi: Gần Đây / Yêu Thích (1 dòng sắc nét trên mọi màn hình) */}
      <div className="shrink-0 flex items-center justify-between gap-2 border-b border-zinc-800 px-2.5 sm:px-3.5 bg-[#090b12]">
        <div className="flex items-center gap-0.5 sm:gap-1 min-w-0">
          <button
            type="button"
            onClick={() => setActiveTab('RECENT')}
            className={`px-2.5 sm:px-3 py-2.5 text-xs font-bold border-b-2 transition-all cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
              activeTab === 'RECENT'
                ? 'border-blue-500 text-white'
                : 'border-transparent text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <Clock size={13} className="shrink-0" />
            <span className="sm:hidden">Gần đây</span>
            <span className="hidden sm:inline">Tìm kiếm gần đây</span>
            {recentItems.length > 0 && (
              <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-zinc-800 text-zinc-300 font-mono leading-none">
                {recentItems.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('FAVORITE')}
            className={`px-2.5 sm:px-3 py-2.5 text-xs font-bold border-b-2 transition-all cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
              activeTab === 'FAVORITE'
                ? 'border-amber-400 text-white'
                : 'border-transparent text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <Star
              size={13}
              className={`shrink-0 ${activeTab === 'FAVORITE' ? 'text-amber-400 fill-amber-400' : ''}`}
            />
            <span>Yêu thích</span>
            {favoriteCount > 0 && (
              <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-amber-500/15 text-amber-300 font-mono leading-none">
                {favoriteCount}
              </span>
            )}
          </button>
        </div>

        {recentItems.length > 0 && (
          <button
            type="button"
            onClick={onClearAll}
            title="Xóa toàn bộ lịch sử tìm kiếm"
            aria-label="Xóa toàn bộ lịch sử tìm kiếm"
            className="p-1.5 sm:px-2 sm:py-1 rounded-lg text-[11px] text-zinc-400 hover:text-rose-400 hover:bg-rose-500/10 inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Trash2 size={13} className="shrink-0" />
            <span className="hidden sm:inline">Xóa tất cả</span>
          </button>
        )}
      </div>

      {/* Danh Sách Mục Lịch Sử */}
      <div className="flex-1 min-h-0 max-h-64 overflow-y-auto overscroll-contain divide-y divide-zinc-800/60 bg-[#0c0f17]">
        {filteredItems.length === 0 ? (
          <div className="py-8 px-4 text-center">
            <Search className="w-6 h-6 text-zinc-600 mx-auto mb-2 opacity-60" />
            <p className="text-xs text-zinc-400">
              {query.trim()
                ? `Không tìm thấy tài khoản nào khớp với "${query}"`
                : activeTab === 'FAVORITE'
                ? 'Chưa có tài khoản yêu thích nào được lưu.'
                : 'Chưa có lịch sử tìm kiếm gần đây.'}
            </p>
          </div>
        ) : (
          filteredItems.map((item) => (
            <div
              key={item.id}
              onClick={() => onSelect(item)}
              className="px-3.5 py-3 hover:bg-zinc-800/70 active:bg-zinc-800 flex items-center justify-between gap-2.5 cursor-pointer group transition-colors"
            >
              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                {/* Region Badge (VN / KR / NA...) */}
                <span className="px-1.5 h-5 min-w-[28px] rounded-md bg-blue-600/90 text-white font-extrabold text-[10px] flex items-center justify-center shrink-0 shadow-sm">
                  {item.server || 'VN'}
                </span>

                {/* Tên Riot ID với highlight từ khóa */}
                <div className="text-xs sm:text-[13px] font-semibold text-zinc-100 group-hover:text-cyan-400 transition-colors truncate">
                  <HighlightText text={item.riotId} query={query} />
                </div>
              </div>

              {/* Nút Sao Yêu Thích & Nút Xóa (vùng chạm rộng thoải mái trên mobile) */}
              <div className="flex items-center gap-0.5 shrink-0">
                <button
                  type="button"
                  onClick={(e) => onToggleFavorite(item.id, e)}
                  className={`p-2 rounded-lg transition-colors cursor-pointer ${
                    item.isFavorite
                      ? 'text-amber-400 hover:text-amber-300'
                      : 'text-zinc-500 hover:text-zinc-200 hover:bg-zinc-800'
                  }`}
                  title={item.isFavorite ? 'Bỏ yêu thích' : 'Lưu yêu thích'}
                >
                  <Star size={14} className={item.isFavorite ? 'fill-amber-400' : ''} />
                </button>

                <button
                  type="button"
                  onClick={(e) => onRemove(item.id, e)}
                  className="p-2 rounded-lg text-zinc-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                  title="Xóa khỏi lịch sử"
                >
                  <X size={14} />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Footer Ghi Chú Tinh Tế (1 dòng gọn, không dùng emoji, nút Đóng rõ ràng) */}
      <div className="shrink-0 px-3.5 py-2.5 bg-[#090b12] border-t border-zinc-800 flex items-center justify-between gap-2 text-[11px] text-zinc-400">
        <div className="flex items-center gap-1.5 min-w-0">
          <Lightbulb size={13} className="text-amber-400 shrink-0" />
          <span className="truncate sm:hidden">Chạm vào tài khoản để đồng bộ rank</span>
          <span className="hidden sm:inline truncate">
            Bấm vào tài khoản để điền và tự động đồng bộ rank
          </span>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="px-2.5 py-1 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700/80 text-[11px] font-semibold text-zinc-300 hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <span>Đóng</span>
          <span className="hidden sm:inline text-zinc-500 ml-1">(ESC)</span>
        </button>
      </div>
    </div>
  );
}
