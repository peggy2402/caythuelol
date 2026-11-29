'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ChevronLeft, ChevronRight, Sparkles, Flame, Trophy, 
  Percent, Gift, Zap, ArrowRight, ShieldCheck, Clock, Check, X
} from 'lucide-react';
import Link from 'next/link';

export interface PromoEvent {
  id: string;
  tag?: string;
  title: string;
  subtitle?: string;
  type?: string;
  badge?: string;
  timeRange?: string;
  startDate?: string;
  endDate?: string;
  discountHighlight?: string;
  description: string;
  rules?: string;
  ctaText?: string;
  ctaLink?: string;
  accentColor?: 'cyan' | 'amber' | 'purple' | 'emerald';
  bgGradient?: string;
  bannerImage?: string;
  bannerUrl?: string;
  status?: string;
}

export const PROMO_EVENTS: PromoEvent[] = [
  {
    id: 'aic-golden-hour',
    tag: 'AIC 2026 • SIÊU SỰ KIỆN',
    title: 'GIỜ VÀNG CÀY THUÊ - TRỢ GIÁ 15%',
    subtitle: 'Khung giờ hoàng kim kích cầu cày rank Liên Quân, LMHT, Valorant',
    badge: 'ĐANG DIỄN RA • 19:00 - 23:00',
    timeRange: '27.11 - 30.12.2026',
    discountHighlight: 'GIẢM 15% TRỰC TIẾP',
    description: 'Vào khung giờ vàng mỗi tối từ 19:00 đến 23:00, toàn bộ đơn hàng đặt cày thuê trên sàn được Admin trợ giá trực tiếp 15% từ Quỹ phát triển LeoRank.',
    rules: 'Hệ thống tự động trừ trực tiếp 15% vào tổng tiền khi bạn đặt đơn trong khung giờ vàng. Áp dụng song song với giảm giá VIP Pass.',
    ctaText: 'ĐẶT ĐƠN GIẢM 15% NGAY',
    ctaLink: '/services',
    accentColor: 'cyan',
    bgGradient: 'from-blue-900/40 via-cyan-900/30 to-purple-950/60',
    bannerImage: 'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=1200&auto=format&fit=crop&q=80',
  },
  {
    id: 'top-challenger',
    tag: 'ESPORTS LEAGUE • GIẢI ĐẤU',
    title: 'ĐUA TOP THÁCH ĐẤU - THƯỞNG 10.000.000Đ',
    subtitle: 'Vinh danh cao thủ & Booster xuất sắc nhất bảng xếp hạng tháng',
    badge: 'TỔNG THƯỞNG 10 TRIỆU ĐỒNG',
    timeRange: '01.12 - 31.12.2026',
    discountHighlight: 'TOP 1 NHẬN 5.000.000Đ',
    description: 'Chương trình đua top thành tích quy mô toàn sàn. Khách hàng có chuỗi thắng cao nhất và Booster hoàn thành nhiều đơn nhất sẽ nhận thưởng tiền mặt.',
    rules: 'Top 1 nhận 5M, Top 2 nhận 3M, Top 3-5 nhận 1M. Tiền thưởng được cộng trực tiếp vào ví LeoRank và cho phép rút về ngân hàng ngay lập tức.',
    ctaText: 'XEM BẢNG XẾP HẠNG',
    ctaLink: '/vip',
    accentColor: 'amber',
    bgGradient: 'from-amber-950/50 via-yellow-950/30 to-zinc-950/70',
    bannerImage: 'https://images.unsplash.com/photo-1511512578047-dfb367046420?w=1200&auto=format&fit=crop&q=80',
  },
  {
    id: 'newbie-gift',
    tag: 'CHÀO BẠN MỚI • TÂN THỦ',
    title: 'QUÀ TÂN THỦ - TẶNG 50.000Đ ĐƠN ĐẦU TIÊN',
    subtitle: 'Trợ cấp làm quen hệ thống Escrow cày thuê số 1 Việt Nam',
    badge: 'TẶNG VOUCHER 50.000Đ',
    timeRange: 'DÀI HẠN • TOÀN SÀN',
    discountHighlight: 'VOUCHER TRỢ GIÁ 50K',
    description: 'Khách hàng mới tạo tài khoản và hoàn tất nạp ví lần đầu sẽ được hệ thống tự động gửi tặng mã giảm giá trị giá 50.000đ vào kho voucher.',
    rules: 'Mỗi tài khoản và số điện thoại được nhận ưu đãi 1 lần. Áp dụng cho mọi dịch vụ cày rank có giá trị từ 100.000đ trở lên.',
    ctaText: 'NHẬN 50.000Đ NGAY',
    ctaLink: '/services',
    accentColor: 'purple',
    bgGradient: 'from-purple-950/50 via-fuchsia-950/30 to-zinc-950/70',
    bannerImage: 'https://images.unsplash.com/photo-1538481199705-c710c4e965fc?w=1200&auto=format&fit=crop&q=80',
  },
  {
    id: 'cashback-deposit',
    tag: 'TRI ÂN KHÁCH HÀNG • HOÀN TIỀN',
    title: 'SIÊU HOÀN TIỀN 10% KHI NẠP VÍ VIETQR',
    subtitle: 'Nạp ví tức thì qua mã QR 24/7 - Nhận thêm 10% giá trị nạp',
    badge: 'TẶNG 10% VÀO SỐ DƯ VÍ',
    timeRange: 'ÁP DỤNG THỨ 6, 7 & CN',
    discountHighlight: 'CỘNG THÊM 10% VÍ',
    description: 'Chương trình trợ giá cuối tuần: Khi thực hiện nạp ví từ 500.000đ qua cổng thanh toán tự động VietQR, hệ thống sẽ tự động cộng thêm 10% tiền thưởng vào ví.',
    rules: 'Tối đa hoàn 200.000đ/giao dịch. Tiền thưởng được sử dụng để thanh toán toàn bộ dịch vụ cày rank trên nền tảng.',
    ctaText: 'NẠP VÍ NHẬN 10% NGAY',
    ctaLink: '/wallet',
    accentColor: 'emerald',
    bgGradient: 'from-emerald-950/50 via-teal-950/30 to-zinc-950/70',
    bannerImage: 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=1200&auto=format&fit=crop&q=80',
  },
];

