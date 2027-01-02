'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Star, Heart, Loader2, Trophy, ArrowRight, Clock, Crown } from 'lucide-react';
import { socket } from '@/lib/socket';
import UserBadge from '@/components/UserBadge';
import GameLogo from '@/components/GameLogo';
import BoosterAvatarFrame from '@/components/BoosterAvatarFrame';
import { getBoosterWorkingScheduleText } from '@/lib/booster-helpers';

interface BoosterCardProps {
  booster: any;
  isBookmarked: boolean;
  onToggleBookmark: (boosterId: string, e: React.MouseEvent) => void;
}

// Chuẩn hóa tên tựa game hiển thị (ngắn gọn, đồng bộ đa nền tảng Windows / iOS / Mobile)
export const formatGameName = (code: string) => {
  const c = (code || '').toUpperCase().trim().replace(/[\s-]+/g, '_');
  if (c === 'LOL' || c === 'LMHT' || c === 'LEAGUE_OF_LEGENDS') return 'LMHT';
  if (c === 'TFT' || c === 'DTCL') return 'ĐTCL';
  if (c === 'VALORANT' || c === 'VAL') return 'Valorant';
  if (c === 'VALMOBILE' || c === 'VALORANT_MOBILE') return 'Val Mobile';
  if (c === 'WILD_RIFT' || c === 'TOCCHIEN' || c === 'WILDRIFT') return 'Tốc Chiến';
  if (c === 'ARENA_OF_VALOR' || c === 'LIENQUAN' || c === 'AOV' || c === 'LQM') return 'Liên Quân';
  if (c === 'FC_ONLINE' || c === 'FO4') return 'FC Online';
  if (c === 'CS2' || c === 'CS' || c === 'CSGO') return 'CS2';
  if (c === 'DOTA2' || c === 'DOTA') return 'Dota 2';
  if (c === 'OVERWATCH2' || c === 'OW2') return 'OW2';
  if (c === 'PUBGMOBILE' || c === 'PUBG_MOBILE' || c === 'PUBGM') return 'PUBG M';
  if (c === 'PUBG') return 'PUBG';
  if (c === 'FREEFIRE' || c === 'FREE_FIRE' || c === 'FF') return 'Free Fire';
  if (c === 'CODM') return 'CODM';
  if (c === 'DELTAFORCE' || c === 'DELTA_FORCE') return 'Delta Force';
  if (c === 'MARVELRIVALS' || c === 'MARVEL_RIVALS') return 'Marvel Rivals';
  if (c === 'POE2') return 'PoE 2';
  if (c === 'NARAKA') return 'Naraka';
  if (c === 'TRUYKICH2' || c === 'TK2') return 'Truy Kích 2';
  return code || 'LMHT';
};

// Màu sắc nhận diện từng tựa game trên badge avatar
export const getGameTagColor = (gameName: string) => {
  const g = gameName.toLowerCase();
  if (g.includes('lmht') || g.includes('lol')) {
    return 'text-sky-400 border-sky-500/40 bg-sky-950/80';
  }
  if (g.includes('valorant') || g.includes('val')) {
    return 'text-rose-400 border-rose-500/40 bg-rose-950/80';
  }
  if (g.includes('đtcl') || g.includes('tft')) {
    return 'text-purple-300 border-purple-500/40 bg-purple-950/80';
  }
  if (g.includes('tốc chiến') || g.includes('wild')) {
    return 'text-cyan-300 border-cyan-500/40 bg-cyan-950/80';
  }
  if (g.includes('liên quân')) {
    return 'text-amber-300 border-amber-500/40 bg-amber-950/80';
  }
  if (g.includes('cs2') || g.includes('cs')) {
    return 'text-orange-400 border-orange-500/40 bg-orange-950/80';
  }
  return 'text-zinc-300 border-white/20 bg-zinc-900/80';
};

