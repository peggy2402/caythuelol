'use client';

import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Bell, X, CheckCheck, Check, Loader2 } from 'lucide-react';
import { useLanguage } from '@/lib/i18n';
import {
  isEventNotification,
  openEventNotificationModal,
} from '@/components/home/EventNotificationModal';

export interface NotificationItem {
  _id?: string;
  title: string;
  message: string;
  link?: string;
  isRead?: boolean;
  createdAt?: string;
  type?: string;
  variant?: string;
}

interface NotificationDropdownPanelProps {
  notifications: NotificationItem[];
  unreadCount: number;
  totalCount?: number;
  filterTab?: 'all' | 'unread';
  onFilterChange?: (tab: 'all' | 'unread') => void;
  hasMore?: boolean;
  isLoadingInitial?: boolean;
  isLoadingMore?: boolean;
  onLoadMore?: () => void;
  onClose: () => void;
  onMarkOneRead: (noti: NotificationItem) => void;
  onMarkAllRead: () => Promise<void> | void;
  isMarkingAll?: boolean;
  positionClassName?: string;
  maxHeightClassName?: string;
}

const DROPDOWN_MOTION = {
  initial: { opacity: 0, y: -8, scale: 0.96 },
  animate: { opacity: 1, y: 0, scale: 1 },
  exit: { opacity: 0, y: -6, scale: 0.96 },
  transition: { duration: 0.18, ease: [0.22, 1, 0.36, 1] as const },
};

function NotificationSkeletonRows({ count = 2 }: { count?: number }) {
  return (
    <>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="px-4 sm:px-5 py-3.5 sm:py-4 animate-pulse space-y-2">
          <div className="flex items-center justify-between gap-3">
            <div className="h-3.5 w-3/5 rounded-md bg-zinc-800/90" />
            <div className="h-4 w-14 rounded-full bg-zinc-800/70" />
          </div>
          <div className="h-3 w-full rounded-md bg-zinc-800/60" />
          <div className="h-3 w-4/5 rounded-md bg-zinc-800/50" />
          <div className="h-2.5 w-24 rounded-md bg-zinc-800/40 pt-1" />
        </div>
      ))}
    </>
  );
}