export default function PromotionalEventModal() {
  const [events, setEvents] = useState<PromoEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [isOpen, setIsOpen] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [dontShowToday, setDontShowToday] = useState(false);
  const [selectedDetailEvent, setSelectedDetailEvent] = useState<PromoEvent | null>(null);
  const [isPaused, setIsPaused] = useState(false);

  const fetchActiveEvents = async () => {
    try {
      const res = await fetch('/api/public/events', { cache: 'no-store' });
      if (res.ok) {
        const json = await res.json();
        if (json.success && Array.isArray(json.data)) {
          setEvents(json.data);
          return;
        }
      }
    } catch {
      // Fallback
    }
    setEvents(PROMO_EVENTS);
  };

  useEffect(() => {
    fetchActiveEvents().finally(() => setLoading(false));

    // Lắng nghe sự kiện cập nhật từ Admin Panel để reload tức thì
    const handleUpdate = () => fetchActiveEvents();
    window.addEventListener('events-catalog-updated', handleUpdate);
    return () => window.removeEventListener('events-catalog-updated', handleUpdate);
  }, []);

  // Khóa cuộn trang nền khi mở modal để tránh xuất hiện thanh scroll dọc trên trình duyệt
  useEffect(() => {
    if (isOpen) {
      const prevOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = prevOverflow;
      };
    }
  }, [isOpen]);

  useEffect(() => {
    if (loading) return;
    // Nếu không có sự kiện nào đang active, không mở modal
    if (events.length === 0) {
      setIsOpen(false);
      return;
    }

    // Kiểm tra xem người dùng đã chọn "Không hiện lại hôm nay" chưa
    const hideDate = localStorage.getItem('hide_promotional_modal_date');
    const today = new Date().toDateString();

    if (hideDate !== today) {
      // Hiện popup sau 1.2s khi vào web để người dùng kịp quan sát giao diện
      const timer = setTimeout(() => {
        setIsOpen(true);
      }, 1200);
      return () => clearTimeout(timer);
    }
  }, [loading, events.length]);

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
      localStorage.setItem('hide_promotional_modal_date', new Date().toDateString());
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

  // Nếu không có sự kiện nào, biến mất hoàn toàn
  if (!isOpen || events.length === 0) return null;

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

  return (
    <div 
      onClick={(e) => {
        // Bấm ra ngoài khoảng trống overlay sẽ đóng modal nhẹ nhàng
        if (e.target === e.currentTarget) {
          handleClose();
        }
      }}
      className="fixed inset-0 z-[99999] flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-[4px] transition-all overflow-hidden"
    >
      {/* Outer Card Animation - Không có viền dày, tỷ lệ gọn gàng, không bao giờ tràn màn hình */}
      <motion.div
        initial={{ opacity: 0, scale: 0.92, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.92, y: 15 }}
        transition={{ type: 'spring', damping: 25, stiffness: 350 }}
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
        onTouchStart={() => setIsPaused(true)}
        onTouchEnd={() => setIsPaused(false)}
        className="relative w-full max-w-[760px] rounded-2xl sm:rounded-3xl border border-zinc-800/90 bg-[#0a0d14] shadow-[0_20px_70px_rgba(0,0,0,0.85)] overflow-hidden flex flex-col justify-between max-h-[88vh] my-auto"
      >
        {/* Hero Showcase Area: Animated Carousel Content (Nhỏ gọn, vừa vặn mọi màn hình) */}
        <div className="relative min-h-[250px] sm:min-h-[280px] md:min-h-[300px] w-full flex items-end p-4 sm:p-6 md:p-7 overflow-hidden">
          {/* Background Image kèm Zoom Effect mượt mà */}
          <motion.div
            key={`bg-${currentEvent.id}`}
            initial={{ scale: 1.06, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.55, ease: 'easeOut' }}
            className="absolute inset-0 bg-cover bg-center"
            style={{ backgroundImage: `url(${currentEvent.bannerImage})` }}
          />

          {/* Dark Gaming Vignette & Cyber Gradient Overlays */}
          <div className="absolute inset-0 bg-gradient-to-t from-[#0a0d14] via-[#0a0d14]/75 to-transparent z-10" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0a0d14]/90 via-[#0a0d14]/40 to-transparent z-10" />

          {/* Slide Text Content */}
          <AnimatePresence mode="wait">
            <motion.div
              key={`content-${currentEvent.id}`}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.3 }}
              className="relative z-20 max-w-xl"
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

              {/* Hàng Nút Hành Động */}
              <div className="mt-3.5 flex flex-wrap items-center gap-2.5">
                <Link
                  href={currentEvent.ctaLink}
                  onClick={handleClose}
                  className="relative group inline-flex items-center justify-center gap-2 px-5 sm:px-6 py-2.5 rounded-xl text-xs sm:text-sm font-black tracking-wider uppercase text-white bg-gradient-to-r from-blue-600 via-cyan-500 to-indigo-600 shadow-[0_0_20px_rgba(6,182,212,0.5)] hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer border border-cyan-300/40"
                >
                  <span>{currentEvent.ctaText}</span>
                  <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
                </Link>

                <button
                  type="button"
                  onClick={() => setSelectedDetailEvent(currentEvent)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-bold text-zinc-300 hover:text-white bg-zinc-900/80 hover:bg-zinc-800 border border-zinc-700/80 transition-all cursor-pointer"
                >
                  <span>Xem thể lệ chi tiết</span>
                </button>
              </div>

              {/* Chấm Pagination Tự Động Nhảy Theo Slide (Đáp ứng đúng Ảnh 3) */}
              {events.length > 1 && (
                <div className="flex items-center gap-2 mt-4 pt-1">
                  {events.map((_, idx) => {
                    const isActive = idx === (currentIndex % events.length);
                    return (
                      <button
                        key={`dot-${idx}`}
                        type="button"
                        onClick={() => setCurrentIndex(idx)}
                        aria-label={`Chuyển tới sự kiện ${idx + 1}`}
                        className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                          isActive
                            ? 'w-7 bg-cyan-400 shadow-[0_0_10px_rgba(6,182,212,0.8)]'
                            : 'w-2 bg-zinc-600/80 hover:bg-zinc-400'
                        }`}
                      />
                    );
                  })}
                </div>
              )}
            </motion.div>
          </AnimatePresence>

          {/* Nút Điều Hướng Trái / Phải dạng mũi tên nổi */}
          {events.length > 1 && (
            <>
              <button
                onClick={handlePrev}
                aria-label="Sự kiện trước"
                className="absolute left-2 sm:left-3 top-1/2 -translate-y-1/2 z-30 w-7 h-7 sm:w-9 sm:h-9 rounded-full bg-black/60 hover:bg-cyan-600 text-white border border-zinc-700/80 hover:border-cyan-400 flex items-center justify-center transition-all cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />
              </button>
              <button
                onClick={handleNext}
                aria-label="Sự kiện tiếp theo"
                className="absolute right-2 sm:right-3 top-1/2 -translate-y-1/2 z-30 w-7 h-7 sm:w-9 sm:h-9 rounded-full bg-black/60 hover:bg-cyan-600 text-white border border-zinc-700/80 hover:border-cyan-400 flex items-center justify-center transition-all cursor-pointer"
              >
                <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
              </button>
            </>
          )}
        </div>

        {/* Khối Thumbnails Sự Kiện Dưới (CHỈ VIỀN MỎNG KHI HOVER, KHÔNG VIỀN ĐẬM PHÍA TRÊN) */}
        {events.length > 1 && (
          <div className="bg-[#0b0e16] border-t border-zinc-800/80 p-2.5 sm:p-3">
            <div className="flex items-center justify-between mb-2 px-1">
              <span className="text-[10px] sm:text-[11px] font-bold text-zinc-400 tracking-wider uppercase flex items-center gap-1.5">
                <Flame className="w-3 h-3 text-amber-400" />
                {events.length} SỰ KIỆN ĐANG DIỄN RA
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

        {/* Thanh Footer: Thiết Kế Lại Toàn Bộ Theo Chuẩn Gaming Đẹp Mắt (Đáp ứng đúng Ảnh 2) */}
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
          <div className="fixed inset-0 z-[100000] flex items-center justify-center p-4 bg-black/90 backdrop-blur-lg">
            <motion.div
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.92 }}
              className="relative w-full max-w-lg rounded-2xl bg-[#0f141f] border border-cyan-500/40 p-5 sm:p-6 shadow-2xl overflow-hidden"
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
              </div>

              <div className="flex items-center justify-end gap-3 mt-4">
                <button
                  type="button"
                  onClick={() => setSelectedDetailEvent(null)}
                  className="px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold text-zinc-400 hover:text-white bg-zinc-800 hover:bg-zinc-700 transition-colors"
                >
                  Đóng
                </button>
                <Link
                  href={selectedDetailEvent.ctaLink || '/services'}
                  onClick={() => {
                    setSelectedDetailEvent(null);
                    handleClose();
                  }}
                  className="px-5 py-2 rounded-xl text-xs sm:text-sm font-black text-white bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 shadow-lg shadow-cyan-500/30 uppercase tracking-wide"
                >
                  Tham Gia Ngay →
                </Link>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}