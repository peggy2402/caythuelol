import React, { useEffect, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { Tabs, useRouter } from 'expo-router';
import {
  Briefcase,
  Gamepad2,
  LayoutDashboard,
  Menu,
  Wallet,
  Zap,
} from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Colors, Radius } from '@/design-system';
import { useAuthStore } from '@/features/authentication';
import { useNotificationsStore } from '@/features/notifications';
import { useOrdersStore } from '@/features/orders';
import { ConfirmModal } from '@/shared/components/ui/ConfirmModal';
import { MobileMenuSheet } from '@/shared/components/ui/MobileMenuSheet';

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

  const [menuOpen, setMenuOpen] = useState(false);
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const isBooster = user?.role === 'BOOSTER';
  const unreadCount = notifications.filter((n) => !n.isRead).length;
  const marketJobsCount = isBooster ? marketJobs.length + directRequests.length : 0;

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
    <>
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

        <Tabs.Screen
          name="menu"
          listeners={{
            tabPress: (e) => {
              e.preventDefault();
              setMenuOpen(true);
            },
          }}
          options={{
            title: 'Menu',
            tabBarIcon: ({ color }) => (
              <TabIconWrap focused={menuOpen}>
                <View>
                  <Menu
                    size={20}
                    color={menuOpen ? Colors.cyan : color}
                    strokeWidth={menuOpen ? 2.2 : 1.8}
                  />
                  {unreadCount > 0 ? <View style={styles.menuUnreadDot} /> : null}
                </View>
              </TabIconWrap>
            ),
          }}
        />

        {/* Ẩn khỏi Bottom Tab Bar để khớp 100% 5 tab Web Mobile; vẫn truy cập từ nút Chuông & Menu */}
        <Tabs.Screen
          name="notifications"
          options={{
            href: null,
          }}
        />
      </Tabs>

      <MobileMenuSheet
        visible={menuOpen}
        user={user}
        unreadCount={unreadCount}
        marketJobsCount={marketJobsCount}
        onClose={() => setMenuOpen(false)}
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
    </>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: Colors.tabBarBg,
    borderTopColor: 'rgba(255, 255, 255, 0.1)',
    borderTopWidth: 1,
    paddingTop: 6,
    paddingHorizontal: 4,
  },
  tabItem: {
    paddingTop: 0,
    paddingBottom: 2,
    justifyContent: 'center',
  },
  tabLabel: {
    fontSize: 10.5,
    fontWeight: '700',
    lineHeight: 15,
    marginTop: 2,
    marginBottom: 2,
  },
  iconPill: {
    width: 44,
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
  menuUnreadDot: {
    position: 'absolute',
    top: -2,
    right: -3,
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: Colors.rose,
    borderWidth: 1.2,
    borderColor: Colors.tabBarBg,
  },
});
