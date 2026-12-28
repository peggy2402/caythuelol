import React, { useEffect, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { Tabs, useRouter } from 'expo-router';
import {
  Bell,
  Briefcase,
  Gamepad2,
  LayoutDashboard,
  Menu,
  Wallet,
  Zap,
} from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Colors, Radius, Spacing } from '@/design-system';
import { useAuthStore } from '@/features/authentication';
import { useNotificationsStore } from '@/features/notifications';
import { useOrdersStore } from '@/features/orders';
import { AnimatedPressable } from '@/shared/components/ui/AnimatedPressable';
import { ConfirmModal } from '@/shared/components/ui/ConfirmModal';
import { MobileSidebarDrawer } from '@/shared/components/ui/MobileSidebarDrawer';
import { UserAvatar } from '@/shared/components/ui/UserAvatar';

function TabIconWrap({
  focused,
  children,
}: {
  focused: boolean;
  children: React.ReactNode;
}) {
  return (
    <View style={[styles.iconPill, focused ? styles.iconPillActive : null]}>
      {children}
    </View>
  );
}

export default function TabsLayout() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const notifications = useNotificationsStore((s) => s.notifications);
  const refreshNotifications = useNotificationsStore((s) => s.refreshNotifications);
  const marketJobs = useOrdersStore((s) => s.marketJobs);
  const directRequests = useOrdersStore((s) => s.directRequests);
  const refreshMarketJobs = useOrdersStore((s) => s.refreshMarketJobs);

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const isBooster = user?.role === 'BOOSTER';
  const isAdmin = user?.role === 'ADMIN' || user?.role === 'STAFF';
  const unreadCount = notifications.filter((n) => !n.isRead).length;
  const marketJobsCount = isBooster ? marketJobs.length + directRequests.length : 0;

  const topInset = Math.max(insets.top, Platform.OS === 'ios' ? 10 : 6);
  const bottomInset = Math.max(insets.bottom, Platform.OS === 'ios' ? 16 : 10);
  const tabBarHeight = 66 + bottomInset;

  useEffect(() => {
    if (!user?.id) return;
    void refreshNotifications();
    if (isBooster) {
      void refreshMarketJobs();
    }
  }, [user?.id, isBooster, refreshNotifications, refreshMarketJobs]);

  const handleConfirmLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
    } finally {
      setLoggingOut(false);
      setLogoutModalOpen(false);
    }
  };

  return (
    <View style={styles.container}>
      {/* Persistent Top Header Bar (1:1 Web Mobile: nút Menu góc trên trái + Chuông & Avatar góc trên phải) */}
      <View style={[styles.topHeader, { paddingTop: topInset }]}>
        <AnimatedPressable
          onPress={() => setSidebarOpen(true)}
          scaleTo={0.9}
          haptic
          accessibilityLabel="Mở menu điều hướng"
          style={styles.menuBtn}
        >
          <Menu size={22} color="#E4E4E7" strokeWidth={2} />
        </AnimatedPressable>

        <View style={styles.topHeaderRight}>
          <AnimatedPressable
            onPress={() => router.push('/(tabs)/notifications')}
            scaleTo={0.9}
            haptic
            accessibilityLabel="Thông báo"
            style={styles.bellBtn}
          >
            <Bell size={20} color={unreadCount > 0 ? Colors.white : Colors.textSecondary} />
            {unreadCount > 0 ? (
              <View style={styles.bellBadge}>
                <Text style={styles.bellBadgeText}>
                  {unreadCount > 99 ? '99+' : String(unreadCount)}
                </Text>
              </View>
            ) : null}
          </AnimatedPressable>

          <View style={styles.headerDivider} />

          <AnimatedPressable
            onPress={() => router.navigate('/(tabs)/account')}
            scaleTo={0.92}
            haptic
            accessibilityLabel="Tài khoản và ví tiền"
            style={styles.avatarBtn}
          >
            <UserAvatar
              uri={user?.avatarUrl}
              size={34}
              borderColor={isAdmin ? Colors.purpleBorder : Colors.cyanBorder}
            />
          </AnimatedPressable>
        </View>
      </View>

      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarStyle: [
            styles.tabBar,
            {
              height: tabBarHeight,
              paddingBottom: bottomInset,
            },
          ],
          tabBarItemStyle: styles.tabItem,
          tabBarActiveTintColor: Colors.cyan,
          tabBarInactiveTintColor: Colors.textMuted,
          tabBarLabelStyle: styles.tabLabel,
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: 'Tổng quan',
            tabBarIcon: ({ color, focused }) => (
              <TabIconWrap focused={focused}>
                <LayoutDashboard size={20} color={color} strokeWidth={focused ? 2.2 : 1.8} />
              </TabIconWrap>
            ),
          }}
        />

        <Tabs.Screen
          name="hire"
          options={{
            title: isBooster ? 'Sàn việc' : 'Thuê ngay',
            tabBarIcon: ({ color, focused }) => (
              <TabIconWrap focused={focused}>
                {isBooster ? (
                  <View>
                    <Briefcase size={20} color={color} strokeWidth={focused ? 2.2 : 1.8} />
                    {marketJobsCount > 0 ? (
                      <View style={styles.marketBadge}>
                        <Text style={styles.marketBadgeText}>
                          {marketJobsCount > 9 ? '9+' : String(marketJobsCount)}
                        </Text>
                      </View>
                    ) : null}
                  </View>
                ) : (
                  <Zap size={20} color={color} strokeWidth={focused ? 2.2 : 1.8} />
                )}
              </TabIconWrap>
            ),
          }}
        />

        <Tabs.Screen
          name="orders"
          options={{
            title: isBooster ? 'Đơn cày' : 'Đơn hàng',
            tabBarIcon: ({ color, focused }) => (
              <TabIconWrap focused={focused}>
                <Gamepad2 size={20} color={color} strokeWidth={focused ? 2.2 : 1.8} />
              </TabIconWrap>
            ),
          }}
        />

        <Tabs.Screen
          name="account"
          listeners={
            isBooster
              ? {
                  tabPress: (e) => {
                    e.preventDefault();
                    router.push('/booster/studio');
                  },
                }
              : undefined
          }
          options={{
            title: isBooster ? 'Dịch vụ' : 'Ví tiền',
            tabBarIcon: ({ color, focused }) => (
              <TabIconWrap focused={focused}>
                {isBooster ? (
                  <Zap size={20} color={color} strokeWidth={focused ? 2.2 : 1.8} />
                ) : (
                  <Wallet size={20} color={color} strokeWidth={focused ? 2.2 : 1.8} />
                )}
              </TabIconWrap>
            ),
          }}
        />

        {/* Ẩn khỏi Bottom Tab Bar; truy cập từ nút Chuông trên Header & Left Sidebar Drawer */}
        <Tabs.Screen
          name="notifications"
          options={{
            href: null,
          }}
        />
      </Tabs>

      <MobileSidebarDrawer
        visible={sidebarOpen}
        user={user}
        unreadCount={unreadCount}
        marketJobsCount={marketJobsCount}
        onClose={() => setSidebarOpen(false)}
        onRequestLogout={() => setLogoutModalOpen(true)}
      />

      <ConfirmModal
        visible={logoutModalOpen}
        title="Đăng xuất khỏi thiết bị?"
        description="Bạn sẽ cần đăng nhập lại để theo dõi tiến độ đơn hàng và nhận thông báo bảo mật."
        confirmLabel="Đăng xuất"
        cancelLabel="Ở lại"
        tone="danger"
        loading={loggingOut}
        onConfirm={() => void handleConfirmLogout()}
        onClose={() => setLogoutModalOpen(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.bg,
  },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingBottom: 10,
    backgroundColor: '#09090B',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.06)',
  },
  menuBtn: {
    width: 40,
    height: 40,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topHeaderRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  bellBtn: {
    width: 38,
    height: 38,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  bellBadge: {
    position: 'absolute',
    top: 3,
    right: 2,
    minWidth: 17,
    height: 17,
    borderRadius: 9,
    backgroundColor: Colors.rose,
    borderWidth: 1.5,
    borderColor: '#09090B',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  bellBadgeText: {
    fontSize: 9,
    fontWeight: '900',
    color: Colors.white,
    lineHeight: 11,
  },
  headerDivider: {
    width: 1,
    height: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  avatarBtn: {
    borderRadius: Radius.full,
  },
  tabBar: {
    backgroundColor: Colors.tabBarBg,
    borderTopColor: 'rgba(255, 255, 255, 0.1)',
    borderTopWidth: 1,
    paddingTop: 6,
    paddingHorizontal: 8,
  },
  tabItem: {
    paddingTop: 0,
    paddingBottom: 2,
    justifyContent: 'center',
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: '700',
    lineHeight: 15,
    marginTop: 2,
    marginBottom: 2,
  },
  iconPill: {
    width: 46,
    height: 28,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconPillActive: {
    backgroundColor: 'rgba(34, 211, 238, 0.12)',
  },
  marketBadge: {
    position: 'absolute',
    top: -6,
    right: -10,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: Colors.cyan,
    borderWidth: 1.5,
    borderColor: Colors.tabBarBg,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  marketBadgeText: {
    fontSize: 9,
    fontWeight: '900',
    color: '#050608',
    lineHeight: 11,
  },
});
