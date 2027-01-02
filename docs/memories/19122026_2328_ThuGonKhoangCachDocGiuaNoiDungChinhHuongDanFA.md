### 2026-12-19 23:28 (GMT+7) — Thu gọn khoảng cách dọc giữa nội dung chính, Hướng dẫn/FAQ & `ServiceSeoContent` trên `/services/[game]` và `/services/[game]/[service]`

- **Vấn đề:** Trên `/services/[game]` (ví dụ `/services/lol`) có `pb-20` (80px) cộng với `pt-10` (40px) của `ServiceSeoContent` tạo khoảng đen trống ~120px; tương tự trên `/services/[game]/[service]`, `mt-10 pt-8` ở `ServiceSeoGuideAndFaq` và `pb-8` + `pt-10` giữa FAQ và `ServiceSeoContent` vẫn tạo khoảng trống thừa trên mobile.
- **Thay đổi:**
  - `src/app/services/[game]/page.tsx`: Giảm `pb-20` ➔ `pb-6 sm:pb-8`.
  - `src/app/services/[game]/[service]/page.tsx`: Giảm `pb-8 sm:pb-12 xl:pb-16` ➔ `pb-5 sm:pb-8 xl:pb-10`.
  - `src/app/services/[game]/[service]/components/ServiceSeoGuideAndFaq.tsx`: Giảm `mt-10 sm:mt-12 space-y-6 pt-8` ➔ `mt-6 sm:mt-8 space-y-5 pt-6`.
  - `src/components/seo/ServiceSeoContent.tsx`: Giảm `pt-10` ➔ `pt-6 sm:pt-8` và đồng bộ `px-3 sm:px-6` khớp với `<main>` trên mobile `360px` (vẫn giữ `pb-[calc(6.5rem+env(safe-area-inset-bottom))]` tránh thanh Sticky Bottom Bar).
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).
