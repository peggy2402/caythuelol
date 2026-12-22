import React, { useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import * as Haptics from 'expo-haptics';

import { useAuthStore } from '@/features/authentication/stores/auth.store';
import { useOrdersStore } from '@/features/orders/stores/order.store';
import { useWalletStore } from '@/features/wallet/stores/wallet.store';
import {
  connectLeoRankSocket,
  onLeoRankSocketEvent,
} from '@/infrastructure/realtime/socket.client';
import { mapNotificationItem } from '../services/notification.mapper';
import { showLocalAppNotification } from '../services/push-notifications.service';
import { useNotificationsStore } from '../stores/notification.store';

/**
 * Global Realtime Sync Bridge:
 * - Nhận trọn bộ thông báo realtime qua Socket.IO ('notification') giống bản Web
 * - Đồng bộ tức thì số dư ví ('balance_updated' / 'wallet_update')
 * - Đồng bộ chợ nhận đơn cho Booster ('booster_jobs_updated')
 * - Tự đồng bộ lại khi người dùng quay lại ứng dụng (AppState active)
 */
export function RealtimeSyncBridge(): React.ReactElement | null {
  const hydrated = useAuthStore((s) => s.hydrated);
  const authenticated = useAuthStore((s) => s.authenticated);
  const userId = useAuthStore((s) => s.user?.id);
  const userRole = useAuthStore((s) => s.user?.role);

  const seenIdsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (!hydrated || !authenticated || !userId) return;

    let mounted = true;

    void connectLeoRankSocket(userId);

    const timer = setTimeout(() => {
      if (!mounted) return;
      void useNotificationsStore.getState().refreshNotifications();
    }, 0);

    const offNotif = onLeoRankSocketEvent<unknown>('notification', (raw) => {
      if (!mounted) return;
      const mapped = mapNotificationItem(raw);
      useNotificationsStore.getState().prependNotification(mapped);

      if (!seenIdsRef.current.has(mapped.id)) {
        seenIdsRef.current.add(mapped.id);
        if (seenIdsRef.current.size > 200) {
          seenIdsRef.current.clear();
          seenIdsRef.current.add(mapped.id);
        }

        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
        void showLocalAppNotification({
          title: mapped.title,
          body: mapped.message,
          data: {
            type: mapped.type,
            link: mapped.link ?? undefined,
            orderId: mapped.orderId ?? undefined,
          },
        });
      }

      if (mapped.orderId || mapped.type === 'ORDER_UPDATE' || mapped.type === 'DISPUTE') {
        void useOrdersStore.getState().refreshOrders(userRole);
      }
      if (mapped.type === 'PAYMENT' || mapped.type === 'WALLET') {
        void useAuthStore.getState().refreshProfile();
        void useWalletStore.getState().refreshWallet();
      }
    });

    const handleBalanceUpdate = () => {
      if (!mounted) return;
      void useAuthStore.getState().refreshProfile();
      void useWalletStore.getState().refreshWallet();
    };

    const offBalance = onLeoRankSocketEvent('balance_updated', handleBalanceUpdate);
    const offWallet = onLeoRankSocketEvent('wallet_update', handleBalanceUpdate);

    const offJobs = onLeoRankSocketEvent('booster_jobs_updated', () => {
      if (!mounted || userRole !== 'BOOSTER') return;
      void useOrdersStore.getState().refreshMarketJobs();
    });

    let lastState = String(AppState.currentState ?? 'active');
    const appStateSub = AppState.addEventListener('change', (nextState) => {
      const nextStr = String(nextState ?? 'active');
      const resumed = lastState !== 'active' && nextStr === 'active';
      lastState = nextStr;
      if (!resumed || !mounted) return;

      void connectLeoRankSocket(userId);
      void useNotificationsStore.getState().refreshNotifications();
      void useAuthStore.getState().refreshProfile();
      if (userRole === 'BOOSTER') {
        void useOrdersStore.getState().refreshMarketJobs();
      }
    });

    return () => {
      mounted = false;
      clearTimeout(timer);
      offNotif();
      offBalance();
      offWallet();
      offJobs();
      appStateSub.remove();
    };
  }, [hydrated, authenticated, userId, userRole]);

  return null;
}
