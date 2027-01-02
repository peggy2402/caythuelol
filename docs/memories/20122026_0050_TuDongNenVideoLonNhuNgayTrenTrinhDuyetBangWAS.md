### 2026-12-20 00:50 (GMT+7) — Tự động nén video lớn (`> 95MB`, như `.MOV` `280MB+`) ngay trên trình duyệt bằng `@ffmpeg/ffmpeg` WASM

- **Thay đổi:**
  - `package.json`: Cài đặt `@ffmpeg/ffmpeg` (`^0.12.15`) và `@ffmpeg/util` (`^0.12.2`).
  - `src/lib/video-compressor.ts`: Tạo helper `compressVideoForUpload` dùng `@ffmpeg/core@0.12.6` single-thread (không yêu cầu header `SharedArrayBuffer`), tự đọc thời lượng video để tính bitrate tối ưu (H.264 / AAC, tối đa 1080p, `+faststart`) nhằm nén các video `> 95MB` xuống mục tiêu `~82MB` (nằm gọn dưới ngưỡng `100MB` của Cloudinary Free).
  - `src/app/(dashboard)/admin/marketing/components/SocialSchedulerTab.tsx`: Khi người dùng đăng/lên lịch video `> 95MB`, tự động nén trên trình duyệt kèm thanh tiến trình `%`, sau đó mới đẩy phân mảnh `10MB`/mảnh trực tiếp lên Cloudinary.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).
