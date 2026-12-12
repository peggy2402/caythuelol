'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Sparkles,
  Clock,
  ChevronRight,
  ChevronDown,
  ArrowRight,
  CheckCircle2,
  Loader2,
  X,
  ShieldCheck,
  Users,
  AlertTriangle,
  PauseCircle,
} from 'lucide-react';
import { PromoEvent, PROMO_EVENTS, getPublicEvents, getPublicEventById } from '@/lib/events';
import { useJoinedEvents } from '@/hooks/useJoinedEvents';

const OPEN_EVENT_NOTI_MODAL_EVENT = 'leorank:open-event-notification-modal';

export interface EventNotificationPayload {
  eventId?: string;
  title?: string;
  message?: string;
  link?: string;
}

/**
 * Kiểm tra một thông báo có phải thông báo Sự Kiện (Broadcast Event) hay không.
 */
export function isEventNotification(noti?: {
  title?: string;
  link?: string;
  message?: string;
}): boolean {
  if (!noti) return false;
  const title = (noti.title || '').toLowerCase();
  const link = (noti.link || '').toLowerCase();
  return (
    title.includes('sự kiện mới:') ||
    title.includes('sự kiện đã mở:') ||
    title.includes('tạm dừng sự kiện:') ||
    title.includes('thông báo sự kiện:') ||
    title.includes('sự kiện:') ||
    link.includes('eventid=') ||
    link.includes('#events')
  );
}

function stripEventTitlePrefix(rawTitle: string): string {
  return rawTitle
    .replace(
      /^[^a-zA-Z0-9À-ỹ]*(?:tạm dừng sự kiện|thông báo sự kiện|sự kiện đã mở|sự kiện mới|sự kiện):\s*/i,
      '',
    )
    .trim();
}

