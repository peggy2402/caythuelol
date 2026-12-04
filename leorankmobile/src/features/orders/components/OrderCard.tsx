import React, { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowRight, ChevronRight, Gamepad2, User } from 'lucide-react-native';

import { Colors, Radius, Spacing } from '@/design-system';
import { Badge } from '@/shared/components/ui/Badge';
import {
  formatServiceLabel,
  getGameMeta,
  getOrderStatusMeta,
} from '@/shared/constants/games';
import { formatDateVi, formatVnd } from '@/shared/utils/formatters';
import type { MobileOrder } from '../types/order.types';

interface OrderCardProps {
  order: MobileOrder;
  showBoosterPayout?: boolean;
  actionLabel?: string;
  onPress: (order: MobileOrder) => void;
}

export const OrderCard = memo(function OrderCard({
  order,
  showBoosterPayout = false,
  actionLabel,
  onPress,
}: OrderCardProps) {
  const game = getGameMeta(order.gameCode);
  const statusMeta = getOrderStatusMeta(order.status);
  const displayPrice =
    showBoosterPayout && order.boosterPayout > 0
      ? order.boosterPayout
      : order.totalPrice;

  return (
    <Pressable
      onPress={() => onPress(order)}
      style={({ pressed }) => [styles.card, pressed ? styles.cardPressed : null]}
    >
      {/* Top row: Game badge + Status */}
      <View style={styles.topRow}>
        <View
          style={[
            styles.gameBadge,
            { backgroundColor: game.badgeBg, borderColor: game.badgeBorder },
          ]}
        >
          <Gamepad2 size={13} color={game.accentColor} />
          <Text style={[styles.gameText, { color: game.accentColor }]}>
            {game.shortName}
          </Text>
        </View>

        <Badge label={statusMeta.label} tone={statusMeta.tone} />
      </View>

      {/* Title & Order Code */}
      <View style={styles.titleRow}>
        <Text style={styles.serviceTitle} numberOfLines={1}>
          {formatServiceLabel(order.serviceType)}
        </Text>
        <Text style={styles.orderCode}>#{order.orderCode}</Text>
      </View>

      {/* Rank progress if available */}
      {order.currentRank && order.targetRank ? (
        <View style={styles.rankRow}>
          <Text style={styles.rankValue}>{order.currentRank}</Text>
          <ArrowRight size={14} color={Colors.cyan} />
          <Text style={[styles.rankValue, styles.rankTarget]}>{order.targetRank}</Text>
        </View>
      ) : null}

      {/* Meta & Price footer */}
      <View style={styles.footerRow}>
        <View style={styles.metaGroup}>
          {order.ingameName ? (
            <View style={styles.metaItem}>
              <User size={12} color={Colors.textMuted} />
              <Text style={styles.metaText} numberOfLines={1}>
                {order.ingameName}
              </Text>
            </View>
          ) : (
            <Text style={styles.metaText}>{formatDateVi(order.createdAt)}</Text>
          )}
        </View>

        <View style={styles.priceGroup}>
          <Text style={styles.priceText}>{formatVnd(displayPrice)}</Text>
          {actionLabel ? (
            <View style={styles.actionChip}>
              <Text style={styles.actionChipText}>{actionLabel}</Text>
            </View>
          ) : (
            <ChevronRight size={16} color={Colors.textMuted} />
          )}
        </View>
      </View>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
  },
  cardPressed: {
    backgroundColor: Colors.surfacePressed,
    borderColor: Colors.borderStrong,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.sm,
  },
  gameBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  gameText: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
    marginBottom: 6,
  },
  serviceTitle: {
    flex: 1,
    fontSize: 15,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  orderCode: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textMuted,
  },
  rankRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.bg,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginBottom: Spacing.sm,
    alignSelf: 'flex-start',
  },
  rankValue: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  rankTarget: {
    color: Colors.cyan,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  metaGroup: {
    flex: 1,
    marginRight: Spacing.sm,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  metaText: {
    fontSize: 12,
    color: Colors.textMuted,
  },
  priceGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  priceText: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.emerald,
  },
  actionChip: {
    backgroundColor: Colors.blue,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.sm,
  },
  actionChipText: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.white,
  },
});
