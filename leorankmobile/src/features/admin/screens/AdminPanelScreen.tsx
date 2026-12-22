import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  AlertTriangle,
  ArrowLeft,
  Ban,
  BarChart3,
  CheckCircle2,
  ClipboardList,
  Landmark,
  Search,
  Shield,
  Unlock,
  UserCheck,
  Users,
  XCircle,
} from 'lucide-react-native';

import { toErrorMessage } from '@/core/errors';
import { Colors, Radius, Spacing } from '@/design-system';
import { useAuthStore } from '@/features/authentication';
import { OrderCard, type MobileOrder } from '@/features/orders';
import { Badge } from '@/shared/components/ui/Badge';
import { ConfirmModal } from '@/shared/components/ui/ConfirmModal';
import { EmptyState } from '@/shared/components/ui/EmptyState';
import { GameLogo } from '@/shared/components/ui/GameLogo';
import { getGameMeta } from '@/shared/constants/games';
import { formatDateVi, formatTimeVi, formatVnd } from '@/shared/utils/formatters';
import { adminService } from '../services/admin.service';
import type {
  AdminBoosterAppItem,
  AdminDisputeItem,
  AdminOverviewStats,
  AdminTabKey,
  AdminUserItem,
  AdminWithdrawalItem,
} from '../types/admin.types';

const ADMIN_TABS: readonly { key: AdminTabKey; label: string }[] = [
  { key: 'overview', label: 'Tổng quan' },
  { key: 'orders', label: 'Đơn hàng' },
  { key: 'disputes', label: 'Khiếu nại' },
  { key: 'withdrawals', label: 'Rút tiền' },
  { key: 'users', label: 'Booster & Users' },
];

interface AdminConfirmAction {
  title: string;
  description: string;
  confirmLabel: string;
  tone: 'danger' | 'warning' | 'primary';
  run: () => Promise<{ message: string }>;
}

