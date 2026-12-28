import React, { useMemo } from 'react';
import { Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import {
  AlertTriangle,
  Bell,
  Briefcase,
  ChevronRight,
  Gamepad2,
  Landmark,
  LayoutDashboard,
  LogOut,
  ShieldCheck,
  Users,
  Wallet,
  X,
  Zap,
} from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Colors, Radius, Spacing } from '@/design-system';
import type { MobileUser } from '@/features/authentication';
import { formatVnd } from '@/shared/utils/formatters';
import { resolveVipTier } from '@/shared/utils/vip-tier';
import { AnimatedPanel } from './AnimatedPanel';
import { AnimatedPressable } from './AnimatedPressable';
import { UserAvatar } from './UserAvatar';
import { VipBadgeIcon } from './VipBadgeIcon';

export interface MobileMenuSheetProps {
  visible: boolean;
  user: MobileUser | null;
  unreadCount: number;
  marketJobsCount: number;
  onClose: () => void;
  onRequestLogout: () => void;
}

interface MenuItemConfig {
  key: string;
  label: string;
  subtitle: string;
  icon: React.ReactNode;
  iconBg: string;
  iconBorder: string;
  badgeText?: string;
  badgeTone?: 'rose' | 'cyan';
  onPress: () => void;
}

export function MobileMenuSheet({
  visible,
  user,
  unreadCount,
  marketJobsCount,
  onClose,
  onRequestLogout,
}: MobileMenuSheetProps) {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const role = user?.role ?? 'CUSTOMER';
  const isBooster = role === 'BOOSTER';
  const isAdmin = role === 'ADMIN' || role === 'STAFF';
  const vipTier = useMemo(() => resolveVipTier(user), [user]);

  const roleLabel =
    role === 'ADMIN'
      ? 'Quản trị viên'
      : role === 'STAFF'
        ? 'Nhân viên'
        : role === 'BOOSTER'
          ? 'Booster'
          : vipTier.name;

  const navigateAndClose = (action: () => void) => {
    onClose();
    setTimeout(action, 90);
  };

  const menuItems: MenuItemConfig[] = [
    {
      key: 'dashboard',
      label: 'Tổng quan',
      subtitle: 'Theo dõi đơn cày & thống kê nhanh',
      icon: <LayoutDashboard size={18} color={Colors.cyan} />,
      iconBg: Colors.cyanBg,
      iconBorder: Colors.cyanBorder,
      onPress: () => navigateAndClose(() => router.navigate('/(tabs)')),
    },
    ...(isBooster
      ? [
          {
            key: 'market',
            label: 'Sàn nhận việc',
            subtitle: 'Chợ đơn công khai & yêu cầu chỉ định',
            icon: <Briefcase size={18} color={Colors.cyan} />,
            iconBg: Colors.cyanBg,
            iconBorder: Colors.cyanBorder,
            badgeText: marketJobsCount > 0 ? (marketJobsCount > 9 ? '9+' : String(marketJobsCount)) : undefined,
            badgeTone: 'cyan' as const,
            onPress: () => navigateAndClose(() => router.navigate('/(tabs)/hire')),
          },
          {
            key: 'booster-orders',
            label: 'Đơn cày của tôi',
            subtitle: 'Cập nhật tiến độ & lịch sử trận đấu',
            icon: <Gamepad2 size={18} color={Colors.purple} />,
            iconBg: Colors.purpleBg,
            iconBorder: Colors.purpleBorder,
            onPress: () => navigateAndClose(() => router.navigate('/(tabs)/orders')),
          },
          {
            key: 'booster-studio',
            label: 'Booster Studio & Dịch vụ',
            subtitle: 'Bật/tắt game, bảng giá & mức rank',
            icon: <Zap size={18} color={Colors.amber} />,
            iconBg: Colors.amberBg,
            iconBorder: Colors.amberBorder,
            onPress: () => navigateAndClose(() => router.push('/booster/studio')),
          },
        ]
      : [
          {
            key: 'hire',
            label: 'Thuê dịch vụ ngay',
            subtitle: 'Đặt đơn cày rank, phân hạng đa tựa game',
            icon: <Zap size={18} color={Colors.cyan} />,
            iconBg: Colors.cyanBg,
            iconBorder: Colors.cyanBorder,
            onPress: () => navigateAndClose(() => router.navigate('/(tabs)/hire')),
          },
          {
            key: 'orders',
            label: isAdmin ? 'Quản lý đơn hàng' : 'Đơn hàng của tôi',
            subtitle: 'Theo dõi tiến độ & chat trực tiếp',
            icon: <Gamepad2 size={18} color={Colors.purple} />,
            iconBg: Colors.purpleBg,
            iconBorder: Colors.purpleBorder,
            onPress: () => navigateAndClose(() => router.navigate('/(tabs)/orders')),
          },
          {
            key: 'boosters',
            label: 'Khám phá Booster',
            subtitle: 'Chọn Booster theo game & tỷ lệ thắng',
            icon: <Users size={18} color={Colors.emerald} />,
            iconBg: Colors.emeraldBg,
            iconBorder: Colors.emeraldBorder,
            onPress: () => navigateAndClose(() => router.push('/boosters')),
          },
        ]),
    {
      key: 'notifications',
      label: 'Thông báo',
      subtitle: unreadCount > 0 ? `Bạn có ${unreadCount} thông báo chưa đọc` : 'Cập nhật đơn hàng & bảo mật',
      icon: <Bell size={18} color={Colors.amber} />,
      iconBg: Colors.amberBg,
      iconBorder: Colors.amberBorder,
      badgeText: unreadCount > 0 ? (unreadCount > 9 ? '9+' : String(unreadCount)) : undefined,
      badgeTone: 'rose',
      onPress: () => navigateAndClose(() => router.push('/(tabs)/notifications')),
    },
    {
      key: 'wallet',
      label: isBooster ? 'Ví tiền & Rút thu nhập' : 'Ví tiền & Tài khoản',
      subtitle: `Khả dụng: ${formatVnd(user?.walletBalance ?? 0)}`,
      icon: <Wallet size={18} color={Colors.emerald} />,
      iconBg: Colors.emeraldBg,
      iconBorder: Colors.emeraldBorder,
      onPress: () => navigateAndClose(() => router.navigate('/(tabs)/account')),
    },
  ];

  const bottomPad = Math.max(insets.bottom, Platform.OS === 'ios' ? 20 : 16);

  return (
    <AnimatedPanel
      visible={visible}
      variant="sheet"
      onClose={onClose}
      contentStyle={[styles.sheetCard, { paddingBottom: bottomPad }]}
    >
      <View style={styles.handleWrap}>
        <View style={styles.handleBar} />
      </View>

      {/* User Header */}
      <View style={styles.headerRow}>
        <View style={styles.userLeft}>
          <UserAvatar
            uri={user?.avatarUrl}
            size={46}
            borderColor={isAdmin ? Colors.purpleBorder : Colors.cyanBorder}
            borderRadius={Radius.md}
          />
          <View style={styles.userMeta}>
            <View style={styles.userNameRow}>
              <Text style={styles.username} numberOfLines={1}>
                {user?.username || 'Thành viên'}
              </Text>
              <VipBadgeIcon role={role} tierKey={vipTier.tierKey} size={18} />
            </View>
            <View style={styles.subBadgeRow}>
              <View style={styles.rolePill}>
                <Text style={styles.rolePillText}>{roleLabel}</Text>
              </View>
              <Text style={styles.balanceText} numberOfLines={1}>
                {formatVnd(user?.walletBalance ?? 0)}
              </Text>
            </View>
          </View>
        </View>

        <AnimatedPressable
          onPress={onClose}
          haptic
          accessibilityLabel="Đóng menu"
          style={styles.closeBtn}
        >
          <X size={18} color={Colors.textSecondary} />
        </AnimatedPressable>
      </View>

      <ScrollView
        style={styles.scrollArea}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.sectionLabel}>ĐIỀU HƯỚNG NHANH</Text>

        <View style={styles.menuList}>
          {menuItems.map((item) => (
            <AnimatedPressable
              key={item.key}
              onPress={item.onPress}
              haptic
              style={styles.menuItem}
            >
              <View
                style={[
                  styles.menuIconWrap,
                  { backgroundColor: item.iconBg, borderColor: item.iconBorder },
                ]}
              >
                {item.icon}
              </View>

              <View style={styles.menuTextCol}>
                <Text style={styles.menuTitle} numberOfLines={1}>
                  {item.label}
                </Text>
                <Text style={styles.menuSubtitle} numberOfLines={1}>
                  {item.subtitle}
                </Text>
              </View>

              {item.badgeText ? (
                <View
                  style={[
                    styles.itemBadge,
                    item.badgeTone === 'cyan' ? styles.itemBadgeCyan : styles.itemBadgeRose,
                  ]}
                >
                  <Text
                    style={[
                      styles.itemBadgeText,
                      item.badgeTone === 'cyan' ? styles.itemBadgeTextDark : null,
                    ]}
                  >
                    {item.badgeText}
                  </Text>
                </View>
              ) : null}

              <ChevronRight size={16} color={Colors.textMuted} />
            </AnimatedPressable>
          ))}
        </View>

        {isAdmin ? (
          <View style={styles.adminSection}>
            <Text style={styles.sectionLabel}>QUẢN TRỊ HỆ THỐNG</Text>
            <AnimatedPressable
              onPress={() => navigateAndClose(() => router.push('/admin'))}
              haptic
              style={styles.adminHeroBtn}
            >
              <ShieldCheck size={18} color={Colors.white} />
              <Text style={styles.adminHeroText}>Trung tâm Quản trị Admin</Text>
              <ChevronRight size={16} color="rgba(255,255,255,0.8)" />
            </AnimatedPressable>

            <View style={styles.adminQuickRow}>
              <AnimatedPressable
                onPress={() =>
                  navigateAndClose(() =>
                    router.push({ pathname: '/admin', params: { tab: 'disputes' } })
                  )
                }
                haptic
                style={styles.adminQuickChip}
              >
                <AlertTriangle size={14} color={Colors.rose} />
                <Text style={styles.adminQuickLabel}>Khiếu nại</Text>
              </AnimatedPressable>

              <AnimatedPressable
                onPress={() =>
                  navigateAndClose(() =>
                    router.push({ pathname: '/admin', params: { tab: 'withdrawals' } })
                  )
                }
                haptic
                style={styles.adminQuickChip}
              >
                <Landmark size={14} color={Colors.amber} />
                <Text style={styles.adminQuickLabel}>Rút tiền</Text>
              </AnimatedPressable>

              <AnimatedPressable
                onPress={() =>
                  navigateAndClose(() =>
                    router.push({ pathname: '/admin', params: { tab: 'users' } })
                  )
                }
                haptic
                style={styles.adminQuickChip}
              >
                <Users size={14} color={Colors.cyan} />
                <Text style={styles.adminQuickLabel}>Users</Text>
              </AnimatedPressable>
            </View>
          </View>
        ) : null}

        {/* Đăng xuất */}
        <AnimatedPressable
          onPress={() => {
            onClose();
            setTimeout(onRequestLogout, 140);
          }}
          haptic
          style={styles.logoutBtn}
        >
          <LogOut size={17} color={Colors.rose} />
          <Text style={styles.logoutText}>Đăng xuất tài khoản</Text>
        </AnimatedPressable>
      </ScrollView>
    </AnimatedPanel>
  );
}

