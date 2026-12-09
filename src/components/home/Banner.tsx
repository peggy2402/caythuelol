'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { X } from 'lucide-react';

interface BannerProps {
  className?: string;
}

export default function Banner({ className = '' }: BannerProps) {
  const [banner, setBanner] = useState<{
    active: boolean;
    imageUrl: string;
    mobileImageUrl?: string;
    link?: string;
  } | null>(null);
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => {
    const fetchConfig = async () => {
      try {
        const res = await fetch('/api/public/system-config');
        if (res.ok) {
          const data = await res.json();
          if (data.banner && data.banner.active && data.banner.imageUrl) {
            setBanner(data.banner);
          }
        }
      } catch {
        // Non-blocking
      }
    };

    fetchConfig();
  }, []);

  if (!banner || !banner.active || !banner.imageUrl || !isVisible) return null;

  const isExternal = Boolean(banner.link && /^https?:\/\//i.test(banner.link));

  const bannerFrame = (
    <div
      className={`group relative w-full h-24 sm:h-36 md:h-44 rounded-xl sm:rounded-2xl bg-zinc-900/90 border border-zinc-800/90 hover:border-cyan-500/40 overflow-hidden shadow-2xl shadow-black/40 transition-all ${className}`}
    >
      <picture className="block w-full h-full">
        {banner.mobileImageUrl && (
          <source media="(max-width: 639px)" srcSet={banner.mobileImageUrl} />
        )}
        <img
          src={banner.imageUrl}
          alt="LeoRank Banner"
          className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.015]"
        />
      </picture>
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-black/15" />
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setIsVisible(false);
        }}
        aria-label="Đóng banner"
        className="absolute top-1.5 right-1.5 sm:top-2.5 sm:right-2.5 z-10 p-1 sm:p-1.5 bg-black/45 hover:bg-black/80 backdrop-blur-md border border-white/15 rounded-full text-zinc-200 hover:text-white transition-colors cursor-pointer"
      >
        <X className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
      </button>
    </div>
  );

  if (!banner.link) return bannerFrame;

  if (isExternal) {
    return (
      <a href={banner.link} target="_blank" rel="noopener noreferrer" className="block">
        {bannerFrame}
      </a>
    );
  }

  return (
    <Link href={banner.link} className="block">
      {bannerFrame}
    </Link>
  );
}