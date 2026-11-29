'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Sparkles, Flame, Trophy, Percent, Gift, Zap, ArrowRight, 
  ShieldCheck, Clock, CheckCircle2, ChevronRight, HelpCircle, X, ExternalLink
} from 'lucide-react';
import Link from 'next/link';
import { PROMO_EVENTS, PromoEvent } from './PromotionalEventModal';

export default function EventsSection() {
  const [selectedEvent, setSelectedEvent] = useState<PromoEvent | null>(null);

  return (
    <section id="events" className="relative py-16 sm:py-24 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
      {/* Background Ambient Glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[350px] bg-gradient-to-r from-cyan-600/10 via-amber-600/10 to-purple-600/10 blur-[130px] pointer-events-none rounded-full" />

      {/* Section Header */}
      <div className="text-center relative z-10 max-w-3xl mx-auto mb-12 sm:mb-16">
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-black uppercase tracking-wider bg-gradient-to-r from-amber-500/15 via-rose-500/15 to-cyan-500/15 text-amber-300 border border-amber-500/30 shadow-[0_0_20px_rgba(245,158,11,0.2)] mb-4"
        >
          <Flame className="w-4 h-4 text-amber-400 animate-pulse" />
          <span>ĐANG DIỄN RA • 4 SỰ KIỆN HOT</span>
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

      {/* 4 Cards Grid - Di chuyển chuột vào khối nào thì khối đó nổi lên trước (Hover Elevation) */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6 relative z-10">
        {PROMO_EVENTS.map((evt, idx) => {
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
                  style={{ backgroundImage: `url(${evt.bannerImage})` }}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0c1017] via-[#0c1017]/50 to-transparent" />
                <div className="absolute top-3 left-3 z-10">
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-black/75 backdrop-blur-md text-cyan-300 border border-cyan-400/40">
                    <Sparkles className="w-3 h-3 text-cyan-400" />
                    {evt.badge}
                  </span>
                </div>
                <div className="absolute top-3 right-3 z-10">
                  <span className="inline-block px-2 py-0.5 rounded text-[10px] font-bold text-amber-300 bg-amber-950/80 border border-amber-500/40">
                    {evt.discountHighlight}
                  </span>
                </div>
              </div>

              {/* Card Body */}
              <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-zinc-400 mb-1.5">
                    <Clock className="w-3.5 h-3.5 text-zinc-500" />
                    <span>{evt.timeRange}</span>
                  </div>

                  <h3 className="text-base sm:text-lg font-black text-white group-hover:text-cyan-300 transition-colors uppercase leading-snug line-clamp-2">
                    {evt.title}
                  </h3>

                  <p className="mt-2 text-xs text-zinc-400 line-clamp-2 leading-relaxed">
                    {evt.description}
                  </p>
                </div>

                {/* Bottom Actions */}
                <div className="mt-5 pt-3.5 border-t border-zinc-800/80 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedEvent(evt)}
                    className="text-xs font-bold text-zinc-400 hover:text-white flex items-center gap-1 transition-colors cursor-pointer py-1"
                  >
                    <span>Xem thể lệ</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>

                  <Link
                    href={evt.ctaLink}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-black uppercase tracking-wider text-white bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 shadow-md shadow-cyan-500/20 hover:scale-105 active:scale-95 transition-all"
                  >
                    <span>Tham gia</span>
                    <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Modal Thể Lệ & Hướng Dẫn Tham Gia Chi Tiết */}
      <AnimatePresence>
        {selectedEvent && (
          <div className="fixed inset-0 z-[100000] flex items-center justify-center p-4 bg-black/85 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.92, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.92, y: 20 }}
              className="relative w-full max-w-xl rounded-2xl bg-[#0f1420] border border-cyan-500/40 p-5 sm:p-7 shadow-2xl overflow-hidden"
            >
              {/* Nút Đóng */}
              <button
                onClick={() => setSelectedEvent(null)}
                className="absolute top-4 right-4 text-zinc-400 hover:text-white p-1 rounded-lg bg-zinc-800/60 hover:bg-zinc-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold text-cyan-400 bg-cyan-950/60 border border-cyan-500/30 uppercase mb-3">
                <ShieldCheck className="w-3.5 h-3.5" />
                Hướng Dẫn & Thể Lệ Tham Gia
              </div>

              <h3 className="text-xl sm:text-2xl font-black text-white uppercase tracking-tight">
                {selectedEvent.title}
              </h3>

              <div className="my-4 p-4 rounded-xl bg-[#141b29] border border-zinc-800 text-xs sm:text-sm text-zinc-300 space-y-3">
                <div>
                  <strong className="text-white block mb-0.5 flex items-center gap-1.5">
                    <Clock className="w-4 h-4 text-cyan-400" />
                    Thời gian diễn ra:
                  </strong>
                  <p className="text-cyan-300 font-semibold pl-5">{selectedEvent.timeRange}</p>
                </div>

                <div>
                  <strong className="text-white block mb-0.5 flex items-center gap-1.5">
                    <HelpCircle className="w-4 h-4 text-amber-400" />
                    1. Người dùng tham gia như thế nào?
                  </strong>
                  <p className="text-zinc-300 pl-5 leading-relaxed">
                    {selectedEvent.description}
                  </p>
                </div>

                <div>
                  <strong className="text-white block mb-0.5 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    2. Thể lệ & Cách áp dụng thực tế khi đặt đơn:
                  </strong>
                  <div className="ml-5 mt-1 bg-amber-950/30 p-2.5 rounded-lg border border-amber-500/30 text-amber-300 font-medium leading-relaxed">
                    {selectedEvent.rules}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 mt-6">
                <button
                  type="button"
                  onClick={() => setSelectedEvent(null)}
                  className="px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-zinc-400 hover:text-white bg-zinc-800 hover:bg-zinc-700 transition-colors cursor-pointer"
                >
                  Đóng
                </button>
                <Link
                  href={selectedEvent.ctaLink}
                  onClick={() => setSelectedEvent(null)}
                  className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-xl text-xs sm:text-sm font-black text-white bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 shadow-lg shadow-cyan-500/30 uppercase tracking-wide cursor-pointer"
                >
                  <span>Tham Gia Ngay</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </section>
  );
}
