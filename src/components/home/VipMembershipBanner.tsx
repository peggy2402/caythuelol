'use client';

import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Crown, Shield, Check, ChevronLeft, ChevronRight } from 'lucide-react';

const benefitVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: {
      delay: i * 0.08,
      duration: 0.45,
      ease: [0.22, 1, 0.36, 1] as const,
    },
  }),
};

const AUTO_SLIDE_INTERVAL_MS = 3500;
const RESUME_AFTER_INTERACTION_MS = 4500;

export default function VipMembershipBanner() {
  const [vipPrice, setVipPrice] = useState('199.000 đ');
  const [vipName, setVipName] = useState('LeoRank VIP Pass');
  const [discountPercent, setDiscountPercent] = useState(10);

  // Mobile horizontal carousel state & refs
  const sectionRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<Array<HTMLDivElement | null>>([]);
  const [activeSlide, setActiveSlide] = useState(0);
  const activeSlideRef = useRef(0);
  const isInteractingRef = useRef(false);
  const isInViewRef = useRef(false);
  const resumeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const scrollRafRef = useRef<number | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem('leorank_vip_config');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.price) setVipPrice(`${Number(parsed.price).toLocaleString('vi-VN')} đ`);
        if (parsed.name) setVipName(parsed.name);
        if (parsed.discountPercent) setDiscountPercent(parsed.discountPercent);
      }
    } catch {}
  }, []);

  const benefits = useMemo(
    () => [
      {
        title: `Giảm ${discountPercent}% Tất Cả Đơn Hàng`,
        desc: `Tự động áp dụng chiết khấu ${discountPercent}% cho mọi dịch vụ LMHT, Valorant, TFT và game khác.`,
      },
      {
        title: 'Ưu Tiên Ghép Booster 3 Phút',
        desc: 'Đơn hàng VIP được đưa lên đầu hàng đợi và gán cho Booster Thách Đấu điểm cao nhất.',
      },
      {
        title: 'Miễn Phí Chọn Tướng & Đường',
        desc: 'Tiết kiệm thêm 30% phụ phí khi yêu cầu booster thi đấu đúng vị trí và tướng yêu thích.',
      },
      {
        title: 'Chuyên Viên Hỗ Trợ 1-1',
        desc: 'Hỗ trợ riêng qua Telegram/Zalo VIP, xử lý mọi yêu cầu phát sinh trong vòng 5 phút.',
      },
      {
        title: 'Bảo Hiểm Tài Khoản 100%',
        desc: 'Cam kết bồi thường 100% giá trị tài khoản nếu xảy ra bất kỳ rủi ro phạt nào do booster.',
      },
      {
        title: 'Tích Điểm LeoPoint Đổi Quà',
        desc: 'Nhận x2 điểm thưởng khi hoàn thành đơn để đổi Skin, Battle Pass hoặc thẻ cào.',
      },
    ],
    [discountPercent],
  );

  // Cuộn ngang chính xác đến card chỉ định (chỉ cuộn container ngang, KHÔNG kéo nhảy trang dọc trên iOS/Android)
  const scrollToSlide = useCallback((index: number, behavior: ScrollBehavior = 'smooth') => {
    const container = trackRef.current;
    const card = cardRefs.current[index];
    if (!container || !card) return;

    const targetLeft = Math.max(
      0,
      card.offsetLeft - (container.clientWidth - card.clientWidth) / 2,
    );
    container.scrollTo({ left: targetLeft, behavior });
    activeSlideRef.current = index;
    setActiveSlide(index);
  }, []);

  const pauseAutoSlideTemporarily = useCallback(() => {
    isInteractingRef.current = true;
    if (resumeTimerRef.current) {
      clearTimeout(resumeTimerRef.current);
    }
    resumeTimerRef.current = setTimeout(() => {
      isInteractingRef.current = false;
    }, RESUME_AFTER_INTERACTION_MS);
  }, []);

  const handleTouchStart = useCallback(() => {
    isInteractingRef.current = true;
    if (resumeTimerRef.current) {
      clearTimeout(resumeTimerRef.current);
      resumeTimerRef.current = null;
    }
  }, []);

  const handleTouchEnd = useCallback(() => {
    if (resumeTimerRef.current) {
      clearTimeout(resumeTimerRef.current);
    }
    resumeTimerRef.current = setTimeout(() => {
      isInteractingRef.current = false;
    }, RESUME_AFTER_INTERACTION_MS);
  }, []);

  // Cập nhật activeSlide mượt theo vị trí cuộn ngang thực tế (rAF throttled)
  const handleTrackScroll = useCallback(() => {
    if (scrollRafRef.current !== null) return;
    scrollRafRef.current = requestAnimationFrame(() => {
      scrollRafRef.current = null;
      const container = trackRef.current;
      if (!container) return;

      const centerX = container.scrollLeft + container.clientWidth / 2;
      let closestIndex = 0;
      let minDistance = Number.POSITIVE_INFINITY;

      cardRefs.current.forEach((card, idx) => {
        if (!card) return;
        const cardCenter = card.offsetLeft + card.clientWidth / 2;
        const distance = Math.abs(centerX - cardCenter);
        if (distance < minDistance) {
          minDistance = distance;
          closestIndex = idx;
        }
      });

      if (closestIndex !== activeSlideRef.current) {
        activeSlideRef.current = closestIndex;
        setActiveSlide(closestIndex);
      }
    });
  }, []);

  // Chỉ chạy auto-slide khi khối VIP đang hiển thị trong màn hình (tối ưu pin iOS/Android)
  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      isInViewRef.current = true;
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        isInViewRef.current = Boolean(entries[0]?.isIntersecting);
      },
      { threshold: 0.2 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Tự động trượt ngang mượt trên Mobile (< 640px), tôn trọng prefers-reduced-motion
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const mobileQuery = window.matchMedia('(max-width: 639px)');

    const intervalId = setInterval(() => {
      if (reducedMotion.matches || !mobileQuery.matches) return;
      if (document.visibilityState !== 'visible') return;
      if (!isInViewRef.current || isInteractingRef.current) return;

      const nextIndex = (activeSlideRef.current + 1) % benefits.length;
      scrollToSlide(nextIndex, 'smooth');
    }, AUTO_SLIDE_INTERVAL_MS);

    return () => {
      clearInterval(intervalId);
      if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current);
      if (scrollRafRef.current !== null) cancelAnimationFrame(scrollRafRef.current);
    };
  }, [benefits.length, scrollToSlide]);

  const handleStepSlide = useCallback(
    (delta: number) => {
      pauseAutoSlideTemporarily();
      const nextIndex = (activeSlideRef.current + delta + benefits.length) % benefits.length;
      scrollToSlide(nextIndex, 'smooth');
    },
    [benefits.length, pauseAutoSlideTemporarily, scrollToSlide],
  );

  return (
    <section ref={sectionRef} className="py-10 sm:py-16 relative z-10">
      <div className="container mx-auto px-3.5 sm:px-6">
        <div className="relative rounded-2xl sm:rounded-3xl bg-gradient-to-br from-emerald-950/40 via-cyan-950/30 to-zinc-950 border border-emerald-500/30 p-5 sm:p-8 md:p-12 overflow-hidden shadow-[0_0_80px_rgba(16,185,129,0.15)]">
          {/* Decorative Lighting */}
          <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-emerald-500/10 blur-[130px] pointer-events-none rounded-full" />
          <div className="absolute -bottom-20 -left-20 w-[400px] h-[400px] bg-cyan-500/10 blur-[130px] pointer-events-none rounded-full" />

          <div className="grid lg:grid-cols-12 gap-6 sm:gap-8 items-center relative z-10">
            {/* Left Card: 3D Shield Emblem & Pricing */}
            <div className="lg:col-span-5 flex flex-col items-center lg:items-start text-center lg:text-left min-w-0">
              <div className="inline-flex items-center gap-1.5 sm:gap-2 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-[11px] sm:text-xs font-bold uppercase tracking-wider mb-4 sm:mb-6 whitespace-nowrap">
                <Crown className="w-3.5 h-3.5 shrink-0" />
                <span>Đặc Quyền Thành Viên Cao Cấp</span>
              </div>

              {/* 3D Glowing Shield Motif with Gentle Float */}
              <motion.div
                animate={{ y: [-5, 5, -5], rotate: [-1.5, 1.5, -1.5] }}
                transition={{ repeat: Infinity, duration: 4.5, ease: 'easeInOut' }}
                className="relative w-22 h-22 sm:w-28 sm:h-28 mb-4 sm:mb-6 flex items-center justify-center"
              >
                <div className="absolute inset-0 bg-emerald-500/30 blur-2xl rounded-full animate-pulse" />
                <div className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-gradient-to-br from-emerald-400 to-cyan-500 p-0.5 shadow-[0_0_40px_rgba(16,185,129,0.4)]">
                  <div className="w-full h-full bg-zinc-950 rounded-2xl flex items-center justify-center">
                    <Shield className="w-10 h-10 sm:w-12 sm:h-12 text-emerald-400" />
                  </div>
                </div>
              </motion.div>

              <h3 className="text-2xl sm:text-4xl font-black text-white tracking-tight mb-2">
                {vipName}
              </h3>
              <p className="text-zinc-400 text-xs sm:text-sm max-w-sm mb-4 sm:mb-6 leading-relaxed">
                Tối ưu chi phí leo rank dài hạn với mức giảm giá {discountPercent}% trọn đời và đặc quyền ghép nhanh Booster Pro.
              </p>

              <div className="flex items-baseline justify-center lg:justify-start gap-2 mb-5 sm:mb-6 flex-wrap">
                <span className="text-3xl sm:text-4xl font-black text-white font-mono whitespace-nowrap tabular-nums">
                  {vipPrice}
                </span>
                <span className="text-zinc-400 text-xs sm:text-sm whitespace-nowrap">/ tháng</span>
              </div>

              <Link
                href="/vip"
                className="w-full sm:w-auto text-center px-6 sm:px-8 py-3.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 text-white font-bold text-sm shadow-[0_0_25px_rgba(16,185,129,0.4)] hover:shadow-[0_0_35px_rgba(16,185,129,0.6)] transition-all hover:scale-[1.03] active:scale-[0.98] touch-manipulation whitespace-nowrap"
              >
                Đăng Ký Hội Viên VIP Ngay
              </Link>
            </div>

            {/* Right Card: VIP Benefits */}
            <div className="lg:col-span-7 min-w-0">
              {/* Mobile (< sm): Horizontal Auto-Sliding Snap Carousel (Android & iOS) */}
              <div className="sm:hidden space-y-3">
                <div
                  ref={trackRef}
                  onScroll={handleTrackScroll}
                  onTouchStart={handleTouchStart}
                  onTouchEnd={handleTouchEnd}
                  onTouchCancel={handleTouchEnd}
                  onPointerDown={handleTouchStart}
                  onPointerUp={handleTouchEnd}
                  onPointerCancel={handleTouchEnd}
                  role="region"
                  aria-roledescription="carousel"
                  aria-label="Đặc quyền Hội viên VIP LeoRank"
                  className="relative -mx-5 px-5 flex items-stretch gap-3 overflow-x-auto snap-x snap-mandatory no-scrollbar overscroll-x-contain scroll-px-5 py-1"
                >
                  {benefits.map((benefit, idx) => {
                    const isActive = activeSlide === idx;
                    return (
                      <div
                        key={idx}
                        ref={(el) => {
                          cardRefs.current[idx] = el;
                        }}
                        className={`w-[84%] max-w-[310px] shrink-0 snap-center p-4 rounded-2xl bg-zinc-900/75 border flex items-start gap-3 backdrop-blur-sm transition-all duration-300 ${
                          isActive
                            ? 'border-emerald-400/55 shadow-[0_8px_28px_rgba(16,185,129,0.18)] opacity-100'
                            : 'border-emerald-500/20 opacity-80'
                        }`}
                      >
                        <div className="p-1.5 rounded-lg bg-emerald-500/20 text-emerald-400 shrink-0 mt-0.5 border border-emerald-500/25">
                          <Check className="w-4 h-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <h4 className="text-[13.5px] font-bold text-white leading-snug mb-1">
                            {benefit.title}
                          </h4>
                          <p className="text-xs text-zinc-400 leading-relaxed">
                            {benefit.desc}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Thanh điều hướng & chỉ báo tiến trình slide gọn gàng */}
                <div className="flex items-center justify-between gap-2 pt-0.5">
                  <div className="flex items-center gap-1" role="tablist" aria-label="Chọn quyền lợi VIP">
                    {benefits.map((benefit, idx) => {
                      const isActive = activeSlide === idx;
                      return (
                        <button
                          key={idx}
                          type="button"
                          role="tab"
                          aria-selected={isActive}
                          aria-label={`Xem quyền lợi ${idx + 1}: ${benefit.title}`}
                          onClick={() => {
                            pauseAutoSlideTemporarily();
                            scrollToSlide(idx, 'smooth');
                          }}
                          className="py-2 px-0.5 flex items-center justify-center cursor-pointer touch-manipulation"
                        >
                          <span
                            className={`block h-1.5 rounded-full transition-all duration-300 ${
                              isActive
                                ? 'w-6 bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.7)]'
                                : 'w-1.5 bg-zinc-600/80 hover:bg-zinc-400'
                            }`}
                          />
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="text-[11px] font-mono font-bold text-emerald-300/90 tabular-nums mr-1 whitespace-nowrap">
                      {String(activeSlide + 1).padStart(2, '0')} / {String(benefits.length).padStart(2, '0')}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleStepSlide(-1)}
                      aria-label="Quyền lợi trước"
                      className="w-7 h-7 rounded-lg bg-zinc-900/90 border border-emerald-500/25 text-zinc-300 hover:text-white hover:border-emerald-400/50 flex items-center justify-center active:scale-95 transition-all cursor-pointer touch-manipulation"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleStepSlide(1)}
                      aria-label="Quyền lợi tiếp theo"
                      className="w-7 h-7 rounded-lg bg-zinc-900/90 border border-emerald-500/25 text-zinc-300 hover:text-white hover:border-emerald-400/50 flex items-center justify-center active:scale-95 transition-all cursor-pointer touch-manipulation"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Tablet & Desktop (sm+): 2-Column Grid with Staggered Scroll Reveal */}
              <div className="hidden sm:grid sm:grid-cols-2 gap-4">
                {benefits.map((benefit, idx) => (
                  <motion.div
                    key={idx}
                    custom={idx}
                    variants={benefitVariants}
                    initial="hidden"
                    whileInView="visible"
                    viewport={{ once: true, amount: 0.15 }}
                    className="p-4 rounded-xl bg-zinc-900/60 border border-emerald-500/20 flex items-start gap-3 backdrop-blur-sm hover:border-emerald-500/40 transition-colors"
                  >
                    <div className="p-1.5 rounded-lg bg-emerald-500/20 text-emerald-400 shrink-0 mt-0.5">
                      <Check className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-sm font-bold text-white mb-0.5">{benefit.title}</h4>
                      <p className="text-xs text-zinc-400 leading-relaxed">{benefit.desc}</p>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