export function AdminPanelScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ tab?: string }>();
  const user = useAuthStore((s) => s.user);
  const isAdminOrStaff = user?.role === 'ADMIN' || user?.role === 'STAFF';
  const isFullAdmin = user?.role === 'ADMIN';

  const initialTab: AdminTabKey =
    params.tab === 'orders' ||
    params.tab === 'disputes' ||
    params.tab === 'withdrawals' ||
    params.tab === 'users'
      ? params.tab
      : params.tab === 'boosters'
        ? 'users'
        : 'overview';

  const [activeTab, setActiveTab] = useState<AdminTabKey>(initialTab);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'error'; text: string } | null>(
    null
  );
  const [confirmAction, setConfirmAction] = useState<AdminConfirmAction | null>(null);

  const [stats, setStats] = useState<AdminOverviewStats | null>(null);
  const [orders, setOrders] = useState<MobileOrder[]>([]);
  const [disputes, setDisputes] = useState<AdminDisputeItem[]>([]);
  const [withdrawals, setWithdrawals] = useState<AdminWithdrawalItem[]>([]);
  const [boosterApps, setBoosterApps] = useState<AdminBoosterAppItem[]>([]);
  const [users, setUsers] = useState<AdminUserItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');

  const loadCurrentTab = useCallback(async () => {
    if (!isAdminOrStaff) return;
    setLoading(true);
    try {
      if (activeTab === 'overview') {
        const [st, disp, wds, apps] = await Promise.all([
          isFullAdmin ? adminService.getStats().catch(() => null) : Promise.resolve(null),
          adminService.listDisputes().catch(() => []),
          adminService.listWithdrawals('PENDING').catch(() => []),
          adminService.listBoosterApplications().catch(() => []),
        ]);
        setStats(st);
        setDisputes(disp);
        setWithdrawals(wds);
        setBoosterApps(apps);
      } else if (activeTab === 'orders') {
        const list = await adminService.listOrders({ search: searchQuery, limit: 35 });
        setOrders(list);
      } else if (activeTab === 'disputes') {
        const list = await adminService.listDisputes();
        setDisputes(list);
      } else if (activeTab === 'withdrawals') {
        const list = await adminService.listWithdrawals('ALL');
        setWithdrawals(list);
      } else {
        const [apps, userList] = await Promise.all([
          adminService.listBoosterApplications().catch(() => []),
          adminService.listUsers(searchQuery).catch(() => []),
        ]);
        setBoosterApps(apps);
        setUsers(userList);
      }
    } catch (err) {
      setFeedback({
        tone: 'error',
        text: toErrorMessage(err, 'Không thể tải dữ liệu quản trị.'),
      });
    } finally {
      setLoading(false);
    }
  }, [activeTab, isAdminOrStaff, isFullAdmin, searchQuery]);

  useEffect(() => {
    const t = setTimeout(() => {
      void loadCurrentTab();
    }, 100);
    return () => clearTimeout(t);
  }, [loadCurrentTab]);

  const executeConfirm = useCallback(async () => {
    if (!confirmAction) return;
    const fn = confirmAction.run;
    setConfirmAction(null);
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fn();
      setFeedback({ tone: 'success', text: res.message });
      await loadCurrentTab();
    } catch (err) {
      setFeedback({
        tone: 'error',
        text: toErrorMessage(err, 'Thao tác quản trị thất bại.'),
      });
    } finally {
      setBusy(false);
    }
  }, [confirmAction, loadCurrentTab]);

  if (!isAdminOrStaff) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <View style={styles.topBar}>
          <Pressable onPress={() => router.back()} hitSlop={10} style={styles.backBtn}>
            <ArrowLeft size={20} color={Colors.textPrimary} />
          </Pressable>
          <Text style={styles.topTitle}>Trung tâm Quản trị</Text>
        </View>
        <View style={styles.centerBox}>
          <Text style={styles.mutedText}>Bạn không có quyền truy cập khu vực quản trị.</Text>
        </View>
      </SafeAreaView>
    );
  }

  const pendingApps = boosterApps.filter((a) => a.status === 'pending');

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      {/* Header */}
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} hitSlop={10} style={styles.backBtn}>
          <ArrowLeft size={20} color={Colors.textPrimary} />
        </Pressable>
        <View style={styles.topTitleWrap}>
          <Text style={styles.topTitle}>Admin Control Center</Text>
          <Text style={styles.topSubtitle}>
            {user?.role} · Điều hành LeoRank thời gian thực
          </Text>
        </View>
        <Badge
          label={user?.role || 'ADMIN'}
          tone="purple"
          icon={<Shield size={12} color={Colors.purple} />}
        />
      </View>

      {/* Tabs */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.tabScroll}
        contentContainerStyle={styles.tabRow}
      >
        {ADMIN_TABS.map((t) => {
          const active = activeTab === t.key;
          return (
            <Pressable
              key={t.key}
              onPress={() => setActiveTab(t.key)}
              style={[styles.tabPill, active ? styles.tabPillActive : null]}
            >
              <Text style={[styles.tabText, active ? styles.tabTextActive : null]}>
                {t.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {feedback ? (
        <Pressable
          onPress={() => setFeedback(null)}
          style={[
            styles.banner,
            feedback.tone === 'success' ? styles.bannerSuccess : styles.bannerError,
          ]}
        >
          <Text
            style={[
              styles.bannerText,
              feedback.tone === 'success'
                ? styles.bannerTextSuccess
                : styles.bannerTextError,
            ]}
          >
            {feedback.text}
          </Text>
        </Pressable>
      ) : null}

      {activeTab === 'orders' || activeTab === 'users' ? (
        <View style={styles.searchWrap}>
          <Search size={15} color={Colors.textMuted} />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder={
              activeTab === 'orders'
                ? 'Tìm theo mã đơn, ingame, username...'
                : 'Tìm theo username hoặc email...'
            }
            placeholderTextColor={Colors.textMuted}
            style={styles.searchInput}
          />
        </View>
      ) : null}

      {loading && !stats && orders.length === 0 && disputes.length === 0 && withdrawals.length === 0 && users.length === 0 ? (
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color={Colors.purple} />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.content}
          refreshControl={
            <RefreshControl
              refreshing={loading}
              onRefresh={() => void loadCurrentTab()}
              tintColor={Colors.purple}
            />
          }
        >
          {/* TAB 1: OVERVIEW */}
          {activeTab === 'overview' ? (
            <>
              {isFullAdmin && stats ? (
                <View style={styles.kpiGrid}>
                  <View style={styles.kpiCard}>
                    <BarChart3 size={16} color={Colors.emerald} />
                    <Text style={styles.kpiLabel}>Doanh thu tổng</Text>
                    <Text style={[styles.kpiVal, { color: Colors.emerald }]}>
                      {formatVnd(stats.totalRevenue)}
                    </Text>
                  </View>
                  <View style={styles.kpiCard}>
                    <Shield size={16} color={Colors.cyan} />
                    <Text style={styles.kpiLabel}>Tiền cọc Escrow</Text>
                    <Text style={[styles.kpiVal, { color: Colors.cyan }]}>
                      {formatVnd(stats.activeEscrow)}
                    </Text>
                  </View>
                  <View style={styles.kpiCard}>
                    <Landmark size={16} color={Colors.amber} />
                    <Text style={styles.kpiLabel}>Tổng ví User</Text>
                    <Text style={[styles.kpiVal, { color: Colors.amber }]}>
                      {formatVnd(stats.totalUserBalance)}
                    </Text>
                  </View>
                  <View style={styles.kpiCard}>
                    <Users size={16} color={Colors.purple} />
                    <Text style={styles.kpiLabel}>Users / Boosters</Text>
                    <Text style={styles.kpiVal}>
                      {stats.totalUsers} / {stats.totalBoosters}
                    </Text>
                  </View>
                </View>
              ) : null}

              {/* Action Queues */}
              <View style={styles.queueCard}>
                <Text style={styles.sectionTitle}>Hàng đợi cần xử lý ngay</Text>

                <Pressable
                  onPress={() => setActiveTab('disputes')}
                  style={styles.queueRow}
                >
                  <View style={styles.queueLeft}>
                    <AlertTriangle size={16} color={Colors.rose} />
                    <Text style={styles.queueLabel}>Đơn khiếu nại đang mở</Text>
                  </View>
                  <Badge label={`${disputes.length} đơn`} tone={disputes.length > 0 ? 'rose' : 'zinc'} />
                </Pressable>

                <Pressable
                  onPress={() => setActiveTab('withdrawals')}
                  style={styles.queueRow}
                >
                  <View style={styles.queueLeft}>
                    <Landmark size={16} color={Colors.amber} />
                    <Text style={styles.queueLabel}>Yêu cầu rút tiền chờ duyệt</Text>
                  </View>
                  <Badge
                    label={`${withdrawals.filter((w) => w.status === 'PENDING').length} lệnh`}
                    tone={withdrawals.length > 0 ? 'amber' : 'zinc'}
                  />
                </Pressable>

                <Pressable
                  onPress={() => setActiveTab('users')}
                  style={styles.queueRow}
                >
                  <View style={styles.queueLeft}>
                    <UserCheck size={16} color={Colors.cyan} />
                    <Text style={styles.queueLabel}>Hồ sơ đăng ký Booster mới</Text>
                  </View>
                  <Badge
                    label={`${pendingApps.length} hồ sơ`}
                    tone={pendingApps.length > 0 ? 'cyan' : 'zinc'}
                  />
                </Pressable>
              </View>
            </>
          ) : null}

          {/* TAB 2: ORDERS */}
          {activeTab === 'orders' ? (
            orders.length === 0 ? (
              <EmptyState
                boxed
                icon={<ClipboardList size={28} color={Colors.textMuted} />}
                title="Không có đơn hàng khớp bộ lọc"
                description="Thử xóa từ khóa tìm kiếm hoặc kéo xuống để làm mới."
              />
            ) : (
              orders.map((order) => (
                <OrderCard
                  key={order.id}
                  order={order}
                  onPress={(o) => router.push({ pathname: '/order/[id]', params: { id: o.id } })}
                />
              ))
            )
          ) : null}

          {/* TAB 3: DISPUTES */}
          {activeTab === 'disputes' ? (
            disputes.length === 0 ? (
              <EmptyState
                boxed
                icon={<CheckCircle2 size={28} color={Colors.emerald} />}
                title="Không có khiếu nại tồn đọng"
                description="Tất cả đơn hàng hiện đang vận hành ổn định."
              />
            ) : (
              disputes.map((d) => {
                const game = getGameMeta(d.gameCode);
                return (
                  <View key={d.id} style={styles.itemCard}>
                    <View style={styles.itemTop}>
                      <View style={styles.gameTitleRow}>
                        <GameLogo gameCode={d.gameCode} size={20} />
                        <Text style={styles.itemTitle}>
                          #{d.orderCode} · {game.shortName}
                        </Text>
                      </View>
                      <Text style={styles.priceVal}>{formatVnd(d.amount)}</Text>
                    </View>
                    <Text style={styles.itemSub}>
                      Khách: {d.customerName} · Booster: {d.boosterName}
                    </Text>
                    <Text style={styles.reasonBox}>{d.reason}</Text>

                    <View style={styles.btnRow}>
                      <Pressable
                        onPress={() => router.push({ pathname: '/order/[id]', params: { id: d.id } })}
                        style={styles.outlineBtn}
                      >
                        <Text style={styles.outlineBtnText}>Xem đơn &amp; Chat</Text>
                      </Pressable>
                      <Pressable
                        disabled={busy}
                        onPress={() =>
                          setConfirmAction({
                            title: `Hoàn tiền khách đơn #${d.orderCode}?`,
                            description: `Hoàn trả ${formatVnd(d.amount)} về ví của ${d.customerName}.`,
                            confirmLabel: 'Hoàn tiền Khách',
                            tone: 'danger',
                            run: () => adminService.resolveDispute(d.id, 'REFUND_CUSTOMER'),
                          })
                        }
                        style={styles.dangerBtn}
                      >
                        <Text style={styles.btnText}>Hoàn Khách</Text>
                      </Pressable>
                      <Pressable
                        disabled={busy}
                        onPress={() =>
                          setConfirmAction({
                            title: `Trả công Booster đơn #${d.orderCode}?`,
                            description: `Giải ngân thù lao cho Booster ${d.boosterName} và đóng khiếu nại.`,
                            confirmLabel: 'Trả Booster',
                            tone: 'primary',
                            run: () => adminService.resolveDispute(d.id, 'PAY_BOOSTER'),
                          })
                        }
                        style={styles.emeraldBtn}
                      >
                        <Text style={styles.btnText}>Trả Booster</Text>
                      </Pressable>
                    </View>
                  </View>
                );
              })
            )
          ) : null}

          {/* TAB 4: WITHDRAWALS */}
          {activeTab === 'withdrawals' ? (
            withdrawals.length === 0 ? (
              <EmptyState
                boxed
                icon={<Landmark size={28} color={Colors.textMuted} />}
                title="Chưa có lệnh rút tiền nào"
                description="Các yêu cầu rút tiền của Booster & Khách hàng sẽ xuất hiện tại đây."
              />
            ) : (
              withdrawals.map((w) => {
                const isPending = w.status === 'PENDING';
                return (
                  <View key={w.id} style={styles.itemCard}>
                    <View style={styles.itemTop}>
                      <Text style={styles.itemTitle}>@{w.username}</Text>
                      <Badge
                        label={w.status}
                        tone={
                          isPending
                            ? 'amber'
                            : w.status === 'APPROVED' || w.status === 'COMPLETED'
                              ? 'emerald'
                              : 'rose'
                        }
                      />
                    </View>
                    <Text style={styles.withdrawAmt}>
                      Thực chuyển: {formatVnd(w.netAmount)} (Yêu cầu {formatVnd(w.amount)})
                    </Text>
                    <Text style={styles.itemSub}>
                      {w.bankName} · {w.accountNumber} · {w.accountHolder}
                    </Text>
                    <Text style={styles.timeText}>
                      {formatTimeVi(w.createdAt)} · {formatDateVi(w.createdAt)}
                    </Text>

                    {isPending ? (
                      <View style={styles.btnRow}>
                        <Pressable
                          disabled={busy}
                          onPress={() =>
                            setConfirmAction({
                              title: `Duyệt rút ${formatVnd(w.netAmount)}?`,
                              description: `Xác nhận đã chuyển khoản về ${w.bankName} - ${w.accountNumber} (${w.accountHolder}).`,
                              confirmLabel: 'Duyệt lệnh rút',
                              tone: 'primary',
                              run: () => adminService.handleWithdrawal(w.id, 'APPROVE'),
                            })
                          }
                          style={[styles.emeraldBtn, styles.flexBtn]}
                        >
                          <CheckCircle2 size={14} color={Colors.white} />
                          <Text style={styles.btnText}>Duyệt chuyển</Text>
                        </Pressable>
                        <Pressable
                          disabled={busy}
                          onPress={() =>
                            setConfirmAction({
                              title: `Từ chối lệnh rút của @${w.username}?`,
                              description: 'Số tiền sẽ được hoàn lại vào ví khả dụng của người dùng.',
                              confirmLabel: 'Từ chối & Hoàn ví',
                              tone: 'danger',
                              run: () =>
                                adminService.handleWithdrawal(
                                  w.id,
                                  'REJECT',
                                  'Admin từ chối do thông tin không hợp lệ'
                                ),
                            })
                          }
                          style={[styles.dangerBtn, styles.flexBtn]}
                        >
                          <XCircle size={14} color={Colors.white} />
                          <Text style={styles.btnText}>Từ chối</Text>
                        </Pressable>
                      </View>
                    ) : null}
                  </View>
                );
              })
            )
          ) : null}

          {/* TAB 5: BOOSTER APPS & USERS */}
          {activeTab === 'users' ? (
            <>
              {pendingApps.length > 0 ? (
                <View style={styles.sectionGroup}>
                  <Text style={styles.sectionTitle}>
                    Đơn đăng ký Booster chờ duyệt ({pendingApps.length})
                  </Text>
                  {pendingApps.map((app) => (
                    <View key={app.id} style={styles.itemCard}>
                      <View style={styles.itemTop}>
                        <Text style={styles.itemTitle}>@{app.username}</Text>
                        <Badge label="CHỜ DUYỆT" tone="cyan" />
                      </View>
                      <Text style={styles.itemSub}>
                        {app.email} · Rank: {app.currentRank}
                      </Text>
                      <View style={styles.appGamesRow}>
                        {app.games.map((gCode) => {
                          const gMeta = getGameMeta(gCode);
                          return (
                            <View key={gCode} style={styles.appGamePill}>
                              <GameLogo gameCode={gCode} size={16} />
                              <Text style={styles.appGameText}>{gMeta.shortName}</Text>
                            </View>
                          );
                        })}
                      </View>
                      <View style={styles.btnRow}>
                        <Pressable
                          disabled={busy}
                          onPress={() =>
                            setConfirmAction({
                              title: `Duyệt @${app.username} làm Booster?`,
                              description:
                                'Tài khoản sẽ được nâng cấp quyền BOOSTER và có thể nhận đơn ngay.',
                              confirmLabel: 'Duyệt Booster',
                              tone: 'primary',
                              run: () => adminService.approveBoosterApplication(app.id),
                            })
                          }
                          style={[styles.emeraldBtn, styles.flexBtn]}
                        >
                          <Text style={styles.btnText}>Duyệt Booster</Text>
                        </Pressable>
                        <Pressable
                          disabled={busy}
                          onPress={() =>
                            setConfirmAction({
                              title: `Từ chối hồ sơ @${app.username}?`,
                              description: 'Ứng viên sẽ nhận được thông báo từ chối hồ sơ.',
                              confirmLabel: 'Từ chối',
                              tone: 'danger',
                              run: () =>
                                adminService.rejectBoosterApplication(
                                  app.id,
                                  'Chưa đáp ứng điều kiện trình độ hiện tại'
                                ),
                            })
                          }
                          style={[styles.dangerBtn, styles.flexBtn]}
                        >
                          <Text style={styles.btnText}>Từ chối</Text>
                        </Pressable>
                      </View>
                    </View>
                  ))}
                </View>
              ) : null}

              <Text style={styles.sectionTitle}>Danh sách tài khoản ({users.length})</Text>
              {users.map((u) => (
                <View key={u.id} style={styles.itemCard}>
                  <View style={styles.itemTop}>
                    <View style={styles.userLeft}>
                      <Text style={styles.itemTitle}>@{u.username}</Text>
                      <Text style={styles.itemSub}>{u.email}</Text>
                    </View>
                    <Badge
                      label={u.isBanned ? 'BỊ KHÓA' : u.role}
                      tone={u.isBanned ? 'rose' : u.role === 'BOOSTER' ? 'cyan' : 'zinc'}
                    />
                  </View>

                  <View style={styles.userBottom}>
                    <Text style={styles.priceVal}>Ví: {formatVnd(u.walletBalance)}</Text>
                    {u.role !== 'ADMIN' ? (
                      <Pressable
                        disabled={busy}
                        onPress={() =>
                          setConfirmAction({
                            title: u.isBanned
                              ? `Mở khóa tài khoản @${u.username}?`
                              : `Khóa tài khoản @${u.username}?`,
                            description: u.isBanned
                              ? 'Người dùng sẽ được phép đăng nhập và sử dụng hệ thống trở lại.'
                              : 'Tài khoản sẽ bị chặn đăng nhập ngay lập tức.',
                            confirmLabel: u.isBanned ? 'Mở khóa' : 'Khóa tài khoản',
                            tone: u.isBanned ? 'primary' : 'danger',
                            run: () =>
                              adminService.toggleBanUser(
                                u.id,
                                !u.isBanned,
                                !u.isBanned ? 'Vi phạm chính sách hệ thống' : undefined
                              ),
                          })
                        }
                        style={u.isBanned ? styles.emeraldBtnSmall : styles.dangerBtnSmall}
                      >
                        {u.isBanned ? (
                          <Unlock size={13} color={Colors.white} />
                        ) : (
                          <Ban size={13} color={Colors.white} />
                        )}
                        <Text style={styles.btnText}>
                          {u.isBanned ? 'Mở khóa' : 'Khóa'}
                        </Text>
                      </Pressable>
                    ) : null}
                  </View>
                </View>
              ))}
            </>
          ) : null}
        </ScrollView>
      )}

      <ConfirmModal
        visible={Boolean(confirmAction)}
        title={confirmAction?.title ?? ''}
        description={confirmAction?.description ?? ''}
        confirmLabel={confirmAction?.confirmLabel ?? 'Xác nhận'}
        tone={confirmAction?.tone ?? 'primary'}
        loading={busy}
        onClose={() => setConfirmAction(null)}
        onConfirm={() => void executeConfirm()}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.bg,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: Radius.md,
    backgroundColor: Colors.bg,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topTitleWrap: {
    flex: 1,
  },
  topTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: Colors.textPrimary,
  },
  topSubtitle: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 1,
  },
  tabScroll: {
    flexGrow: 0,
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  tabRow: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    gap: 8,
  },
  tabPill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Radius.full,
    backgroundColor: Colors.bg,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  tabPillActive: {
    backgroundColor: Colors.purpleBg,
    borderColor: Colors.purpleBorder,
  },
  tabText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  tabTextActive: {
    color: Colors.purple,
    fontWeight: '800',
  },
  banner: {
    marginHorizontal: Spacing.lg,
    marginTop: Spacing.sm,
    padding: Spacing.sm,
    borderRadius: Radius.md,
    borderWidth: 1,
  },
  bannerSuccess: {
    backgroundColor: Colors.emeraldBg,
    borderColor: Colors.emeraldBorder,
  },
  bannerError: {
    backgroundColor: Colors.roseBg,
    borderColor: Colors.roseBorder,
  },
  bannerText: {
    fontSize: 12,
    fontWeight: '700',
  },
  bannerTextSuccess: {
    color: '#6EE7B7',
  },
  bannerTextError: {
    color: '#FDA4AF',
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: Spacing.lg,
    marginTop: Spacing.md,
    paddingHorizontal: 12,
    height: 42,
    borderRadius: Radius.md,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
  },
  searchInput: {
    flex: 1,
    color: Colors.textPrimary,
    fontSize: 14,
  },
  centerBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xl,
  },
  mutedText: {
    fontSize: 13,
    color: Colors.textMuted,
  },
  content: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xxl,
    gap: Spacing.md,
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  kpiCard: {
    width: '48.5%',
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    gap: 6,
  },
  kpiLabel: {
    fontSize: 11,
    color: Colors.textMuted,
    fontWeight: '600',
  },
  kpiVal: {
    fontSize: 15,
    fontWeight: '900',
    color: Colors.textPrimary,
  },
  queueCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  queueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  queueLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  queueLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  sectionGroup: {
    gap: Spacing.sm,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  itemCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    gap: 8,
  },
  itemTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  gameTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    flexShrink: 1,
  },
  appGamesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  appGamePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.full,
    backgroundColor: Colors.bg,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  appGameText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  itemTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  itemSub: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  priceVal: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.emerald,
  },
  withdrawAmt: {
    fontSize: 14,
    fontWeight: '900',
    color: Colors.amber,
  },
  reasonBox: {
    fontSize: 12,
    color: Colors.textSecondary,
    backgroundColor: Colors.roseBg,
    borderRadius: Radius.sm,
    padding: Spacing.sm,
    lineHeight: 17,
  },
  timeText: {
    fontSize: 10,
    color: Colors.textMuted,
  },
  btnRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 2,
  },
  flexBtn: {
    flex: 1,
  },
  outlineBtn: {
    flex: 1,
    height: 38,
    borderRadius: Radius.md,
    backgroundColor: Colors.bg,
    borderWidth: 1,
    borderColor: Colors.cyanBorder,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  outlineBtnText: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.cyan,
  },
  emeraldBtn: {
    height: 38,
    borderRadius: Radius.md,
    backgroundColor: Colors.emerald,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingHorizontal: 10,
  },
  dangerBtn: {
    height: 38,
    borderRadius: Radius.md,
    backgroundColor: Colors.rose,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingHorizontal: 10,
  },
  emeraldBtnSmall: {
    height: 34,
    borderRadius: Radius.md,
    backgroundColor: Colors.emerald,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingHorizontal: 12,
  },
  dangerBtnSmall: {
    height: 34,
    borderRadius: Radius.md,
    backgroundColor: Colors.rose,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingHorizontal: 12,
  },
  btnText: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.white,
  },
  userLeft: {
    flex: 1,
  },
  userBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
});
