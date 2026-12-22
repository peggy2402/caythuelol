export type NotificationFilterTab = 'ALL' | 'UNREAD' | 'ORDER' | 'PAYMENT' | 'SYSTEM';

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  type: string;
  variant?: string;
  isRead: boolean;
  link?: string | null;
  orderId?: string | null;
  createdAt: string;
}