// Chuyển đổi mã enum dịch vụ backend (RANK_BOOST, NET_WINS...) sang tiếng Việt thân thiện, rõ ràng
export function formatBoosterCardServiceBadge(raw: string): string {
  if (!raw) return 'Cày Thuê';
  const s = String(raw).toUpperCase().replace(/[-\s]/g, '_');
  const map: Record<string, string> = {
    RANK_BOOST: 'Cày Rank',
    RANK_BOOSTING: 'Cày Rank',
    PROMOTION: 'Lên Hạng',
    NET_WINS: 'Thắng Trận',
    PLACEMENTS: 'Phân Hạng',
    PLACEMENT: 'Phân Hạng',
    LEVELING: 'Cày Level',
    MASTERY: 'Thông Thạo',
    COACHING: 'Huấn Luyện',
    ONBET: 'Đấu Đỉnh Cao',
    DUO: 'Duo Cùng Booster',
    DUO_BOOST: 'Duo Booster',
    STAR_BOOST: 'Cày Sao',
    AOV_STAR: 'Cày Sao',
    MATCHES: 'Cày Số Trận',
    POINT_BOOST: 'Cày Điểm LP',
  };

  return map[s] || raw.replace(/_/g, ' ');
}

// Chuẩn hóa mã game để so sánh đồng nhất (LOL/LMHT, AOV/LIENQUAN, TFT/DTCL...)
const normalizeGameKey = (raw?: string): string => {
  const c = (raw || '').toUpperCase().trim().replace(/[\s-]+/g, '_');
  if (!c) return '';
  if (['LOL', 'LMHT', 'LEAGUE', 'LEAGUE_OF_LEGENDS'].includes(c)) return 'LOL';
  if (['VALMOBILE', 'VALORANT_MOBILE'].includes(c)) return 'VALMOBILE';
  if (['VALORANT', 'VAL'].includes(c)) return 'VALORANT';
  if (['AOV', 'LQM', 'LIENQUAN', 'ARENA_OF_VALOR', 'LIÊN_QUÂN'].includes(c)) return 'AOV';
  if (['TFT', 'DTCL', 'ĐTCL'].includes(c)) return 'TFT';
  if (['WILDRIFT', 'WILD_RIFT', 'WR', 'TOCCHIEN', 'TỐC_CHIẾN'].includes(c)) return 'WILDRIFT';
  if (['CS2', 'CS', 'CSGO'].includes(c)) return 'CS2';
  return c;
};

// Trích xuất CHỈ các tựa game mà Booster ĐÃ CẤU HÌNH & BẬT dịch vụ
// (Không hiển thị tựa game mới chỉ tick chọn trong Quản lý dịch vụ nhưng chưa tạo/bật dịch vụ nào)
export const getBoosterGameEntries = (booster: any): Array<{ code: string; label: string }> => {
  const seen = new Set<string>();
  const entries: Array<{ code: string; label: string }> = [];

  const pushGame = (rawCode?: string) => {
    if (!rawCode || !String(rawCode).trim()) return;
    const label = formatGameName(String(rawCode));
    const key = label.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      entries.push({ code: String(rawCode).trim(), label });
    }
  };

  const serviceSettings =
    booster.booster_info?.service_settings || booster.service_settings;
  const customServices = serviceSettings?.customServices || booster.customServices;
  const selectedGames: string[] = Array.isArray(serviceSettings?.selectedGames)
    ? serviceSettings.selectedGames
    : [];
  const selectedGameSet = new Set(selectedGames.map((g) => normalizeGameKey(g)).filter(Boolean));

  // Nguồn chuẩn duy nhất (đồng bộ 100% với bộ lọc Backend /api/boosters?game=...):
  // CHỈ hiển thị tựa game mà Booster đã cấu hình và đang BẬT ít nhất 1 dịch vụ (isActive !== false).
  // Không hiển thị các game mới chỉ tick chọn hoặc game mặc định khi chưa có dịch vụ hoạt động.
  if (Array.isArray(customServices) && customServices.length > 0) {
    customServices
      .filter((s: any) => {
        if (!s || s.isActive === false) return false;
        const slug = String(s.slug || s.serviceType || '').toLowerCase();
        if (['duo-boost', 'battle-pass', 'duo-stack-team'].includes(slug)) return false;
        const gCode = s.gameCode || s.game || 'LOL';
        if (selectedGameSet.size > 0 && !selectedGameSet.has(normalizeGameKey(gCode))) {
          return false;
        }
        return true;
      })
      .forEach((s: any) => pushGame(s.gameCode || s.game || 'LOL'));
  }

  return entries;
};

