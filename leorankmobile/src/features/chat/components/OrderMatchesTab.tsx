import React from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  PlusCircle,
  Swords,
  Trash2,
  Trophy,
} from 'lucide-react-native';

import { Colors, Radius, Spacing } from '@/design-system';
import type { MobileOrderDetail, OrderMatchItem } from '@/features/orders';
import { EmptyState } from '@/shared/components/ui/EmptyState';
import { getGameMeta } from '@/shared/constants/games';
import { formatDateVi, formatTimeVi } from '@/shared/utils/formatters';

export interface OrderMatchesTabProps {
  order: MobileOrderDetail;
  canManageMatches: boolean;
  refreshing: boolean;
  onRefresh: () => void;
  onOpenAddMatch: () => void;
  onRequestDeleteMatch: (match: OrderMatchItem) => void;
}

export function OrderMatchesTab({
  order,
  canManageMatches,
  refreshing,
  onRefresh,
  onOpenAddMatch,
  onRequestDeleteMatch,
}: OrderMatchesTabProps) {
  const game = getGameMeta(order.gameCode);
  const matches = order.matchHistory;
  const wins = matches.filter((m) => m.result === 'WIN').length;
  const losses = matches.filter((m) => m.result === 'LOSS').length;
  const winRate = matches.length > 0 ? Math.round((wins / matches.length) * 100) : 0;
  const netDelta = matches.reduce((sum, m) => sum + (m.lpChange || 0), 0);

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.cyan} />
      }
    >
      {/* Stats Strip */}
      <View style={styles.statsCard}>
        <View style={styles.statCol}>
          <Text style={styles.statLabel}>Thắng / Thua</Text>
          <Text style={styles.statValue}>
            <Text style={styles.winText}>{wins}W</Text> -{' '}
            <Text style={styles.lossText}>{losses}L</Text>
          </Text>
        </View>
        <View style={styles.divider} />
        <View style={styles.statCol}>
          <Text style={styles.statLabel}>Tỷ lệ thắng</Text>
          <Text style={styles.statValue}>{winRate}%</Text>
        </View>
        <View style={styles.divider} />
        <View style={styles.statCol}>
          <Text style={styles.statLabel}>Tổng {game.pointUnit}</Text>
          <Text
            style={[
              styles.statValue,
              netDelta >= 0 ? styles.winText : styles.lossText,
            ]}
          >
            {netDelta >= 0 ? `+${netDelta}` : String(netDelta)}
          </Text>
        </View>
      </View>

      {canManageMatches ? (
        <Pressable
          onPress={onOpenAddMatch}
          style={({ pressed }) => [styles.addBtn, pressed ? styles.pressed : null]}
        >
          <PlusCircle size={16} color={Colors.white} />
          <Text style={styles.addBtnText}>Ghi nhận trận đấu mới</Text>
        </Pressable>
      ) : null}

      {matches.length === 0 ? (
        <EmptyState
          boxed
          icon={<Swords size={28} color={Colors.textMuted} />}
          title="Chưa có trận đấu nào được ghi nhận"
          description={
            canManageMatches
              ? 'Bấm nút "Ghi nhận trận đấu mới" để cập nhật tiến độ cho khách hàng theo thời gian thực.'
              : 'Lịch sử từng ván đấu Booster đã cày sẽ tự động hiển thị tại đây.'
          }
        />
      ) : (
        matches.map((match) => {
          const isWin = match.result === 'WIN';
          return (
            <View
              key={match.id}
              style={[
                styles.matchCard,
                isWin ? styles.matchCardWin : styles.matchCardLoss,
              ]}
            >
              <View style={styles.matchTop}>
                <View style={styles.matchLeft}>
                  <View
                    style={[
                      styles.resultPill,
                      isWin ? styles.resultWin : styles.resultLoss,
                    ]}
                  >
                    <Trophy
                      size={11}
                      color={isWin ? Colors.emerald : Colors.rose}
                    />
                    <Text
                      style={[
                        styles.resultText,
                        isWin ? styles.winText : styles.lossText,
                      ]}
                    >
                      {isWin ? 'THẮNG' : 'THUA'}
                    </Text>
                  </View>
                  <Text style={styles.champName} numberOfLines={1}>
                    {game.characterTerm}: {match.champion}
                  </Text>
                </View>

                <View style={styles.matchRight}>
                  <Text
                    style={[
                      styles.lpDelta,
                      match.lpChange >= 0 ? styles.winText : styles.lossText,
                    ]}
                  >
                    {match.lpChange >= 0 ? `+${match.lpChange}` : match.lpChange}{' '}
                    {game.pointUnit}
                  </Text>
                  {canManageMatches ? (
                    <Pressable
                      onPress={() => onRequestDeleteMatch(match)}
                      hitSlop={10}
                      style={styles.deleteBtn}
                    >
                      <Trash2 size={14} color={Colors.rose} />
                    </Pressable>
                  ) : null}
                </View>
              </View>

              <View style={styles.matchBottom}>
                <Text style={styles.modeText}>{match.mode}</Text>
                <Text style={styles.timeText}>
                  {formatTimeVi(match.timestamp)} · {formatDateVi(match.timestamp)}
                </Text>
              </View>

              {match.reason ? (
                <Text style={styles.reasonText}>{match.reason}</Text>
              ) : null}
            </View>
          );
        })
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xxl,
    gap: Spacing.md,
  },
  statsCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.sm,
  },
  statCol: {
    flex: 1,
    alignItems: 'center',
  },
  divider: {
    width: 1,
    height: 28,
    backgroundColor: Colors.border,
  },
  statLabel: {
    fontSize: 11,
    color: Colors.textMuted,
    marginBottom: 3,
  },
  statValue: {
    fontSize: 15,
    fontWeight: '900',
    color: Colors.textPrimary,
  },
  winText: {
    color: Colors.emerald,
  },
  lossText: {
    color: Colors.rose,
  },
  addBtn: {
    height: 46,
    borderRadius: Radius.md,
    backgroundColor: Colors.blue,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  addBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.white,
  },
  matchCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    borderLeftWidth: 3,
    padding: Spacing.md,
    gap: 6,
  },
  matchCardWin: {
    borderLeftColor: Colors.emerald,
  },
  matchCardLoss: {
    borderLeftColor: Colors.rose,
  },
  matchTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  matchLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  resultPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  resultWin: {
    backgroundColor: Colors.emeraldBg,
    borderColor: Colors.emeraldBorder,
  },
  resultLoss: {
    backgroundColor: Colors.roseBg,
    borderColor: Colors.roseBorder,
  },
  resultText: {
    fontSize: 10,
    fontWeight: '800',
  },
  champName: {
    flex: 1,
    fontSize: 13,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  matchRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  lpDelta: {
    fontSize: 13,
    fontWeight: '900',
  },
  deleteBtn: {
    padding: 4,
  },
  matchBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  modeText: {
    fontSize: 11,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  timeText: {
    fontSize: 10,
    color: Colors.textMuted,
  },
  reasonText: {
    fontSize: 12,
    color: Colors.textSecondary,
    backgroundColor: Colors.bg,
    borderRadius: Radius.sm,
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  pressed: {
    opacity: 0.85,
  },
});
