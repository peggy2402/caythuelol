### 2026-12-13 15:48 (GMT+7) — Kết nối TikTok 1 chạm (OAuth + Tự động gia hạn Refresh Token)

- **Backend (`backend/src/modules/marketing/marketing.controller.ts`, `marketing.service.ts`):**
  - Thêm 3 endpoint: `GET /api/admin/marketing/tiktok/oauth/config`, `PUT /api/admin/marketing/tiktok/oauth/config` (lưu `clientKey` + `clientSecret` mã hóa AES-256), `POST /api/admin/marketing/tiktok/oauth/exchange` (đổi `code` lấy `open_id`, `access_token`, `refresh_token`, tự lấy tên/username từ `/v2/user/info/` và upsert vào `SocialAccount`).
  - Thêm `ensureFreshTikTokAccountToken()` tự động gia hạn `access_token` bằng `refresh_token` (365 ngày) trước khi test kết nối hoặc đăng bài.
- **Frontend (`src/app/(dashboard)/admin/marketing/page.tsx`, `components/SocialChannelsTab.tsx`):**
  - Thêm thẻ **Kết Nối Nhanh Tài Khoản TikTok (1 Chạm OAuth)** và luồng tự động bắt `?code=...&state=tiktok_oauth:...` khi TikTok redirect về `/admin/marketing`.
- Kiểm thử: `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi).
