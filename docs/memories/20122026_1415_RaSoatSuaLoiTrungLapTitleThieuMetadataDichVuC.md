### 2026-12-20 14:15 (GMT+7) — Rà soát & Sửa lỗi trùng lặp Title / thiếu Metadata dịch vụ cho SEO đa tựa game

- **Vấn đề phát hiện khi rà soát SEO:**
  1. Trang danh mục game (`/services/[game]`) và trang đặt dịch vụ (`/services/[game]/rank-boost`) đang dùng **trùng hệt thẻ `<title>`** (gây Keyword Cannibalization trên Google).
  2. Do root `layout.tsx` đã khai báo `title.template: "%s | LEORANK GG"`, việc đặt thêm `| LeoRank` ở title con khiến tiêu đề thực tế bị lặp đuôi thương hiệu (`... | LeoRank | LEORANK GG`).
  3. `SERVICE_TITLES` thiếu ánh xạ tiếng Việt cho `star-boost`, `promotion`, `coaching`, và `RANK_BOOST_SEO` thiếu `wildrift`, `fconline`.
- **Thay đổi:**
  - `src/app/services/[game]/layout.tsx` & `src/app/services/[game]/[service]/layout.tsx`: Tách biệt `<title>` và `<meta description>` giữa trang tổng quan game và trang đặt dịch vụ `rank-boost`, bỏ đuôi `| LeoRank` bị lặp, và bổ sung đầy đủ tiêu đề tiếng Việt cho `star-boost`, `promotion`, `coaching`, `wildrift`, `fconline`.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).
