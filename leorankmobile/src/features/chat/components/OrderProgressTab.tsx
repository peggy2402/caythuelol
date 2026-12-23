import React, { useEffect, useMemo, useState } from 'react';
import {
  Animated,
  Easing,
  Linking,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowRight,
  ArrowRightLeft,
  ArrowUpRight,
  Award,
  CheckCircle2,
  Clock,
  CreditCard,
  DollarSign,
  ExternalLink,
  Eye,
  EyeOff,
  Flag,
  Gamepad2,
  History,
  KeyRound,
  Pencil,
  Play,
  RefreshCw,
  Scale,
  Shield,
  ShieldAlert,
  Sparkles,
  Star,
  Trophy,
  XCircle,
} from 'lucide-react-native';

import { Colors, Radius, Spacing } from '@/design-system';
import {
  computeOrderProgress,
  type MobileOrderDetail,
} from '@/features/orders';
import { AnimatedPressable } from '@/shared/components/ui/AnimatedPressable';
import { GameLogo } from '@/shared/components/ui/GameLogo';
import { LaneRoleBadge } from '@/shared/components/ui/LaneRoleBadge';
import { PlatformBadge } from '@/shared/components/ui/PlatformBadge';
import { PulseDot } from '@/shared/components/ui/PulseDot';
import { RankEmblem } from '@/shared/components/ui/RankEmblem';
import { ServerFlagBadge } from '@/shared/components/ui/ServerFlagBadge';
import { UserAvatar } from '@/shared/components/ui/UserAvatar';
import {
  formatServiceLabel,
  getGameMeta,
  getOrderStatusMeta,
} from '@/shared/constants/games';
import type { UserRole } from '@/shared/types/common.types';
import {
  formatDateVi,
  formatRankDisplay,
  formatTimeVi,
  formatVnd,
} from '@/shared/utils/formatters';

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

function formatQueueLabelVi(order: MobileOrderDetail): string {
  const code = order.gameCode;
  const raw = String(order.queueType || '').trim().toUpperCase();
  if (code === 'AOV') {
    if (raw === 'NORMAL' || raw === 'CLASSIC') return 'Đấu Thường';
    return 'Đấu Xếp Hạng';
  }
  if (code === 'VALORANT' || code === 'VALMOBILE') {
    return 'Competitive (Đấu Hạng)';
  }
  if (code === 'TFT') {
    return 'Đấu Xếp Hạng (TFT)';
  }
  if (raw === 'SOLO' || raw === 'SOLO_DUO') return 'Đơn / Đôi';
  if (raw === 'FLEX') return 'Linh Hoạt';
  return order.queueType || 'Đơn / Đôi';
}

