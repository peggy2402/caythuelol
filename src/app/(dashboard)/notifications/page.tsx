'use client';

import React, { useEffect, useRef, useMemo } from 'react';
import Link from 'next/link';
import {
  Bell,
  CheckCheck,
  Check,
  Loader2,
  RefreshCw,
  Clock,
  ChevronRight,
  Inbox,
} from 'lucide-react';
import BackButton from '@/components/BackButton';
import { useNotificationsFeed } from '@/hooks/useNotificationsFeed';
import { socket } from '@/lib/socket';
import {
  isEventNotification,
  openEventNotificationModal,
} from '@/components/home/EventNotificationModal';

function NotificationPageSkeleton() {
  return (
    <div className="space-y-2.5 animate-pulse">
      {Array.from({ length: 6 }).map((_, i) => (
        <div
          key={i}
          className="rounded-2xl border border-zinc-800/80 bg-zinc-900/60 p-4 space-y-2.5"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="h-4 w-3/5 rounded-md bg-zinc-800" />
            <div className="h-5 w-16 rounded-full bg-zinc-800/80" />
          </div>
          <div className="h-3.5 w-full rounded-md bg-zinc-800/60" />
          <div className="h-3.5 w-4/5 rounded-md bg-zinc-800/50" />
          <div className="h-3 w-28 rounded-md bg-zinc-800/40" />
        </div>
      ))}
    </div>
  );
}

