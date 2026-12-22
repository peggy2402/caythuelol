import React, { useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  AlertTriangle,
  ArrowRight,
  ArrowRightLeft,
  CheckCircle2,
  Clock,
  CreditCard,
  Edit3,
  Eye,
  EyeOff,
  Flag,
  KeyRound,
  Play,
  ShieldCheck,
  Sparkles,
  Star,
  TrendingUp,
  User,
  XCircle,
} from 'lucide-react-native';

import { Colors, Radius, Spacing } from '@/design-system';
import {
  computeOrderProgress,
  type MobileOrderDetail,
} from '@/features/orders';
import { Badge } from '@/shared/components/ui/Badge';
import { GameLogo } from '@/shared/components/ui/GameLogo';
import {
  formatServiceLabel,
  getGameMeta,
  getOrderStatusMeta,
} from '@/shared/constants/games';
import type { UserRole } from '@/shared/types/common.types';
import { formatDateVi, formatTimeVi, formatVnd } from '@/shared/utils/formatters';

export interface OrderProgressTabProps {
  order: MobileOrderDetail;
  currentUserId?: string;
  userRole?: UserRole;
  refreshing: boolean;
  busyAction: boolean;
  onRefresh: () => void;
  onApproveDirect: () => void;
  onRejectDirect: () => void;
  onStartOrder: () => void;
  onOpenUpdateProgress: () => void;
  onCompleteOrder: () => void;
  onOpenHandover: () => void;
  onOpenUpdateAccount: () => void;
  onCancelOrder: () => void;
  onPayRemaining: () => void;
  onOpenDispute: () => void;
  onWithdrawDispute: () => void;
  onOpenRate: () => void;
  onAdminSettle: () => void;
  onAdminRefund: () => void;
  onAdminResolveDispute: (
    decision: 'REFUND_CUSTOMER' | 'PAY_BOOSTER' | 'RESUME'
  ) => void;
}

