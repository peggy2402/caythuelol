'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Sparkles, Flame, ArrowRight, 
  ShieldCheck, Clock, CheckCircle2, ChevronRight, HelpCircle, X,
  ChevronDown, ChevronUp, Loader2, Users, AlertTriangle
} from 'lucide-react';
import { PromoEvent, PROMO_EVENTS, getPublicEvents, invalidateEventsCache } from '@/lib/events';
import { useJoinedEvents } from '@/hooks/useJoinedEvents';

export default function EventsSection() {
  const [events, setEvents] = useState<PromoEvent[]>(PROMO_EVENTS);
  const [loading, setLoading] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<PromoEvent | null>(null);
  const [isExpanded, setIsExpanded] = useState(false);
  const { isEventJoined, joiningEventId, joinEvent } = useJoinedEvents();

  const loadEvents = async (forceRefresh = false) => {
    try {
      const data = await getPublicEvents(forceRefresh);
      if (Array.isArray(data)) {
        setEvents(data);
      }
    } catch {
      // Fallback
    } finally {
      setLoading(false);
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

  // Hỗ trợ đóng modal thể lệ bằng phím ESC (khi không đang gửi API)
  useEffect(() => {
    if (!selectedEvent) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !joiningEventId) {
        setSelectedEvent(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedEvent, joiningEventId]);

  // Nếu không có sự kiện nào hoặc đang tắt hết, ẩn toàn bộ section
  if (!loading && events.length === 0) {
    return null;
  }

  // Danh sách sự kiện hiển thị theo trạng thái mở rộng (> 4 sự kiện)
  const displayedEvents = events.length > 4 && !isExpanded ? events.slice(0, 4) : events;
  const activeSelectedEvent = selectedEvent
    ? events.find((e) => e.id === selectedEvent.id) || selectedEvent
    : null;

  // Helper chuẩn hóa dữ liệu hiển thị cho từng sự kiện
  const getEventData = (evt: any) => {
    const banner = evt.bannerImage || evt.bannerUrl || 'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=1200&auto=format&fit=crop&q=80';
    const timeStr = evt.timeRange || (evt.startDate && evt.endDate ? `${evt.startDate} → ${evt.endDate}` : 'Đang diễn ra');
    const badgeStr = evt.badge || 'SỰ KIỆN HOT';
    const discountStr = evt.discountHighlight || (evt.type === 'DISCOUNT' ? 'GIẢM GIÁ ĐƠN' : evt.type === 'CASHBACK' ? 'HOÀN TIỀN VÍ' : 'ƯU ĐÃI ĐẶC BIỆT');
    const ctaLinkStr = evt.ctaLink || '/services';
    const rulesStr = evt.rules || 'Áp dụng cho toàn bộ thành viên trên nền tảng LeoRank. Mọi thắc mắc vui lòng liên hệ CSKH 24/7.';

    return {
      banner,
      timeStr,
      badgeStr,
      discountStr,
      ctaLinkStr,
      rulesStr,
    };
  };

  return (
    <section id="events" className="relative py-16 sm:py-24 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
      {/* Background Ambient Glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[350px] bg-gradient-to-r from-cyan-600/10 via-amber-600/10 to-purple-600/10 blur-[130px] pointer-events-none rounded-full transform-gpu" />

      {/* Section Header */}
      <div className="text-center relative z-10 max-w-3xl mx-auto mb-12 sm:mb-16">
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-black uppercase tracking-wider bg-gradient-to-r from-amber-500/15 via-rose-500/15 to-cyan-500/15 text-amber-300 border border-amber-500/30 shadow-[0_0_20px_rgba(245,158,11,0.2)] mb-4"
        >
          <Flame className="w-4 h-4 text-amber-400 animate-pulse" />
          <span>ĐANG DIỄN RA • {events.length} SỰ KIỆN HOT</span>
        </motion.div>

        <motion.h2
          initial={{ opacity: 0, y: 15 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.05 }}
          className="text-3xl sm:text-4xl md:text-5xl font-black tracking-tight text-white uppercase"
        >
          SỰ KIỆN & ƯU ĐÃI <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-sky-300 to-amber-300">NỔI BẬT</span>
        </motion.h2>

        <motion.p
          initial={{ opacity: 0, y: 15 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.1 }}
          className="mt-3 text-sm sm:text-base text-zinc-400 font-medium"
        >
          Toàn bộ sự kiện được tài trợ trực tiếp từ Quỹ Admin LeoRank — Cam kết hỗ trợ game thủ leo rank nhanh chóng, bảo mật tuyệt đối 100%.
        </motion.p>
      </div>

      {/* 
        Dynamic Layout Rules:
        - 3 sự kiện: 1 khối to nằm dưới 2 khối nhỏ (Top: 2 small cards, Bottom: 1 big card spanning across)
        - 4 sự kiện: 4 khối nằm trên cùng 1 hàng (grid-cols-1 md:grid-cols-2 lg:grid-cols-4)
        - > 4 sự kiện: Dạng mở rộng / thu nhỏ (4 khối ban đầu + nút mở rộng/thu gọn)
        - 1 hoặc 2 sự kiện: Grid cân đối 1 hoặc 2 cột
      */}
      {events.length === 3 ? (
        <div className="relative z-10 space-y-5 sm:space-y-6">
          {/* Hàng trên: 2 khối nhỏ */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
            {events.slice(0, 2).map((evt, idx) => {
              const data = getEventData(evt);
              return (
                <motion.div
                  key={evt.id}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: idx * 0.08 }}
                  className="group relative flex flex-col rounded-2xl bg-[#0c1017] border border-zinc-800/90 hover:border-cyan-500/60 transition-all duration-300 hover:shadow-[0_10px_35px_rgba(6,182,212,0.22)] hover:scale-[1.02] hover:z-20 overflow-hidden"
                >
                  <div className="relative h-48 sm:h-52 w-full overflow-hidden">
                    <div 
                      className="absolute inset-0 bg-cover bg-center transition-transform duration-500 group-hover:scale-110"
                      style={{ backgroundImage: `url(${data.banner})` }}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0c1017] via-[#0c1017]/50 to-transparent" />
                    <div className="absolute top-3 left-3 right-3 z-10 flex items-start">
                      <span className="inline-flex items-center gap-1 max-w-full px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-black/75 backdrop-blur-md text-cyan-300 border border-cyan-400/40 truncate">
                        <Sparkles className="w-3 h-3 text-cyan-400 shrink-0" />
                        <span className="truncate">{data.badgeStr}</span>
                      </span>
                    </div>
                    <div className="absolute bottom-3 left-3 right-3 z-10 flex items-end">
                      <span className="inline-block max-w-full px-2.5 py-1 rounded-md text-[10px] font-extrabold uppercase tracking-wide text-amber-300 bg-amber-950/90 backdrop-blur-md border border-amber-500/45 shadow-md truncate">
                        {data.discountStr}
                      </span>
                    </div>
                  </div>

                  <div className="p-5 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center gap-1.5 text-[11px] font-semibold text-zinc-400 mb-1.5">
                        <Clock className="w-3.5 h-3.5 text-zinc-500" />
                        <span>{data.timeStr}</span>
                      </div>
                      <h3 className="text-lg font-black text-white group-hover:text-cyan-300 transition-colors uppercase leading-snug">
                        {evt.title}
                      </h3>
                      <p className="mt-2 text-xs text-zinc-400 line-clamp-2 leading-relaxed">
                        {evt.description}
                      </p>
                    </div>

                    <div className="mt-5 pt-3.5 border-t border-zinc-800/80 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedEvent(evt)}
                        className="text-xs font-bold text-zinc-300 hover:text-cyan-300 flex items-center gap-1 transition-colors cursor-pointer py-1 touch-manipulation"
                      >
                        <span>Xem thể lệ</span>
                        <ChevronRight className="w-3.5 h-3.5 shrink-0" />
                      </button>
                      {isEventJoined(evt.id) ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold text-emerald-300 bg-emerald-500/15 border border-emerald-500/35 whitespace-nowrap shrink-0">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                          <span>Đã tham gia</span>
                        </span>
                      ) : evt.isSlotsFull ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold text-rose-300 bg-rose-500/15 border border-rose-500/35 whitespace-nowrap shrink-0">
                          <AlertTriangle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                          <span>Hết slot</span>
                        </span>
                      ) : evt.isBudgetExhausted ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold text-rose-300 bg-rose-500/15 border border-rose-500/35 whitespace-nowrap shrink-0">
                          <AlertTriangle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                          <span>Hết ngân sách</span>
                        </span>
                      ) : evt.maxSlots && evt.maxSlots > 0 ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold text-cyan-300 bg-cyan-500/10 border border-cyan-500/30 whitespace-nowrap shrink-0">
                          <Users className="w-3 h-3 text-cyan-400 shrink-0" />
                          <span>Còn {Math.max(0, evt.maxSlots - (evt.joinedCount || 0)).toLocaleString('vi-VN')}/{evt.maxSlots.toLocaleString('vi-VN')} slot</span>
                        </span>
                      ) : null}
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>

          {/* Hàng dưới: 1 khối to nằm dưới (Nổi bật, trải rộng toàn chiều ngang) */}
          {(() => {
            const evt = events[2];
            const data = getEventData(evt);
            return (
              <motion.div
                key={evt.id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: 0.16 }}
                className="group relative flex flex-col md:flex-row rounded-3xl bg-[#0c1017] border border-cyan-500/40 hover:border-cyan-400/80 transition-all duration-300 hover:shadow-[0_15px_45px_rgba(6,182,212,0.25)] hover:scale-[1.01] hover:z-20 overflow-hidden"
              >
                <div className="relative h-56 md:h-auto md:w-5/12 overflow-hidden shrink-0">
                  <div 
                    className="absolute inset-0 bg-cover bg-center transition-transform duration-500 group-hover:scale-110"
                    style={{ backgroundImage: `url(${data.banner})` }}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t md:bg-gradient-to-r from-[#0c1017] via-transparent to-transparent" />
                  <div className="absolute top-4 left-4 right-4 z-10 flex items-start">
                    <span className="inline-flex items-center gap-1.5 max-w-full px-3 py-1.5 rounded-full text-xs font-black uppercase tracking-wider bg-black/80 backdrop-blur-md text-amber-300 border border-amber-400/50 shadow-lg truncate">
                      <Flame className="w-4 h-4 text-amber-400 animate-pulse shrink-0" />
                      <span className="truncate">{data.badgeStr}</span>
                    </span>
                  </div>
                  <div className="absolute bottom-4 left-4 right-4 z-10 md:hidden flex items-end">
                    <span className="inline-block max-w-full px-2.5 py-1 rounded-md text-xs font-bold text-cyan-300 bg-cyan-950/85 backdrop-blur-md border border-cyan-500/40 truncate">
                      {data.discountStr}
                    </span>
                  </div>
                </div>

                <div className="p-6 md:p-8 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-3 mb-2">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-zinc-400">
                        <Clock className="w-4 h-4 text-cyan-400" />
                        <span>{data.timeStr}</span>
                      </div>
                      <span className="hidden md:inline-block px-3 py-1 rounded-lg text-xs font-black text-amber-300 bg-amber-950/80 border border-amber-500/40">
                        {data.discountStr}
                      </span>
                    </div>

                    <h3 className="text-xl sm:text-2xl font-black text-white group-hover:text-cyan-300 transition-colors uppercase leading-snug">
                      {evt.title}
                    </h3>

                    <p className="mt-3 text-xs sm:text-sm text-zinc-300 leading-relaxed max-w-3xl">
                      {evt.description}
                    </p>
                  </div>

                  <div className="mt-6 pt-5 border-t border-zinc-800/80 flex items-center justify-between gap-4">
                    <button
                      type="button"
                      onClick={() => setSelectedEvent(evt)}
                      className="text-xs sm:text-sm font-bold text-zinc-300 hover:text-cyan-300 flex items-center gap-1.5 transition-colors cursor-pointer py-1 touch-manipulation"
                    >
                      <span>Xem thể lệ chi tiết</span>
                      <ChevronRight className="w-4 h-4 shrink-0" />
                    </button>
                    {isEventJoined(evt.id) ? (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold text-emerald-300 bg-emerald-500/15 border border-emerald-500/35 whitespace-nowrap shrink-0">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        <span>Đã tham gia</span>
                      </span>
                    ) : evt.isSlotsFull ? (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold text-rose-300 bg-rose-500/15 border border-rose-500/35 whitespace-nowrap shrink-0">
                        <AlertTriangle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                        <span>Đã hết slot</span>
                      </span>
                    ) : evt.isBudgetExhausted ? (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold text-rose-300 bg-rose-500/15 border border-rose-500/35 whitespace-nowrap shrink-0">
                        <AlertTriangle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                        <span>Hết ngân sách</span>
                      </span>
                    ) : evt.maxSlots && evt.maxSlots > 0 ? (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold text-cyan-300 bg-cyan-500/10 border border-cyan-500/30 whitespace-nowrap shrink-0">
                        <Users className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                        <span>Còn {Math.max(0, evt.maxSlots - (evt.joinedCount || 0)).toLocaleString('vi-VN')}/{evt.maxSlots.toLocaleString('vi-VN')} slot</span>
                      </span>
                    ) : null}
                  </div>
                </div>
              </motion.div>
            );
          })()}
        </div>
      ) : (
        /* Các trường hợp 4 sự kiện, > 4 sự kiện hoặc 1, 2 sự kiện */
        <div className="relative z-10 space-y-6">
          <div className={`grid gap-5 sm:gap-6 ${
            displayedEvents.length === 1 
              ? 'max-w-xl mx-auto grid-cols-1' 
              : displayedEvents.length === 2 
                ? 'grid-cols-1 md:grid-cols-2 max-w-4xl mx-auto' 
                : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-4'
          }`}>
            {displayedEvents.map((evt, idx) => {
              const data = getEventData(evt);
              return (
                <motion.div
                  key={evt.id}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: idx * 0.08 }}
                  className="group relative flex flex-col rounded-2xl bg-[#0c1017] border border-zinc-800/90 hover:border-cyan-500/60 transition-all duration-300 hover:shadow-[0_10px_35px_rgba(6,182,212,0.22)] hover:scale-[1.025] hover:z-20 overflow-hidden"
                >
                  {/* Banner Cover Image */}
                  <div className="relative h-44 sm:h-48 w-full overflow-hidden">
                    <div 
                      className="absolute inset-0 bg-cover bg-center transition-transform duration-500 group-hover:scale-110"
                      style={{ backgroundImage: `url(${data.banner})` }}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0c1017] via-[#0c1017]/50 to-transparent" />
                    <div className="absolute top-3 left-3 right-3 z-10 flex items-start">
                      <span className="inline-flex items-center gap-1 max-w-full px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-black/75 backdrop-blur-md text-cyan-300 border border-cyan-400/40 truncate">
                        <Sparkles className="w-3 h-3 text-cyan-400 shrink-0" />
                        <span className="truncate">{data.badgeStr}</span>
                      </span>
                    </div>
                    <div className="absolute bottom-3 left-3 right-3 z-10 flex items-end">
                      <span className="inline-block max-w-full px-2.5 py-1 rounded-md text-[10px] font-extrabold uppercase tracking-wide text-amber-300 bg-amber-950/90 backdrop-blur-md border border-amber-500/45 shadow-md truncate">
                        {data.discountStr}
                      </span>
                    </div>
                  </div>

                  {/* Card Body */}
                  <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center gap-1.5 text-[11px] font-semibold text-zinc-400 mb-1.5">
                        <Clock className="w-3.5 h-3.5 text-zinc-500" />
                        <span>{data.timeStr}</span>
                      </div>

                      <h3 className="text-base sm:text-lg font-black text-white group-hover:text-cyan-300 transition-colors uppercase leading-snug line-clamp-2">
                        {evt.title}
                      </h3>

                      <p className="mt-2 text-xs text-zinc-400 line-clamp-2 leading-relaxed">
                        {evt.description}
                      </p>
                    </div>

                    {/* Bottom Actions: Chỉ giữ nút Xem thể lệ trên Card chính để người dùng đọc thể lệ trước khi tham gia */}
                    <div className="mt-5 pt-3.5 border-t border-zinc-800/80 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedEvent(evt)}
                        className="text-xs font-bold text-zinc-300 hover:text-cyan-300 flex items-center gap-1 transition-colors cursor-pointer py-1 touch-manipulation"
                      >
                        <span>Xem thể lệ</span>
                        <ChevronRight className="w-3.5 h-3.5 shrink-0" />
                      </button>

                      {isEventJoined(evt.id) ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold text-emerald-300 bg-emerald-500/15 border border-emerald-500/35 whitespace-nowrap shrink-0">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                          <span>Đã tham gia</span>
                        </span>
                      ) : evt.isSlotsFull ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold text-rose-300 bg-rose-500/15 border border-rose-500/35 whitespace-nowrap shrink-0">
                          <AlertTriangle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                          <span>Hết slot</span>
                        </span>
                      ) : evt.isBudgetExhausted ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold text-rose-300 bg-rose-500/15 border border-rose-500/35 whitespace-nowrap shrink-0">
                          <AlertTriangle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                          <span>Hết ngân sách</span>
                        </span>
                      ) : evt.maxSlots && evt.maxSlots > 0 ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold text-cyan-300 bg-cyan-500/10 border border-cyan-500/30 whitespace-nowrap shrink-0">
                          <Users className="w-3 h-3 text-cyan-400 shrink-0" />
                          <span>Còn {Math.max(0, evt.maxSlots - (evt.joinedCount || 0)).toLocaleString('vi-VN')}/{evt.maxSlots.toLocaleString('vi-VN')} slot</span>
                        </span>
                      ) : null}
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>

          {/* Nút Xem thêm / Thu gọn khi số lượng > 4 sự kiện */}
          {events.length > 4 && (
            <div className="flex justify-center pt-4">
              <button
                type="button"
                onClick={() => setIsExpanded(!isExpanded)}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full text-xs font-bold uppercase tracking-wider bg-zinc-900/90 hover:bg-zinc-800 text-zinc-200 border border-zinc-700/80 hover:border-cyan-500/50 shadow-lg hover:shadow-cyan-500/20 transition-all cursor-pointer"
              >
                <span>{isExpanded ? 'Thu gọn sự kiện' : `Xem thêm (${events.length - 4} sự kiện khác)`}</span>
                {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>
            </div>
          )}
        </div>
      )}

      {/* Modal Thể Lệ & Hướng Dẫn Tham Gia Chi Tiết */}
      <AnimatePresence>
        {activeSelectedEvent && (
          <div
            onClick={(e) => {
              if (e.target === e.currentTarget && !joiningEventId) {
                setSelectedEvent(null);
              }
            }}
            className="fixed inset-0 z-[100000] flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.92, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.92, y: 20 }}
              className="relative w-full max-w-xl max-h-[min(90dvh,720px)] overflow-y-auto overscroll-contain custom-dark-scrollbar rounded-2xl bg-[#0f1420] border border-cyan-500/40 p-5 sm:p-7 shadow-2xl"
            >
              {/* Nút Đóng */}
              <button
                type="button"
                disabled={Boolean(joiningEventId)}
                onClick={() => setSelectedEvent(null)}
                aria-label="Đóng bảng thể lệ"
                className="absolute top-4 right-4 text-zinc-400 hover:text-white p-1.5 rounded-lg bg-zinc-800/60 hover:bg-zinc-800 disabled:opacity-50 transition-colors cursor-pointer touch-manipulation"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold text-cyan-400 bg-cyan-950/60 border border-cyan-500/30 uppercase mb-3 pr-3">
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                Hướng Dẫn & Thể Lệ Tham Gia
              </div>

              <h3 className="text-lg sm:text-2xl font-black text-white uppercase tracking-tight pr-8">
                {activeSelectedEvent.title}
              </h3>

              <div className="my-4 p-3.5 sm:p-4 rounded-xl bg-[#141b29] border border-zinc-800 text-xs sm:text-sm text-zinc-300 space-y-3">
                <div>
                  <strong className="text-white mb-0.5 flex items-center gap-1.5">
                    <Clock className="w-4 h-4 text-cyan-400 shrink-0" />
                    Thời gian diễn ra:
                  </strong>
                  <p className="text-cyan-300 font-semibold pl-5">
                    {activeSelectedEvent.timeRange || (activeSelectedEvent.startDate && activeSelectedEvent.endDate ? `${activeSelectedEvent.startDate} → ${activeSelectedEvent.endDate}` : 'Đang diễn ra')}
                  </p>
                </div>

                <div>
                  <strong className="text-white mb-0.5 flex items-center gap-1.5">
                    <HelpCircle className="w-4 h-4 text-amber-400 shrink-0" />
                    1. Người dùng tham gia như thế nào?
                  </strong>
                  <p className="text-zinc-300 pl-5 leading-relaxed">
                    {activeSelectedEvent.description}
                  </p>
                </div>

                <div>
                  <strong className="text-white mb-0.5 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    2. Thể lệ & Cách áp dụng thực tế khi đặt đơn:
                  </strong>
                  <div className="ml-5 mt-1 bg-amber-950/30 p-2.5 rounded-lg border border-amber-500/30 text-amber-300 font-medium leading-relaxed">
                    {activeSelectedEvent.rules || 'Hệ thống tự động kích hoạt ưu đãi khi thỏa điều kiện đơn hàng. Mọi thắc mắc liên hệ hỗ trợ trực tuyến 24/7.'}
                  </div>
                </div>

                {/* Trạng thái Slot tham gia & Ngân sách hệ thống */}
                <div className="pt-2.5 border-t border-zinc-800/80 space-y-2 text-[11px] sm:text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-zinc-300 font-semibold">
                      <Users className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                      {activeSelectedEvent.maxSlots && activeSelectedEvent.maxSlots > 0 ? (
                        <span>
                          Đã tham gia:{' '}
                          <b className="text-white font-mono">
                            {(activeSelectedEvent.joinedCount || 0).toLocaleString('vi-VN')} / {activeSelectedEvent.maxSlots.toLocaleString('vi-VN')}
                          </b>{' '}
                          slot
                        </span>
                      ) : (
                        <span>{(activeSelectedEvent.joinedCount || 0).toLocaleString('vi-VN')} người đã tham gia</span>
                      )}
                    </span>
                    {activeSelectedEvent.isSlotsFull ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-500/15 border border-rose-500/35 text-rose-300 font-bold whitespace-nowrap shrink-0">
                        <AlertTriangle className="w-3 h-3 shrink-0" />
                        <span>Đã đủ slot tham gia</span>
                      </span>
                    ) : activeSelectedEvent.isBudgetExhausted ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-500/15 border border-rose-500/35 text-rose-300 font-bold whitespace-nowrap shrink-0">
                        <AlertTriangle className="w-3 h-3 shrink-0" />
                        <span>Đã hết ngân sách tài trợ</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 font-semibold whitespace-nowrap shrink-0">
                        <ShieldCheck className="w-3 h-3 shrink-0" />
                        <span>Trích từ ngân sách hệ thống</span>
                      </span>
                    )}
                  </div>

                  {activeSelectedEvent.maxSlots && activeSelectedEvent.maxSlots > 0 ? (
                    <div className="w-full bg-zinc-800/90 rounded-full h-1.5 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          activeSelectedEvent.isSlotsFull ? 'bg-rose-500' : 'bg-gradient-to-r from-cyan-500 to-blue-500'
                        }`}
                        style={{
                          width: `${Math.min(
                            100,
                            Math.round(((activeSelectedEvent.joinedCount || 0) / activeSelectedEvent.maxSlots) * 100)
                          )}%`,
                        }}
                      />
                    </div>
                  ) : null}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 sm:gap-3 mt-6">
                <button
                  type="button"
                  disabled={Boolean(joiningEventId)}
                  onClick={() => setSelectedEvent(null)}
                  className="px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-zinc-400 hover:text-white bg-zinc-800 hover:bg-zinc-700 disabled:opacity-50 transition-colors cursor-pointer touch-manipulation"
                >
                  Đóng
                </button>
                {isEventJoined(activeSelectedEvent.id) ? (
                  <button
                    type="button"
                    disabled
                    className="inline-flex items-center gap-1.5 px-5 sm:px-6 py-2.5 rounded-xl text-xs sm:text-sm font-black text-emerald-300 bg-emerald-500/15 border border-emerald-500/40 uppercase tracking-wide cursor-default whitespace-nowrap shrink-0"
                  >
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>Đã Tham Gia</span>
                  </button>
                ) : activeSelectedEvent.isSlotsFull ? (
                  <button
                    type="button"
                    disabled
                    className="inline-flex items-center gap-1.5 px-5 sm:px-6 py-2.5 rounded-xl text-xs sm:text-sm font-black text-rose-300 bg-rose-500/15 border border-rose-500/40 uppercase tracking-wide cursor-not-allowed whitespace-nowrap shrink-0"
                  >
                    <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                    <span>Đã Hết Slot</span>
                  </button>
                ) : activeSelectedEvent.isBudgetExhausted ? (
                  <button
                    type="button"
                    disabled
                    className="inline-flex items-center gap-1.5 px-5 sm:px-6 py-2.5 rounded-xl text-xs sm:text-sm font-black text-rose-300 bg-rose-500/15 border border-rose-500/40 uppercase tracking-wide cursor-not-allowed whitespace-nowrap shrink-0"
                  >
                    <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                    <span>Đã Hết Ngân Sách</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={joiningEventId === activeSelectedEvent.id}
                    onClick={() => joinEvent(activeSelectedEvent)}
                    className="inline-flex items-center gap-1.5 px-5 sm:px-6 py-2.5 rounded-xl text-xs sm:text-sm font-black text-white bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 disabled:opacity-70 shadow-lg shadow-cyan-500/30 uppercase tracking-wide transition-all cursor-pointer touch-manipulation whitespace-nowrap shrink-0"
                  >
                    {joiningEventId === activeSelectedEvent.id ? (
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
    </section>
  );
}