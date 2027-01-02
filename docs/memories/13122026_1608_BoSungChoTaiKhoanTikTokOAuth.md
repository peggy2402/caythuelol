### 2026-12-13 16:08 (GMT+7) — Bổ sung `@username` cho tài khoản TikTok OAuth

- Cập nhật `SocialChannelsTab.tsx` yêu cầu thêm scope `user.info.profile` khi kết nối TikTok OAuth.
- Cập nhật `backend/src/modules/marketing/marketing.service.ts` tự lấy và lưu `@username` (`handle`) kèm fallback an toàn về `user.info.basic` nếu token cũ chưa có `user.info.profile`.
- Kiểm thử: `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi).
