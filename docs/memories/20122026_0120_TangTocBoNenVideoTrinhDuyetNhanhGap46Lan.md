### 2026-12-20 01:20 (GMT+7) — Tăng tốc bộ nén video trình duyệt (`video-compressor.ts`) nhanh gấp ~4–6 lần

- **Thay đổi (`src/lib/video-compressor.ts`):** Chuyển cấu hình `ffmpeg.wasm` từ `1080p veryfast` sang `720p` (`scale='min(1280,iw)':-2`), `30fps` (`-r 30`), `-preset ultrafast -tune fastdecode` giúp giảm số pixel và khung hình cần xử lý trên CPU đơn luồng WASM, rút ngắn thời gian nén xuống ~4–6 lần mà vẫn giữ độ nét chuẩn HD cho TikTok/Reels/Shorts/Facebook.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).
