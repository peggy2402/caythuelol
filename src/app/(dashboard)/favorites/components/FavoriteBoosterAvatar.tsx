'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Heart, Loader2 } from 'lucide-react';
import UserBadge from '@/components/UserBadge';

interface FavoriteBoosterAvatarProps {
  booster: any;
  onRemoveBookmark: (boosterId: string, e: React.MouseEvent) => void;
}

export default function FavoriteBoosterAvatar({
  booster,
  onRemoveBookmark,
}: FavoriteBoosterAvatarProps) {
  const router = useRouter();
  const [isNavigating, setIsNavigating] = useState(false);

  const rawAvatar = booster.avatar || booster.profile?.avatar;
  const initialAvatar = rawAvatar && rawAvatar.trim() ? rawAvatar.trim() : '/default-avatar.png';
  const [currentAvatar, setCurrentAvatar] = useState(initialAvatar);
  const [avatarFailed, setAvatarFailed] = useState(false);

  const displayName = booster.displayName || booster.username || 'Booster';
  const isReady = booster.booster_info?.isReady !== false;
  const profileUrl = `/b/${booster.username}`;

  const handleAvatarError = () => {
    if (currentAvatar !== '/default-avatar.png') {
      setCurrentAvatar('/default-avatar.png');
    } else {
      setAvatarFailed(true);
    }
  };

  const handleNavigate = () => {
    setIsNavigating(true);
    router.push(profileUrl);
  };

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={handleNavigate}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleNavigate();
        }
      }}
      className="group relative flex flex-col items-center text-center p-2.5 sm:p-3 rounded-2xl hover:bg-white/[0.04] active:scale-[0.97] transition-all duration-200 cursor-pointer select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500/60"
    >
      {/* Avatar Hình Tròn + Viền Phát Sáng */}
      <div className="relative mb-2.5 sm:mb-3">
        <div
          className={`w-[76px] h-[76px] sm:w-[92px] sm:h-[92px] md:w-[100px] md:h-[100px] rounded-full p-[2.5px] transition-all duration-300 ${
            isReady
              ? 'bg-gradient-to-tr from-cyan-400 via-blue-500 to-indigo-500 shadow-[0_0_22px_rgba(6,182,212,0.22)] group-hover:shadow-[0_0_30px_rgba(6,182,212,0.42)] group-hover:scale-105'
              : 'bg-zinc-700/80 group-hover:bg-zinc-500 group-hover:scale-105'
          }`}
        >
          <div className="w-full h-full rounded-full bg-[#0a0d16] p-[2px] overflow-hidden relative">
            <div className="w-full h-full rounded-full overflow-hidden flex items-center justify-center bg-zinc-900 relative">
              {isNavigating && (
                <div className="absolute inset-0 bg-black/70 flex items-center justify-center z-20 rounded-full">
                  <Loader2 className="w-6 h-6 text-cyan-400 animate-spin" />
                </div>
              )}

              {!avatarFailed ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={currentAvatar}
                  alt={displayName}
                  referrerPolicy="no-referrer"
                  onError={handleAvatarError}
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
              ) : (
                <span className="text-2xl sm:text-3xl font-black text-cyan-400 font-mono">
                  {displayName.charAt(0).toUpperCase()}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Chấm trạng thái Online / Sẵn sàng nhận đơn ở góc dưới phải */}
        {isReady && (
          <span
            title="Sẵn sàng nhận đơn"
            className="absolute bottom-1 right-1 sm:bottom-1.5 sm:right-1.5 w-3.5 h-3.5 rounded-full bg-emerald-400 border-[2.5px] border-[#0a0d16] shadow-[0_0_8px_rgba(52,211,153,0.75)] z-10"
          />
        )}

        {/* Nút Bỏ Yêu Thích tinh gọn ở góc trên phải (hiện sẵn nhẹ trên mobile, rõ khi hover trên desktop) */}
        <button
          type="button"
          onClick={(e) => onRemoveBookmark(booster._id, e)}
          title="Bỏ lưu khỏi yêu thích"
          aria-label={`Bỏ lưu ${displayName}`}
          className="absolute -top-0.5 -right-0.5 sm:top-0 sm:right-0 w-7 h-7 rounded-full bg-[#0c101b]/95 hover:bg-rose-500/20 border border-white/15 hover:border-rose-500/50 flex items-center justify-center text-rose-500 shadow-lg transition-all duration-200 sm:opacity-0 sm:group-hover:opacity-100 sm:focus:opacity-100 active:scale-90 cursor-pointer z-20"
        >
          <Heart className="w-3.5 h-3.5 fill-rose-500" />
        </button>
      </div>

      {/* Tên Booster + Huy hiệu Booster ngay cạnh tên */}
      <div className="w-full max-w-[116px] sm:max-w-[136px] flex items-center justify-center gap-1">
        <span className="text-xs sm:text-sm font-extrabold text-zinc-100 group-hover:text-cyan-400 transition-colors truncate leading-snug">
          {displayName}
        </span>
        <UserBadge role="BOOSTER" size="sm" />
      </div>
    </div>
  );
}