export default function NotificationsPage() {
  const {
    notifications,
    unreadCount,
    totalCount,
    filterTab,
    hasMore,
    isLoadingInitial,
    isLoadingMore,
    isMarkingAllRead,
    fetchFirstPage,
    loadMore,
    handleFilterChange,
    prependRealtimeNotification,
    handleMarkOneRead,
    handleMarkAllRead,
  } = useNotificationsFeed();

  const sentinelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    if (!token) {
      window.location.href = '/login?redirect=/notifications';
      return;
    }

    fetchFirstPage({ reset: true });

    const handleRealtimeNoti = (data: any) => {
      prependRealtimeNotification(data);
    };
    socket.on('notification', handleRealtimeNoti);
    return () => {
      socket.off('notification', handleRealtimeNoti);
    };
  }, [fetchFirstPage, prependRealtimeNotification]);

  // Infinite scroll tự động tải thêm khi cuộn gần đáy trang
  useEffect(() => {
    if (!hasMore || isLoadingMore || isLoadingInitial) return;
    const sentinel = sentinelRef.current;
    if (!sentinel) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          loadMore();
        }
      },
      { rootMargin: '160px' },
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [hasMore, isLoadingMore, isLoadingInitial, loadMore]);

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
    if (filterTab === 'unread') {
      return notifications.filter((n) => n.isRead === false);
    }
    return notifications;
  }, [notifications, filterTab]);

  return (
    <div className="max-w-3xl mx-auto space-y-5 pb-14 animate-fade-in">
      {/* Top Action Bar với BackButton dùng chung */}
      <div className="flex items-center justify-between gap-3">
        <BackButton fallbackUrl="/dashboard" label="Quay lại" />

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => fetchFirstPage({ reset: true })}
            disabled={isLoadingInitial}
            title="Tải lại thông báo"
            className="p-2.5 rounded-xl bg-zinc-900/90 border border-white/10 text-zinc-400 hover:text-white hover:border-zinc-700 transition-colors cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${isLoadingInitial ? 'animate-spin text-cyan-400' : ''}`} />
          </button>

          {computedUnread > 0 && (
            <button
              type="button"
              onClick={handleMarkAllRead}
              disabled={isMarkingAllRead}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/35 text-cyan-300 text-xs font-bold transition-all cursor-pointer disabled:opacity-50"
            >
              {isMarkingAllRead ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <CheckCheck className="w-3.5 h-3.5" />
              )}
              <span>Đọc tất cả</span>
            </button>
          )}
        </div>
      </div>

      {/* Header & Filter Tabs */}
      <div className="rounded-2xl bg-zinc-900/75 border border-white/10 p-4 sm:p-5 backdrop-blur-md space-y-4 shadow-xl">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-blue-500/15 border border-blue-500/30 flex items-center justify-center text-blue-400 shrink-0 shadow-inner shadow-blue-500/10">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg sm:text-xl font-black text-white tracking-tight">
                  Thông báo
                </h1>
                {computedUnread > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-cyan-500/20 border border-cyan-500/40 text-cyan-300 text-[11px] font-extrabold font-mono">
                    {computedUnread} mới
                  </span>
                )}
              </div>
              <p className="text-xs text-zinc-400 mt-0.5">
                Cập nhật đơn hàng, tiến độ cày rank, khiếu nại và biến động ví theo thời gian thực.
              </p>
            </div>
          </div>
        </div>

        {/* Tabs lọc Tất cả / Chưa đọc */}
        <div className="flex items-center gap-2 pt-1 border-t border-white/5">
          <button
            type="button"
            onClick={() => handleFilterChange('all')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all inline-flex items-center gap-1.5 cursor-pointer ${
              filterTab === 'all'
                ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30'
                : 'bg-zinc-950/70 border border-zinc-800 text-zinc-400 hover:text-white'
            }`}
          >
            <span>Tất cả</span>
            <span
              className={`px-1.5 py-0.2 rounded-md font-mono text-[10.5px] ${
                filterTab === 'all' ? 'bg-white/20 text-white' : 'bg-zinc-800 text-zinc-400'
              }`}
            >
              {computedTotal}
            </span>
          </button>

          <button
            type="button"
            onClick={() => handleFilterChange('unread')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all inline-flex items-center gap-1.5 cursor-pointer ${
              filterTab === 'unread'
                ? 'bg-cyan-600 text-white shadow-md shadow-cyan-600/30'
                : 'bg-zinc-950/70 border border-zinc-800 text-zinc-400 hover:text-white'
            }`}
          >
            <span>Chưa đọc</span>
            <span
              className={`px-1.5 py-0.2 rounded-md font-mono text-[10.5px] ${
                filterTab === 'unread' ? 'bg-white/20 text-white' : 'bg-zinc-800 text-zinc-400'
              }`}
            >
              {computedUnread}
            </span>
          </button>
        </div>
      </div>

      {/* Danh sách thông báo */}
      {isLoadingInitial ? (
        <NotificationPageSkeleton />
      ) : displayedNotifications.length === 0 ? (
        <div className="rounded-2xl bg-zinc-900/50 border border-white/5 py-16 px-6 text-center space-y-3">
          <div className="w-14 h-14 rounded-2xl bg-zinc-800/80 border border-zinc-700/60 flex items-center justify-center mx-auto text-zinc-500">
            <Inbox className="w-7 h-7" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white">
              {filterTab === 'unread' ? 'Không có thông báo chưa đọc' : 'Chưa có thông báo nào'}
            </h3>
            <p className="text-xs text-zinc-400 mt-1 max-w-sm mx-auto">
              {filterTab === 'unread'
                ? 'Bạn đã đọc hết toàn bộ thông báo mới nhất. Tuyệt vời!'
                : 'Mọi cập nhật về đơn hàng, giao dịch và hệ thống sẽ xuất hiện tại đây.'}
            </p>
          </div>
        </div>
      ) : (
        <div className="space-y-2.5">
          {displayedNotifications.map((noti, idx) => {
            const isUnread = noti.isRead === false;
            const isEventNoti = isEventNotification(noti);
            const href = isEventNoti ? '#' : (noti.link || '/orders');

            return (
              <Link
                key={noti._id || idx}
                href={href}
                onClick={(e) => {
                  handleMarkOneRead(noti);
                  if (isEventNoti) {
                    e.preventDefault();
                    openEventNotificationModal({
                      title: noti.title,
                      message: noti.message,
                      link: noti.link,
                    });
                  }
                }}
                className={`group block rounded-2xl border p-4 transition-all active:scale-[0.99] ${
                  isUnread
                    ? 'bg-gradient-to-r from-cyan-950/35 via-zinc-900/95 to-zinc-900/90 border-cyan-500/35 border-l-4 border-l-cyan-400 shadow-lg shadow-cyan-950/20'
                    : 'bg-zinc-900/60 border-zinc-800/80 hover:border-zinc-700 hover:bg-zinc-900/90'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <h3
                    className={`text-sm font-bold leading-snug group-hover:text-cyan-300 transition-colors ${
                      isUnread ? 'text-white' : 'text-zinc-300'
                    }`}
                  >
                    {noti.title}
                  </h3>

                  <span
                    className={`shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-bold border whitespace-nowrap ${
                      isUnread
                        ? 'bg-cyan-500/15 text-cyan-300 border-cyan-500/35'
                        : 'bg-zinc-950/70 text-zinc-500 border-zinc-800'
                    }`}
                  >
                    {isUnread ? (
                      <>
                        <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
                        <span>Chưa đọc</span>
                      </>
                    ) : (
                      <>
                        <Check className="w-3 h-3" />
                        <span>Đã đọc</span>
                      </>
                    )}
                  </span>
                </div>

                <p
                  className={`text-xs sm:text-[13px] leading-relaxed mt-1.5 break-words ${
                    isUnread ? 'text-zinc-200' : 'text-zinc-400'
                  }`}
                >
                  {noti.message}
                </p>

                <div className="flex items-center justify-between gap-2 mt-3 pt-2 border-t border-white/5 text-[11px] text-zinc-500">
                  <span className="inline-flex items-center gap-1 font-mono">
                    <Clock className="w-3 h-3 text-zinc-600" />
                    {noti.createdAt
                      ? new Date(noti.createdAt).toLocaleString('vi-VN', {
                          hour: '2-digit',
                          minute: '2-digit',
                          day: '2-digit',
                          month: '2-digit',
                          year: 'numeric',
                        })
                      : 'Vừa xong'}
                  </span>
                  <span className="inline-flex items-center gap-0.5 text-zinc-400 group-hover:text-cyan-400 font-semibold transition-colors">
                    <span>Xem chi tiết</span>
                    <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                  </span>
                </div>
              </Link>
            );
          })}

          {isLoadingMore && (
            <div className="py-4 flex items-center justify-center gap-2 text-xs text-cyan-300 font-semibold">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Đang tải thêm thông báo...</span>
            </div>
          )}

          {hasMore && !isLoadingMore && (
            <div ref={sentinelRef} className="pt-2 flex justify-center">
              <button
                type="button"
                onClick={loadMore}
                className="px-4 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs font-bold text-zinc-300 hover:text-white hover:border-zinc-700 transition-colors cursor-pointer"
              >
                Tải thêm thông báo cũ
              </button>
            </div>
          )}

          {!hasMore && !isLoadingMore && displayedNotifications.length > 0 && (
            <div className="py-4 text-center text-xs text-zinc-500 font-medium">
              Bạn đã xem hết tất cả thông báo
            </div>
          )}
        </div>
      )}
    </div>
  );
}
