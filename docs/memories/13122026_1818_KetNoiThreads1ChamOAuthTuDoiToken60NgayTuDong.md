### 2026-12-13 18:18 (GMT+7) — Kết nối Threads 1 chạm (OAuth tự đổi Token 60 ngày + Tự động gia hạn)

- **Backend (`backend/src/modules/marketing/marketing.controller.ts`, `marketing.service.ts`):**
  - Thêm 3 endpoint: `GET/PUT /api/admin/marketing/threads/oauth/config` và `POST /api/admin/marketing/threads/oauth/exchange` (tự đổi `code` → Short Token → Long-Lived Token 60 ngày → lấy `id`, `@username`, `name` và upsert vào `SocialAccount`).
- **Frontend (`src/app/(dashboard)/admin/marketing/page.tsx`, `components/SocialChannelsTab.tsx`):**
  - Thêm thẻ **Kết Nối Nhanh Tài Khoản Threads (1 Chạm OAuth)** và tự động bắt callback `?code=...&state=threads_oauth:...` khi Threads redirect về `/admin/marketing`.
- Kiểm thử: `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi).
