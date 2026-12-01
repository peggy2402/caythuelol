'use client';

import { useState, useRef, useCallback } from 'react';
import { toast } from 'sonner';
import type { NotificationItem } from '@/components/NotificationDropdownPanel';

const PAGE_SIZE = 10;

interface UseNotificationsFeedOptions {
  onUnauthorized?: () => void;
}

export function useNotificationsFeed(options?: UseNotificationsFeedOptions) {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [totalCount, setTotalCount] = useState(0);
  const [filterTab, setFilterTab] = useState<'all' | 'unread'>('all');
  const [hasMore, setHasMore] = useState(false);
  const [isLoadingInitial, setIsLoadingInitial] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [isMarkingAllRead, setIsMarkingAllRead] = useState(false);

  const pageRef = useRef(1);
  const filterRef = useRef<'all' | 'unread'>('all');
  const loadingMoreRef = useRef(false);
  const hasMoreRef = useRef(false);

  const mergeFirstPage = useCallback((existing: NotificationItem[], fresh: NotificationItem[]) => {
    if (existing.length === 0) return fresh;
    const freshMap = new Map<string, NotificationItem>();
    for (const item of fresh) {
      if (item._id) freshMap.set(item._id, item);
    }
    const remainingOlder = existing.filter((item) => !item._id || !freshMap.has(item._id));
    return [...fresh, ...remainingOlder];
  }, []);

  const fetchFirstPage = useCallback(
    async (opts?: { filter?: 'all' | 'unread'; silent?: boolean; reset?: boolean }) => {
      const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
      if (!token) return;

      const targetFilter = opts?.filter ?? filterRef.current;
      const shouldReset = opts?.reset ?? false;

      if (!opts?.silent) {
        setIsLoadingInitial(true);
      }

      try {
        const res = await fetch(
          `/api/notifications?page=1&limit=${PAGE_SIZE}&filter=${targetFilter}&t=${Date.now()}`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        if (res.status === 401) {
          options?.onUnauthorized?.();
          return;
        }
        if (!res.ok) return;
        const data = await res.json();
        const incoming: NotificationItem[] = Array.isArray(data.notifications)
          ? data.notifications
          : [];

        if (shouldReset) {
          pageRef.current = 1;
          setNotifications(incoming);
          const nextHasMore = Boolean(data.hasMore);
          hasMoreRef.current = nextHasMore;
          setHasMore(nextHasMore);
        } else {
          // Khi polling nền: giữ nguyên các trang cũ user đã cuộn xuống, chỉ gộp trang 1 mới nhất lên đầu
          setNotifications((prev) => {
            const merged = mergeFirstPage(prev, incoming);
            const filteredTotal =
              targetFilter === 'unread'
                ? Number(data.unreadCount ?? 0)
                : Number(data.totalCount ?? merged.length);
            const nextHasMore =
              typeof data.hasMore === 'boolean'
                ? merged.length < filteredTotal
                : false;
            hasMoreRef.current = nextHasMore;
            setHasMore(nextHasMore);
            return merged;
          });
        }

        if (typeof data.unreadCount === 'number') {
          setUnreadCount(data.unreadCount);
        }
        if (typeof data.totalCount === 'number') {
          setTotalCount(data.totalCount);
        } else if (shouldReset) {
          setTotalCount(incoming.length);
        }
      } catch {
        // Ignore transient network errors
      } finally {
        if (!opts?.silent) {
          setIsLoadingInitial(false);
        }
      }
    },
    [mergeFirstPage, options]
  );

  const loadMore = useCallback(async () => {
    if (loadingMoreRef.current || !hasMoreRef.current) return;
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    if (!token) return;

    loadingMoreRef.current = true;
    setIsLoadingMore(true);

    const nextPage = pageRef.current + 1;
    const activeFilter = filterRef.current;

    try {
      const res = await fetch(
        `/api/notifications?page=${nextPage}&limit=${PAGE_SIZE}&filter=${activeFilter}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (!res.ok) return;
      const data = await res.json();
      const incoming: NotificationItem[] = Array.isArray(data.notifications)
        ? data.notifications
        : [];

      // Tránh race-condition nếu user đổi tab trong lúc đang fetch
      if (filterRef.current !== activeFilter) return;

      pageRef.current = nextPage;
      setNotifications((prev) => {
        const seen = new Set(prev.map((n) => n._id).filter(Boolean));
        const uniqueNew = incoming.filter((n) => !n._id || !seen.has(n._id));
        return [...prev, ...uniqueNew];
      });

      const nextHasMore = Boolean(data.hasMore) && incoming.length > 0;
      hasMoreRef.current = nextHasMore;
      setHasMore(nextHasMore);

      if (typeof data.unreadCount === 'number') {
        setUnreadCount(data.unreadCount);
      }
      if (typeof data.totalCount === 'number') {
        setTotalCount(data.totalCount);
      }
    } catch {
      // Ignore transient network errors
    } finally {
      loadingMoreRef.current = false;
      setIsLoadingMore(false);
    }
  }, []);

  const handleFilterChange = useCallback(
    (nextTab: 'all' | 'unread') => {
      if (filterRef.current === nextTab) return;
      filterRef.current = nextTab;
      setFilterTab(nextTab);
      pageRef.current = 1;
      hasMoreRef.current = false;
      setHasMore(false);
      fetchFirstPage({ filter: nextTab, reset: true });
    },
    [fetchFirstPage]
  );

  const prependRealtimeNotification = useCallback((data: NotificationItem) => {
    const normalized: NotificationItem = { ...data, isRead: data.isRead ?? false };
    setNotifications((prev) => {
      if (normalized._id && prev.some((n) => n._id === normalized._id)) {
        return prev;
      }
      if (filterRef.current === 'unread' && normalized.isRead) {
        return prev;
      }
      return [normalized, ...prev];
    });
    if (!normalized.isRead) {
      setUnreadCount((prev) => prev + 1);
    }
    setTotalCount((prev) => prev + 1);
  }, []);

  const handleMarkOneRead = useCallback(async (noti: NotificationItem) => {
    if (!noti?._id || noti.isRead) return;
    setNotifications((prev) => {
      if (filterRef.current === 'unread') {
        return prev.filter((item) => item._id !== noti._id);
      }
      return prev.map((item) => (item._id === noti._id ? { ...item, isRead: true } : item));
    });
    setUnreadCount((prev) => Math.max(0, prev - 1));
    try {
      const token = localStorage.getItem('token');
      await fetch(`/api/notifications/${noti._id}/read`, {
        method: 'PATCH',
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });
    } catch {}
  }, []);

  const handleMarkAllRead = useCallback(async () => {
    if (unreadCount === 0 && !notifications.some((n) => n.isRead === false)) return;
    setIsMarkingAllRead(true);
    setNotifications((prev) =>
      filterRef.current === 'unread' ? [] : prev.map((item) => ({ ...item, isRead: true }))
    );
    setUnreadCount(0);
    if (filterRef.current === 'unread') {
      hasMoreRef.current = false;
      setHasMore(false);
    }
    try {
      const token = localStorage.getItem('token');
      await fetch('/api/notifications', {
        method: 'PATCH',
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });
      toast.success('Đã đánh dấu tất cả thông báo là đã đọc');
    } catch {
      toast.error('Không thể cập nhật trạng thái thông báo');
    } finally {
      setIsMarkingAllRead(false);
    }
  }, [unreadCount, notifications]);

  return {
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
  };
}
