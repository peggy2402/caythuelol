import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  Bell,
  Briefcase,
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  CreditCard,
  Crown,
  Flame,
  Gamepad2,
  Landmark,
  Shield,
  ShieldCheck,
  Sliders,
  Sparkles,
  Trophy,
  Users,
  Wallet,
  Zap,
} from 'lucide-react-native';

import { Colors, Radius, Spacing } from '@/design-system';
import { useAuthStore } from '@/features/authentication';
import { useNotificationsStore } from '@/features/notifications';
import { DepositModal, useWalletStore } from '@/features/wallet';
import { AnimatedPanel } from '@/shared/components/ui/AnimatedPanel';
import { AnimatedPressable } from '@/shared/components/ui/AnimatedPressable';
import { EmptyState } from '@/shared/components/ui/EmptyState';
import { FadeSlideIn } from '@/shared/components/ui/FadeSlideIn';
import { GameLogo } from '@/shared/components/ui/GameLogo';
import { PulseDot } from '@/shared/components/ui/PulseDot';
import { UserAvatar } from '@/shared/components/ui/UserAvatar';
import { VipBadgeIcon } from '@/shared/components/ui/VipBadgeIcon';
import {
  formatServiceLabel,
  getGameMeta,
  getOrderStatusMeta,
  type GameCode,
} from '@/shared/constants/games';
import {
  formatDateVi,
  formatRankDisplay,
  formatTimeVi,
  formatVnd,
} from '@/shared/utils/formatters';
import { resolveVipTier } from '@/shared/utils/vip-tier';
import { useOrdersStore } from '../stores/order.store';
import type { MobileOrder } from '../types/order.types';

type TimeRangeFilter = 'ALL' | 'TODAY' | '7D' | '30D';

const TIME_RANGE_OPTIONS: readonly { key: TimeRangeFilter; label: string }[] = [
  { key: 'ALL', label: 'Toàn thời gian' },
  { key: 'TODAY', label: 'Hôm nay' },
  { key: '7D', label: '7 ngày qua' },
  { key: '30D', label: '30 ngày qua' },
];

interface QuickServiceItem {
  id: string;
  tag: string;
  title: string;
  gameCode: GameCode;
}

const QUICK_SERVICES: readonly QuickServiceItem[] = [
  {
    id: 'lol-rank',
    tag: 'PHỔ BIẾN NHẤT',
    title: 'LMHT: Cày Rank / Elo',
    gameCode: 'LOL',
  },
  {
    id: 'val-rank',
    tag: 'BẢO MẬT VPN',
    title: 'Valorant Radiant Boost',
    gameCode: 'VALORANT',
  },
  {
    id: 'tft-rank',
    tag: 'TOP 1 THÁCH ĐẤU',
    title: 'ĐTCL / TFT Mùa Mới',
    gameCode: 'TFT',
  },
  {
    id: 'coaching-duo',
    tag: 'KHÔNG CẦN ĐƯA ACC',
    title: 'Huấn Luyện & Duo 1-1',
    gameCode: 'LOL',
  },
];

function getRecentStatusVisual(status: string): {
  label: string;
  bg: string;
  border: string;
  text: string;
  dotColor: string;
  pulse: boolean;
} {
  switch (String(status || '').toUpperCase()) {
    case 'IN_PROGRESS':
      return {
        label: 'ĐANG CÀY...',
        bg: 'rgba(37, 99, 235, 0.18)',
        border: 'rgba(59, 130, 246, 0.40)',
        text: '#60A5FA',
        dotColor: '#3B82F6',
        pulse: true,
      };
    case 'COMPLETED':
    case 'SETTLED':
      return {
        label: 'HOÀN THÀNH',
        bg: Colors.emeraldBg,
        border: Colors.emeraldBorder,
        text: Colors.emerald,
        dotColor: Colors.emerald,
        pulse: false,
      };
    case 'PAID':
    case 'APPROVED':
    case 'WAITING_ACCEPTANCE':
      return {
        label: 'CHỜ NHẬN ĐƠN',
        bg: Colors.amberBg,
        border: Colors.amberBorder,
        text: Colors.amber,
        dotColor: Colors.amber,
        pulse: true,
      };
    case 'DISPUTED':
      return {
        label: 'ĐANG KHIẾU NẠI',
        bg: Colors.roseBg,
        border: Colors.roseBorder,
        text: Colors.rose,
        dotColor: Colors.rose,
        pulse: true,
      };
    case 'CANCELLED':
    case 'REJECTED':
    case 'REFUNDED':
      return {
        label: 'ĐÃ HỦY',
        bg: Colors.roseBg,
        border: Colors.roseBorder,
        text: Colors.rose,
        dotColor: Colors.rose,
        pulse: false,
      };
    default: {
      const meta = getOrderStatusMeta(status);
      return {
        label: meta.label.toUpperCase(),
        bg: Colors.surfaceElevated,
        border: Colors.border,
        text: Colors.textSecondary,
        dotColor: Colors.textMuted,
        pulse: false,
      };
    }
  }
}

function filterOrdersByTimeRange(
  list: MobileOrder[],
  range: TimeRangeFilter
): MobileOrder[] {
  if (range === 'ALL') return list;
  const now = new Date();
  const startMs =
    range === 'TODAY'
      ? new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
      : range === '7D'
        ? now.getTime() - 7 * 24 * 60 * 60 * 1000
        : now.getTime() - 30 * 24 * 60 * 60 * 1000;
  return list.filter((order) => {
    const t = new Date(order.createdAt).getTime();
    return Number.isFinite(t) && t >= startMs;
  });
}

