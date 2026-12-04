import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { notificationService } from '@/features/notifications/services/notification.service';
import { useNotificationsStore } from '@/features/notifications/stores/notification.store';

describe('Integration — Notifications Store Optimistic Read Flow', () => {
  it('optimistically marks single and all notifications as read', async () => {
    const origMarkRead = notificationService.markRead;
    const origMarkAll = notificationService.markAllRead;
    const calledIds: string[] = [];
    let markedAll = false;

    notificationService.markRead = async (id: string) => {
      calledIds.push(id);
    };
    notificationService.markAllRead = async () => {
      markedAll = true;
    };

    try {
      useNotificationsStore.setState({
        notifications: [
          {
            id: 'n1',
            title: 'Đơn #1',
            message: 'Đã nhận đơn',
            type: 'ORDER',
            isRead: false,
            createdAt: new Date().toISOString(),
          },
          {
            id: 'n2',
            title: 'Đơn #2',
            message: 'Hoàn thành',
            type: 'ORDER',
            isRead: false,
            createdAt: new Date().toISOString(),
          },
        ],
      });

      await useNotificationsStore.getState().markNotificationRead('n1');
      assert.equal(calledIds[0], 'n1');
      assert.equal(useNotificationsStore.getState().notifications[0].isRead, true);
      assert.equal(useNotificationsStore.getState().notifications[1].isRead, false);

      await useNotificationsStore.getState().markAllNotificationsRead();
      assert.equal(markedAll, true);
      assert.equal(
        useNotificationsStore.getState().notifications.every((n) => n.isRead),
        true
      );
    } finally {
      notificationService.markRead = origMarkRead;
      notificationService.markAllRead = origMarkAll;
    }
  });
});
