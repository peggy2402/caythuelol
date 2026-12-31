export interface CustomServiceConfig {
  /**
   * - 'DUO_INGAME': Chơi cùng khách (Kéo rank / Slot cứng) -> KHÔNG hỏi mật khẩu, chỉ lấy Ingame + Check Rank + Discord (tùy chọn)
   * - 'ACCOUNT_SHARE': Booster cầm acc khách (Slot cầm acc / Top tướng) -> Cần Loại TK, Tên đăng nhập, Mật khẩu
   */
  playMode: 'DUO_INGAME' | 'ACCOUNT_SHARE';
  /** Đơn vị khi pricingType === 'PER_UNIT': 'MATCH' (Trận) | 'HOUR' (Giờ) | 'CUSTOM' */
  unitKind?: 'MATCH' | 'HOUR' | 'CUSTOM';
  /** Đơn giá theo Trận (VNĐ). Nếu > 0, khách hàng có thể chọn tính theo Số Trận */
  pricePerMatch?: number;
  /** Đơn giá theo Giờ (VNĐ, tối đa 24h). Nếu > 0, khách hàng có thể chọn tính theo Giờ */
  pricePerHour?: number;
  /** Số lượng tối thiểu khách được chọn */
  minQuantity?: number;
  /** Số lượng tối đa khách được chọn (VD: Giờ -> max 24; Trận -> max 30) */
  maxQuantity?: number;
  /** Bắt buộc khách chọn Tướng/Đặc vụ trong bước đặt đơn (VD: Top tướng Liên Quân) */
  requireChampionSelect?: boolean;
  /** Hiển thị ô Discord ID (Tùy chọn) trong thông tin liên hệ */
  allowDiscordOptional?: boolean;
  /** Hiển thị lựa chọn Loại Xếp Hạng (Đơn/Đôi, Linh hoạt...) */
  showQueueType?: boolean;
  /** Cho phép tùy chọn "Đặt lịch cày" (hẹn khung giờ chơi) */
  allowSchedule?: boolean;
  /** Bảng giá kéo rank theo từng chặng chuyển bậc (VD: IRON_TO_BRONZE: 15000) */
  tierTransitionPrices?: Record<string, number>;
}

const BUILT_IN_DEDICATED_SLUGS = new Set([
  'rank-boost',
  'net-wins',
  'matches',
  'placements',
  'promotion',
  'leveling',
  'coaching',
  'star-boost',
]);

export const RETIRED_SERVICE_SLUGS = new Set([
  'battle-pass',
  'duo-stack-team',
  'duo-boost',
]);

export function isRetiredServiceSlug(slug?: string): boolean {
  if (!slug) return false;
  return RETIRED_SERVICE_SLUGS.has(slug.toLowerCase().trim());
}

/**
 * Chuyển tên dịch vụ tiếng Việt thành slug URL sạch, không dấu.
 * VD: "Kéo rank" -> "keo-rank", "Slot cầm acc" -> "slot-cam-acc"
 */
