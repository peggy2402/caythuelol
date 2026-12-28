import React, { useEffect, useState } from 'react';
import {
  Animated,
  Easing,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import { usePathname, useRouter } from 'expo-router';
import {
  AlertTriangle,
  Bell,
  Briefcase,
  ChevronDown,
  ClipboardList,
  CreditCard,
  Crown,
  DollarSign,
  Gamepad2,
  Home,
  LayoutDashboard,
  LogOut,
  Shield,
  ShieldCheck,
  Sparkles,
  Users,
  Wallet,
  X,
  Zap,
} from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Colors, Radius, Spacing } from '@/design-system';
import type { MobileUser } from '@/features/authentication';
import { AnimatedPressable } from './AnimatedPressable';

const LOGO_ASSET = require('../../../../assets/logo.png');
const USE_NATIVE_DRIVER = Platform.OS !== 'web';

export interface MobileSidebarDrawerProps {
  visible: boolean;
  user: MobileUser | null;
  unreadCount: number;
  marketJobsCount: number;
  onClose: () => void;
  onRequestLogout: () => void;
}

interface SidebarNavItemConfig {
  key: string;
  label: string;
  icon: React.ReactNode;
  badgeText?: string;
  badgeTone?: 'cyan' | 'rose';
  active?: boolean;
  onPress: () => void;
}

interface SidebarFolderConfig {
  key: string;
  title: string;
  icon: React.ReactNode;
  defaultOpen?: boolean;
  items: SidebarNavItemConfig[];
}

function SidebarFolder({
  folder,
  isOpen,
  onToggle,
}: {
  folder: SidebarFolderConfig;
  isOpen: boolean;
  onToggle: (key: string) => void;
}) {
  const [chevronAnim] = useState(() => new Animated.Value(isOpen ? 1 : 0));

  useEffect(() => {
    Animated.timing(chevronAnim, {
      toValue: isOpen ? 1 : 0,
      duration: 240,
      easing: Easing.bezier(0.22, 1, 0.36, 1),
      useNativeDriver: USE_NATIVE_DRIVER,
    }).start();
  }, [isOpen, chevronAnim]);

  const rotate = chevronAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['-90deg', '0deg'],
  });

  const hasActiveChild = folder.items.some((item) => item.active);

  return (
    <View style={styles.folderWrap}>
      <AnimatedPressable
        onPress={() => onToggle(folder.key)}
        scaleTo={0.985}
        haptic
        style={[
          styles.folderHeader,
          isOpen || hasActiveChild ? styles.folderHeaderOpen : null,
        ]}
      >
        <View style={styles.folderHeaderLeft}>
          {folder.icon}
          <Text style={styles.folderTitle} numberOfLines={1}>
            {folder.title}
          </Text>
        </View>
        <Animated.View style={{ transform: [{ rotate }] }}>
          <ChevronDown
            size={15}
            color={isOpen ? Colors.cyan : Colors.textMuted}
          />
        </Animated.View>
      </AnimatedPressable>

      {isOpen ? (
        <View
          style={[
            styles.folderChildren,
            hasActiveChild ? styles.folderChildrenActive : null,
          ]}
        >
          {folder.items.map((item) => (
            <AnimatedPressable
              key={item.key}
              onPress={item.onPress}
              scaleTo={0.98}
              haptic
              style={[styles.subItem, item.active ? styles.subItemActive : null]}
            >
              <View style={styles.subItemLeft}>
                {item.icon}
                <Text
                  style={[
                    styles.subItemLabel,
                    item.active ? styles.subItemLabelActive : null,
                  ]}
                  numberOfLines={1}
                >
                  {item.label}
                </Text>
              </View>
              {item.badgeText ? (
                <View
                  style={[
                    styles.itemPillBadge,
                    item.badgeTone === 'rose'
                      ? styles.itemPillBadgeRose
                      : styles.itemPillBadgeCyan,
                  ]}
                >
                  <Text
                    style={[
                      styles.itemPillBadgeText,
                      item.badgeTone === 'rose'
                        ? styles.itemPillBadgeTextRose
                        : styles.itemPillBadgeTextCyan,
                    ]}
                  >
                    {item.badgeText}
                  </Text>
                </View>
              ) : null}
            </AnimatedPressable>
          ))}
        </View>
      ) : null}
    </View>
  );
}

