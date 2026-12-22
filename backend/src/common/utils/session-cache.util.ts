import * as crypto from 'crypto';

/**
 * Cache nhẹ (TTL 3 giây) cho active_session_id theo userId để JwtAuthGuard
 * không bị dội query MongoDB khi trang gọi song song nhiều API, đồng thời
 * hỗ trợ hủy cache ngay lập tức khi đăng nhập / đổi thiết bị / đăng xuất.
 */
interface SessionCacheEntry {
  sid: string | null;
  expiresAt: number;
}

const SESSION_CACHE_TTL_MS = 3000;
const sessionCache = new Map<string, SessionCacheEntry>();

export function getCachedActiveSessionId(userId: string): { hit: boolean; sid: string | null } {
  const key = String(userId || '');
  if (!key) return { hit: false, sid: null };
  const entry = sessionCache.get(key);
  if (!entry) return { hit: false, sid: null };
  if (Date.now() > entry.expiresAt) {
    sessionCache.delete(key);
    return { hit: false, sid: null };
  }
  return { hit: true, sid: entry.sid };
}

export function setCachedActiveSessionId(userId: string, sid: string | null): void {
  const key = String(userId || '');
  if (!key) return;
  sessionCache.set(key, {
    sid: sid || null,
    expiresAt: Date.now() + SESSION_CACHE_TTL_MS,
  });
}

export function invalidateActiveSessionCache(userId: string): void {
  const key = String(userId || '');
  if (!key) return;
  sessionCache.delete(key);
}

/**
 * Đọc User-Agent + clientType thành tên thiết bị dễ hiểu (VD: "Chrome trên Windows", "Ứng dụng LeoRank (iOS)").
 */
export function parseDeviceLabel(userAgent?: string | null, clientType?: string | null): string {
  const ua = String(userAgent || '').trim();
  const cType = String(clientType || '').trim().toLowerCase();

  if (cType === 'mobile' || /LeoRankMobile|Expo\//i.test(ua)) {
    if (/iPhone|iPad|CFNetwork|Darwin|iOS/i.test(ua)) return 'Ứng dụng LeoRank (iOS)';
    if (/Android|okhttp/i.test(ua)) return 'Ứng dụng LeoRank (Android)';
    return 'Ứng dụng LeoRank Mobile';
  }

  if (cType === 'desktop' || /Electron\//i.test(ua)) {
    if (/Windows NT/i.test(ua)) return 'LeoRank Desktop trên Windows';
    if (/Mac OS X|Macintosh/i.test(ua)) return 'LeoRank Desktop trên macOS';
    return 'LeoRank Desktop';
  }

  if (!ua) return 'Thiết bị không xác định';

  let os = 'Thiết bị khác';
  if (/iPhone/i.test(ua)) os = 'iPhone';
  else if (/iPad/i.test(ua)) os = 'iPad';
  else if (/Android|okhttp/i.test(ua)) os = 'Android';
  else if (/CFNetwork|Darwin/i.test(ua)) os = 'iOS';
  else if (/Windows NT/i.test(ua)) os = 'Windows';
  else if (/Mac OS X|Macintosh/i.test(ua)) os = 'macOS';
  else if (/Linux/i.test(ua)) os = 'Linux';

  let browser = 'Trình duyệt';
  if (/Edg\//i.test(ua)) browser = 'Edge';
  else if (/OPR\/|Opera/i.test(ua)) browser = 'Opera';
  else if (/coc_coc_browser/i.test(ua)) browser = 'Cốc Cốc';
  else if (/Firefox\//i.test(ua)) browser = 'Firefox';
  else if (/Chrome\/|CriOS\//i.test(ua)) browser = 'Chrome';
  else if (/Safari\//i.test(ua)) browser = 'Safari';

  return `${browser} trên ${os}`;
}

function getOtpEncryptionKey(): Buffer {
  const secret = process.env.JWT_SECRET || 'leorank-device-otp-ephemeral-key';
  return crypto.createHash('sha256').update(`device_otp:${secret}`).digest();
}

/**
 * Mã hóa ngắn hạn mã OTP 6 số (AES-256-GCM) để thiết bị cũ đang giữ active_session_id
 * có thể kéo lại OTP khi vừa mở app từ nền / vừa kết nối lại mạng (tự hủy sau 5 phút).
 */
export function encryptShortLivedOtp(otp: string): string {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', getOtpEncryptionKey(), iv);
  const encrypted = Buffer.concat([cipher.update(String(otp), 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString('base64url')}.${tag.toString('base64url')}.${encrypted.toString('base64url')}`;
}

export function decryptShortLivedOtp(payload?: string | null): string | null {
  try {
    const raw = String(payload || '').trim();
    const parts = raw.split('.');
    if (parts.length !== 3) return null;
    const iv = Buffer.from(parts[0], 'base64url');
    const tag = Buffer.from(parts[1], 'base64url');
    const encrypted = Buffer.from(parts[2], 'base64url');
    const decipher = crypto.createDecipheriv('aes-256-gcm', getOtpEncryptionKey(), iv);
    decipher.setAuthTag(tag);
    const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]).toString('utf8');
    return /^\d{6}$/.test(decrypted) ? decrypted : null;
  } catch {
    return null;
  }
}

/**
 * Che bớt địa chỉ IP khi hiển thị trên popup bảo mật thiết bị cũ.
 */
export function maskIpAddress(rawIp?: string | null): string {
  const cleaned = String(rawIp || '')
    .split(',')[0]
    .trim()
    .replace(/^::ffff:/i, '');
  if (!cleaned) return 'Không rõ';
  if (cleaned === '::1' || cleaned === '127.0.0.1') return '127.0.0.1 (Local)';
  const ipv4 = cleaned.split('.');
  if (ipv4.length === 4) {
    return `${ipv4[0]}.${ipv4[1]}.***.${ipv4[3]}`;
  }
  if (cleaned.length > 10) {
    return `${cleaned.slice(0, 6)}***${cleaned.slice(-4)}`;
  }
  return cleaned;
}

/**
 * Che bớt địa chỉ email (VD: tranvanchien@gmail.com -> tr***en@gmail.com).
 */
export function maskEmailAddress(rawEmail?: string | null): string {
  const email = String(rawEmail || '').trim();
  const atIdx = email.indexOf('@');
  if (atIdx <= 0) return '***';
  const local = email.slice(0, atIdx);
  const domain = email.slice(atIdx + 1);
  if (local.length <= 2) {
    return `${local[0]}***@${domain}`;
  }
  return `${local.slice(0, 2)}***${local.slice(-2)}@${domain}`;
}
