### 2026-12-18 23:56 (GMT+7) — Cài đặt Spec Kit & Tích hợp YouTube Data API v3 (OAuth 1-Click + Auto-Publish Video/Shorts)

- **Spec Kit & Governance:**
  - Khởi tạo `github/spec-kit` (`specify-cli` v1.5.2.dev0, integration `agy`) tạo `.agents/skills/speckit-*` và `.specify/`; chuẩn hóa `.specify/memory/constitution.md` (`v1.0.0`) từ `AGENTS.md`.
  - Lập bộ tài liệu đặc tả & thiết kế tại `specs/001-youtube-marketing-publishing/` (`spec.md`, `plan.md`, `research.md`, `data-model.md`, `contracts/youtube-marketing-api.md`, `quickstart.md`, `tasks.md`).
- **Backend (`backend/src/`):**
  - `database/schemas/SocialPost.ts` & `SocialAccount.ts`: Mở rộng `SocialPlatform` thêm `'YOUTUBE'` và thêm subdocument `youtubeOptions` (`title`, `privacyStatus`, `tags`, `thumbnailUrl`, `madeForKids`).
  - `modules/marketing/marketing.controller.ts` & `marketing.service.ts`: Thêm `GET/PUT youtube/oauth/config`, `POST youtube/oauth/exchange`, tự động refresh Google `access_token` bằng `refresh_token`, kiểm tra bắt buộc Video cho kênh YouTube, và triển khai `publishToYouTube` (resumable upload + gắn thumbnail tùy chọn không làm hỏng video chính + thông báo lỗi quota/auth tiếng Việt).
- **Frontend (`src/app/(dashboard)/admin/marketing/`):**
  - `types.ts`, `page.tsx`, `SocialPlatformIcon.tsx`, `SocialChannelsTab.tsx`, `SocialSchedulerTab.tsx`: Thêm card kết nối YouTube 1 chạm (Google OAuth), xử lý callback `?code=`, bộ lọc `YOUTUBE`, validate video-only và form cấu hình `youtubeOptions` (tiêu đề <= 100 ký tự, `public`/`unlisted`/`private`, tags, thumbnail, Made for Kids).
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi), `npx --prefix backend tsc --noEmit` (0 lỗi).
