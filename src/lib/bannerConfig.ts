export interface BannerSlideItem {
  imageUrl: string;
  mobileImageUrl: string;
  link: string;
}

export interface BannerGroupItem {
  /** Nhiều URL ảnh Desktop trong cùng 1 banner */
  imageUrls: string[];
  /** Nhiều URL ảnh Mobile trong cùng 1 banner (tùy chọn) */
  mobileImageUrls: string[];
  /** Liên kết khi click vào banner này */
  link: string;
  /** Tương thích ngược với dữ liệu cũ (luôn đồng bộ URL đầu tiên) */
  imageUrl: string;
  mobileImageUrl: string;
}

export interface BannerConfigState {
  active: boolean;
  /** Danh sách các Banner (mỗi Banner có thể chứa nhiều URL Desktop & Mobile) */
  items: BannerGroupItem[];
  /** Giữ tương thích ngược ở cấp root */
  imageUrls: string[];
  mobileImageUrls: string[];
  imageUrl: string;
  mobileImageUrl: string;
  link: string;
}

export function createEmptyBannerGroup(): BannerGroupItem {
  return {
    imageUrls: [''],
    mobileImageUrls: [''],
    link: '',
    imageUrl: '',
    mobileImageUrl: '',
  };
}

function extractStringList(arr: unknown): string[] {
  if (!Array.isArray(arr)) return [];
  return arr.map((v) => (typeof v === 'string' ? v : ''));
}

function normalizeGroupItem(rawItem: any): BannerGroupItem {
  let imageUrls = extractStringList(rawItem?.imageUrls);
  let mobileImageUrls = extractStringList(rawItem?.mobileImageUrls);

  if (imageUrls.length === 0) {
    imageUrls = [typeof rawItem?.imageUrl === 'string' ? rawItem.imageUrl : ''];
  }
  if (mobileImageUrls.length === 0) {
    mobileImageUrls = [
      typeof rawItem?.mobileImageUrl === 'string' ? rawItem.mobileImageUrl : '',
    ];
  }

  const link = typeof rawItem?.link === 'string' ? rawItem.link : '';

  return {
    imageUrls,
    mobileImageUrls,
    link,
    imageUrl: imageUrls.find((u) => u.trim()) || imageUrls[0] || '',
    mobileImageUrl: mobileImageUrls.find((u) => u.trim()) || mobileImageUrls[0] || '',
  };
}

/**
 * Chuẩn hóa dữ liệu `banner_config` từ DB:
 * Hỗ trợ tương thích ngược toàn diện cả 3 định dạng:
 * 1. Dữ liệu mới `items[]` (mỗi banner hỗ trợ nhiều `imageUrls[]` / `mobileImageUrls[]`)
 * 2. Dữ liệu phẳng `imageUrls[]` / `mobileImageUrls[]`
 * 3. Dữ liệu cũ 1 URL `imageUrl` / `mobileImageUrl`
 */
export function normalizeBannerConfig(raw: any): BannerConfigState {
  if (!raw || typeof raw !== 'object') {
    const empty = createEmptyBannerGroup();
    return {
      active: false,
      items: [empty],
      imageUrls: [''],
      mobileImageUrls: [''],
      imageUrl: '',
      mobileImageUrl: '',
      link: '',
    };
  }

  let items: BannerGroupItem[] = [];

  if (Array.isArray(raw.items) && raw.items.length > 0) {
    items = raw.items.map((it: any) => normalizeGroupItem(it));
  } else {
    items = [normalizeGroupItem(raw)];
  }

  const first = items[0] || createEmptyBannerGroup();

  return {
    active: Boolean(raw.active),
    items,
    imageUrls: first.imageUrls,
    mobileImageUrls: first.mobileImageUrls,
    imageUrl: first.imageUrl,
    mobileImageUrl: first.mobileImageUrl,
    link: first.link,
  };
}

/**
 * Chuẩn bị payload sạch trước khi lưu xuống DB, giữ đầy đủ trường tương thích ngược.
 */
export function serializeBannerConfig(state: BannerConfigState): BannerConfigState {
  const cleanedItems: BannerGroupItem[] = state.items
    .map((group) => {
      const desktop = group.imageUrls.map((u) => u.trim()).filter(Boolean);
      const mobile = group.mobileImageUrls.map((u) => u.trim()).filter(Boolean);
      const link = group.link.trim();
      return {
        imageUrls: desktop,
        mobileImageUrls: mobile,
        link,
        imageUrl: desktop[0] || '',
        mobileImageUrl: mobile[0] || '',
      };
    })
    .filter(
      (g) => g.imageUrls.length > 0 || g.mobileImageUrls.length > 0 || g.link.length > 0
    );

  const first = cleanedItems[0] || {
    imageUrls: [],
    mobileImageUrls: [],
    link: '',
    imageUrl: '',
    mobileImageUrl: '',
  };

  return {
    active: Boolean(state.active),
    items: cleanedItems,
    imageUrls: first.imageUrls,
    mobileImageUrls: first.mobileImageUrls,
    imageUrl: first.imageUrl,
    mobileImageUrl: first.mobileImageUrl,
    link: first.link,
  };
}

export function normalizeRoutePath(path: string): string {
  const trimmed = (path || '').trim();
  if (!trimmed) return '/';
  if (trimmed === '*') return '*';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  const withoutHashQuery = trimmed.split(/[?#]/)[0] || '/';
  const withLeadingSlash = withoutHashQuery.startsWith('/')
    ? withoutHashQuery
    : `/${withoutHashQuery}`;
  return withLeadingSlash.length > 1
    ? withLeadingSlash.replace(/\/+$/, '').toLowerCase()
    : '/';
}

/**
 * Kiểm tra banner có được phép hiển thị tại `currentPathname` hay không:
 * - Để trống (`""`) hoặc link ngoài (`https://...`): mặc định hiển thị ở Trang chủ (`/`).
 * - `*`: hiển thị ở tất cả các trang.
 * - Đường dẫn nội bộ (`/services`, `/boosters`, `/vip`, `/services/lol`...): hiển thị đúng tại trang đó.
 */
export function doesBannerMatchPathname(
  rawLink: string,
  currentPathname?: string
): boolean {
  if (!currentPathname) return true;
  const current = normalizeRoutePath(currentPathname);
  const trimmed = (rawLink || '').trim();

  if (!trimmed || /^https?:\/\//i.test(trimmed)) {
    return current === '/';
  }

  if (trimmed === '*') return true;

  return current === normalizeRoutePath(trimmed);
}

/**
 * Trải phẳng toàn bộ URL Desktop/Mobile của các Banner khớp với trang hiện tại thành danh sách slide.
 */
export function getActiveBannerSlides(
  raw: any,
  currentPathname?: string
): BannerSlideItem[] {
  const normalized = normalizeBannerConfig(raw);
  if (!normalized.active) return [];

  const slides: BannerSlideItem[] = [];

  for (const group of normalized.items) {
    if (!doesBannerMatchPathname(group.link, currentPathname)) continue;

    const desktopList = group.imageUrls.map((u) => u.trim()).filter(Boolean);
    const mobileList = group.mobileImageUrls.map((u) => u.trim()).filter(Boolean);
    const total = Math.max(desktopList.length, mobileList.length);

    for (let i = 0; i < total; i++) {
      const desktopUrl = desktopList[i] || desktopList[0] || mobileList[i] || '';
      const mobileUrl = mobileList[i] || '';
      if (!desktopUrl) continue;
      slides.push({
        imageUrl: desktopUrl,
        mobileImageUrl: mobileUrl,
        link: group.link.trim(),
      });
    }
  }

  return slides;
}
