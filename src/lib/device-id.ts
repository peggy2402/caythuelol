const DEVICE_ID_STORAGE_KEY = 'leorank_device_id';
let memoryFallbackDeviceId = '';

function generateUuidV4(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

/**
 * Lấy hoặc sinh UUID định danh duy nhất cho trình duyệt/thiết bị hiện tại.
 * Hỗ trợ cơ chế Login 1 thiết bị (cùng trình duyệt/nhiều tab dùng chung ID).
 */
export function getOrCreateDeviceId(): string {
  if (typeof window === 'undefined') return '';
  try {
    const existing = window.localStorage.getItem(DEVICE_ID_STORAGE_KEY);
    if (existing && existing.trim().length >= 8) {
      return existing.trim();
    }
    const created = `web_${generateUuidV4()}`;
    window.localStorage.setItem(DEVICE_ID_STORAGE_KEY, created);
    return created;
  } catch {
    try {
      const existing = window.sessionStorage.getItem(DEVICE_ID_STORAGE_KEY);
      if (existing && existing.trim().length >= 8) {
        return existing.trim();
      }
      const created = `web_${generateUuidV4()}`;
      window.sessionStorage.setItem(DEVICE_ID_STORAGE_KEY, created);
      return created;
    } catch {
      if (!memoryFallbackDeviceId) {
        memoryFallbackDeviceId = `web_${generateUuidV4()}`;
      }
      return memoryFallbackDeviceId;
    }
  }
}

export function clearLocalAuthSession(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem('token');
    window.localStorage.removeItem('jwt');
    window.localStorage.removeItem('user');
  } catch {}
  try {
    document.cookie = 'token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT';
    document.cookie = 'token=; path=/; domain=.leorankgg.vn; expires=Thu, 01 Jan 1970 00:00:00 GMT';
    document.cookie = 'token=; path=/; domain=www.leorankgg.vn; expires=Thu, 01 Jan 1970 00:00:00 GMT';
    document.cookie = 'token=; path=/; domain=.leorank.site; expires=Thu, 01 Jan 1970 00:00:00 GMT';
  } catch {}
}
