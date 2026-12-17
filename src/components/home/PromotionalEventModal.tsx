'use client';

import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ChevronLeft, ChevronRight, Sparkles, Flame, Clock, Check, X, 
  ArrowRight, ShieldCheck, CheckCircle2, Loader2, AlertTriangle, Users
} from 'lucide-react';
import { PromoEvent, PROMO_EVENTS, getPublicEvents, invalidateEventsCache } from '@/lib/events';
import { useJoinedEvents } from '@/hooks/useJoinedEvents';

export type { PromoEvent };
export { PROMO_EVENTS };

export default function PromotionalEventModal() {
  const [events, setEvents] = useState<PromoEvent[]>(PROMO_EVENTS);
  const [isOpen, setIsOpen] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [dontShowToday, setDontShowToday] = useState(false);
  const [selectedDetailEvent, setSelectedDetailEvent] = useState<PromoEvent | null>(null);
  const [isPaused, setIsPaused] = useState(false);
  const [mounted, setMounted] = useState(false);
  const { isEventJoined, joiningEventId, joinEvent } = useJoinedEvents();

  // Client hydration check cho React Portal
  useEffect(() => {
    setMounted(true);
  }, []);

  // Lấy danh sách sự kiện thông qua shared cache (chỉ gọi 1 request tối ưu)
  const loadEvents = async (forceRefresh = false) => {
    try {
      const data = await getPublicEvents(forceRefresh);
      if (Array.isArray(data)) {
        setEvents(data);
      }
    } catch {
      // Fallback giữ nguyên PROMO_EVENTS
    }
  };

  useEffect(() => {
    loadEvents();

    // Lắng nghe sự kiện cập nhật từ Admin Panel để reload tức thì
    const handleUpdate = () => {
      invalidateEventsCache();
      loadEvents(true);
    };
    window.addEventListener('events-catalog-updated', handleUpdate);
    return () => window.removeEventListener('events-catalog-updated', handleUpdate);
  }, []);

  // Preload toàn bộ ảnh banner của carousel vào bộ nhớ đệm trình duyệt
  // Giúp khi chuyển slide hoặc khi vừa mở modal không bị sụt FPS / khựng do decode ảnh
  useEffect(() => {
    if (typeof window !== 'undefined' && events.length > 0) {
      events.forEach((evt) => {
        const src = evt.bannerImage || evt.bannerUrl;
        if (src) {
          const img = new Image();
          img.src = src;
        }
      });
    }
  }, [events]);

  // Kiểm tra hiển thị modal sau 1s nếu người dùng chưa chọn "Không hiện lại hôm nay"
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (events.length === 0) {
      setIsOpen(false);
      return;
    }

    const combinedUrl = `${window.location.search || ''}${window.location.hash || ''}`;
    if (/[?&]eventId=/.test(combinedUrl)) {
      setIsOpen(false);
      return;
    }

    let hideDate: string | null = null;
    try {
      hideDate = localStorage.getItem('hide_promotional_modal_date');
    } catch {
      // Bỏ qua nếu trình duyệt chặn localStorage
    }
    const today = new Date().toDateString();

    if (hideDate !== today) {
      const timer = setTimeout(() => {
        setIsOpen(true);
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [events.length]);

  // Hỗ trợ phím ESC để đóng modal một cách tự nhiên, mượt mà
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (selectedDetailEvent) {
          setSelectedDetailEvent(null);
        } else {
          handleClose();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, selectedDetailEvent]);

  // Tự động chuyển slide sau mỗi 4.5 giây (Tự động dừng khi di chuột vào hoặc mở xem thể lệ)
  useEffect(() => {
    if (!isOpen || isPaused || selectedDetailEvent || events.length === 0) return;

    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % events.length);
    }, 4500);

    return () => clearInterval(interval);
  }, [isOpen, isPaused, selectedDetailEvent, events.length]);

  const handleClose = () => {
    if (dontShowToday) {
      try {
        localStorage.setItem('hide_promotional_modal_date', new Date().toDateString());
      } catch {
        // Bỏ qua nếu trình duyệt chặn localStorage
      }
    }
    setIsOpen(false);
  };

  const handlePrev = () => {
    if (events.length === 0) return;
    setCurrentIndex((prev) => (prev === 0 ? events.length - 1 : prev - 1));
  };

  const handleNext = () => {
    if (events.length === 0) return;
    setCurrentIndex((prev) => (prev === events.length - 1 ? 0 : prev + 1));
  };

  // Nếu chưa mount client, modal đóng, hoặc không có sự kiện nào -> không render
  if (!mounted || !isOpen || events.length === 0) return null;

  const currentRaw = events[currentIndex % events.length] || events[0];
  const currentEvent = {
    ...currentRaw,
    tag: currentRaw.tag || 'SỰ KIỆN NỔI BẬT',
    subtitle: currentRaw.subtitle || 'Ưu đãi dành riêng cho thành viên LeoRank',
    badge: currentRaw.badge || 'ĐANG DIỄN RA',
    timeRange: currentRaw.timeRange || (currentRaw.startDate && currentRaw.endDate ? `${currentRaw.startDate} → ${currentRaw.endDate}` : 'Đang diễn ra'),
    discountHighlight: currentRaw.discountHighlight || 'ƯU ĐÃI ĐẶC BIỆT',
    ctaText: currentRaw.ctaText || 'THAM GIA NGAY',
    ctaLink: currentRaw.ctaLink || '/services',
    bannerImage: currentRaw.bannerImage || currentRaw.bannerUrl || 'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=1200&auto=format&fit=crop&q=80',
    rules: currentRaw.rules || 'Áp dụng cho mọi khách hàng trên sàn LeoRank. Mọi thắc mắc liên hệ hỗ trợ trực tuyến 24/7.',
  };

  const modalContent = (
    <div 
      onClick={(e) => {
        // Bấm ra ngoài khoảng trống overlay sẽ đóng modal nhẹ nhàng
        if (e.target === e.currentTarget) {
          handleClose();
        }
      }}
      onWheel={(e) => {
        // Ngăn scroll chuột xuyên qua nền modal mà không cần can thiệp document.body.style.overflow
        e.stopPropagation();
      }}
      className="fixed inset-0 z-[99999] flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-sm transition-opacity duration-300 overflow-hidden transform-gpu touch-none"
    >
      {/* Outer Card Animation - Bảo toàn 100% tỷ lệ và thiết kế Ảnh 1, chạy bằng GPU tăng tốc */}
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.94, y: 12 }}
        transition={{ type: 'spring', damping: 28, stiffness: 380 }}
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
        onTouchStart={() => setIsPaused(true)}
        onTouchEnd={() => setIsPaused(false)}
        className="relative w-full max-w-[760px] rounded-2xl sm:rounded-3xl border border-zinc-800/90 bg-[#0a0d14] shadow-[0_20px_70px_rgba(0,0,0,0.85)] overflow-hidden flex flex-col justify-between max-h-[88vh] my-auto transform-gpu will-change-transform"
      >
        {/* Hero Showcase Area: Animated Carousel Content */}
        <div className="relative min-h-[250px] sm:min-h-[280px] md:min-h-[300px] w-full flex flex-col justify-end p-4 sm:p-6 md:p-7 overflow-hidden">
          {/* Background Image kèm Zoom Effect mượt mà chạy trên GPU */}
          <motion.div
            key={`bg-${currentEvent.id}`}
            initial={{ scale: 1.05, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.45, ease: 'easeOut' }}
            className="absolute inset-0 bg-cover bg-center transform-gpu will-change-transform"
            style={{ backgroundImage: `url(${currentEvent.bannerImage})` }}
          />

          {/* Dark Gaming Vignette & Cyber Gradient Overlays */}
          <div className="absolute inset-0 bg-gradient-to-t from-[#0a0d14] via-[#0a0d14]/75 to-transparent z-10" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0a0d14]/90 via-[#0a0d14]/40 to-transparent z-10" />

          {/* Slide Text Content (Chỉ khối text + nút thay đổi theo slide) */}
          <AnimatePresence mode="wait">
            <motion.div
              key={`content-${currentEvent.id}`}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.25 }}
              className={`relative z-20 max-w-xl ${events.length > 1 ? 'px-7 sm:px-10' : ''}`}
            >
              {/* Badge Tag & Thời hạn */}
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] sm:text-[11px] font-black tracking-wider uppercase bg-cyan-950/80 text-cyan-300 border border-cyan-400/50 backdrop-blur-md shadow-[0_0_12px_rgba(6,182,212,0.3)]">
                  <Sparkles className="w-3 h-3 text-cyan-400 animate-spin" style={{ animationDuration: '6s' }} />
                  {currentEvent.tag}
                </span>

                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] sm:text-[11px] font-extrabold uppercase bg-amber-950/80 text-amber-300 border border-amber-500/40 backdrop-blur-md">
                  <Clock className="w-3 h-3 text-amber-400" />
                  {currentEvent.badge}
                </span>
              </div>

              {/* Title & Subtitle */}
              <h2 className="text-lg sm:text-2xl md:text-3xl font-black text-white tracking-tight uppercase leading-snug drop-shadow-[0_3px_10px_rgba(0,0,0,0.8)]">
                {currentEvent.title}
              </h2>

              <p className="mt-1.5 text-xs sm:text-sm text-zinc-300 font-medium line-clamp-2 drop-shadow">
                {currentEvent.description}
              </p>

              {/* Dải Thời Gian & Tag Giảm Giá Lớn */}
              <div className="mt-2.5 flex flex-wrap items-center gap-2 sm:gap-3">
                <div className="px-2.5 py-1 rounded-lg bg-black/60 border border-cyan-500/40 text-cyan-300 text-xs font-bold tracking-wider">
                  ƯU ĐÃI: <span className="text-white">{currentEvent.timeRange}</span>
                </div>
                <div className="px-2.5 py-0.5 rounded-lg bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 text-xs font-bold uppercase">
                  {currentEvent.discountHighlight}
                </div>
              </div>

              {/* Hàng Nút Hành Động: Mở bảng Thể lệ chi tiết để người dùng đọc kỹ trước khi xác nhận tham gia */}
              <div className="mt-3.5 flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setSelectedDetailEvent(currentEvent)}
                  className="relative group inline-flex items-center justify-center gap-2 px-5 sm:px-6 py-2.5 rounded-xl text-xs sm:text-sm font-black tracking-wider uppercase text-white bg-gradient-to-r from-blue-600 via-cyan-500 to-indigo-600 shadow-[0_0_20px_rgba(6,182,212,0.5)] hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer border border-cyan-300/40 touch-manipulation"
                >
                  <span>Xem thể lệ &amp; Tham gia</span>
                  <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
                </button>

                {isEventJoined(currentEvent.id) && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-emerald-300 bg-emerald-500/15 border border-emerald-500/40 whitespace-nowrap shrink-0">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>Đã tham gia</span>
                  </span>
                )}
              </div>
            </motion.div>
          </AnimatePresence>

          {/* Chấm Pagination CỐ ĐỊNH TÁCH BIỆT NGOÀI ANIMATEPRESENCE: Viên cyan trượt nhảy từ trái qua phải */}
          {events.length > 1 && (
            <div className="relative z-20 flex items-center gap-2 mt-3.5 select-none">
              {events.map((_, idx) => {
                const isActive = idx === (currentIndex % events.length);
                return (
                  <button
                    key={`promo-dot-${idx}`}
                    type="button"
                    onClick={() => setCurrentIndex(idx)}
                    aria-label={`Chuyển tới sự kiện ${idx + 1}`}
                    className="relative h-4 flex items-center justify-center cursor-pointer p-0 group focus:outline-none"
                  >
                    {/* Vị trí slot chấm nền xám giữ layout */}
                    <span
                      className={`block h-2 rounded-full transition-all duration-300 ${
                        isActive ? 'w-7 bg-transparent' : 'w-2 bg-zinc-600/80 group-hover:bg-zinc-400'
                      }`}
                    />

                    {/* Viên nhộng Cyan trượt nhảy từ trái qua phải (Spring Gliding Animation) */}
                    {isActive && (
                      <motion.span
                        layoutId="promoActiveDotPill"
                        transition={{
                          type: 'spring',
                          stiffness: 450,
                          damping: 30,
                          mass: 0.8,
                        }}
                        className="absolute inset-y-0 my-auto left-0 h-2 w-7 rounded-full bg-cyan-400 shadow-[0_0_12px_rgba(6,182,212,0.95)]"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {/* Nút Điều Hướng Trái / Phải dạng mũi tên nổi */}
          {events.length > 1 && (
            <>
              <button
                onClick={handlePrev}
                aria-label="Sự kiện trước"
                className="absolute left-2 sm:left-3 top-1/2 -translate-y-1/2 z-30 w-7 h-7 sm:w-9 sm:h-9 rounded-full bg-black/60 hover:bg-cyan-600 text-white border border-zinc-700/80 hover:border-cyan-400 flex items-center justify-center transition-all cursor-pointer shadow-md"
              >
                <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />
              </button>
              <button
                onClick={handleNext}
                aria-label="Sự kiện tiếp theo"
                className="absolute right-2 sm:right-3 top-1/2 -translate-y-1/2 z-30 w-7 h-7 sm:w-9 sm:h-9 rounded-full bg-black/60 hover:bg-cyan-600 text-white border border-zinc-700/80 hover:border-cyan-400 flex items-center justify-center transition-all cursor-pointer shadow-md"
              >
                <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
              </button>
            </>
          )}
        </div>

        {/* Khối Thumbnails Sự Kiện Dưới (Bảo toàn 100% Ảnh 1) */}
        {events.length > 1 && (
          <div className="bg-[#0b0e16] border-t border-zinc-800/80 p-2.5 sm:p-3">
            <div className="flex items-center justify-between mb-2 px-1">
              <span className="text-[10px] sm:text-[11px] font-bold text-zinc-400 tracking-wider uppercase flex items-center gap-1.5">
                <Flame className="w-3 h-3 text-amber-400" />
                {events.length} SỰ KIỆN ĐANG DIỄN RA (TỰ ĐỘNG CHUYỂN • RÊ CHUỘT ĐỂ DỪNG)
              </span>
              <span className="text-[10px] sm:text-[11px] text-zinc-500 font-semibold">
                {(currentIndex % events.length) + 1} / {events.length}
              </span>
            </div>

            <div className={`grid gap-2 ${
              events.length === 2 ? 'grid-cols-2' :
              events.length === 3 ? 'grid-cols-1 md:grid-cols-3' :
              'grid-cols-2 md:grid-cols-4'
            }`}>
              {events.slice(0, 4).map((evt, idx) => {
                const isSelected = idx === (currentIndex % events.length);
                const tagStr = (evt.tag || 'SỰ KIỆN').split('•')[0];
                const discount = evt.discountHighlight || (evt.type === 'DISCOUNT' ? 'GIẢM GIÁ ĐƠN' : 'ƯU ĐÃI ĐẶC BIỆT');
                return (
                  <div
                    key={evt.id}
                    onClick={() => setCurrentIndex(idx)}
                    onMouseEnter={() => {
                      setIsPaused(true);
                      setCurrentIndex(idx);
                    }}
                    className={`relative p-2.5 rounded-xl border transition-all duration-200 cursor-pointer overflow-hidden ${
                      isSelected
                        ? 'bg-[#111723] border-cyan-500/60 shadow-[0_0_12px_rgba(6,182,212,0.2)]'
                        : 'bg-[#0e131d]/90 border-zinc-800/80 hover:border-zinc-700 hover:bg-[#131926]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 mb-1">
                      <span className={`text-[9px] font-black uppercase tracking-wider truncate ${
                        isSelected ? 'text-cyan-400' : 'text-zinc-500'
                      }`}>
                        {tagStr}
                      </span>
                      {isSelected && (
                        <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-ping shrink-0" />
                      )}
                    </div>

                    <h3 className="text-xs font-bold text-white line-clamp-1 leading-snug">
                      {evt.title}
                    </h3>

                    <p className="text-[10px] text-zinc-400 truncate mt-0.5">
                      {discount}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Thanh Footer: Thiết Kế Đúng Chuẩn Ảnh 1 */}
        <div className="bg-[#0a0d14] py-2.5 px-4 sm:px-6 border-t border-zinc-800/80 flex items-center justify-between text-xs text-zinc-400">
          <button
            type="button"
            onClick={() => setDontShowToday(!dontShowToday)}
            className="flex items-center gap-2.5 group cursor-pointer select-none text-zinc-400 hover:text-zinc-200 transition-colors"
          >
            <div className={`w-4 h-4 rounded-md border flex items-center justify-center transition-all ${
              dontShowToday 
                ? 'bg-cyan-500 border-cyan-400 text-black shadow-[0_0_8px_rgba(6,182,212,0.5)]' 
                : 'border-zinc-700 bg-zinc-900/90 text-transparent group-hover:border-zinc-500'
            }`}>
              <Check className="w-3 h-3 stroke-[3]" />
            </div>
            <span className="text-[11px] sm:text-xs font-semibold">Không hiện lại hôm nay</span>
          </button>

          <button
            type="button"
            onClick={handleClose}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[11px] sm:text-xs font-bold text-zinc-300 hover:text-white bg-zinc-800/80 hover:bg-zinc-700 border border-zinc-700/80 hover:border-cyan-500/40 transition-all cursor-pointer shadow-sm active:scale-95"
          >
            <span>Bỏ qua & Xem trang chủ</span>
            <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
          </button>
        </div>
      </motion.div>

      {/* Modal Con Xem Chi Tiết Thể Lệ & Hướng Dẫn Tham Gia */}
      <AnimatePresence>
        {selectedDetailEvent && (
          <div 
            onClick={(e) => {
              if (e.target === e.currentTarget) setSelectedDetailEvent(null);
            }}
            className="fixed inset-0 z-[100000] flex items-center justify-center p-4 bg-black/90 backdrop-blur-md"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.94 }}
              transition={{ duration: 0.2 }}
              className="relative w-full max-w-lg rounded-2xl bg-[#0f141f] border border-cyan-500/40 p-5 sm:p-6 shadow-2xl overflow-hidden transform-gpu"
            >
              <button
                onClick={() => setSelectedDetailEvent(null)}
                className="absolute top-4 right-4 text-zinc-400 hover:text-white p-1 rounded-lg bg-zinc-800/60 hover:bg-zinc-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold text-cyan-400 bg-cyan-950/60 border border-cyan-500/30 uppercase mb-3">
                <ShieldCheck className="w-3.5 h-3.5" />
                Thể Lệ Tham Gia Chính Thức
              </div>

              <h3 className="text-lg sm:text-xl font-black text-white uppercase tracking-tight">
                {selectedDetailEvent.title}
              </h3>

              <div className="my-3.5 p-3.5 rounded-xl bg-[#141b29] border border-zinc-800 text-xs sm:text-sm text-zinc-300 space-y-2">
                <div>
                  <strong className="text-white block mb-0.5">Thời gian diễn ra:</strong>
                  <p className="text-cyan-300 font-semibold">
                    {selectedDetailEvent.timeRange || (selectedDetailEvent.startDate && selectedDetailEvent.endDate ? `${selectedDetailEvent.startDate} → ${selectedDetailEvent.endDate}` : 'Đang diễn ra')}
                  </p>
                </div>
                <div>
                  <strong className="text-white block mb-0.5">Mô tả sự kiện:</strong>
                  <p className="text-zinc-300">{selectedDetailEvent.description}</p>
                </div>
                <div>
                  <strong className="text-white block mb-0.5">Thể lệ & Cách áp dụng thực tế:</strong>
                  <p className="text-amber-300 font-medium bg-amber-950/30 p-2.5 rounded-lg border border-amber-500/20">
                    {selectedDetailEvent.rules || 'Hệ thống tự động kích hoạt ưu đãi khi thỏa điều kiện đơn hàng. Mọi thắc mắc liên hệ hỗ trợ trực tuyến 24/7.'}
                  </p>
                </div>
                <div className="pt-2 border-t border-zinc-800/80 flex flex-wrap items-center justify-between gap-2 text-[11px] sm:text-xs">
                  <span className="inline-flex items-center gap-1.5 text-zinc-300 font-semibold">
                    <Users className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                    {selectedDetailEvent.maxSlots && selectedDetailEvent.maxSlots > 0 ? (
                      <span>
                        Đã tham gia:{' '}
                        <b className="text-white font-mono">
                          {(selectedDetailEvent.joinedCount || 0).toLocaleString('vi-VN')} / {selectedDetailEvent.maxSlots.toLocaleString('vi-VN')}
                        </b>{' '}
                        slot
                      </span>
                    ) : (
                      <span>{(selectedDetailEvent.joinedCount || 0).toLocaleString('vi-VN')} người đã tham gia</span>
                    )}
                  </span>
                  <span className="text-emerald-300 font-semibold">Trích từ ngân sách hệ thống</span>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 mt-4">
                <button
                  type="button"
                  disabled={Boolean(joiningEventId)}
                  onClick={() => setSelectedDetailEvent(null)}
                  className="px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold text-zinc-400 hover:text-white bg-zinc-800 hover:bg-zinc-700 disabled:opacity-50 transition-colors cursor-pointer touch-manipulation"
                >
                  Đóng
                </button>
                {isEventJoined(selectedDetailEvent.id) ? (
                  <button
                    type="button"
                    disabled
                    className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-xs sm:text-sm font-black text-emerald-300 bg-emerald-500/15 border border-emerald-500/40 uppercase tracking-wide cursor-default whitespace-nowrap shrink-0"
                  >
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>Đã Tham Gia</span>
                  </button>
                ) : selectedDetailEvent.isSlotsFull ? (
                  <button
                    type="button"
                    disabled
                    className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-xs sm:text-sm font-black text-rose-300 bg-rose-500/15 border border-rose-500/40 uppercase tracking-wide cursor-not-allowed whitespace-nowrap shrink-0"
                  >
                    <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                    <span>Đã Hết Slot</span>
                  </button>
                ) : selectedDetailEvent.isBudgetExhausted ? (
                  <button
                    type="button"
                    disabled
                    className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-xs sm:text-sm font-black text-rose-300 bg-rose-500/15 border border-rose-500/40 uppercase tracking-wide cursor-not-allowed whitespace-nowrap shrink-0"
                  >
                    <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                    <span>Đã Hết Ngân Sách</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={joiningEventId === selectedDetailEvent.id}
                    onClick={() => joinEvent(selectedDetailEvent)}
                    className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-xs sm:text-sm font-black text-white bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 disabled:opacity-70 shadow-lg shadow-cyan-500/30 uppercase tracking-wide transition-all cursor-pointer touch-manipulation whitespace-nowrap shrink-0"
                  >
                    {joiningEventId === selectedDetailEvent.id ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                        <span>Đang xử lý...</span>
                      </>
                    ) : (
                      <>
                        <span>Tham Gia Ngay</span>
                        <ArrowRight className="w-4 h-4 shrink-0" />
                      </>
                    )}
                  </button>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );

  return createPortal(modalContent, document.body);
}
