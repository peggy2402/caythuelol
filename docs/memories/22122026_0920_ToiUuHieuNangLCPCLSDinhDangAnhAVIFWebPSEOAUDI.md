### 2026-12-22 09:20 (GMT+7) — Tối ưu Hiệu năng LCP/CLS & Định dạng ảnh AVIF/WebP (SEOAUDIT v2)

- **Thay đổi:**
  - `next.config.ts`: Bật `formats: ["image/avif", "image/webp"]` cho hệ thống `next/image` tự động nén AVIF/WebP.
  - `src/components/home/MetaNewsSpotlight.tsx`: Chuyển ảnh bài viết nổi bật & danh sách bài phụ sang `<Image fill sizes="..." />` để hưởng AVIF/WebP và chống xô lệch CLS.
  - `src/components/home/Banner.tsx`: Khai báo `width={1200} height={400}` và `fetchPriority="high"` / `loading="eager"` cho slide banner đầu tiên (tối ưu LCP, giảm CLS).
  - `src/components/ServerFlag.tsx` & `src/app/services/[game]/[service]/components/ProviderLogo.tsx`: Khai báo rõ `width`/`height` cho toàn bộ ảnh cờ server và logo tài khoản dùng chung trên hàng chục trang dịch vụ.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).
