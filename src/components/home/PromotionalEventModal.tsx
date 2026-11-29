'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  X, ChevronLeft, ChevronRight, Sparkles, Flame, Trophy, 
  Percent, Gift, Zap, ArrowRight, ShieldCheck, Clock
} from 'lucide-react';
import Link from 'next/link';

export interface PromoEvent {
  id: string;
  tag: string;
  title: string;
  subtitle: string;
  badge: string;
  timeRange: string;
  discountHighlight: string;
  description: string;
  rules: string;
  ctaText: string;
  ctaLink: string;
  accentColor: 'cyan' | 'amber' | 'purple' | 'emerald';
  bgGradient: string;
  bannerImage: string;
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
    ctaLink: '/hire',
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
    ctaLink: '/leaderboard',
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
    ctaLink: '/hire',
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
  const [isOpen, setIsOpen] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [dontShowToday, setDontShowToday] = useState(false);
  const [selectedDetailEvent, setSelectedDetailEvent] = useState<PromoEvent | null>(null);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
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
  }, []);

  // Tự động chuyển slide sau mỗi 4.5 giây (Tự động dừng khi di chuột vào hoặc mở xem thể lệ)
  useEffect(() => {
    if (!isOpen || isPaused || selectedDetailEvent) return;

    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % PROMO_EVENTS.length);
    }, 4500);

    return () => clearInterval(interval);
  }, [isOpen, isPaused, selectedDetailEvent]);

  const handleClose = () => {
    if (dontShowToday) {
      localStorage.setItem('hide_promotional_modal_date', new Date().toDateString());
    }
    setIsOpen(false);
  };

  const handlePrev = () => {
    setCurrentIndex((prev) => (prev === 0 ? PROMO_EVENTS.length - 1 : prev - 1));
  };

  const handleNext = () => {
    setCurrentIndex((prev) => (prev === PROMO_EVENTS.length - 1 ? 0 : prev + 1));
  };

  if (!isOpen) return null;

  const currentEvent = PROMO_EVENTS[currentIndex];

  return (
    <div 
      onClick={(e) => {
        // Bấm ra ngoài khoảng trống overlay sẽ đóng modal nhẹ nhàng
        if (e.target === e.currentTarget) {
          handleClose();
        }
      }}
      className="fixed inset-0 z-[99999] flex items-center justify-center p-3 sm:p-4 md:p-6 bg-black/45 backdrop-blur-[3px] overflow-y-auto transition-all"
    >
      {/* Outer Card Animation */}
      <motion.div
        initial={{ opacity: 0, scale: 0.9, y: 25 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.9, y: 25 }}
        transition={{ type: 'spring', damping: 25, stiffness: 350 }}
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
        onTouchStart={() => setIsPaused(true)}
        onTouchEnd={() => setIsPaused(false)}
        className="relative w-full max-w-4xl rounded-2xl sm:rounded-3xl border border-cyan-500/40 bg-[#0a0d14] shadow-[0_20px_70px_rgba(0,0,0,0.85)] overflow-hidden my-auto"
      >
        {/* Top Border Glow Line */}
        <div className="absolute top-0 left-0 right-0 h-[3px] bg-gradient-to-r from-transparent via-cyan-400 to-transparent z-30" />

        {/* Nút Đóng X Góc Trên Bên Phải phong cách Gaming */}
        <button
          onClick={handleClose}
          aria-label="Đóng sự kiện"
          className="absolute top-3 right-3 sm:top-5 sm:right-5 z-40 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-black/70 hover:bg-zinc-800 border border-zinc-700/80 text-zinc-300 hover:text-white flex items-center justify-center transition-all cursor-pointer shadow-lg group"
        >
          <X className="w-5 h-5 transition-transform group-hover:rotate-90 duration-200" />
        </button>

        {/* Khối Banner Hero Chính kiểu AIC 2026 Liên Quân */}
        <div className="relative min-h-[320px] sm:min-h-[380px] md:min-h-[420px] flex flex-col justify-end p-5 sm:p-8 md:p-10 overflow-hidden">
          {/* Animated Background Image với chuyển cảnh mượt */}
          <AnimatePresence mode="wait">
            <motion.div
              key={currentEvent.id}
              initial={{ opacity: 0, scale: 1.08 }}
              animate={{ opacity: 1, scale: 1.02 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.6 }}
              className="absolute inset-0 bg-cover bg-center"
              style={{ backgroundImage: `url(${currentEvent.bannerImage})` }}
            />
          </AnimatePresence>

          <div className="absolute inset-0 bg-gradient-to-t from-[#0a0d14] via-[#0a0d14]/75 to-transparent z-10 pointer-events-none" />
          <div className={`absolute inset-0 bg-gradient-to-r ${currentEvent.bgGradient} opacity-60 mix-blend-color-dodge z-10 pointer-events-none`} />

          {/* Decorative Gaming Sparks / Neon Rings */}
          <div className="absolute top-4 left-5 z-20 flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] sm:text-xs font-black tracking-widest uppercase bg-cyan-500/20 text-cyan-300 border border-cyan-400/50 shadow-[0_0_15px_rgba(6,182,212,0.4)]">
              <Sparkles className="w-3.5 h-3.5 text-cyan-300 animate-pulse" />
              {currentEvent.tag}
            </span>
            <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold text-amber-300 bg-amber-500/20 border border-amber-500/40">
              <Clock className="w-3 h-3" />
              {currentEvent.timeRange}
            </span>
          </div>

          {/* Tiêu đề Sự Kiện 3D Neon AIC Style với Animation chuyển slide */}
          <AnimatePresence mode="wait">
            <motion.div
              key={currentEvent.id}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.35, ease: 'easeOut' }}
              className="relative z-20 max-w-2xl mt-8"
            >
              <div className="inline-block px-3 py-0.5 rounded text-[11px] sm:text-xs font-extrabold tracking-wider text-amber-400 bg-amber-950/60 border border-amber-500/40 uppercase mb-2">
                {currentEvent.badge}
              </div>

              <h2 className="text-2xl sm:text-3xl md:text-4xl font-black tracking-tight text-white uppercase drop-shadow-[0_2px_12px_rgba(0,0,0,0.9)]">
                {currentEvent.title}
              </h2>

              <p className="mt-2 text-xs sm:text-sm md:text-base text-zinc-300 font-medium line-clamp-2 drop-shadow">
                {currentEvent.description}
              </p>

              {/* Dải Thời Gian & Tag Giảm Giá Lớn */}
              <div className="mt-4 flex flex-wrap items-center gap-2 sm:gap-4">
                <div className="px-3.5 py-1.5 rounded-lg bg-black/60 border border-cyan-500/40 text-cyan-300 text-xs sm:text-sm font-bold tracking-wider">
                  ƯU ĐÃI: <span className="text-white">{currentEvent.timeRange}</span>
                </div>
                <div className="px-3 py-1 rounded-lg bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 text-xs font-bold uppercase">
                  {currentEvent.discountHighlight}
                </div>
              </div>

              {/* Hàng Nút Hành Động (CTA Gaming Button Phao Lăng / Pha Lê) */}
              <div className="mt-6 flex flex-wrap items-center gap-3">
                {/* Nút Kim Cương AIC Gaming Button */}
                <Link
                  href={currentEvent.ctaLink}
                  onClick={handleClose}
                  className="relative group inline-flex items-center justify-center gap-2 px-6 sm:px-9 py-3 sm:py-3.5 rounded-xl text-sm sm:text-base font-black tracking-wider uppercase text-white bg-gradient-to-r from-blue-600 via-cyan-500 to-indigo-600 shadow-[0_0_25px_rgba(6,182,212,0.6)] hover:shadow-[0_0_35px_rgba(6,182,212,0.9)] hover:scale-[1.03] active:scale-[0.98] transition-all cursor-pointer border border-cyan-300/40"
                >
                  <span>{currentEvent.ctaText}</span>
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                </Link>

                {/* Nút Xem Thể Lệ Chi Tiết */}
                <button
                  type="button"
                  onClick={() => setSelectedDetailEvent(currentEvent)}
                  className="inline-flex items-center gap-1.5 px-4 py-3 rounded-xl text-xs sm:text-sm font-bold text-zinc-300 hover:text-white bg-zinc-900/80 hover:bg-zinc-800 border border-zinc-700/80 transition-all cursor-pointer"
                >
                  <span>Xem thể lệ chi tiết</span>
                </button>
              </div>
            </motion.div>
          </AnimatePresence>

          {/* Nút Điều Hướng Trái / Phải dạng mũi tên nổi */}
          <button
            onClick={handlePrev}
            aria-label="Sự kiện trước"
            className="absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 z-30 w-8 h-8 sm:w-11 sm:h-11 rounded-full bg-black/60 hover:bg-cyan-600 text-white border border-zinc-700/80 hover:border-cyan-400 flex items-center justify-center transition-all cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            onClick={handleNext}
            aria-label="Sự kiện tiếp theo"
            className="absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 z-30 w-8 h-8 sm:w-11 sm:h-11 rounded-full bg-black/60 hover:bg-cyan-600 text-white border border-zinc-700/80 hover:border-cyan-400 flex items-center justify-center transition-all cursor-pointer"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        {/* Khối 4 Thumbnails Sự Kiện Dưới (Di Chuột Khối Nào Khối Đó Nổi Lên Trước + Thanh tiến độ Autoplay) */}
        <div className="bg-[#0e121b] border-t border-zinc-800/80 p-3 sm:p-5">
          <div className="flex items-center justify-between mb-2.5 px-1">
            <span className="text-[11px] sm:text-xs font-bold text-zinc-400 tracking-wider uppercase flex items-center gap-1.5">
              <Flame className="w-3.5 h-3.5 text-amber-400" />
              4 SỰ KIỆN ĐANG DIỄN RA (TỰ ĐỘNG CHUYỂN • RÊ CHUỘT ĐỂ DỪNG)
            </span>
            <span className="text-[11px] text-zinc-500 font-semibold">
              {currentIndex + 1} / {PROMO_EVENTS.length}
            </span>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-2 sm:gap-3">
            {PROMO_EVENTS.map((evt, idx) => {
              const isSelected = idx === currentIndex;
              return (
                <div
                  key={evt.id}
                  onClick={() => setCurrentIndex(idx)}
                  onMouseEnter={() => {
                    setIsPaused(true);
                    setCurrentIndex(idx);
                  }}
                  className={`relative p-2.5 sm:p-3 rounded-xl border transition-all duration-300 cursor-pointer overflow-hidden group ${
                    isSelected
                      ? 'bg-cyan-950/40 border-cyan-400 shadow-[0_0_20px_rgba(6,182,212,0.35)] scale-[1.03] z-20'
                      : 'bg-[#121722]/80 border-zinc-800/80 hover:border-zinc-700 hover:bg-[#161d2a] hover:scale-[1.02] z-10 opacity-75 hover:opacity-100'
                  }`}
                >
                  {/* Active Autoplay Progress Bar chạy đầy trong 4.5s */}
                  {isSelected && (
                    <motion.div
                      key={`progress-${idx}-${isPaused}`}
                      initial={{ width: '0%' }}
                      animate={{ width: isPaused ? '100%' : '100%' }}
                      transition={{ duration: isPaused ? 0 : 4.5, ease: 'linear' }}
                      className="absolute top-0 left-0 h-[2.5px] bg-gradient-to-r from-cyan-400 to-sky-300 z-30"
                    />
                  )}

                  <div className="flex items-center justify-between gap-1 mb-1">
                    <span className="text-[9px] sm:text-[10px] font-black uppercase tracking-wider text-cyan-400 truncate">
                      {evt.tag.split('•')[0]}
                    </span>
                    {isSelected && (
                      <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-ping shrink-0" />
                    )}
                  </div>

                  <h3 className="text-xs sm:text-sm font-bold text-white line-clamp-1 leading-snug group-hover:text-cyan-300 transition-colors">
                    {evt.title}
                  </h3>

                  <p className="text-[10px] sm:text-[11px] text-zinc-400 truncate mt-0.5">
                    {evt.discountHighlight}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Thanh Footer: Checkbox Không hiện lại hôm nay */}
          <div className="mt-3 sm:mt-4 pt-2.5 border-t border-zinc-800/60 flex items-center justify-between text-xs text-zinc-400 px-1">
            <label className="flex items-center gap-2 cursor-pointer select-none hover:text-zinc-300">
              <input
                type="checkbox"
                checked={dontShowToday}
                onChange={(e) => setDontShowToday(e.target.checked)}
                className="w-4 h-4 rounded bg-zinc-900 border-zinc-700 text-cyan-500 focus:ring-0 focus:ring-offset-0 cursor-pointer accent-cyan-500"
              />
              <span className="text-[11px] sm:text-xs">Không hiện lại hôm nay</span>
            </label>

            <button
              type="button"
              onClick={handleClose}
              className="text-[11px] sm:text-xs text-zinc-400 hover:text-white font-medium underline transition-colors cursor-pointer"
            >
              Bỏ qua & Xem trang chủ →
            </button>
          </div>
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
              className="relative w-full max-w-xl rounded-2xl bg-[#0f141f] border border-cyan-500/40 p-5 sm:p-7 shadow-2xl overflow-hidden"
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

              <h3 className="text-xl sm:text-2xl font-black text-white uppercase tracking-tight">
                {selectedDetailEvent.title}
              </h3>

              <div className="my-4 p-4 rounded-xl bg-[#141b29] border border-zinc-800 text-xs sm:text-sm text-zinc-300 space-y-2.5">
                <div>
                  <strong className="text-white block mb-0.5">Thời gian diễn ra:</strong>
                  <p className="text-cyan-300 font-semibold">{selectedDetailEvent.timeRange}</p>
                </div>
                <div>
                  <strong className="text-white block mb-0.5">Mô tả sự kiện:</strong>
                  <p className="text-zinc-300">{selectedDetailEvent.description}</p>
                </div>
                <div>
                  <strong className="text-white block mb-0.5">Thể lệ & Cách áp dụng thực tế:</strong>
                  <p className="text-amber-300 font-medium bg-amber-950/30 p-2.5 rounded-lg border border-amber-500/20">
                    {selectedDetailEvent.rules}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 mt-5">
                <button
                  type="button"
                  onClick={() => setSelectedDetailEvent(null)}
                  className="px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-zinc-400 hover:text-white bg-zinc-800 hover:bg-zinc-700 transition-colors"
                >
                  Đóng
                </button>
                <Link
                  href={selectedDetailEvent.ctaLink}
                  onClick={() => {
                    setSelectedDetailEvent(null);
                    handleClose();
                  }}
                  className="px-6 py-2.5 rounded-xl text-xs sm:text-sm font-black text-white bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 shadow-lg shadow-cyan-500/30 uppercase tracking-wide"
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
