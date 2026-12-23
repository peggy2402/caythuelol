import React, { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ArrowLeft,
  MessageSquare,
  RefreshCw,
  Send,
  X,
} from 'lucide-react-native';

import { toErrorMessage } from '@/core/errors';
import { Colors, Radius, Spacing } from '@/design-system';
import { useAuthStore } from '@/features/authentication';
import { orderService, useOrdersStore, type OrderMatchItem } from '@/features/orders';
import { useWalletStore } from '@/features/wallet';
import { AnimatedPanel } from '@/shared/components/ui/AnimatedPanel';
import { AnimatedPressable } from '@/shared/components/ui/AnimatedPressable';
import { ConfirmModal } from '@/shared/components/ui/ConfirmModal';
import { FadeSlideIn } from '@/shared/components/ui/FadeSlideIn';
import { GameLogo } from '@/shared/components/ui/GameLogo';
import { PulseDot } from '@/shared/components/ui/PulseDot';
import { getGameMeta, getOrderStatusMeta } from '@/shared/constants/games';
import { MessageBubble } from '../components/MessageBubble';
import {
  AddMatchModal,
  DisputeModal,
  HandoverModal,
  RateOrderModal,
  RejectDirectModal,
  UpdateAccountModal,
  UpdateProgressModal,
} from '../components/OrderActionModals';
import { OrderMatchesTab } from '../components/OrderMatchesTab';
import { OrderProgressTab } from '../components/OrderProgressTab';
import { useOrderChat } from '../hooks/useOrderChat';
import type { ChatMessageItem } from '../types/chat.types';

type OrderWorkspaceTab = 'progress' | 'matches';

interface PendingConfirmState {
  title: string;
  description: string;
  confirmLabel: string;
  tone: 'danger' | 'warning' | 'primary';
  action: () => Promise<{ message: string }>;
}