// Trích xuất tất cả tựa game đã cấu hình dịch vụ của Booster
export const getBoosterActiveGames = (booster: any): string[] => {
  return getBoosterGameEntries(booster).map((g) => g.label);
};

// Trích xuất tựa game chính của Booster
export const getPrimaryGame = (booster: any): string => {
  const entries = getBoosterGameEntries(booster);
  return entries[0]?.label || 'LMHT';
};

// Trích xuất danh sách dịch vụ cày mà booster cung cấp
export const getBoosterServices = (booster: any): string[] => {
  const list: string[] = [];

  const customServices = 
    booster.booster_info?.service_settings?.customServices ||
    booster.service_settings?.customServices ||
    booster.customServices;

  if (Array.isArray(customServices) && customServices.length > 0) {
    customServices.forEach((s: any) => {
      if (s && s.isActive !== false) {
        const title = s.name || s.serviceType || s.slug;
        if (title && !list.includes(title)) list.push(title);
      }
    });
  }

  if (list.length === 0) {
    const enabled = 
      booster.booster_info?.service_settings?.enabledServices ||
      booster.service_settings?.enabledServices ||
      booster.services ||
      booster.booster_info?.services;

    if (Array.isArray(enabled)) {
      enabled.forEach((s: string) => {
        if (s && !list.includes(s)) list.push(s);
      });
    }
  }

  if (list.length === 0) {
    return ['RANK_BOOST', 'PROMOTION', 'NET_WINS'];
  }

  return list;
};

// Định dạng rank hiển thị có kèm icon vương miện và màu sắc
export const getRankDisplay = (rankStr?: string) => {
  if (!rankStr || rankStr === 'N/A') {
    return {
      text: 'CHALLENGER',
      color: 'text-amber-300 border-amber-500/30 bg-amber-950/40 shadow-amber-500/10'
    };
  }

  const upper = rankStr.toUpperCase().replace(/_/g, ' ');

  if (upper.includes('RADIANT')) {
    return {
      text: 'RADIANT',
      color: 'text-amber-300 border-amber-500/40 bg-amber-950/40 shadow-amber-500/15'
    };
  }
  if (upper.includes('CHALLENGER') || upper.includes('THÁCH ĐẤU')) {
    return {
      text: upper,
      color: 'text-cyan-300 border-cyan-500/40 bg-cyan-950/40 shadow-cyan-500/15'
    };
  }
  if (upper.includes('GRANDMASTER') || upper.includes('ĐẠI CAO THỦ')) {
    return {
      text: upper,
      color: 'text-rose-300 border-rose-500/40 bg-rose-950/40 shadow-rose-500/15'
    };
  }
  if (upper.includes('MASTER') || upper.includes('CAO THỦ')) {
    return {
      text: upper,
      color: 'text-purple-300 border-purple-500/40 bg-purple-950/40 shadow-purple-500/15'
    };
  }
  if (upper.includes('DIAMOND') || upper.includes('KIM CƯƠNG')) {
    return {
      text: upper,
      color: 'text-blue-300 border-blue-500/40 bg-blue-950/40 shadow-blue-500/15'
    };
  }

  return {
    text: upper,
    color: 'text-emerald-300 border-emerald-500/30 bg-emerald-950/30 shadow-emerald-500/10'
  };
};

