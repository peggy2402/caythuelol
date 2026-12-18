'use client';

import React, { useState, useEffect } from 'react';
import { Gamepad2 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface GameLogoProps {
  game?: string;
  size?: '2xs' | 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_MAP: Record<'2xs' | 'xs' | 'sm' | 'md' | 'lg', { box: string; svg: string; pad: string }> = {
  '2xs': { box: 'w-4 h-4 rounded', svg: 'w-2.5 h-2.5', pad: 'p-0.5' },
  xs: { box: 'w-6 h-6 rounded-md', svg: 'w-4 h-4', pad: 'p-1' },
  sm: { box: 'w-8 h-8 rounded-lg', svg: 'w-5 h-5', pad: 'p-1' },
  md: { box: 'w-10 h-10 rounded-xl', svg: 'w-6 h-6', pad: 'p-1.5' },
  lg: { box: 'w-12 h-12 rounded-xl', svg: 'w-7 h-7', pad: 'p-1.5' },
};

export function normalizeGameLogoCode(game?: string): string {
  const g = (game || '').trim().toLowerCase().replace(/[\s_-]+/g, '');
  if (!g) return 'lol';
  if (g === 'lol' || g === 'lmht' || g.includes('leagueoflegends')) return 'lol';
  if (g === 'valmobile' || g.includes('valorantmobile')) return 'valmobile';
  if (g === 'valorant' || g === 'val') return 'valorant';
  if (g === 'aov' || g === 'lqm' || g.includes('lienquan') || g.includes('liênquân') || g.includes('arenaofvalor')) return 'aov';
  if (g === 'tft' || g === 'dtcl' || g.includes('đtcl') || g.includes('teamfighttactics')) return 'tft';
  if (g === 'wildrift' || g === 'wr' || g.includes('tocchien') || g.includes('tốcchiến')) return 'wildrift';
  if (g === 'cs2' || g === 'csgo' || g.includes('counterstrike')) return 'cs2';
  if (g === 'dota2' || g === 'dota') return 'dota2';
  if (g === 'overwatch2' || g === 'ow2' || g.includes('overwatch')) return 'overwatch2';
  if (g === 'pubgmobile' || g === 'pubgm') return 'pubgmobile';
  if (g === 'pubg') return 'pubg';
  if (g === 'freefire' || g === 'ff') return 'freefire';
  if (g === 'codm' || g.includes('callofduty')) return 'codm';
  if (g === 'deltaforce' || g === 'df') return 'deltaforce';
  if (g === 'marvelrivals' || g === 'mr') return 'marvelrivals';
  if (g === 'poe2' || g.includes('pathofexile')) return 'poe2';
  if (g === 'naraka') return 'naraka';
  if (g === 'truykich2' || g === 'tk2') return 'truykich2';
  return g;
}

// Nguồn chuẩn duy nhất (Single Source of Truth) cho toàn bộ logo 18 tựa game tại /images/game-logos/
// Mọi cập nhật logo ở đây sẽ tự động đồng bộ trên toàn bộ ứng dụng (thẻ Booster, bộ lọc, Quản lý dịch vụ, Đơn hàng...)
export const GAME_LOGO_MAP: Record<string, { src: string; alt: string; border: string; bg?: string; fit?: 'cover' | 'contain' }> = {
  lol: { src: '/images/game-logos/lol.png', alt: 'League of Legends (LMHT)', border: 'border-[#C89B3C]/45', bg: 'bg-[#0A1428]', fit: 'contain' },
  tft: { src: '/images/game-logos/tft.png', alt: 'Đấu Trường Chân Lý (TFT)', border: 'border-amber-400/35' },
  valorant: { src: '/images/game-logos/valorant.png', alt: 'VALORANT', border: 'border-[#FF4655]/45', bg: 'bg-[#111827]', fit: 'contain' },
  valmobile: { src: '/images/game-logos/valmobile.png', alt: 'VALORANT Mobile', border: 'border-[#FF4655]/45' },
  aov: { src: '/images/game-logos/aov.png', alt: 'Liên Quân Mobile', border: 'border-amber-500/35' },
  wildrift: { src: '/images/game-logos/wildrift.png', alt: 'LMHT: Tốc Chiến', border: 'border-sky-400/35' },
  cs2: { src: '/images/game-logos/cs2.png', alt: 'Counter-Strike 2', border: 'border-orange-400/40' },
  dota2: { src: '/images/game-logos/dota2.png', alt: 'Dota 2', border: 'border-[#E4432D]/45', bg: 'bg-[#0F0F12]' },
  overwatch2: { src: '/images/game-logos/overwatch2.svg', alt: 'Overwatch 2', border: 'border-[#F99E1A]/45', bg: 'bg-white', fit: 'contain' },
  pubgmobile: { src: '/images/game-logos/pubgmobile.png', alt: 'PUBG Mobile', border: 'border-amber-500/35' },
  pubg: { src: '/images/game-logos/pubg.jpg', alt: 'PUBG: BATTLEGROUNDS', border: 'border-amber-500/35' },
  freefire: { src: '/images/game-logos/freefire.png', alt: 'Free Fire', border: 'border-orange-500/35' },
  codm: { src: '/images/game-logos/codm.png', alt: 'Call of Duty: Mobile', border: 'border-yellow-500/35' },
  deltaforce: { src: '/images/game-logos/deltaforce.png', alt: 'Delta Force', border: 'border-emerald-500/35' },
  marvelrivals: { src: '/images/game-logos/marvelrivals.jpg', alt: 'Marvel Rivals', border: 'border-rose-500/35', bg: 'bg-white', fit: 'contain' },
  poe2: { src: '/images/game-logos/poe2.jpg', alt: 'Path of Exile 2', border: 'border-amber-600/35' },
  naraka: { src: '/images/game-logos/naraka.png', alt: 'NARAKA: BLADEPOINT', border: 'border-red-500/40' },
  truykich2: { src: '/images/game-logos/truykich2.jpg', alt: 'Truy Kích 2', border: 'border-cyan-500/35' },
};

export function getGameLogoMeta(game?: string) {
  return GAME_LOGO_MAP[normalizeGameLogoCode(game)];
}

export function GameLogo({ game, size = 'lg', className }: GameLogoProps) {
  const [imgError, setImgError] = useState(false);
  const code = normalizeGameLogoCode(game);
  const dim = SIZE_MAP[size];
  const logoMeta = GAME_LOGO_MAP[code];

  useEffect(() => {
    setImgError(false);
  }, [code]);

  if (logoMeta && !imgError) {
    return (
      <div
        title={logoMeta.alt}
        className={cn(
          dim.box,
          'overflow-hidden border shrink-0 shadow-inner flex items-center justify-center',
          logoMeta.bg || 'bg-zinc-950',
          logoMeta.border,
          className
        )}
      >
        <img
          src={logoMeta.src}
          alt={logoMeta.alt}
          onError={() => setImgError(true)}
          className={cn(
            'w-full h-full',
            logoMeta.fit === 'contain' ? `object-contain ${dim.pad}` : 'object-cover'
          )}
          draggable={false}
        />
      </div>
    );
  }

  return (
    <div
      className={cn(
        dim.box,
        'bg-zinc-950 border border-zinc-800 text-blue-400 flex items-center justify-center shrink-0',
        className
      )}
    >
      <Gamepad2 className={dim.svg} />
    </div>
  );
}

export default GameLogo;
