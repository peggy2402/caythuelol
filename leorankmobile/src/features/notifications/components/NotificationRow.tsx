import React, { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Bell, ChevronRight } from 'lucide-react-native';

import { Colors, Radius, Spacing } from '@/design-system';
import { formatDateVi, formatTimeVi } from '@/shared/utils/formatters';
import type { NotificationItem } from '../types/notification.types';

interface NotificationRowProps {
  item: NotificationItem;
  onPress: (item: NotificationItem) => void;
}

export const NotificationRow = memo(function NotificationRow({
  item,
  onPress,
}: NotificationRowProps) {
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

const styles = StyleSheet.create({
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
  pressed: {
    opacity: 0.85,
  },
});