const styles = StyleSheet.create({
  sheetCard: {
    width: '100%',
    maxWidth: 460,
    alignSelf: 'center',
    maxHeight: '84%',
    backgroundColor: '#0C0E14',
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: Colors.borderStrong,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.sm,
  },
  handleWrap: {
    alignItems: 'center',
    paddingVertical: 6,
  },
  handleBar: {
    width: 40,
    height: 4,
    borderRadius: Radius.full,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.md,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  userLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    minWidth: 0,
  },
  userMeta: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  userNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  username: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.textPrimary,
    flexShrink: 1,
  },
  subBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  rolePill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radius.full,
    backgroundColor: 'rgba(139, 92, 246, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.34)',
  },
  rolePillText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#C4B5FD',
  },
  balanceText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.cyan,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: Radius.full,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollArea: {
    marginTop: Spacing.md,
  },
  scrollContent: {
    gap: Spacing.md,
    paddingBottom: Spacing.sm,
  },
  sectionLabel: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.8,
    color: Colors.textMuted,
  },
  menuList: {
    gap: Spacing.sm,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: 11,
    borderRadius: Radius.lg,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  menuIconWrap: {
    width: 38,
    height: 38,
    borderRadius: Radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuTextCol: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  menuTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  menuSubtitle: {
    fontSize: 11.5,
    color: Colors.textMuted,
  },
  itemBadge: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemBadgeRose: {
    backgroundColor: Colors.rose,
  },
  itemBadgeCyan: {
    backgroundColor: Colors.cyan,
  },
  itemBadgeText: {
    fontSize: 10.5,
    fontWeight: '800',
    color: Colors.white,
  },
  itemBadgeTextDark: {
    color: '#050608',
  },
  adminSection: {
    gap: Spacing.sm,
    paddingTop: 2,
  },
  adminHeroBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 44,
    borderRadius: Radius.lg,
    backgroundColor: '#7C3AED',
    paddingHorizontal: Spacing.md,
  },
  adminHeroText: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: '800',
    color: Colors.white,
  },
  adminQuickRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  adminQuickChip: {
    flex: 1,
    height: 40,
    borderRadius: Radius.md,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  adminQuickLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 44,
    borderRadius: Radius.lg,
    backgroundColor: Colors.roseBg,
    borderWidth: 1,
    borderColor: Colors.roseBorder,
    marginTop: 4,
  },
  logoutText: {
    fontSize: 13.5,
    fontWeight: '800',
    color: Colors.rose,
  },
});
