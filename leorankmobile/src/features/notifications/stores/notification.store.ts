import { create } from 'zustand';

import { registerSessionResetListener } from '@/core/auth/session-reset';
import { toErrorMessage } from '@/core/errors';
import { logger } from '@/core/logger/logger';
import { notificationService } from '../services/notification.service';
import type { NotificationItem } from '../types/notification.types';

interface NotificationsStoreState {
  notifications: NotificationItem[];
  loading: boolean;
  error: string | null;

  refreshNotifications: () => Promise<void>;
  prependNotification: (item: NotificationItem) => void;
  markNotificationRead: (id: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  reset: () => void;
}

const INITIAL_STATE = {
  notifications: [] as NotificationItem[],
  loading: false,
  error: null as string | null,
};

export const useNotificationsStore = create<NotificationsStoreState>((set) => ({
  ...INITIAL_STATE,

  refreshNotifications: async () => {
    set({ loading: true, error: null });
    try {
      const notifications = await notificationService.listNotifications();
      set({ notifications, loading: false });
    } catch (err) {
      const message = toErrorMessage(err, 'Không thể tải thông báo.');
      logger.warn('Notifications', 'Failed to load notifications', { message });
      set({ loading: false, error: message });
    }
  },

  prependNotification: (item) => {
    set((state) => {
      const exists = state.notifications.some((n) => n.id === item.id);
      if (exists) {
        return {
          notifications: state.notifications.map((n) => (n.id === item.id ? item : n)),
        };
      }
      return {
        notifications: [item, ...state.notifications].slice(0, 100),
      };
    });
  },

  markNotificationRead: async (id) => {
    set((state) => ({
      notifications: state.notifications.map((n) => (n.id === id ? { ...n, isRead: true } : n)),
    }));
    try {
      await notificationService.markRead(id);
    } catch (err) {
      logger.debug('Notifications', 'Optimistic mark-read API failed', {
        id,
        message: toErrorMessage(err),
      });
    }
  },

  markAllNotificationsRead: async () => {
    set((state) => ({
      notifications: state.notifications.map((n) => ({ ...n, isRead: true })),
    }));
    try {
      await notificationService.markAllRead();
    } catch (err) {
      logger.debug('Notifications', 'Optimistic mark-all-read API failed', {
        message: toErrorMessage(err),
      });
    }
  },

  reset: () => set({ ...INITIAL_STATE }),
}));

registerSessionResetListener(() => {
  useNotificationsStore.getState().reset();
});

