'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Bell, X, CheckCheck, Check } from 'lucide-react';
import { useLanguage } from '@/lib/i18n';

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

export default function NotificationDropdownPanel({
  notifications,
  unreadCount,
  onClose,
  onMarkOneRead,
  onMarkAllRead,
  isMarkingAll = false,
  positionClassName = 'absolute right-0 top-full mt-3 w-[calc(100vw-2rem)] sm:w-[440px] md:w-[480px] z-50',
  maxHeightClassName = 'max-h-[70vh] sm:max-h-[500px]',
}: NotificationDropdownPanelProps) {
  const { t } = useLanguage();
  const [filterTab, setFilterTab] = useState<'all' | 'unread'>('all');

  const computedUnread = useMemo(() => {
    const localUnread = notifications.filter((n) => n.isRead === false).length;
    return Math.max(unreadCount, localUnread);
  }, [notifications, unreadCount]);

  const displayedNotifications = useMemo(() => {
    if (filterTab === 'unread') {
      return notifications.filter((n) => n.isRead === false);
    }
    return notifications;
  }, [notifications, filterTab]);

  return (
    <motion.div
      {...DROPDOWN_MOTION}
      className={`${positionClassName} bg-zinc-900/95 backdrop-blur-2xl border border-white/10 rounded-2xl shadow-[0_24px_70px_rgba(0,0,0,0.88)] overflow-hidden origin-top-right`}
    >
      {/* Header */}
      <div className="px-4 sm:px-5 py-3.5 border-b border-white/10 bg-white/[0.02] flex items-center justify-between gap-2">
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

      {/* Filter Tabs: Tất cả / Chưa đọc */}
      <div className="px-4 sm:px-5 py-2 border-b border-white/[0.06] bg-zinc-950/40 flex items-center gap-2">
        <button
          type="button"
          onClick={() => setFilterTab('all')}
          className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
            filterTab === 'all'
              ? 'bg-white/12 text-white shadow-sm'
              : 'text-zinc-400 hover:text-white hover:bg-white/[0.05]'
          }`}
        >
          Tất cả ({notifications.length})
        </button>
        <button
          type="button"
          onClick={() => setFilterTab('unread')}
          className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
            filterTab === 'unread'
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

      {/* Notification List */}
      <div className={`${maxHeightClassName} overflow-y-auto custom-dark-scrollbar divide-y divide-white/[0.06]`}>
        {displayedNotifications.length === 0 ? (
          <div className="py-12 px-6 text-center flex flex-col items-center justify-center gap-2.5">
            <div className="w-11 h-11 rounded-2xl bg-zinc-800/80 border border-white/5 flex items-center justify-center text-zinc-500">
              {filterTab === 'unread' ? <CheckCheck className="w-5 h-5 text-emerald-400" /> : <Bell className="w-5 h-5" />}
            </div>
            <p className="text-zinc-400 text-sm font-medium">
              {filterTab === 'unread' ? 'Không có thông báo chưa đọc' : t('noNotifications')}
            </p>
          </div>
        ) : (
          displayedNotifications.map((noti, idx) => {
            const isUnread = noti.isRead === false;
            return (
              <Link
                href={noti.link || '#'}
                key={noti._id || idx}
                onClick={() => {
                  if (isUnread) onMarkOneRead(noti);
                  onClose();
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
          })
        )}
      </div>
    </motion.div>
  );
}
