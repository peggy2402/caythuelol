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

interface SlideDimensions {
  naturalWidth: number;
  naturalHeight: number;
  ratio: number;
}

const AUTO_SLIDE_INTERVAL_MS = 5000;
const SLIDE_DURATION_MS = 500;

/**
 * Tính kích thước khung Banner khớp chính xác tỉ lệ gốc của ảnh:
 * - Mở rộng ngang tối đa trong vùng chứa mà KHÔNG phóng quá độ phân giải gốc (chống vỡ/nhòe ảnh).
 * - Khớp đúng tỉ lệ rộng × cao nên KHÔNG cắt mất ảnh và KHÔNG tạo viền thừa 2 bên.
 */
function computeFrameSize(
  outerWidth: number,
  viewportHeight: number,
  dims?: SlideDimensions
): { width: number; height: number } | null {
  if (!outerWidth || !dims || !dims.ratio || !Number.isFinite(dims.ratio)) {
    return null;
  }

  const vh = viewportHeight > 0 ? viewportHeight : 900;

  // Giới hạn chiều cao theo kích thước màn hình để banner rộng đẹp mà vẫn cân đối bố cục trang
  let maxHeight: number;
  if (outerWidth < 640) {
    maxHeight = Math.min(260, Math.round(vh * 0.42));
  } else if (outerWidth < 1024) {
    maxHeight = Math.min(360, Math.round(vh * 0.48));
  } else if (outerWidth < 1280) {
    maxHeight = Math.min(460, Math.round(vh * 0.56));
  } else {
    maxHeight = Math.min(540, Math.round(vh * 0.6));
  }
  maxHeight = Math.max(120, maxHeight);

  // Chống vỡ ảnh: chỉ cho phóng tối đa +15% so với naturalWidth (trừ khi màn hình nhỏ hơn ảnh)
  const crispMaxWidth = Math.min(
    outerWidth,
    Math.max(Math.round(dims.naturalWidth * 1.15), Math.min(outerWidth, 640))
  );

  let width = crispMaxWidth;
  let height = width / dims.ratio;

  if (height > maxHeight) {
    height = maxHeight;
    width = height * dims.ratio;
  }

  // Đảm bảo không bao giờ vượt quá chiều rộng vùng chứa
  if (width > outerWidth) {
    width = outerWidth;
    height = width / dims.ratio;
  }

  return {
    width: Math.max(1, Math.round(width)),
    height: Math.max(72, Math.round(height)),
  };
}

