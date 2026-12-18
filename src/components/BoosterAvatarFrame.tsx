'use client';

import React from 'react';
import { getAvatarFrame } from '@/lib/booster-cosmetics';

interface BoosterAvatarFrameProps {
  src?: string;
  alt: string;
  fallbackInitial?: string;
  frameId?: string;
  shape?: 'circle' | 'rounded';
  sizeClass?: string;
  innerClass?: string;
  children?: React.ReactNode;
}

export default function BoosterAvatarFrame({
  src,
  alt,
  fallbackInitial = 'B',
  frameId,
  shape = 'circle',
  sizeClass = 'w-16 h-16',
  innerClass = '',
  children,
}: BoosterAvatarFrameProps) {
  const frame = getAvatarFrame(frameId);
  const radiusClass = shape === 'circle' ? 'rounded-full' : 'rounded-2xl';
  const innerRadiusClass = shape === 'circle' ? 'rounded-full' : 'rounded-[14px]';

  return (
    <div className={`relative shrink-0 ${sizeClass}`}>
      <div
        className={`w-full h-full ${radiusClass} p-[2.5px] sm:p-[3px] ${frame.ringClass} ${frame.glowClass} transition-all duration-300`}
      >
        <div
          className={`w-full h-full bg-zinc-950 ${innerRadiusClass} overflow-hidden flex items-center justify-center ${innerClass}`}
        >
          {src ? (
            <img src={src} alt={alt} className="w-full h-full object-cover" />
          ) : (
            <span className="text-xl sm:text-2xl font-black text-amber-400 font-mono">
              {fallbackInitial}
            </span>
          )}
        </div>
      </div>
      {children}
    </div>
  );
}
