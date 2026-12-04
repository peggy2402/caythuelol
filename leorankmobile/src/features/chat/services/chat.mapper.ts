import {
  asIsoDate,
  asOptionalString,
  asRecord,
  asString,
} from '@/core/api/types/api.types';
import type { ChatMessageItem } from '../types/chat.types';

/**
 * Single canonical mapper for both REST chat history and Socket.IO incoming messages.
 */
export function mapChatMessage(raw: unknown, fallbackOrderId: string): ChatMessageItem {
  const data = asRecord(raw);
  const rawSender = data.senderId ?? data.sender;
  const senderObj = typeof rawSender === 'string' ? null : asRecord(rawSender);

  const senderId =
    typeof rawSender === 'string'
      ? rawSender
      : asString(senderObj?._id ?? senderObj?.id);

  const senderName =
    asOptionalString(senderObj?.username) ?? asString(data.senderName, 'LeoRank');

  const senderRole =
    asOptionalString(senderObj?.role) ?? asString(data.senderRole, 'SYSTEM');

  const id =
    asOptionalString(data._id ?? data.id) ?? `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  return {
    id,
    orderId: asString(data.orderId, fallbackOrderId),
    senderId,
    senderName,
    senderRole,
    content: asString(data.content ?? data.message),
    type: asString(data.type, 'TEXT').toUpperCase(),
    imageUrl: asOptionalString(data.imageUrl ?? data.mediaUrl),
    createdAt: asIsoDate(data.createdAt),
  };
}
