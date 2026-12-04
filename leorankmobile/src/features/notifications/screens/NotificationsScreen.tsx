import React, { useCallback, useEffect } from 'react';
import {
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CheckCheck, Inbox } from 'lucide-react-native';

import { Colors, Radius, Spacing } from '@/design-system';
import { EmptyState } from '@/shared/components/ui/EmptyState';
import { NotificationRow } from '../components/NotificationRow';
import { useNotificationsStore } from '../stores/notification.store';
import type { NotificationItem } from '../types/notification.types';

export function NotificationsScreen() {
  const router = useRouter();
  const notifications = useNotificationsStore((s) => s.notifications);
  const loading = useNotificationsStore((s) => s.loading);
  const refreshNotifications = useNotificationsStore((s) => s.refreshNotifications);
  const markNotificationRead = useNotificationsStore((s) => s.markNotificationRead);
  const markAllNotificationsRead = useNotificationsStore((s) => s.markAllNotificationsRead);

  useEffect(() => {
    void refreshNotifications();
  }, [refreshNotifications]);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const handlePressItem = useCallback(
    (item: NotificationItem) => {
      if (!item.isRead) {
        void markNotificationRead(item.id);
      }
      if (item.orderId) {
        router.push({ pathname: '/order/[id]', params: { id: item.orderId } });
      }
    },
    [markNotificationRead, router]
  );

  const renderItem = useCallback(
    ({ item }: { item: NotificationItem }) => (
      <NotificationRow item={item} onPress={handlePressItem} />
    ),
    [handlePressItem]
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Thông báo</Text>
          <Text style={styles.subtitle}>
            {unreadCount > 0
              ? `Bạn có ${unreadCount} thông báo chưa đọc`
              : 'Mọi thông báo đã được cập nhật'}
          </Text>
        </View>

        {unreadCount > 0 ? (
          <Pressable
            onPress={() => void markAllNotificationsRead()}
            style={({ pressed }) => [
              styles.markAllBtn,
              pressed ? styles.pressed : null,
            ]}
          >
            <CheckCheck size={14} color={Colors.cyan} />
            <Text style={styles.markAllText}>Đọc tất cả</Text>
          </Pressable>
        ) : null}
      </View>

      <View style={styles.listWrap}>
        <FlashList
          data={notifications}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={loading}
              onRefresh={() => void refreshNotifications()}
              tintColor={Colors.cyan}
            />
          }
          ListEmptyComponent={
            <EmptyState
              icon={<Inbox size={30} color={Colors.textMuted} />}
              title="Chưa có thông báo mới"
              description="Tiến độ đơn hàng, tin nhắn mới và biến động số dư sẽ hiển thị tại đây."
            />
          }
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.bg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  title: {
    fontSize: 20,
    fontWeight: '900',
    color: Colors.textPrimary,
  },
  subtitle: {
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 2,
  },
  markAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: Radius.full,
    backgroundColor: Colors.cyanBg,
    borderWidth: 1,
    borderColor: Colors.cyanBorder,
  },
  markAllText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.cyan,
  },
  listWrap: {
    flex: 1,
  },
  listContent: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xxl,
  },
  pressed: {
    opacity: 0.85,
  },
});