export default function BoosterCard({ booster, isBookmarked, onToggleBookmark }: BoosterCardProps) {
  const router = useRouter();
  const [isNavigating, setIsNavigating] = useState(false);
  const rawAvatar = booster.avatar || booster.profile?.avatar;
  const initialAvatar = rawAvatar && rawAvatar.trim() ? rawAvatar.trim() : '/default-avatar.png';
  const [currentAvatar, setCurrentAvatar] = useState(initialAvatar);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [isOnlineLive, setIsOnlineLive] = useState<boolean>(Boolean(booster.isOnline));

  useEffect(() => {
    setIsOnlineLive(Boolean(booster.isOnline));
    const targetId = String(booster._id || '').trim();
    if (!targetId) return;

    if (!socket.connected) {
      socket.connect();
    }

    const handleUserStatus = (payload: { userId?: string; status?: string }) => {
      if (!payload?.userId || String(payload.userId) !== targetId) return;
      setIsOnlineLive(payload.status === 'online');
    };

    const queryStatus = () => {
      socket.emit('check_online', targetId);
    };

    socket.on('user_status', handleUserStatus);
    socket.on('connect', queryStatus);
    queryStatus();

    return () => {
      socket.off('user_status', handleUserStatus);
      socket.off('connect', queryStatus);
    };
  }, [booster._id, booster.isOnline]);

  const handleAvatarError = () => {
    if (currentAvatar !== '/default-avatar.png') {
      setCurrentAvatar('/default-avatar.png');
    } else {
      setAvatarFailed(true);
    }
  };

  const profileUrl = `/b/${booster.username}`;

  // Dữ liệu đánh giá & hoàn thành
  const rating = typeof booster.rating === 'number' && booster.rating > 0 ? booster.rating : 5.0;
  const ratingCount = Number(
    booster.ratingCount ??
      booster.reviewsCount ??
      booster.booster_info?.rating_count ??
      booster.booster_info?.total_reviews ??
      0,
  );
  const completedOrders = booster.completedOrders || booster.booster_info?.completed_orders || 0;
  
  // Tỷ lệ thắng xác định theo seed cố định nếu chưa có field
  const deterministicSeed = (booster._id || booster.username || 'booster')
    .split('')
    .reduce((acc: number, c: string) => acc + c.charCodeAt(0), 0);
  const calculatedWinrate = 89 + (deterministicSeed % 10);
  const winrate = booster.winrate || booster.booster_info?.winrate || calculatedWinrate;

  // Rank & Danh sách tựa game chính thức (có logo từ /images/game-logos)
  const rawRankValue = (booster.games?.[0]?.ranks?.[0] && booster.games[0].ranks[0] !== 'N/A')
    ? booster.games[0].ranks[0]
    : (booster.booster_info?.highestRank || booster.booster_info?.currentRank || 'Challenger');
  const rawRank = String(rawRankValue).replace(/^(rank\s*việt\s*:\s*|rank\s*:\s*)/i, '').trim();
  const rankInfo = getRankDisplay(rawRank);
  const frameId = booster.cosmetics?.avatarFrame || booster.booster_info?.cosmetics?.avatarFrame;

  const gameEntries = getBoosterGameEntries(booster);
  const totalGamesCount = gameEntries.length;
  // Hiển thị tối đa 2 game + "+N" trên đúng 1 hàng cố định để mọi ô luôn thẳng hàng trên Windows / iOS / Mobile
  const MAX_VISIBLE_GAMES = 2;
  const displayedGames = gameEntries.slice(0, MAX_VISIBLE_GAMES);
  const hiddenGamesCount = Math.max(0, totalGamesCount - MAX_VISIBLE_GAMES);

  const isReady = booster.booster_info?.isReady !== false;
  const workingSchedule = getBoosterWorkingScheduleText(booster);

  const handleCardClick = (e: React.MouseEvent) => {
    e.preventDefault();
    setIsNavigating(true);
    router.push(profileUrl);
  };

  return (
    <div 
      onClick={handleCardClick}
      className="group relative h-full bg-[#0a0d16] hover:bg-[#0e1320] border border-white/[0.08] hover:border-cyan-500/40 rounded-3xl p-4 sm:p-5 flex flex-col justify-between transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_20px_50px_rgba(0,0,0,0.8),0_0_30px_rgba(6,182,212,0.12)] cursor-pointer overflow-hidden backdrop-blur-xl touch-manipulation"
    >
      {/* 1. Header Ambient Glow */}
      <div className="absolute top-0 left-0 right-0 h-32 bg-gradient-to-b from-cyan-600/10 via-blue-600/5 to-transparent pointer-events-none" />
      <div className="absolute -top-10 left-8 w-40 h-24 bg-cyan-500/12 blur-3xl pointer-events-none rounded-full" />

      <div className="relative z-10 flex flex-col gap-3">
        {/* 2. Top Bar: Trạng thái nhận đơn & Thả tim (cố định h-8) */}
        <div className="flex items-center justify-between h-8 gap-2">
          <div
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[10px] sm:text-[11px] font-bold whitespace-nowrap ${
              !isReady
                ? 'bg-zinc-800/80 border-zinc-700/80 text-zinc-400'
                : isOnlineLive
                  ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-400'
                  : 'bg-amber-500/10 border-amber-500/25 text-amber-300'
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                !isReady
                  ? 'bg-zinc-500'
                  : isOnlineLive
                    ? 'bg-emerald-400 animate-pulse'
                    : 'bg-amber-400'
              }`}
            />
            <span>
              {!isReady ? 'Tạm nghỉ' : isOnlineLive ? 'Đã sẵn sàng' : 'Chưa sẵn sàng'}
            </span>
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleBookmark(booster._id, e);
            }}
            className="w-8 h-8 rounded-full bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-zinc-400 hover:text-rose-400 transition-all hover:scale-110 active:scale-95 flex items-center justify-center shrink-0 cursor-pointer"
            title={isBookmarked ? 'Bỏ lưu Booster' : 'Lưu Booster'}
            aria-label={isBookmarked ? 'Bỏ lưu Booster' : 'Lưu Booster'}
          >
            <Heart className={`w-3.5 h-3.5 sm:w-4 sm:h-4 transition-colors ${isBookmarked ? 'fill-rose-500 text-rose-500' : 'text-zinc-400'}`} />
          </button>
        </div>

        {/* 3. Header ngang: Avatar (có Khung Avatar) bên trái + Tên & Username bên phải */}
        <div className="flex items-center gap-3 min-h-[56px] min-w-0">
          <BoosterAvatarFrame
            src={!avatarFailed ? currentAvatar : undefined}
            alt={booster.username}
            fallbackInitial={booster.username?.charAt(0)?.toUpperCase() || 'B'}
            frameId={frameId}
            shape="circle"
            sizeClass="w-14 h-14 group-hover:scale-105 transition-transform duration-300"
          >
            {isNavigating && (
              <div className="absolute inset-0 rounded-full bg-black/75 flex items-center justify-center z-20">
                <Loader2 className="w-5 h-5 text-cyan-400 animate-spin" />
              </div>
            )}
          </BoosterAvatarFrame>

          <div className="min-w-0 flex-1 text-left">
            <h3 className="text-sm sm:text-[15px] leading-5 font-extrabold text-white group-hover:text-cyan-400 transition-colors flex items-center gap-1.5 min-w-0">
              <span className="truncate">{booster.displayName || booster.username}</span>
              <UserBadge role="BOOSTER" size="sm" />
            </h3>
            <span className="text-xs leading-4 text-zinc-400 font-mono truncate block mt-0.5">
              @{booster.username}
            </span>
          </div>
        </div>

        {/* 4. Khối Tựa Game & Rank thống nhất (chiều cao đồng đều giữa các card) */}
        <div className="rounded-xl bg-zinc-950/60 border border-white/[0.06] px-2.5 py-2 space-y-2 min-h-[66px] flex flex-col justify-center">
          <div className="flex items-center justify-between gap-2 min-w-0">
            <div className="flex flex-nowrap items-center gap-1.5 min-w-0 flex-1 overflow-hidden">
              {displayedGames.length > 0 ? (
                <>
                  {displayedGames.map((g) => (
                    <span
                      key={g.label}
                      title={`Chuyên cày ${g.label}`}
                      className={`inline-flex items-center gap-1.5 pl-1 pr-2 py-0.5 rounded-full border text-[10px] leading-none font-black uppercase tracking-wide shadow-sm min-w-0 max-w-[116px] shrink ${getGameTagColor(g.label)}`}
                    >
                      <GameLogo game={g.code} size="2xs" className="rounded-full border-0 shrink-0" />
                      <span className="truncate">{g.label}</span>
                    </span>
                  ))}
                  {hiddenGamesCount > 0 && (
                    <span
                      title={gameEntries.slice(MAX_VISIBLE_GAMES).map((g) => g.label).join(', ')}
                      className="inline-flex items-center justify-center px-2 h-5 rounded-full bg-white/[0.06] border border-white/15 text-[10px] leading-none font-bold text-zinc-300 shrink-0 whitespace-nowrap"
                    >
                      +{hiddenGamesCount}
                    </span>
                  )}
                </>
              ) : (
                <span className="text-[11px] text-zinc-500 italic truncate">Chưa cấu hình dịch vụ</span>
              )}
            </div>
            <span className="text-[10.5px] font-semibold text-zinc-400 whitespace-nowrap shrink-0 tabular-nums">
              {totalGamesCount} game
            </span>
          </div>

          <div className="flex items-center justify-between gap-2 min-w-0">
            <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[10.5px] leading-none font-extrabold tracking-wide shadow-sm min-w-0 max-w-full ${rankInfo.color}`}>
              <Crown size={12} className="shrink-0" />
              <span className="truncate">{rankInfo.text}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Khối đáy cố định tọa độ thẳng hàng tuyệt đối giữa tất cả thẻ trong cùng hàng */}
      <div className="relative z-10 mt-3.5 pt-0 flex flex-col gap-2.5">
        {/* 6. Hộp 3 Cột Chỉ Số (Đánh giá, Đơn xong, Tỷ lệ thắng) — cố định h-[62px] */}
        <div className="grid grid-cols-3 items-center gap-1 h-[62px] px-2 rounded-2xl bg-zinc-950/70 border border-white/[0.07] text-center">
          <div className="min-w-0">
            <div className="flex items-center justify-center gap-1 text-sm sm:text-[15px] leading-5 font-black text-amber-400 tabular-nums">
              <Star className="w-3.5 h-3.5 fill-current shrink-0" />
              <span>{rating.toFixed(1)}</span>
            </div>
            <div className="text-[10px] leading-3.5 text-zinc-400 font-medium mt-1 truncate">
              {ratingCount > 0 ? `${ratingCount} đánh giá` : 'Đánh giá'}
            </div>
          </div>

          <div className="border-x border-white/[0.07] min-w-0 px-0.5">
            <div className="flex items-center justify-center gap-1 text-sm sm:text-[15px] leading-5 font-black text-cyan-400 tabular-nums">
              <Trophy className="w-3.5 h-3.5 shrink-0" />
              <span>{completedOrders}</span>
            </div>
            <div className="text-[10px] leading-3.5 text-zinc-400 font-medium mt-1 truncate">Đơn xong</div>
          </div>

          <div className="min-w-0">
            <div className="text-sm sm:text-[15px] leading-5 font-black text-emerald-400 font-mono tabular-nums">
              {winrate}%
            </div>
            <div className="text-[10px] leading-3.5 text-zinc-400 font-medium mt-1 truncate">Tỷ lệ thắng</div>
          </div>
        </div>

        {/* 7. Khung giờ làm việc — căn trái giống mẫu, cố định h-9 */}
        <div className="h-9 px-3 rounded-xl bg-white/[0.025] border border-white/[0.06] flex items-center gap-2 text-[11px] text-zinc-400 min-w-0">
          <Clock size={13} className="text-cyan-400 shrink-0" />
          <span className="truncate">{workingSchedule}</span>
        </div>

        {/* 8. Nút CTA xem dịch vụ & bảng giá — cố định h-10 */}
        <div className="pt-0.5">
          <div className="w-full h-10 px-4 rounded-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 hover:from-blue-500 hover:to-indigo-500 text-white text-xs font-extrabold transition-all shadow-lg shadow-indigo-600/25 group-hover:shadow-indigo-500/40 flex items-center justify-center gap-1.5 group-hover:scale-[1.01] whitespace-nowrap">
            {isNavigating ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <>
                <span>Xem dịch vụ & Bảng giá</span>
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform shrink-0" />
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
