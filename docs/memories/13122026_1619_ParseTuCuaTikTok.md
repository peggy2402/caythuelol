### 2026-12-13 16:19 (GMT+7) — Parse `@username` từ `profile_web_link` của TikTok

- Cập nhật `backend/src/modules/marketing/marketing.service.ts` đọc thêm trường `profile_web_link` từ `user.info.profile` và tách `@username` khi `username` không trả về trực tiếp.
- Kiểm thử: `npm --prefix backend run build` (0 lỗi).
