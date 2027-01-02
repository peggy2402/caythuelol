### 2026-12-14 00:29 (GMT+7) — Nâng cấp Multi-Format Publisher (Text, Ảnh đơn, Album/Carousel, Video, Reel, Story 24h, Link)

- **Schema & Types (`backend/src/database/schemas/SocialPost.ts`, `src/app/(dashboard)/admin/marketing/types.ts`):** Bổ sung `postFormat`, `mediaUrls[]`, `linkUrl`.
- **Backend (`backend/src/modules/marketing/marketing.service.ts`):** Nâng cấp `createPost()` và `publishToFacebook()` hỗ trợ đăng **Album/Carousel nhiều ảnh** (`attached_media`), **Story 24h** (`/photo_stories`), và **Link Post** (`/feed` kèm `link`).
- **Frontend (`src/app/(dashboard)/admin/marketing/components/SocialSchedulerTab.tsx`):** Thêm bảng **Chọn định dạng bài đăng** 7 định dạng (Text, Ảnh đơn, Album/Carousel, Video, Reel/Short, Story 24h, Chia sẻ Link) kèm gợi ý nền tảng hỗ trợ, trình tải nhiều ảnh (2–10 ảnh) có thumbnail preview cho Carousel và ô nhập URL cho Link Post.
- Kiểm thử: `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi).
