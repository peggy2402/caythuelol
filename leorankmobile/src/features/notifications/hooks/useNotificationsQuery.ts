import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { queryKeys } from '@/core/query/query-keys';
import { notificationService } from '../services/notification.service';
import type { NotificationItem } from '../types/notification.types';

export function useNotificationsListQuery(enabled = true) {
  return useQuery({
    queryKey: queryKeys.notifications.list(),
    queryFn: () => notificationService.listNotifications(),
    enabled,
  });
}

export function useMarkNotificationReadMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => notificationService.markRead(id),
    onMutate: (id) => {
      qc.setQueryData<NotificationItem[]>(queryKeys.notifications.list(), (prev) =>
        prev ? prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)) : prev
      );
    },
  });
}

export function useMarkAllNotificationsReadMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => notificationService.markAllRead(),
    onMutate: () => {
      qc.setQueryData<NotificationItem[]>(queryKeys.notifications.list(), (prev) =>
        prev ? prev.map((n) => ({ ...n, isRead: true })) : prev
      );
    },
  });
}
