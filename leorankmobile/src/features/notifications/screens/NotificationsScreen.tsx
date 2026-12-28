import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, CheckCheck, Inbox } from 'lucide-react-native';

import { Colors, Radius, Spacing } from '@/design-system';
import { useAuthStore } from '@/features/authentication';
import { EmptyState } from '@/shared/components/ui/EmptyState';
import { FadeSlideIn } from '@/shared/components/ui/FadeSlideIn';
import { NotificationRow } from '../components/NotificationRow';
import { resolveNotificationRoute } from '../services/notification.mapper';
import { useNotificationsStore } from '../stores/notification.store';
import type { NotificationFilterTab, NotificationItem } from '../types/notification.types';

const FILTER_TABS: readonly { key: NotificationFilterTab; label: string }[] = [
  { key: 'ALL', label: 'Tất cả' },
  { key: 'UNREAD', label: 'Chưa đọc' },
  { key: 'ORDER', label: 'Đơn hàng' },
  { key: 'PAYMENT', label: 'Ví & Tiền' },
  { key: 'SYSTEM', label: 'Hệ thống' },
];

export function NotificationsScreen() {
  const router = useRouter();
  const userRole = useAuthStore((s) => s.user?.role);
  const notifications = useNotificationsStore((s) => s.notifications);
  const loading = useNotificationsStore((s) => s.loading);
  const refreshNotifications = useNotificationsStore((s) => s.refreshNotifications);
  const markNotificationRead = useNotificationsStore((s) => s.markNotificationRead);
  const markAllNotificationsRead = useNotificationsStore((s) => s.markAllNotificationsRead);

  const [activeFilter, setActiveFilter] = useState<NotificationFilterTab>('ALL');

  useEffect(() => {
    void refreshNotifications();
  }, [refreshNotifications]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.isRead).length,
    [notifications]
  );

  const filteredNotifications = useMemo(() => {
    switch (activeFilter) {
      case 'UNREAD':
        return notifications.filter((n) => !n.isRead);
      case 'ORDER':
        return notifications.filter(
          (n) => Boolean(n.orderId) || n.type.includes('ORDER') || n.type.includes('DISPUTE')
        );
      case 'PAYMENT':
        return notifications.filter(
          (n) =>
            n.type === 'PAYMENT' ||
            n.type === 'WALLET' ||
            Boolean(n.link?.toLowerCase().includes('/wallet'))
        );
      case 'SYSTEM':
        return notifications.filter(
          (n) =>
            !n.orderId &&
            !n.type.includes('ORDER') &&
            n.type !== 'PAYMENT' &&
            n.type !== 'WALLET'
        );
      default:
        return notifications;
    }
  }, [notifications, activeFilter]);

  const handlePressItem = useCallback(
    (item: NotificationItem) => {
      if (!item.isRead) {
        void markNotificationRead(item.id);
      }
      const target = resolveNotificationRoute(item, userRole);
      if (target) {
        router.push({ pathname: target.pathname as any, params: target.params });
      }
    },
    [markNotificationRead, router, userRole]
  );

  const renderItem = useCallback(
    ({ item }: { item: NotificationItem }) => (
      <NotificationRow
        item={item}
        hasNavigation={Boolean(resolveNotificationRoute(item, userRole))}
        onPress={handlePressItem}
      />
    ),
    [handlePressItem, userRole]
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <FadeSlideIn delay={0} offsetY={12} scaleFrom={0.99} duration={400} style={styles.header}>
        <View style={styles.headerTopRow}>
          <Pressable
            onPress={() => {
              if (router.canGoBack()) {
                router.back();
              } else {
                router.replace('/(tabs)');
              }
            }}
            hitSlop={10}
            accessibilityLabel="Quay lại"
            style={({ pressed }) => [styles.backBtn, pressed ? styles.pressed : null]}
          >
            <ArrowLeft size={18} color={Colors.textPrimary} />
          </Pressable>
          <View style={styles.headerLeft}>
            <Text style={styles.title}>Thông báo</Text>
            <Text style={styles.subtitle}>
              {unreadCount > 0
                ? `Bạn có ${unreadCount} thông báo chưa đọc (đồng bộ realtime)`
                : 'Mọi thông báo đã được cập nhật đồng bộ với Web'}
            </Text>
          </View>

          {unreadCount > 0 ? (
            <Pressable
              onPress={() => void markAllNotificationsRead()}
              style={({ pressed }) => [styles.markAllBtn, pressed ? styles.pressed : null]}
            >
              <CheckCheck size={14} color={Colors.cyan} />
              <Text style={styles.markAllText}>Đọc tất cả</Text>
            </Pressable>
          ) : null}
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
        >
          {FILTER_TABS.map((tab) => {
            const active = activeFilter === tab.key;
            return (
              <Pressable
                key={tab.key}
                onPress={() => setActiveFilter(tab.key)}
                style={[styles.filterChip, active ? styles.filterChipActive : null]}
              >
                <Text style={[styles.filterText, active ? styles.filterTextActive : null]}>
                  {tab.label}
                  {tab.key === 'UNREAD' && unreadCount > 0 ? ` (${unreadCount})` : ''}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </FadeSlideIn>

      <FadeSlideIn delay={95} offsetY={18} scaleFrom={0.99} duration={440} style={styles.listWrap}>
        <FlashList
          data={filteredNotifications}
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
              title="Chưa có thông báo trong mục này"
              description="Tiến độ đơn hàng, trận đấu mới, khiếu nại và biến động số dư sẽ hiển thị tức thì tại đây."
            />
          }
        />
      </FadeSlideIn>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.bg,
  },
  header: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: Radius.md,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerLeft: {
    flex: 1,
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
  filterRow: {
    gap: 8,
    paddingTop: Spacing.md,
    paddingBottom: 4,
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radius.full,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  filterChipActive: {
    backgroundColor: Colors.cyanBg,
    borderColor: Colors.cyanBorder,
  },
  filterText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  filterTextActive: {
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

