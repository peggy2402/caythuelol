### 2026-12-13 16:52 (GMT+7) — Tự động gia hạn Threads Long-Lived Token (+60 ngày)

- Thêm `ensureFreshThreadsAccountToken()` trong `backend/src/modules/marketing/marketing.service.ts`: tự gọi `GET https://graph.threads.net/refresh_access_token?grant_type=th_refresh_token` định kỳ mỗi 7 ngày (sau mốc 24h đầu theo chuẩn Meta) trước khi test kết nối hoặc đăng bài.
- Kiểm thử: `npm --prefix backend run build` (0 lỗi).
