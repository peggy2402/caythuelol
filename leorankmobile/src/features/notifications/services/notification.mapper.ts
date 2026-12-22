import { asIsoDate, asOptionalString, asRecord, asString } from '@/core/api/types/api.types';
import type { UserRole } from '@/shared/types/common.types';
import type { NotificationItem } from '../types/notification.types';

export function extractOrderIdFromLink(link?: string | null): string | null {
  if (!link) return null;
  const match = link.match(/\/(?:orders|booster\/my-orders|admin\/orders)\/([a-fA-F0-9]{24})/);
  return match ? match[1] : null;
}

export function mapNotificationItem(raw: unknown): NotificationItem {
  const data = asRecord(raw);
  const link = asOptionalString(data.link);
  const explicitOrderId = asOptionalString(data.orderId);
  const fallbackId = `notif-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

  return {
    id: asString(data._id ?? data.id, fallbackId),
    title: asString(data.title, 'Thông báo hệ thống'),
    message: asString(data.message ?? data.content),
    type: asString(data.type, 'SYSTEM').toUpperCase(),
    variant: asString(data.variant, 'info').toLowerCase(),
    isRead: Boolean(data.isRead ?? data.read),
    link,
    orderId: explicitOrderId ?? extractOrderIdFromLink(link),
    createdAt: asIsoDate(data.createdAt),
  };
}

export interface NotificationRouteTarget {
  pathname:
    | '/order/[id]'
    | '/(tabs)/account'
    | '/(tabs)/orders'
    | '/booster/studio'
    | '/admin';
  params?: Record<string, string>;
}

export function resolveNotificationRoute(
  item: Pick<NotificationItem, 'orderId' | 'link' | 'type'>,
  role?: UserRole
): NotificationRouteTarget | null {
  if (item.orderId) {
    return { pathname: '/order/[id]', params: { id: item.orderId } };
  }

  const link = (item.link || '').trim().toLowerCase();
  const isAdmin = role === 'ADMIN' || role === 'STAFF';

  if (link.startsWith('/admin')) {
    if (!isAdmin) return null;
    if (link.includes('dispute')) return { pathname: '/admin', params: { tab: 'disputes' } };
    if (link.includes('withdraw')) return { pathname: '/admin', params: { tab: 'withdrawals' } };
    if (link.includes('booster')) return { pathname: '/admin', params: { tab: 'boosters' } };
    if (link.includes('order')) return { pathname: '/admin', params: { tab: 'orders' } };
    if (link.includes('user')) return { pathname: '/admin', params: { tab: 'users' } };
    return { pathname: '/admin', params: { tab: 'overview' } };
  }

  if (link.includes('/booster/jobs')) {
    return { pathname: '/(tabs)/orders', params: { mode: 'market' } };
  }

  if (link.includes('/booster/services') || link.includes('/booster/profile')) {
    return { pathname: '/booster/studio' };
  }

  if (link.includes('/wallet') || item.type === 'PAYMENT' || item.type === 'WALLET') {
    return { pathname: '/(tabs)/account' };
  }

  if (link.includes('/orders') || item.type === 'ORDER_UPDATE') {
    return { pathname: '/(tabs)/orders' };
  }

  return null;
}

