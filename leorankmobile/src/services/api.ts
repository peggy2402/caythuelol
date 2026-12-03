import Constants from 'expo-constants';

import { normalizeGameCode } from '@/constants/games';
import { secureStorage } from '@/services/storage';
import type {
  BoosterStatsSummary,
  ChatMessageItem,
  MobileOrder,
  MobileUser,
  NotificationItem,
  UserRole,
  WalletSummary,
  WalletTransactionItem,
} from '@/types/models';

const DEFAULT_SITE_URL = 'https://www.leorank.site';

export function getSiteBaseUrl(): string {
  const fromEnv = process.env.EXPO_PUBLIC_SITE_URL;
  const fromExtra = (Constants.expoConfig?.extra as { siteUrl?: string } | undefined)?.siteUrl;
  return (fromEnv || fromExtra || DEFAULT_SITE_URL).replace(/\/+$/, '');
}

export class ApiError extends Error {
  status: number;
  code: string;

  constructor(message: string, status = 500, code = 'API_ERROR') {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

function mapUser(raw: any): MobileUser {
  const roleRaw = String(raw?.role || 'CUSTOMER').toUpperCase();
  const role: UserRole =
    roleRaw === 'BOOSTER' || roleRaw === 'STAFF' || roleRaw === 'ADMIN'
      ? roleRaw
      : 'CUSTOMER';

  return {
    id: String(raw?._id || raw?.id || ''),
    username: String(raw?.username || 'Người dùng'),
    email: String(raw?.email || ''),
    role,
    isEmailVerified: Boolean(raw?.isEmailVerified),
    walletBalance: Number(raw?.wallet_balance ?? raw?.walletBalance ?? 0),
    pendingBalance: Number(raw?.pending_balance ?? raw?.pendingBalance ?? 0),
    avatarUrl: raw?.profile?.avatar || raw?.avatarUrl || null,
  };
}

function mapOrder(raw: any): MobileOrder {
  const gameRaw =
    raw?.snapshot?.gameCode || raw?.gameCode || raw?.game || raw?.details?.game || 'LOL';
  const details = raw?.details || {};
  const pricing = raw?.pricing || {};

  return {
    id: String(raw?._id || raw?.id || ''),
    orderCode: String(raw?.orderCode || String(raw?._id || '').slice(-6).toUpperCase()),
    gameCode: normalizeGameCode(gameRaw),
    serviceType: String(raw?.serviceType || 'RANK_BOOST'),
    status: String(raw?.status || 'PENDING_PAYMENT'),
    totalPrice: Number(pricing?.total_amount ?? raw?.totalPrice ?? raw?.price ?? 0),
    boosterPayout: Number(
      pricing?.booster_earnings ?? pricing?.booster_payout ?? raw?.boosterPayout ?? 0
    ),
    currentRank:
      details?.current_rank || details?.currentRank || raw?.currentRank || null,
    targetRank:
      details?.desired_rank || details?.target_rank || details?.targetRank || raw?.targetRank || null,
    ingameName: details?.ingame_name || raw?.ingameName || null,
    server: details?.server || raw?.server || null,
    customerName:
      raw?.customerId?.username || raw?.customer?.username || raw?.customerName || null,
    boosterName:
      raw?.boosterId?.username || raw?.booster?.username || raw?.boosterName || null,
    createdAt: raw?.createdAt
      ? new Date(raw.createdAt).toISOString()
      : new Date().toISOString(),
  };
}

function mapMessage(raw: any, fallbackOrderId: string): ChatMessageItem {
  const sender = raw?.senderId || raw?.sender || {};
  const senderId =
    typeof sender === 'string' ? sender : String(sender?._id || sender?.id || '');
  const senderName =
    typeof sender === 'object' && sender?.username
      ? String(sender.username)
      : String(raw?.senderName || 'LeoRank');
  const senderRole =
    typeof sender === 'object' && sender?.role
      ? String(sender.role)
      : String(raw?.senderRole || 'SYSTEM');

  return {
    id: String(raw?._id || raw?.id || `${Date.now()}-${Math.random()}`),
    orderId: String(raw?.orderId || fallbackOrderId),
    senderId,
    senderName,
    senderRole,
    content: String(raw?.content || raw?.message || ''),
    type: String(raw?.type || 'TEXT').toUpperCase(),
    imageUrl: raw?.imageUrl || raw?.mediaUrl || null,
    createdAt: raw?.createdAt
      ? new Date(raw.createdAt).toISOString()
      : new Date().toISOString(),
  };
}

function mapNotification(raw: any): NotificationItem {
  const link = typeof raw?.link === 'string' ? raw.link : null;
  const orderMatch = link?.match(/\/orders\/([a-fA-F0-9]{24})/);
  return {
    id: String(raw?._id || raw?.id || ''),
    title: String(raw?.title || 'Thông báo hệ thống'),
    message: String(raw?.message || raw?.content || ''),
    type: String(raw?.type || 'SYSTEM').toUpperCase(),
    isRead: Boolean(raw?.isRead ?? raw?.read),
    link,
    orderId: raw?.orderId ? String(raw.orderId) : orderMatch ? orderMatch[1] : null,
    createdAt: raw?.createdAt
      ? new Date(raw.createdAt).toISOString()
      : new Date().toISOString(),
  };
}

async function requestJson<T>(
  path: string,
  options: {
    method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
    body?: Record<string, unknown>;
    auth?: boolean;
  } = {}
): Promise<T> {
  const { method = 'GET', body, auth = true } = options;
  const normalized = path.startsWith('/api/')
    ? path
    : path.startsWith('/')
      ? `/api${path}`
      : `/api/${path}`;
  const url = `${getSiteBaseUrl()}${normalized}`;

  const headers: Record<string, string> = {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  };

  if (auth) {
    const token = await secureStorage.getToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 15000);

  try {
    const res = await fetch(url, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });

    const text = await res.text();
    const json = text ? safeJsonParse(text) : null;

    if (!res.ok) {
      const msg = extractErrorMessage(json, res.status);
      throw new ApiError(msg, res.status);
    }

    return json as T;
  } catch (err) {
    if (err instanceof ApiError) throw err;
    if ((err as Error)?.name === 'AbortError') {
      throw new ApiError('Kết nối quá thời gian chờ. Vui lòng thử lại.', 408, 'TIMEOUT');
    }
    throw new ApiError(
      'Không thể kết nối tới máy chủ LeoRank. Kiểm tra lại kết nối mạng.',
      0,
      'NETWORK_ERROR'
    );
  } finally {
    clearTimeout(timeoutId);
  }
}

function safeJsonParse(text: string): any {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

function extractErrorMessage(json: any, status: number): string {
  const raw = json?.message || json?.error;
  if (typeof raw === 'string' && raw.trim()) return raw.trim();
  if (Array.isArray(raw) && raw.length > 0) return String(raw[0]);
  if (status === 401) return 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.';
  if (status === 403) return 'Bạn không có quyền thực hiện thao tác này.';
  return 'Đã có lỗi xảy ra. Vui lòng thử lại sau.';
}

export const mobileApi = {
  async login(identifier: string, password: string, rememberMe = true) {
    const res = await requestJson<any>('/auth/login', {
      method: 'POST',
      auth: false,
      body: { identifier: identifier.trim(), password, rememberMe },
    });

    if (res?.requireVerification) {
      throw new ApiError(
        'Tài khoản chưa xác thực email OTP. Vui lòng xác thực trên leorank.site.',
        403,
        'EMAIL_UNVERIFIED'
      );
    }

    if (!res?.token || !res?.user) {
      throw new ApiError(
        res?.message || 'Tên đăng nhập hoặc mật khẩu không chính xác.',
        401,
        'LOGIN_FAILED'
      );
    }

    return {
      token: String(res.token),
      user: mapUser(res.user),
    };
  },

  async startGoogleAuth(state: string, codeChallenge: string, rememberMe = true) {
    return requestJson<{ authUrl: string; expiresAt: string }>('/desktop/auth/google/start', {
      method: 'POST',
      auth: false,
      body: { state, codeChallenge, rememberMe },
    });
  },

  async exchangeGoogleAuth(state: string, codeVerifier: string, code?: string) {
    const res = await requestJson<any>('/desktop/auth/google/exchange', {
      method: 'POST',
      auth: false,
      body: code ? { state, codeVerifier, code } : { state, codeVerifier },
    });

    return {
      status: String(res?.status || 'PENDING') as 'PENDING' | 'COMPLETED' | 'FAILED',
      message: res?.message ? String(res.message) : null,
      token: res?.token ? String(res.token) : null,
      user: res?.user ? mapUser(res.user) : null,
    };
  },

  async getProfile(): Promise<MobileUser> {
    const res = await requestJson<any>('/user/profile');
    return mapUser(res?.user || res?.data || res);
  },

  async listCustomerOrders(): Promise<MobileOrder[]> {
    const res = await requestJson<any>('/orders');
    const arr = Array.isArray(res) ? res : Array.isArray(res?.orders) ? res.orders : res?.data || [];
    return Array.isArray(arr) ? arr.map(mapOrder) : [];
  },

  async listBoosterOrders(): Promise<MobileOrder[]> {
    const res = await requestJson<any>('/boosters/my-orders');
    const arr = Array.isArray(res) ? res : Array.isArray(res?.orders) ? res.orders : res?.data || [];
    return Array.isArray(arr) ? arr.map(mapOrder) : [];
  },

  async listBoosterMarketJobs(): Promise<MobileOrder[]> {
    const res = await requestJson<any>('/boosters/market');
    const arr = Array.isArray(res)
      ? res
      : Array.isArray(res?.jobs)
        ? res.jobs
        : Array.isArray(res?.orders)
          ? res.orders
          : res?.data || [];
    return Array.isArray(arr) ? arr.map(mapOrder) : [];
  },

  async claimBoosterJob(orderId: string): Promise<{ message: string }> {
    const res = await requestJson<any>(`/boosters/jobs/${orderId}/claim`, {
      method: 'POST',
    });
    return { message: String(res?.message || 'Nhận đơn thành công!') };
  },

  async getBoosterStats(): Promise<BoosterStatsSummary> {
    const res = await requestJson<any>('/boosters/stats');
    const s = res?.stats || res?.data || res || {};
    return {
      totalOrders: Number(s?.totalOrders ?? 0),
      activeOrders: Number(s?.activeOrders ?? s?.inProgressOrders ?? 0),
      completedOrders: Number(s?.completedOrders ?? 0),
      totalEarnings: Number(s?.totalEarnings ?? s?.earnings ?? 0),
      rating: Number(s?.rating ?? 5),
    };
  },

  async getOrderDetail(orderId: string): Promise<MobileOrder> {
    const res = await requestJson<any>(`/orders/${orderId}`);
    return mapOrder(res?.order || res?.data || res);
  },

  async listOrderMessages(orderId: string): Promise<ChatMessageItem[]> {
    const res = await requestJson<any>(`/orders/${orderId}/messages`);
    const arr = Array.isArray(res)
      ? res
      : Array.isArray(res?.messages)
        ? res.messages
        : res?.data || [];
    return Array.isArray(arr) ? arr.map((m) => mapMessage(m, orderId)) : [];
  },

  async sendOrderMessage(orderId: string, content: string): Promise<ChatMessageItem> {
    const res = await requestJson<any>(`/orders/${orderId}/messages`, {
      method: 'POST',
      body: { content: content.trim(), type: 'TEXT' },
    });
    return mapMessage(res?.message || res?.data || res, orderId);
  },

  async markOrderMessagesRead(orderId: string): Promise<void> {
    await requestJson(`/orders/${orderId}/messages/read`, { method: 'POST' });
  },

  async listNotifications(): Promise<NotificationItem[]> {
    const res = await requestJson<any>('/notifications');
    const arr = Array.isArray(res)
      ? res
      : Array.isArray(res?.notifications)
        ? res.notifications
        : res?.data || [];
    return Array.isArray(arr) ? arr.map(mapNotification) : [];
  },

  async markNotificationRead(id: string): Promise<void> {
    await requestJson(`/notifications/${id}/read`, { method: 'PATCH' });
  },

  async markAllNotificationsRead(): Promise<void> {
    await requestJson('/notifications', { method: 'PATCH' });
  },

  async getWalletSummary(): Promise<WalletSummary> {
    const [walletRes, txRes] = await Promise.all([
      requestJson<any>('/wallet').catch(() => null),
      requestJson<any>('/transactions').catch(() => null),
    ]);

    const txArr = Array.isArray(txRes)
      ? txRes
      : Array.isArray(txRes?.transactions)
        ? txRes.transactions
        : txRes?.data || [];

    const transactions: WalletTransactionItem[] = Array.isArray(txArr)
      ? txArr.slice(0, 30).map((t: any) => ({
          id: String(t?._id || t?.id || ''),
          type: String(t?.type || 'TRANSACTION').toUpperCase(),
          amount: Number(t?.amount ?? 0),
          status: String(t?.status || 'SUCCESS').toUpperCase(),
          description: String(t?.description || t?.note || 'Giao dịch ví LeoRank'),
          createdAt: t?.createdAt
            ? new Date(t.createdAt).toISOString()
            : new Date().toISOString(),
        }))
      : [];

    return {
      balance: Number(walletRes?.balance ?? walletRes?.wallet_balance ?? 0),
      pendingBalance: Number(walletRes?.pendingBalance ?? walletRes?.pending_balance ?? 0),
      transactions,
    };
  },
};
