import React, { memo, useCallback, useEffect } from 'react';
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
import { Bell, CheckCheck, ChevronRight, Inbox } from 'lucide-react-native';

import { useAppDataStore } from '@/stores/useAppDataStore';
import { Colors, formatDateVi, formatTimeVi, Radius, Spacing } from '@/theme/tokens';
import type { NotificationItem } from '@/types/models';

const NotificationRow = memo(function NotificationRow({
  item,
  onPress,
}: {
  item: NotificationItem;
  onPress: (item: NotificationItem) => void;
}) {
  return (
    <Pressable
      onPress={() => onPress(item)}
      style={({ pressed }) => [
        styles.row,
        !item.isRead ? styles.rowUnread : null,
        pressed ? styles.pressed : null,
      ]}
    >
      <View style={[styles.iconBox, !item.isRead ? styles.iconBoxUnread : null]}>
        <Bell size={16} color={!item.isRead ? Colors.cyan : Colors.textMuted} />
      </View>

      <View style={styles.rowBody}>
        <View style={styles.rowHeader}>
          <Text style={styles.rowTitle} numberOfLines={1}>
            {item.title}
          </Text>
          {!item.isRead ? <View style={styles.unreadDot} /> : null}
        </View>
        <Text style={styles.rowMessage} numberOfLines={2}>
          {item.message}
        </Text>
        <Text style={styles.rowTime}>
          {formatTimeVi(item.createdAt)} · {formatDateVi(item.createdAt)}
        </Text>
      </View>

      {item.orderId ? <ChevronRight size={16} color={Colors.textMuted} /> : null}
    </Pressable>
  );
});

export default function NotificationsScreen() {
  const router = useRouter();
  const notifications = useAppDataStore((s) => s.notifications);
  const loadingNotifications = useAppDataStore((s) => s.loadingNotifications);
  const refreshNotifications = useAppDataStore((s) => s.refreshNotifications);
  const markNotificationRead = useAppDataStore((s) => s.markNotificationRead);
  const markAllNotificationsRead = useAppDataStore((s) => s.markAllNotificationsRead);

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
          estimatedItemSize={94}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={loadingNotifications}
              onRefresh={() => void refreshNotifications()}
              tintColor={Colors.cyan}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Inbox size={30} color={Colors.textMuted} />
              <Text style={styles.emptyTitle}>Chưa có thông báo mới</Text>
              <Text style={styles.emptyDesc}>
                Tiến độ đơn hàng, tin nhắn mới và biến động số dư sẽ hiển thị tại đây.
              </Text>
            </View>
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
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
  },
  rowUnread: {
    borderColor: Colors.cyanBorder,
    backgroundColor: Colors.surfaceElevated,
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: Radius.md,
    backgroundColor: Colors.bg,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBoxUnread: {
    backgroundColor: Colors.cyanBg,
    borderColor: Colors.cyanBorder,
  },
  rowBody: {
    flex: 1,
  },
  rowHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  rowTitle: {
    flex: 1,
    fontSize: 13,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.cyan,
  },
  rowMessage: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 3,
    lineHeight: 17,
  },
  rowTime: {
    fontSize: 10,
    color: Colors.textMuted,
    marginTop: 5,
  },
  emptyBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 56,
    gap: Spacing.sm,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  emptyDesc: {
    fontSize: 12,
    color: Colors.textMuted,
    textAlign: 'center',
    paddingHorizontal: Spacing.xl,
  },
  pressed: {
    opacity: 0.85,
  },
});