function extractEventIdFromLink(link?: string): string | undefined {
  if (!link) return undefined;
  const match = link.match(/[?&]eventId=([^&#]+)/i);
  if (!match) return undefined;
  try {
    return decodeURIComponent(match[1]);
  } catch {
    return match[1];
  }
}

/**
 * Mở popup Card Sự Kiện từ bất kỳ đâu trong ứng dụng (NotificationDropdownPanel, /notifications...)
 */
export function openEventNotificationModal(payload: EventNotificationPayload) {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent<EventNotificationPayload>(OPEN_EVENT_NOTI_MODAL_EVENT, {
      detail: payload,
    })
  );
}

export default function EventNotificationModal() {
  const [mounted, setMounted] = useState(false);
  const [eventData, setEventData] = useState<PromoEvent | null>(null);
  const [loadingEvent, setLoadingEvent] = useState(false);
  const [showRules, setShowRules] = useState(false);
  const handledDeepLinkRef = useRef<string | null>(null);
  const { isEventJoined, joiningEventId, joinEvent } = useJoinedEvents();

  useEffect(() => {
    setMounted(true);
  }, []);

  const resolveEventFromPayload = useCallback(async (payload: EventNotificationPayload) => {
    setShowRules(false);
    setLoadingEvent(true);

    const targetEventId = payload.eventId || extractEventIdFromLink(payload.link);
    const cleanedTitle = stripEventTitlePrefix(payload.title || '');
    const cleanedTitleLower = cleanedTitle.toLowerCase();
    const isPausedHint =
      /[?&]status=ENDED\b/i.test(payload.link || '') ||
      /tạm dừng sự kiện/i.test(payload.title || '');

    try {
      const liveEvents = await getPublicEvents(true);
      const liveList = Array.isArray(liveEvents) ? liveEvents : [];

      let matched: PromoEvent | undefined;
      if (targetEventId) {
        // 1. Ưu tiên tìm trong danh sách sự kiện đang ACTIVE từ server
        matched = liveList.find((e) => e.id === targetEventId);
        // 2. Nếu không thấy (VD: sự kiện đã Tạm dừng / ENDED hoặc toàn bộ sự kiện đang tắt),
        //    LUÔN tra cứu trực tiếp từ server theo ID trước khi fallback sang dữ liệu mẫu!
        if (!matched) {
          const byId = await getPublicEventById(targetEventId);
          if (byId) matched = byId;
        }
      }
      if (!matched && cleanedTitleLower) {
        const searchPool = liveList.length > 0 ? liveList : isPausedHint ? [] : PROMO_EVENTS;
        matched =
          searchPool.find((e) => (e.title || '').trim().toLowerCase() === cleanedTitleLower) ||
          searchPool.find((e) => (e.title || '').trim().toLowerCase().includes(cleanedTitleLower)) ||
          searchPool.find((e) => cleanedTitleLower.includes((e.title || '').trim().toLowerCase()));
      }

      if (matched) {
        setEventData(matched);
      } else {
        // Fallback nếu sự kiện cũ không còn trong danh sách active nhưng vẫn có thông báo
        setEventData({
          id: targetEventId || `noti-evt-${Date.now()}`,
          title: cleanedTitle || payload.title || 'Sự kiện LeoRank',
          status: isPausedHint ? 'ENDED' : 'ACTIVE',
          badge: isPausedHint ? 'ĐÃ TẠM DỪNG' : 'SỰ KIỆN NỔI BẬT',
          discountHighlight: isPausedHint ? 'TẠM DỪNG ĐĂNG KÝ' : 'ƯU ĐÃI ĐẶC BIỆT',
          timeRange: isPausedHint ? 'Đã tạm dừng' : 'Đang diễn ra',
          description:
            payload.message || 'Tham gia ngay sự kiện để nhận ưu đãi hấp dẫn từ hệ thống LeoRank.',
          rules:
            'Áp dụng cho toàn bộ thành viên trên nền tảng LeoRank. Ưu đãi trích từ ngân sách hệ thống khi phát sinh giao dịch đủ điều kiện.',
          bannerImage:
            'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=1200&auto=format&fit=crop&q=80',
        });
      }
    } catch {
      setEventData({
        id: targetEventId || `noti-evt-${Date.now()}`,
        title: cleanedTitle || payload.title || 'Sự kiện LeoRank',
        status: isPausedHint ? 'ENDED' : 'ACTIVE',
        badge: isPausedHint ? 'ĐÃ TẠM DỪNG' : 'SỰ KIỆN NỔI BẬT',
        discountHighlight: isPausedHint ? 'TẠM DỪNG ĐĂNG KÝ' : 'ƯU ĐÃI ĐẶC BIỆT',
        timeRange: isPausedHint ? 'Đã tạm dừng' : 'Đang diễn ra',
        description:
          payload.message || 'Tham gia ngay sự kiện để nhận ưu đãi hấp dẫn từ hệ thống LeoRank.',
        bannerImage:
          'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=1200&auto=format&fit=crop&q=80',
      });
    } finally {
      setLoadingEvent(false);
    }
  }, []);

  useEffect(() => {
    const handleOpen = (e: Event) => {
      const custom = e as CustomEvent<EventNotificationPayload>;
      if (custom.detail) {
        resolveEventFromPayload(custom.detail);
      }
    };

    const handleCatalogRefresh = async () => {
      if (!eventData) return;
      try {
        const refreshed = await getPublicEvents(true);
        const found = refreshed.find((it) => it.id === eventData.id);
        if (found) setEventData(found);
      } catch {
        // Ignore
      }
    };

    window.addEventListener(OPEN_EVENT_NOTI_MODAL_EVENT, handleOpen);
    window.addEventListener('events-catalog-updated', handleCatalogRefresh);
    return () => {
      window.removeEventListener(OPEN_EVENT_NOTI_MODAL_EVENT, handleOpen);
      window.removeEventListener('events-catalog-updated', handleCatalogRefresh);
    };
  }, [resolveEventFromPayload, eventData]);

  // Hỗ trợ deep-link trực tiếp từ nút CTA trong Email (VD: https://www.leorankgg.vn/#events?eventId=...&status=ENDED)
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const checkUrlForEventDeepLink = () => {
      const combined = `${window.location.search || ''}${window.location.hash || ''}`;
      const deepEventId = extractEventIdFromLink(combined);
      if (!deepEventId) return;
      if (handledDeepLinkRef.current === combined) return;
      handledDeepLinkRef.current = combined;

      resolveEventFromPayload({
        eventId: deepEventId,
        link: combined,
      });
    };

    checkUrlForEventDeepLink();
    window.addEventListener('hashchange', checkUrlForEventDeepLink);
    return () => window.removeEventListener('hashchange', checkUrlForEventDeepLink);
  }, [resolveEventFromPayload]);

  // Đóng bằng phím ESC (khi không đang gửi API)
  useEffect(() => {
    if (!eventData && !loadingEvent) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !joiningEventId) {
        setEventData(null);
        setLoadingEvent(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [eventData, loadingEvent, joiningEventId]);

  if (!mounted || (!eventData && !loadingEvent)) return null;

  const isJoined = eventData ? isEventJoined(eventData.id) : false;
  const isJoining = Boolean(eventData && joiningEventId === eventData.id);
  const isPausedEvent = eventData?.status === 'ENDED';
  const bannerSrc =
    eventData?.bannerImage ||
    eventData?.bannerUrl ||
    'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=1200&auto=format&fit=crop&q=80';
  const badgeStr = eventData?.badge || 'SỰ KIỆN HOT';
  const discountStr =
    eventData?.discountHighlight ||
    (eventData?.type === 'DISCOUNT'
      ? 'GIẢM GIÁ ĐƠN'
      : eventData?.type === 'CASHBACK'
        ? 'HOÀN TIỀN VÍ'
        : 'ƯU ĐÃI ĐẶC BIỆT');
  const timeStr =
    eventData?.timeRange ||
    (eventData?.startDate && eventData?.endDate
      ? `${eventData.startDate} → ${eventData.endDate}`
      : 'Đang diễn ra');
  const rulesStr =
    eventData?.rules ||
    'Hệ thống tự động kích hoạt ưu đãi khi thỏa điều kiện giao dịch. Mọi thắc mắc vui lòng liên hệ hỗ trợ 24/7.';

  const content = (
    <AnimatePresence>
      <div
        onClick={(e) => {
          if (e.target === e.currentTarget && !joiningEventId) {
            setEventData(null);
            setLoadingEvent(false);
          }
        }}
        className="fixed inset-0 z-[100001] flex items-center justify-center p-3.5 sm:p-5 bg-black/80 backdrop-blur-md"
      >
        {loadingEvent && !eventData ? (
          <div className="w-full max-w-md rounded-2xl bg-[#0c1017] border border-cyan-500/30 p-8 flex flex-col items-center justify-center gap-3 shadow-2xl">
            <Loader2 className="w-8 h-8 animate-spin text-cyan-400" />
            <span className="text-xs font-semibold text-zinc-400">
              Đang tải thông tin sự kiện...
            </span>
          </div>
        ) : eventData ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.93, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.93, y: 16 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="relative w-full max-w-[430px] max-h-[min(90dvh,740px)] flex flex-col rounded-2xl bg-[#0c1017] border border-cyan-500/45 shadow-[0_24px_70px_rgba(0,0,0,0.85),0_0_30px_rgba(6,182,212,0.18)] overflow-hidden"
          >
            {/* Nút Đóng */}
            <button
              type="button"
              disabled={isJoining}
              onClick={() => setEventData(null)}
              aria-label="Đóng thông báo sự kiện"
              className="absolute top-3 right-3 z-20 p-1.5 rounded-full bg-black/65 hover:bg-black/85 border border-white/15 text-zinc-200 hover:text-white transition-colors cursor-pointer touch-manipulation disabled:opacity-50"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Banner Cover Image (Khớp giao diện Card Sự Kiện) */}
            <div className="relative h-48 sm:h-52 w-full shrink-0 overflow-hidden bg-zinc-950">
              <div
                className="absolute inset-0 bg-cover bg-center"
                style={{ backgroundImage: `url(${bannerSrc})` }}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0c1017] via-[#0c1017]/50 to-transparent" />

              <div className="absolute top-3 left-3 right-12 z-10 flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center gap-1.5 max-w-full px-3 py-1 rounded-full text-[10.5px] sm:text-[11px] font-extrabold uppercase tracking-wider bg-black/75 backdrop-blur-md text-cyan-300 border border-cyan-400/45 truncate">
                  <Sparkles className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                  <span className="truncate">{badgeStr}</span>
                </span>
                {isPausedEvent && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-rose-950/90 text-rose-300 border border-rose-500/50 backdrop-blur-md whitespace-nowrap">
                    <PauseCircle className="w-3 h-3 shrink-0" />
                    <span>Đã tạm dừng</span>
                  </span>
                )}
              </div>

              <div className="absolute bottom-3 left-3 right-3 z-10 flex items-end">
                <span className="inline-block max-w-full px-3 py-1 rounded-lg text-[10.5px] sm:text-[11px] font-extrabold uppercase tracking-wide text-amber-300 bg-amber-950/90 backdrop-blur-md border border-amber-500/50 shadow-md truncate">
                  {discountStr}
                </span>
              </div>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain custom-dark-scrollbar p-4 sm:p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-zinc-400">
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                  <span>{timeStr}</span>
                </span>
                {eventData.maxSlots && eventData.maxSlots > 0 ? (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-[10.5px] text-cyan-300 font-bold whitespace-nowrap shrink-0">
                    <Users className="w-3 h-3 shrink-0" />
                    <span>
                      {(eventData.joinedCount || 0).toLocaleString('vi-VN')}/{eventData.maxSlots.toLocaleString('vi-VN')} slot
                    </span>
                  </span>
                ) : typeof eventData.joinedCount === 'number' ? (
                  <span className="inline-flex items-center gap-1 text-[11px] text-zinc-400 whitespace-nowrap shrink-0">
                    <Users className="w-3 h-3 text-cyan-400 shrink-0" />
                    <span>{eventData.joinedCount.toLocaleString('vi-VN')} đã tham gia</span>
                  </span>
                ) : null}
              </div>

              <h3 className="text-lg sm:text-xl font-black text-cyan-300 uppercase leading-snug tracking-tight">
                {eventData.title}
              </h3>

              {isPausedEvent && (
                <div className="p-2.5 rounded-xl bg-rose-950/35 border border-rose-500/35 text-[11.5px] text-rose-200/95 leading-relaxed flex items-start gap-2">
                  <PauseCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  <span>
                    Sự kiện hiện đang tạm dừng nhận lượt tham gia mới trên LeoRank. Các ưu đãi đã áp dụng trên đơn hàng hợp lệ trước đó vẫn được bảo toàn.
                  </span>
                </div>
              )}

              <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
                {eventData.description}
              </p>

              {/* Khu vực Thể lệ chi tiết mở rộng khi bấm "Xem thể lệ" */}
              <AnimatePresence initial={false}>
                {showRules && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.2 }}
                    className="overflow-hidden"
                  >
                    <div className="mt-1 p-3 rounded-xl bg-amber-950/30 border border-amber-500/35 space-y-1.5">
                      <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-300">
                        <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                        <span>Thể lệ &amp; Điều kiện áp dụng</span>
                      </div>
                      <p className="text-xs text-amber-200/95 leading-relaxed">
                        {rulesStr}
                      </p>
                      <div className="pt-1 text-[10.5px] text-emerald-300/90 flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3 shrink-0" />
                        <span>Trích trực tiếp từ ngân sách hệ thống khi phát sinh giao dịch đủ điều kiện.</span>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Footer Actions: Xem thể lệ > & THAM GIA -> (hoặc ĐÃ THAM GIA / HẾT SLOT / HẾT NGÂN SÁCH) */}
            <div className="shrink-0 px-4 sm:px-5 py-3.5 sm:py-4 border-t border-zinc-800/90 bg-[#0a0e15] flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setShowRules((prev) => !prev)}
                className="text-xs sm:text-sm font-bold text-zinc-300 hover:text-white inline-flex items-center gap-1 transition-colors cursor-pointer py-1 touch-manipulation whitespace-nowrap shrink-0"
              >
                <span>{showRules ? 'Ẩn thể lệ' : 'Xem thể lệ'}</span>
                {showRules ? (
                  <ChevronDown className="w-4 h-4 shrink-0" />
                ) : (
                  <ChevronRight className="w-4 h-4 shrink-0" />
                )}
              </button>

              {isJoined ? (
                <button
                  type="button"
                  disabled
                  className="inline-flex items-center gap-1.5 px-4 sm:px-5 py-2 rounded-xl text-xs sm:text-sm font-black uppercase tracking-wider text-emerald-300 bg-emerald-500/15 border border-emerald-500/40 cursor-default whitespace-nowrap shrink-0"
                >
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Đã tham gia</span>
                </button>
              ) : isPausedEvent ? (
                <button
                  type="button"
                  disabled
                  className="inline-flex items-center gap-1.5 px-4 sm:px-5 py-2 rounded-xl text-xs sm:text-sm font-black uppercase tracking-wider text-zinc-300 bg-zinc-800/80 border border-zinc-700 cursor-not-allowed whitespace-nowrap shrink-0"
                >
                  <PauseCircle className="w-4 h-4 text-zinc-400 shrink-0" />
                  <span>Đã tạm dừng</span>
                </button>
              ) : eventData.isSlotsFull ? (
                <button
                  type="button"
                  disabled
                  className="inline-flex items-center gap-1.5 px-4 sm:px-5 py-2 rounded-xl text-xs sm:text-sm font-black uppercase tracking-wider text-rose-300 bg-rose-500/15 border border-rose-500/40 cursor-not-allowed whitespace-nowrap shrink-0"
                >
                  <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                  <span>Hết slot</span>
                </button>
              ) : eventData.isBudgetExhausted ? (
                <button
                  type="button"
                  disabled
                  className="inline-flex items-center gap-1.5 px-4 sm:px-5 py-2 rounded-xl text-xs sm:text-sm font-black uppercase tracking-wider text-rose-300 bg-rose-500/15 border border-rose-500/40 cursor-not-allowed whitespace-nowrap shrink-0"
                >
                  <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                  <span>Hết ngân sách</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={isJoining}
                  onClick={() => joinEvent(eventData)}
                  className="inline-flex items-center gap-1.5 px-5 sm:px-6 py-2.5 rounded-xl text-xs sm:text-sm font-black uppercase tracking-wider text-white bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 disabled:opacity-70 shadow-lg shadow-cyan-500/25 hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer touch-manipulation whitespace-nowrap shrink-0"
                >
                  {isJoining ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                      <span>Đang xử lý...</span>
                    </>
                  ) : (
                    <>
                      <span>Tham gia</span>
                      <ArrowRight className="w-4 h-4 shrink-0" />
                    </>
                  )}
                </button>
              )}
            </div>
          </motion.div>
        ) : null}
      </div>
    </AnimatePresence>
  );

  return createPortal(content, document.body);
}
