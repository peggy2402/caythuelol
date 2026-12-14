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
    <div className="space-y-2.5 w-full">
      <button
        type="button"
        onClick={handleOpenHireModal}
        className="w-full py-3.5 px-5 bg-[#CCFF00] hover:bg-[#d8ff33] active:scale-[0.99] text-[#090A0F] font-extrabold text-sm sm:text-base tracking-wide rounded-xl flex items-center justify-center gap-2 transition-all shadow-[0_0_25px_rgba(204,255,0,0.22)] cursor-pointer whitespace-nowrap"
      >
        <span>THUÊ NGAY</span>
        <ArrowRight size={17} className="shrink-0 stroke-[2.5]" />
      </button>

      <ShareProfileButton
        username={boosterUsername}
        displayName={boosterName}
        className="w-full py-3 px-4 bg-[#181B24] hover:bg-[#232734] text-zinc-200 hover:text-white font-semibold text-sm rounded-xl border border-[#232734] flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
      />
    </div>
  );

  const statStrip = (
    <div className="grid grid-cols-2 gap-2.5 w-full">
      {/* 1. Đánh giá */}
      <div className="bg-[#090A0F]/80 border border-[#232734] p-3 rounded-xl min-w-0">
        <div className="flex items-center justify-between text-zinc-400 text-[11px] font-semibold mb-1.5">
          <span>ĐÁNH GIÁ</span>
          <Star size={14} className="text-amber-400 fill-amber-400 shrink-0" />
        </div>
        <div className="font-mono text-lg font-bold text-white flex items-baseline gap-1.5">
          <span>{displayRating}</span>
          <span className="text-xs font-normal text-zinc-500">({reviewsCount})</span>
        </div>
      </div>

      {/* 2. Hoàn thành */}
      <div className="bg-[#090A0F]/80 border border-[#232734] p-3 rounded-xl min-w-0">
        <div className="flex items-center justify-between text-zinc-400 text-[11px] font-semibold mb-1.5">
          <span>HOÀN THÀNH</span>
          <CheckCircle2 size={14} className="text-blue-400 shrink-0" />
        </div>
        <div className="font-mono text-lg font-bold text-white flex items-baseline gap-1.5">
          <span>{completedOrders}</span>
          <span className="text-xs font-normal text-zinc-500">đơn</span>
        </div>
      </div>

      {/* 3. Peak Rank */}
      <div
        className="bg-[#090A0F]/80 border border-[#232734] p-3 rounded-xl min-w-0"
        title={`Rank cao nhất: ${displayPeak}`}
      >
        <div className="flex items-center justify-between text-zinc-400 text-[11px] font-semibold mb-1.5">
          <span>PEAK RANK</span>
          <Trophy size={14} className="text-purple-400 shrink-0" />
        </div>
        <div className="text-sm sm:text-base font-bold text-purple-400 truncate">
          {displayPeak}
        </div>
      </div>

      {/* 4. Yêu thích */}
      <button
        type="button"
        onClick={handleToggleBookmark}
        className="bg-[#090A0F]/80 hover:bg-[#181B24]/90 border border-[#232734] hover:border-rose-500/40 p-3 rounded-xl min-w-0 text-left transition-colors group cursor-pointer"
        title={isBookmarked ? 'Bỏ yêu thích' : 'Thả tim yêu thích'}
      >
        <div className="flex items-center justify-between text-zinc-400 text-[11px] font-semibold mb-1.5">
          <span>YÊU THÍCH</span>
          <Heart
            size={14}
            className={`shrink-0 transition-colors ${
              isBookmarked ? 'fill-rose-500 text-rose-500' : 'text-rose-400 group-hover:text-rose-300'
            }`}
          />
        </div>
        <div className="font-mono text-lg font-bold text-white flex items-baseline gap-1.5">
          <span>{likesCount}</span>
          <span className="text-xs font-normal text-zinc-500 truncate">
            {isBookmarked ? 'đã lưu' : 'lượt'}
          </span>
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
