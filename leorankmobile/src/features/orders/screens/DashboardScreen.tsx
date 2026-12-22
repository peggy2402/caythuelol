import React, { useCallback, useEffect } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  AlertTriangle,
  ArrowDownLeft,
  Briefcase,
  ChevronRight,
  Gamepad2,
  Landmark,
  Shield,
  ShieldCheck,
  ShoppingCart,
  Sliders,
  Sparkles,
  Trophy,
  Users,
  Wallet,
} from 'lucide-react-native';

import { Colors, Radius, Spacing } from '@/design-system';
import { useAuthStore } from '@/features/authentication';
import { useNotificationsStore } from '@/features/notifications';
import { Badge } from '@/shared/components/ui/Badge';
import { EmptyState } from '@/shared/components/ui/EmptyState';
import { UserAvatar } from '@/shared/components/ui/UserAvatar';
import { SUPPORTED_GAMES, type GameCode } from '@/shared/constants/games';
import { formatVnd } from '@/shared/utils/formatters';
import { OrderCard } from '../components/OrderCard';
import { useOrdersStore } from '../stores/order.store';
import type { MobileOrder } from '../types/order.types';

export function DashboardScreen() {
  const router = useRouter();
  const authenticated = useAuthStore((s) => s.authenticated);
  const user = useAuthStore((s) => s.user);
  const refreshProfile = useAuthStore((s) => s.refreshProfile);

  const orders = useOrdersStore((s) => s.orders);
  const boosterStats = useOrdersStore((s) => s.boosterStats);
  const loadingOrders = useOrdersStore((s) => s.loadingOrders);
  const refreshOrders = useOrdersStore((s) => s.refreshOrders);
  const refreshBoosterStats = useOrdersStore((s) => s.refreshBoosterStats);
  const refreshMarketJobs = useOrdersStore((s) => s.refreshMarketJobs);
  const refreshNotifications = useNotificationsStore((s) => s.refreshNotifications);

  const isBooster = user?.role === 'BOOSTER';
  const isAdmin = user?.role === 'ADMIN' || user?.role === 'STAFF';

  const loadDashboard = useCallback(async () => {
    const tasks: Promise<unknown>[] = [
      refreshProfile(),
      refreshOrders(user?.role),
      refreshNotifications(),
    ];
    if (user?.role === 'BOOSTER') {
      tasks.push(refreshBoosterStats(), refreshMarketJobs());
    }
    await Promise.allSettled(tasks);
  }, [
    user?.role,
    refreshProfile,
    refreshOrders,
    refreshNotifications,
    refreshBoosterStats,
    refreshMarketJobs,
  ]);

  useEffect(() => {
    if (!authenticated) return;
    void loadDashboard();
  }, [authenticated, loadDashboard]);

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
      if (!isBooster && !isAdmin) {
        router.push({ pathname: '/book', params: { game: gameCode } });
        return;
      }
      router.push({ pathname: '/(tabs)/orders', params: { game: gameCode } });
    },
    [router, isBooster, isAdmin]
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
          <Pressable
            onPress={() => router.push('/(tabs)/account')}
            style={styles.headerUserRow}
          >
            <UserAvatar uri={user?.avatarUrl} size={44} />
            <View style={styles.headerLeft}>
              <Text style={styles.welcomeLabel}>Chào mừng trở lại</Text>
              <Text style={styles.username} numberOfLines={1}>
                {user?.username || 'Game thủ LeoRank'}
              </Text>
            </View>
          </Pressable>
          <Badge
            label={user?.role || 'CUSTOMER'}
            tone={isAdmin ? 'purple' : 'cyan'}
            icon={<ShieldCheck size={13} color={isAdmin ? Colors.purple : Colors.cyan} />}
          />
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
            <Pressable onPress={() => router.push('/(tabs)/account')} style={styles.heroLink}>
              <Text style={styles.heroLinkText}>Nạp / Rút ví</Text>
              <ChevronRight size={14} color={Colors.cyan} />
            </Pressable>
          </View>

          <Text style={styles.balanceValue}>{formatVnd(user?.walletBalance ?? 0)}</Text>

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
                {isBooster ? (boosterStats?.completedOrders ?? orders.length) : orders.length}
              </Text>
            </View>
            <View style={styles.heroStatDivider} />
            <View style={styles.heroStatItem}>
              <Text style={styles.heroStatLabel}>Ký quỹ chờ</Text>
              <Text style={styles.heroStatValueSmall}>{formatVnd(user?.pendingBalance ?? 0)}</Text>
            </View>
          </View>
        </LinearGradient>

        {/* CUSTOMER QUICK ACTIONS */}
        {!isBooster && !isAdmin ? (
          <View style={styles.quickActionsGrid}>
            <Pressable
              onPress={() => router.push('/book')}
              style={({ pressed }) => [styles.quickBtnPrimary, pressed ? styles.pressed : null]}
            >
              <ShoppingCart size={18} color={Colors.white} />
              <Text style={styles.quickBtnPrimaryText}>Đặt đơn ngay</Text>
            </Pressable>
            <Pressable
              onPress={() => router.push('/boosters')}
              style={({ pressed }) => [styles.quickBtnSecondary, pressed ? styles.pressed : null]}
            >
              <Users size={17} color={Colors.cyan} />
              <Text style={styles.quickBtnSecondaryText}>Tìm Booster</Text>
            </Pressable>
            <Pressable
              onPress={() => router.push('/(tabs)/account')}
              style={({ pressed }) => [styles.quickBtnSecondary, pressed ? styles.pressed : null]}
            >
              <ArrowDownLeft size={17} color={Colors.emerald} />
              <Text style={[styles.quickBtnSecondaryText, { color: Colors.emerald }]}>
                Nạp QR
              </Text>
            </Pressable>
          </View>
        ) : null}

        {/* BOOSTER QUICK WORKSPACE */}
        {isBooster ? (
          <View style={styles.roleStack}>
            <Pressable
              onPress={() => router.push({ pathname: '/(tabs)/orders', params: { mode: 'market' } })}
              style={({ pressed }) => [styles.marketBanner, pressed ? styles.pressed : null]}
            >
              <View style={styles.marketIconBox}>
                <Briefcase size={18} color={Colors.amber} />
              </View>
              <View style={styles.marketBody}>
                <Text style={styles.marketTitle}>Chợ nhận đơn &amp; Đơn chỉ định</Text>
                <Text style={styles.marketSubtitle}>
                  Xem đơn mới theo tựa game bạn bật và nhận đơn ngay
                </Text>
              </View>
              <ChevronRight size={18} color={Colors.amber} />
            </Pressable>

            <Pressable
              onPress={() => router.push('/booster/studio')}
              style={({ pressed }) => [styles.studioBanner, pressed ? styles.pressed : null]}
            >
              <View style={styles.studioIconBox}>
                <Sliders size={18} color={Colors.cyan} />
              </View>
              <View style={styles.marketBody}>
                <Text style={[styles.marketTitle, { color: Colors.cyan }]}>
                  Booster Studio &amp; Dịch vụ
                </Text>
                <Text style={styles.marketSubtitle}>
                  Bật/tắt nhận đơn, bảng giá đa game, lịch cày &amp; mã giảm giá
                </Text>
              </View>
              <ChevronRight size={18} color={Colors.cyan} />
            </Pressable>
          </View>
        ) : null}

        {/* ADMIN / STAFF CONTROL CENTER SHORTCUTS */}
        {isAdmin ? (
          <View style={styles.roleStack}>
            <Pressable
              onPress={() => router.push('/admin')}
              style={({ pressed }) => [styles.adminBanner, pressed ? styles.pressed : null]}
            >
              <View style={styles.adminIconBox}>
                <Shield size={18} color={Colors.purple} />
              </View>
              <View style={styles.marketBody}>
                <Text style={[styles.marketTitle, { color: Colors.purple }]}>
                  Trung tâm Quản trị Admin
                </Text>
                <Text style={styles.marketSubtitle}>
                  Doanh thu, duyệt rút tiền, phân xử khiếu nại, duyệt Booster &amp; Users
                </Text>
              </View>
              <ChevronRight size={18} color={Colors.purple} />
            </Pressable>

            <View style={styles.adminQuickRow}>
              <Pressable
                onPress={() => router.push({ pathname: '/admin', params: { tab: 'disputes' } })}
                style={styles.adminMiniBtn}
              >
                <AlertTriangle size={14} color={Colors.rose} />
                <Text style={styles.adminMiniText}>Khiếu nại</Text>
              </Pressable>
              <Pressable
                onPress={() => router.push({ pathname: '/admin', params: { tab: 'withdrawals' } })}
                style={styles.adminMiniBtn}
              >
                <Landmark size={14} color={Colors.amber} />
                <Text style={styles.adminMiniText}>Duyệt rút tiền</Text>
              </Pressable>
              <Pressable
                onPress={() => router.push({ pathname: '/admin', params: { tab: 'users' } })}
                style={styles.adminMiniBtn}
              >
                <Users size={14} color={Colors.cyan} />
                <Text style={styles.adminMiniText}>Booster / Users</Text>
              </Pressable>
            </View>
          </View>
        ) : null}

        {/* Multi-Game Quick Filter / Quick Book */}
        <View style={styles.sectionHeader}>
          <View style={styles.sectionTitleRow}>
            <Gamepad2 size={16} color={Colors.cyan} />
            <Text style={styles.sectionTitle}>
              {!isBooster && !isAdmin ? 'Đặt nhanh theo tựa game' : 'Hệ sinh thái đa tựa game'}
            </Text>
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

        {/* Recent Orders */}
        <View style={styles.sectionHeader}>
          <View style={styles.sectionTitleRow}>
            <Trophy size={16} color={Colors.emerald} />
            <Text style={styles.sectionTitle}>
              {isAdmin ? 'Đơn hàng hệ thống mới nhất' : 'Đơn hàng gần đây'}
            </Text>
          </View>
          <Pressable onPress={() => router.push('/(tabs)/orders')}>
            <Text style={styles.seeAllText}>Xem tất cả</Text>
          </Pressable>
        </View>

        {orders.length === 0 ? (
          <EmptyState
            boxed
            icon={<Sparkles size={26} color={Colors.textMuted} />}
            title="Chưa có đơn hàng nào"
            description={
              isBooster
                ? 'Chuyển sang tab Đơn & Chợ để nhận các đơn hàng mới.'
                : 'Bấm "Đặt đơn ngay" ở trên để đặt dịch vụ đa tựa game đầu tiên của bạn.'
            }
          />
        ) : (
          orders
            .slice(0, 6)
            .map((order) => (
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
    gap: Spacing.sm,
  },
  headerUserRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  headerLeft: {
    flex: 1,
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
    color: Colors.white,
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
  },
  roleStack: {
    gap: Spacing.sm,
    marginBottom: Spacing.lg,
  },
  studioBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    backgroundColor: Colors.cyanBg,
    borderWidth: 1,
    borderColor: Colors.cyanBorder,
    borderRadius: Radius.lg,
    padding: Spacing.md,
  },
  studioIconBox: {
    width: 38,
    height: 38,
    borderRadius: Radius.md,
    backgroundColor: Colors.bg,
    borderWidth: 1,
    borderColor: Colors.cyanBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  adminBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    backgroundColor: Colors.purpleBg,
    borderWidth: 1,
    borderColor: Colors.purpleBorder,
    borderRadius: Radius.lg,
    padding: Spacing.md,
  },
  adminIconBox: {
    width: 38,
    height: 38,
    borderRadius: Radius.md,
    backgroundColor: Colors.bg,
    borderWidth: 1,
    borderColor: Colors.purpleBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  adminQuickRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  adminMiniBtn: {
    flex: 1,
    height: 38,
    borderRadius: Radius.md,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  adminMiniText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  quickActionsGrid: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginBottom: Spacing.lg,
  },
  quickBtnPrimary: {
    flex: 1.35,
    height: 46,
    borderRadius: Radius.md,
    backgroundColor: Colors.blue,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  quickBtnPrimaryText: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.white,
  },
  quickBtnSecondary: {
    flex: 1,
    height: 46,
    borderRadius: Radius.md,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  quickBtnSecondaryText: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.cyan,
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
  pressed: {
    opacity: 0.85,
  },
});
