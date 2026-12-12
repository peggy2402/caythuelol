'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import {
  Award,
  User,
  Star,
  ExternalLink,
  Phone,
  Gamepad2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  Check,
} from 'lucide-react';
import { toast } from 'sonner';
import { getBoosterGameBadgeStyle, getGameMeta } from './orderHelpers';
import GameLogo from '@/components/GameLogo';
import ChampionOrAgentBadge from '@/components/orders/ChampionOrAgentBadge';

interface OrderBoosterCardProps {
  order: any;
  isBooster: boolean;
  isCustomer: boolean;
  boosterProfile: any;
  boosterGamesWithServices: Array<{
    gameCode: string;
    servers: string[];
    ranks?: string[];
    roles?: string[];
    champions?: string[];
    services: Array<{ slug: string; name: string }>;
  }>;
  collapsedGames: Record<string, boolean>;
  toggleGameCollapse: (gameCode: string) => void;
}

export default function OrderBoosterCard({
  order,
  isBooster,
  isCustomer,
  boosterProfile,
  boosterGamesWithServices,
  collapsedGames,
  toggleGameCollapse,
}: OrderBoosterCardProps) {
  if (isBooster) return null;

  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [activeGameIndex, setActiveGameIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const touchStartXRef = useRef<number | null>(null);

  const handleCopy = (text: string, label: string, fieldId: string) => {
    if (!text) return;
    navigator.clipboard?.writeText(text);
    setCopiedField(fieldId);
    toast.success(`Đã sao chép ${label}: ${text}`);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const totalGames = boosterGamesWithServices.length;
  const currentGame = boosterGamesWithServices[activeGameIndex] || boosterGamesWithServices[0];

  const handlePrevGame = () => {
    setActiveGameIndex((prev) => (prev > 0 ? prev - 1 : totalGames - 1));
  };

  const handleNextGame = () => {
    setActiveGameIndex((prev) => (prev < totalGames - 1 ? prev + 1 : 0));
  };

  // Tự động scroll ngang mỗi 3.5 giây khi không bị hover hoặc chạm
  useEffect(() => {
    if (totalGames <= 1 || isPaused) return;

    const timer = setInterval(() => {
      setActiveGameIndex((prev) => (prev < totalGames - 1 ? prev + 1 : 0));
    }, 3500);

    return () => clearInterval(timer);
  }, [totalGames, isPaused]);

  // Xử lý vuốt chạm (Touch Swipe) trên điện thoại
  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartXRef.current = e.touches[0].clientX;
    setIsPaused(true);
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartXRef.current === null) return;
    const touchEndX = e.changedTouches[0].clientX;
    const diff = touchEndX - touchStartXRef.current;
    touchStartXRef.current = null;

    if (diff > 45) {
      handlePrevGame(); // Vuốt phải: lùi lại game trước
    } else if (diff < -45) {
      handleNextGame(); // Vuốt trái: sang game kế tiếp
    }

    setTimeout(() => setIsPaused(false), 2500);
  };

  return (
    <div>
      <h3 className="text-sm font-bold text-zinc-400 uppercase mb-3 flex items-center gap-2">
        <Award className="w-4 h-4 text-blue-400" /> Thông tin Booster
      </h3>
      {order.boosterId ? (
        <div className="bg-zinc-950/95 p-3.5 sm:p-5 rounded-xl sm:rounded-2xl border border-zinc-800/90 space-y-3.5 sm:space-y-4 shadow-inner">
          {/* Header Booster: Avatar + Identity + Icon mở hồ sơ gọn góc phải */}
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <Link
                href={`/b/${order.boosterId.username}`}
                target="_blank"
                className="relative shrink-0 group"
                title="Xem trang cá nhân Booster"
              >
                <div className="w-12 h-12 rounded-2xl bg-zinc-800 overflow-hidden border border-zinc-700/80 group-hover:border-blue-500/60 flex items-center justify-center transition-colors">
                  {order.boosterId.profile?.avatar ? (
                    <img
                      src={order.boosterId.profile.avatar}
                      alt={order.boosterId.username}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <User className="w-6 h-6 text-zinc-500" />
                  )}
                </div>
                {order.boosterId.booster_info?.isReady !== undefined && (
                  <span
                    title={order.boosterId.booster_info.isReady ? 'Đang sẵn sàng' : 'Tạm nghỉ'}
                    className={`absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full ring-2 ring-zinc-950 ${
                      order.boosterId.booster_info.isReady ? 'bg-emerald-400' : 'bg-zinc-500'
                    }`}
                  />
                )}
              </Link>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 min-w-0">
                  <Link
                    href={`/b/${order.boosterId.username}`}
                    target="_blank"
                    className="font-extrabold text-white hover:text-blue-400 text-[15px] leading-tight truncate transition-colors"
                  >
                    {boosterProfile?.displayName || order.boosterId.username}
                  </Link>
                </div>

                <div className="flex items-center gap-2 mt-1 flex-wrap">
                  <span className="text-xs text-zinc-500 font-mono truncate">
                    @{order.boosterId.username}
                  </span>
                  {order.boosterId.booster_info?.isReady !== undefined && (
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full border leading-none ${
                        order.boosterId.booster_info.isReady
                          ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25'
                          : 'bg-zinc-800 text-zinc-400 border-zinc-700'
                      }`}
                    >
                      {order.boosterId.booster_info.isReady ? 'Sẵn sàng' : 'Tạm nghỉ'}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Nút icon mở trang hồ sơ Booster gọn đẹp */}
            <Link
              href={`/b/${order.boosterId.username}`}
              target="_blank"
              title="Xem hồ sơ Booster"
              aria-label="Xem hồ sơ Booster"
              className="w-9 h-9 rounded-xl bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 hover:text-blue-300 border border-blue-500/25 flex items-center justify-center shrink-0 transition-all active:scale-95 cursor-pointer"
            >
              <ExternalLink className="w-4 h-4" />
            </Link>
          </div>

          {/* Quick Stats Strip: Đánh giá • Đơn xong • In-game (không dùng dấu • rời dễ mồ côi khi xuống dòng) */}
          <div className="flex items-center flex-wrap gap-2 px-3 py-2 rounded-xl bg-zinc-900/75 border border-zinc-800/80 text-xs">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-500/10 border border-amber-500/20 text-amber-400 font-bold whitespace-nowrap">
              <Star className="w-3 h-3 fill-amber-400 shrink-0" />
              {Number(boosterProfile?.rating ?? order.boosterId.booster_info?.rating ?? 5).toFixed(1)}
            </span>
            <span className="px-2 py-0.5 rounded-md bg-zinc-950/80 border border-zinc-800 text-zinc-300 font-medium whitespace-nowrap">
              <strong className="text-white font-mono">
                {boosterProfile?.completedOrders ?? order.boosterId.booster_info?.completed_orders ?? 0}
              </strong>{' '}
              đơn xong
            </span>
            {order.boosterId.booster_info?.ingame_name && (
              <span className="px-2 py-0.5 rounded-md bg-cyan-500/10 border border-cyan-500/20 text-zinc-300 truncate max-w-full">
                IGN:{' '}
                <strong className="font-mono text-cyan-300">
                  {order.boosterId.booster_info.ingame_name}
                </strong>
              </span>
            )}
          </div>

          {(boosterProfile?.bio || order.boosterId.booster_info?.bio) && (
            <p className="text-xs text-zinc-300 leading-relaxed bg-zinc-900/60 p-3 rounded-xl border border-white/5">
              {boosterProfile?.bio || order.boosterId.booster_info?.bio}
            </p>
          )}

          {/* Thông tin liên hệ — Danh sách 1 cột gọn gàng, nút Copy luôn thẳng hàng không rớt dòng */}
          {(order.boosterId.email ||
            order.boosterId.profile?.discord_id ||
            order.boosterId.phoneNumber ||
            order.boosterId.profile?.facebook_url) && (
            <div className="space-y-2 pt-3 border-t border-zinc-800/80 text-xs">
              {order.boosterId.email && (
                <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-zinc-900/60 border border-zinc-800/80">
                  <div className="min-w-0 flex-1">
                    <span className="text-[10px] uppercase tracking-wider text-zinc-500 font-semibold block leading-none mb-1">
                      Email liên hệ
                    </span>
                    <span
                      className="text-zinc-200 font-mono text-xs block truncate"
                      title={order.boosterId.email}
                    >
                      {order.boosterId.email}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopy(order.boosterId.email, 'Email', 'email')}
                    className="p-2 rounded-lg bg-zinc-950/80 hover:bg-zinc-800 border border-zinc-800 text-zinc-400 hover:text-cyan-400 transition-colors shrink-0 cursor-pointer"
                    title="Sao chép Email"
                  >
                    {copiedField === 'email' ? (
                      <Check size={13} className="text-emerald-400" />
                    ) : (
                      <Copy size={13} />
                    )}
                  </button>
                </div>
              )}

              {order.boosterId.profile?.discord_id && (
                <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-zinc-900/60 border border-zinc-800/80">
                  <div className="min-w-0 flex-1">
                    <span className="text-[10px] uppercase tracking-wider text-zinc-500 font-semibold block leading-none mb-1">
                      Discord ID
                    </span>
                    <span
                      className="text-zinc-200 font-mono text-xs font-semibold block truncate"
                      title={order.boosterId.profile.discord_id}
                    >
                      {order.boosterId.profile.discord_id}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopy(order.boosterId.profile.discord_id, 'Discord ID', 'discord')}
                    className="p-2 rounded-lg bg-zinc-950/80 hover:bg-zinc-800 border border-zinc-800 text-zinc-400 hover:text-cyan-400 transition-colors shrink-0 cursor-pointer"
                    title="Sao chép Discord ID"
                  >
                    {copiedField === 'discord' ? (
                      <Check size={13} className="text-emerald-400" />
                    ) : (
                      <Copy size={13} />
                    )}
                  </button>
                </div>
              )}

              {order.boosterId.phoneNumber &&
                (() => {
                  const phone = String(order.boosterId.phoneNumber);
                  const cleanPhone = phone.replace(/[^\d+]/g, '');
                  return (
                    <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-zinc-900/60 border border-zinc-800/80">
                      <div className="min-w-0 flex-1">
                        <span className="text-[10px] uppercase tracking-wider text-zinc-500 font-semibold block leading-none mb-1">
                          Số điện thoại
                        </span>
                        <span className="text-emerald-400 font-mono font-bold text-xs block truncate">
                          {phone}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleCopy(phone, 'Số điện thoại', 'phone')}
                          className="p-2 rounded-lg bg-zinc-950/80 hover:bg-zinc-800 border border-zinc-800 text-zinc-400 hover:text-emerald-400 transition-colors cursor-pointer"
                          title="Sao chép số điện thoại"
                        >
                          {copiedField === 'phone' ? (
                            <Check size={13} className="text-emerald-400" />
                          ) : (
                            <Copy size={13} />
                          )}
                        </button>
                        <a
                          href={`tel:${cleanPhone}`}
                          target="_top"
                          title="Gọi điện cho Booster"
                          className="inline-flex items-center justify-center px-2.5 py-2 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 active:scale-95 border border-emerald-500/35 text-emerald-400 text-[11px] font-bold gap-1 transition-all cursor-pointer"
                        >
                          <Phone size={12} />
                          <span>Gọi</span>
                        </a>
                      </div>
                    </div>
                  );
                })()}

              {order.boosterId.profile?.facebook_url &&
                (() => {
                  const boosterName = boosterProfile?.displayName || order.boosterId.username || 'Booster';
                  return (
                    <a
                      href={order.boosterId.profile.facebook_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-blue-500/10 hover:bg-blue-500/15 border border-blue-500/25 text-blue-400 hover:text-blue-300 text-xs font-semibold transition-all group/fb cursor-pointer"
                      title={`Mở trang Facebook của ${boosterName}`}
                    >
                      <span className="truncate">Facebook: {boosterName}</span>
                      <ExternalLink className="w-3.5 h-3.5 shrink-0 group-hover/fb:translate-x-0.5 transition-transform" />
                    </a>
                  );
                })()}
            </div>
          )}

          {/* Hồ sơ Game & Dịch vụ cung cấp (Full-width Carousel + GameLogo chính thức) */}
          {boosterGamesWithServices.length > 0 && currentGame && (() => {
            const gameMeta = getGameMeta(currentGame.gameCode);
            const isValCard = (currentGame.gameCode || '').toUpperCase().includes('VAL');
            return (
              <div
                className="pt-3.5 border-t border-zinc-800/80 space-y-3"
                onMouseEnter={() => setIsPaused(true)}
                onMouseLeave={() => setIsPaused(false)}
              >
                {/* Header: Tiêu đề + Bộ đếm + Nút chuyển gọn ở góc phải (không ép hẹp card ở giữa) */}
                <div className="flex items-center justify-between gap-2">
                  <div className="text-xs text-zinc-400 font-bold flex items-center gap-1.5 uppercase tracking-wide min-w-0">
                    <Gamepad2 className="w-4 h-4 text-blue-400 shrink-0" />
                    <span className="truncate">Hồ sơ Game &amp; Dịch vụ cung cấp</span>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="text-[11px] text-zinc-500 font-mono font-semibold mr-0.5">
                      {activeGameIndex + 1}/{totalGames}
                    </span>
                    {totalGames > 1 && (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={handlePrevGame}
                          className="p-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 hover:border-zinc-700 text-zinc-300 hover:text-white active:scale-95 transition-all cursor-pointer"
                          aria-label="Game trước"
                          title="Tựa game trước đó"
                        >
                          <ChevronLeft className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={handleNextGame}
                          className="p-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 hover:border-zinc-700 text-zinc-300 hover:text-white active:scale-95 transition-all cursor-pointer"
                          aria-label="Game sau"
                          title="Tựa game kế tiếp"
                        >
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Full-Width Game Card */}
                <div
                  onTouchStart={handleTouchStart}
                  onTouchEnd={handleTouchEnd}
                  className="w-full rounded-2xl bg-gradient-to-br from-zinc-900/95 via-zinc-900/70 to-zinc-950 border border-zinc-800/90 p-3 sm:p-4 shadow-xl transition-all select-none space-y-3"
                >
                  {/* Top Bar: GameLogo + Tên Game + Server + Số dịch vụ */}
                  <div className="flex items-center justify-between gap-2 pb-3 border-b border-zinc-800/80">
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <GameLogo game={currentGame.gameCode} size="sm" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="font-extrabold text-white text-xs sm:text-sm truncate">
                            <span className="sm:hidden">{gameMeta.shortName || currentGame.gameCode}</span>
                            <span className="hidden sm:inline">{gameMeta.name || currentGame.gameCode}</span>
                          </span>
                          <span
                            className={`hidden sm:inline-block px-1.5 py-0.5 rounded text-[10px] font-black tracking-wide border shrink-0 ${getBoosterGameBadgeStyle(
                              currentGame.gameCode
                            )}`}
                          >
                            {currentGame.gameCode}
                          </span>
                        </div>
                        <div className="text-[11px] text-zinc-400 mt-0.5 flex items-center gap-1.5 min-w-0">
                          <span className="text-zinc-500 shrink-0">Server:</span>
                          <span
                            className="font-mono font-semibold text-zinc-200 bg-zinc-950 px-1.5 py-0.5 rounded border border-zinc-800 leading-none min-w-0 truncate"
                            title={currentGame.servers.join(', ')}
                          >
                            {currentGame.servers.join(', ')}
                          </span>
                        </div>
                      </div>
                    </div>

                    <span className="text-[11px] font-bold text-blue-400 bg-blue-500/10 px-2 py-1 rounded-lg border border-blue-500/20 shrink-0 whitespace-nowrap">
                      {currentGame.services.length} dịch vụ
                    </span>
                  </div>

                  {/* Rank nhận cày nếu có */}
                  {Array.isArray(currentGame.ranks) && currentGame.ranks.length > 0 && (
                    <div className="text-xs text-zinc-400 flex items-center gap-1.5 flex-wrap">
                      <span className="text-zinc-500 font-medium">Rank nhận cày:</span>
                      <strong className="text-zinc-200 font-semibold bg-zinc-950/80 px-2 py-0.5 rounded-md border border-zinc-800">
                        {currentGame.ranks.join(', ')}
                      </strong>
                    </div>
                  )}

                  {/* Danh sách dịch vụ cụ thể của game */}
                  <div className="space-y-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 block">
                      Các dịch vụ cung cấp
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {currentGame.services.map((svc) => (
                        <span
                          key={svc.slug}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-zinc-950/90 border border-zinc-800 text-zinc-200 hover:text-white hover:border-blue-500/40 text-xs font-semibold shadow-sm transition-all"
                        >
                          <span className="w-1.5 h-1.5 rounded-full bg-blue-400 shrink-0" />
                          <span className="leading-snug">{svc.name}</span>
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Vị trí / Tướng tủ (hoặc Đặc vụ tủ) kèm ảnh */}
                  {Boolean(
                    (currentGame.roles && currentGame.roles.length > 0) ||
                      (currentGame.champions && currentGame.champions.length > 0)
                  ) && (
                    <div className="pt-2.5 border-t border-zinc-800/70 space-y-2 text-xs">
                      {currentGame.roles && currentGame.roles.length > 0 && (
                        <div className="flex items-center gap-1.5 flex-wrap text-zinc-400">
                          <span className="text-zinc-500">{isValCard ? 'Vai trò:' : 'Vị trí:'}</span>
                          <strong className="text-zinc-200 font-semibold">
                            {currentGame.roles.join(', ')}
                          </strong>
                        </div>
                      )}
                      {currentGame.champions && currentGame.champions.length > 0 && (
                        <div className="space-y-1.5">
                          <span className="text-[11px] text-zinc-500 block">
                            {isValCard ? 'Đặc vụ sở trường:' : 'Tướng tủ:'}
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {currentGame.champions.slice(0, 6).map((champ) => (
                              <ChampionOrAgentBadge
                                key={champ}
                                name={champ}
                                gameCode={currentGame.gameCode}
                                size="sm"
                              />
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Pagination Dots */}
                {totalGames > 1 && (
                  <div className="flex items-center justify-center gap-1.5 pt-0.5 flex-wrap">
                    {boosterGamesWithServices.map((g, idx) => (
                      <button
                        key={g.gameCode}
                        type="button"
                        onClick={() => {
                          setActiveGameIndex(idx);
                          setIsPaused(true);
                          setTimeout(() => setIsPaused(false), 4000);
                        }}
                        className={`transition-all rounded-full cursor-pointer ${
                          idx === activeGameIndex
                            ? 'w-6 h-1.5 bg-blue-500 shadow-sm shadow-blue-500/50'
                            : 'w-1.5 h-1.5 bg-zinc-700 hover:bg-zinc-500'
                        }`}
                        title={`Chuyển sang ${g.gameCode}`}
                      />
                    ))}
                  </div>
                )}
              </div>
            );
          })()}
        </div>
      ) : (
        <div className="bg-zinc-950 p-4 rounded-xl border border-amber-500/20 text-xs text-amber-300 flex items-center gap-2.5">
          <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping shrink-0" />
          <span className="font-medium">
            Booster: <strong className="text-amber-200">Đang tìm kiếm...</strong> (Đơn hàng đang chờ tuyển
            thủ tiếp nhận trên sàn)
          </span>
        </div>
      )}
    </div>
  );
}
