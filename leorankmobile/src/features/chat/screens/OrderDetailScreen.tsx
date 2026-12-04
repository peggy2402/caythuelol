import React, { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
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

import { platformCapabilities } from '@/core/platform';
import { Colors, Radius, Spacing } from '@/design-system';
import { useAuthStore } from '@/features/authentication';
import {
  formatServiceLabel,
  getGameMeta,
  getOrderStatusMeta,
} from '@/shared/constants/games';
import { formatVnd } from '@/shared/utils/formatters';
import { MessageBubble } from '../components/MessageBubble';
import { useOrderChat } from '../hooks/useOrderChat';
import type { ChatMessageItem } from '../types/chat.types';

export function OrderDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const user = useAuthStore((s) => s.user);
  const { order, messages, loading, sending, sendMessage } = useOrderChat(id, user?.id);

  const [draft, setDraft] = useState('');
  const listRef = useRef<FlatList<ChatMessageItem>>(null);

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
          behavior={platformCapabilities.keyboardBehavior}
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
                <ActivityIndicator size="small" color={Colors.white} />
              ) : (
                <Send size={17} color={Colors.white} />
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
