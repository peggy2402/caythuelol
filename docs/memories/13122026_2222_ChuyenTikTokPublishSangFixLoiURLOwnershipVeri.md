### 2026-12-13 22:22 (GMT+7) — Chuyển TikTok Publish sang `FILE_UPLOAD` (fix lỗi URL ownership verification)

- Cập nhật `publishToTikTok()` trong `backend/src/modules/marketing/marketing.service.ts`: tải buffer `.mp4` từ Cloudinary rồi đẩy trực tiếp bằng `source: 'FILE_UPLOAD'` (`PUT` binary + `Content-Range`) thay vì `PULL_FROM_URL` (vốn bị TikTok từ chối vì `res.cloudinary.com` không phải domain đã xác minh).
- Kiểm thử: `npm --prefix backend run build` (0 lỗi).