export default function NotificationDropdownPanel({
  notifications,
  unreadCount,
  totalCount,
  filterTab: controlledFilterTab,
  onFilterChange,
  hasMore = false,
  isLoadingInitial = false,
  isLoadingMore = false,
  onLoadMore,
  onClose,
  onMarkOneRead,
  onMarkAllRead,
  isMarkingAll = false,
  positionClassName = 'absolute right-0 top-full mt-2.5 w-[min(440px,calc(100vw-1.5rem))] z-50',
  maxHeightClassName = 'max-h-[min(600px,calc(100dvh-6.25rem))]',
}: NotificationDropdownPanelProps) {
  const { t } = useLanguage();
  const [internalFilterTab, setInternalFilterTab] = useState<'all' | 'unread'>('all');
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);

  const activeFilterTab = controlledFilterTab ?? internalFilterTab;

  const handleTabClick = (tab: 'all' | 'unread') => {
    if (onFilterChange) {
      onFilterChange(tab);
    } else {
      setInternalFilterTab(tab);
    }
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = 0;
    }
  };

  const computedUnread = useMemo(() => {
    const localUnread = notifications.filter((n) => n.isRead === false).length;
    return Math.max(unreadCount, localUnread);
  }, [notifications, unreadCount]);

  const computedTotal = useMemo(() => {
    if (typeof totalCount === 'number' && totalCount >= notifications.length) {
      return totalCount;
    }
    return notifications.length;
  }, [totalCount, notifications.length]);

  const displayedNotifications = useMemo(() => {
    if (activeFilterTab === 'unread') {
      return notifications.filter((n) => n.isRead === false);
    }
    return notifications;
  }, [notifications, activeFilterTab]);

  // IntersectionObserver giống cơ chế Facebook: tự động tải thêm trang kế tiếp khi cuộn gần đáy
  useEffect(() => {
    if (!onLoadMore || !hasMore || isLoadingMore || isLoadingInitial) return;
    const rootEl = scrollContainerRef.current;
    const targetEl = sentinelRef.current;
    if (!rootEl || !targetEl) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          onLoadMore();
        }
      },
      {
        root: rootEl,
        rootMargin: '80px',
        threshold: 0.01,
      }
    );

    observer.observe(targetEl);
    return () => observer.disconnect();
  }, [onLoadMore, hasMore, isLoadingMore, isLoadingInitial, displayedNotifications.length]);

  // Fallback onScroll cho các trình duyệt mobile khi cuộn nhanh
  const handleScroll = useCallback(() => {
    if (!onLoadMore || !hasMore || isLoadingMore || isLoadingInitial) return;
    const el = scrollContainerRef.current;
    if (!el) return;
    const distanceToBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    if (distanceToBottom < 100) {
      onLoadMore();
    }
  }, [onLoadMore, hasMore, isLoadingMore, isLoadingInitial]);

  // Đóng dropdown khi bấm phím ESC
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return (
    <motion.div
      {...DROPDOWN_MOTION}
      className={`${positionClassName} ${maxHeightClassName} flex flex-col bg-[#0e1016]/98 backdrop-blur-2xl border border-zinc-800/95 rounded-2xl shadow-[0_24px_70px_rgba(0,0,0,0.92)] overflow-hidden origin-top-right`}
    >
      {/* Header (cố định trên cùng, không bị cắt) */}
      <div className="shrink-0 px-4 sm:px-5 py-3 border-b border-zinc-800/90 bg-zinc-900/60 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-blue-500/15 border border-blue-500/25 flex items-center justify-center text-blue-400 shrink-0">
            <Bell className="w-4 h-4" />
          </div>
          <span className="font-bold text-white text-base tracking-tight truncate">
            {t('notifications')}
          </span>
          {computedUnread > 0 && (
            <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 font-mono shrink-0">
              {computedUnread} mới
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            disabled={computedUnread === 0 || isMarkingAll}
            onClick={() => onMarkAllRead()}
            title="Đánh dấu tất cả là đã đọc"
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              computedUnread > 0
                ? 'bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 border border-cyan-500/30 cursor-pointer active:scale-95'
                : 'bg-white/[0.03] text-zinc-500 border border-white/5 cursor-default'
            }`}
          >
            <CheckCheck className="w-3.5 h-3.5 shrink-0" />
            <span className="whitespace-nowrap">
              {computedUnread > 0 ? 'Đọc tất cả' : 'Đã đọc tất cả'}
            </span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            aria-label="Đóng"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Filter Tabs: Tất cả / Chưa đọc (cố định, không cuộn) */}
      <div className="shrink-0 px-4 sm:px-5 py-2 border-b border-zinc-800/80 bg-zinc-950/70 flex items-center gap-2">
        <button
          type="button"
          onClick={() => handleTabClick('all')}
          className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
            activeFilterTab === 'all'
              ? 'bg-white/12 text-white shadow-sm'
              : 'text-zinc-400 hover:text-white hover:bg-white/[0.05]'
          }`}
        >
          Tất cả ({computedTotal})
        </button>
        <button
          type="button"
          onClick={() => handleTabClick('unread')}
          className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
            activeFilterTab === 'unread'
              ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
              : 'text-zinc-400 hover:text-white hover:bg-white/[0.05]'
          }`}
        >
          <span>Chưa đọc</span>
          <span
            className={`px-1.5 py-0.2 rounded-md text-[10px] font-mono ${
              computedUnread > 0
                ? 'bg-cyan-500/25 text-cyan-200'
                : 'bg-white/10 text-zinc-400'
            }`}
          >
            {computedUnread}
          </span>
        </button>
      </div>

      {/* Notification List (Tự co giãn theo chiều cao màn hình, luôn chừa chỗ cho Footer) */}
      <div
        ref={scrollContainerRef}
        onScroll={handleScroll}
        className="flex-1 min-h-0 overflow-y-auto overscroll-contain custom-dark-scrollbar divide-y divide-white/[0.06]"
      >
        {isLoadingInitial ? (
          <NotificationSkeletonRows count={3} />
        ) : displayedNotifications.length === 0 ? (
          <div className="py-12 px-6 text-center flex flex-col items-center justify-center gap-2.5">
            <div className="w-11 h-11 rounded-2xl bg-zinc-800/80 border border-white/5 flex items-center justify-center text-zinc-500">
              {activeFilterTab === 'unread' ? (
                <CheckCheck className="w-5 h-5 text-emerald-400" />
              ) : (
                <Bell className="w-5 h-5" />
              )}
            </div>
            <p className="text-zinc-400 text-sm font-medium">
              {activeFilterTab === 'unread' ? 'Không có thông báo chưa đọc' : t('noNotifications')}
            </p>
          </div>
        ) : (
          <>
            {displayedNotifications.map((noti, idx) => {
              const isUnread = noti.isRead === false;
              const isEventNoti = isEventNotification(noti);
              return (
                <Link
                  href={isEventNoti ? '#' : (noti.link || '#')}
                  key={noti._id || idx}
                  onClick={(e) => {
                    if (isUnread) onMarkOneRead(noti);
                    onClose();
                    if (isEventNoti) {
                      e.preventDefault();
                      openEventNotificationModal({
                        title: noti.title,
                        message: noti.message,
                        link: noti.link,
                      });
                    }
                  }}
                  className={`block px-4 sm:px-5 py-3.5 sm:py-4 transition-all border-l-[3px] ${
                    isUnread
                      ? 'bg-blue-500/[0.09] hover:bg-blue-500/[0.14] border-l-cyan-400'
                      : 'bg-transparent hover:bg-white/[0.04] border-l-transparent opacity-75 hover:opacity-100'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3 mb-1.5">
                    <div
                      className={`text-sm leading-snug ${
                        isUnread ? 'font-extrabold text-white' : 'font-semibold text-zinc-300'
                      }`}
                    >
                      {noti.title}
                    </div>
                    {isUnread ? (
                      <span className="inline-flex items-center gap-1.5 shrink-0 mt-0.5 px-2 py-0.5 rounded-full bg-cyan-500/15 border border-cyan-500/30 text-[10px] font-bold text-cyan-300">
                        <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.9)]" />
                        Chưa đọc
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 shrink-0 mt-0.5 text-[10px] font-medium text-zinc-500">
                        <Check className="w-3 h-3" />
                        Đã đọc
                      </span>
                    )}
                  </div>

                  <p
                    className={`text-[13px] leading-relaxed break-words ${
                      isUnread ? 'text-zinc-200' : 'text-zinc-400'
                    }`}
                  >
                    {noti.message}
                  </p>

                  <div className="text-[11px] text-zinc-400/90 font-medium mt-2">
                    {noti.createdAt
                      ? new Date(noti.createdAt).toLocaleString('vi-VN', {
                          hour: '2-digit',
                          minute: '2-digit',
                          day: '2-digit',
                          month: '2-digit',
                          year: 'numeric',
                        })
                      : 'Vừa xong'}
                  </div>
                </Link>
              );
            })}

            {/* Sentinel & Trạng thái tải thêm khi cuộn xuống */}
            {isLoadingMore && (
              <div>
                <NotificationSkeletonRows count={2} />
                <div className="py-2.5 px-4 flex items-center justify-center gap-2 text-xs text-cyan-300/90 font-medium">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Đang tải thêm thông báo...</span>
                </div>
              </div>
            )}

            {hasMore && !isLoadingMore && (
              <div ref={sentinelRef} className="h-6 w-full" aria-hidden="true" />
            )}

            {!hasMore && !isLoadingMore && displayedNotifications.length > 0 && (
              <div className="py-3 px-4 text-center text-[11px] text-zinc-500 font-medium">
                Bạn đã xem hết tất cả thông báo
              </div>
            )}
          </>
        )}
      </div>

      {/* Footer dẫn tới trang Thông báo toàn màn hình (luôn ghim chắc chắn bên trong viewport) */}
      <div className="shrink-0 border-t border-zinc-800/90 bg-zinc-950 px-4 py-2.5 text-center">
        <Link
          href="/notifications"
          onClick={onClose}
          className="text-xs font-bold text-cyan-400 hover:text-cyan-300 transition-colors inline-flex items-center gap-1"
        >
          <span>Xem tất cả thông báo</span>
        </Link>
      </div>
    </motion.div>
  );
}
