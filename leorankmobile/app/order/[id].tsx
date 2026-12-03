import React, { memo, useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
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
  ArrowRight,
  Gamepad2,
  Send,
  Server,
  User,
} from 'lucide-react-native';

import {
  formatServiceLabel,
  getGameMeta,
  getOrderStatusMeta,
} from '@/constants/games';
import { mobileApi } from '@/services/api';
import { connectLeoRankSocket } from '@/services/socket';
import { useAuthStore } from '@/stores/useAuthStore';
import { Colors, formatTimeVi, formatVnd, Radius, Spacing } from '@/theme/tokens';
import type { ChatMessageItem, MobileOrder } from '@/types/models';

const MessageBubble = memo(function MessageBubble({
  item,
  isMine,
}: {
  item: ChatMessageItem;
  isMine: boolean;
}) {
  if (item.type === 'SYSTEM') {
    return (
      <View style={styles.systemBubble}>
        <Text style={styles.systemText}>{item.content}</Text>
      </View>
    );
  }

  return (
    <View style={[styles.msgRow, isMine ? styles.msgRowMine : styles.msgRowOther]}>
      <View
        style={[
          styles.bubble,
          isMine ? styles.bubbleMine : styles.bubbleOther,
        ]}
      >
        {!isMine ? (
          <Text style={styles.senderName}>{item.senderName}</Text>
        ) : null}
        <Text style={styles.msgContent}>{item.content}</Text>
        <Text style={styles.msgTime}>{formatTimeVi(item.createdAt)}</Text>
      </View>
    </View>
  );
});

