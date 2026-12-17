'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Star, ArrowUpRight, CheckCircle2 } from 'lucide-react';
import BoosterAvatar from '@/components/BoosterAvatar';
import { socket } from '@/lib/socket';

export default function RelatedBoosters({
  relatedBoosters,
}: {
  currentBooster: any;
  relatedBoosters: any[];
}) {
  const [onlineMap, setOnlineMap] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (!relatedBoosters || relatedBoosters.length === 0) return;
    if (!socket.connected) {
      socket.connect();
    }

    const targetIds = relatedBoosters
      .slice(0, 4)
      .map((b) => String(b._id || ''))
      .filter(Boolean);

    const handleUserStatus = (payload: { userId?: string; status?: string }) => {
      if (!payload?.userId) return;
      const uid = String(payload.userId);
      if (!targetIds.includes(uid)) return;
      setOnlineMap((prev) => ({
        ...prev,
        [uid]: payload.status === 'online',
      }));
    };

    const queryAll = () => {
      targetIds.forEach((uid) => socket.emit('check_online', uid));
    };

    socket.on('user_status', handleUserStatus);
    socket.on('connect', queryAll);
    queryAll();

    return () => {
      socket.off('user_status', handleUserStatus);
      socket.off('connect', queryAll);
    };
  }, [relatedBoosters]);

  if (!relatedBoosters || relatedBoosters.length === 0) {
    return null;
  }

  return (
    <section className="mt-10 sm:mt-12 space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="w-1.5 h-5 bg-[#CCFF00] rounded-full shrink-0" />
          <h2 className="text-base sm:text-lg font-bold text-white uppercase tracking-wide">
            Booster tương tự
          </h2>
        </div>
        <Link
          href="/boosters"
          className="inline-flex items-center gap-1 text-xs font-bold text-zinc-400 hover:text-[#CCFF00] transition-colors whitespace-nowrap"
        >
          <span>Xem tất cả</span>
          <ArrowUpRight size={14} />
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
        {relatedBoosters.slice(0, 4).map((booster) => {
          const isOnline = Boolean(onlineMap[String(booster._id || '')]);
          const displayName = booster.displayName || booster.username;
          const rating = booster.booster_info?.rating
            ? Number(booster.booster_info.rating).toFixed(1)
            : '5.0';
          const completed = booster.booster_info?.completed_orders || 0;

          return (
            <Link
              href={`/b/${booster.username}`}
              key={booster._id}
              className="group relative flex flex-col justify-between bg-[#11131A] border border-[#232734] hover:border-[#CCFF00]/50 rounded-2xl p-4 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_30px_rgba(0,0,0,0.45)] overflow-hidden"
            >
              {/* Subtle top accent glow on hover */}
              <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#CCFF00]/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />

              <div className="flex items-center gap-3 min-w-0">
                <div className="relative w-12 h-12 shrink-0">
                  <div
                    className={`w-full h-full rounded-full p-[2px] transition-colors ${
                      isOnline
                        ? 'bg-gradient-to-br from-[#CCFF00]/70 via-emerald-400/70 to-blue-500/70'
                        : 'bg-zinc-700'
                    }`}
                  >
                    <div className="w-full h-full rounded-full overflow-hidden bg-[#090A0F]">
                      <BoosterAvatar src={booster.profile?.avatar} alt={displayName} />
                    </div>
                  </div>
                  <span
                    className={`absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full border-2 border-[#11131A] z-10 transition-colors ${
                      isOnline
                        ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.75)]'
                        : 'bg-zinc-600'
                    }`}
                    title={isOnline ? 'Đang trực tuyến' : 'Ngoại tuyến'}
                  />
                </div>

                <div className="flex-1 min-w-0">
                  <h3 className="text-sm font-bold text-white group-hover:text-[#CCFF00] transition-colors truncate">
                    {displayName}
                  </h3>
                  <p className="text-[11px] font-mono text-zinc-500 truncate">
                    @{booster.username}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 mt-3.5 pt-3 border-t border-[#232734]">
                <div className="flex items-center gap-1.5 text-xs">
                  <Star size={13} className="text-amber-400 fill-amber-400 shrink-0" />
                  <span className="font-mono font-bold text-white">{rating}</span>
                </div>
                <div className="flex items-center justify-end gap-1 text-xs text-zinc-400">
                  <CheckCircle2 size={13} className="text-blue-400 shrink-0" />
                  <span className="font-mono font-semibold text-zinc-200">{completed}</span>
                  <span className="text-[11px] text-zinc-500">đơn</span>
                </div>
              </div>

              <div className="mt-3 pt-2.5 border-t border-[#232734]/70 flex items-center justify-between text-xs">
                <span className="text-zinc-500">
                  Giá từ{' '}
                  <strong className="font-mono text-emerald-400">50.000 đ</strong>
                </span>
                <span className="inline-flex items-center gap-0.5 text-[11px] font-bold text-zinc-400 group-hover:text-white transition-colors">
                  Xem hồ sơ
                  <ArrowUpRight size={13} className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </span>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}