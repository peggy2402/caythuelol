import { apiClient, asArray, asRecord } from '@/core/api';
import type { ChatMessageItem } from '../types/chat.types';
import { mapChatMessage } from './chat.mapper';

export const chatService = {
  async listMessages(orderId: string): Promise<ChatMessageItem[]> {
    const res = await apiClient.get(`/orders/${orderId}/messages`);
    const list = Array.isArray(res)
      ? res
      : asArray(asRecord(res).messages ?? asRecord(res).data);
    return list.map((item) => mapChatMessage(item, orderId));
  },

  async sendMessage(orderId: string, content: string): Promise<ChatMessageItem> {
    const res = asRecord(
      await apiClient.post(`/orders/${orderId}/messages`, {
        content: content.trim(),
        type: 'TEXT',
      })
    );
    return mapChatMessage(res.message ?? res.data ?? res, orderId);
  },

  async markMessagesRead(orderId: string): Promise<void> {
    await apiClient.post(`/orders/${orderId}/messages/read`);
  },
};
