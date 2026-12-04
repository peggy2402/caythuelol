export interface ChatMessageItem {
  id: string;
  orderId: string;
  senderId: string;
  senderName: string;
  senderRole: string;
  content: string;
  type: 'TEXT' | 'IMAGE' | 'SYSTEM' | string;
  imageUrl?: string | null;
  createdAt: string;
}
