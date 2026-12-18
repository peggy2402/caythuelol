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
 * Đọc User-Agent thành tên thiết bị dễ hiểu (VD: "Chrome trên Windows", "Safari trên iPhone").
 */
export function parseDeviceLabel(userAgent?: string | null): string {
  const ua = String(userAgent || '').trim();
  if (!ua) return 'Thiết bị không xác định';

  let os = 'Thiết bị khác';
  if (/iPhone/i.test(ua)) os = 'iPhone';
  else if (/iPad/i.test(ua)) os = 'iPad';
  else if (/Android/i.test(ua)) os = 'Android';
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
  else if (/Electron\//i.test(ua)) browser = 'LeoRank Desktop';

  return `${browser} trên ${os}`;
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