export function slugifyServiceName(name: string, fallback = 'custom'): string {
  const raw = (name || '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-{2,}/g, '-');

  return raw || fallback;
}

/**
 * Tạo mã dịch vụ chuẩn duy nhất theo từng tựa game (VD: LOL_KEO_RANK, AOV_SLOT_CUNG)
 */
export function buildServiceCode(gameCode: string, slug: string): string {
  const g = (gameCode || 'LOL').toUpperCase().replace(/[^A-Z0-9]+/g, '_');
  const s = slugifyServiceName(slug || 'custom').toUpperCase().replace(/[^A-Z0-9]+/g, '_');
  return `${g}_${s}`;
}

export function isBuiltInDedicatedSlug(slug?: string): boolean {
  if (!slug) return false;
  return BUILT_IN_DEDICATED_SLUGS.has(slug.toLowerCase().trim());
}

/**
 * Suy luận cấu hình hành vi mặc định cho các gói tùy chỉnh / mở rộng
 * (Kéo rank, Slot cứng, Slot cầm acc, Top tướng, hoặc gói custom tự tạo)
 */
export function resolveCustomServiceConfig(svc?: {
  slug?: string;
  serviceType?: string;
  unitName?: string;
  pricingType?: string;
  customConfig?: Partial<CustomServiceConfig>;
}): CustomServiceConfig {
  const slug = (svc?.slug || svc?.serviceType || '').toLowerCase().trim();
  const unitLower = (svc?.unitName || '').toLowerCase();
  const isHourUnit = /giờ|gio|hour|h\b/.test(unitLower);
  const isMatchUnit = /trận|tran|match|game/.test(unitLower);

  let defaults: CustomServiceConfig = {
    playMode: 'ACCOUNT_SHARE',
    unitKind: isHourUnit ? 'HOUR' : isMatchUnit ? 'MATCH' : 'CUSTOM',
    minQuantity: 1,
    maxQuantity: isHourUnit ? 24 : 30,
    requireChampionSelect: false,
    allowDiscordOptional: false,
    showQueueType: true,
    allowSchedule: true,
  };

  if (slug === 'keo-rank' || slug === 'slot-cung') {
    defaults = {
      playMode: 'DUO_INGAME',
      unitKind: isHourUnit ? 'HOUR' : 'MATCH',
      pricePerMatch: svc?.customConfig?.pricePerMatch ?? 10000,
      pricePerHour: svc?.customConfig?.pricePerHour ?? 25000,
      minQuantity: 1,
      maxQuantity: isHourUnit ? 24 : 30,
      requireChampionSelect: false,
      allowDiscordOptional: true,
      showQueueType: true,
      allowSchedule: true,
    };
  } else if (slug === 'slot-cam-acc') {
    defaults = {
      playMode: 'ACCOUNT_SHARE',
      unitKind: isHourUnit ? 'HOUR' : 'MATCH',
      pricePerMatch: svc?.customConfig?.pricePerMatch ?? 15000,
      pricePerHour: svc?.customConfig?.pricePerHour ?? 30000,
      minQuantity: 1,
      maxQuantity: isHourUnit ? 24 : 30,
      requireChampionSelect: false,
      allowDiscordOptional: false,
      showQueueType: false,
      allowSchedule: true,
    };
  } else if (slug === 'top-tuong') {
    defaults = {
      playMode: 'ACCOUNT_SHARE',
      unitKind: 'CUSTOM',
      minQuantity: 1,
      maxQuantity: 10,
      requireChampionSelect: true,
      allowDiscordOptional: false,
      showQueueType: true,
      allowSchedule: true,
    };
  }

  const merged: CustomServiceConfig = {
    ...defaults,
    ...(svc?.customConfig || {}),
  };

  // Ép chuẩn nghiệp vụ cố định cho các slug mẫu để dữ liệu cũ trên DB không làm sai luồng
  if (slug === 'keo-rank' || slug === 'slot-cung') {
    merged.playMode = 'DUO_INGAME';
    merged.requireChampionSelect = false;
    merged.allowDiscordOptional = merged.allowDiscordOptional ?? true;
    merged.maxQuantity = merged.unitKind === 'HOUR' ? 24 : Math.max(20, Number(merged.maxQuantity || 30));
  } else if (slug === 'slot-cam-acc') {
    merged.playMode = 'ACCOUNT_SHARE';
    merged.requireChampionSelect = false;
    merged.showQueueType = false;
    merged.maxQuantity = merged.unitKind === 'HOUR' ? 24 : Math.max(20, Number(merged.maxQuantity || 30));
  } else if (slug === 'top-tuong') {
    merged.playMode = 'ACCOUNT_SHARE';
    merged.requireChampionSelect = true;
    merged.showQueueType = true;
  }

  // Đảm bảo gói tính theo Giờ luôn bị giới hạn tối đa 24 giờ
  if (merged.unitKind === 'HOUR') {
    merged.maxQuantity = Math.min(24, Math.max(1, Number(merged.maxQuantity || 24)));
  }

  return merged;
}