function buildLookupExternalUrl(order: MobileOrderDetail): { label: string; url: string } | null {
  const ign = (order.ingameName || '').trim();
  if (!ign) return null;
  if (order.gameCode === 'LOL') {
    const slug = encodeURIComponent(ign.replace('#', '-'));
    const region = (order.server || 'vn').trim().toLowerCase().split(/[\s(/,-]+/)[0] || 'vn';
    return {
      label: 'Xem trên OP.GG',
      url: `https://www.op.gg/summoners/${encodeURIComponent(region)}/${slug}`,
    };
  }
  if (order.gameCode === 'VALORANT') {
    return {
      label: 'Xem trên Tracker.gg',
      url: `https://tracker.gg/valorant/profile/riot/${encodeURIComponent(ign)}/overview`,
    };
  }
  if (order.gameCode === 'TFT') {
    return {
      label: 'Xem trên MetaTFT',
      url: `https://www.metatft.com/player/vn/${encodeURIComponent(ign.replace('#', '-'))}`,
    };
  }
  return null;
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
  const progress = useMemo(() => computeOrderProgress(order), [order]);

  // Hoạt ảnh thanh tiến độ leo rank mượt mà khi mở trang / thay đổi %
  const [progressAnim] = useState(() => new Animated.Value(0));
  const targetRatio = Math.max(8, Math.min(100, progress.percent));
  useEffect(() => {
    Animated.timing(progressAnim, {
      toValue: targetRatio,
      duration: 750,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [progressAnim, targetRatio]);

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

  const currentRankLabel = formatRankDisplay(order.currentRank) || 'Chưa cập nhật';
  const targetRankLabel = formatRankDisplay(order.targetRank) || 'Mục tiêu';
  const totalMatches = progress.winsCount + progress.lossesCount;
  const winRate = totalMatches > 0 ? Math.round((progress.winsCount / totalMatches) * 100) : 0;

  const lookupLink = buildLookupExternalUrl(order);
  const isValorant = order.gameCode === 'VALORANT' || order.gameCode === 'VALMOBILE';
  const isAov = order.gameCode === 'AOV';

  const simpleAddons: string[] = [];
  if (order.addons.streaming) simpleAddons.push('Phát trực tiếp (Livestream)');
  if (order.addons.duo) simpleAddons.push('Duo cùng Booster');
  if (order.addons.express) simpleAddons.push('Cày siêu tốc');

  const feePercentLabel = Number.isInteger(order.platformFeePercent)
    ? `${order.platformFeePercent}%`
    : `${order.platformFeePercent.toFixed(1)}%`;

  const statusTonePalette =
    status === 'IN_PROGRESS'
      ? { bg: 'rgba(37, 99, 235, 0.16)', border: 'rgba(59, 130, 246, 0.42)', text: '#60A5FA', dot: '#3B82F6' }
      : status === 'COMPLETED' || status === 'SETTLED'
        ? { bg: Colors.emeraldBg, border: Colors.emeraldBorder, text: Colors.emerald, dot: Colors.emerald }
        : status === 'DISPUTED' || status === 'CANCELLED' || status === 'REJECTED'
          ? { bg: Colors.roseBg, border: Colors.roseBorder, text: Colors.rose, dot: Colors.rose }
          : { bg: Colors.amberBg, border: Colors.amberBorder, text: Colors.amber, dot: Colors.amber };

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.cyan} />
      }
    >
      <View style={styles.pageInner}>
        {/* ================= 1. HERO ORDER HEADER CARD ================= */}
        <View style={styles.heroCard}>
          <View style={styles.heroTop}>
            <GameLogo gameCode={order.gameCode} size={50} />
            <View style={styles.heroTitleCol}>
              <View style={styles.heroCodeRow}>
                <View style={styles.heroGameChip}>
                  <Text style={styles.heroGameChipText}>{game.shortName}</Text>
                </View>
                <Text style={styles.orderCodeCaption}>ORDER CODE</Text>
                <View style={styles.orderCodeBadge}>
                  <Text style={styles.orderCodeText}>#{order.orderCode}</Text>
                </View>
              </View>
              <Text style={styles.heroServiceTitle} numberOfLines={2}>
                {formatServiceLabel(order.serviceType)}
              </Text>
              <View style={styles.heroMetaRow}>
                <Clock size={12} color={Colors.textMuted} />
                <Text style={styles.heroMetaText}>
                  {formatTimeVi(order.createdAt)} {formatDateVi(order.createdAt)}
                </Text>
                <Text style={styles.heroMetaSep}>·</Text>
                <Text style={styles.heroMetaText}>Máy chủ:</Text>
                <ServerFlagBadge server={order.server} compact />
              </View>
            </View>
          </View>

          {/* Status Pill với chấm radar animate-ping giống Web */}
          <View style={styles.statusRow}>
            <View
              style={[
                styles.statusPill,
                {
                  backgroundColor: statusTonePalette.bg,
                  borderColor: statusTonePalette.border,
                },
              ]}
            >
              <PulseDot
                color={statusTonePalette.dot}
                size={7}
                active={status === 'IN_PROGRESS' || status === 'PAID' || status === 'APPROVED'}
              />
              <Text style={[styles.statusPillText, { color: statusTonePalette.text }]}>
                {status === 'IN_PROGRESS' ? 'ĐANG CÀY...' : statusMeta.label.toUpperCase()}
              </Text>
            </View>
          </View>

          {/* Smart Banner: Admin Reopened Order (Blue) vs Active Dispute (Rose) */}
          {order.dispute?.isAdminResumed ? (
            <View style={styles.reopenedBanner}>
              <Scale size={16} color="#60A5FA" style={styles.bannerIconTop} />
              <View style={styles.bannerBody}>
                <Text style={styles.reopenedTitle}>
                  Ban Quản Trị đã mở lại đơn hàng để tiếp tục cày
                </Text>
                <Text style={styles.reopenedDesc}>
                  {isBooster
                    ? 'Ban Quản Trị đã phê duyệt mở lại đơn. Vui lòng hoàn thành đúng mục tiêu cam kết trước khi báo cáo hoàn thành.'
                    : 'Ban Quản Trị đã mở lại đơn để Booster tiếp tục thực hiện. Sau khi đơn báo hoàn thành, bạn vẫn có đầy đủ 24 giờ đối soát và gửi khiếu nại nếu chưa đạt yêu cầu.'}
                </Text>
              </View>
            </View>
          ) : null}

          {order.dispute?.isActive ? (
            <View style={styles.disputeCard}>
              <View style={styles.disputeHeader}>
                <ShieldAlert size={16} color={Colors.rose} />
                <Text style={styles.disputeTitle}>Đơn hàng đang ở trạng thái Khiếu nại</Text>
              </View>
              <Text style={styles.disputeReason}>{order.dispute.reason}</Text>
              {order.dispute.adminNote ? (
                <Text style={styles.disputeAdminNote}>
                  Ghi chú Admin: {order.dispute.adminNote}
                </Text>
              ) : null}
            </View>
          ) : null}

          {/* Hero Primary Action Buttons */}
          <View style={styles.heroActions}>
            {canBoosterApproveDirect ? (
              <View style={styles.rowBtns}>
                <AnimatedPressable
                  disabled={busyAction}
                  onPress={onApproveDirect}
                  haptic
                  style={[styles.btnEmerald, styles.flexBtn]}
                >
                  <CheckCircle2 size={15} color={Colors.white} />
                  <Text style={styles.btnText}>Nhận đơn chỉ định</Text>
                </AnimatedPressable>
                <AnimatedPressable
                  disabled={busyAction}
                  onPress={onRejectDirect}
                  haptic
                  style={[styles.btnRoseOutline, styles.flexBtn]}
                >
                  <XCircle size={15} color={Colors.rose} />
                  <Text style={styles.btnRoseText}>Từ chối</Text>
                </AnimatedPressable>
              </View>
            ) : null}

            {canBoosterStart ? (
              <AnimatedPressable
                disabled={busyAction}
                onPress={onStartOrder}
                haptic
                style={styles.btnPrimary}
              >
                <Play size={15} color={Colors.white} />
                <Text style={styles.btnText}>Bắt đầu cày ngay</Text>
              </AnimatedPressable>
            ) : null}

            {canBoosterWork ? (
              <>
                <View style={styles.rowBtns}>
                  <AnimatedPressable
                    disabled={busyAction}
                    onPress={onOpenUpdateProgress}
                    haptic
                    style={[styles.btnCyanOutline, styles.flexBtn]}
                  >
                    <Pencil size={14} color={Colors.cyan} />
                    <Text style={styles.btnCyanText}>Cập nhật tiến độ</Text>
                  </AnimatedPressable>
                  <AnimatedPressable
                    disabled={busyAction}
                    onPress={onCompleteOrder}
                    haptic
                    style={[styles.btnEmerald, styles.flexBtn]}
                  >
                    <CheckCircle2 size={15} color={Colors.white} />
                    <Text style={styles.btnText}>Hoàn thành đơn</Text>
                  </AnimatedPressable>
                </View>
                {isBooster ? (
                  <AnimatedPressable
                    disabled={busyAction}
                    onPress={onOpenHandover}
                    haptic
                    style={styles.btnAmberOutline}
                  >
                    <ArrowRightLeft size={14} color={Colors.amber} />
                    <Text style={styles.btnAmberText}>Chuyển giao đơn lên sàn</Text>
                  </AnimatedPressable>
                ) : null}
              </>
            ) : null}

            {canCustomerPayRemaining ? (
              <AnimatedPressable
                disabled={busyAction}
                onPress={onPayRemaining}
                haptic
                style={styles.btnEmerald}
              >
                <CreditCard size={15} color={Colors.white} />
                <Text style={styles.btnText}>
                  Thanh toán phần còn lại ({formatVnd(order.remainingAmount)})
                </Text>
              </AnimatedPressable>
            ) : null}

            {canCustomerRate ? (
              <AnimatedPressable
                disabled={busyAction}
                onPress={onOpenRate}
                haptic
                style={styles.btnAmber}
              >
                <Star size={15} color={Colors.bg} fill={Colors.bg} />
                <Text style={styles.btnDarkText}>Đánh giá Booster</Text>
              </AnimatedPressable>
            ) : null}

            {canCustomerCancel ? (
              <AnimatedPressable
                disabled={busyAction}
                onPress={onCancelOrder}
                haptic
                style={styles.btnRoseOutline}
              >
                <XCircle size={15} color={Colors.rose} />
                <Text style={styles.btnRoseText}>Hủy đơn hàng (Hoàn 100% tiền)</Text>
              </AnimatedPressable>
            ) : null}

            {canWithdrawDispute ? (
              <AnimatedPressable
                disabled={busyAction}
                onPress={onWithdrawDispute}
                haptic
                style={styles.btnEmerald}
              >
                <CheckCircle2 size={15} color={Colors.white} />
                <Text style={styles.btnText}>
                  {isBooster ? 'Rút báo cáo & Tiếp tục cày' : 'Rút lại khiếu nại'}
                </Text>
              </AnimatedPressable>
            ) : null}

            {canOpenDispute ? (
              <AnimatedPressable
                disabled={busyAction}
                onPress={onOpenDispute}
                haptic
                style={styles.btnRoseOutline}
              >
                <AlertTriangle size={15} color={Colors.rose} />
                <Text style={styles.btnRoseText}>Báo lỗi / Có vấn đề</Text>
              </AnimatedPressable>
            ) : null}

            {isAdmin && status === 'DISPUTED' ? (
              <View style={styles.adminActionGroup}>
                <Text style={styles.adminActionTitle}>Phân xử khiếu nại (Admin)</Text>
                <View style={styles.rowBtns}>
                  <AnimatedPressable
                    disabled={busyAction}
                    onPress={() => onAdminResolveDispute('REFUND_CUSTOMER')}
                    haptic
                    style={[styles.btnRose, styles.flexBtn]}
                  >
                    <Text style={styles.btnText}>Hoàn Khách</Text>
                  </AnimatedPressable>
                  <AnimatedPressable
                    disabled={busyAction}
                    onPress={() => onAdminResolveDispute('PAY_BOOSTER')}
                    haptic
                    style={[styles.btnEmerald, styles.flexBtn]}
                  >
                    <Text style={styles.btnText}>Trả Booster</Text>
                  </AnimatedPressable>
                  <AnimatedPressable
                    disabled={busyAction}
                    onPress={() => onAdminResolveDispute('RESUME')}
                    haptic
                    style={[styles.btnCyanOutline, styles.flexBtn]}
                  >
                    <Text style={styles.btnCyanText}>Mở lại</Text>
                  </AnimatedPressable>
                </View>
              </View>
            ) : null}

            {isAdmin && ['IN_PROGRESS', 'COMPLETED'].includes(status) ? (
              <View style={styles.rowBtns}>
                <AnimatedPressable
                  disabled={busyAction}
                  onPress={onAdminSettle}
                  haptic
                  style={[styles.btnEmerald, styles.flexBtn]}
                >
                  <Text style={styles.btnText}>Admin: Tất toán</Text>
                </AnimatedPressable>
                <AnimatedPressable
                  disabled={busyAction}
                  onPress={onAdminRefund}
                  haptic
                  style={[styles.btnRoseOutline, styles.flexBtn]}
                >
                  <Text style={styles.btnRoseText}>Admin: Hoàn tiền</Text>
                </AnimatedPressable>
              </View>
            ) : null}
          </View>
        </View>

        {/* ================= 2. HỒ SƠ GAME & LỘ TRÌNH CÀY RANK ================= */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeaderRow}>
            <View style={styles.sectionHeaderLeft}>
              <Trophy size={15} color={Colors.amber} />
              <Text style={styles.sectionHeading} numberOfLines={1}>
                HỒ SƠ GAME &amp; LỘ TRÌNH CÀY RANK
              </Text>
              <View style={styles.miniGameTag}>
                <Text style={styles.miniGameTagText}>{game.shortName}</Text>
              </View>
            </View>
            <AnimatedPressable
              onPress={onRefresh}
              hitSlop={8}
              scaleTo={0.9}
              haptic
              style={styles.miniRefreshBtn}
            >
              <RefreshCw size={13} color={Colors.textSecondary} />
            </AnimatedPressable>
          </View>

          <View style={styles.innerBox}>
            <Text style={styles.innerLabel}>Mục tiêu cày rank:</Text>
            <View style={styles.routeTitleRow}>
              <Text style={styles.routeRankFrom}>{currentRankLabel}</Text>
              <ArrowRight size={17} color={Colors.blue} />
              <Text style={styles.routeRankTo}>{targetRankLabel}</Text>
            </View>

            <View style={styles.liveProgressRow}>
              <Text style={styles.liveProgressPrefix}>Tiến độ thực tế:</Text>
              <View style={styles.liveProgressBadge}>
                <PulseDot color={Colors.emerald} size={6} />
                <Text style={styles.liveProgressText}>
                  {order.currentRank
                    ? `${currentRankLabel}${
                        !isAov && order.currentLp > 0
                          ? ` (${order.currentLp} ${game.pointUnit})`
                          : ''
                      }`
                    : progress.label}
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.ignBlock}>
            <View style={styles.ignRow}>
              <Text style={styles.ignLabel}>Tên Ingame:</Text>
              <View style={styles.ignPill}>
                <Text style={styles.ignValue} numberOfLines={1}>
                  {order.ingameName || 'Chưa cập nhật'}
                </Text>
              </View>
            </View>

            {lookupLink ? (
              <AnimatedPressable
                onPress={() => void Linking.openURL(lookupLink.url)}
                scaleTo={0.96}
                style={styles.externalLinkRow}
              >
                <Text style={styles.externalLinkText}>{lookupLink.label}</Text>
                <ExternalLink size={12} color={Colors.blue} />
              </AnimatedPressable>
            ) : null}
          </View>
        </View>

        {/* ================= 3. TÀI KHOẢN GAME (LOGO NỀN TẢNG + CỜ MÁY CHỦ) ================= */}
        {order.accountInfo || canCustomerEditAccount ? (
          <View style={styles.sectionBlock}>
            <View style={styles.blockHeader}>
              <View style={styles.blockTitleRow}>
                <Shield size={15} color={Colors.emerald} />
                <Text style={styles.blockHeading}>TÀI KHOẢN GAME</Text>
              </View>
              {canCustomerEditAccount ? (
                <AnimatedPressable
                  onPress={onOpenUpdateAccount}
                  scaleTo={0.94}
                  haptic
                  style={styles.editLink}
                >
                  <Pencil size={12} color={Colors.blue} />
                  <Text style={styles.editLinkText}>Chỉnh sửa</Text>
                </AnimatedPressable>
              ) : null}
            </View>

            <View style={styles.innerCard}>
              <View style={styles.accountField}>
                <Text style={styles.fieldMutedLabel}>Nền tảng / Loại tài khoản</Text>
                <PlatformBadge
                  platform={order.accountInfo?.platform ?? (isAov ? 'Garena' : 'Riot')}
                />
              </View>

              <View style={styles.accountField}>
                <Text style={styles.fieldMutedLabel}>Tên tài khoản / Đăng nhập</Text>
                <Text style={styles.accountUsername} selectable>
                  {order.accountInfo?.username || 'Chưa cập nhật'}
                </Text>
              </View>

              <View style={styles.accountField}>
                <Text style={styles.fieldMutedLabel}>Mật khẩu</Text>
                <View style={styles.passwordRow}>
                  <Text style={styles.accountPassword} selectable={showPassword}>
                    {order.accountInfo?.password
                      ? showPassword
                        ? order.accountInfo.password
                        : '••••••••'
                      : 'Chưa cập nhật'}
                  </Text>
                  {order.accountInfo?.password ? (
                    <AnimatedPressable
                      onPress={() => setShowPassword((prev) => !prev)}
                      hitSlop={10}
                      scaleTo={0.9}
                      style={styles.eyeIconBtn}
                    >
                      {showPassword ? (
                        <EyeOff size={15} color={Colors.textSecondary} />
                      ) : (
                        <Eye size={15} color={Colors.textSecondary} />
                      )}
                    </AnimatedPressable>
                  ) : (
                    <KeyRound size={13} color={Colors.textMuted} />
                  )}
                </View>
              </View>

              <View style={styles.accountTwoCol}>
                <View style={styles.accountHalfCol}>
                  <Text style={styles.fieldMutedLabel}>Máy chủ (Server)</Text>
                  <ServerFlagBadge server={order.server} />
                </View>
                <View style={styles.accountHalfCol}>
                  <Text style={styles.fieldMutedLabel}>Chế độ</Text>
                  <Text style={styles.queueValue} numberOfLines={1}>
                    {formatQueueLabelVi(order)}
                  </Text>
                </View>
              </View>

              {order.note ? (
                <View style={styles.noteBox}>
                  <Text style={styles.fieldMutedLabel}>Ghi chú khách hàng</Text>
                  <Text style={styles.noteText}>{order.note}</Text>
                </View>
              ) : null}
            </View>
          </View>
        ) : null}

        {/* ================= 4. DỊCH VỤ (LANES, TƯỚNG, TÙY CHỌN, LỊCH SLA) ================= */}
        <View style={styles.sectionBlock}>
          <View style={styles.blockHeader}>
            <View style={styles.blockTitleRow}>
              <Trophy size={15} color={Colors.textSecondary} />
              <Text style={styles.blockHeading}>DỊCH VỤ</Text>
            </View>
          </View>

          <View style={styles.innerCard}>
            <View style={styles.kvRow}>
              <Text style={styles.kvLabel}>Loại dịch vụ:</Text>
              <Text style={styles.kvValueBold}>{formatServiceLabel(order.serviceType)}</Text>
            </View>

            <View style={styles.kvRow}>
              <Text style={styles.kvLabel}>Mục tiêu:</Text>
              <View style={styles.kvTargetInline}>
                <Text style={styles.kvValueBlue}>{currentRankLabel}</Text>
                <ArrowRight size={13} color={Colors.blue} />
                <Text style={styles.kvValueBlue}>{targetRankLabel}</Text>
              </View>
            </View>

            {order.roles.length > 0 ? (
              <View style={styles.serviceDividerBlock}>
                <Text style={styles.kvLabel}>
                  {isValorant ? 'Vai trò (Role):' : 'Vị trí / Đường:'}
                </Text>
                <View style={styles.pillsWrapRight}>
                  {order.roles.map((r) => (
                    <LaneRoleBadge key={r} role={r} gameCode={order.gameCode} />
                  ))}
                </View>
              </View>
            ) : null}

            {order.champions.length > 0 ? (
              <View style={styles.serviceDividerBlock}>
                <Text style={styles.kvLabel}>
                  {isValorant ? 'Đặc vụ chỉ định:' : 'Tướng chỉ định:'}
                </Text>
                <View style={styles.pillsWrapRight}>
                  {order.champions.map((champ) => (
                    <View key={champ} style={styles.champPill}>
                      <Sparkles size={11} color={Colors.amber} />
                      <Text style={styles.champPillText}>{champ}</Text>
                    </View>
                  ))}
                </View>
              </View>
            ) : null}

            {simpleAddons.length > 0 ? (
              <View style={styles.serviceDividerBlock}>
                <Text style={styles.kvLabel}>Tùy chọn khác:</Text>
                <View style={styles.pillsWrap}>
                  {simpleAddons.map((label) => (
                    <View key={label} style={styles.addonChip}>
                      <Text style={styles.addonChipText}>{label}</Text>
                    </View>
                  ))}
                </View>
              </View>
            ) : null}

            {order.scheduleDetails ? (
              <View style={styles.slaCard}>
                <View style={styles.slaHeader}>
                  <View style={styles.slaTitleRow}>
                    <Clock size={13} color="#60A5FA" />
                    <Text style={styles.slaTitle}>Lịch Cày Đặt Trước (SLA)</Text>
                  </View>
                  <View style={styles.slaTzPill}>
                    <Text style={styles.slaTzText}>GMT+7</Text>
                  </View>
                </View>
                <View style={styles.slaGrid}>
                  <View style={styles.slaBox}>
                    <Text style={styles.slaBoxLabel}>Ngày bắt đầu cày:</Text>
                    <Text style={styles.slaBoxVal}>
                      {order.scheduleDetails.startDate
                        ? order.scheduleDetails.startDate.split('-').reverse().join('/')
                        : 'Theo thỏa thuận'}
                    </Text>
                  </View>
                  <View style={styles.slaBox}>
                    <Text style={styles.slaBoxLabel}>Khung giờ thực hiện:</Text>
                    <Text style={[styles.slaBoxVal, { color: Colors.cyan }]}>
                      {order.scheduleDetails.timeWindow === 'CUSTOM'
                        ? `${order.scheduleDetails.customStartTime || '19:00'} - ${order.scheduleDetails.customEndTime || '23:00'}`
                        : order.scheduleDetails.timeWindow || '19:00 - 23:00'}
                    </Text>
                  </View>
                </View>
                <Text style={styles.slaCommitText}>
                  <Text style={styles.slaCommitBold}>Cam kết: </Text>
                  Booster đăng nhập đúng giờ · Khách không vào game trong khung giờ này.
                </Text>
              </View>
            ) : null}
          </View>
        </View>

        {/* ================= 5. TIẾN ĐỘ LEO RANK (VISUAL RANK EMBLEMS) ================= */}
        <View style={styles.rankProgressCard}>
          <View style={styles.rankProgTop}>
            <View style={styles.rankProgTitleRow}>
              <Trophy size={16} color={Colors.blue} />
              <Text style={styles.rankProgTitle}>Tiến độ Leo Rank</Text>
            </View>
            <View style={styles.wlRow}>
              <View style={[styles.wlPill, styles.wlWin]}>
                <Text style={[styles.wlText, { color: Colors.emerald }]}>
                  W: {progress.winsCount}
                </Text>
              </View>
              <View style={[styles.wlPill, styles.wlLoss]}>
                <Text style={[styles.wlText, { color: Colors.rose }]}>
                  L: {progress.lossesCount}
                </Text>
              </View>
              <View style={[styles.wlPill, styles.wlRate]}>
                <Text style={[styles.wlText, { color: '#60A5FA' }]}>WR: {winRate}%</Text>
              </View>
            </View>
          </View>

          <View style={styles.emblemStage}>
            <View style={styles.emblemCol}>
              <RankEmblem
                rankName={order.currentRank}
                gameCode={order.gameCode}
                size={66}
              />
              <Text style={styles.emblemHint}>HIỆN TẠI</Text>
              <Text style={styles.emblemRankName} numberOfLines={2}>
                {currentRankLabel}
              </Text>
              <Text style={styles.emblemSub}>
                {isAov
                  ? order.currentLp > 0
                    ? `${order.currentLp} Sao`
                    : game.shortName
                  : `${order.currentLp} ${game.pointUnit}`}
              </Text>
            </View>

            <View style={styles.emblemTrackCol}>
              <View style={styles.emblemTrackBg}>
                <Animated.View
                  style={[
                    styles.emblemTrackAnimatedWrap,
                    {
                      width: progressAnim.interpolate({
                        inputRange: [0, 100],
                        outputRange: ['0%', '100%'],
                      }),
                    },
                  ]}
                >
                  <LinearGradient
                    colors={['#2563EB', '#9333EA', '#22D3EE']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.emblemTrackFill}
                  />
                </Animated.View>
              </View>
              <ArrowRight size={16} color={Colors.textMuted} />
              <Text style={styles.emblemPercentText}>{progress.percent}%</Text>
            </View>

            <View style={styles.emblemCol}>
              <RankEmblem
                rankName={order.targetRank}
                gameCode={order.gameCode}
                size={66}
              />
              <Text style={styles.emblemHint}>MỤC TIÊU</Text>
              <Text style={[styles.emblemRankName, styles.emblemTargetName]} numberOfLines={2}>
                {targetRankLabel}
              </Text>
              {order.targetLp > 0 ? (
                <Text style={styles.emblemSub}>
                  {order.targetLp} {game.pointUnit}
                </Text>
              ) : null}
            </View>
          </View>
        </View>

        {/* ================= 6. THÔNG TIN BOOSTER ================= */}
        {!isBooster ? (
          <View style={styles.sectionBlock}>
            <View style={styles.blockHeader}>
              <View style={styles.blockTitleRow}>
                <Award size={15} color={Colors.blue} />
                <Text style={styles.blockHeading}>THÔNG TIN BOOSTER</Text>
              </View>
            </View>

            {order.boosterDetail ? (
              <View style={styles.innerCard}>
                <View style={styles.boosterTopRow}>
                  <View style={styles.boosterAvatarWrap}>
                    <UserAvatar uri={order.boosterDetail.avatarUrl} size={46} />
                    {order.boosterDetail.isReady !== null ? (
                      <View
                        style={[
                          styles.boosterOnlineDot,
                          {
                            backgroundColor: order.boosterDetail.isReady
                              ? Colors.emerald
                              : Colors.textMuted,
                          },
                        ]}
                      />
                    ) : null}
                  </View>

                  <View style={styles.boosterIdentity}>
                    <Text style={styles.boosterDisplayName} numberOfLines={1}>
                      {order.boosterDetail.displayName}
                    </Text>
                    <View style={styles.boosterHandleRow}>
                      <Text style={styles.boosterHandle} numberOfLines={1}>
                        @{order.boosterDetail.username}
                      </Text>
                      {order.boosterDetail.isReady !== null ? (
                        <View
                          style={[
                            styles.readyBadge,
                            order.boosterDetail.isReady
                              ? styles.readyBadgeOn
                              : styles.readyBadgeOff,
                          ]}
                        >
                          <Text
                            style={[
                              styles.readyBadgeText,
                              {
                                color: order.boosterDetail.isReady
                                  ? Colors.emerald
                                  : Colors.textMuted,
                              },
                            ]}
                          >
                            {order.boosterDetail.isReady ? 'Sẵn sàng' : 'Tạm nghỉ'}
                          </Text>
                        </View>
                      ) : null}
                    </View>
                  </View>
                </View>

                <View style={styles.boosterStatsStrip}>
                  <View style={styles.ratingPill}>
                    <Star size={12} color={Colors.amber} fill={Colors.amber} />
                    <Text style={styles.ratingPillText}>
                      {order.boosterDetail.rating.toFixed(1)}
                    </Text>
                  </View>
                  <View style={styles.doneOrdersPill}>
                    <Text style={styles.doneOrdersText}>
                      {order.boosterDetail.completedOrders} đơn xong
                    </Text>
                  </View>
                  {order.boosterDetail.ingameName ? (
                    <View style={styles.ignChip}>
                      <Text style={styles.ignChipText} numberOfLines={1}>
                        IGN: {order.boosterDetail.ingameName}
                      </Text>
                    </View>
                  ) : null}
                </View>

                {order.boosterDetail.games.length > 0 ? (
                  <View style={styles.boosterGamesSection}>
                    <View style={styles.boosterGamesHeader}>
                      <View style={styles.blockTitleRow}>
                        <Gamepad2 size={14} color={Colors.blue} />
                        <Text style={styles.boosterGamesHeading}>
                          HỒ SƠ GAME &amp; DỊCH VỤ CUNG CẤP
                        </Text>
                      </View>
                      <Text style={styles.boosterGamesCount}>
                        1/{order.boosterDetail.games.length}
                      </Text>
                    </View>

                    {(() => {
                      const primaryGame =
                        order.boosterDetail.games.find((g) => g.gameCode === order.gameCode) ??
                        order.boosterDetail.games[0];
                      const pMeta = getGameMeta(primaryGame.gameCode);
                      return (
                        <View style={styles.boosterGameBox}>
                          <View style={styles.boosterGameTop}>
                            <View style={styles.boosterGameLeft}>
                              <GameLogo gameCode={primaryGame.gameCode} size={34} />
                              <View style={styles.boosterGameInfo}>
                                <Text style={styles.boosterGameName}>{pMeta.shortName}</Text>
                                <View style={styles.boosterServerRow}>
                                  <Text style={styles.boosterServerLabel}>Server:</Text>
                                  <View style={styles.boosterServerCode}>
                                    <Text style={styles.boosterServerCodeText}>
                                      {primaryGame.servers.join(', ')}
                                    </Text>
                                  </View>
                                </View>
                              </View>
                            </View>
                            <View style={styles.serviceCountPill}>
                              <Text style={styles.serviceCountText}>
                                {primaryGame.services.length} dịch vụ
                              </Text>
                            </View>
                          </View>

                          <Text style={styles.boosterSvcHeading}>CÁC DỊCH VỤ CUNG CẤP</Text>
                          <View style={styles.boosterSvcWrap}>
                            {primaryGame.services.slice(0, 6).map((svc) => (
                              <View key={svc} style={styles.boosterSvcPill}>
                                <View style={styles.svcBlueDot} />
                                <Text style={styles.boosterSvcText}>{svc}</Text>
                              </View>
                            ))}
                          </View>
                        </View>
                      );
                    })()}
                  </View>
                ) : null}
              </View>
            ) : (
              <View style={styles.waitingBoosterBox}>
                <PulseDot color={Colors.amber} size={7} />
                <Text style={styles.waitingBoosterText}>
                  Booster đang tìm kiếm... Đơn hàng đang chờ cao thủ nhận trên sàn.
                </Text>
              </View>
            )}
          </View>
        ) : null}

        {/* ================= 7. CHI TIẾT TÀI CHÍNH & KÝ QUỸ ================= */}
        <View style={styles.sectionBlock}>
          <View style={styles.blockHeader}>
            <View style={styles.blockTitleRow}>
              <DollarSign size={15} color={Colors.textSecondary} />
              <Text style={styles.blockHeading}>CHI TIẾT TÀI CHÍNH &amp; KÝ QUỸ</Text>
            </View>
          </View>

          <View style={styles.innerCard}>
            <View style={styles.kvRow}>
              <Text style={styles.kvLabel}>
                {isBooster ? 'Thu nhập dự kiến (100%):' : 'Tạm tính gói dịch vụ:'}
              </Text>
              <Text style={[styles.kvMono, isBooster ? { color: Colors.emerald } : null]}>
                {formatVnd(isBooster ? order.boosterPayout : order.serviceAmount)}
              </Text>
            </View>

            {order.platformFee > 0 ? (
              <View style={styles.kvRow}>
                <Text style={styles.kvLabel}>Phí nền tảng Admin ({feePercentLabel}):</Text>
                <Text style={styles.kvMono}>{formatVnd(order.platformFee)}</Text>
              </View>
            ) : null}

            {order.discountAmount > 0 ? (
              <View style={styles.kvRow}>
                <Text style={styles.kvLabel}>
                  Giảm giá {order.couponCode ? `(${order.couponCode})` : ''}:
                </Text>
                <Text style={[styles.kvMono, { color: Colors.emerald }]}>
                  -{formatVnd(order.discountAmount)}
                </Text>
              </View>
            ) : null}

            <View style={styles.totalDividerRow}>
              <Text style={styles.totalLabel}>Tổng giá trị đơn hàng:</Text>
              <Text style={styles.totalAmountValue}>{formatVnd(order.totalPrice)}</Text>
            </View>

            <View style={styles.kvRow}>
              <View style={styles.escrowLabelRow}>
                <View
                  style={[
                    styles.escrowDot,
                    { backgroundColor: order.isFullyPaid ? Colors.emerald : Colors.amber },
                  ]}
                />
                <Text style={styles.kvLabel}>
                  {order.isFullyPaid
                    ? 'Đã thanh toán (Escrow):'
                    : `Tiền cọc (${order.depositPercent}%):`}
                </Text>
              </View>
              <Text
                style={[
                  styles.kvMonoBold,
                  { color: order.isFullyPaid ? Colors.emerald : Colors.amber },
                ]}
              >
                {formatVnd(order.depositAmount)}
              </Text>
            </View>

            <View style={styles.settlementRow}>
              <Text style={styles.kvLabel}>
                {order.isFullyPaid ? 'Quyết toán:' : 'Còn phải thanh toán:'}
              </Text>
              {order.isFullyPaid ? (
                <View style={styles.settledBadgeRow}>
                  <CheckCircle2 size={13} color={Colors.emerald} />
                  <Text style={styles.settledText}>Đã thanh toán 100%</Text>
                </View>
              ) : (
                <Text style={[styles.kvMonoBold, { color: Colors.rose }]}>
                  {formatVnd(order.remainingAmount)}
                </Text>
              )}
            </View>
          </View>
        </View>

        {/* ================= 8. LỊCH SỬ GIAO DỊCH ================= */}
        {order.transactions.length > 0 ? (
          <View style={styles.sectionBlock}>
            <View style={styles.blockHeader}>
              <View style={styles.blockTitleRow}>
                <History size={15} color={Colors.textSecondary} />
                <Text style={styles.blockHeading}>LỊCH SỬ GIAO DỊCH</Text>
              </View>
              <View style={styles.txCountPill}>
                <Text style={styles.txCountText}>{order.transactions.length} GD</Text>
              </View>
            </View>

            <View style={styles.txCard}>
              {order.transactions.map((tx, idx) => {
                const isPos = tx.amount > 0;
                return (
                  <View
                    key={tx.id}
                    style={[styles.txRow, idx > 0 ? styles.txRowBorder : null]}
                  >
                    <View
                      style={[
                        styles.txIconBox,
                        isPos ? styles.txIconPos : styles.txIconNeg,
                      ]}
                    >
                      {isPos ? (
                        <ArrowDownLeft size={15} color={Colors.emerald} />
                      ) : (
                        <ArrowUpRight size={15} color={Colors.rose} />
                      )}
                    </View>
                    <View style={styles.txBody}>
                      <Text style={styles.txTitle} numberOfLines={1}>
                        {tx.title}
                      </Text>
                      <Text style={styles.txDate}>
                        {formatDateVi(tx.createdAt)} · {formatTimeVi(tx.createdAt)}
                      </Text>
                    </View>
                    <Text
                      style={[
                        styles.txAmount,
                        { color: isPos ? Colors.emerald : Colors.rose },
                      ]}
                    >
                      {isPos ? '+' : '-'}
                      {formatVnd(Math.abs(tx.amount))}
                    </Text>
                  </View>
                );
              })}
            </View>
          </View>
        ) : null}

        {/* ================= 9. ĐÁNH GIÁ (NẾU ĐÃ ĐÁNH GIÁ) ================= */}
        {order.rating ? (
          <View style={styles.sectionBlock}>
            <View style={styles.blockHeader}>
              <View style={styles.blockTitleRow}>
                <Star size={15} color={Colors.amber} fill={Colors.amber} />
                <Text style={styles.blockHeading}>
                  ĐÁNH GIÁ ({order.rating.stars}/5)
                </Text>
              </View>
            </View>
            <View style={styles.innerCard}>
              <View style={styles.starsRow}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <Star
                    key={n}
                    size={16}
                    color={n <= order.rating!.stars ? Colors.amber : Colors.borderStrong}
                    fill={n <= order.rating!.stars ? Colors.amber : 'transparent'}
                  />
                ))}
              </View>
              {order.rating.comment ? (
                <Text style={styles.ratingComment}>&ldquo;{order.rating.comment}&rdquo;</Text>
              ) : null}
            </View>
          </View>
        ) : null}

        {/* ================= 10. LỊCH SỬ CẬP NHẬT ================= */}
        {order.timeline.length > 0 ? (
          <View style={styles.sectionBlock}>
            <View style={styles.blockHeader}>
              <View style={styles.blockTitleRow}>
                <Flag size={14} color={Colors.textSecondary} />
                <Text style={styles.blockHeading}>
                  LỊCH SỬ CẬP NHẬT ({order.timeline.length})
                </Text>
              </View>
            </View>
            <View style={styles.innerCard}>
              {order.timeline
                .slice()
                .reverse()
                .slice(0, 8)
                .map((entry, idx) => (
                  <View
                    key={`${entry.timestamp}-${idx}`}
                    style={[styles.timelineItem, idx > 0 ? styles.timelineBorder : null]}
                  >
                    <View style={styles.timelineDot} />
                    <View style={styles.timelineBody}>
                      <View style={styles.timelineTop}>
                        <Text style={styles.timelineStatus}>
                          {getOrderStatusMeta(entry.status).label}
                        </Text>
                        <Text style={styles.timelineTime}>
                          {formatTimeVi(entry.timestamp)} · {formatDateVi(entry.timestamp)}
                        </Text>
                      </View>
                      {entry.note ? <Text style={styles.timelineNote}>{entry.note}</Text> : null}
                    </View>
                  </View>
                ))}
            </View>
          </View>
        ) : null}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.md,
    paddingBottom: 92,
  },
  pageInner: {
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
    gap: Spacing.md,
  },
  heroCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 15,
    gap: 12,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  heroTitleCol: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  heroCodeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  heroGameChip: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radius.sm,
    backgroundColor: Colors.bg,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
  },
  heroGameChipText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  orderCodeCaption: {
    fontSize: 9.5,
    fontWeight: '600',
    color: Colors.textMuted,
    letterSpacing: 0.4,
  },
  orderCodeBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: Radius.sm,
    backgroundColor: 'rgba(34, 211, 238, 0.10)',
    borderWidth: 1,
    borderColor: 'rgba(34, 211, 238, 0.25)',
  },
  orderCodeText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: Colors.cyan,
    fontVariant: ['tabular-nums'],
  },
  heroServiceTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.textPrimary,
    letterSpacing: -0.2,
  },
  heroMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 5,
    marginTop: 2,
  },
  heroMetaText: {
    fontSize: 11.5,
    color: Colors.textMuted,
    fontWeight: '500',
  },
  heroMetaSep: {
    fontSize: 11.5,
    color: Colors.textMuted,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  statusPillText: {
    fontSize: 11.5,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  reopenedBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: 'rgba(30, 58, 138, 0.22)',
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: 'rgba(59, 130, 246, 0.35)',
    padding: 12,
  },
  bannerIconTop: {
    marginTop: 2,
  },
  bannerBody: {
    flex: 1,
    gap: 3,
  },
  reopenedTitle: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#93C5FD',
  },
  reopenedDesc: {
    fontSize: 11.5,
    color: Colors.textSecondary,
    lineHeight: 17,
  },
  disputeCard: {
    backgroundColor: Colors.roseBg,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.roseBorder,
    padding: 12,
    gap: 6,
  },
  disputeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  disputeTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FDA4AF',
  },
  disputeReason: {
    fontSize: 12,
    color: Colors.textPrimary,
    lineHeight: 18,
  },
  disputeAdminNote: {
    fontSize: 11.5,
    color: Colors.amber,
    fontWeight: '600',
  },
  heroActions: {
    gap: 8,
    marginTop: 2,
  },
  sectionCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 14,
    gap: 12,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  sectionHeaderLeft: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 7,
  },
  sectionHeading: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textPrimary,
    letterSpacing: 0.3,
  },
  miniGameTag: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: Radius.sm,
    backgroundColor: Colors.bg,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
  },
  miniGameTagText: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  miniRefreshBtn: {
    width: 30,
    height: 30,
    borderRadius: Radius.md,
    backgroundColor: Colors.surfaceElevated,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  innerBox: {
    backgroundColor: '#0B0C10',
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 13,
    gap: 8,
  },
  innerLabel: {
    fontSize: 11.5,
    color: Colors.textMuted,
    fontWeight: '500',
  },
  routeTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  routeRankFrom: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  routeRankTo: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.cyan,
  },
  liveProgressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 2,
  },
  liveProgressPrefix: {
    fontSize: 11.5,
    color: Colors.textSecondary,
  },
  liveProgressBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(16, 185, 129, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.30)',
    borderRadius: Radius.full,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  liveGreenDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.emerald,
  },
  liveProgressText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: Colors.emerald,
  },
  ignBlock: {
    gap: 8,
    paddingTop: 2,
  },
  ignRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  ignLabel: {
    fontSize: 12,
    color: Colors.textMuted,
  },
  ignPill: {
    backgroundColor: '#0B0C10',
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.sm,
    paddingHorizontal: 10,
    paddingVertical: 5,
    flexShrink: 1,
  },
  ignValue: {
    fontSize: 12.5,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  externalLinkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    alignSelf: 'flex-start',
  },
  externalLinkText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#60A5FA',
    textDecorationLine: 'underline',
  },
  sectionBlock: {
    gap: 8,
  },
  blockHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  blockTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  blockHeading: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textSecondary,
    letterSpacing: 0.4,
  },
  editLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  editLinkText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#60A5FA',
  },
  innerCard: {
    backgroundColor: '#0B0C10',
    borderRadius: Radius.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 14,
    gap: 11,
  },
  accountField: {
    gap: 5,
  },
  fieldMutedLabel: {
    fontSize: 11.5,
    color: Colors.textMuted,
    fontWeight: '500',
  },
  accountUsername: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.cyan,
  },
  passwordRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  accountPassword: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.textPrimary,
    letterSpacing: 1,
  },
  eyeIconBtn: {
    width: 28,
    height: 28,
    borderRadius: Radius.sm,
    backgroundColor: Colors.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  accountTwoCol: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  accountHalfCol: {
    flex: 1,
    minWidth: 0,
    gap: 5,
  },
  queueValue: {
    fontSize: 13.5,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  noteBox: {
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    gap: 4,
  },
  noteText: {
    fontSize: 12,
    color: Colors.textSecondary,
    lineHeight: 18,
  },
  kvRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  kvLabel: {
    fontSize: 12.5,
    color: Colors.textMuted,
    fontWeight: '500',
    flexShrink: 1,
  },
  kvValueBold: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textPrimary,
    textAlign: 'right',
    flexShrink: 1,
  },
  kvTargetInline: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    justifyContent: 'flex-end',
    gap: 5,
    flexShrink: 1,
  },
  kvValueBlue: {
    fontSize: 13,
    fontWeight: '700',
    color: '#60A5FA',
  },
  serviceDividerBlock: {
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    gap: 8,
  },
  pillsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  pillsWrapRight: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  champPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.full,
    backgroundColor: Colors.amberBg,
    borderWidth: 1,
    borderColor: Colors.amberBorder,
  },
  champPillText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#FDE68A',
  },
  addonChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.full,
    backgroundColor: Colors.surfaceElevated,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
  },
  addonChipText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  slaCard: {
    marginTop: 4,
    backgroundColor: 'rgba(30, 58, 138, 0.20)',
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: 'rgba(59, 130, 246, 0.35)',
    padding: 12,
    gap: 9,
  },
  slaHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  slaTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  slaTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#60A5FA',
  },
  slaTzPill: {
    backgroundColor: 'rgba(59, 130, 246, 0.2)',
    borderWidth: 1,
    borderColor: 'rgba(59, 130, 246, 0.4)',
    borderRadius: Radius.full,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  slaTzText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#93C5FD',
  },
  slaGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  slaBox: {
    flex: 1,
    backgroundColor: 'rgba(9, 9, 11, 0.72)',
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 9,
    gap: 3,
  },
  slaBoxLabel: {
    fontSize: 10.5,
    color: Colors.textMuted,
  },
  slaBoxVal: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textPrimary,
    fontVariant: ['tabular-nums'],
  },
  slaCommitText: {
    fontSize: 11,
    color: Colors.textSecondary,
    lineHeight: 16,
  },
  slaCommitBold: {
    color: Colors.emerald,
    fontWeight: '700',
  },
  rankProgressCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 16,
    gap: 16,
  },
  rankProgTop: {
    gap: 10,
  },
  rankProgTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  rankProgTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  wlRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  wlPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  wlWin: {
    backgroundColor: Colors.emeraldBg,
    borderColor: Colors.emeraldBorder,
  },
  wlLoss: {
    backgroundColor: Colors.roseBg,
    borderColor: Colors.roseBorder,
  },
  wlRate: {
    backgroundColor: Colors.blueBg,
    borderColor: Colors.blueBorder,
  },
  wlText: {
    fontSize: 11,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  emblemStage: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingVertical: 4,
  },
  emblemCol: {
    width: 104,
    alignItems: 'center',
    gap: 4,
  },
  emblemHint: {
    fontSize: 9.5,
    fontWeight: '700',
    color: Colors.textMuted,
    letterSpacing: 0.6,
    marginTop: 4,
  },
  emblemRankName: {
    fontSize: 13.5,
    fontWeight: '800',
    color: Colors.textPrimary,
    textAlign: 'center',
  },
  emblemTargetName: {
    color: Colors.amber,
  },
  emblemSub: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#60A5FA',
  },
  emblemTrackCol: {
    flex: 1,
    alignItems: 'center',
    gap: 7,
  },
  emblemTrackBg: {
    width: '100%',
    height: 5,
    borderRadius: Radius.full,
    backgroundColor: Colors.surfaceElevated,
    overflow: 'hidden',
  },
  emblemTrackAnimatedWrap: {
    height: '100%',
    borderRadius: Radius.full,
    overflow: 'hidden',
  },
  emblemTrackFill: {
    width: '100%',
    height: '100%',
    borderRadius: Radius.full,
  },
  emblemPercentText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: Colors.textMuted,
    fontVariant: ['tabular-nums'],
  },
  boosterTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  boosterAvatarWrap: {
    position: 'relative',
  },
  boosterOnlineDot: {
    position: 'absolute',
    right: -1,
    bottom: -1,
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: '#0B0C10',
  },
  boosterIdentity: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  boosterDisplayName: {
    fontSize: 15.5,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  boosterHandleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 7,
  },
  boosterHandle: {
    fontSize: 12,
    color: Colors.textMuted,
  },
  readyBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  readyBadgeOn: {
    backgroundColor: Colors.emeraldBg,
    borderColor: Colors.emeraldBorder,
  },
  readyBadgeOff: {
    backgroundColor: Colors.surfaceElevated,
    borderColor: Colors.border,
  },
  readyBadgeText: {
    fontSize: 10.5,
    fontWeight: '700',
  },
  boosterStatsStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 7,
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 9,
  },
  ratingPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.amberBg,
    borderWidth: 1,
    borderColor: Colors.amberBorder,
    borderRadius: Radius.sm,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  ratingPillText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: Colors.amber,
  },
  doneOrdersPill: {
    backgroundColor: '#0B0C10',
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.sm,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  doneOrdersText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  ignChip: {
    backgroundColor: Colors.cyanBg,
    borderWidth: 1,
    borderColor: Colors.cyanBorder,
    borderRadius: Radius.sm,
    paddingHorizontal: 8,
    paddingVertical: 3,
    maxWidth: '100%',
  },
  ignChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.cyan,
  },
  boosterGamesSection: {
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    gap: 9,
  },
  boosterGamesHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  boosterGamesHeading: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textSecondary,
    letterSpacing: 0.3,
  },
  boosterGamesCount: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textMuted,
  },
  boosterGameBox: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 12,
    gap: 10,
  },
  boosterGameTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  boosterGameLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    minWidth: 0,
  },
  boosterGameInfo: {
    flex: 1,
    minWidth: 0,
    gap: 3,
  },
  boosterGameName: {
    fontSize: 13.5,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  boosterServerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  boosterServerLabel: {
    fontSize: 11,
    color: Colors.textMuted,
  },
  boosterServerCode: {
    backgroundColor: '#0B0C10',
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 5,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  boosterServerCodeText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  serviceCountPill: {
    backgroundColor: Colors.blueBg,
    borderWidth: 1,
    borderColor: Colors.blueBorder,
    borderRadius: Radius.md,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  serviceCountText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#60A5FA',
  },
  boosterSvcHeading: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.textMuted,
    letterSpacing: 0.5,
  },
  boosterSvcWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  boosterSvcPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#0B0C10',
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.full,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  svcBlueDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.blue,
  },
  boosterSvcText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  waitingBoosterBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    backgroundColor: Colors.amberBg,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.amberBorder,
    padding: 13,
  },
  waitingAmberDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.amber,
  },
  waitingBoosterText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: '#FDE68A',
    lineHeight: 17,
  },
  kvMono: {
    fontSize: 12.5,
    fontWeight: '700',
    color: Colors.textPrimary,
    fontVariant: ['tabular-nums'],
  },
  kvMonoBold: {
    fontSize: 13,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  totalDividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 9,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    gap: 8,
  },
  totalLabel: {
    fontSize: 13.5,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  totalAmountValue: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.white,
    fontVariant: ['tabular-nums'],
  },
  escrowLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 1,
  },
  escrowDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  settlementRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 9,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    gap: 8,
  },
  settledBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  settledText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: Colors.emerald,
  },
  txCountPill: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.full,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  txCountText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  txCard: {
    backgroundColor: '#0B0C10',
    borderRadius: Radius.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
  },
  txRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 13,
    paddingVertical: 11,
  },
  txRowBorder: {
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  txIconBox: {
    width: 34,
    height: 34,
    borderRadius: Radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  txIconPos: {
    backgroundColor: Colors.emeraldBg,
    borderColor: Colors.emeraldBorder,
  },
  txIconNeg: {
    backgroundColor: Colors.roseBg,
    borderColor: Colors.roseBorder,
  },
  txBody: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  txTitle: {
    fontSize: 12.5,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  txDate: {
    fontSize: 11,
    color: Colors.textMuted,
  },
  txAmount: {
    fontSize: 13,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  starsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  ratingComment: {
    fontSize: 13,
    color: Colors.textSecondary,
    lineHeight: 19,
  },
  timelineItem: {
    flexDirection: 'row',
    gap: 10,
    paddingVertical: 8,
  },
  timelineBorder: {
    borderTopWidth: 1,
    borderTopColor: Colors.border,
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
    gap: 3,
  },
  timelineTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  timelineStatus: {
    fontSize: 12.5,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  timelineTime: {
    fontSize: 10.5,
    color: Colors.textMuted,
  },
  timelineNote: {
    fontSize: 11.5,
    color: Colors.textSecondary,
    lineHeight: 17,
  },
  rowBtns: {
    flexDirection: 'row',
    gap: 8,
  },
  flexBtn: {
    flex: 1,
  },
  btnPrimary: {
    height: 44,
    borderRadius: Radius.md,
    backgroundColor: Colors.blue,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  btnEmerald: {
    height: 44,
    borderRadius: Radius.md,
    backgroundColor: Colors.emerald,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  btnAmber: {
    height: 44,
    borderRadius: Radius.md,
    backgroundColor: Colors.amber,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  btnRose: {
    height: 44,
    borderRadius: Radius.md,
    backgroundColor: Colors.rose,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  btnCyanOutline: {
    height: 44,
    borderRadius: Radius.md,
    backgroundColor: Colors.cyanBg,
    borderWidth: 1,
    borderColor: Colors.cyanBorder,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  btnAmberOutline: {
    height: 44,
    borderRadius: Radius.md,
    backgroundColor: Colors.amberBg,
    borderWidth: 1,
    borderColor: Colors.amberBorder,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  btnRoseOutline: {
    height: 44,
    borderRadius: Radius.md,
    backgroundColor: 'rgba(127, 29, 29, 0.22)',
    borderWidth: 1,
    borderColor: 'rgba(244, 63, 94, 0.30)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  btnText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.white,
  },
  btnDarkText: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.bg,
  },
  btnCyanText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: Colors.cyan,
  },
  btnAmberText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: Colors.amber,
  },
  btnRoseText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FDA4AF',
  },
  adminActionGroup: {
    gap: 6,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  adminActionTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.purple,
  },
  pressed: {
    opacity: 0.78,
  },
});
