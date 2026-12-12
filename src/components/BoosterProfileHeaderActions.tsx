'use client';

import React, { useState, useEffect } from 'react';
import { Heart, ArrowRight, Star, Trophy, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import ShareProfileButton from '@/components/ShareProfileButton';

interface BoosterProfileHeaderActionsProps {
  boosterId: string;
  boosterUsername: string;
  boosterName: string;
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
          const list = Array.isArray(data) ? data : (data.bookmarks || []);
          const hasBookmarked = list.some(
            (b: any) =>
              (b?._id || b)?.toString() === boosterId || b?.username === boosterUsername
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
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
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
    window.dispatchEvent(new CustomEvent('open-hire-booster-modal', { detail: { gameId: 'LOL' } }));
  };

  const displayRating = reviewsCount > 0 ? rating.toFixed(1) : '5.0';
  const displayPeak = highestRank && highestRank !== 'N/A' ? highestRank : 'Thách Đấu';

  const actionButtons = (
    <div className="flex items-center gap-2.5 w-full lg:w-auto shrink-0">
      <button
        type="button"
        onClick={handleOpenHireModal}
        className="flex-1 lg:flex-none h-11 flex items-center justify-center gap-2 px-6 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold rounded-xl transition-all duration-200 shadow-[0_8px_24px_rgba(37,99,235,0.35)] hover:shadow-[0_10px_28px_rgba(59,130,246,0.5)] active:scale-[0.98] text-sm cursor-pointer whitespace-nowrap"
      >
        <span>Thuê ngay</span>
        <ArrowRight size={15} className="shrink-0" />
      </button>

      <ShareProfileButton
        username={boosterUsername}
        displayName={boosterName}
        className="h-11 flex items-center justify-center gap-2 px-4 sm:px-5 bg-zinc-900/90 hover:bg-zinc-800 text-zinc-200 hover:text-white font-semibold rounded-xl border border-white/10 hover:border-white/20 transition-all duration-200 active:scale-[0.98] text-sm cursor-pointer whitespace-nowrap shrink-0"
      />
    </div>
  );

  const statStrip = (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5 md:gap-0 md:divide-x md:divide-white/[0.07] bg-zinc-950/65 border border-white/[0.06] rounded-2xl p-3 md:py-3.5 md:px-2 w-full">
      {/* 1. Đánh giá */}
      <div className="flex items-center gap-2.5 md:justify-center md:px-4 min-w-0">
        <div className="w-9 h-9 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 shrink-0">
          <Star size={16} className="fill-amber-400/90 text-amber-400" />
        </div>
        <div className="min-w-0">
          <div className="text-[10px] uppercase tracking-wider font-semibold text-zinc-500 truncate">
            Đánh giá
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-sm sm:text-base font-black text-white font-mono whitespace-nowrap">
              {displayRating}
            </span>
            <span className="text-[11px] text-zinc-500 font-medium whitespace-nowrap">
              ({reviewsCount})
            </span>
          </div>
        </div>
      </div>

      {/* 2. Đơn hoàn thành */}
      <div className="flex items-center gap-2.5 md:justify-center md:px-4 min-w-0">
        <div className="w-9 h-9 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400 shrink-0">
          <CheckCircle2 size={16} />
        </div>
        <div className="min-w-0">
          <div className="text-[10px] uppercase tracking-wider font-semibold text-zinc-500 truncate">
            Hoàn thành
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-sm sm:text-base font-black text-white font-mono whitespace-nowrap">
              {completedOrders}
            </span>
            <span className="text-[11px] text-zinc-500 font-medium whitespace-nowrap">đơn</span>
          </div>
        </div>
      </div>

      {/* 3. Peak Rank */}
      <div
        className="flex items-center gap-2.5 md:justify-center md:px-4 min-w-0"
        title={`Rank cao nhất: ${displayPeak}`}
      >
        <div className="w-9 h-9 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400 shrink-0">
          <Trophy size={16} />
        </div>
        <div className="min-w-0">
          <div className="text-[10px] uppercase tracking-wider font-semibold text-zinc-500 truncate">
            Peak Rank
          </div>
          <div className="text-sm sm:text-base font-black text-purple-300 truncate">
            {displayPeak}
          </div>
        </div>
      </div>

      {/* 4. Yêu thích */}
      <button
        type="button"
        onClick={handleToggleBookmark}
        className="flex items-center gap-2.5 md:justify-center md:px-4 min-w-0 text-left group cursor-pointer"
        title={isBookmarked ? 'Bỏ yêu thích' : 'Thả tim yêu thích'}
      >
        <div
          className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 transition-colors ${
            isBookmarked
              ? 'bg-rose-500/20 border-rose-500/40 text-rose-400'
              : 'bg-rose-500/10 border-rose-500/20 text-rose-400 group-hover:bg-rose-500/15'
          }`}
        >
          <Heart size={16} className={isBookmarked ? 'fill-rose-500 text-rose-500' : ''} />
        </div>
        <div className="min-w-0">
          <div className="text-[10px] uppercase tracking-wider font-semibold text-zinc-500 truncate">
            Yêu thích
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-sm sm:text-base font-black text-white font-mono whitespace-nowrap">
              {likesCount}
            </span>
            <span className="text-[11px] text-rose-400/90 font-medium truncate">
              {isBookmarked ? 'Đã lưu' : 'lượt'}
            </span>
          </div>
        </div>
      </button>
    </div>
  );

  if (mode === 'actions') return actionButtons;
  if (mode === 'stats') return statStrip;

  return (
    <div className="space-y-4 w-full">
      {actionButtons}
      {statStrip}
    </div>
  );
}