export function OrderProgressTab({
  order,
  currentUserId,
  userRole,
  refreshing,
  busyAction,
  onRefresh,
  onApproveDirect,
  onRejectDirect,
  onStartOrder,
  onOpenUpdateProgress,
  onCompleteOrder,
  onOpenHandover,
  onOpenUpdateAccount,
  onCancelOrder,
  onPayRemaining,
  onOpenDispute,
  onWithdrawDispute,
  onOpenRate,
  onAdminSettle,
  onAdminRefund,
  onAdminResolveDispute,
}: OrderProgressTabProps) {
  const [showPassword, setShowPassword] = useState(false);

  const game = getGameMeta(order.gameCode);
  const statusMeta = getOrderStatusMeta(order.status);
  const progress = computeOrderProgress(order);

  const status = order.status.toUpperCase();
  const isAdmin = userRole === 'ADMIN' || userRole === 'STAFF';
  const isBooster =
    userRole === 'BOOSTER' &&
    Boolean(order.boosterId && currentUserId && order.boosterId === currentUserId);
  const isCustomer =
    userRole === 'CUSTOMER' ||
    Boolean(order.customerId && currentUserId && order.customerId === currentUserId);

  const canBoosterApproveDirect = isBooster && status === 'PAID';
  const canBoosterStart = isBooster && status === 'APPROVED';
  const canBoosterWork = (isBooster || isAdmin) && status === 'IN_PROGRESS';
  const canCustomerCancel =
    isCustomer && !isBooster && ['PAID', 'APPROVED', 'PENDING_PAYMENT'].includes(status);
  const canCustomerEditAccount =
    isCustomer && !isBooster && ['PAID', 'APPROVED', 'IN_PROGRESS'].includes(status);
  const canCustomerPayRemaining =
    isCustomer &&
    !isBooster &&
    order.remainingAmount > 0 &&
    ['COMPLETED', 'IN_PROGRESS', 'APPROVED'].includes(status);
  const canOpenDispute =
    (isCustomer || isBooster) &&
    ['APPROVED', 'IN_PROGRESS', 'COMPLETED'].includes(status);
  const canWithdrawDispute = status === 'DISPUTED' && (isCustomer || isBooster);
  const canCustomerRate =
    isCustomer &&
    !isBooster &&
    (status === 'COMPLETED' || status === 'SETTLED') &&
    !order.rating;

  const activeAddons: string[] = [];
  if (order.addons.express) activeAddons.push('Cày siêu tốc');
  if (order.addons.duo) activeAddons.push('Chơi cùng Booster (Duo)');
  if (order.addons.streaming) activeAddons.push('Livestream theo dõi');
  if (order.addons.specificChamps) activeAddons.push(`Tùy chọn ${game.characterTerm}`);
  if (order.addons.schedule) activeAddons.push('Đặt lịch cày riêng');

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.cyan} />
      }
    >
      {/* Progress Card */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={styles.cardHeaderLeft}>
            <GameLogo gameCode={order.gameCode} size={22} />
            <View
              style={[
                styles.gameChip,
                { backgroundColor: game.badgeBg, borderColor: game.badgeBorder },
              ]}
            >
              <Text style={[styles.gameChipText, { color: game.accentColor }]}>
                {game.shortName}
              </Text>
            </View>
            <Text style={styles.serviceTitle} numberOfLines={1}>
              {formatServiceLabel(order.serviceType)}
            </Text>
          </View>
          <Badge label={statusMeta.label} tone={statusMeta.tone} />
        </View>

        {/* Visual Rank Transition */}
        {order.currentRank || order.targetRank ? (
          <View style={styles.rankBox}>
            <View style={styles.rankCol}>
              <Text style={styles.rankHint}>Khởi điểm / Hiện tại</Text>
              <Text style={styles.rankValue}>{order.currentRank || order.startRank || '—'}</Text>
              {order.currentLp > 0 ? (
                <Text style={styles.rankSub}>
                  {order.currentLp} {game.pointUnit}
                </Text>
              ) : null}
            </View>
            <ArrowRight size={18} color={Colors.cyan} />
            <View style={[styles.rankCol, styles.rankColRight]}>
              <Text style={styles.rankHint}>Mục tiêu</Text>
              <Text style={[styles.rankValue, styles.rankTarget]}>
                {order.targetRank || `${order.targetLp} ${game.pointUnit}`}
              </Text>
              {order.targetLp > 0 ? (
                <Text style={styles.rankSub}>
                  {order.targetLp} {game.pointUnit}
                </Text>
              ) : null}
            </View>
          </View>
        ) : null}

        {/* Progress Bar */}
        <View style={styles.progressSection}>
          <View style={styles.progressHeader}>
            <View style={styles.progressLabelRow}>
              <TrendingUp size={14} color={Colors.cyan} />
              <Text style={styles.progressLabel}>{progress.label}</Text>
            </View>
            <Text style={styles.progressPct}>{progress.percent}%</Text>
          </View>
          <View style={styles.progressTrack}>
            <View
              style={[
                styles.progressFill,
                {
                  width: `${Math.max(4, Math.min(100, progress.percent))}%`,
                  backgroundColor:
                    status === 'DISPUTED'
                      ? Colors.rose
                      : progress.percent >= 100
                        ? Colors.emerald
                        : Colors.cyan,
                },
              ]}
            />
          </View>
          <Text style={styles.progressDetail}>{progress.detailText}</Text>
        </View>

        {/* Parties & Meta */}
        <View style={styles.metaGrid}>
          <View style={styles.metaItem}>
            <Text style={styles.metaLabel}>Khách hàng</Text>
            <View style={styles.metaValRow}>
              <User size={12} color={Colors.textMuted} />
              <Text style={styles.metaVal}>{order.customerName || '—'}</Text>
            </View>
          </View>
          <View style={styles.metaItem}>
            <Text style={styles.metaLabel}>Booster phụ trách</Text>
            <View style={styles.metaValRow}>
              <ShieldCheck size={12} color={Colors.cyan} />
              <Text style={styles.metaVal}>{order.boosterName || 'Đang chờ nhận'}</Text>
            </View>
          </View>
          <View style={styles.metaItem}>
            <Text style={styles.metaLabel}>Tên Ingame</Text>
            <Text style={styles.metaVal}>{order.ingameName || 'Chưa cập nhật'}</Text>
          </View>
          <View style={styles.metaItem}>
            <Text style={styles.metaLabel}>Máy chủ</Text>
            <Text style={styles.metaVal}>{order.server || 'VN'}</Text>
          </View>
        </View>

        {activeAddons.length > 0 ? (
          <View style={styles.addonsWrap}>
            {activeAddons.map((addon) => (
              <View key={addon} style={styles.addonChip}>
                <Sparkles size={11} color={Colors.purple} />
                <Text style={styles.addonChipText}>{addon}</Text>
              </View>
            ))}
          </View>
        ) : null}

        {order.note ? (
          <View style={styles.noteBox}>
            <Text style={styles.noteLabel}>Ghi chú đơn hàng</Text>
            <Text style={styles.noteText}>{order.note}</Text>
          </View>
        ) : null}
      </View>

      {/* Dispute Alert Banner */}
      {order.dispute ? (
        <View style={styles.disputeCard}>
          <View style={styles.disputeHeader}>
            <AlertTriangle size={16} color={Colors.rose} />
            <Text style={styles.disputeTitle}>
              {status === 'DISPUTED' ? 'Đơn hàng đang bị khiếu nại' : 'Lịch sử khiếu nại'}
            </Text>
          </View>
          {order.dispute.category ? (
            <Text style={styles.disputeCategory}>{order.dispute.category}</Text>
          ) : null}
          <Text style={styles.disputeReason}>{order.dispute.reason}</Text>
          {order.dispute.resolution ? (
            <Text style={styles.disputeResolution}>
              Kết quả xử lý: {order.dispute.resolution}
            </Text>
          ) : null}

          {canWithdrawDispute ? (
            <Pressable
              disabled={busyAction}
              onPress={onWithdrawDispute}
              style={({ pressed }) => [styles.amberBtn, pressed ? styles.pressed : null]}
            >
              <Text style={styles.actionBtnText}>Rút khiếu nại &amp; Tiếp tục đơn</Text>
            </Pressable>
          ) : null}

          {isAdmin && status === 'DISPUTED' ? (
            <View style={styles.adminActionCol}>
              <Text style={styles.adminActionTitle}>Phán quyết Quản trị viên</Text>
              <View style={styles.dualRow}>
                <Pressable
                  disabled={busyAction}
                  onPress={() => onAdminResolveDispute('REFUND_CUSTOMER')}
                  style={({ pressed }) => [styles.dangerBtn, styles.flexBtn, pressed ? styles.pressed : null]}
                >
                  <Text style={styles.actionBtnText}>Hoàn tiền Khách</Text>
                </Pressable>
                <Pressable
                  disabled={busyAction}
                  onPress={() => onAdminResolveDispute('PAY_BOOSTER')}
                  style={({ pressed }) => [styles.emeraldBtn, styles.flexBtn, pressed ? styles.pressed : null]}
                >
                  <Text style={styles.actionBtnText}>Trả công Booster</Text>
                </Pressable>
              </View>
              <Pressable
                disabled={busyAction}
                onPress={() => onAdminResolveDispute('RESUME')}
                style={({ pressed }) => [styles.secondaryBtn, pressed ? styles.pressed : null]}
              >
                <Text style={styles.secondaryBtnText}>Mở lại đơn để tiếp tục cày</Text>
              </Pressable>
            </View>
          ) : null}
        </View>
      ) : null}

      {/* Account Credentials Card */}
      {order.accountInfo || canCustomerEditAccount ? (
        <View style={styles.card}>
          <View style={styles.sectionTop}>
            <View style={styles.sectionTitleRow}>
              <KeyRound size={15} color={Colors.cyan} />
              <Text style={styles.sectionTitle}>Thông tin tài khoản Game</Text>
            </View>
            {canCustomerEditAccount ? (
              <Pressable onPress={onOpenUpdateAccount} style={styles.inlineLink}>
                <Edit3 size={13} color={Colors.cyan} />
                <Text style={styles.inlineLinkText}>Cập nhật</Text>
              </Pressable>
            ) : null}
          </View>

          {order.accountInfo ? (
            <View style={styles.accountRows}>
              <View style={styles.kvRow}>
                <Text style={styles.kvKey}>Nền tảng</Text>
                <Text style={styles.kvVal}>{order.accountInfo.platform}</Text>
              </View>
              <View style={styles.kvRow}>
                <Text style={styles.kvKey}>Tài khoản</Text>
                <Text style={styles.kvVal}>{order.accountInfo.username || '—'}</Text>
              </View>
              <View style={styles.kvRow}>
                <Text style={styles.kvKey}>Mật khẩu</Text>
                <View style={styles.passwordRow}>
                  <Text style={styles.kvVal}>
                    {showPassword ? order.accountInfo.password || '—' : '••••••••••'}
                  </Text>
                  <Pressable onPress={() => setShowPassword((p) => !p)} hitSlop={8}>
                    {showPassword ? (
                      <EyeOff size={15} color={Colors.textMuted} />
                    ) : (
                      <Eye size={15} color={Colors.cyan} />
                    )}
                  </Pressable>
                </View>
              </View>
            </View>
          ) : (
            <Text style={styles.mutedHint}>
              Chưa có thông tin đăng nhập (đơn Duo hoặc khách chưa điền).
            </Text>
          )}
        </View>
      ) : null}

      {/* Financial Breakdown Card */}
      <View style={styles.card}>
        <View style={styles.sectionTitleRow}>
          <CreditCard size={15} color={Colors.emerald} />
          <Text style={styles.sectionTitle}>Chi tiết thanh toán</Text>
        </View>
        <View style={styles.financeRows}>
          <View style={styles.kvRow}>
            <Text style={styles.kvKey}>
              {isBooster ? 'Thù lao Booster dự kiến' : 'Tổng giá trị đơn'}
            </Text>
            <Text style={styles.pricePrimary}>
              {formatVnd(
                isBooster && order.boosterPayout > 0 ? order.boosterPayout : order.totalPrice
              )}
            </Text>
          </View>
          {!isBooster ? (
            <>
              <View style={styles.kvRow}>
                <Text style={styles.kvKey}>
                  {order.depositPercent < 100
                    ? `Đã đặt cọc (${order.depositPercent}%)`
                    : 'Đã thanh toán'}
                </Text>
                <Text style={styles.kvVal}>{formatVnd(order.depositAmount)}</Text>
              </View>
              {order.remainingAmount > 0 ? (
                <View style={styles.kvRow}>
                  <Text style={styles.kvKey}>Còn lại cần tất toán</Text>
                  <Text style={styles.priceAmber}>{formatVnd(order.remainingAmount)}</Text>
                </View>
              ) : null}
              {order.discountAmount > 0 ? (
                <View style={styles.kvRow}>
                  <Text style={styles.kvKey}>
                    Giảm giá {order.couponCode ? `(${order.couponCode})` : ''}
                  </Text>
                  <Text style={styles.priceDiscount}>-{formatVnd(order.discountAmount)}</Text>
                </View>
              ) : null}
            </>
          ) : null}
        </View>

        {canCustomerPayRemaining ? (
          <Pressable
            disabled={busyAction}
            onPress={onPayRemaining}
            style={({ pressed }) => [styles.emeraldBtn, pressed ? styles.pressed : null]}
          >
            <CreditCard size={15} color={Colors.white} />
            <Text style={styles.actionBtnText}>
              Thanh toán phần còn lại ({formatVnd(order.remainingAmount)})
            </Text>
          </Pressable>
        ) : null}
      </View>

      {/* Rating Card */}
      {order.rating ? (
        <View style={styles.card}>
          <View style={styles.sectionTitleRow}>
            <Star size={15} color={Colors.amber} fill={Colors.amber} />
            <Text style={styles.sectionTitle}>Đánh giá đơn hàng ({order.rating.stars}/5 sao)</Text>
          </View>
          {order.rating.comment ? (
            <Text style={styles.ratingComment}>{order.rating.comment}</Text>
          ) : null}
        </View>
      ) : null}

      {/* Role-Specific Action Controls */}
      <View style={styles.actionsCard}>
        <Text style={styles.sectionTitle}>Thao tác xử lý đơn</Text>

        {/* Booster Direct Order Respond */}
        {canBoosterApproveDirect ? (
          <View style={styles.dualRow}>
            <Pressable
              disabled={busyAction}
              onPress={onApproveDirect}
              style={({ pressed }) => [styles.emeraldBtn, styles.flexBtn, pressed ? styles.pressed : null]}
            >
              <CheckCircle2 size={15} color={Colors.white} />
              <Text style={styles.actionBtnText}>Nhận đơn chỉ định</Text>
            </Pressable>
            <Pressable
              disabled={busyAction}
              onPress={onRejectDirect}
              style={({ pressed }) => [styles.dangerBtn, styles.flexBtn, pressed ? styles.pressed : null]}
            >
              <XCircle size={15} color={Colors.white} />
              <Text style={styles.actionBtnText}>Từ chối</Text>
            </Pressable>
          </View>
        ) : null}

        {/* Booster Start Boosting */}
        {canBoosterStart ? (
          <Pressable
            disabled={busyAction}
            onPress={onStartOrder}
            style={({ pressed }) => [styles.primaryBtn, pressed ? styles.pressed : null]}
          >
            <Play size={15} color={Colors.white} />
            <Text style={styles.actionBtnText}>Bắt đầu cày ngay</Text>
          </Pressable>
        ) : null}

        {/* Booster Working Controls */}
        {canBoosterWork ? (
          <>
            <View style={styles.dualRow}>
              <Pressable
                disabled={busyAction}
                onPress={onOpenUpdateProgress}
                style={({ pressed }) => [styles.primaryBtn, styles.flexBtn, pressed ? styles.pressed : null]}
              >
                <TrendingUp size={15} color={Colors.white} />
                <Text style={styles.actionBtnText}>Cập nhật tiến độ</Text>
              </Pressable>
              {isBooster ? (
                <Pressable
                  disabled={busyAction}
                  onPress={onCompleteOrder}
                  style={({ pressed }) => [styles.emeraldBtn, styles.flexBtn, pressed ? styles.pressed : null]}
                >
                  <CheckCircle2 size={15} color={Colors.white} />
                  <Text style={styles.actionBtnText}>Hoàn thành đơn</Text>
                </Pressable>
              ) : null}
            </View>
            {isBooster ? (
              <Pressable
                disabled={busyAction}
                onPress={onOpenHandover}
                style={({ pressed }) => [styles.secondaryBtn, pressed ? styles.pressed : null]}
              >
                <ArrowRightLeft size={14} color={Colors.amber} />
                <Text style={[styles.secondaryBtnText, { color: Colors.amber }]}>
                  Chuyển giao đơn lên sàn việc làm
                </Text>
              </Pressable>
            ) : null}
          </>
        ) : null}

        {/* Customer Rate */}
        {canCustomerRate ? (
          <Pressable
            disabled={busyAction}
            onPress={onOpenRate}
            style={({ pressed }) => [styles.amberBtn, pressed ? styles.pressed : null]}
          >
            <Star size={15} color={Colors.white} />
            <Text style={styles.actionBtnText}>Đánh giá Booster (1–5 sao)</Text>
          </Pressable>
        ) : null}

        {/* Customer Cancel Before Start */}
        {canCustomerCancel ? (
          <Pressable
            disabled={busyAction}
            onPress={onCancelOrder}
            style={({ pressed }) => [styles.dangerOutlineBtn, pressed ? styles.pressed : null]}
          >
            <XCircle size={15} color={Colors.rose} />
            <Text style={styles.dangerOutlineText}>Hủy đơn &amp; Hoàn tiền ví</Text>
          </Pressable>
        ) : null}

        {/* Open Dispute */}
        {canOpenDispute ? (
          <Pressable
            disabled={busyAction}
            onPress={onOpenDispute}
            style={({ pressed }) => [styles.secondaryBtn, pressed ? styles.pressed : null]}
          >
            <Flag size={14} color={Colors.rose} />
            <Text style={[styles.secondaryBtnText, { color: Colors.rose }]}>
              Báo cáo sự cố / Mở khiếu nại
            </Text>
          </Pressable>
        ) : null}

        {/* Admin Settle / Refund */}
        {isAdmin && ['PAID', 'APPROVED', 'IN_PROGRESS', 'COMPLETED'].includes(status) ? (
          <View style={styles.dualRow}>
            <Pressable
              disabled={busyAction}
              onPress={onAdminSettle}
              style={({ pressed }) => [styles.emeraldBtn, styles.flexBtn, pressed ? styles.pressed : null]}
            >
              <CheckCircle2 size={14} color={Colors.white} />
              <Text style={styles.actionBtnText}>Admin Tất toán</Text>
            </Pressable>
            <Pressable
              disabled={busyAction}
              onPress={onAdminRefund}
              style={({ pressed }) => [styles.dangerBtn, styles.flexBtn, pressed ? styles.pressed : null]}
            >
              <XCircle size={14} color={Colors.white} />
              <Text style={styles.actionBtnText}>Admin Hoàn tiền</Text>
            </Pressable>
          </View>
        ) : null}
      </View>

      {/* Timeline History */}
      {order.timeline.length > 0 ? (
        <View style={styles.card}>
          <View style={styles.sectionTitleRow}>
            <Clock size={15} color={Colors.textSecondary} />
            <Text style={styles.sectionTitle}>Lịch sử cập nhật ({order.timeline.length})</Text>
          </View>
          <View style={styles.timelineList}>
            {order.timeline.slice(-8).reverse().map((entry, idx) => (
              <View key={`${entry.timestamp}-${idx}`} style={styles.timelineRow}>
                <View style={styles.timelineDot} />
                <View style={styles.timelineBody}>
                  <Text style={styles.timelineStatus}>{getOrderStatusMeta(entry.status).label}</Text>
                  {entry.note ? <Text style={styles.timelineNote}>{entry.note}</Text> : null}
                  <Text style={styles.timelineTime}>
                    {formatTimeVi(entry.timestamp)} · {formatDateVi(entry.timestamp)}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        </View>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xxl,
    gap: Spacing.md,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    gap: Spacing.md,
  },
  actionsCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  cardHeaderLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  gameChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  gameChipText: {
    fontSize: 10,
    fontWeight: '800',
  },
  serviceTitle: {
    flex: 1,
    fontSize: 14,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  rankBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.bg,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
  },
  rankCol: {
    flex: 1,
  },
  rankColRight: {
    alignItems: 'flex-end',
  },
  rankHint: {
    fontSize: 10,
    color: Colors.textMuted,
    fontWeight: '600',
  },
  rankValue: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.textPrimary,
    marginTop: 2,
  },
  rankTarget: {
    color: Colors.cyan,
  },
  rankSub: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  progressSection: {
    gap: 6,
  },
  progressHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  progressLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  progressLabel: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  progressPct: {
    fontSize: 13,
    fontWeight: '900',
    color: Colors.cyan,
  },
  progressTrack: {
    height: 8,
    borderRadius: Radius.full,
    backgroundColor: Colors.bg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  progressFill: {
    height: '100%',
    borderRadius: Radius.full,
  },
  progressDetail: {
    fontSize: 11,
    color: Colors.textMuted,
  },
  metaGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  metaItem: {
    width: '48%',
    backgroundColor: Colors.bg,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.sm,
  },
  metaLabel: {
    fontSize: 10,
    color: Colors.textMuted,
    marginBottom: 3,
  },
  metaValRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  metaVal: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  addonsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  addonChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: Radius.full,
    backgroundColor: Colors.purpleBg,
    borderWidth: 1,
    borderColor: Colors.purpleBorder,
  },
  addonChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.purple,
  },
  noteBox: {
    backgroundColor: Colors.bg,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.sm,
  },
  noteLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.textMuted,
    marginBottom: 3,
  },
  noteText: {
    fontSize: 12,
    color: Colors.textSecondary,
    lineHeight: 17,
  },
  disputeCard: {
    backgroundColor: Colors.roseBg,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.roseBorder,
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  disputeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  disputeTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.rose,
  },
  disputeCategory: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  disputeReason: {
    fontSize: 12,
    color: Colors.textSecondary,
    lineHeight: 18,
  },
  disputeResolution: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.emerald,
  },
  adminActionCol: {
    gap: Spacing.sm,
    marginTop: 4,
  },
  adminActionTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  sectionTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  inlineLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  inlineLinkText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.cyan,
  },
  accountRows: {
    gap: 8,
  },
  financeRows: {
    gap: 8,
  },
  kvRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  kvKey: {
    fontSize: 12,
    color: Colors.textMuted,
  },
  kvVal: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  passwordRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  mutedHint: {
    fontSize: 12,
    color: Colors.textMuted,
  },
  pricePrimary: {
    fontSize: 15,
    fontWeight: '900',
    color: Colors.emerald,
  },
  priceAmber: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.amber,
  },
  priceDiscount: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.cyan,
  },
  ratingComment: {
    fontSize: 13,
    color: Colors.textSecondary,
    lineHeight: 19,
  },
  dualRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  flexBtn: {
    flex: 1,
  },
  primaryBtn: {
    height: 44,
    borderRadius: Radius.md,
    backgroundColor: Colors.blue,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 12,
  },
  emeraldBtn: {
    height: 44,
    borderRadius: Radius.md,
    backgroundColor: Colors.emerald,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 12,
  },
  amberBtn: {
    height: 44,
    borderRadius: Radius.md,
    backgroundColor: Colors.amber,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 12,
  },
  dangerBtn: {
    height: 44,
    borderRadius: Radius.md,
    backgroundColor: Colors.rose,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 12,
  },
  dangerOutlineBtn: {
    height: 44,
    borderRadius: Radius.md,
    backgroundColor: Colors.roseBg,
    borderWidth: 1,
    borderColor: Colors.roseBorder,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  dangerOutlineText: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.rose,
  },
  secondaryBtn: {
    height: 42,
    borderRadius: Radius.md,
    backgroundColor: Colors.bg,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  secondaryBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  actionBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.white,
  },
  timelineList: {
    gap: 10,
  },
  timelineRow: {
    flexDirection: 'row',
    gap: 10,
  },
  timelineDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.cyan,
    marginTop: 5,
  },
  timelineBody: {
    flex: 1,
  },
  timelineStatus: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  timelineNote: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  timelineTime: {
    fontSize: 10,
    color: Colors.textMuted,
    marginTop: 3,
  },
  pressed: {
    opacity: 0.84,
  },
});
