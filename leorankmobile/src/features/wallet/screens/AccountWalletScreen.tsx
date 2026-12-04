import React, { useCallback, useEffect, useState } from 'react';
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  LogOut,
  ShieldCheck,
  Smartphone,
  UserCircle2,
  Wallet,
} from 'lucide-react-native';

import { env } from '@/core/config/env';
import { platformCapabilities } from '@/core/platform';
import { Colors, Radius, Spacing } from '@/design-system';
import { useAuthStore } from '@/features/authentication';
import { NativeButton } from '@/shared/components/native-button';
import { Badge } from '@/shared/components/ui/Badge';
import { ConfirmModal } from '@/shared/components/ui/ConfirmModal';
import { formatVnd } from '@/shared/utils/formatters';
import { TransactionRow } from '../components/TransactionRow';
import { useWalletStore } from '../stores/wallet.store';

export function AccountWalletScreen() {
  const user = useAuthStore((s) => s.user);
  const refreshProfile = useAuthStore((s) => s.refreshProfile);
  const logout = useAuthStore((s) => s.logout);

  const wallet = useWalletStore((s) => s.wallet);
  const loading = useWalletStore((s) => s.loading);
  const refreshWallet = useWalletStore((s) => s.refreshWallet);

  const [logoutModalOpen, setLogoutModalOpen] = useState(false);

  const handleRefresh = useCallback(async () => {
    await Promise.allSettled([refreshProfile(), refreshWallet()]);
  }, [refreshProfile, refreshWallet]);

  useEffect(() => {
    void handleRefresh();
  }, [handleRefresh]);

  const handleConfirmLogout = useCallback(async () => {
    setLogoutModalOpen(false);
    await logout();
  }, [logout]);

  const balance = wallet?.balance ?? user?.walletBalance ?? 0;
  const pending = wallet?.pendingBalance ?? user?.pendingBalance ?? 0;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.container}
        refreshControl={
          <RefreshControl
            refreshing={loading}
            onRefresh={() => void handleRefresh()}
            tintColor={Colors.cyan}
          />
        }
      >
        <Text style={styles.pageTitle}>Ví &amp; Tài khoản</Text>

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
          <Badge label={user?.role || 'CUSTOMER'} tone="emerald" />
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
            wallet.transactions.slice(0, 8).map((tx, idx) => (
              <TransactionRow
                key={tx.id || `${idx}`}
                tx={tx}
                showTopBorder={idx > 0}
              />
            ))
          )}
        </View>

        {/* App Info & Security */}
        <View style={styles.infoCard}>
          <View style={styles.infoRow}>
            <View style={styles.infoLeft}>
              <Smartphone size={15} color={Colors.cyan} />
              <Text style={styles.infoLabel}>Phiên bản LeoRank Mobile</Text>
            </View>
            <Text style={styles.infoValue}>v{env.appVersion}</Text>
          </View>
          <View style={[styles.infoRow, styles.infoRowBorder]}>
            <View style={styles.infoLeft}>
              <ShieldCheck size={15} color={Colors.emerald} />
              <Text style={styles.infoLabel}>Kho lưu trữ phiên</Text>
            </View>
            <Text style={styles.infoValueSecure}>
              {platformCapabilities.secureStorageLabel}
            </Text>
          </View>
        </View>

        {/* Platform-Aware Native Logout Button */}
        <NativeButton
          label="Đăng xuất tài khoản"
          variant="danger"
          leftIcon={<LogOut size={16} color={Colors.rose} />}
          onPress={() => setLogoutModalOpen(true)}
        />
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
});
