### 2026-12-17 16:59 (GMT+7) — Bổ sung Global/Root Error Boundary & Bảo vệ `localStorage`/`JSON.parse` trên Mobile/WebView

- **Nguyên nhân:** Thiếu `src/app/global-error.tsx` và `src/app/error.tsx` khiến khi trình duyệt iOS Safari / Messenger WebView gặp `ChunkLoadError` sau deploy mới (hoặc lỗi storage) bị rơi ra màn hình trắng mặc định của Next.js.
- **Thay đổi:**
  - Tạo `src/components/ClientErrorRecovery.tsx`, `src/app/error.tsx`, `src/app/global-error.tsx`: tự động reload 1 lần khi gặp `ChunkLoadError` (chống lặp bằng `sessionStorage` 15s), hiển thị UI Dark Gaming với nút **Tải lại trang**, **Về trang chủ** và chi tiết kỹ thuật.
  - Bọc `try/catch` an toàn cho `localStorage` và `JSON.parse` trong `src/components/Navbar.tsx`, `src/components/CookieConsent.tsx`, `src/components/home/PromotionalEventModal.tsx`.
- **Kiểm thử:** Frontend `npx tsc --noEmit` (0 lỗi).
