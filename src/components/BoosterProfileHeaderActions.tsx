'use client';

import React, { useState, useEffect } from 'react';
import { Heart, ArrowRight, Star, Trophy, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import ShareProfileButton from '@/components/ShareProfileButton';

interface BoosterProfileHeaderActionsProps {
  boosterId: string;
  boosterUsername: string;
  boosterName: string;
  defaultGameId?: string;
  initialLikesCount?: number;
  rating?: number;
  reviewsCount?: number;
  completedOrders?: number;
  highestRank?: string;
  mode?: 'actions' | 'stats' | 'full';
}

export default function BoosterProfileHeaderActions({
  boosterId,
  boosterUsername,
  boosterName,
  defaultGameId = 'LOL',
  initialLikesCount = 0,
  rating = 0,
  reviewsCount = 0,
  completedOrders = 0,
  highestRank = 'N/A',
  mode = 'full',
}: BoosterProfileHeaderActionsProps) {
  const [likesCount, setLikesCount] = useState<number>(initialLikesCount);
  const [isBookmarked, setIsBookmarked] = useState<boolean>(false);

  useEffect(() => {
    const checkBookmarkStatus = async () => {
      try {
        const token = localStorage.getItem('token');
        if (!token) return;

        const res = await fetch('/api/user/bookmarks', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) {
          const data = await res.json();
          const list = Array.isArray(data) ? data : data.bookmarks || [];
          const hasBookmarked = list.some(
            (b: any) =>
              (b?._id || b)?.toString() === boosterId || b?.username === boosterUsername,
          );
          setIsBookmarked(hasBookmarked);
        }
      } catch {
        // Silent fail
      }
    };

    checkBookmarkStatus();
  }, [boosterId, boosterUsername]);

  const handleToggleBookmark = async () => {
    let token: string | null = null;
    try {
      token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    } catch {}
    if (!token) {
      toast.error('Vui lòng đăng nhập để lưu Booster vào danh sách yêu thích');
      return;
    }

    const nextState = !isBookmarked;
    setIsBookmarked(nextState);
    setLikesCount((prev) => (nextState ? prev + 1 : Math.max(0, prev - 1)));

    if (nextState) {
      toast.success(`Đã thêm ${boosterName} vào danh sách yêu thích`);
    } else {
      toast.info(`Đã bỏ ${boosterName} khỏi danh sách yêu thích`);
    }

    try {
      const res = await fetch('/api/user/bookmarks', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ boosterId }),
      });

      if (!res.ok) {
        setIsBookmarked(!nextState);
        setLikesCount((prev) => (nextState ? Math.max(0, prev - 1) : prev + 1));
        toast.error('Không thể cập nhật danh sách yêu thích');
      }
    } catch {
      setIsBookmarked(!nextState);
      setLikesCount((prev) => (nextState ? Math.max(0, prev - 1) : prev + 1));
      toast.error('Lỗi kết nối máy chủ');
    }
  };

  const handleOpenHireModal = () => {
    window.dispatchEvent(
      new CustomEvent('open-hire-booster-modal', {
        detail: { gameId: defaultGameId || 'LOL' },
      }),
    );
  };

  const displayRating = reviewsCount > 0 ? rating.toFixed(1) : '5.0';
  const displayPeak = highestRank && highestRank !== 'N/A' ? highestRank : 'Thách Đấu';

  const actionButtons = (
    <div className="space-y-2.5 w-full">
      <button
        type="button"
        onClick={handleOpenHireModal}
        className="w-full min-h-[44px] py-3 px-5 bg-gradient-to-r from-blue-600 via-blue-500 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 active:scale-[0.99] text-white font-extrabold text-sm sm:text-[15px] tracking-wide rounded-xl flex items-center justify-center gap-2 transition-all shadow-lg shadow-cyan-500/20 border border-cyan-400/30 cursor-pointer whitespace-nowrap"
      >
        <span>THUÊ NGAY</span>
        <ArrowRight size={16} className="shrink-0 stroke-[2.5]" />
      </button>

      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={handleToggleBookmark}
          className={`min-h-[40px] py-2.5 px-3 rounded-xl border text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
            isBookmarked
              ? 'bg-rose-500/15 border-rose-500/40 text-rose-300 hover:bg-rose-500/20'
              : 'bg-zinc-900/90 hover:bg-zinc-800 border-zinc-800 text-zinc-200 hover:text-white'
          }`}
        >
          <Heart
            size={15}
            className={`shrink-0 ${
              isBookmarked ? 'fill-rose-500 text-rose-500' : 'text-rose-400'
            }`}
          />
          <span>{isBookmarked ? 'Đã lưu' : 'Yêu thích'}</span>
        </button>

        <ShareProfileButton
          username={boosterUsername}
          displayName={boosterName}
          className="w-full min-h-[40px] py-2.5 px-3 bg-zinc-900/90 hover:bg-zinc-800 text-zinc-200 hover:text-white font-semibold text-xs sm:text-sm rounded-xl border border-zinc-800 flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
        />
      </div>
    </div>
  );

  const statStrip = (
    <div className="grid grid-cols-2 gap-2.5 w-full">
      {/* 1. Đánh giá */}
      <div className="bg-[#0B0D14] border border-zinc-800/90 px-3 py-2.5 rounded-xl min-w-0 flex flex-col justify-between gap-1">
        <div className="flex items-center justify-between gap-1 text-zinc-400 text-[10px] font-bold uppercase tracking-wider">
          <span className="truncate">Đánh giá</span>
          <Star size={13} className="text-amber-400 fill-amber-400 shrink-0" />
        </div>
        <div className="font-mono text-base sm:text-lg font-extrabold text-white flex items-baseline gap-1 whitespace-nowrap">
          <span>{displayRating}</span>
          <span className="text-[11px] font-medium text-zinc-500">({reviewsCount})</span>
        </div>
      </div>

      {/* 2. Hoàn thành */}
      <div className="bg-[#0B0D14] border border-zinc-800/90 px-3 py-2.5 rounded-xl min-w-0 flex flex-col justify-between gap-1">
        <div className="flex items-center justify-between gap-1 text-zinc-400 text-[10px] font-bold uppercase tracking-wider">
          <span className="truncate">Hoàn thành</span>
          <CheckCircle2 size={13} className="text-cyan-400 shrink-0" />
        </div>
        <div className="font-mono text-base sm:text-lg font-extrabold text-white flex items-baseline gap-1 whitespace-nowrap">
          <span>{completedOrders}</span>
          <span className="text-[11px] font-medium text-zinc-500">đơn</span>
        </div>
      </div>

      {/* 3. Peak Rank */}
      <div
        className="bg-[#0B0D14] border border-zinc-800/90 px-3 py-2.5 rounded-xl min-w-0 flex flex-col justify-between gap-1"
        title={`Rank cao nhất: ${displayPeak}`}
      >
        <div className="flex items-center justify-between gap-1 text-zinc-400 text-[10px] font-bold uppercase tracking-wider">
          <span className="truncate">Peak Rank</span>
          <Trophy size={13} className="text-violet-400 shrink-0" />
        </div>
        <div
          className={`font-extrabold text-violet-300 leading-snug break-words ${
            displayPeak.length > 16
              ? 'text-xs sm:text-[13px] line-clamp-2'
              : 'text-sm sm:text-[15px] truncate'
          }`}
        >
          {displayPeak}
        </div>
      </div>

      {/* 4. Yêu thích */}
      <button
        type="button"
        onClick={handleToggleBookmark}
        className="bg-[#0B0D14] hover:bg-zinc-900/90 border border-zinc-800/90 hover:border-rose-500/40 px-3 py-2.5 rounded-xl min-w-0 text-left flex flex-col justify-between gap-1 transition-colors group cursor-pointer"
        title={isBookmarked ? 'Bỏ yêu thích' : 'Lưu Booster yêu thích'}
      >
        <div className="flex items-center justify-between gap-1 text-zinc-400 text-[10px] font-bold uppercase tracking-wider">
          <span className="truncate">Yêu thích</span>
          <Heart
            size={13}
            className={`shrink-0 transition-colors ${
              isBookmarked ? 'fill-rose-500 text-rose-500' : 'text-rose-400 group-hover:text-rose-300'
            }`}
          />
        </div>
        <div className="font-mono text-base sm:text-lg font-extrabold text-white flex items-baseline gap-1 whitespace-nowrap">
          <span>{likesCount}</span>
          <span className="text-[11px] font-medium text-zinc-500">lượt</span>
        </div>
      </button>
    </div>
  );

  if (mode === 'actions') return actionButtons;
  if (mode === 'stats') return statStrip;

  return (
    <div className="space-y-3.5 w-full">
      {statStrip}
      {actionButtons}
    </div>
  );
}
