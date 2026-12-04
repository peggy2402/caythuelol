import { apiClient, asArray, asRecord } from '@/core/api';
import type { NotificationItem } from '../types/notification.types';
import { mapNotificationItem } from './notification.mapper';

export const notificationService = {
  async listNotifications(): Promise<NotificationItem[]> {
    const res = await apiClient.get('/notifications');
    const list = Array.isArray(res)
      ? res
      : asArray(asRecord(res).notifications ?? asRecord(res).data);
    return list.map(mapNotificationItem);
  },

  async markRead(id: string): Promise<void> {
    await apiClient.patch(`/notifications/${id}/read`);
  },

  async markAllRead(): Promise<void> {
    await apiClient.patch('/notifications');
  },
};
