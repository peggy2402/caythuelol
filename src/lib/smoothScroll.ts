'use client';

export const CONTACT_SCROLL_STORAGE_KEY = 'leorank_scroll_target';

let activeAnimationFrame: number | null = null;
let cleanupActiveListeners: (() => void) | null = null;

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export function cancelSmoothScroll(): void {
  if (activeAnimationFrame !== null) {
    cancelAnimationFrame(activeAnimationFrame);
    activeAnimationFrame = null;
  }
  if (cleanupActiveListeners) {
    cleanupActiveListeners();
    cleanupActiveListeners = null;
  }
}

interface SmoothScrollOptions {
  /** Thời gian cuộn tối đa (luôn < 1000ms, mặc định tự thích ứng 420ms - 760ms) */
  maxDurationMs?: number;
  /** Khoảng đệm phía trên để không bị Navbar che khuất */
  offsetPx?: number;
  onComplete?: () => void;
}

/**
 * Cuộn mượt tới phần tử mục tiêu trong < 1s bằng requestAnimationFrame + easeInOutCubic.
 * - Hoạt động đồng nhất trên Windows (Chrome/Edge/Firefox), iOS Safari (60Hz/120Hz ProMotion) và Android Mobile.
 * - Tự động cập nhật vị trí đích theo từng frame để chống lệch khi layout hoặc thanh địa chỉ iOS co giãn.
 * - Hủy ngay lập tức nếu người dùng tự cuộn chuột hoặc chạm màn hình.
 */
export function smoothScrollToElement(
  elementId: string,
  options: SmoothScrollOptions = {}
): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;

  const targetEl = document.getElementById(elementId);
  if (!targetEl) return false;

  cancelSmoothScroll();

  const offsetPx = options.offsetPx ?? 80;
  const maxDurationMs = Math.min(options.maxDurationMs ?? 760, 920);

  const computeTargetY = () => {
    const rect = targetEl.getBoundingClientRect();
    const rawTarget = window.scrollY + rect.top - offsetPx;
    const maxScrollY = Math.max(
      0,
      document.documentElement.scrollHeight - window.innerHeight
    );
    return Math.max(0, Math.min(rawTarget, maxScrollY));
  };

  const prefersReducedMotion =
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

  const startY = window.scrollY;
  const initialTargetY = computeTargetY();
  const initialDistance = Math.abs(initialTargetY - startY);

  if (prefersReducedMotion || initialDistance < 4) {
    window.scrollTo(0, initialTargetY);
    options.onComplete?.();
    return true;
  }

  // Thời lượng thích ứng theo quãng đường: nhanh gọn cho khoảng ngắn, mượt mà < 1s cho toàn trang
  const duration = Math.min(
    maxDurationMs,
    Math.max(380, Math.round(initialDistance * 0.16))
  );

  // Tạm vô hiệu scroll-behavior CSS nếu có để tránh xung đột khung hình với rAF
  const htmlEl = document.documentElement;
  const prevScrollBehavior = htmlEl.style.scrollBehavior;
  htmlEl.style.scrollBehavior = 'auto';

  const cancelOnUserInteraction = () => {
    htmlEl.style.scrollBehavior = prevScrollBehavior;
    cancelSmoothScroll();
  };

  const cancelOnKeyDown = (e: KeyboardEvent) => {
    if (
      ['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(
        e.key
      )
    ) {
      cancelOnUserInteraction();
    }
  };

  window.addEventListener('wheel', cancelOnUserInteraction, { passive: true });
  window.addEventListener('touchstart', cancelOnUserInteraction, { passive: true });
  window.addEventListener('keydown', cancelOnKeyDown, { passive: true });

  cleanupActiveListeners = () => {
    window.removeEventListener('wheel', cancelOnUserInteraction);
    window.removeEventListener('touchstart', cancelOnUserInteraction);
    window.removeEventListener('keydown', cancelOnKeyDown);
    htmlEl.style.scrollBehavior = prevScrollBehavior;
  };

  const startTime = performance.now();

  const step = (now: number) => {
    const elapsed = now - startTime;
    const progress = Math.min(1, elapsed / duration);
    const eased = easeInOutCubic(progress);

    // Tính lại đích theo từng frame để chính xác tuyệt đối ngay cả khi scroll-reveal / iOS toolbar thay đổi chiều cao
    const dynamicTargetY = computeTargetY();
    const nextY = startY + (dynamicTargetY - startY) * eased;

    window.scrollTo(0, nextY);

    if (progress < 1) {
      activeAnimationFrame = requestAnimationFrame(step);
    } else {
      window.scrollTo(0, computeTargetY());
      cancelSmoothScroll();
      options.onComplete?.();
    }
  };

  activeAnimationFrame = requestAnimationFrame(step);
  return true;
}

/**
 * Cuộn mượt (< 1s) đến phần Liên hệ ở Footer.
 * - Trên Mobile (< 768px): ưu tiên canh thẳng tới khối "Thông Tin Liên Hệ" (#contact-info) để thấy ngay Email & Hotline.
 * - Trên Tablet/Desktop (>= 768px): canh trọn vẹn khối Footer (#contact-footer).
 */
export function scrollToContactSection(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;

  const isSmallScreen = window.innerWidth < 768;
  const preferredId =
    isSmallScreen && document.getElementById('contact-info')
      ? 'contact-info'
      : 'contact-footer';

  return smoothScrollToElement(preferredId, {
    maxDurationMs: 760,
    offsetPx: isSmallScreen ? 88 : 72,
  });
}
