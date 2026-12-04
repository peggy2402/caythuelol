import { useCallback, useEffect, useState } from 'react';

import { toErrorMessage } from '@/core/errors';
import { logger } from '@/core/logger/logger';
import { orderService, type MobileOrder } from '@/features/orders';
import { connectLeoRankSocket } from '@/infrastructure/realtime/socket.client';
import { mapChatMessage } from '../services/chat.mapper';
import { chatService } from '../services/chat.service';
import type { ChatMessageItem } from '../types/chat.types';

export function useOrderChat(orderId: string | undefined, currentUserId: string | undefined) {
  const [order, setOrder] = useState<MobileOrder | null>(null);
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  const loadOrderAndMessages = useCallback(async () => {
    if (!orderId) return;
    setLoading(true);
    try {
      const [orderData, msgList] = await Promise.all([
        orderService.getOrderDetail(orderId),
        chatService.listMessages(orderId),
      ]);
      setOrder(orderData);
      setMessages(msgList);
      void chatService.markMessagesRead(orderId).catch(() => undefined);
    } catch (err) {
      logger.warn('Chat', 'Failed to load order detail/messages', {
        orderId,
        message: toErrorMessage(err),
      });
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  useEffect(() => {
    void loadOrderAndMessages();
  }, [loadOrderAndMessages]);

  useEffect(() => {
    if (!orderId) return;
    let mounted = true;
    let activeSocket: Awaited<ReturnType<typeof connectLeoRankSocket>> = null;

    const handleIncoming = (raw: unknown) => {
      if (!mounted) return;
      const nextMsg = mapChatMessage(raw, orderId);
      setMessages((prev) => {
        if (prev.some((m) => m.id === nextMsg.id)) return prev;
        return [...prev, nextMsg];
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
  }, [orderId, currentUserId]);

  const sendMessage = useCallback(
    async (text: string): Promise<boolean> => {
      const trimmed = text.trim();
      if (!orderId || !trimmed || sending) return false;

      setSending(true);
      try {
        const sent = await chatService.sendMessage(orderId, trimmed);
        setMessages((prev) => {
          if (prev.some((m) => m.id === sent.id)) return prev;
          return [...prev, sent];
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
    [orderId, sending]
  );

  return {
    order,
    messages,
    loading,
    sending,
    sendMessage,
    reload: loadOrderAndMessages,
  };
}