export default function OrderDetailChatScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const user = useAuthStore((s) => s.user);

  const [order, setOrder] = useState<MobileOrder | null>(null);
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);

  const listRef = useRef<FlatList<ChatMessageItem>>(null);

  const loadOrderAndMessages = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [orderData, msgList] = await Promise.all([
        mobileApi.getOrderDetail(id),
        mobileApi.listOrderMessages(id),
      ]);
      setOrder(orderData);
      setMessages(msgList);
      void mobileApi.markOrderMessagesRead(id).catch(() => undefined);
    } catch {
      // Handled safely via empty fallback
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadOrderAndMessages();
  }, [loadOrderAndMessages]);

  // Realtime Socket.IO subscription for order chat
  useEffect(() => {
    if (!id) return;
    let mounted = true;
    let activeSocket: Awaited<ReturnType<typeof connectLeoRankSocket>> = null;

    const handleIncoming = (raw: any) => {
      if (!mounted) return;
      const incomingId = String(raw?._id || raw?.id || '');
      const sender = raw?.senderId || raw?.sender || {};
      const nextMsg: ChatMessageItem = {
        id: incomingId || `${Date.now()}`,
        orderId: String(raw?.orderId || id),
        senderId:
          typeof sender === 'string'
            ? sender
            : String(sender?._id || sender?.id || ''),
        senderName:
          typeof sender === 'object' && sender?.username
            ? String(sender.username)
            : String(raw?.senderName || 'LeoRank'),
        senderRole:
          typeof sender === 'object' && sender?.role
            ? String(sender.role)
            : 'SYSTEM',
        content: String(raw?.content || raw?.message || ''),
        type: String(raw?.type || 'TEXT').toUpperCase(),
        imageUrl: raw?.imageUrl || null,
        createdAt: raw?.createdAt
          ? new Date(raw.createdAt).toISOString()
          : new Date().toISOString(),
      };

      setMessages((prev) => {
        if (prev.some((m) => m.id === nextMsg.id)) return prev;
        return [...prev, nextMsg];
      });
    };

    void connectLeoRankSocket(user?.id).then((socket) => {
      if (!mounted || !socket) return;
      activeSocket = socket;
      socket.emit('join_order', id);
      socket.on('new_message', handleIncoming);
      socket.on('receive_message', handleIncoming);
    });

    return () => {
      mounted = false;
      if (activeSocket) {
        activeSocket.emit('leave_order', id);
        activeSocket.off('new_message', handleIncoming);
        activeSocket.off('receive_message', handleIncoming);
      }
    };
  }, [id, user?.id]);

  const handleSend = useCallback(async () => {
    const trimmed = draft.trim();
    if (!id || !trimmed || sending) return;

    setSending(true);
    setDraft('');
    try {
      const sent = await mobileApi.sendOrderMessage(id, trimmed);
      setMessages((prev) => {
        if (prev.some((m) => m.id === sent.id)) return prev;
        return [...prev, sent];
      });
      setTimeout(() => {
        listRef.current?.scrollToEnd({ animated: true });
      }, 100);
    } catch {
      setDraft(trimmed);
    } finally {
      setSending(false);
    }
  }, [draft, id, sending]);

  const renderMessage = useCallback(
    ({ item }: { item: ChatMessageItem }) => (
      <MessageBubble item={item} isMine={item.senderId === user?.id} />
    ),
    [user?.id]
  );

  const game = getGameMeta(order?.gameCode);
  const statusMeta = getOrderStatusMeta(order?.status);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      {/* Top Bar */}
      <View style={styles.topBar}>
        <Pressable
          onPress={() => router.back()}
          hitSlop={10}
          style={({ pressed }) => [styles.backBtn, pressed ? styles.pressed : null]}
        >
          <ArrowLeft size={20} color={Colors.textPrimary} />
        </Pressable>

        <View style={styles.topTitleWrap}>
          <Text style={styles.topTitle} numberOfLines={1}>
            Đơn #{order?.orderCode || String(id || '').slice(-6).toUpperCase()}
          </Text>
          <Text style={styles.topSubtitle} numberOfLines={1}>
            {game.shortName} · {statusMeta.label}
          </Text>
        </View>
      </View>

      {loading ? (
        <View style={styles.loaderBox}>
          <ActivityIndicator size="large" color={Colors.cyan} />
        </View>
      ) : (
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          {/* Compact Order Info Header */}
          {order ? (
            <View style={styles.orderSummary}>
              <View style={styles.summaryTop}>
                <View
                  style={[
                    styles.gameChip,
                    { backgroundColor: game.badgeBg, borderColor: game.badgeBorder },
                  ]}
                >
                  <Gamepad2 size={12} color={game.accentColor} />
                  <Text style={[styles.gameChipText, { color: game.accentColor }]}>
                    {game.shortName}
                  </Text>
                </View>
                <Text style={styles.serviceLabel}>
                  {formatServiceLabel(order.serviceType)}
                </Text>
                <Text style={styles.priceLabel}>
                  {formatVnd(
                    user?.role === 'BOOSTER' && order.boosterPayout > 0
                      ? order.boosterPayout
                      : order.totalPrice
                  )}
                </Text>
              </View>

              <View style={styles.summaryMeta}>
                {order.currentRank && order.targetRank ? (
                  <View style={styles.metaChip}>
                    <Text style={styles.metaText}>{order.currentRank}</Text>
                    <ArrowRight size={12} color={Colors.cyan} />
                    <Text style={[styles.metaText, styles.metaAccent]}>
                      {order.targetRank}
                    </Text>
                  </View>
                ) : null}
                {order.ingameName ? (
                  <View style={styles.metaChip}>
                    <User size={11} color={Colors.textMuted} />
                    <Text style={styles.metaText}>{order.ingameName}</Text>
                  </View>
                ) : null}
                {order.server ? (
                  <View style={styles.metaChip}>
                    <Server size={11} color={Colors.textMuted} />
                    <Text style={styles.metaText}>{order.server}</Text>
                  </View>
                ) : null}
              </View>
            </View>
          ) : null}

          {/* Realtime Chat Messages */}
          <FlatList
            ref={listRef}
            data={messages}
            keyExtractor={(item) => item.id}
            renderItem={renderMessage}
            contentContainerStyle={styles.chatContent}
            onContentSizeChange={() =>
              listRef.current?.scrollToEnd({ animated: false })
            }
            ListEmptyComponent={
              <View style={styles.emptyChat}>
                <Text style={styles.emptyChatText}>
                  Bắt đầu trao đổi trực tiếp về đơn hàng này tại đây.
                </Text>
              </View>
            }
          />

          {/* Chat Composer */}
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
            <Pressable
              disabled={sending || !draft.trim()}
              onPress={() => void handleSend()}
              style={({ pressed }) => [
                styles.sendBtn,
                !draft.trim() || sending ? styles.sendBtnDisabled : null,
                pressed ? styles.pressed : null,
              ]}
            >
              {sending ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Send size={17} color="#FFFFFF" />
              )}
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      )}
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
    paddingVertical: Spacing.md,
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
  loaderBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  orderSummary: {
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    gap: Spacing.sm,
  },
  summaryTop: {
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
  serviceLabel: {
    flex: 1,
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  priceLabel: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.emerald,
  },
  summaryMeta: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  metaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.bg,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.sm,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  metaText: {
    fontSize: 11,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  metaAccent: {
    color: Colors.cyan,
    fontWeight: '800',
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
  systemBubble: {
    alignSelf: 'center',
    backgroundColor: Colors.surfaceElevated,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.full,
    paddingHorizontal: 12,
    paddingVertical: 5,
    marginVertical: 6,
  },
  systemText: {
    fontSize: 11,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  msgRow: {
    marginBottom: Spacing.sm,
    flexDirection: 'row',
  },
  msgRowMine: {
    justifyContent: 'flex-end',
  },
  msgRowOther: {
    justifyContent: 'flex-start',
  },
  bubble: {
    maxWidth: '80%',
    borderRadius: Radius.lg,
    paddingHorizontal: 13,
    paddingVertical: 9,
  },
  bubbleMine: {
    backgroundColor: '#1D4ED8',
    borderBottomRightRadius: 4,
  },
  bubbleOther: {
    backgroundColor: Colors.surfaceElevated,
    borderWidth: 1,
    borderColor: Colors.border,
    borderBottomLeftRadius: 4,
  },
  senderName: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.cyan,
    marginBottom: 3,
  },
  msgContent: {
    fontSize: 13.5,
    lineHeight: 19,
    color: '#FFFFFF',
  },
  msgTime: {
    fontSize: 9.5,
    color: 'rgba(255, 255, 255, 0.62)',
    marginTop: 4,
    alignSelf: 'flex-end',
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
    fontSize: 14,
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
