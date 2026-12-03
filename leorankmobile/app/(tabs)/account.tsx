import React, { useCallback, useEffect, useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Constants from 'expo-constants';
import { Image } from 'expo-image';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ArrowDownLeft,
  ArrowUpRight,
  LogOut,
  ShieldCheck,
  Smartphone,
  UserCircle2,
  Wallet,
} from 'lucide-react-native';

import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { useAppDataStore } from '@/stores/useAppDataStore';
import { useAuthStore } from '@/stores/useAuthStore';
import { Colors, formatDateVi, formatVnd, Radius, Spacing } from '@/theme/tokens';

export default function AccountWalletScreen() {
  const user = useAuthStore((s) => s.user);
  const refreshProfile = useAuthStore((s) => s.refreshProfile);
  const logout = useAuthStore((s) => s.logout);

  const wallet = useAppDataStore((s) => s.wallet);
  const loadingWallet = useAppDataStore((s) => s.loadingWallet);
  const refreshWallet = useAppDataStore((s) => s.refreshWallet);
  const resetAll = useAppDataStore((s) => s.resetAll);

  const [logoutModalOpen, setLogoutModalOpen] = useState(false);

  const handleRefresh = useCallback(async () => {
    await Promise.allSettled([refreshProfile(), refreshWallet()]);
  }, [refreshProfile, refreshWallet]);

  useEffect(() => {
    void handleRefresh();
  }, [handleRefresh]);

  const handleConfirmLogout = useCallback(async () => {
    setLogoutModalOpen(false);
    resetAll();
    await logout();
  }, [logout, resetAll]);

  const appVersion = Constants.expoConfig?.version || '0.1.0';
  const balance = wallet?.balance ?? user?.walletBalance ?? 0;
  const pending = wallet?.pendingBalance ?? user?.pendingBalance ?? 0;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.container}
        refreshControl={
          <RefreshControl
            refreshing={loadingWallet}
            onRefresh={() => void handleRefresh()}
            tintColor={Colors.cyan}
          />
        }
      >
        <Text style={styles.pageTitle}>Ví & Tài khoản</Text>

        {/* User Profile Card */}
        <View style={styles.profileCard}>
          {user?.avatarUrl ? (
            <Image
              source={{ uri: user.avatarUrl }}
              style={styles.avatarImg}
              contentFit="cover"
            />
          ) : (
            <View style={styles.avatarFallback}>
              <UserCircle2 size={30} color={Colors.cyan} />
            </View>
          )}
          <View style={styles.profileInfo}>
            <Text style={styles.profileName} numberOfLines={1}>
              {user?.username || 'Thành viên LeoRank'}
            </Text>
            <Text style={styles.profileEmail} numberOfLines={1}>
              {user?.email || '—'}
            </Text>
          </View>
          <View style={styles.roleBadge}>
            <Text style={styles.roleBadgeText}>{user?.role || 'CUSTOMER'}</Text>
          </View>
        </View>

        {/* Wallet Balance Card */}
        <View style={styles.walletCard}>
          <View style={styles.walletHeader}>
            <Wallet size={17} color={Colors.emerald} />
            <Text style={styles.walletTitle}>Ví LeoRank</Text>
          </View>

          <View style={styles.walletGrid}>
            <View style={styles.walletBox}>
              <Text style={styles.walletLabel}>Khả dụng</Text>
              <Text style={styles.walletValuePrimary}>{formatVnd(balance)}</Text>
            </View>
            <View style={styles.walletBox}>
              <Text style={styles.walletLabel}>Ký quỹ / Chờ duyệt</Text>
              <Text style={styles.walletValuePending}>{formatVnd(pending)}</Text>
            </View>
          </View>
        </View>

        {/* Recent Transactions */}
        <Text style={styles.sectionTitle}>Lịch sử giao dịch gần đây</Text>
        <View style={styles.txCard}>
          {!wallet || wallet.transactions.length === 0 ? (
            <Text style={styles.emptyTxText}>Chưa có giao dịch gần đây.</Text>
          ) : (
            wallet.transactions.slice(0, 8).map((tx, idx) => {
              const isCredit =
                tx.type.includes('DEPOSIT') ||
                tx.type.includes('REFUND') ||
                tx.type.includes('EARNING') ||
                tx.amount > 0;
              return (
                <View
                  key={tx.id || `${idx}`}
                  style={[
                    styles.txRow,
                    idx > 0 ? styles.txRowBorder : null,
                  ]}
                >
                  <View
                    style={[
                      styles.txIcon,
                      isCredit ? styles.txIconIn : styles.txIconOut,
                    ]}
                  >
                    {isCredit ? (
                      <ArrowDownLeft size={15} color={Colors.emerald} />
                    ) : (
                      <ArrowUpRight size={15} color={Colors.rose} />
                    )}
                  </View>
                  <View style={styles.txBody}>
                    <Text style={styles.txDesc} numberOfLines={1}>
                      {tx.description}
                    </Text>
                    <Text style={styles.txDate}>{formatDateVi(tx.createdAt)}</Text>
                  </View>
                  <Text
                    style={[
                      styles.txAmount,
                      isCredit ? styles.txAmountIn : styles.txAmountOut,
                    ]}
                  >
                    {isCredit ? '+' : ''}
                    {formatVnd(tx.amount)}
                  </Text>
                </View>
              );
            })
          )}
        </View>

        {/* App Info & Security */}
        <View style={styles.infoCard}>
          <View style={styles.infoRow}>
            <View style={styles.infoLeft}>
              <Smartphone size={15} color={Colors.cyan} />
              <Text style={styles.infoLabel}>Phiên bản LeoRank Mobile</Text>
            </View>
            <Text style={styles.infoValue}>v{appVersion}</Text>
          </View>
          <View style={[styles.infoRow, styles.infoRowBorder]}>
            <View style={styles.infoLeft}>
              <ShieldCheck size={15} color={Colors.emerald} />
              <Text style={styles.infoLabel}>Kho lưu trữ phiên</Text>
            </View>
            <Text style={styles.infoValueSecure}>Keychain / Keystore</Text>
          </View>
        </View>

        {/* Logout Button */}
        <Pressable
          onPress={() => setLogoutModalOpen(true)}
          style={({ pressed }) => [
            styles.logoutBtn,
            pressed ? styles.pressed : null,
          ]}
        >
          <LogOut size={16} color={Colors.rose} />
          <Text style={styles.logoutText}>Đăng xuất tài khoản</Text>
        </Pressable>
      </ScrollView>

      <ConfirmModal
        visible={logoutModalOpen}
        title="Đăng xuất khỏi LeoRank?"
        description="Phiên đăng nhập sẽ bị xóa khỏi kho bảo mật trên thiết bị này. Bạn có thể đăng nhập lại bất cứ lúc nào."
        confirmLabel="Đăng xuất"
        tone="danger"
        onClose={() => setLogoutModalOpen(false)}
        onConfirm={() => void handleConfirmLogout()}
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
    padding: Spacing.lg,
    paddingBottom: Spacing.xxl,
  },
  pageTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: Colors.textPrimary,
    marginBottom: Spacing.lg,
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
  },
  avatarImg: {
    width: 52,
    height: 52,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Colors.cyanBorder,
  },
  avatarFallback: {
    width: 52,
    height: 52,
    borderRadius: Radius.full,
    backgroundColor: Colors.cyanBg,
    borderWidth: 1,
    borderColor: Colors.cyanBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileInfo: {
    flex: 1,
  },
  profileName: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  profileEmail: {
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 2,
  },
  roleBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.full,
    backgroundColor: Colors.emeraldBg,
    borderWidth: 1,
    borderColor: Colors.emeraldBorder,
  },
  roleBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.emerald,
  },
  walletCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.lg,
    marginBottom: Spacing.lg,
  },
  walletHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  walletTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  walletGrid: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  walletBox: {
    flex: 1,
    backgroundColor: Colors.bg,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
  },
  walletLabel: {
    fontSize: 11,
    color: Colors.textMuted,
    marginBottom: 4,
  },
  walletValuePrimary: {
    fontSize: 16,
    fontWeight: '900',
    color: Colors.emerald,
  },
  walletValuePending: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.amber,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.textPrimary,
    marginBottom: Spacing.sm,
  },
  txCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: Spacing.md,
    marginBottom: Spacing.lg,
  },
  emptyTxText: {
    fontSize: 12,
    color: Colors.textMuted,
    textAlign: 'center',
    paddingVertical: Spacing.xl,
  },
  txRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingVertical: Spacing.md,
  },
  txRowBorder: {
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  txIcon: {
    width: 32,
    height: 32,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  txIconIn: {
    backgroundColor: Colors.emeraldBg,
  },
  txIconOut: {
    backgroundColor: Colors.roseBg,
  },
  txBody: {
    flex: 1,
  },
  txDesc: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  txDate: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 2,
  },
  txAmount: {
    fontSize: 13,
    fontWeight: '800',
  },
  txAmountIn: {
    color: Colors.emerald,
  },
  txAmountOut: {
    color: Colors.rose,
  },
  infoCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: Spacing.md,
    marginBottom: Spacing.lg,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: Spacing.md,
  },
  infoRowBorder: {
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  infoLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  infoLabel: {
    fontSize: 13,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  infoValue: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  infoValueSecure: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.emerald,
  },
  logoutBtn: {
    height: 48,
    borderRadius: Radius.md,
    backgroundColor: Colors.roseBg,
    borderWidth: 1,
    borderColor: Colors.roseBorder,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
  },
  logoutText: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.rose,
  },
  pressed: {
    opacity: 0.85,
  },
});
