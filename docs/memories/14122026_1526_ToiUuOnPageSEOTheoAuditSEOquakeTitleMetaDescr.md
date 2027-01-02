### 2026-12-14 15:26 (GMT+7) — Tối ưu On-Page SEO theo Audit SEOquake (Title, Meta Description, Canonical, Heading)

- **`src/app/layout.tsx`:**
  - Rút gọn `title.default` xuống 54 ký tự (`LEORANK GG - Cày Thuê LMHT, Liên Quân, Valorant Uy Tín`) và `description` xuống 132 ký tự để hiển thị trọn vẹn trên Google Search không bị cắt cụt.
  - Gỡ bỏ thẻ `<link rel="canonical">` hardcode trong `<head>` của RootLayout (nhường cho Next.js `metadata.alternates.canonical` tự sinh đúng theo từng trang con, tránh lỗi trùng lặp canonical).
- **`src/components/home/CustomerReviews.tsx`, `src/components/home/EsportsFooter.tsx`, `src/components/BlogDetailClient.tsx`:**
  - Sửa lỗi nhảy cấp Heading (`H2 → H4` thành `H2 → H3`) để cấu trúc tiêu đề chuẩn SEO.
  - Bổ sung `alt` còn thiếu cho ảnh avatar trong `BlogDetailClient.tsx`.
- Kiểm thử: `npx tsc --noEmit` (0 lỗi).
