---

description: "Task list for YouTube Marketing Auto-Publishing"
---

# Tasks: YouTube Marketing Auto-Publishing

**Input**: Design documents from `/specs/001-youtube-marketing-publishing/`
**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/youtube-marketing-api.md`

## Phase 1: Foundational (Schemas & Shared Types)

- [X] T001 [P] Extend `SocialPlatform` enum with `'YOUTUBE'` and add `youtubeOptions` (`IYouTubePostOptions`) to `backend/src/database/schemas/SocialPost.ts` (`data-model.md`: `SocialPost.youtubeOptions`)
- [X] T002 [P] Extend `SocialPlatform` with `'YOUTUBE'` and `youtubeOptions` in `src/app/(dashboard)/admin/marketing/types.ts`

---

## Phase 2: User Story 1 — Kết nối & Quản lý Kênh YouTube 1-Click (Priority: P1)

**Goal**: Allow admins to configure Google YouTube OAuth credentials, connect YouTube channels via 1-Click OAuth, and auto-refresh expired access tokens.

- [X] T003 [US1] Add YouTube OAuth config helpers (`getYouTubeOAuthConfig`, `saveYouTubeOAuthConfig`, `exchangeYouTubeOAuthCode`, `refreshYouTubeToken`) in `backend/src/modules/marketing/marketing.service.ts` (`data-model.md`: `Setting.youtube_oauth_app_config`, `SocialAccount`)
- [X] T004 [US1] Add `GET /youtube/oauth/config`, `PUT /youtube/oauth/config`, and `POST /youtube/oauth/exchange` endpoints in `backend/src/modules/marketing/marketing.controller.ts` (`contracts/youtube-marketing-api.md`)
- [X] T005 [P] [US1] Add `'YOUTUBE'` SVG icon in `src/app/(dashboard)/admin/marketing/components/SocialPlatformIcon.tsx`
- [X] T006 [US1] Add `'YOUTUBE'` platform option and YouTube 1-Click OAuth configuration/connect card in `src/app/(dashboard)/admin/marketing/components/SocialChannelsTab.tsx`
- [X] T007 [US1] Handle Google OAuth `?code=` callback for YouTube in `src/app/(dashboard)/admin/marketing/page.tsx`

---

## Phase 3: User Story 2 & 3 — Đăng Video / YouTube Shorts, Thumbnail & Validation (Priority: P1/P2)

**Goal**: Validate video-only posts for YouTube, upload video/Shorts via YouTube Data API v3 resumable upload, optionally attach custom thumbnail, and expose YouTube metadata fields in `SocialSchedulerTab.tsx`.

- [X] T008 [US2] Add `VALID_PLATFORMS` `'YOUTUBE'`, video-only validation in `createPost`/`updatePost`, and `publishToYouTube` (resumable upload + `thumbnails.set` fallback + Vietnamese quota/auth errors) in `backend/src/modules/marketing/marketing.service.ts`
- [X] T009 [US2] Add `'YOUTUBE'` platform filter/selector, video-only validation, and conditional `youtubeOptions` form fields (title <= 100, privacyStatus, tags, thumbnailUrl, madeForKids) in `src/app/(dashboard)/admin/marketing/components/SocialSchedulerTab.tsx`

---

## Phase 4: Polish & Verification

- [X] T010 Verify `npx tsc --noEmit`, `npm --prefix backend run build`, and `npx --prefix backend tsc --noEmit` pass with 0 errors
- [X] T011 Mark all completed tasks in `tasks.md`, update `memories.md`, commit and push to `origin/dev`