/**
 * Left-Sliding Sidebar Drawer đồng bộ 1:1 với bản Web Mobile (`src/components/Sidebar.tsx`):
 * - Trượt mượt từ cạnh trái (`cubic-bezier(0.22, 1, 0.36, 1)`) kèm backdrop làm mờ.
 * - Nhóm menu dạng folder thu gọn/mở rộng có xoay mũi tên, hỗ trợ đóng bằng ESC trên Web.
 * - Nút Đăng xuất cố định ở đáy mở ConfirmModal (không dùng popup mặc định).
 */
export function MobileSidebarDrawer({
  visible,
  user,
  unreadCount,
  marketJobsCount,
  onClose,
  onRequestLogout,
}: MobileSidebarDrawerProps) {
  const router = useRouter();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const { width: screenWidth } = useWindowDimensions();

  const drawerWidth = Math.min(292, Math.max(256, Math.round(screenWidth * 0.8)));

  const [mounted, setMounted] = useState(visible);
  const [slideAnim] = useState(() => new Animated.Value(visible ? 1 : 0));
  const [backdropAnim] = useState(() => new Animated.Value(visible ? 1 : 0));
  const [openFolders, setOpenFolders] = useState<Record<string, boolean>>({
    ops: true,
    finance: true,
    services: true,
    boosterJobs: true,
    boosterFinance: true,
    customerServices: true,
    customerWallet: true,
  });

  if (visible && !mounted) {
    setMounted(true);
  }

  useEffect(() => {
    if (visible) {
      slideAnim.setValue(0);
      backdropAnim.setValue(0);
      Animated.parallel([
        Animated.timing(backdropAnim, {
          toValue: 1,
          duration: 240,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(slideAnim, {
          toValue: 1,
          duration: 300,
          easing: Easing.bezier(0.22, 1, 0.36, 1),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]).start();
      return;
    }

    if (!mounted) return;
    Animated.parallel([
      Animated.timing(backdropAnim, {
        toValue: 0,
        duration: 200,
        easing: Easing.in(Easing.quad),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 240,
        easing: Easing.bezier(0.4, 0, 1, 1),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
    ]).start(({ finished }) => {
      if (finished) {
        setMounted(false);
      }
    });
  }, [visible, mounted, slideAnim, backdropAnim]);

  useEffect(() => {
    if (!mounted || Platform.OS !== 'web' || typeof window === 'undefined') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mounted, onClose]);

  if (!mounted) return null;

  const role = user?.role ?? 'CUSTOMER';
  const isBooster = role === 'BOOSTER';
  const isAdmin = role === 'ADMIN' || role === 'STAFF';
  const isOverviewActive = pathname === '/' || pathname === '/index';

  const navigateAndClose = (action: () => void) => {
    onClose();
    setTimeout(action, 110);
  };

  const toggleFolder = (key: string) => {
    setOpenFolders((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const folders: SidebarFolderConfig[] = isAdmin
    ? [
        {
          key: 'ops',
          title: 'VẬN HÀNH & ĐƠN HÀNG',
          icon: <ClipboardList size={15} color={Colors.textSecondary} />,
          items: [
            {
              key: 'admin-orders',
              label: 'Quản lý Đơn hàng',
              icon: <ClipboardList size={15} color={Colors.textSecondary} />,
              active: pathname === '/orders',
              onPress: () => navigateAndClose(() => router.navigate('/(tabs)/orders')),
            },
            {
              key: 'admin-boosters',
              label: 'Quản lý Boosters',
              icon: <Shield size={15} color={Colors.textSecondary} />,
              onPress: () =>
                navigateAndClose(() =>
                  router.push({ pathname: '/admin', params: { tab: 'users' } })
                ),
            },
            {
              key: 'admin-users',
              label: 'Quản lý Khách hàng',
              icon: <Users size={15} color={Colors.textSecondary} />,
              onPress: () =>
                navigateAndClose(() =>
                  router.push({ pathname: '/admin', params: { tab: 'users' } })
                ),
            },
            {
              key: 'admin-disputes',
              label: 'Quản lý Tranh chấp',
              icon: <AlertTriangle size={15} color={Colors.textSecondary} />,
              onPress: () =>
                navigateAndClose(() =>
                  router.push({ pathname: '/admin', params: { tab: 'disputes' } })
                ),
            },
            {
              key: 'admin-hub',
              label: 'Trung tâm Admin',
              icon: <ShieldCheck size={15} color={Colors.cyan} />,
              badgeText: 'Mới',
              badgeTone: 'cyan',
              onPress: () => navigateAndClose(() => router.push('/admin')),
            },
          ],
        },
        {
          key: 'finance',
          title: 'TÀI CHÍNH & KẾ TOÁN',
          icon: <DollarSign size={15} color={Colors.textSecondary} />,
          items: [
            {
              key: 'admin-wallet',
              label: 'Ví tiền & Giao dịch',
              icon: <CreditCard size={15} color={Colors.textSecondary} />,
              active: pathname === '/account',
              onPress: () => navigateAndClose(() => router.navigate('/(tabs)/account')),
            },
            {
              key: 'admin-withdrawals',
              label: 'Quản lý Rút tiền',
              icon: <Wallet size={15} color={Colors.textSecondary} />,
              onPress: () =>
                navigateAndClose(() =>
                  router.push({ pathname: '/admin', params: { tab: 'withdrawals' } })
                ),
            },
          ],
        },
        {
          key: 'services',
          title: 'DỊCH VỤ & THÔNG BÁO',
          icon: <Sparkles size={15} color={Colors.textSecondary} />,
          items: [
            {
              key: 'admin-hire',
              label: 'Đặt dịch vụ cày thuê',
              icon: <Zap size={15} color={Colors.textSecondary} />,
              active: pathname === '/hire',
              onPress: () => navigateAndClose(() => router.navigate('/(tabs)/hire')),
            },
            {
              key: 'admin-browse-boosters',
              label: 'Khám phá Booster',
              icon: <Users size={15} color={Colors.textSecondary} />,
              onPress: () => navigateAndClose(() => router.push('/boosters')),
            },
            {
              key: 'admin-noti',
              label: 'Thông báo hệ thống',
              icon: <Bell size={15} color={Colors.textSecondary} />,
              badgeText:
                unreadCount > 0 ? (unreadCount > 9 ? '9+' : String(unreadCount)) : undefined,
              badgeTone: 'rose',
              active: pathname === '/notifications',
              onPress: () => navigateAndClose(() => router.push('/(tabs)/notifications')),
            },
          ],
        },
      ]
    : isBooster
      ? [
          {
            key: 'boosterJobs',
            title: 'CÔNG VIỆC BOOSTER',
            icon: <Briefcase size={15} color={Colors.textSecondary} />,
            items: [
              {
                key: 'booster-market',
                label: 'Sàn nhận việc',
                icon: <Briefcase size={15} color={Colors.textSecondary} />,
                badgeText:
                  marketJobsCount > 0
                    ? marketJobsCount > 9
                      ? '9+'
                      : String(marketJobsCount)
                    : undefined,
                badgeTone: 'cyan',
                active: pathname === '/hire',
                onPress: () => navigateAndClose(() => router.navigate('/(tabs)/hire')),
              },
              {
                key: 'booster-orders',
                label: 'Đơn cày của tôi',
                icon: <Gamepad2 size={15} color={Colors.textSecondary} />,
                active: pathname === '/orders',
                onPress: () => navigateAndClose(() => router.navigate('/(tabs)/orders')),
              },
              {
                key: 'booster-studio',
                label: 'Booster Studio & Dịch vụ',
                icon: <Zap size={15} color={Colors.cyan} />,
                badgeText: 'Mới',
                badgeTone: 'cyan',
                onPress: () => navigateAndClose(() => router.push('/booster/studio')),
              },
            ],
          },
          {
            key: 'boosterFinance',
            title: 'TÀI CHÍNH & THÔNG BÁO',
            icon: <Wallet size={15} color={Colors.textSecondary} />,
            items: [
              {
                key: 'booster-wallet',
                label: 'Ví tiền & Rút thu nhập',
                icon: <Wallet size={15} color={Colors.textSecondary} />,
                active: pathname === '/account',
                onPress: () => navigateAndClose(() => router.navigate('/(tabs)/account')),
              },
              {
                key: 'booster-noti',
                label: 'Thông báo',
                icon: <Bell size={15} color={Colors.textSecondary} />,
                badgeText:
                  unreadCount > 0 ? (unreadCount > 9 ? '9+' : String(unreadCount)) : undefined,
                badgeTone: 'rose',
                active: pathname === '/notifications',
                onPress: () => navigateAndClose(() => router.push('/(tabs)/notifications')),
              },
            ],
          },
        ]
      : [
          {
            key: 'customerServices',
            title: 'DỊCH VỤ & ĐƠN HÀNG',
            icon: <Gamepad2 size={15} color={Colors.textSecondary} />,
            items: [
              {
                key: 'customer-hire',
                label: 'Thuê dịch vụ ngay',
                icon: <Zap size={15} color={Colors.cyan} />,
                badgeText: 'Mới',
                badgeTone: 'cyan',
                active: pathname === '/hire',
                onPress: () => navigateAndClose(() => router.navigate('/(tabs)/hire')),
              },
              {
                key: 'customer-orders',
                label: 'Đơn hàng của tôi',
                icon: <ClipboardList size={15} color={Colors.textSecondary} />,
                active: pathname === '/orders',
                onPress: () => navigateAndClose(() => router.navigate('/(tabs)/orders')),
              },
              {
                key: 'customer-boosters',
                label: 'Khám phá Booster',
                icon: <Users size={15} color={Colors.textSecondary} />,
                onPress: () => navigateAndClose(() => router.push('/boosters')),
              },
            ],
          },
          {
            key: 'customerWallet',
            title: 'TÀI KHOẢN & VÍ TIỀN',
            icon: <Wallet size={15} color={Colors.textSecondary} />,
            items: [
              {
                key: 'customer-wallet',
                label: 'Ví tiền & Nạp tiền',
                icon: <Wallet size={15} color={Colors.textSecondary} />,
                active: pathname === '/account',
                onPress: () => navigateAndClose(() => router.navigate('/(tabs)/account')),
              },
              {
                key: 'customer-noti',
                label: 'Thông báo',
                icon: <Bell size={15} color={Colors.textSecondary} />,
                badgeText:
                  unreadCount > 0 ? (unreadCount > 9 ? '9+' : String(unreadCount)) : undefined,
                badgeTone: 'rose',
                active: pathname === '/notifications',
                onPress: () => navigateAndClose(() => router.push('/(tabs)/notifications')),
              },
            ],
          },
        ];

  const translateX = slideAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-drawerWidth, 0],
  });

  const topPad = Math.max(insets.top, Platform.OS === 'ios' ? 16 : 12);
  const bottomPad = Math.max(insets.bottom, Platform.OS === 'ios' ? 20 : 14);

  return (
    <Modal
      visible={mounted}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={styles.root}>
        {/* Blurred dark backdrop */}
        <Animated.View
          style={[
            styles.backdrop,
            Platform.OS === 'web' ? ({ backdropFilter: 'blur(4px)' } as object) : null,
            { opacity: backdropAnim },
          ]}
        >
          <Pressable style={styles.backdropPress} onPress={onClose} />
        </Animated.View>

        {/* Left-sliding Sidebar Drawer */}
        <Animated.View
          style={[
            styles.drawerPanel,
            {
              width: drawerWidth,
              paddingTop: topPad,
              transform: [{ translateX }],
            },
          ]}
        >
          {/* Brand Header (LEORANK + Close X) */}
          <View style={styles.brandHeader}>
            <View style={styles.brandLeft}>
              <Image source={LOGO_ASSET} contentFit="contain" style={styles.brandLogo} />
              <Text style={styles.brandWordmark}>
                <Text style={styles.brandWhite}>LEO</Text>
                <Text style={styles.brandCyan}>RANK</Text>
              </Text>
            </View>

            <AnimatedPressable
              onPress={onClose}
              scaleTo={0.9}
              haptic
              accessibilityLabel="Đóng menu"
              style={styles.closeBtn}
            >
              <X size={20} color={Colors.textSecondary} />
            </AnimatedPressable>
          </View>

          <ScrollView
            style={styles.scrollArea}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            {/* Trang chủ */}
            <AnimatedPressable
              onPress={() => navigateAndClose(() => router.navigate('/(tabs)'))}
              scaleTo={0.98}
              haptic
              style={styles.homeLink}
            >
              <Home size={17} color={Colors.textSecondary} />
              <Text style={styles.homeLinkText}>Trang chủ</Text>
            </AnimatedPressable>

            {/* Role Header Label */}
            <View style={styles.roleHeadingRow}>
              {isAdmin ? (
                <Crown size={15} color="#FACC15" />
              ) : isBooster ? (
                <Zap size={15} color={Colors.cyan} />
              ) : (
                <Sparkles size={15} color={Colors.cyan} />
              )}
              <Text
                style={[
                  styles.roleHeadingText,
                  isAdmin ? styles.roleHeadingAdmin : styles.roleHeadingCyan,
                ]}
              >
                {role === 'ADMIN'
                  ? 'QUẢN TRỊ VIÊN (ADMIN)'
                  : role === 'STAFF'
                    ? 'NHÂN VIÊN (STAFF)'
                    : isBooster
                      ? 'BOOSTER STUDIO'
                      : 'KHÁCH HÀNG LEORANK'}
              </Text>
            </View>

            {/* Primary Tổng quan Pill (Blue active pill matching Web Sidebar) */}
            <AnimatedPressable
              onPress={() => navigateAndClose(() => router.navigate('/(tabs)'))}
              scaleTo={0.98}
              haptic
              style={[
                styles.overviewPill,
                isOverviewActive ? styles.overviewPillActive : styles.overviewPillIdle,
              ]}
            >
              <LayoutDashboard
                size={18}
                color={isOverviewActive ? Colors.white : Colors.textSecondary}
              />
              <Text
                style={[
                  styles.overviewPillText,
                  isOverviewActive ? styles.overviewPillTextActive : null,
                ]}
              >
                Tổng quan
              </Text>
            </AnimatedPressable>

            {/* Collapsible Accordion Folders */}
            <View style={styles.foldersContainer}>
              {folders.map((folder) => (
                <SidebarFolder
                  key={folder.key}
                  folder={folder}
                  isOpen={Boolean(openFolders[folder.key])}
                  onToggle={toggleFolder}
                />
              ))}
            </View>
          </ScrollView>

          {/* Sticky Bottom Logout Footer */}
          <View style={[styles.footer, { paddingBottom: bottomPad }]}>
            <AnimatedPressable
              onPress={() => {
                onClose();
                setTimeout(onRequestLogout, 160);
              }}
              scaleTo={0.97}
              haptic
              style={styles.logoutRow}
            >
              <LogOut size={18} color={Colors.rose} />
              <Text style={styles.logoutText}>Đăng xuất</Text>
            </AnimatedPressable>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    flexDirection: 'row',
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.62)',
  },
  backdropPress: {
    flex: 1,
  },
  drawerPanel: {
    height: '100%',
    backgroundColor: '#0A0C10',
    borderRightWidth: 1,
    borderRightColor: 'rgba(255, 255, 255, 0.08)',
    shadowColor: '#000000',
    shadowOffset: { width: 8, height: 0 },
    shadowOpacity: 0.55,
    shadowRadius: 24,
    elevation: 20,
  },
  brandHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.06)',
  },
  brandLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  brandLogo: {
    width: 34,
    height: 34,
  },
  brandWordmark: {
    fontSize: 19,
    fontWeight: '900',
    letterSpacing: 0.6,
  },
  brandWhite: {
    color: Colors.white,
  },
  brandCyan: {
    color: Colors.cyan,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollArea: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.xl,
  },
  homeLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 10,
    paddingVertical: 10,
    borderRadius: Radius.md,
  },
  homeLinkText: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  roleHeadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 10,
    marginTop: 10,
    marginBottom: 10,
  },
  roleHeadingText: {
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0.7,
  },
  roleHeadingAdmin: {
    color: '#FACC15',
  },
  roleHeadingCyan: {
    color: Colors.cyan,
  },
  overviewPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: Radius.lg,
    marginBottom: 10,
  },
  overviewPillActive: {
    backgroundColor: '#2563EB',
    shadowColor: '#2563EB',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 6,
  },
  overviewPillIdle: {
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
  },
  overviewPillText: {
    fontSize: 14.5,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  overviewPillTextActive: {
    color: Colors.white,
    fontWeight: '800',
  },
  foldersContainer: {
    gap: 6,
  },
  folderWrap: {
    paddingTop: 4,
  },
  folderHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 9,
    borderRadius: Radius.md,
  },
  folderHeaderOpen: {
    backgroundColor: 'rgba(255, 255, 255, 0.035)',
  },
  folderHeaderLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    minWidth: 0,
  },
  folderTitle: {
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0.6,
    color: '#E4E4E7',
    flexShrink: 1,
  },
  folderChildren: {
    marginTop: 4,
    marginLeft: 12,
    paddingLeft: 10,
    borderLeftWidth: 1,
    borderLeftColor: 'rgba(255, 255, 255, 0.1)',
    gap: 2,
    paddingBottom: 4,
  },
  folderChildrenActive: {
    borderLeftColor: 'rgba(34, 211, 238, 0.38)',
  },
  subItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 9,
    borderRadius: Radius.md,
  },
  subItemActive: {
    backgroundColor: 'rgba(34, 211, 238, 0.12)',
  },
  subItemLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minWidth: 0,
  },
  subItemLabel: {
    fontSize: 13.5,
    fontWeight: '600',
    color: '#A1A1AA',
    flexShrink: 1,
  },
  subItemLabelActive: {
    color: Colors.cyan,
    fontWeight: '700',
  },
  itemPillBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  itemPillBadgeCyan: {
    backgroundColor: 'rgba(6, 182, 212, 0.16)',
    borderColor: 'rgba(34, 211, 238, 0.35)',
  },
  itemPillBadgeRose: {
    backgroundColor: Colors.rose,
    borderColor: Colors.rose,
  },
  itemPillBadgeText: {
    fontSize: 10,
    fontWeight: '800',
  },
  itemPillBadgeTextCyan: {
    color: '#22D3EE',
  },
  itemPillBadgeTextRose: {
    color: Colors.white,
  },
  footer: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.08)',
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
  },
  logoutRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
    paddingHorizontal: 6,
    borderRadius: Radius.md,
  },
  logoutText: {
    fontSize: 14.5,
    fontWeight: '800',
    color: Colors.rose,
  },
});
