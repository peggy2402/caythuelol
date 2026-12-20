'use client';

type SeoEventName =
  | 'view_service'
  | 'click_order'
  | 'begin_checkout'
  | 'purchase'
  | 'contact_support';

interface TrackSeoEventParams {
  game_id?: string;
  service_slug?: string;
  service_name?: string;
  value?: number;
  currency?: string;
  order_code?: string;
}

declare global {
  interface Window {
    dataLayer?: Record<string, any>[];
  }
}

/**
 * Đẩy sự kiện đo lường chuyển đổi lên GTM dataLayer (GA4-ready).
 * TUYỆT ĐỐI không gửi tài khoản game, mật khẩu, email hay thông tin cá nhân nhạy cảm.
 */
export function trackSeoEvent(event: SeoEventName, params: TrackSeoEventParams = {}) {
  if (typeof window === 'undefined') return;
  try {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({
      event,
      ...params,
      currency: params.currency || 'VND',
    });
  } catch {
    // Bỏ qua lỗi tracking để không bao giờ ảnh hưởng luồng đặt đơn
  }
}
