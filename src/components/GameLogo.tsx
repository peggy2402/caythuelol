'use client';

import React, { useState } from 'react';
import { Gamepad2 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface GameLogoProps {
  game?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_MAP: Record<'xs' | 'sm' | 'md' | 'lg', { box: string; svg: string }> = {
  xs: { box: 'w-6 h-6 rounded-md', svg: 'w-4 h-4' },
  sm: { box: 'w-8 h-8 rounded-lg', svg: 'w-5 h-5' },
  md: { box: 'w-10 h-10 rounded-xl', svg: 'w-6 h-6' },
  lg: { box: 'w-12 h-12 rounded-xl', svg: 'w-7 h-7' },
};

function normalizeGameCode(game?: string): string {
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

const IMAGE_LOGO_MAP: Record<string, { src: string; alt: string; border: string }> = {
  aov: { src: '/images/game-logos/aov.png', alt: 'Liên Quân Mobile', border: 'border-amber-500/35' },
  tft: { src: '/images/game-logos/tft.png', alt: 'Đấu Trường Chân Lý (TFT)', border: 'border-amber-400/35' },
  wildrift: { src: '/images/game-logos/wildrift.png', alt: 'LMHT: Tốc Chiến', border: 'border-sky-400/35' },
  pubgmobile: { src: '/images/game-logos/pubgmobile.png', alt: 'PUBG Mobile', border: 'border-amber-500/35' },
  freefire: { src: '/images/game-logos/freefire.png', alt: 'Free Fire', border: 'border-orange-500/35' },
  codm: { src: '/images/game-logos/codm.png', alt: 'Call of Duty: Mobile', border: 'border-yellow-500/35' },
  deltaforce: { src: '/images/game-logos/deltaforce.png', alt: 'Delta Force', border: 'border-emerald-500/35' },
  pubg: { src: '/images/games/pubg-card.jpg', alt: 'PUBG: BATTLEGROUNDS', border: 'border-amber-500/30' },
  marvelrivals: { src: '/images/games/marvelrivals-card.jpg', alt: 'Marvel Rivals', border: 'border-rose-500/30' },
  poe2: { src: '/images/games/poe2-card.jpg', alt: 'Path of Exile 2', border: 'border-amber-600/30' },
  naraka: { src: '/images/games/naraka-card.jpg', alt: 'NARAKA: BLADEPOINT', border: 'border-red-500/30' },
  truykich2: { src: '/images/games/truykich2-card.jpg', alt: 'Truy Kích 2', border: 'border-cyan-500/30' },
};

export default function GameLogo({ game, size = 'lg', className }: GameLogoProps) {
  const [imgError, setImgError] = useState(false);
  const code = normalizeGameCode(game);
  const dim = SIZE_MAP[size];

  // 1. League of Legends (Official modern golden L emblem)
  if (code === 'lol') {
    return (
      <div
        title="League of Legends (LMHT)"
        className={cn(
          dim.box,
          'bg-gradient-to-br from-[#0A1428] via-[#0F1E3A] to-[#091428] border border-[#C89B3C]/45 flex items-center justify-center shrink-0 shadow-inner',
          className
        )}
      >
        <svg className={dim.svg} viewBox="0 0 24 24" aria-hidden="true">
          <defs>
            <linearGradient id="lol-gold-grad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#F0E6D2" />
              <stop offset="50%" stopColor="#C89B3C" />
              <stop offset="100%" stopColor="#8C6220" />
            </linearGradient>
          </defs>
          <path
            fill="url(#lol-gold-grad)"
            d="m1.912 0 1.212 2.474v19.053L1.912 24h14.73l1.337-4.682H8.33V0ZM12 1.516c-.913 0-1.798.112-2.648.312v1.74a9.738 9.738 0 0 1 2.648-.368c5.267 0 9.536 4.184 9.536 9.348a9.203 9.203 0 0 1-2.3 6.086l-.273.954-.602 2.112c2.952-1.993 4.89-5.335 4.89-9.122C23.25 6.468 18.213 1.516 12 1.516Zm0 2.673c-.924 0-1.814.148-2.648.414v13.713h8.817a8.246 8.246 0 0 0 2.36-5.768c0-4.617-3.818-8.359-8.529-8.359zM2.104 7.312A10.858 10.858 0 0 0 .75 12.576c0 1.906.492 3.7 1.355 5.266z"
          />
        </svg>
      </div>
    );
  }

  // 2. VALORANT & VALORANT Mobile (Official Riot VALORANT V emblem)
  if (code === 'valorant' || code === 'valmobile') {
    return (
      <div
        title={code === 'valmobile' ? 'VALORANT Mobile' : 'VALORANT'}
        className={cn(
          dim.box,
          'bg-gradient-to-br from-[#1C1219] via-[#151821] to-[#0F1219] border border-[#FF4655]/45 flex items-center justify-center shrink-0 shadow-inner',
          className
        )}
      >
        <svg className={dim.svg} viewBox="0 0 24 24" fill="#FF4655" aria-hidden="true">
          <path d="M14.5 14h4.5l2-2V6l-6.5 8ZM9 19h5L3 6v6l6 7Z" />
        </svg>
      </div>
    );
  }

  // 3. Dota 2 (Official crimson river emblem)
  if (code === 'dota2') {
    return (
      <div
        title="Dota 2"
        className={cn(
          dim.box,
          'bg-gradient-to-br from-[#231010] to-[#120A0A] border border-[#E4432D]/45 flex items-center justify-center shrink-0 shadow-inner',
          className
        )}
      >
        <svg className={dim.svg} viewBox="0 0 24 24" fill="#E4432D" aria-hidden="true">
          <path d="M3.5 3.5h17v17h-17v-17Zm3.1 2.6v3.2l8.1 8.1h3.2v-3.2L9.8 6.1H6.6Zm10.8 0h-3.1l3.1 3.1V6.1ZM6.6 14.3v3.1h3.1l-3.1-3.1Z" />
        </svg>
      </div>
    );
  }

  // 4. Counter-Strike 2 (Official CS2 orange/amber badge)
  if (code === 'cs2') {
    return (
      <div
        title="Counter-Strike 2"
        className={cn(
          dim.box,
          'bg-gradient-to-br from-[#F97316] to-[#C2410C] border border-orange-300/40 flex items-center justify-center shrink-0 shadow-inner',
          className
        )}
      >
        <span className="font-black text-white tracking-tighter text-sm leading-none select-none">
          CS2
        </span>
      </div>
    );
  }

  // 5. Overwatch 2 (Official Overwatch emblem)
  if (code === 'overwatch2') {
    return (
      <div
        title="Overwatch 2"
        className={cn(
          dim.box,
          'bg-gradient-to-br from-[#1C212E] to-[#111520] border border-[#F99E1A]/45 flex items-center justify-center shrink-0 shadow-inner',
          className
        )}
      >
        <svg className={dim.svg} viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="#F99E1A"
            d="M12 2a10 10 0 0 1 7.07 2.93l-2.12 2.12A7 7 0 0 0 7.05 7.05L4.93 4.93A10 10 0 0 1 12 2Z"
          />
          <path
            fill="#FFFFFF"
            d="M19.86 5.95A10 10 0 1 1 4.14 5.95l2.14 2.14a7 7 0 1 0 11.44 0l2.14-2.14ZM11.3 8.2v6.6l-3.2 2.7 1.1 1.1L12 16l2.8 2.6 1.1-1.1-3.2-2.7V8.2h-1.4Z"
          />
        </svg>
      </div>
    );
  }

  // 6. Official App Store / Game Icon images (Liên Quân Mobile, TFT, Tốc Chiến, PUBG Mobile, Free Fire, CODM, Delta Force...)
  const imageMeta = IMAGE_LOGO_MAP[code];
  if (imageMeta && !imgError) {
    return (
      <div
        title={imageMeta.alt}
        className={cn(
          dim.box,
          'overflow-hidden border bg-zinc-950 shrink-0 shadow-inner',
          imageMeta.border,
          className
        )}
      >
        <img
          src={imageMeta.src}
          alt={imageMeta.alt}
          onError={() => setImgError(true)}
          className="w-full h-full object-cover"
          draggable={false}
        />
      </div>
    );
  }

  // Fallback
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
