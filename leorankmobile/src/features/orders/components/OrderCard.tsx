import React, { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ArrowRight, ChevronRight, Clock, User } from 'lucide-react-native';

import { Colors, Radius, Spacing } from '@/design-system';
import { AnimatedPressable } from '@/shared/components/ui/AnimatedPressable';
import { Badge } from '@/shared/components/ui/Badge';
import { GameLogo } from '@/shared/components/ui/GameLogo';
import { PulseDot } from '@/shared/components/ui/PulseDot';
import { formatServiceLabel, getGameMeta, getOrderStatusMeta } from '@/shared/constants/games';
import { formatDateVi, formatRankDisplay, formatVnd } from '@/shared/utils/formatters';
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
    showBoosterPayout && order.boosterPayout > 0 ? order.boosterPayout : order.totalPrice;
  const isActive =
    order.status === 'IN_PROGRESS' || order.status === 'PAID' || order.status === 'APPROVED';

  const currentRankLabel = formatRankDisplay(order.currentRank);
  const targetRankLabel = formatRankDisplay(order.targetRank);

  return (
    <AnimatedPressable
      onPress={() => onPress(order)}
      scaleTo={0.985}
      haptic
      style={[
        styles.card,
        isActive ? { borderColor: game.badgeBorder } : null,
      ]}
    >
      {/* Subtle left game-color indicator for active orders */}
      <View
        style={[
          styles.accentStrip,
          { backgroundColor: isActive ? game.accentColor : Colors.borderStrong },
        ]}
      />

      <View style={styles.cardInner}>
        {/* Top row: Official Game Logo + Game Name + Status Badge */}
        <View style={styles.topRow}>
          <View style={styles.gameGroup}>
            <GameLogo gameCode={order.gameCode} size={24} />
            <View
              style={[
                styles.gamePill,
                { backgroundColor: game.badgeBg, borderColor: game.badgeBorder },
              ]}
            >
              <Text style={[styles.gameText, { color: game.accentColor }]} numberOfLines={1}>
                {game.shortName}
              </Text>
            </View>
          </View>

          <Badge
            label={statusMeta.label}
            tone={statusMeta.tone}
            icon={
              order.status === 'IN_PROGRESS' ? (
                <PulseDot color={Colors.cyan} size={6} />
              ) : undefined
            }
          />
        </View>

        {/* Service Title & Order Code */}
        <View style={styles.titleRow}>
          <Text style={styles.serviceTitle} numberOfLines={1}>
            {formatServiceLabel(order.serviceType)}
          </Text>
          <View style={styles.codePill}>
            <Text style={styles.orderCode} numberOfLines={1}>
              #{order.orderCode}
            </Text>
          </View>
        </View>

        {/* Rank progression pill */}
        {currentRankLabel && targetRankLabel ? (
          <View style={styles.rankRow}>
            <Text style={styles.rankValue} numberOfLines={1}>
              {currentRankLabel}
            </Text>
            <ArrowRight size={13} color={Colors.cyan} />
            <Text style={[styles.rankValue, styles.rankTarget]} numberOfLines={1}>
              {targetRankLabel}
            </Text>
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
              <View style={styles.metaItem}>
                <Clock size={12} color={Colors.textMuted} />
                <Text style={styles.metaText} numberOfLines={1}>
                  {formatDateVi(order.createdAt)}
                </Text>
              </View>
            )}
          </View>

          <View style={styles.priceGroup}>
            <Text style={styles.priceText} numberOfLines={1}>
              {formatVnd(displayPrice)}
            </Text>
            {actionLabel ? (
              <View style={styles.actionChip}>
                <Text style={styles.actionChipText}>{actionLabel}</Text>
              </View>
            ) : (
              <View style={styles.chevronBox}>
                <ChevronRight size={14} color={Colors.textSecondary} />
              </View>
            )}
          </View>
        </View>
      </View>
    </AnimatedPressable>
  );
});

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
    marginBottom: Spacing.md,
  },
  cardPressed: {
    backgroundColor: Colors.surfacePressed,
    borderColor: Colors.borderStrong,
  },
  accentStrip: {
    width: 3,
  },
  cardInner: {
    flex: 1,
    paddingVertical: 13,
    paddingHorizontal: 14,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
    marginBottom: 10,
  },
  gameGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    flexShrink: 1,
  },
  gamePill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  gameText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.cyan,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
    marginBottom: 8,
  },
  serviceTitle: {
    flex: 1,
    fontSize: 15,
    fontWeight: '700',
    color: Colors.textPrimary,
    letterSpacing: -0.1,
  },
  codePill: {
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderRadius: Radius.sm,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  orderCode: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textMuted,
    fontVariant: ['tabular-nums'],
  },
  rankRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    backgroundColor: 'rgba(9, 9, 11, 0.72)',
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginBottom: 10,
    alignSelf: 'flex-start',
  },
  rankValue: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  rankTarget: {
    color: Colors.cyan,
    fontWeight: '700',
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    gap: Spacing.sm,
  },
  metaGroup: {
    flex: 1,
    minWidth: 0,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  metaText: {
    fontSize: 12,
    fontWeight: '500',
    color: Colors.textMuted,
    flexShrink: 1,
  },
  priceGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 0,
  },
  priceText: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.emerald,
    fontVariant: ['tabular-nums'],
  },
  chevronBox: {
    width: 24,
    height: 24,
    borderRadius: Radius.full,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionChip: {
    backgroundColor: Colors.blue,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.sm,
  },
  actionChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.white,
  },
});