export default function Banner({ className = '' }: BannerProps) {
  const pathname = usePathname();
  const [rawBannerConfig, setRawBannerConfig] = useState<any>(null);
  const [slides, setSlides] = useState<BannerSlideItem[]>([]);

  /**
   * Dải trượt vòng lặp vô tận 1 chiều:
   * [clone(last), slide_0, slide_1, ..., slide_{n-1}, clone(first)]
   */
  const [trackIndex, setTrackIndex] = useState(0);
  const [isTransitionEnabled, setIsTransitionEnabled] = useState(true);
  const [isPaused, setIsPaused] = useState(false);
  const [isTabHidden, setIsTabHidden] = useState(false);
  const [isVisible, setIsVisible] = useState(true);

  // Đo chiều rộng khung ngoài ổn định (tránh vòng lặp ResizeObserver khi khung trong co giãn)
  const outerRef = useRef<HTMLDivElement>(null);
  const imgRefs = useRef<(HTMLImageElement | null)[]>([]);
  const isAnimatingRef = useRef(false);
  const resetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [outerWidth, setOuterWidth] = useState(0);
  const [viewportHeight, setViewportHeight] = useState(900);
  const [slideDims, setSlideDims] = useState<Record<number, SlideDimensions>>({});

  // Hỗ trợ kéo/vuốt ngang trực tiếp trên iOS & Mobile
  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);
  const isHorizontalSwipe = useRef(false);
  const didSwipeRecently = useRef(false);
  const [dragOffsetPx, setDragOffsetPx] = useState(0);

  const hasMultiple = slides.length > 1;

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
    setSlideDims({});
    requestAnimationFrame(() => {
      requestAnimationFrame(() => setIsTransitionEnabled(true));
    });
  }, [rawBannerConfig, pathname]);

  // Tạm dừng auto-slide khi chuyển sang tab trình duyệt khác
  useEffect(() => {
    const handleVisibility = () => setIsTabHidden(document.hidden);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, []);

  const recordImageDims = useCallback((realIdx: number, img: HTMLImageElement | null) => {
    if (!img || !img.naturalWidth || !img.naturalHeight) return;
    const ratio = img.naturalWidth / img.naturalHeight;
    if (!Number.isFinite(ratio) || ratio <= 0) return;

    setSlideDims((prev) => {
      const existing = prev[realIdx];
      if (
        existing &&
        existing.naturalWidth === img.naturalWidth &&
        existing.naturalHeight === img.naturalHeight
      ) {
        return prev;
      }
      return {
        ...prev,
        [realIdx]: {
          naturalWidth: img.naturalWidth,
          naturalHeight: img.naturalHeight,
          ratio,
        },
      };
    });
  }, []);

  useEffect(() => {
    const el = outerRef.current;
    if (!el) return;

    const syncSize = () => {
      const width = el.getBoundingClientRect().width;
      if (width > 0) setOuterWidth(width);
      if (typeof window !== 'undefined') setViewportHeight(window.innerHeight);
      trackSlides.forEach((item, tIdx) => {
        const img = imgRefs.current[tIdx];
        if (img && img.complete) recordImageDims(item.realIdx, img);
      });
    };

    syncSize();

    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(syncSize);
      ro.observe(el);
      window.addEventListener('resize', syncSize);
      return () => {
        ro.disconnect();
        window.removeEventListener('resize', syncSize);
      };
    }

    window.addEventListener('resize', syncSize);
    return () => window.removeEventListener('resize', syncSize);
  }, [trackSlides, isVisible, recordImageDims]);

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
        setIsTransitionEnabled(false);
        setTrackIndex(1);
        requestAnimationFrame(() => {
          requestAnimationFrame(() => setIsTransitionEnabled(true));
        });
      } else if (currentTrackIdx === 0) {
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
  const frameSize = computeFrameSize(outerWidth, viewportHeight, slideDims[logicalIndex]);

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

  const trimmedLink = (currentSlide.link || '').trim();
  const isExternal = Boolean(trimmedLink && /^https?:\/\//i.test(trimmedLink));
  const isSamePageOrWildcard =
    !trimmedLink ||
    trimmedLink === '*' ||
    (!isExternal && normalizeRoutePath(trimmedLink) === normalizeRoutePath(pathname));

  const innerFrame = (
    <div
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      style={
        frameSize
          ? { width: `${frameSize.width}px`, height: `${frameSize.height}px` }
          : undefined
      }
      className={`group relative mx-auto ${
        frameSize ? 'max-w-full' : 'w-full h-32 sm:h-44 md:h-52'
      } rounded-xl sm:rounded-2xl bg-transparent overflow-hidden shadow-[0_20px_50px_rgba(0,0,0,0.45)] transition-[width,height] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] select-none touch-pan-y`}
    >
      {/* Dải Slide trượt vòng lặp vô tận đúng 1 chiều duy nhất — không viền màu, không thừa 2 bên */}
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
            className="relative w-full h-full shrink-0 overflow-hidden flex items-center justify-center"
          >
            <picture className="flex items-center justify-center w-full h-full">
              {slide.mobileImageUrl && (
                <source media="(max-width: 639px)" srcSet={slide.mobileImageUrl} />
              )}
              <img
                ref={(el) => {
                  imgRefs.current[tIdx] = el;
                }}
                src={slide.imageUrl}
                alt={`LeoRank Banner ${realIdx + 1}`}
                width={1200}
                height={400}
                loading={realIdx === 0 ? 'eager' : 'lazy'}
                decoding={realIdx === 0 ? 'sync' : 'async'}
                fetchPriority={realIdx === 0 ? 'high' : 'auto'}
                onLoad={(e) => recordImageDims(realIdx, e.currentTarget)}
                className="block w-full h-full object-cover object-center scale-[1.012] transition-transform duration-500 group-hover:scale-[1.022]"
                draggable={false}
              />
            </picture>
          </div>
        ))}
      </div>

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
            className="absolute left-2 sm:left-3 top-1/2 -translate-y-1/2 z-20 w-7 h-7 sm:w-9 sm:h-9 rounded-full bg-black/50 hover:bg-black/75 backdrop-blur-md text-white flex items-center justify-center transition-all opacity-85 sm:opacity-0 sm:group-hover:opacity-100 cursor-pointer touch-manipulation"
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
            className="absolute right-2 sm:right-3 top-1/2 -translate-y-1/2 z-20 w-7 h-7 sm:w-9 sm:h-9 rounded-full bg-black/50 hover:bg-black/75 backdrop-blur-md text-white flex items-center justify-center transition-all opacity-85 sm:opacity-0 sm:group-hover:opacity-100 cursor-pointer touch-manipulation"
          >
            <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>

          {/* Chấm chỉ báo vị trí slide */}
          <div className="absolute bottom-2 sm:bottom-2.5 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5 px-2 py-1 rounded-full bg-black/45 backdrop-blur-md">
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
        className="absolute top-2 right-2 sm:top-2.5 sm:right-2.5 z-20 p-1 sm:p-1.5 bg-black/45 hover:bg-black/75 backdrop-blur-md rounded-full text-zinc-200 hover:text-white transition-colors cursor-pointer touch-manipulation"
      >
        <X className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
      </button>
    </div>
  );

  return (
    <div ref={outerRef} className={`w-full flex justify-center ${className}`}>
      {isSamePageOrWildcard ? (
        innerFrame
      ) : isExternal ? (
        <a
          href={trimmedLink}
          target="_blank"
          rel="noopener noreferrer"
          onClick={handleLinkClick}
          className="inline-block max-w-full"
        >
          {innerFrame}
        </a>
      ) : (
        <Link href={trimmedLink} onClick={handleLinkClick} className="inline-block max-w-full">
          {innerFrame}
        </Link>
      )}
    </div>
  );
}
