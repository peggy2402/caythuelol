import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowRight,
  Bell,
  Briefcase,
  ChevronRight,
  Eye,
  EyeOff,
  Gamepad2,
  Headphones,
  Landmark,
  Lock,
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
import { AnimatedPressable } from '@/shared/components/ui/AnimatedPressable';
import { EmptyState } from '@/shared/components/ui/EmptyState';
import { GameLogo } from '@/shared/components/ui/GameLogo';
import { UserAvatar } from '@/shared/components/ui/UserAvatar';
import { SUPPORTED_GAMES, type GameCode } from '@/shared/constants/games';
import { formatVnd } from '@/shared/utils/formatters';
import { OrderCard } from '../components/OrderCard';
import { useOrdersStore } from '../stores/order.store';
import type { MobileOrder } from '../types/order.types';

function formatRoleLabelVi(role?: string | null): string {
  switch (String(role || 'CUSTOMER').toUpperCase()) {
    case 'ADMIN':
      return 'Quản trị';
    case 'STAFF':
      return 'Nhân viên';
    case 'BOOSTER':
      return 'Booster';
    default:
      return 'Khách hàng';
  }
}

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

  const notifications = useNotificationsStore((s) => s.notifications);
  const refreshNotifications = useNotificationsStore((s) => s.refreshNotifications);

  const [hideBalance, setHideBalance] = useState(false);

  const isBooster = user?.role === 'BOOSTER';
  const isAdmin = user?.role === 'ADMIN' || user?.role === 'STAFF';
  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.isRead).length,
    [notifications]
  );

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

  const activeOrders = useMemo(
    () =>
      orders.filter(
        (o) => o.status === 'IN_PROGRESS' || o.status === 'PAID' || o.status === 'APPROVED'
      ),
    [orders]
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

  const roleColor = isAdmin ? Colors.purple : isBooster ? Colors.amber : Colors.cyan;
  const roleBg = isAdmin ? Colors.purpleBg : isBooster ? Colors.amberBg : Colors.cyanBg;
  const roleBorder = isAdmin
    ? Colors.purpleBorder
    : isBooster
      ? Colors.amberBorder
      : Colors.cyanBorder;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={loadingOrders}
            onRefresh={() => void loadDashboard()}
            tintColor={Colors.cyan}
          />
        }
      >
        <View style={styles.pageInner}>
          {/* Top Greeting Header */}
          <View style={styles.headerRow}>
            <Pressable
              onPress={() => router.push('/(tabs)/account')}
              style={({ pressed }) => [styles.headerUserRow, pressed ? styles.pressed : null]}
            >
              <View style={styles.avatarWrap}>
                <UserAvatar uri={user?.avatarUrl} size={44} />
                <View style={styles.onlineDot} />
              </View>
              <View style={styles.headerLeft}>
                <Text style={styles.welcomeLabel} numberOfLines={1}>
                  Chào mừng trở lại
                </Text>
                <Text style={styles.username} numberOfLines={1}>
                  {user?.username || 'Game thủ LeoRank'}
                </Text>
              </View>
            </Pressable>

            <View style={styles.headerRight}>
              <View
                style={[
                  styles.roleChip,
                  { backgroundColor: roleBg, borderColor: roleBorder },
                ]}
              >
                <ShieldCheck size={12} color={roleColor} />
                <Text style={[styles.roleChipText, { color: roleColor }]} numberOfLines={1}>
                  {formatRoleLabelVi(user?.role)}
                </Text>
              </View>

              <AnimatedPressable
                onPress={() => router.push('/(tabs)/notifications')}
                accessibilityLabel="Thông báo"
                scaleTo={0.9}
                haptic
                style={styles.notifBtn}
              >
                <Bell size={18} color={Colors.textPrimary} />
                {unreadCount > 0 ? (
                  <View style={styles.notifBadge}>
                    <Text style={styles.notifBadgeText}>
                      {unreadCount > 9 ? '9+' : String(unreadCount)}
                    </Text>
                  </View>
                ) : null}
              </AnimatedPressable>
            </View>
          </View>

          {/* Wallet / Balance Hero Card */}
          <LinearGradient
            colors={['#131C31', '#0D1526', '#08263A']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.heroCard}
          >
            <View style={styles.heroGlowOrb} pointerEvents="none" />

            <View style={styles.heroTopRow}>
              <View style={styles.heroLabelRow}>
                <View style={styles.heroWalletIcon}>
                  <Wallet size={13} color={Colors.cyan} />
                </View>
                <Text style={styles.heroLabel}>Số dư khả dụng</Text>
              </View>

              <AnimatedPressable
                onPress={() => router.push('/(tabs)/account')}
                scaleTo={0.94}
                haptic
                style={styles.heroWalletPill}
              >
                <Text style={styles.heroLinkText}>Nạp / Rút</Text>
                <ChevronRight size={13} color={Colors.cyan} />
              </AnimatedPressable>
            </View>

            <View style={styles.balanceRow}>
              <Text style={styles.balanceValue} numberOfLines={1} adjustsFontSizeToFit>
                {hideBalance ? '•••••••• đ' : formatVnd(user?.walletBalance ?? 0)}
              </Text>
              <AnimatedPressable
                onPress={() => setHideBalance((prev) => !prev)}
                accessibilityLabel={hideBalance ? 'Hiện số dư' : 'Ẩn số dư'}
                scaleTo={0.9}
                style={styles.eyeBtn}
              >
                {hideBalance ? (
                  <EyeOff size={16} color={Colors.textSecondary} />
                ) : (
                  <Eye size={16} color={Colors.textSecondary} />
                )}
              </AnimatedPressable>
            </View>

            <View style={styles.heroStatsRow}>
              <View style={styles.heroStatItem}>
                <Text style={styles.heroStatLabel} numberOfLines={1}>
                  Đơn đang chạy
                </Text>
                <Text
                  style={[
                    styles.heroStatValue,
                    activeOrders.length > 0 ? { color: Colors.cyan } : null,
                  ]}
                >
                  {activeOrders.length}
                </Text>
              </View>
              <View style={styles.heroStatDivider} />
              <View style={styles.heroStatItem}>
                <Text style={styles.heroStatLabel} numberOfLines={1}>
                  {isBooster ? 'Đã hoàn thành' : 'Tổng đơn'}
                </Text>
                <Text style={styles.heroStatValue}>
                  {isBooster ? (boosterStats?.completedOrders ?? orders.length) : orders.length}
                </Text>
              </View>
              <View style={styles.heroStatDivider} />
              <View style={styles.heroStatItem}>
                <Text style={styles.heroStatLabel} numberOfLines={1}>
                  Ký quỹ chờ
                </Text>
                <Text style={styles.heroStatValueSmall} numberOfLines={1} adjustsFontSizeToFit>
                  {hideBalance ? '•••• đ' : formatVnd(user?.pendingBalance ?? 0)}
                </Text>
              </View>
            </View>
          </LinearGradient>

          {/* CUSTOMER QUICK ACTIONS */}
          {!isBooster && !isAdmin ? (
            <View style={styles.customerActionsWrap}>
              <AnimatedPressable
                onPress={() => router.push('/book')}
                scaleTo={0.97}
                haptic
                style={styles.primaryCtaWrap}
              >
                <LinearGradient
                  colors={['#2563EB', '#0284C7', '#0891B2']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.primaryCta}
                >
                  <View style={styles.primaryCtaIcon}>
                    <ShoppingCart size={18} color={Colors.white} />
                  </View>
                  <View style={styles.primaryCtaTextWrap}>
                    <Text style={styles.primaryCtaTitle} numberOfLines={1}>
                      Đặt dịch vụ cày thuê
                    </Text>
                    <Text style={styles.primaryCtaSub} numberOfLines={1}>
                      Chọn tựa game, bậc rank &amp; Booster uy tín
                    </Text>
                  </View>
                  <View style={styles.primaryCtaArrow}>
                    <ArrowRight size={16} color={Colors.white} />
                  </View>
                </LinearGradient>
              </AnimatedPressable>

              <View style={styles.secondaryActionsRow}>
                <AnimatedPressable
                  onPress={() => router.push('/boosters')}
                  scaleTo={0.96}
                  haptic
                  style={styles.secondaryCard}
                >
                  <View
                    style={[
                      styles.secondaryIconBox,
                      { backgroundColor: Colors.cyanBg, borderColor: Colors.cyanBorder },
                    ]}
                  >
                    <Users size={16} color={Colors.cyan} />
                  </View>
                  <View style={styles.secondaryCardText}>
                    <Text style={styles.secondaryTitle} numberOfLines={1}>
                      Tìm Booster
                    </Text>
                    <Text style={styles.secondarySub} numberOfLines={1}>
                      Cao thủ uy tín
                    </Text>
                  </View>
                </AnimatedPressable>

                <AnimatedPressable
                  onPress={() => router.push('/(tabs)/account')}
                  scaleTo={0.96}
                  haptic
                  style={styles.secondaryCard}
                >
                  <View
                    style={[
                      styles.secondaryIconBox,
                      { backgroundColor: Colors.emeraldBg, borderColor: Colors.emeraldBorder },
                    ]}
                  >
                    <ArrowDownLeft size={16} color={Colors.emerald} />
                  </View>
                  <View style={styles.secondaryCardText}>
                    <Text style={styles.secondaryTitle} numberOfLines={1}>
                      Nạp tiền QR
                    </Text>
                    <Text style={styles.secondarySub} numberOfLines={1}>
                      Tự động • 0đ
                    </Text>
                  </View>
                </AnimatedPressable>
              </View>
            </View>
          ) : null}

          {/* BOOSTER QUICK WORKSPACE */}
          {isBooster ? (
            <View style={styles.roleStack}>
              <Pressable
                onPress={() =>
                  router.push({ pathname: '/(tabs)/orders', params: { mode: 'market' } })
                }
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
                  <Text style={styles.adminMiniText}>Rút tiền</Text>
                </Pressable>
                <Pressable
                  onPress={() => router.push({ pathname: '/admin', params: { tab: 'users' } })}
                  style={styles.adminMiniBtn}
                >
                  <Users size={14} color={Colors.cyan} />
                  <Text style={styles.adminMiniText}>Users</Text>
                </Pressable>
              </View>
            </View>
          ) : null}

          {/* Multi-Game Quick Filter / Quick Book with Official Game Logos */}
          <View style={styles.sectionHeader}>
            <View style={styles.sectionTitleRow}>
              <Gamepad2 size={16} color={Colors.cyan} />
              <Text style={styles.sectionTitle}>
                {!isBooster && !isAdmin ? 'Đặt nhanh theo tựa game' : 'Hệ sinh thái đa tựa game'}
              </Text>
            </View>
            <View style={styles.sectionCountPill}>
              <Text style={styles.sectionCountText}>{SUPPORTED_GAMES.length} game</Text>
            </View>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            decelerationRate="fast"
            snapToInterval={106}
            contentContainerStyle={styles.gameChipsRow}
          >
            {SUPPORTED_GAMES.map((game) => (
              <AnimatedPressable
                key={game.code}
                onPress={() => handleOpenGameFilter(game.code)}
                scaleTo={0.95}
                haptic
                style={[styles.gameTile, { borderColor: game.badgeBorder }]}
              >
                <View
                  style={[styles.gameTileTopAccent, { backgroundColor: game.accentColor }]}
                  pointerEvents="none"
                />
                <GameLogo gameCode={game.code} size={42} />
                <Text style={styles.gameTileTitle} numberOfLines={1}>
                  {game.shortName}
                </Text>
                <View style={[styles.gameUnitPill, { backgroundColor: game.badgeBg }]}>
                  <Text style={[styles.gameTileUnit, { color: game.accentColor }]} numberOfLines={1}>
                    Leo {game.pointUnit}
                  </Text>
                </View>
              </AnimatedPressable>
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
            <Pressable
              onPress={() => router.push('/(tabs)/orders')}
              style={({ pressed }) => [styles.seeAllBtn, pressed ? styles.pressed : null]}
            >
              <Text style={styles.seeAllText}>Xem tất cả</Text>
              <ChevronRight size={14} color={Colors.cyan} />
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
                  : 'Bấm "Đặt dịch vụ cày thuê" ở trên để tạo đơn hàng đầu tiên của bạn.'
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

          {/* Compact LeoRank Escrow & Security Trust Strip */}
          <View style={styles.trustCard}>
            <View style={styles.trustItem}>
              <View style={[styles.trustIcon, { backgroundColor: Colors.emeraldBg }]}>
                <ShieldCheck size={14} color={Colors.emerald} />
              </View>
              <Text style={styles.trustLabel} numberOfLines={1}>
                Escrow 100%
              </Text>
            </View>
            <View style={styles.trustDivider} />
            <View style={styles.trustItem}>
              <View style={[styles.trustIcon, { backgroundColor: Colors.cyanBg }]}>
                <Lock size={14} color={Colors.cyan} />
              </View>
              <Text style={styles.trustLabel} numberOfLines={1}>
                Bảo mật VPN
              </Text>
            </View>
            <View style={styles.trustDivider} />
            <View style={styles.trustItem}>
              <View style={[styles.trustIcon, { backgroundColor: Colors.blueBg }]}>
                <Headphones size={14} color={Colors.blue} />
              </View>
              <Text style={styles.trustLabel} numberOfLines={1}>
                Hỗ trợ 24/7
              </Text>
            </View>
          </View>
        </View>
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
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.xxl,
  },
  pageInner: {
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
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
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  avatarWrap: {
    position: 'relative',
  },
  onlineDot: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 11,
    height: 11,
    borderRadius: 6,
    backgroundColor: Colors.emerald,
    borderWidth: 2,
    borderColor: Colors.bg,
  },
  headerLeft: {
    flex: 1,
    minWidth: 0,
  },
  welcomeLabel: {
    fontSize: 12,
    color: Colors.textMuted,
    fontWeight: '500',
  },
  username: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginTop: 1,
    letterSpacing: -0.2,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 0,
  },
  roleChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  roleChipText: {
    fontSize: 11,
    fontWeight: '700',
  },
  notifBtn: {
    width: 38,
    height: 38,
    borderRadius: Radius.full,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notifBadge: {
    position: 'absolute',
    top: -3,
    right: -3,
    minWidth: 17,
    height: 17,
    borderRadius: 9,
    backgroundColor: Colors.rose,
    borderWidth: 1.5,
    borderColor: Colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  notifBadgeText: {
    fontSize: 9,
    fontWeight: '700',
    color: Colors.white,
    lineHeight: 11,
  },
  heroCard: {
    borderRadius: Radius.xl,
    borderWidth: 1,
    borderColor: 'rgba(34, 211, 238, 0.28)',
    padding: 18,
    marginBottom: Spacing.md,
    overflow: 'hidden',
    position: 'relative',
  },
  heroGlowOrb: {
    position: 'absolute',
    top: -36,
    right: -28,
    width: 130,
    height: 130,
    borderRadius: 65,
    backgroundColor: 'rgba(34, 211, 238, 0.10)',
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  heroLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  heroWalletIcon: {
    width: 24,
    height: 24,
    borderRadius: 7,
    backgroundColor: 'rgba(34, 211, 238, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroLabel: {
    fontSize: 12.5,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  heroWalletPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: 'rgba(34, 211, 238, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(34, 211, 238, 0.28)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.full,
  },
  heroLinkText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: Colors.cyan,
  },
  balanceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
    marginBottom: 16,
  },
  balanceValue: {
    flex: 1,
    fontSize: 28,
    fontWeight: '800',
    color: Colors.white,
    letterSpacing: -0.6,
    fontVariant: ['tabular-nums'],
  },
  eyeBtn: {
    width: 34,
    height: 34,
    borderRadius: Radius.full,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroStatsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(9, 9, 11, 0.56)',
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    paddingVertical: 10,
    paddingHorizontal: 8,
  },
  heroStatItem: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  heroStatDivider: {
    width: 1,
    height: 26,
    backgroundColor: Colors.border,
  },
  heroStatLabel: {
    fontSize: 10.5,
    color: Colors.textMuted,
    fontWeight: '500',
    marginBottom: 4,
  },
  heroStatValue: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.textPrimary,
    fontVariant: ['tabular-nums'],
  },
  heroStatValueSmall: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.amber,
    fontVariant: ['tabular-nums'],
  },
  customerActionsWrap: {
    gap: 10,
    marginBottom: Spacing.lg,
  },
  primaryCtaWrap: {
    borderRadius: Radius.lg,
    overflow: 'hidden',
  },
  primaryCta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 13,
    borderRadius: Radius.lg,
  },
  primaryCtaIcon: {
    width: 38,
    height: 38,
    borderRadius: Radius.md,
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryCtaTextWrap: {
    flex: 1,
    minWidth: 0,
  },
  primaryCtaTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.white,
  },
  primaryCtaSub: {
    fontSize: 11.5,
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.82)',
    marginTop: 2,
  },
  primaryCtaArrow: {
    width: 30,
    height: 30,
    borderRadius: Radius.full,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryActionsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  secondaryCard: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.lg,
    paddingHorizontal: 10,
    paddingVertical: 11,
  },
  secondaryIconBox: {
    width: 34,
    height: 34,
    borderRadius: Radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  secondaryCardText: {
    flex: 1,
    minWidth: 0,
  },
  secondaryTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  secondarySub: {
    fontSize: 10.5,
    fontWeight: '500',
    color: Colors.textMuted,
    marginTop: 2,
  },
  roleStack: {
    gap: Spacing.sm,
    marginBottom: Spacing.lg,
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
    height: 40,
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
    fontSize: 11.5,
    fontWeight: '700',
    color: Colors.textPrimary,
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
    fontWeight: '700',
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
    marginBottom: 10,
    marginTop: 4,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.textPrimary,
    letterSpacing: -0.1,
  },
  sectionCountPill: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.full,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  sectionCountText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textMuted,
  },
  seeAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingVertical: 4,
    paddingLeft: 8,
  },
  seeAllText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.cyan,
  },
  gameChipsRow: {
    gap: 10,
    paddingBottom: Spacing.lg,
    paddingRight: 4,
  },
  gameTile: {
    width: 96,
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    paddingTop: 12,
    paddingBottom: 10,
    paddingHorizontal: 6,
    alignItems: 'center',
    overflow: 'hidden',
    position: 'relative',
  },
  gameTilePressed: {
    backgroundColor: Colors.surfacePressed,
    transform: [{ scale: 0.98 }],
  },
  gameTileTopAccent: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 2,
    opacity: 0.75,
  },
  gameTileTitle: {
    fontSize: 12.5,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginTop: 8,
    textAlign: 'center',
  },
  gameUnitPill: {
    marginTop: 5,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: Radius.full,
  },
  gameTileUnit: {
    fontSize: 10,
    fontWeight: '700',
  },
  trustCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingVertical: 11,
    paddingHorizontal: 8,
    marginTop: 4,
  },
  trustItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingHorizontal: 2,
  },
  trustIcon: {
    width: 22,
    height: 22,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  trustLabel: {
    fontSize: 10.5,
    fontWeight: '600',
    color: Colors.textSecondary,
    flexShrink: 1,
  },
  trustDivider: {
    width: 1,
    height: 20,
    backgroundColor: Colors.border,
  },
  pressed: {
    opacity: 0.82,
  },
});
