import React, { useEffect } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { Tabs } from 'expo-router';
import { Bell, ClipboardList, LayoutDashboard, Wallet } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Colors, Radius } from '@/design-system';
import { useAuthStore } from '@/features/authentication';
import { useNotificationsStore } from '@/features/notifications';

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
  const insets = useSafeAreaInsets();
  const user = useAuthStore((s) => s.user);
  const notifications = useNotificationsStore((s) => s.notifications);
  const refreshNotifications = useNotificationsStore((s) => s.refreshNotifications);

  const unreadCount = notifications.filter((n) => !n.isRead).length;
  const bottomInset = Math.max(insets.bottom, Platform.OS === 'ios' ? 16 : 12);
  const tabBarHeight = 68 + bottomInset;

  useEffect(() => {
    if (user?.id) {
      void refreshNotifications();
    }
  }, [user?.id, refreshNotifications]);

  return (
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
        name="orders"
        options={{
          title: user?.role === 'BOOSTER' ? 'Đơn & Chợ' : 'Đơn hàng',
          tabBarIcon: ({ color, focused }) => (
            <TabIconWrap focused={focused}>
              <ClipboardList size={20} color={color} strokeWidth={focused ? 2.2 : 1.8} />
            </TabIconWrap>
          ),
        }}
      />
      <Tabs.Screen
        name="notifications"
        options={{
          title: 'Thông báo',
          tabBarIcon: ({ color, focused }) => (
            <TabIconWrap focused={focused}>
              <View>
                <Bell size={20} color={color} strokeWidth={focused ? 2.2 : 1.8} />
                {unreadCount > 0 ? (
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>
                      {unreadCount > 9 ? '9+' : String(unreadCount)}
                    </Text>
                  </View>
                ) : null}
              </View>
            </TabIconWrap>
          ),
        }}
      />
      <Tabs.Screen
        name="account"
        options={{
          title: 'Ví & Tôi',
          tabBarIcon: ({ color, focused }) => (
            <TabIconWrap focused={focused}>
              <Wallet size={20} color={color} strokeWidth={focused ? 2.2 : 1.8} />
            </TabIconWrap>
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: Colors.tabBarBg,
    borderTopColor: Colors.border,
    borderTopWidth: 1,
    paddingTop: 6,
  },
  tabItem: {
    paddingTop: 0,
    paddingBottom: 2,
    justifyContent: 'center',
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: '600',
    lineHeight: 16,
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
  badge: {
    position: 'absolute',
    top: -5,
    right: -8,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: Colors.rose,
    borderWidth: 1.5,
    borderColor: Colors.tabBarBg,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  badgeText: {
    fontSize: 9,
    fontWeight: '700',
    color: Colors.white,
    lineHeight: 11,
  },
});
