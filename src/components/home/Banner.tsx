'use client';

import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { X, ChevronLeft, ChevronRight } from 'lucide-react';
import {
  BannerSlideItem,
  getActiveBannerSlides,
  normalizeRoutePath,
} from '@/lib/bannerConfig';

interface BannerProps {
  className?: string;
}

const AUTO_SLIDE_INTERVAL_MS = 5000;
const SLIDE_DURATION_MS = 500;

function computeAdaptiveHeight(containerWidth: number, aspectRatio?: number): number | undefined {
  if (!containerWidth || !aspectRatio || !Number.isFinite(aspectRatio) || aspectRatio <= 0) {
    return undefined;
  }

  const rawHeight = containerWidth / aspectRatio;

  if (containerWidth < 640) {
    return Math.round(Math.min(280, Math.max(88, rawHeight)));
  }
  if (containerWidth < 1024) {
    return Math.round(Math.min(360, Math.max(120, rawHeight)));
  }
  return Math.round(Math.min(440, Math.max(140, rawHeight)));
}

export default function Banner({ className = '' }: BannerProps) {
  const pathname = usePathname();
  const [rawBannerConfig, setRawBannerConfig] = useState<any>(null);
  const [slides, setSlides] = useState<BannerSlideItem[]>([]);
  /**
   * Khi có >= 2 banner, sử dụng dải trượt vòng lặp vô tận:
   * [clone(last), slide_0, slide_1, ..., slide_{n-1}, clone(first)]
   * => Luôn trượt mượt theo đúng 1 chiều duy nhất, hết banner cuối lại trượt tiếp sang banner đầu mà không giật ngược.
   */
  const [trackIndex, setTrackIndex] = useState(0);
  const [isTransitionEnabled, setIsTransitionEnabled] = useState(true);
  const [isPaused, setIsPaused] = useState(false);
  const [isTabHidden, setIsTabHidden] = useState(false);
  const [isVisible, setIsVisible] = useState(true);

  const containerRef = useRef<HTMLDivElement>(null);
  const imgRefs = useRef<(HTMLImageElement | null)[]>([]);
  const isAnimatingRef = useRef(false);
  const resetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [containerWidth, setContainerWidth] = useState(0);
  const [slideRatios, setSlideRatios] = useState<Record<number, number>>({});

  // Hỗ trợ kéo/vuốt ngang trực tiếp trên iOS & Mobile
  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);
  const isHorizontalSwipe = useRef(false);
  const didSwipeRecently = useRef(false);
  const [dragOffsetPx, setDragOffsetPx] = useState(0);

  const hasMultiple = slides.length > 1;

  // Dải hiển thị có thêm slide clone ở 2 đầu khi có >= 2 banner
  const trackSlides = useMemo(() => {
    if (!hasMultiple) {
      return slides.map((slide, idx) => ({ slide, realIdx: idx, key: `single-${idx}` }));
    }
    const lastIdx = slides.length - 1;
    return [
      { slide: slides[lastIdx], realIdx: lastIdx, key: `clone-head-${lastIdx}` },
      ...slides.map((slide, idx) => ({ slide, realIdx: idx, key: `real-${idx}` })),
      { slide: slides[0], realIdx: 0, key: `clone-tail-0` },
    ];
  }, [slides, hasMultiple]);

  useEffect(() => {
    let active = true;
    const fetchConfig = async () => {
      try {
        const res = await fetch('/api/public/system-config');
        if (res.ok && active) {
          const data = await res.json();
          setRawBannerConfig(data.banner || null);
        }
      } catch {
        // Non-blocking
      }
    };

    fetchConfig();
    return () => {
      active = false;
    };
  }, []);

  // Lọc danh sách slide khớp đúng trang đang truy cập (để trống = mặc định hiển thị ở Trang chủ '/')
  useEffect(() => {
    if (!rawBannerConfig) {
      setSlides([]);
      return;
    }
    const validSlides = getActiveBannerSlides(rawBannerConfig, pathname);
    setSlides(validSlides);
    setIsTransitionEnabled(false);
    setTrackIndex(validSlides.length > 1 ? 1 : 0);
    setSlideRatios({});
    requestAnimationFrame(() => {
      requestAnimationFrame(() => setIsTransitionEnabled(true));
    });
  }, [rawBannerConfig, pathname]);

  // Tạm dừng auto-slide khi người dùng chuyển sang tab trình duyệt khác
  useEffect(() => {
    const handleVisibility = () => setIsTabHidden(document.hidden);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, []);

  const recordImageRatio = useCallback((realIdx: number, img: HTMLImageElement | null) => {
    if (!img || !img.naturalWidth || !img.naturalHeight) return;
    const ratio = img.naturalWidth / img.naturalHeight;
    if (!Number.isFinite(ratio) || ratio <= 0) return;

    setSlideRatios((prev) => {
      if (prev[realIdx] && Math.abs(prev[realIdx] - ratio) < 0.01) return prev;
      return { ...prev, [realIdx]: ratio };
    });
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const syncSize = () => {
      const width = el.getBoundingClientRect().width;
      if (width > 0) setContainerWidth(width);
      trackSlides.forEach((item, tIdx) => {
        const img = imgRefs.current[tIdx];
        if (img && img.complete) recordImageRatio(item.realIdx, img);
      });
    };

    syncSize();

    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(syncSize);
      ro.observe(el);
      return () => ro.disconnect();
    }

    window.addEventListener('resize', syncSize);
    return () => window.removeEventListener('resize', syncSize);
  }, [trackSlides, isVisible, recordImageRatio]);

  // Reset vị trí không tạo hiệu ứng khi vừa trượt tới slide clone đầu/cuối
  const finalizeLoopIfNeeded = useCallback(
    (currentTrackIdx: number) => {
      isAnimatingRef.current = false;
      if (resetTimerRef.current) {
        clearTimeout(resetTimerRef.current);
        resetTimerRef.current = null;
      }
      if (!hasMultiple) return;

      const totalReal = slides.length;
      if (currentTrackIdx === totalReal + 1) {
        // Vừa trượt mượt từ banner cuối sang clone(banner đầu) -> đặt âm thầm về banner đầu thật (index 1)
        setIsTransitionEnabled(false);
        setTrackIndex(1);
        requestAnimationFrame(() => {
          requestAnimationFrame(() => setIsTransitionEnabled(true));
        });
      } else if (currentTrackIdx === 0) {
        // Vừa trượt ngược từ banner đầu sang clone(banner cuối) -> đặt âm thầm về banner cuối thật (index N)
        setIsTransitionEnabled(false);
        setTrackIndex(totalReal);
        requestAnimationFrame(() => {
          requestAnimationFrame(() => setIsTransitionEnabled(true));
        });
      }
    },
    [hasMultiple, slides.length]
  );

  const scheduleFallbackFinalize = useCallback(
    (nextTrackIdx: number) => {
      if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
      resetTimerRef.current = setTimeout(() => {
        finalizeLoopIfNeeded(nextTrackIdx);
      }, SLIDE_DURATION_MS + 60);
    },
    [finalizeLoopIfNeeded]
  );

  useEffect(() => {
    return () => {
      if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
    };
  }, []);

  const goNext = useCallback(() => {
    if (!hasMultiple || isAnimatingRef.current) return;
    isAnimatingRef.current = true;
    setIsTransitionEnabled(true);
    setTrackIndex((prev) => {
      const maxIdx = slides.length + 1;
      const next = Math.min(maxIdx, prev + 1);
      scheduleFallbackFinalize(next);
      return next;
    });
  }, [hasMultiple, slides.length, scheduleFallbackFinalize]);

  const goPrev = useCallback(() => {
    if (!hasMultiple || isAnimatingRef.current) return;
    isAnimatingRef.current = true;
    setIsTransitionEnabled(true);
    setTrackIndex((prev) => {
      const next = Math.max(0, prev - 1);
      scheduleFallbackFinalize(next);
      return next;
    });
  }, [hasMultiple, scheduleFallbackFinalize]);

  const goToRealIndex = useCallback(
    (realIdx: number) => {
      if (!hasMultiple) return;
      if (resetTimerRef.current) {
        clearTimeout(resetTimerRef.current);
        resetTimerRef.current = null;
      }
      isAnimatingRef.current = false;
      setIsTransitionEnabled(true);
      setTrackIndex(realIdx + 1);
    },
    [hasMultiple]
  );

  // Tự động trượt đúng 1 chiều mỗi 5 giây
  useEffect(() => {
    if (!hasMultiple || isPaused || isTabHidden || !isVisible) return;
    const timer = setInterval(goNext, AUTO_SLIDE_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [hasMultiple, isPaused, isTabHidden, isVisible, goNext]);

  if (slides.length === 0 || !isVisible) return null;

  const logicalIndex = hasMultiple
    ? ((trackIndex - 1) % slides.length + slides.length) % slides.length
    : 0;
  const currentSlide = slides[logicalIndex];
  const currentRatio = slideRatios[logicalIndex];
  const adaptiveHeight = computeAdaptiveHeight(containerWidth, currentRatio);

  const handleTouchStart = (e: React.TouchEvent) => {
    if (!hasMultiple) return;
    setIsPaused(true);
    touchStartX.current = e.touches[0]?.clientX ?? null;
    touchStartY.current = e.touches[0]?.clientY ?? null;
    isHorizontalSwipe.current = false;
    didSwipeRecently.current = false;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!hasMultiple || touchStartX.current === null || touchStartY.current === null) return;
    const curX = e.touches[0]?.clientX ?? touchStartX.current;
    const curY = e.touches[0]?.clientY ?? touchStartY.current;
    const dx = curX - touchStartX.current;
    const dy = curY - touchStartY.current;

    if (!isHorizontalSwipe.current && Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) {
      isHorizontalSwipe.current = true;
    }

    if (isHorizontalSwipe.current) {
      const clampedDx = Math.max(-180, Math.min(180, dx));
      setDragOffsetPx(clampedDx);
    }
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!hasMultiple || touchStartX.current === null) {
      setIsPaused(false);
      setDragOffsetPx(0);
      return;
    }

    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const deltaX = endX - touchStartX.current;
    const wasHorizontal = isHorizontalSwipe.current;

    touchStartX.current = null;
    touchStartY.current = null;
    isHorizontalSwipe.current = false;
    setDragOffsetPx(0);
    setIsPaused(false);

    if (wasHorizontal && Math.abs(deltaX) >= 40) {
      didSwipeRecently.current = true;
      if (deltaX < 0) goNext();
      else goPrev();
      window.setTimeout(() => {
        didSwipeRecently.current = false;
      }, 250);
    }
  };

  const handleLinkClick = (e: React.MouseEvent) => {
    if (didSwipeRecently.current) {
      e.preventDefault();
      e.stopPropagation();
    }
  };

  const isDragging = dragOffsetPx !== 0;

  const bannerFrame = (
    <div
      ref={containerRef}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      style={adaptiveHeight ? { height: `${adaptiveHeight}px` } : undefined}
      className={`group relative w-full ${
        adaptiveHeight ? '' : 'h-28 sm:h-40 md:h-48'
      } rounded-xl sm:rounded-2xl bg-zinc-950 border border-zinc-800/90 hover:border-cyan-500/40 overflow-hidden shadow-2xl shadow-black/40 transition-[height,border-color] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] select-none touch-pan-y ${className}`}
    >
      {/* Dải Slide trượt vòng lặp vô tận đúng 1 chiều duy nhất */}
      <div
        onTransitionEnd={(e) => {
          if (e.target === e.currentTarget && e.propertyName === 'transform') {
            finalizeLoopIfNeeded(trackIndex);
          }
        }}
        className={`flex w-full h-full will-change-transform ${
          isDragging || !isTransitionEnabled
            ? 'transition-none'
            : 'transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]'
        }`}
        style={{
          transform: `translate3d(calc(-${trackIndex * 100}% + ${dragOffsetPx}px), 0, 0)`,
        }}
      >
        {trackSlides.map(({ slide, realIdx, key }, tIdx) => (
          <div
            key={key}
            className="relative w-full h-full shrink-0 overflow-hidden flex items-center justify-center bg-zinc-950"
          >
            {/* Lớp nền mờ đồng màu giúp ảnh tỷ lệ cao không bao giờ bị trống viền đen thô */}
            <img
              src={slide.imageUrl}
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 w-full h-full object-cover scale-110 blur-2xl opacity-35"
              draggable={false}
            />

            {/* Ảnh chính dùng object-contain để đảm bảo 100% không bao giờ bị cắt mất chi tiết */}
            <picture className="relative z-[1] flex items-center justify-center w-full h-full">
              {slide.mobileImageUrl && (
                <source media="(max-width: 639px)" srcSet={slide.mobileImageUrl} />
              )}
              <img
                ref={(el) => {
                  imgRefs.current[tIdx] = el;
                }}
                src={slide.imageUrl}
                alt={`LeoRank Banner ${realIdx + 1}`}
                onLoad={(e) => recordImageRatio(realIdx, e.currentTarget)}
                className="w-full h-full object-contain object-center transition-transform duration-500 group-hover:scale-[1.01]"
                draggable={false}
              />
            </picture>
          </div>
        ))}
      </div>

      {/* Vignette rất nhẹ ở mép dưới để chấm slide luôn rõ */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-12 z-[2] bg-gradient-to-t from-black/35 to-transparent" />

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
          <div className="absolute bottom-2 sm:bottom-2.5 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5 px-2 py-1 rounded-full bg-black/45 backdrop-blur-md border border-white/10">
            {slides.map((_, idx) => {
              const isDotActive = idx === logicalIndex;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    goToRealIndex(idx);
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

  const trimmedLink = (currentSlide.link || '').trim();
  const isExternal = Boolean(trimmedLink && /^https?:\/\//i.test(trimmedLink));
  const isSamePageOrWildcard =
    !trimmedLink ||
    trimmedLink === '*' ||
    (!isExternal && normalizeRoutePath(trimmedLink) === normalizeRoutePath(pathname));

  if (isSamePageOrWildcard) return bannerFrame;

  if (isExternal) {
    return (
      <a
        href={trimmedLink}
        target="_blank"
        rel="noopener noreferrer"
        onClick={handleLinkClick}
        className="block"
      >
        {bannerFrame}
      </a>
    );
  }

  return (
    <Link href={trimmedLink} onClick={handleLinkClick} className="block">
      {bannerFrame}
    </Link>
  );
}
