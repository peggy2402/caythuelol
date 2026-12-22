import { useCallback, useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';

import { toErrorMessage } from '@/core/errors';
import { logger } from '@/core/logger/logger';
import { queryKeys } from '@/core/query/query-keys';
import { orderService, type MobileOrderDetail } from '@/features/orders';
import { connectLeoRankSocket } from '@/infrastructure/realtime/socket.client';
import { mapChatMessage } from '../services/chat.mapper';
import { chatService } from '../services/chat.service';
import type { ChatMessageItem } from '../types/chat.types';

interface OrderChatPayload {
  order: MobileOrderDetail;
  messages: ChatMessageItem[];
}

export function useOrderChat(orderId: string | undefined, currentUserId: string | undefined) {
  const qc = useQueryClient();
  const [sending, setSending] = useState(false);

  const queryKey = orderId ? [...queryKeys.orders.detail(orderId), 'chat'] : ['orders', 'empty'];

  const { data, isLoading, isRefetching, refetch } = useQuery<OrderChatPayload>({
    queryKey,
    enabled: Boolean(orderId),
    queryFn: async () => {
      const targetId = orderId as string;
      const [orderData, msgList] = await Promise.all([
        orderService.getOrderDetailFull(targetId),
        chatService.listMessages(targetId).catch(() => []),
      ]);
      void chatService.markMessagesRead(targetId).catch(() => undefined);
      return { order: orderData, messages: msgList };
    },
  });

  useEffect(() => {
    if (!orderId) return;
    let mounted = true;
    let activeSocket: Awaited<ReturnType<typeof connectLeoRankSocket>> = null;
    const activeKey = [...queryKeys.orders.detail(orderId), 'chat'];

    const handleIncoming = (raw: unknown) => {
      if (!mounted) return;
      const nextMsg = mapChatMessage(raw, orderId);
      qc.setQueryData<OrderChatPayload>(activeKey, (prev) => {
        if (!prev) return prev;
        if (prev.messages.some((m) => m.id === nextMsg.id)) return prev;
        return { ...prev, messages: [...prev.messages, nextMsg] };
      });
    };

    void connectLeoRankSocket(currentUserId).then((socket) => {
      if (!mounted || !socket) return;
      activeSocket = socket;
      socket.emit('join_order', orderId);
      socket.on('new_message', handleIncoming);
      socket.on('receive_message', handleIncoming);
    });

    return () => {
      mounted = false;
      if (activeSocket) {
        activeSocket.emit('leave_order', orderId);
        activeSocket.off('new_message', handleIncoming);
        activeSocket.off('receive_message', handleIncoming);
      }
    };
  }, [orderId, currentUserId, qc]);

  const sendMessage = useCallback(
    async (text: string): Promise<boolean> => {
      const trimmed = text.trim();
      if (!orderId || !trimmed || sending) return false;

      const activeKey = [...queryKeys.orders.detail(orderId), 'chat'];
      setSending(true);
      try {
        const sent = await chatService.sendMessage(orderId, trimmed);
        qc.setQueryData<OrderChatPayload>(activeKey, (prev) => {
          if (!prev) return prev;
          if (prev.messages.some((m) => m.id === sent.id)) return prev;
          return { ...prev, messages: [...prev.messages, sent] };
        });
        return true;
      } catch (err) {
        logger.warn('Chat', 'Failed to send message', {
          orderId,
          message: toErrorMessage(err),
        });
        return false;
      } finally {
        setSending(false);
      }
    },
    [orderId, sending, qc]
  );

  return {
    order: data?.order ?? null,
    messages: data?.messages ?? [],
    loading: isLoading,
    refreshing: isRefetching,
    sending,
    sendMessage,
    reload: refetch,
  };
}
