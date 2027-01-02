### 2026-12-13 15:59 (GMT+7) — Sửa lỗi scope TikTok khi test kết nối & lấy tên hiển thị

- Sửa `backend/src/modules/marketing/marketing.service.ts`:
  - Đổi `testChannelWithSecrets` (TikTok) từ `/v2/post/publish/creator_info/query/` (yêu cầu quyền `video.publish`) sang `GET /v2/user/info/?fields=open_id,display_name` (chỉ cần quyền `user.info.basic` có sẵn ở Sandbox), đồng thời tự cập nhật tên hiển thị thật của nick TikTok.
  - Sửa `exchangeTikTokOAuthCode` chỉ yêu cầu `fields=open_id,display_name` (bỏ `username` vốn đòi hỏi `user.info.profile`).
- Kiểm thử: `npm --prefix backend run build` (0 lỗi).
