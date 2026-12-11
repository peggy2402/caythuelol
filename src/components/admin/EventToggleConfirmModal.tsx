'use client';

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Power,
  PowerOff,
  Mail,
  Bell,
  Loader2,
  X,
  ArrowRight,
  Send,
} from 'lucide-react';

export interface ToggleEventTarget {
  id: string;
  title: string;
  status: 'ACTIVE' | 'UPCOMING' | 'ENDED';
  startDate?: string;
  endDate?: string;
}

interface EventToggleConfirmModalProps {
  event: ToggleEventTarget | null;
  notifyUsers: boolean;
  onToggleNotify: (next: boolean) => void;
  isSubmitting: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export default function EventToggleConfirmModal({
  event,
  notifyUsers,
  onToggleNotify,
  isSubmitting,
  onClose,
  onConfirm,
}: EventToggleConfirmModalProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!event) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [event, isSubmitting, onClose]);

  if (!mounted) return null;

  const willActivate = event ? event.status !== 'ACTIVE' : false;
  const previewPrefix = willActivate ? 'SỰ KIỆN ĐÃ MỞ:' : 'TẠM DỪNG SỰ KIỆN:';

  const content = (
    <AnimatePresence>
      {event && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={(e) => {
            if (e.target === e.currentTarget && !isSubmitting) onClose();
          }}
          className="fixed inset-0 z-[100000] flex items-center justify-center p-3 sm:p-5 bg-black/80 backdrop-blur-md"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className={`relative w-full max-w-lg max-h-[min(90dvh,680px)] flex flex-col rounded-2xl sm:rounded-3xl bg-[#0d111a]/98 border shadow-2xl overflow-hidden ${
              willActivate
                ? 'border-emerald-500/40 shadow-[0_24px_75px_rgba(16,185,129,0.18)]'
                : 'border-amber-500/40 shadow-[0_24px_75px_rgba(245,158,11,0.18)]'
            }`}
          >
            {/* Close Button */}
            <button
              type="button"
              disabled={isSubmitting}
              onClick={onClose}
              aria-label="Đóng hộp thoại"
              className="absolute top-3.5 right-3.5 p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer disabled:opacity-50 touch-manipulation"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Body */}
            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain sidebar-scrollbar p-5 sm:p-6 space-y-4">
              {/* Contextual Icon Badge */}
              <div className="flex flex-col items-center text-center space-y-2.5 pt-1">
                <div
                  className={`w-12 h-12 rounded-2xl border flex items-center justify-center shadow-lg ${
                    willActivate
                      ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400 shadow-emerald-500/15'
                      : 'bg-amber-500/15 border-amber-500/40 text-amber-400 shadow-amber-500/15'
                  }`}
                >
                  {willActivate ? (
                    <Power className="w-6 h-6" />
                  ) : (
                    <PowerOff className="w-6 h-6" />
                  )}
                </div>

                <h3 className="text-base sm:text-lg font-extrabold text-white tracking-tight px-6">
                  {willActivate
                    ? 'Bật Sự Kiện & Phát Động Thông Báo?'
                    : 'Tắt Sự Kiện & Phát Động Thông Báo?'}
                </h3>

                <p className="text-xs sm:text-[13px] text-zinc-400 leading-relaxed">
                  {willActivate ? (
                    <>
                      Sự kiện <strong className="text-emerald-300">&ldquo;{event.title}&rdquo;</strong> sẽ được{' '}
                      <strong className="text-white">kích hoạt trở lại</strong> trên trang chủ LeoRank và mở quyền tham gia cho khách hàng.
                    </>
                  ) : (
                    <>
                      Sự kiện <strong className="text-amber-300">&ldquo;{event.title}&rdquo;</strong> sẽ{' '}
                      <strong className="text-white">tạm dừng hiển thị trên trang chủ</strong>, nhưng hệ thống vẫn phát động thông báo trạng thái tới người dùng.
                    </>
                  )}
                </p>
              </div>

              {/* Trạng thái chuyển đổi */}
              <div className="p-3 rounded-xl bg-zinc-950/85 border border-zinc-800/90 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-zinc-500 font-medium">Chuyển trạng thái:</span>
                <div className="inline-flex items-center gap-2 font-bold">
                  <span
                    className={`px-2 py-0.5 rounded-md text-[11px] ${
                      event.status === 'ACTIVE'
                        ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                        : 'bg-zinc-800 text-zinc-300 border border-zinc-700'
                    }`}
                  >
                    {event.status === 'ACTIVE'
                      ? 'Đang Bật'
                      : event.status === 'UPCOMING'
                        ? 'Sắp tới'
                        : 'Đang Tắt'}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
                  <span
                    className={`px-2 py-0.5 rounded-md text-[11px] ${
                      willActivate
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                        : 'bg-rose-500/15 text-rose-300 border border-rose-500/35'
                    }`}
                  >
                    {willActivate ? 'Đang Bật (ACTIVE)' : 'Đang Tắt (Tạm dừng)'}
                  </span>
                </div>
              </div>

              {/* Công tắc phát động gửi Email + Hệ thống LeoRank */}
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => onToggleNotify(!notifyUsers)}
                className={`w-full text-left p-3.5 rounded-2xl border transition-all cursor-pointer touch-manipulation disabled:opacity-60 ${
                  notifyUsers
                    ? 'bg-cyan-950/35 border-cyan-500/45 shadow-sm shadow-cyan-500/10'
                    : 'bg-zinc-950/70 border-zinc-800 hover:border-zinc-700'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-2">
                    <div className="text-xs sm:text-[13px] font-bold text-white leading-snug">
                      Phát động gửi đi tới Email &amp; Hệ thống LeoRank
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-cyan-500/15 border border-cyan-500/30 text-[10.5px] font-semibold text-cyan-300">
                        <Mail className="w-3 h-3 shrink-0" />
                        <span>Email người dùng</span>
                      </span>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-500/15 border border-amber-500/30 text-[10.5px] font-semibold text-amber-300">
                        <Bell className="w-3 h-3 shrink-0" />
                        <span>Thông báo hệ thống LeoRank</span>
                      </span>
                    </div>

                    {notifyUsers && (
                      <div className="text-[11px] text-zinc-400 leading-relaxed pt-0.5">
                        Tiêu đề phát đi:{' '}
                        <span className="text-zinc-200 font-semibold">
                          {previewPrefix} {event.title}
                        </span>
                      </div>
                    )}
                  </div>

                  <span
                    className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors mt-0.5 ${
                      notifyUsers ? 'bg-cyan-500' : 'bg-zinc-700'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                        notifyUsers ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </span>
                </div>
              </button>
            </div>

            {/* Footer Actions */}
            <div className="shrink-0 px-5 sm:px-6 py-3.5 border-t border-zinc-800/90 bg-zinc-950/90 flex items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={isSubmitting}
                onClick={onClose}
                className="px-4 py-2.5 rounded-xl bg-zinc-800/90 hover:bg-zinc-700 text-zinc-300 hover:text-white font-bold text-xs transition-colors cursor-pointer disabled:opacity-50 touch-manipulation"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={onConfirm}
                className={`inline-flex items-center gap-1.5 px-4 sm:px-5 py-2.5 rounded-xl font-black text-xs transition-all cursor-pointer disabled:opacity-60 touch-manipulation whitespace-nowrap shadow-lg ${
                  willActivate
                    ? 'bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-black shadow-emerald-500/20'
                    : 'bg-gradient-to-r from-amber-500 to-rose-500 hover:from-amber-400 hover:to-rose-400 text-white shadow-rose-500/20'
                }`}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                    <span>Đang xử lý...</span>
                  </>
                ) : (
                  <>
                    {notifyUsers ? (
                      <Send className="w-3.5 h-3.5 shrink-0" />
                    ) : willActivate ? (
                      <Power className="w-3.5 h-3.5 shrink-0" />
                    ) : (
                      <PowerOff className="w-3.5 h-3.5 shrink-0" />
                    )}
                    <span>
                      {willActivate
                        ? notifyUsers
                          ? 'Bật & Phát Động Ngay'
                          : 'Xác Nhận Bật Sự Kiện'
                        : notifyUsers
                          ? 'Tắt & Phát Động Ngay'
                          : 'Xác Nhận Tắt Sự Kiện'}
                    </span>
                  </>
                )}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  return createPortal(content, document.body);
}