function formatRolePillLabel(role?: string | null): string {
  switch (String(role || 'CUSTOMER').toUpperCase()) {
    case 'ADMIN':
      return 'Quản Trị';
    case 'STAFF':
      return 'Nhân Viên';
    case 'BOOSTER':
      return 'Booster Pro';
    default:
      return 'Thành Viên';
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

  const wallet = useWalletStore((s) => s.wallet);
  const refreshWallet = useWalletStore((s) => s.refreshWallet);

  const notifications = useNotificationsStore((s) => s.notifications);
  const refreshNotifications = useNotificationsStore((s) => s.refreshNotifications);

  const [timeRange, setTimeRange] = useState<TimeRangeFilter>('ALL');
  const [timePickerOpen, setTimePickerOpen] = useState(false);
  const [depositOpen, setDepositOpen] = useState(false);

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
      refreshWallet(),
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
    refreshWallet,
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
        (o) =>
          o.status === 'IN_PROGRESS' ||
          o.status === 'PAID' ||
          o.status === 'APPROVED' ||
          o.status === 'WAITING_ACCEPTANCE'
      ),
    [orders]
  );

  const completedOrders = useMemo(
    () => orders.filter((o) => o.status === 'COMPLETED' || o.status === 'SETTLED'),
    [orders]
  );

  const completedOrdersSpent = useMemo(
    () =>
      completedOrders.reduce(
        (sum, order) => sum + (Number.isFinite(order.totalPrice) ? order.totalPrice : 0),
        0
      ),
    [completedOrders]
  );

  const vip = useMemo(
    () => resolveVipTier(user, completedOrdersSpent),
    [user, completedOrdersSpent]
  );

  const spotlightOrder = activeOrders[0] ?? null;
  const spotlightGameMeta = useMemo(
    () => (spotlightOrder ? getGameMeta(spotlightOrder.gameCode) : null),
    [spotlightOrder]
  );

  const filteredRecentOrders = useMemo(
    () => filterOrdersByTimeRange(orders, timeRange).slice(0, 6),
    [orders, timeRange]
  );

  const selectedRangeLabel =
    TIME_RANGE_OPTIONS.find((opt) => opt.key === timeRange)?.label ?? 'Toàn thời gian';

  const displayBalance = wallet?.balance ?? user?.walletBalance ?? 0;
  const completedCount = isBooster
    ? (boosterStats?.completedOrders ?? completedOrders.length)
    : completedOrders.length;
  const fourthMetricValue = isBooster
    ? (boosterStats?.totalEarnings ?? 0)
    : Math.max(completedOrdersSpent, user?.totalSpent ?? 0);

  const handleOpenOrder = useCallback(
    (order: MobileOrder) => {
      router.push({ pathname: '/order/[id]', params: { id: order.id } });
    },
    [router]
  );

  const handleOpenDeposit = useCallback(() => {
    if (!wallet?.bankInfo) {
      void refreshWallet();
    }
    setDepositOpen(true);
  }, [wallet?.bankInfo, refreshWallet]);

  const handleDepositSuccess = useCallback(() => {
    void Promise.allSettled([refreshProfile(), refreshWallet()]);
  }, [refreshProfile, refreshWallet]);

  const handleQuickServicePress = useCallback(
    (item: QuickServiceItem) => {
      if (isBooster || isAdmin) {
        router.push({ pathname: '/(tabs)/orders', params: { game: item.gameCode } });
        return;
      }
      router.push({ pathname: '/book', params: { game: item.gameCode } });
    },
    [router, isBooster, isAdmin]
  );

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
          {/* 1. COMMAND CENTER HEADER CARD (1:1 Web Mobile Parity) */}
          <FadeSlideIn delay={0}>
            <LinearGradient
              colors={['#081021', '#0B162C', '#0F1B35']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.commandCard}
            >
              <View style={styles.commandGlowTopRight} pointerEvents="none" />
              <View style={styles.commandGlowBottomLeft} pointerEvents="none" />

              {/* Identity Header Row */}
              <View style={styles.identityRow}>
                <AnimatedPressable
                  onPress={() => router.push('/(tabs)/account')}
                  scaleTo={0.96}
                  haptic
                  style={styles.avatarBorderWrap}
                >
                  <LinearGradient
                    colors={['#22D3EE', '#2563EB']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.avatarGradientBorder}
                  >
                    <UserAvatar
                      uri={user?.avatarUrl}
                      size={52}
                      borderRadius={12}
                      borderColor="transparent"
                    />
                  </LinearGradient>
                  <View style={styles.avatarShieldBadge}>
                    <ShieldCheck size={11} color={Colors.cyan} />
                  </View>
                </AnimatedPressable>

                <View style={styles.identityContent}>
                  <View style={styles.identityNameRow}>
                    <Text style={styles.identityUsername} numberOfLines={1}>
                      {user?.username || 'Game thủ LeoRank'}
                    </Text>
                    <VipBadgeIcon role={user?.role} tierKey={vip.tierKey} size={20} />
                    <View
                      style={[
                        styles.vipTierPill,
                        {
                          backgroundColor: isBooster
                            ? Colors.amberBg
                            : isAdmin
                              ? Colors.purpleBg
                              : vip.pillBg,
                          borderColor: isBooster
                            ? Colors.amberBorder
                            : isAdmin
                              ? Colors.purpleBorder
                              : vip.pillBorder,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.vipTierText,
                          {
                            color: isBooster
                              ? Colors.amber
                              : isAdmin
                                ? Colors.purple
                                : vip.pillText,
                          },
                        ]}
                        numberOfLines={1}
                      >
                        {isBooster || isAdmin ? formatRolePillLabel(user?.role) : vip.name}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.kycRow}>
                    <View style={styles.kycPill}>
                      <PulseDot color={Colors.emerald} size={6} />
                      <Text style={styles.kycText} numberOfLines={1}>
                        Đã xác thực KYC
                      </Text>
                    </View>
                    <Text style={styles.activeOrdersInline} numberOfLines={1}>
                      Đang có{' '}
                      <Text style={styles.activeOrdersInlineBold}>
                        {activeOrders.length}
                      </Text>{' '}
                      đơn cày
                    </Text>
                  </View>
                </View>

                <AnimatedPressable
                  onPress={() => router.push('/(tabs)/notifications')}
                  accessibilityLabel="Thông báo"
                  scaleTo={0.9}
                  haptic
                  style={styles.bellBtn}
                >
                  <Bell size={17} color={Colors.textPrimary} />
                  {unreadCount > 0 ? (
                    <View style={styles.bellBadge}>
                      <Text style={styles.bellBadgeText}>
                        {unreadCount > 9 ? '9+' : String(unreadCount)}
                      </Text>
                    </View>
                  ) : null}
                </AnimatedPressable>
              </View>

              {/* Command Center Action Buttons */}
              {!isBooster && !isAdmin ? (
                <View style={styles.commandActionsWrap}>
                  <AnimatedPressable
                    onPress={() => router.push('/book')}
                    scaleTo={0.97}
                    haptic
                    style={styles.commandPrimaryWrap}
                  >
                    <LinearGradient
                      colors={['#06B6D4', '#2563EB']}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      style={styles.commandPrimaryBtn}
                    >
                      <Zap size={16} color="#FDE047" />
                      <Text style={styles.commandPrimaryText}>Tạo Đơn Cày Mới</Text>
                    </LinearGradient>
                  </AnimatedPressable>

                  <View style={styles.commandSecondaryRow}>
                    <AnimatedPressable
                      onPress={handleOpenDeposit}
                      scaleTo={0.96}
                      haptic
                      style={styles.commandSecondaryBtn}
                    >
                      <CreditCard size={15} color={Colors.cyan} />
                      <Text style={styles.commandSecondaryText}>Nạp VietQR</Text>
                    </AnimatedPressable>

                    <AnimatedPressable
                      onPress={() => router.push('/(tabs)/account')}
                      scaleTo={0.96}
                      haptic
                      style={styles.commandSecondaryBtn}
                    >
                      <Wallet size={15} color={Colors.textSecondary} />
                      <Text style={styles.commandSecondaryText}>Ví Tiền</Text>
                    </AnimatedPressable>
                  </View>
                </View>
              ) : null}

              {isBooster ? (
                <View style={styles.commandActionsWrap}>
                  <AnimatedPressable
                    onPress={() =>
                      router.push({ pathname: '/(tabs)/orders', params: { mode: 'market' } })
                    }
                    scaleTo={0.97}
                    haptic
                    style={styles.commandPrimaryWrap}
                  >
                    <LinearGradient
                      colors={['#F59E0B', '#D97706']}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      style={styles.commandPrimaryBtn}
                    >
                      <Briefcase size={16} color={Colors.white} />
                      <Text style={styles.commandPrimaryText}>
                        Chợ Nhận Đơn &amp; Đơn Chỉ Định
                      </Text>
                    </LinearGradient>
                  </AnimatedPressable>

                  <View style={styles.commandSecondaryRow}>
                    <AnimatedPressable
                      onPress={() => router.push('/booster/studio')}
                      scaleTo={0.96}
                      haptic
                      style={styles.commandSecondaryBtn}
                    >
                      <Sliders size={15} color={Colors.cyan} />
                      <Text style={styles.commandSecondaryText}>Booster Studio</Text>
                    </AnimatedPressable>

                    <AnimatedPressable
                      onPress={() => router.push('/(tabs)/account')}
                      scaleTo={0.96}
                      haptic
                      style={styles.commandSecondaryBtn}
                    >
                      <Wallet size={15} color={Colors.textSecondary} />
                      <Text style={styles.commandSecondaryText}>Ví Tiền</Text>
                    </AnimatedPressable>
                  </View>
                </View>
              ) : null}

              {isAdmin ? (
                <View style={styles.commandActionsWrap}>
                  <AnimatedPressable
                    onPress={() => router.push('/admin')}
                    scaleTo={0.97}
                    haptic
                    style={styles.commandPrimaryWrap}
                  >
                    <LinearGradient
                      colors={['#9333EA', '#4F46E5']}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      style={styles.commandPrimaryBtn}
                    >
                      <Shield size={16} color={Colors.white} />
                      <Text style={styles.commandPrimaryText}>
                        Trung Tâm Quản Trị Admin
                      </Text>
                    </LinearGradient>
                  </AnimatedPressable>

                  <View style={styles.adminQuickRow}>
                    <AnimatedPressable
                      onPress={() =>
                        router.push({ pathname: '/admin', params: { tab: 'disputes' } })
                      }
                      scaleTo={0.95}
                      haptic
                      style={styles.adminMiniBtn}
                    >
                      <AlertTriangle size={14} color={Colors.rose} />
                      <Text style={styles.adminMiniText}>Khiếu nại</Text>
                    </AnimatedPressable>
                    <AnimatedPressable
                      onPress={() =>
                        router.push({ pathname: '/admin', params: { tab: 'withdrawals' } })
                      }
                      scaleTo={0.95}
                      haptic
                      style={styles.adminMiniBtn}
                    >
                      <Landmark size={14} color={Colors.amber} />
                      <Text style={styles.adminMiniText}>Rút tiền</Text>
                    </AnimatedPressable>
                    <AnimatedPressable
                      onPress={() =>
                        router.push({ pathname: '/admin', params: { tab: 'users' } })
                      }
                      scaleTo={0.95}
                      haptic
                      style={styles.adminMiniBtn}
                    >
                      <Users size={14} color={Colors.cyan} />
                      <Text style={styles.adminMiniText}>Users</Text>
                    </AnimatedPressable>
                  </View>
                </View>
              ) : null}
            </LinearGradient>
          </FadeSlideIn>

          {/* 2. SPOTLIGHT ACTIVE ORDER (LIVE TRACKING) */}
          {spotlightOrder ? (
            <FadeSlideIn delay={60}>
              <LinearGradient
                colors={['rgba(6, 182, 212, 0.14)', '#0B1320', '#090D16']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.spotlightCard}
              >
                <View style={styles.spotlightTopRow}>
                  <View style={styles.spotlightLiveBadge}>
                    <PulseDot color={Colors.cyan} size={7} />
                    <Text style={styles.spotlightLiveText}>
                      ĐANG CÀY (LIVE TRACKING)
                    </Text>
                  </View>
                  <Text style={styles.spotlightDotSep}>•</Text>
                  <Text style={styles.spotlightCode}>#{spotlightOrder.orderCode}</Text>
                  <View style={styles.escrowPill}>
                    <ShieldCheck size={11} color={Colors.emerald} />
                    <Text style={styles.escrowPillText}>Bảo đảm Ký quỹ</Text>
                  </View>
                </View>

                <View style={styles.spotlightTitleRow}>
                  <GameLogo gameCode={spotlightOrder.gameCode} size={24} />
                  <Text style={styles.spotlightServiceTitle} numberOfLines={1}>
                    {formatServiceLabel(spotlightOrder.serviceType)}
                  </Text>
                  {spotlightOrder.currentRank || spotlightOrder.targetRank ? (
                    <View style={styles.spotlightRankPill}>
                      <Text style={styles.spotlightRankFrom} numberOfLines={1}>
                        {formatRankDisplay(spotlightOrder.currentRank) || 'Hiện tại'}
                      </Text>
                      <ArrowRight size={11} color={Colors.cyan} />
                      <Text style={styles.spotlightRankTo} numberOfLines={1}>
                        {formatRankDisplay(spotlightOrder.targetRank) || 'Mục tiêu'}
                      </Text>
                    </View>
                  ) : null}
                </View>

                <Text style={styles.spotlightDesc}>
                  Booster đang được hệ thống giám sát tự động qua VPN riêng. Mọi trận đấu
                  đều cập nhật điểm {spotlightGameMeta?.pointUnit || 'LP'} trực tiếp.
                </Text>

                <AnimatedPressable
                  onPress={() => handleOpenOrder(spotlightOrder)}
                  scaleTo={0.97}
                  haptic
                  style={styles.spotlightCtaBtn}
                >
                  <Text style={styles.spotlightCtaText}>Xem Trận Đấu &amp; Chat</Text>
                  <ArrowRight size={15} color="#05080F" strokeWidth={2.5} />
                </AnimatedPressable>
              </LinearGradient>
            </FadeSlideIn>
          ) : null}

          {/* 3. CORE METRICS 2×2 GRID */}
          <FadeSlideIn delay={110}>
            <View style={styles.metricsWrap}>
              <View style={styles.metricsRow}>
                {/* Tile 1: SỐ DƯ KHẢ DỤNG */}
                <AnimatedPressable
                  onPress={handleOpenDeposit}
                  scaleTo={0.97}
                  haptic
                  style={styles.metricCard}
                >
                  <View style={styles.metricHeader}>
                    <Text style={styles.metricTitle} numberOfLines={1}>
                      SỐ DƯ KHẢ DỤNG
                    </Text>
                    <View
                      style={[
                        styles.metricIconBox,
                        { backgroundColor: 'rgba(6, 182, 212, 0.14)' },
                      ]}
                    >
                      <Wallet size={15} color={Colors.cyan} />
                    </View>
                  </View>
                  <Text
                    style={[styles.metricValue, { color: Colors.cyan }]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                  >
                    {formatVnd(displayBalance)}
                  </Text>
                  <View style={styles.metricFooterRow}>
                    <Text style={styles.metricFooterLink} numberOfLines={1}>
                      + Nạp thêm tiền
                    </Text>
                    <ArrowUpRight size={12} color={Colors.textSecondary} />
                  </View>
                </AnimatedPressable>

                {/* Tile 2: ĐANG THỰC HIỆN */}
                <AnimatedPressable
                  onPress={() => router.push('/(tabs)/orders')}
                  scaleTo={0.97}
                  haptic
                  style={styles.metricCard}
                >
                  <View style={styles.metricHeader}>
                    <Text style={styles.metricTitle} numberOfLines={1}>
                      ĐANG THỰC HIỆN
                    </Text>
                    <View
                      style={[
                        styles.metricIconBox,
                        { backgroundColor: 'rgba(245, 158, 11, 0.14)' },
                      ]}
                    >
                      <Clock size={15} color={Colors.amber} />
                    </View>
                  </View>
                  <Text style={[styles.metricValueCount, { color: Colors.amber }]}>
                    {activeOrders.length}
                  </Text>
                  <View style={styles.metricFooterRow}>
                    <Text style={styles.metricFooterLink} numberOfLines={1}>
                      Xem hàng đợi
                    </Text>
                    <ArrowUpRight size={12} color={Colors.textSecondary} />
                  </View>
                </AnimatedPressable>
              </View>

              <View style={styles.metricsRow}>
                {/* Tile 3: ĐÃ HOÀN THÀNH */}
                <AnimatedPressable
                  onPress={() => router.push('/(tabs)/orders')}
                  scaleTo={0.97}
                  haptic
                  style={styles.metricCard}
                >
                  <View style={styles.metricHeader}>
                    <Text style={styles.metricTitle} numberOfLines={1}>
                      ĐÃ HOÀN THÀNH
                    </Text>
                    <View
                      style={[
                        styles.metricIconBox,
                        { backgroundColor: 'rgba(16, 185, 129, 0.14)' },
                      ]}
                    >
                      <Trophy size={15} color={Colors.emerald} />
                    </View>
                  </View>
                  <Text style={[styles.metricValueCount, { color: Colors.emerald }]}>
                    {completedCount}
                  </Text>
                  <View style={styles.metricFooterRow}>
                    <Text style={styles.metricFooterMuted} numberOfLines={1}>
                      Tỷ lệ:{' '}
                      <Text style={styles.metricFooterEmerald}>100% Win</Text>
                    </Text>
                  </View>
                </AnimatedPressable>

                {/* Tile 4: TỔNG CHI TIÊU & VIP */}
                <AnimatedPressable
                  onPress={() => router.push('/(tabs)/account')}
                  scaleTo={0.97}
                  haptic
                  style={styles.metricCard}
                >
                  <View style={styles.metricHeader}>
                    <Text style={styles.metricTitle} numberOfLines={1}>
                      {isBooster ? 'TỔNG THU NHẬP' : 'TỔNG CHI TIÊU & VIP'}
                    </Text>
                    <View
                      style={[
                        styles.metricIconBox,
                        { backgroundColor: 'rgba(168, 85, 247, 0.14)' },
                      ]}
                    >
                      <Crown size={15} color={Colors.purple} />
                    </View>
                  </View>
                  <Text
                    style={[styles.metricValue, { color: Colors.purple }]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                  >
                    {formatVnd(fourthMetricValue)}
                  </Text>
                  <View style={styles.metricFooterBetween}>
                    <Text style={styles.metricFooterMuted}>
                      {isBooster ? 'Đánh giá:' : 'Giảm:'}
                    </Text>
                    <Text style={styles.metricFooterAmber}>
                      {isBooster
                        ? `${(boosterStats?.rating ?? 5).toFixed(1)}/5`
                        : vip.discountLabel}
                    </Text>
                  </View>
                </AnimatedPressable>
              </View>
            </View>
          </FadeSlideIn>

          {/* 4. ĐẶT DỊCH VỤ CÀY NHANH (2×2 Grid Matching Web 1:1) */}
          <FadeSlideIn delay={160}>
            <View style={styles.sectionCard}>
              <View style={styles.quickHeaderRow}>
                <View style={styles.quickHeaderLeft}>
                  <View style={styles.quickTitleRow}>
                    <Flame size={17} color={Colors.amber} />
                    <Text style={styles.sectionCardTitle} numberOfLines={1}>
                      Đặt Dịch Vụ Cày Nhanh
                    </Text>
                  </View>
                  <Text style={styles.sectionCardSubtitle}>
                    Ước tính giá và ghép Booster Thách Đấu trong 3 phút.
                  </Text>
                </View>

                <AnimatedPressable
                  onPress={() => router.push('/book')}
                  scaleTo={0.94}
                  haptic
                  style={styles.quickSeeAllBtn}
                >
                  <Text style={styles.quickSeeAllText}>Xem tất cả</Text>
                  <ChevronRight size={14} color={Colors.cyan} />
                </AnimatedPressable>
              </View>

              <View style={styles.quickGridWrap}>
                {[QUICK_SERVICES.slice(0, 2), QUICK_SERVICES.slice(2, 4)].map(
                  (pair, rowIdx) => (
                    <View key={rowIdx} style={styles.quickGridRow}>
                      {pair.map((item) => (
                        <AnimatedPressable
                          key={item.id}
                          onPress={() => handleQuickServicePress(item)}
                          scaleTo={0.96}
                          haptic
                          style={styles.quickTile}
                        >
                          <View style={styles.quickTileTop}>
                            <Text style={styles.quickTileTag} numberOfLines={1}>
                              {item.tag}
                            </Text>
                            <GameLogo gameCode={item.gameCode} size={18} />
                          </View>

                          <Text style={styles.quickTileTitle} numberOfLines={2}>
                            {item.title}
                          </Text>

                          <View style={styles.quickTileFooter}>
                            <Text style={styles.quickTileCta}>Đặt ngay</Text>
                            <ArrowRight size={13} color={Colors.textMuted} />
                          </View>
                        </AnimatedPressable>
                      ))}
                    </View>
                  )
                )}
              </View>
            </View>
          </FadeSlideIn>

          {/* 5. LỊCH SỬ ĐƠN HÀNG GẦN ĐÂY (Matching Web 1:1) */}
          <FadeSlideIn delay={210}>
            <View style={styles.sectionCard}>
              <View style={styles.recentHeaderBlock}>
                <View style={styles.recentTitleRow}>
                  <View style={styles.recentGamepadBox}>
                    <Gamepad2 size={17} color={Colors.cyan} />
                  </View>
                  <Text style={styles.recentTitle}>Lịch Sử Đơn Hàng Gần Đây</Text>
                </View>
                <Text style={styles.sectionCardSubtitle}>
                  Tiền cọc bảo đảm an toàn qua hệ thống Escrow.
                </Text>
              </View>

              {/* Toolbar: Time Filter + Xem tất cả */}
              <View style={styles.recentToolbar}>
                <AnimatedPressable
                  onPress={() => setTimePickerOpen(true)}
                  scaleTo={0.96}
                  haptic
                  style={styles.timeFilterBtn}
                >
                  <Text style={styles.timeFilterText} numberOfLines={1}>
                    {selectedRangeLabel}
                  </Text>
                  <ChevronDown size={14} color={Colors.textSecondary} />
                </AnimatedPressable>

                <AnimatedPressable
                  onPress={() => router.push('/(tabs)/orders')}
                  scaleTo={0.95}
                  haptic
                  style={styles.recentAllPill}
                >
                  <Text style={styles.recentAllText}>Xem tất cả</Text>
                  <ArrowUpRight size={13} color={Colors.cyan} />
                </AnimatedPressable>
              </View>

              <View style={styles.recentDivider} />

              {filteredRecentOrders.length === 0 ? (
                <EmptyState
                  icon={<Sparkles size={24} color={Colors.textMuted} />}
                  title="Chưa có đơn hàng nào"
                  description={
                    timeRange === 'ALL'
                      ? isBooster
                        ? 'Chuyển sang Chợ Nhận Đơn để nhận các đơn hàng mới.'
                        : 'Bấm "Tạo Đơn Cày Mới" ở trên để bắt đầu leo rank ngay.'
                      : 'Không có đơn hàng nào trong khoảng thời gian đã chọn.'
                  }
                />
              ) : (
                <View style={styles.recentList}>
                  {filteredRecentOrders.map((order) => {
                    const gameMeta = getGameMeta(order.gameCode);
                    const statusVis = getRecentStatusVisual(order.status);
                    const hasRank = Boolean(order.currentRank || order.targetRank);
                    const priceAmount = isBooster ? order.boosterPayout : order.totalPrice;

                    return (
                      <AnimatedPressable
                        key={order.id}
                        onPress={() => handleOpenOrder(order)}
                        scaleTo={0.98}
                        haptic
                        style={styles.recentOrderCard}
                      >
                        {/* Top row: Order code + Glowing status badge */}
                        <View style={styles.roTopRow}>
                          <Text style={styles.roCode}>#{order.orderCode}</Text>
                          <View
                            style={[
                              styles.roStatusPill,
                              {
                                backgroundColor: statusVis.bg,
                                borderColor: statusVis.border,
                              },
                            ]}
                          >
                            {statusVis.pulse ? (
                              <PulseDot color={statusVis.dotColor} size={6} />
                            ) : (
                              <View
                                style={[
                                  styles.roStaticDot,
                                  { backgroundColor: statusVis.dotColor },
                                ]}
                              />
                            )}
                            <Text
                              style={[styles.roStatusText, { color: statusVis.text }]}
                              numberOfLines={1}
                            >
                              {statusVis.label}
                            </Text>
                          </View>
                        </View>

                        {/* Middle row 1: Dịch vụ */}
                        <View style={styles.roDetailRow}>
                          <Text style={styles.roLabel}>Dịch vụ</Text>
                          <View style={styles.roServiceRight}>
                            <GameLogo gameCode={order.gameCode} size={34} />
                            <View style={styles.roServiceTextCol}>
                              <View style={styles.roServiceTitleLine}>
                                <View
                                  style={[
                                    styles.roGameChip,
                                    {
                                      backgroundColor: gameMeta.badgeBg,
                                      borderColor: gameMeta.badgeBorder,
                                    },
                                  ]}
                                >
                                  <Text
                                    style={[
                                      styles.roGameChipText,
                                      { color: gameMeta.accentColor },
                                    ]}
                                    numberOfLines={1}
                                  >
                                    {gameMeta.shortName}
                                  </Text>
                                </View>
                                <Text style={styles.roServiceName} numberOfLines={1}>
                                  {formatServiceLabel(order.serviceType)}
                                </Text>
                              </View>
                              {hasRank ? (
                                <Text style={styles.roRankRoute} numberOfLines={1}>
                                  {formatRankDisplay(order.currentRank) || 'Hiện tại'} →{' '}
                                  {formatRankDisplay(order.targetRank) || 'Mục tiêu'}
                                </Text>
                              ) : null}
                            </View>
                          </View>
                        </View>

                        {/* Middle row 2: Tổng thanh toán */}
                        <View style={styles.roPriceRow}>
                          <Text style={styles.roLabel}>
                            {isBooster ? 'Thu nhập Booster' : 'Tổng thanh toán'}
                          </Text>
                          <Text style={styles.roPriceValue}>
                            {formatVnd(priceAmount)}
                          </Text>
                        </View>

                        {/* Footer row: Timestamp + Chevron square button */}
                        <View style={styles.roFooterRow}>
                          <View style={styles.roTimeWrap}>
                            <Clock size={12} color={Colors.textMuted} />
                            <Text style={styles.roTimeText}>
                              {formatTimeVi(order.createdAt)}  {formatDateVi(order.createdAt)}
                            </Text>
                          </View>
                          <View style={styles.roChevronBtn}>
                            <ChevronRight size={15} color={Colors.textSecondary} />
                          </View>
                        </View>
                      </AnimatedPressable>
                    );
                  })}
                </View>
              )}
            </View>
          </FadeSlideIn>
        </View>
      </ScrollView>

      {/* Time Filter Animated Picker Modal */}
      <AnimatedPanel
        visible={timePickerOpen}
        variant="dialog"
        onClose={() => setTimePickerOpen(false)}
        contentStyle={styles.pickerCard}
      >
        <Text style={styles.pickerTitle}>Lọc theo thời gian</Text>
        <View style={styles.pickerList}>
          {TIME_RANGE_OPTIONS.map((opt) => {
            const active = opt.key === timeRange;
            return (
              <AnimatedPressable
                key={opt.key}
                onPress={() => {
                  setTimeRange(opt.key);
                  setTimePickerOpen(false);
                }}
                scaleTo={0.97}
                haptic
                style={[styles.pickerOption, active ? styles.pickerOptionActive : null]}
              >
                <Text
                  style={[
                    styles.pickerOptionText,
                    active ? styles.pickerOptionTextActive : null,
                  ]}
                >
                  {opt.label}
                </Text>
                {active ? <Check size={16} color={Colors.cyan} /> : null}
              </AnimatedPressable>
            );
          })}
        </View>
      </AnimatedPanel>

      {/* Direct SePay VietQR Deposit Modal */}
      <DepositModal
        visible={depositOpen}
        username={user?.username || 'LEORANK'}
        currentBalance={displayBalance}
        bankInfo={wallet?.bankInfo ?? null}
        onClose={() => setDepositOpen(false)}
        onSuccess={handleDepositSuccess}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.bg,
  },
  container: {
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.xxl,
  },
  pageInner: {
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
    gap: 14,
  },

  /* 1. Command Center Header Card */
  commandCard: {
    borderRadius: 22,
    borderWidth: 1,
    borderColor: 'rgba(6, 182, 212, 0.25)',
    padding: 16,
    overflow: 'hidden',
    position: 'relative',
  },
  commandGlowTopRight: {
    position: 'absolute',
    top: -40,
    right: -30,
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: 'rgba(6, 182, 212, 0.12)',
  },
  commandGlowBottomLeft: {
    position: 'absolute',
    bottom: -44,
    left: -30,
    width: 130,
    height: 130,
    borderRadius: 65,
    backgroundColor: 'rgba(37, 99, 235, 0.12)',
  },
  identityRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  avatarBorderWrap: {
    position: 'relative',
    flexShrink: 0,
  },
  avatarGradientBorder: {
    padding: 2,
    borderRadius: 14,
  },
  avatarShieldBadge: {
    position: 'absolute',
    right: -4,
    bottom: -4,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#0A0E17',
    borderWidth: 1.5,
    borderColor: 'rgba(34, 211, 238, 0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  identityContent: {
    flex: 1,
    minWidth: 0,
    paddingTop: 2,
  },
  identityNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  identityUsername: {
    fontSize: 19,
    fontWeight: '900',
    color: Colors.white,
    letterSpacing: -0.3,
    maxWidth: 145,
  },
  vipTierPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 7,
    borderWidth: 1,
  },
  vipTierText: {
    fontSize: 10.5,
    fontWeight: '800',
  },
  kycRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 7,
  },
  kycPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.full,
    backgroundColor: 'rgba(16, 185, 129, 0.13)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.28)',
  },
  kycText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.emerald,
  },
  activeOrdersInline: {
    fontSize: 11.5,
    color: Colors.textSecondary,
    fontWeight: '500',
  },
  activeOrdersInlineBold: {
    color: Colors.white,
    fontWeight: '800',
  },
  bellBtn: {
    width: 36,
    height: 36,
    borderRadius: Radius.full,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  bellBadge: {
    position: 'absolute',
    top: -3,
    right: -3,
    minWidth: 17,
    height: 17,
    borderRadius: 9,
    backgroundColor: Colors.rose,
    borderWidth: 1.5,
    borderColor: '#0A1429',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  bellBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    color: Colors.white,
    lineHeight: 11,
  },
  commandActionsWrap: {
    marginTop: 16,
    gap: 10,
  },
  commandPrimaryWrap: {
    borderRadius: 14,
    overflow: 'hidden',
  },
  commandPrimaryBtn: {
    height: 46,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  commandPrimaryText: {
    fontSize: 14.5,
    fontWeight: '800',
    color: Colors.white,
    letterSpacing: -0.1,
  },
  commandSecondaryRow: {
    flexDirection: 'row',
    gap: 10,
  },
  commandSecondaryBtn: {
    flex: 1,
    height: 42,
    borderRadius: 12,
    backgroundColor: 'rgba(9, 13, 22, 0.55)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.11)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  commandSecondaryText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  adminQuickRow: {
    flexDirection: 'row',
    gap: 8,
  },
  adminMiniBtn: {
    flex: 1,
    height: 40,
    borderRadius: 12,
    backgroundColor: 'rgba(9, 13, 22, 0.55)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.11)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  adminMiniText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textPrimary,
  },

  /* 2. Spotlight Active Order Card */
  spotlightCard: {
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(6, 182, 212, 0.30)',
    padding: 16,
  },
  spotlightTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  spotlightLiveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  spotlightLiveText: {
    fontSize: 10.5,
    fontWeight: '900',
    color: Colors.cyan,
    letterSpacing: 0.4,
  },
  spotlightDotSep: {
    fontSize: 11,
    color: Colors.textMuted,
  },
  spotlightCode: {
    fontSize: 11.5,
    fontWeight: '700',
    color: Colors.textSecondary,
    fontVariant: ['tabular-nums'],
  },
  escrowPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.full,
    backgroundColor: 'rgba(16, 185, 129, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.28)',
  },
  escrowPillText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: Colors.emerald,
  },
  spotlightTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
  },
  spotlightServiceTitle: {
    fontSize: 17.5,
    fontWeight: '900',
    color: Colors.white,
    letterSpacing: -0.2,
  },
  spotlightRankPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.09)',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
  },
  spotlightRankFrom: {
    fontSize: 11.5,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  spotlightRankTo: {
    fontSize: 11.5,
    fontWeight: '800',
    color: Colors.cyan,
  },
  spotlightDesc: {
    fontSize: 12,
    lineHeight: 18,
    color: Colors.textSecondary,
    marginTop: 8,
  },
  spotlightCtaBtn: {
    marginTop: 14,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#06B6D4',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  spotlightCtaText: {
    fontSize: 13.5,
    fontWeight: '900',
    color: '#05080F',
  },

  /* 3. Core Metrics 2×2 Grid */
  metricsWrap: {
    gap: 10,
  },
  metricsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  metricCard: {
    flex: 1,
    minWidth: 0,
    backgroundColor: '#0D111A',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    padding: 14,
    minHeight: 118,
    justifyContent: 'space-between',
  },
  metricHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  metricTitle: {
    flex: 1,
    fontSize: 10,
    fontWeight: '800',
    color: Colors.textSecondary,
    letterSpacing: 0.3,
  },
  metricIconBox: {
    width: 30,
    height: 30,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  metricValue: {
    fontSize: 18,
    fontWeight: '900',
    letterSpacing: -0.4,
    fontVariant: ['tabular-nums'],
    marginVertical: 6,
  },
  metricValueCount: {
    fontSize: 23,
    fontWeight: '900',
    letterSpacing: -0.4,
    fontVariant: ['tabular-nums'],
    marginVertical: 4,
  },
  metricFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metricFooterBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  metricFooterLink: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#CBD5E1',
  },
  metricFooterMuted: {
    fontSize: 11.5,
    fontWeight: '500',
    color: Colors.textMuted,
  },
  metricFooterEmerald: {
    color: Colors.emerald,
    fontWeight: '800',
  },
  metricFooterAmber: {
    fontSize: 12,
    fontWeight: '900',
    color: Colors.amber,
  },

  /* 4. Quick Services Hub & 5. Recent Orders Outer Card */
  sectionCard: {
    backgroundColor: '#0C1018',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    padding: 16,
  },
  quickHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  quickHeaderLeft: {
    flex: 1,
    minWidth: 0,
  },
  quickTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  sectionCardTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: Colors.white,
    letterSpacing: -0.2,
  },
  sectionCardSubtitle: {
    fontSize: 11.5,
    color: Colors.textMuted,
    marginTop: 4,
    lineHeight: 16,
  },
  quickSeeAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingTop: 2,
    flexShrink: 0,
  },
  quickSeeAllText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.cyan,
  },
  quickGridWrap: {
    gap: 10,
    marginTop: 14,
  },
  quickGridRow: {
    flexDirection: 'row',
    gap: 10,
  },
  quickTile: {
    flex: 1,
    minWidth: 0,
    minHeight: 108,
    backgroundColor: '#111622',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    padding: 13,
    justifyContent: 'space-between',
  },
  quickTileTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  quickTileTag: {
    flex: 1,
    fontSize: 9.5,
    fontWeight: '800',
    color: Colors.cyan,
    letterSpacing: 0.4,
  },
  quickTileTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.textPrimary,
    lineHeight: 18,
    marginVertical: 8,
  },
  quickTileFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  quickTileCta: {
    fontSize: 11.5,
    fontWeight: '600',
    color: Colors.textSecondary,
  },

  /* 5. Recent Orders Section */
  recentHeaderBlock: {
    gap: 2,
  },
  recentTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  recentGamepadBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: 'rgba(6, 182, 212, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(6, 182, 212, 0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  recentTitle: {
    flex: 1,
    fontSize: 17,
    fontWeight: '900',
    color: Colors.white,
    letterSpacing: -0.2,
  },
  recentToolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginTop: 14,
  },
  timeFilterBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 38,
    paddingHorizontal: 13,
    borderRadius: 12,
    backgroundColor: '#111520',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.10)',
  },
  timeFilterText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  recentAllPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    height: 38,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: 'rgba(6, 182, 212, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(6, 182, 212, 0.30)',
  },
  recentAllText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: Colors.cyan,
  },
  recentDivider: {
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    marginVertical: 14,
  },
  recentList: {
    gap: 10,
  },
  recentOrderCard: {
    backgroundColor: '#0A0D14',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    padding: 14,
  },
  roTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 12,
  },
  roCode: {
    fontSize: 13.5,
    fontWeight: '900',
    color: Colors.white,
    fontVariant: ['tabular-nums'],
  },
  roStatusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  roStaticDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  roStatusText: {
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.3,
  },
  roDetailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  roLabel: {
    fontSize: 12,
    color: Colors.textMuted,
    fontWeight: '500',
    flexShrink: 0,
  },
  roServiceRight: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 10,
    minWidth: 0,
  },
  roServiceTextCol: {
    alignItems: 'flex-end',
    flexShrink: 1,
    minWidth: 0,
  },
  roServiceTitleLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    flexWrap: 'wrap',
    gap: 6,
  },
  roGameChip: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
  },
  roGameChipText: {
    fontSize: 10,
    fontWeight: '900',
  },
  roServiceName: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.white,
    flexShrink: 1,
  },
  roRankRoute: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.cyan,
    marginTop: 3,
  },
  roPriceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginTop: 12,
  },
  roPriceValue: {
    fontSize: 14.5,
    fontWeight: '900',
    color: Colors.emerald,
    fontVariant: ['tabular-nums'],
  },
  roFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.06)',
    paddingTop: 10,
    marginTop: 12,
  },
  roTimeWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  roTimeText: {
    fontSize: 11.5,
    color: Colors.textMuted,
    fontVariant: ['tabular-nums'],
  },
  roChevronBtn: {
    width: 30,
    height: 30,
    borderRadius: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.09)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  /* Time Filter Picker Dialog */
  pickerCard: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: Colors.surfaceElevated,
    borderRadius: Radius.xl,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    padding: Spacing.lg,
  },
  pickerTitle: {
    fontSize: 15,
    fontWeight: '900',
    color: Colors.textPrimary,
    marginBottom: Spacing.md,
  },
  pickerList: {
    gap: 8,
  },
  pickerOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: Radius.md,
    backgroundColor: Colors.bg,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  pickerOptionActive: {
    backgroundColor: Colors.cyanBg,
    borderColor: Colors.cyanBorder,
  },
  pickerOptionText: {
    fontSize: 13.5,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  pickerOptionTextActive: {
    color: Colors.cyan,
    fontWeight: '800',
  },
});