export function OrderDetailScreen() {
  const router = useRouter();
  const { id, tab } = useLocalSearchParams<{ id: string; tab?: string }>();
  const user = useAuthStore((s) => s.user);
  const userRole = user?.role;
  const refreshProfile = useAuthStore((s) => s.refreshProfile);
  const refreshOrders = useOrdersStore((s) => s.refreshOrders);
  const refreshWallet = useWalletStore((s) => s.refreshWallet);

  const { order, messages, loading, refreshing, sending, sendMessage, reload } =
    useOrderChat(id, user?.id);

  const [activeTab, setActiveTab] = useState<OrderWorkspaceTab>(
    tab === 'matches' ? 'matches' : 'progress'
  );
  const [chatModalOpen, setChatModalOpen] = useState(tab === 'chat');
  const [draft, setDraft] = useState('');
  const [busyAction, setBusyAction] = useState(false);
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'error'; text: string } | null>(
    null
  );
  const [confirmState, setConfirmState] = useState<PendingConfirmState | null>(null);

  const [addMatchOpen, setAddMatchOpen] = useState(false);
  const [progressModalOpen, setProgressModalOpen] = useState(false);
  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [disputeModalOpen, setDisputeModalOpen] = useState(false);
  const [handoverModalOpen, setHandoverModalOpen] = useState(false);
  const [rateModalOpen, setRateModalOpen] = useState(false);
  const [rejectDirectOpen, setRejectDirectOpen] = useState(false);

  const listRef = useRef<FlatList<ChatMessageItem>>(null);

  const runOrderMutation = useCallback(
    async (task: () => Promise<{ message: string }>) => {
      setBusyAction(true);
      setFeedback(null);
      try {
        const res = await task();
        setFeedback({ tone: 'success', text: res.message });
        await Promise.allSettled([
          reload(),
          refreshOrders(userRole),
          refreshProfile(),
          refreshWallet(),
        ]);
        return true;
      } catch (err) {
        setFeedback({
          tone: 'error',
          text: toErrorMessage(err, 'Không thể thực hiện thao tác lúc này.'),
        });
        return false;
      } finally {
        setBusyAction(false);
      }
    },
    [reload, refreshOrders, refreshProfile, refreshWallet, userRole]
  );

  const handleConfirmSubmit = useCallback(async () => {
    if (!confirmState) return;
    const actionFn = confirmState.action;
    setConfirmState(null);
    await runOrderMutation(actionFn);
  }, [confirmState, runOrderMutation]);

  const handleSend = useCallback(async () => {
    const trimmed = draft.trim();
    if (!trimmed || sending) return;

    setDraft('');
    const ok = await sendMessage(trimmed);
    if (ok) {
      setTimeout(() => {
        listRef.current?.scrollToEnd({ animated: true });
      }, 100);
    } else {
      setDraft(trimmed);
    }
  }, [draft, sending, sendMessage]);

  const renderMessage = useCallback(
    ({ item }: { item: ChatMessageItem }) => (
      <MessageBubble item={item} isMine={item.senderId === user?.id} />
    ),
    [user?.id]
  );

  const game = getGameMeta(order?.gameCode);
  const statusMeta = getOrderStatusMeta(order?.status);
  const orderId = order?.id || id || '';

  const isAdmin = user?.role === 'ADMIN' || user?.role === 'STAFF';
  const isAssignedBooster =
    user?.role === 'BOOSTER' &&
    Boolean(order?.boosterId && user?.id && order.boosterId === user.id);
  const canManageMatches =
    (isAssignedBooster || isAdmin) &&
    ['IN_PROGRESS', 'APPROVED'].includes((order?.status || '').toUpperCase());

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      {/* Top Bar */}
      <View style={styles.topBar}>
        <AnimatedPressable
          onPress={() => router.back()}
          hitSlop={10}
          scaleTo={0.92}
          haptic
          style={styles.backBtn}
        >
          <ArrowLeft size={20} color={Colors.textPrimary} />
        </AnimatedPressable>

        <GameLogo gameCode={order?.gameCode} size={32} />

        <View style={styles.topTitleWrap}>
          <Text style={styles.topTitle} numberOfLines={1}>
            Đơn #
            {order?.orderCode ||
              String(id || '')
                .slice(-6)
                .toUpperCase()}
          </Text>
          <Text style={styles.topSubtitle} numberOfLines={1}>
            {game.shortName} · {statusMeta.label}
          </Text>
        </View>

        <AnimatedPressable
          onPress={() => void reload()}
          hitSlop={10}
          scaleTo={0.92}
          haptic
          style={styles.backBtn}
        >
          <RefreshCw size={16} color={Colors.cyan} />
        </AnimatedPressable>
      </View>

      {/* Workspace Tabs (2 Tabs chuẩn Web Mobile: Thông tin đơn hàng | Tiến độ & Trận đấu) */}
      <View style={styles.tabBar}>
        <Pressable
          onPress={() => setActiveTab('progress')}
          style={[styles.tabBtn, activeTab === 'progress' ? styles.tabBtnActive : null]}
        >
          <Text
            style={[styles.tabText, activeTab === 'progress' ? styles.tabTextActive : null]}
            numberOfLines={1}
          >
            Thông tin đơn hàng
          </Text>
        </Pressable>

        <Pressable
          onPress={() => setActiveTab('matches')}
          style={[styles.tabBtn, activeTab === 'matches' ? styles.tabBtnActive : null]}
        >
          <Text
            style={[styles.tabText, activeTab === 'matches' ? styles.tabTextActive : null]}
            numberOfLines={1}
          >
            Tiến độ &amp; Trận đấu ({order?.matchHistory.length ?? 0})
          </Text>
        </Pressable>
      </View>

      {/* Inline Feedback Banner */}
      {feedback ? (
        <Pressable
          onPress={() => setFeedback(null)}
          style={[
            styles.feedbackBanner,
            feedback.tone === 'success' ? styles.feedbackSuccess : styles.feedbackError,
          ]}
        >
          <Text
            style={[
              styles.feedbackText,
              feedback.tone === 'success'
                ? styles.feedbackTextSuccess
                : styles.feedbackTextError,
            ]}
          >
            {feedback.text}
          </Text>
        </Pressable>
      ) : null}

      {loading ? (
        <View style={styles.loaderBox}>
          <ActivityIndicator size="large" color={Colors.cyan} />
        </View>
      ) : activeTab === 'progress' && order ? (
        <FadeSlideIn key="tab-progress" style={styles.flex}>
          <OrderProgressTab
          order={order}
          currentUserId={user?.id}
          userRole={user?.role}
          refreshing={refreshing}
          busyAction={busyAction}
          onRefresh={() => void reload()}
          onApproveDirect={() =>
            setConfirmState({
              title: `Nhận đơn chỉ định #${order.orderCode}?`,
              description:
                'Sau khi nhận đơn, bạn có thể xem thông tin tài khoản game và tiến hành cày ngay.',
              confirmLabel: 'Xác nhận nhận đơn',
              tone: 'primary',
              action: () => orderService.respondDirectOrder(orderId, 'approve'),
            })
          }
          onRejectDirect={() => setRejectDirectOpen(true)}
          onStartOrder={() =>
            setConfirmState({
              title: 'Bắt đầu cày đơn hàng này?',
              description:
                'Hệ thống sẽ chuyển trạng thái đơn sang ĐANG THỰC HIỆN và thông báo tức thì cho khách hàng.',
              confirmLabel: 'Bắt đầu ngay',
              tone: 'primary',
              action: () => orderService.updateOrderStatus(orderId, 'IN_PROGRESS'),
            })
          }
          onOpenUpdateProgress={() => setProgressModalOpen(true)}
          onCompleteOrder={() =>
            setConfirmState({
              title: `Báo cáo hoàn thành #${order.orderCode}?`,
              description:
                'Xác nhận bạn đã cày đạt mục tiêu cam kết. Hệ thống sẽ thông báo cho khách hàng đối soát.',
              confirmLabel: 'Hoàn thành đơn',
              tone: 'primary',
              action: () =>
                orderService.completeOrder(orderId, {
                  actualRank: order.currentRank || order.targetRank || undefined,
                  actualLP: order.currentLp,
                }),
            })
          }
          onOpenHandover={() => setHandoverModalOpen(true)}
          onOpenUpdateAccount={() => setAccountModalOpen(true)}
          onCancelOrder={() =>
            setConfirmState({
              title: `Hủy đơn hàng #${order.orderCode}?`,
              description:
                'Đơn hàng chưa bắt đầu cày sẽ được hủy và hoàn lại 100% số tiền đã thanh toán vào ví LeoRank.',
              confirmLabel: 'Xác nhận hủy đơn',
              tone: 'danger',
              action: () => orderService.cancelOrder(orderId, 'Khách hủy đơn trên ứng dụng mobile'),
            })
          }
          onPayRemaining={() =>
            setConfirmState({
              title: 'Thanh toán phần còn lại?',
              description: `Hệ thống sẽ trích phần còn lại từ ví khả dụng để tất toán đơn hàng #${order.orderCode}.`,
              confirmLabel: 'Thanh toán ngay',
              tone: 'primary',
              action: () => orderService.payRemaining(orderId),
            })
          }
          onOpenDispute={() => setDisputeModalOpen(true)}
          onWithdrawDispute={() =>
            setConfirmState({
              title: 'Rút khiếu nại đơn hàng?',
              description:
                'Đơn hàng sẽ quay lại trạng thái hoạt động bình thường để tiếp tục xử lý.',
              confirmLabel: 'Rút khiếu nại',
              tone: 'warning',
              action: () => orderService.withdrawDispute(orderId),
            })
          }
          onOpenRate={() => setRateModalOpen(true)}
          onAdminSettle={() =>
            setConfirmState({
              title: `Admin tất toán đơn #${order.orderCode}?`,
              description:
                'Giải ngân tiền công cho Booster và chuyển trạng thái đơn sang hoàn tất.',
              confirmLabel: 'Tất toán ngay',
              tone: 'primary',
              action: () => orderService.adminSettleOrder(orderId),
            })
          }
          onAdminRefund={() =>
            setConfirmState({
              title: `Admin hoàn tiền đơn #${order.orderCode}?`,
              description:
                'Hoàn trả tiền đã cọc/thanh toán về ví Khách hàng và đóng đơn hàng.',
              confirmLabel: 'Hoàn tiền ngay',
              tone: 'danger',
              action: () => orderService.adminRefundOrder(orderId),
            })
          }
          onAdminResolveDispute={(decision) =>
            setConfirmState({
              title:
                decision === 'REFUND_CUSTOMER'
                  ? 'Phán quyết: Hoàn tiền Khách?'
                  : decision === 'PAY_BOOSTER'
                    ? 'Phán quyết: Trả công Booster?'
                    : 'Mở lại đơn tiếp tục cày?',
              description: `Áp dụng quyết định xử lý khiếu nại cho đơn #${order.orderCode}.`,
              confirmLabel: 'Xác nhận phán quyết',
              tone: decision === 'REFUND_CUSTOMER' ? 'danger' : 'primary',
              action: () => orderService.adminResolveDispute(orderId, decision),
            })
          }
        />
        </FadeSlideIn>
      ) : activeTab === 'matches' && order ? (
        <FadeSlideIn key="tab-matches" style={styles.flex}>
          <OrderMatchesTab
          order={order}
          canManageMatches={canManageMatches}
          refreshing={refreshing}
          onRefresh={() => void reload()}
          onOpenAddMatch={() => setAddMatchOpen(true)}
          onRequestDeleteMatch={(match: OrderMatchItem) =>
            setConfirmState({
              title: 'Xóa trận đấu khỏi tiến độ?',
              description: `Xóa bản ghi ${game.characterTerm} ${match.champion} (${match.result}) khỏi lịch sử đơn #${order.orderCode}?`,
              confirmLabel: 'Xóa trận này',
              tone: 'danger',
              action: () => orderService.deleteOrderMatch(orderId, match.id),
            })
          }
        />
        </FadeSlideIn>
      ) : null}

      {/* Floating Blue Chat FAB (đồng bộ Web Mobile — mở popup Chat realtime mượt mà) */}
      <AnimatedPressable
        onPress={() => setChatModalOpen(true)}
        accessibilityLabel="Mở khung chat đơn hàng"
        scaleTo={0.9}
        haptic
        style={styles.chatFab}
      >
        <MessageSquare size={22} color={Colors.white} />
        {messages.length > 0 ? (
          <View style={styles.chatFabBadge}>
            <Text style={styles.chatFabBadgeText}>
              {messages.length > 99 ? '99+' : String(messages.length)}
            </Text>
          </View>
        ) : null}
      </AnimatedPressable>

      {/* Realtime Order Chat Bottom Sheet (trượt mượt từ cạnh dưới + backdrop fade + ESC) */}
      <AnimatedPanel
        visible={chatModalOpen}
        variant="sheet"
        onClose={() => setChatModalOpen(false)}
        contentStyle={styles.chatModalSheet}
      >
        <View style={styles.sheetHandleWrap}>
          <View style={styles.sheetHandle} />
        </View>
        <View style={styles.chatModalHeader}>
          <View style={styles.chatModalHeaderLeft}>
            <View style={styles.chatModalIcon}>
              <MessageSquare size={16} color={Colors.cyan} />
            </View>
            <View style={styles.chatModalTitleCol}>
              <View style={styles.chatModalTitleRow}>
                <Text style={styles.chatModalTitle} numberOfLines={1}>
                  Chat đơn #
                  {order?.orderCode ||
                    String(id || '')
                      .slice(-6)
                      .toUpperCase()}
                </Text>
                <PulseDot color={Colors.emerald} size={6} />
              </View>
              <Text style={styles.chatModalSub} numberOfLines={1}>
                Trao đổi trực tiếp thời gian thực ({messages.length} tin nhắn)
              </Text>
            </View>
          </View>
          <AnimatedPressable
            onPress={() => setChatModalOpen(false)}
            hitSlop={10}
            scaleTo={0.9}
            haptic
            accessibilityLabel="Đóng khung chat"
            style={styles.chatModalCloseBtn}
          >
            <X size={18} color={Colors.textSecondary} />
          </AnimatedPressable>
        </View>

        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(item) => item.id}
          renderItem={renderMessage}
          contentContainerStyle={styles.chatContent}
          onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: false })}
          ListEmptyComponent={
            <View style={styles.emptyChat}>
              <Text style={styles.emptyChatText}>
                Bắt đầu trao đổi trực tiếp về đơn hàng này tại đây.
              </Text>
            </View>
          }
        />

        <View style={styles.composer}>
          <TextInput
            value={draft}
            onChangeText={setDraft}
            placeholder="Nhắn tin trao đổi đơn hàng..."
            placeholderTextColor={Colors.textMuted}
            multiline
            maxLength={1000}
            style={styles.composerInput}
          />
          <AnimatedPressable
            disabled={sending || !draft.trim()}
            onPress={() => void handleSend()}
            scaleTo={0.92}
            haptic
            style={[
              styles.sendBtn,
              !draft.trim() || sending ? styles.sendBtnDisabled : null,
            ]}
          >
            {sending ? (
              <ActivityIndicator size="small" color={Colors.white} />
            ) : (
              <Send size={17} color={Colors.white} />
            )}
          </AnimatedPressable>
        </View>
      </AnimatedPanel>

      {/* Custom Confirmation Modal */}
      <ConfirmModal
        visible={Boolean(confirmState)}
        title={confirmState?.title ?? ''}
        description={confirmState?.description ?? ''}
        confirmLabel={confirmState?.confirmLabel ?? 'Xác nhận'}
        tone={confirmState?.tone ?? 'primary'}
        loading={busyAction}
        onClose={() => setConfirmState(null)}
        onConfirm={() => void handleConfirmSubmit()}
      />

      {/* Action Form Modals */}
      <AddMatchModal
        visible={addMatchOpen}
        game={game}
        loading={busyAction}
        onClose={() => setAddMatchOpen(false)}
        onSubmit={async (payload) => {
          const ok = await runOrderMutation(() =>
            orderService.addOrderMatch(orderId, payload)
          );
          if (ok) setAddMatchOpen(false);
        }}
      />

      {order ? (
        <>
          <UpdateProgressModal
            visible={progressModalOpen}
            game={game}
            initialRank={order.currentRank || ''}
            initialLp={order.currentLp}
            initialNote={order.note || ''}
            loading={busyAction}
            onClose={() => setProgressModalOpen(false)}
            onSubmit={async (payload) => {
              const ok = await runOrderMutation(() =>
                orderService.updateOrderDetails(orderId, payload)
              );
              if (ok) setProgressModalOpen(false);
            }}
          />

          <UpdateAccountModal
            visible={accountModalOpen}
            initialUsername={order.accountInfo?.username || ''}
            initialPassword={order.accountInfo?.password || ''}
            initialServer={order.server || 'VN'}
            initialIngame={order.ingameName || ''}
            loading={busyAction}
            onClose={() => setAccountModalOpen(false)}
            onSubmit={async (payload) => {
              const ok = await runOrderMutation(() =>
                orderService.updateOrderAccount(orderId, payload)
              );
              if (ok) setAccountModalOpen(false);
            }}
          />

          <RateOrderModal
            visible={rateModalOpen}
            boosterName={order.boosterName || 'Booster'}
            loading={busyAction}
            onClose={() => setRateModalOpen(false)}
            onSubmit={async (stars, comment) => {
              const ok = await runOrderMutation(() =>
                orderService.rateOrder(orderId, stars, comment)
              );
              if (ok) setRateModalOpen(false);
            }}
          />
        </>
      ) : null}

      <DisputeModal
        visible={disputeModalOpen}
        loading={busyAction}
        onClose={() => setDisputeModalOpen(false)}
        onSubmit={async (reason, category) => {
          const ok = await runOrderMutation(() =>
            orderService.createDispute(orderId, reason, category)
          );
          if (ok) setDisputeModalOpen(false);
        }}
      />

      <HandoverModal
        visible={handoverModalOpen}
        loading={busyAction}
        onClose={() => setHandoverModalOpen(false)}
        onSubmit={async (reason, currentProgress) => {
          const ok = await runOrderMutation(() =>
            orderService.handoverOrder(orderId, reason, currentProgress)
          );
          if (ok) setHandoverModalOpen(false);
        }}
      />

      <RejectDirectModal
        visible={rejectDirectOpen}
        loading={busyAction}
        onClose={() => setRejectDirectOpen(false)}
        onSubmit={async (reason) => {
          const ok = await runOrderMutation(() =>
            orderService.respondDirectOrder(orderId, 'reject', reason)
          );
          if (ok) setRejectDirectOpen(false);
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.bg,
  },
  flex: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    backgroundColor: Colors.surface,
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
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  topSubtitle: {
    fontSize: 11,
    color: Colors.cyan,
    fontWeight: '700',
    marginTop: 1,
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  tabBtn: {
    flex: 1,
    height: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
    paddingHorizontal: 6,
  },
  tabBtnActive: {
    borderBottomColor: Colors.blue,
  },
  tabText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: Colors.textMuted,
  },
  tabTextActive: {
    color: Colors.textPrimary,
    fontWeight: '700',
  },
  chatFab: {
    position: 'absolute',
    right: 18,
    bottom: 22,
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: Colors.blue,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(147, 197, 253, 0.4)',
    shadowColor: '#2563EB',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.45,
    shadowRadius: 12,
    elevation: 8,
  },
  chatFabBadge: {
    position: 'absolute',
    top: -3,
    right: -3,
    minWidth: 19,
    height: 19,
    borderRadius: 10,
    backgroundColor: Colors.cyan,
    borderWidth: 2,
    borderColor: Colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  chatFabBadgeText: {
    fontSize: 9.5,
    fontWeight: '800',
    color: Colors.bg,
  },
  chatModalSheet: {
    height: '82%',
    maxHeight: 680,
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
    backgroundColor: Colors.bg,
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    borderWidth: 1,
    borderBottomWidth: 0,
    borderColor: Colors.borderStrong,
    overflow: 'hidden',
  },
  sheetHandleWrap: {
    alignItems: 'center',
    paddingTop: 8,
    paddingBottom: 2,
    backgroundColor: Colors.surface,
  },
  sheetHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.borderStrong,
  },
  chatModalTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  chatModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  chatModalHeaderLeft: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  chatModalIcon: {
    width: 34,
    height: 34,
    borderRadius: Radius.md,
    backgroundColor: Colors.cyanBg,
    borderWidth: 1,
    borderColor: Colors.cyanBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chatModalTitleCol: {
    flex: 1,
    minWidth: 0,
  },
  chatModalTitle: {
    fontSize: 14.5,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  chatModalSub: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 1,
  },
  chatModalCloseBtn: {
    width: 34,
    height: 34,
    borderRadius: Radius.md,
    backgroundColor: Colors.bg,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  feedbackBanner: {
    marginHorizontal: Spacing.lg,
    marginTop: Spacing.sm,
    padding: Spacing.sm,
    borderRadius: Radius.md,
    borderWidth: 1,
  },
  feedbackSuccess: {
    backgroundColor: Colors.emeraldBg,
    borderColor: Colors.emeraldBorder,
  },
  feedbackError: {
    backgroundColor: Colors.roseBg,
    borderColor: Colors.roseBorder,
  },
  feedbackText: {
    fontSize: 12,
    fontWeight: '700',
  },
  feedbackTextSuccess: {
    color: '#6EE7B7',
  },
  feedbackTextError: {
    color: '#FDA4AF',
  },
  loaderBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chatContent: {
    padding: Spacing.lg,
    flexGrow: 1,
  },
  emptyChat: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
  },
  emptyChatText: {
    fontSize: 12,
    color: Colors.textMuted,
    textAlign: 'center',
  },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  composerInput: {
    flex: 1,
    minHeight: 42,
    maxHeight: 110,
    borderRadius: Radius.lg,
    backgroundColor: Colors.bg,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    paddingHorizontal: 14,
    paddingVertical: 10,
    color: Colors.textPrimary,
    fontSize: 15,
  },
  sendBtn: {
    width: 42,
    height: 42,
    borderRadius: Radius.full,
    backgroundColor: Colors.blue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendBtnDisabled: {
    opacity: 0.45,
  },
  pressed: {
    opacity: 0.85,
  },
});

