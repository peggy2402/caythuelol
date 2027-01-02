### 2026-12-13 20:22 (GMT+7) — Tự động dọn dẹp video/ảnh Cloudinary sau khi đăng bài thành công

- Cập nhật `backend/src/modules/marketing/marketing.service.ts`:
  - Thêm `cleanupPublishedMedia()` (`@Cron(CronExpression.EVERY_30_MINUTES)`): tự động xóa video/ảnh trong thư mục `leorank/marketing/` trên Cloudinary cho các bài `PUBLISHED` đã qua 30 phút (đủ thời gian an toàn cho TikTok/IG/Threads kéo xong file), chỉ xóa nếu không có bài nào khác dùng chung URL.
  - Cập nhật `deletePost()` tự động dọn luôn file media trên Cloudinary khi Admin xóa bài đăng.
- Kiểm thử: `npm --prefix backend run build` (0 lỗi).
