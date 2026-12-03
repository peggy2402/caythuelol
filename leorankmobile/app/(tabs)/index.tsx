import React, { useCallback, useEffect } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Briefcase,
  ChevronRight,
  Gamepad2,
  ShieldCheck,
  Sparkles,
  Trophy,
  Wallet,
} from 'lucide-react-native';

import { OrderCard } from '@/components/ui/OrderCard';
import { SUPPORTED_GAMES, type GameCode } from '@/constants/games';
import { useAppDataStore } from '@/stores/useAppDataStore';
import { useAuthStore } from '@/stores/useAuthStore';
import { Colors, formatVnd, Radius, Spacing } from '@/theme/tokens';
import type { MobileOrder } from '@/types/models';

export default function HomeDashboardScreen() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const refreshProfile = useAuthStore((s) => s.refreshProfile);

  const orders = useAppDataStore((s) => s.orders);
  const boosterStats = useAppDataStore((s) => s.boosterStats);
  const loadingOrders = useAppDataStore((s) => s.loadingOrders);
  const refreshOrders = useAppDataStore((s) => s.refreshOrders);
  const refreshBoosterStats = useAppDataStore((s) => s.refreshBoosterStats);
  const refreshNotifications = useAppDataStore((s) => s.refreshNotifications);

  const isBooster = user?.role === 'BOOSTER';

  const loadDashboard = useCallback(async () => {
    const tasks: Promise<unknown>[] = [
      refreshProfile(),
      refreshOrders(user?.role),
      refreshNotifications(),
    ];
    if (user?.role === 'BOOSTER') {
      tasks.push(refreshBoosterStats());
    }
    await Promise.allSettled(tasks);
  }, [user?.role, refreshProfile, refreshOrders, refreshNotifications, refreshBoosterStats]);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  const activeOrders = orders.filter(
    (o) => o.status === 'IN_PROGRESS' || o.status === 'PAID' || o.status === 'APPROVED'
  );

  const handleOpenOrder = useCallback(
    (order: MobileOrder) => {
      router.push({ pathname: '/order/[id]', params: { id: order.id } });
    },
    [router]
  );

  const handleOpenGameFilter = useCallback(
    (gameCode: GameCode) => {
      router.push({ pathname: '/(tabs)/orders', params: { game: gameCode } });
    },
    [router]
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.container}
        refreshControl={
          <RefreshControl
            refreshing={loadingOrders}
            onRefresh={() => void loadDashboard()}
            tintColor={Colors.cyan}
          />
        }
      >
        {/* Top Greeting */}
        <View style={styles.headerRow}>
          <View style={styles.headerLeft}>
            <Text style={styles.welcomeLabel}>Chào mừng trở lại</Text>
            <Text style={styles.username} numberOfLines={1}>
              {user?.username || 'Game thủ LeoRank'}
            </Text>
          </View>
          <View style={styles.rolePill}>
            <ShieldCheck size={13} color={Colors.cyan} />
            <Text style={styles.roleText}>
              {isBooster ? 'BOOSTER' : user?.role || 'CUSTOMER'}
            </Text>
          </View>
        </View>

        {/* Wallet / Balance Hero Card */}
        <LinearGradient
          colors={['#111827', '#0F172A', '#082F49']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.heroCard}
        >
          <View style={styles.heroTopRow}>
            <View style={styles.heroLabelRow}>
              <Wallet size={15} color={Colors.cyan} />
              <Text style={styles.heroLabel}>Số dư khả dụng</Text>
            </View>
            <Pressable
              onPress={() => router.push('/(tabs)/account')}
              style={styles.heroLink}
            >
              <Text style={styles.heroLinkText}>Chi tiết ví</Text>
              <ChevronRight size={14} color={Colors.cyan} />
            </Pressable>
          </View>

          <Text style={styles.balanceValue}>
            {formatVnd(user?.walletBalance ?? 0)}
          </Text>

          <View style={styles.heroStatsRow}>
            <View style={styles.heroStatItem}>
              <Text style={styles.heroStatLabel}>Đơn đang chạy</Text>
              <Text style={styles.heroStatValue}>{activeOrders.length}</Text>
            </View>
            <View style={styles.heroStatDivider} />
            <View style={styles.heroStatItem}>
              <Text style={styles.heroStatLabel}>
                {isBooster ? 'Đã hoàn thành' : 'Tổng đơn hàng'}
              </Text>
              <Text style={styles.heroStatValue}>
                {isBooster ? boosterStats?.completedOrders ?? orders.length : orders.length}
              </Text>
            </View>
            <View style={styles.heroStatDivider} />
            <View style={styles.heroStatItem}>
              <Text style={styles.heroStatLabel}>Ký quỹ chờ</Text>
              <Text style={styles.heroStatValueSmall}>
                {formatVnd(user?.pendingBalance ?? 0)}
              </Text>
            </View>
          </View>
        </LinearGradient>

        {/* Booster Job Market Shortcut */}
        {isBooster ? (
          <Pressable
            onPress={() =>
              router.push({ pathname: '/(tabs)/orders', params: { mode: 'market' } })
            }
            style={({ pressed }) => [
              styles.marketBanner,
              pressed ? styles.pressed : null,
            ]}
          >
            <View style={styles.marketIconBox}>
              <Briefcase size={18} color={Colors.amber} />
            </View>
            <View style={styles.marketBody}>
              <Text style={styles.marketTitle}>Chợ nhận đơn đa tựa game</Text>
              <Text style={styles.marketSubtitle}>
                Xem các đơn mới đang mở và nhận đơn ngay trên điện thoại
              </Text>
            </View>
            <ChevronRight size={18} color={Colors.amber} />
          </Pressable>
        ) : null}

        {/* Multi-Game Quick Filter */}
        <View style={styles.sectionHeader}>
          <View style={styles.sectionTitleRow}>
            <Gamepad2 size={16} color={Colors.cyan} />
            <Text style={styles.sectionTitle}>Hệ sinh thái đa tựa game</Text>
          </View>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.gameChipsRow}
        >
          {SUPPORTED_GAMES.map((game) => (
            <Pressable
              key={game.code}
              onPress={() => handleOpenGameFilter(game.code)}
              style={({ pressed }) => [
                styles.gameTile,
                { borderColor: game.badgeBorder, backgroundColor: game.badgeBg },
                pressed ? styles.pressed : null,
              ]}
            >
              <Text style={[styles.gameTileTitle, { color: game.accentColor }]}>
                {game.shortName}
              </Text>
              <Text style={styles.gameTileUnit}>Đơn vị: {game.pointUnit}</Text>
            </Pressable>
          ))}
        </ScrollView>

        {/* Active Orders */}
        <View style={styles.sectionHeader}>
          <View style={styles.sectionTitleRow}>
            <Trophy size={16} color={Colors.emerald} />
            <Text style={styles.sectionTitle}>Đơn hàng gần đây</Text>
          </View>
          <Pressable onPress={() => router.push('/(tabs)/orders')}>
            <Text style={styles.seeAllText}>Xem tất cả</Text>
          </Pressable>
        </View>

        {orders.length === 0 ? (
          <View style={styles.emptyCard}>
            <Sparkles size={26} color={Colors.textMuted} />
            <Text style={styles.emptyTitle}>Chưa có đơn hàng nào</Text>
            <Text style={styles.emptyDesc}>
              {isBooster
                ? 'Chuyển sang tab Đơn & Chợ để nhận các đơn hàng mới.'
                : 'Các đơn đặt cày rank đa tựa game của bạn sẽ hiển thị đồng bộ tại đây.'}
            </Text>
          </View>
        ) : (
          orders.slice(0, 5).map((order) => (
            <OrderCard
              key={order.id}
              order={order}
              showBoosterPayout={isBooster}
              onPress={handleOpenOrder}
            />
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.bg,
  },
  container: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xxl,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.lg,
  },
  headerLeft: {
    flex: 1,
    marginRight: Spacing.md,
  },
  welcomeLabel: {
    fontSize: 12,
    color: Colors.textMuted,
    fontWeight: '600',
  },
  username: {
    fontSize: 21,
    fontWeight: '900',
    color: Colors.textPrimary,
    marginTop: 2,
  },
  rolePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.full,
    backgroundColor: Colors.cyanBg,
    borderWidth: 1,
    borderColor: Colors.cyanBorder,
  },
  roleText: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.cyan,
  },
  heroCard: {
    borderRadius: Radius.xl,
    borderWidth: 1,
    borderColor: Colors.cyanBorder,
    padding: Spacing.xl,
    marginBottom: Spacing.lg,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.sm,
  },
  heroLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  heroLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  heroLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  heroLinkText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.cyan,
  },
  balanceValue: {
    fontSize: 28,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: -0.5,
    marginBottom: Spacing.lg,
  },
  heroStatsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(9, 9, 11, 0.55)',
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  heroStatItem: {
    flex: 1,
    alignItems: 'center',
  },
  heroStatDivider: {
    width: 1,
    height: 24,
    backgroundColor: Colors.border,
  },
  heroStatLabel: {
    fontSize: 10,
    color: Colors.textMuted,
    fontWeight: '600',
    marginBottom: 3,
  },
  heroStatValue: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  heroStatValueSmall: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.amber,
  },
  marketBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    backgroundColor: Colors.amberBg,
    borderWidth: 1,
    borderColor: Colors.amberBorder,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    marginBottom: Spacing.lg,
  },
  marketIconBox: {
    width: 38,
    height: 38,
    borderRadius: Radius.md,
    backgroundColor: 'rgba(9, 9, 11, 0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  marketBody: {
    flex: 1,
  },
  marketTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#FDE68A',
  },
  marketSubtitle: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.md,
    marginTop: Spacing.sm,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  seeAllText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.cyan,
  },
  gameChipsRow: {
    gap: Spacing.sm,
    paddingBottom: Spacing.md,
  },
  gameTile: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: Radius.md,
    borderWidth: 1,
    minWidth: 108,
  },
  gameTileTitle: {
    fontSize: 13,
    fontWeight: '800',
  },
  gameTileUnit: {
    fontSize: 10,
    color: Colors.textSecondary,
    marginTop: 3,
  },
  emptyCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.xxl,
    alignItems: 'center',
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
    lineHeight: 18,
  },
  pressed: {
    opacity: 0.85,
  },
});
