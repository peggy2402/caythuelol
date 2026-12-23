// src/lib/api.ts
import { decodeDynamicEnvelope } from './dynamic-envelope';

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || 'https://api.leorankgg.vn';

export interface ApiResponse<T = any> {
  success?: boolean;
  data?: T;
  message?: string;
  error?: string;
  [key: string]: any;
}

/**
 * Universal API fetch helper
 * Tự động gắn credentials (cookie) và tiền tố API_BASE_URL khi cần thiết
 */
export async function apiFetch<T = any>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;

  // Nếu ở trình duyệt (client-side), ưu tiên gọi qua Next.js rewrite (/api/...) để tránh CORS
  // Nếu ở server-side (SSR / Server Component), gọi trực tiếp tới backend URL
  const normalizedPath = cleanEndpoint.startsWith('/api')
    ? cleanEndpoint
    : `/api${cleanEndpoint}`;
  const url = `${API_BASE_URL}${normalizedPath}`;

  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;

  const defaultHeaders: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };

  const config: RequestInit = {
    ...options,
    headers: {
      ...defaultHeaders,
      ...(options.headers || {}),
    },
    credentials: options.credentials || 'include',
  };

  const response = await fetch(url, config);
  const rawData = await response.json().catch(() => ({}));
  const data = decodeDynamicEnvelope(rawData) ?? rawData;

  if (!response.ok) {
    const errorMsg = data.message || data.error || `HTTP error ${response.status}`;
    throw new Error(errorMsg);
  }

  return data as T;
}

const GENERIC_HTTP_STATUS_TEXTS = new Set([
  'bad request',
  'not found',
  'unauthorized',
  'forbidden',
  'internal server error',
  'bad gateway',
  'service unavailable',
  'gateway timeout',
  'too many requests',
]);

/**
 * Chuẩn hóa & lọc sạch thông báo lỗi tra cứu tài khoản/trận đấu:
 * - Ưu tiên `message` chi tiết thay vì nhãn HTTP thô ("Bad Request", "Not Found"...)
 * - Che tuyệt đối tên nhà cung cấp bên thứ 3, API key, hoặc mã lỗi kỹ thuật nội bộ.
 */
export function sanitizeLookupErrorMessage(
  data: { message?: unknown; error?: unknown; mockReason?: unknown } | null | undefined,
  fallback = 'Không thể tra cứu thông tin tài khoản. Vui lòng thử lại!'
): string {
  const rawMessage = Array.isArray(data?.message)
    ? data.message.join(', ')
    : typeof data?.message === 'string'
      ? data.message.trim()
      : '';
  const rawMock = typeof data?.mockReason === 'string' ? data.mockReason.trim() : '';
  const rawError = typeof data?.error === 'string' ? data.error.trim() : '';

  const candidates = [rawMessage, rawMock, rawError].filter(
    (s) => s.length > 0 && !GENERIC_HTTP_STATUS_TEXTS.has(s.toLowerCase())
  );
  const picked = candidates[0] || '';
  if (!picked) return fallback;

  const lower = picked.toLowerCase();
  if (lower.includes('429') || lower.includes('rate limit') || lower.includes('too many requests')) {
    return 'Hệ thống tra cứu đang có nhiều yêu cầu. Vui lòng thử lại sau vài giây!';
  }
  if (
    lower.includes('henrikdev') ||
    lower.includes('riot_api_key') ||
    lower.includes('valorant_api_key') ||
    lower.includes('developer.riotgames.com') ||
    lower.includes('http unknown') ||
    lower.includes('401') ||
    lower.includes('403') ||
    lower.includes('unauthorized') ||
    lower.includes('forbidden') ||
    lower.includes('internal server error')
  ) {
    return 'Hệ thống tra cứu đang tạm bận. Vui lòng thử lại sau ít phút!';
  }

  return picked;
}
