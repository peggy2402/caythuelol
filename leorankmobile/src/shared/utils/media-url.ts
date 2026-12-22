const DEFAULT_PUBLIC_WEB_ORIGIN = 'https://www.leorankgg.vn';
const CLOUDINARY_MEDIA_BASE = 'https://res.cloudinary.com/dgepbbgpb';

export function isDefaultAvatarPath(raw?: string | null): boolean {
  if (!raw) return true;
  const trimmed = raw.trim().toLowerCase();
  if (!trimmed) return true;
  return (
    trimmed === '/default-avatar.png' ||
    trimmed === 'default-avatar.png' ||
    trimmed.endsWith('/default-avatar.png')
  );
}

/**
 * Chuẩn hóa URL ảnh/avatar từ Backend cho cả iOS, Android và Expo Web:
 * - Đường dẫn mặc định (`/default-avatar.png`) -> trả `null` để dùng asset cục bộ sắc nét tức thì.
 * - Đường dẫn `/media/...` -> trỏ thẳng Cloudinary CDN (`https://res.cloudinary.com/dgepbbgpb/...`).
 * - Đường dẫn tương đối `/...` -> gắn origin web công khai `https://www.leorankgg.vn/...`.
 * - Nâng cấp `http://res.cloudinary.com` -> `https://res.cloudinary.com` để tránh chặn ATS/HTTPS.
 */
export function resolveAvatarUrl(raw?: string | null): string | null {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed || isDefaultAvatarPath(trimmed)) return null;

  if (trimmed.startsWith('data:')) {
    return trimmed;
  }

  if (trimmed.startsWith('//')) {
    return `https:${trimmed}`;
  }

  if (trimmed.startsWith('https://')) {
    return trimmed;
  }

  if (trimmed.startsWith('http://')) {
    if (trimmed.startsWith('http://res.cloudinary.com/')) {
      return `https://${trimmed.slice('http://'.length)}`;
    }
    return trimmed;
  }

  if (trimmed.startsWith('/media/')) {
    return `${CLOUDINARY_MEDIA_BASE}/${trimmed.slice('/media/'.length)}`;
  }

  if (trimmed.startsWith('/')) {
    return `${DEFAULT_PUBLIC_WEB_ORIGIN}${trimmed}`;
  }

  return `${DEFAULT_PUBLIC_WEB_ORIGIN}/${trimmed}`;
}

export function buildDiscordAvatarUrl(
  discordUserId?: string | null,
  avatarHash?: string | null
): string | null {
  const uid = (discordUserId || '').trim();
  const hash = (avatarHash || '').trim();
  if (!uid || !hash) return null;
  if (hash.startsWith('http://') || hash.startsWith('https://')) {
    return hash;
  }
  const ext = hash.startsWith('a_') ? 'gif' : 'png';
  return `https://cdn.discordapp.com/avatars/${encodeURIComponent(uid)}/${encodeURIComponent(hash)}.${ext}?size=128`;
}
