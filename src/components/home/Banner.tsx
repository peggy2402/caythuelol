'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import { X, ChevronLeft, ChevronRight } from 'lucide-react';
import { BannerSlideItem, getActiveBannerSlides } from '@/lib/bannerConfig';

interface BannerProps {
  className?: string;
}

const AUTO_SLIDE_INTERVAL_MS = 5000;

export default function Banner({ className = '' }: BannerProps) {
  const [slides, setSlides] = useState<BannerSlideItem[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isVisible, setIsVisible] = useState(true);
  const touchStartX = useRef<number | null>(null);

  useEffect(() => {
    const fetchConfig = async () => {
      try {
        const res = await fetch('/api/public/system-config');
        if (res.ok) {
          const data = await res.json();
          const validSlides = getActiveBannerSlides(data.banner);
          if (validSlides.length > 0) {
            setSlides(validSlides);
            setActiveIndex(0);
          }
        }
      } catch {
        // Non-blocking
      }
    };

    fetchConfig();
  }, []);

  const hasMultiple = slides.length > 1;

  const goNext = useCallback(() => {
    setActiveIndex((prev) => (slides.length > 0 ? (prev + 1) % slides.length : 0));
  }, [slides.length]);

  const goPrev = useCallback(() => {
    setActiveIndex((prev) =>
      slides.length > 0 ? (prev - 1 + slides.length) % slides.length : 0
    );
  }, [slides.length]);

  // Tự động chuyển slide mỗi 5 giây khi có từ 2 banner trở lên
  useEffect(() => {
    if (!hasMultiple || isPaused || !isVisible) return;
    const timer = setInterval(goNext, AUTO_SLIDE_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [hasMultiple, isPaused, isVisible, goNext]);

  if (slides.length === 0 || !isVisible) return null;

  const safeIndex = activeIndex % slides.length;
  const currentSlide = slides[safeIndex];
  const isExternal = Boolean(currentSlide.link && /^https?:\/\//i.test(currentSlide.link));

  const handleTouchStart = (e: React.TouchEvent) => {
    if (!hasMultiple) return;
    setIsPaused(true);
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!hasMultiple || touchStartX.current === null) {
      setIsPaused(false);
      return;
    }
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const deltaX = endX - touchStartX.current;
    touchStartX.current = null;
    setIsPaused(false);

    if (Math.abs(deltaX) >= 40) {
      if (deltaX < 0) goNext();
      else goPrev();
    }
  };

  const renderSlideMedia = (slide: BannerSlideItem, idx: number) => (
    <picture className="block w-full h-full">
      {slide.mobileImageUrl && (
        <source media="(max-width: 639px)" srcSet={slide.mobileImageUrl} />
      )}
      <img
        src={slide.imageUrl}
        alt={`LeoRank Banner ${idx + 1}`}
        className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.015]"
        draggable={false}
      />
    </picture>
  );

  const bannerFrame = (
    <div
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className={`group relative w-full h-24 sm:h-36 md:h-44 rounded-xl sm:rounded-2xl bg-zinc-900/90 border border-zinc-800/90 hover:border-cyan-500/40 overflow-hidden shadow-2xl shadow-black/40 transition-all select-none ${className}`}
    >
      {/* Stack các slide với hiệu ứng chuyển mượt (crossfade GPU) */}
      <div className="relative w-full h-full">
        {slides.map((slide, idx) => {
          const isActive = idx === safeIndex;
          return (
            <div
              key={`${slide.imageUrl}-${idx}`}
              aria-hidden={!isActive}
              className={`absolute inset-0 transition-opacity duration-500 ease-out transform-gpu ${
                isActive ? 'opacity-100 z-[1]' : 'opacity-0 z-0 pointer-events-none'
              }`}
            >
              {renderSlideMedia(slide, idx)}
            </div>
          );
        })}
      </div>

      <div className="pointer-events-none absolute inset-0 z-[2] bg-gradient-to-t from-black/40 via-transparent to-black/15" />

      {/* Nút điều hướng trái / phải khi có nhiều banner */}
      {hasMultiple && (
        <>
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              goPrev();
            }}
            aria-label="Banner trước"
            className="absolute left-2 sm:left-3 top-1/2 -translate-y-1/2 z-20 w-7 h-7 sm:w-9 sm:h-9 rounded-full bg-black/55 hover:bg-black/80 backdrop-blur-md border border-white/15 text-zinc-100 flex items-center justify-center transition-all opacity-90 sm:opacity-0 sm:group-hover:opacity-100 cursor-pointer touch-manipulation"
          >
            <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              goNext();
            }}
            aria-label="Banner tiếp theo"
            className="absolute right-2 sm:right-3 top-1/2 -translate-y-1/2 z-20 w-7 h-7 sm:w-9 sm:h-9 rounded-full bg-black/55 hover:bg-black/80 backdrop-blur-md border border-white/15 text-zinc-100 flex items-center justify-center transition-all opacity-90 sm:opacity-0 sm:group-hover:opacity-100 cursor-pointer touch-manipulation"
          >
            <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>

          {/* Chấm chỉ báo vị trí slide */}
          <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5 px-2 py-1 rounded-full bg-black/45 backdrop-blur-md border border-white/10">
            {slides.map((_, idx) => {
              const isDotActive = idx === safeIndex;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setActiveIndex(idx);
                  }}
                  aria-label={`Chuyển tới banner ${idx + 1}`}
                  className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer touch-manipulation ${
                    isDotActive
                      ? 'w-5 bg-cyan-400'
                      : 'w-1.5 bg-white/45 hover:bg-white/80'
                  }`}
                />
              );
            })}
          </div>
        </>
      )}

      {/* Nút đóng Banner */}
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setIsVisible(false);
        }}
        aria-label="Đóng banner"
        className="absolute top-1.5 right-1.5 sm:top-2.5 sm:right-2.5 z-20 p-1 sm:p-1.5 bg-black/45 hover:bg-black/80 backdrop-blur-md border border-white/15 rounded-full text-zinc-200 hover:text-white transition-colors cursor-pointer touch-manipulation"
      >
        <X className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
      </button>
    </div>
  );

  if (!currentSlide.link) return bannerFrame;

  if (isExternal) {
    return (
      <a href={currentSlide.link} target="_blank" rel="noopener noreferrer" className="block">
        {bannerFrame}
      </a>
    );
  }

  return (
    <Link href={currentSlide.link} className="block">
      {bannerFrame}
    </Link>
  );
}
