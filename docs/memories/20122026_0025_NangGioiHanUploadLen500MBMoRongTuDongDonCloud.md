### 2026-12-20 00:25 (GMT+7) — Nâng giới hạn upload lên 500MB & Mở rộng tự động dọn Cloudinary khi xóa bài (`mediaUrl`, `mediaUrls`, `thumbnailUrl`)

- **Thay đổi:**
  - `SocialSchedulerTab.tsx`, `marketing.controller.ts`, `marketing.service.ts`: Nâng giới hạn tệp video lên **`500MB`** để hỗ trợ các video `.MOV` quay từ iPhone (`~293.8MB`).
  - `marketing.service.ts` (`deletePost`, `bulkDeletePosts`, `cleanupCloudinaryMediaIfUnused`): Mở rộng tự động xóa trên Cloudinary cho toàn bộ `mediaUrl`, `mediaUrls` (album/carousel) và `youtubeOptions.thumbnailUrl` ngay khi xóa 1 bài hoặc xóa hàng loạt (chỉ giữ lại nếu còn bài đăng khác đang dùng chung URL đó).
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi), `npx --prefix backend tsc --noEmit` (0 lỗi).
