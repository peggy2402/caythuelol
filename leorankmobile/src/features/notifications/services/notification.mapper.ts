import { asIsoDate, asOptionalString, asRecord, asString } from '@/core/api/types/api.types';
import type { NotificationItem } from '../types/notification.types';

export function mapNotificationItem(raw: unknown): NotificationItem {
  const data = asRecord(raw);
  const link = asOptionalString(data.link);
  const orderMatch = link?.match(/\/orders\/([a-fA-F0-9]{24})/);
  const explicitOrderId = asOptionalString(data.orderId);

  return {
    id: asString(data._id ?? data.id),
    title: asString(data.title, 'Thông báo hệ thống'),
    message: asString(data.message ?? data.content),
    type: asString(data.type, 'SYSTEM').toUpperCase(),
    isRead: Boolean(data.isRead ?? data.read),
    link,
    orderId: explicitOrderId ?? (orderMatch ? orderMatch[1] : null),
    createdAt: asIsoDate(data.createdAt),
  };
}
