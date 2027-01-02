### 2026-12-20 00:20 (GMT+7) — Triển khai cơ chế Upload Phân Mảnh Trực Tiếp (Chunked Direct-to-Cloudinary) cho Marketing Studio & Scheduler

- **Kiến trúc chuẩn các nền tảng lớn (YouTube / TikTok / Meta / Cloudinary CDN):**
  - Trình duyệt gọi `POST /api/admin/marketing/upload-signature` (`marketing.controller.ts` & `marketing.service.ts`) để nhận chữ ký ngắn hạn `cloudinary.utils.api_sign_request(...)` (giữ bí mật `CLOUDINARY_API_SECRET` trên server).
  - Sau đó trình duyệt dùng `file.slice()` cắt tệp thành từng mảnh **10MB**, đẩy **trực tiếp lên Cloudinary** (`https://api.cloudinary.com/v1_1/<cloudName>/<resourceType>/upload`) kèm header `X-Unique-Upload-Id` và `Content-Range`, tự động thử lại tối đa 3 lần nếu rớt mạng giữa chừng, và tự động chuyển `.mov`/`.webm` sang `.mp4`.
  - Hoàn toàn không đi qua RAM server NestJS trên Render, loại bỏ lỗi `413 Payload Too Large` / timeout, kèm thanh tiến trình `%` (`chunkIndex/totalChunks`) theo thời gian thực trong `SocialSchedulerTab.tsx`.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi), `npx --prefix backend tsc --noEmit` (0 lỗi).
