# Research: YouTube Marketing Auto-Publishing

**Feature**: `001-youtube-marketing-publishing`
**Date**: 2026-12-18

## 1. YouTube Data API v3 Upload Strategy

- **Decision**: Use Google's **YouTube Data API v3** resumable upload endpoint (`POST https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status`) by streaming/downloading the video from the post's `mediaUrl` (Cloudinary/URL) and uploading chunks/buffer to YouTube.
- **Rationale**: YouTube Data API v3 has no `PULL_FROM_URL` mode; media bytes must be sent to Google's upload URI. Resumable upload handles both small Shorts and larger HD videos reliably, returns the created `video.id` (`https://www.youtube.com/watch?v=<id>`), and supports `snippet.title` (<= 100 chars), `snippet.description` (<= 5,000 chars), `snippet.tags`, and `status.privacyStatus` (`public` | `unlisted` | `private`) + `status.selfDeclaredMadeForKids`.
- **Alternatives considered**: Using third-party aggregators (Buffer/Zapier) — rejected because LeoRank already manages encrypted OAuth credentials, scheduling, and multi-channel publishing natively in `MarketingService`.

## 2. OAuth 2.0 & Auto-Refresh Token Lifecycle

- **Decision**: Follow the exact 1-Click OAuth pattern already used by TikTok and Threads in `backend/src/modules/marketing/marketing.service.ts`:
  - `YOUTUBE_OAUTH_SETTING_KEY = 'youtube_oauth_app_config'` storing `clientId`, `clientSecretEnc` (AES-GCM encrypted via existing `EncryptionUtil`), and `redirectUri` (with env fallbacks `YOUTUBE_CLIENT_ID` / `GOOGLE_CLIENT_ID`, `YOUTUBE_CLIENT_SECRET` / `GOOGLE_CLIENT_SECRET`).
  - Authorization URL requests scopes `https://www.googleapis.com/auth/youtube.upload` and `https://www.googleapis.com/auth/youtube.readonly`, with `access_type=offline` and `prompt=consent` so Google always returns a `refresh_token`.
  - On callback (`POST /api/marketing/youtube/oauth/exchange`), exchange `code` at `https://oauth2.googleapis.com/token`, fetch channel info via `GET https://www.googleapis.com/youtube/v3/channels?part=snippet&mine=true`, and upsert into `SocialAccount` (`platform: 'YOUTUBE'`).
  - Before any upload or status check, automatically refresh `access_token` using `refresh_token` when `tokenExpiresAt` is within 5 minutes (or missing), updating `accessTokenEnc` and `tokenExpiresAt`.
- **Rationale**: Consistent with TikTok/Threads UX in `/admin/marketing?tab=channels`, avoids manual token copy-paste, and keeps credentials encrypted at rest.
- **Alternatives considered**: Reusing the end-user Google Login token — rejected because user login only asks `openid email profile`, not `youtube.upload`, and admins may connect a separate brand YouTube channel.

## 3. Quota, Verification & Thumbnail Error Handling

- **Decision**:
  - Default YouTube upload quota is 100 `videos.insert` calls/day; surface clear Vietnamese error messages for `quotaExceeded` / `uploadLimitExceeded`, `invalid_grant` (revoked token -> prompt reconnect), and missing channel (`channels.items` empty).
  - If `youtubeOptions.thumbnailUrl` is provided, download image bytes and call `POST https://www.googleapis.com/upload/youtube/v3/thumbnails/set?videoId=<id>` after `videos.insert` succeeds. If thumbnail upload fails (e.g. channel not phone-verified or `403 forbidden`), do **not** fail the entire video publish result — keep `status: 'SUCCESS'` with `postId`/`postUrl` and append a non-blocking warning note in `error` or logs.
- **Rationale**: Prevents losing track of an already-uploaded YouTube video if optional thumbnail upload is rejected by channel permissions.

## 4. Video-Only Validation & Frontend Integration

- **Decision**:
  - Enforce video-only validation when `YOUTUBE` is in `platforms` or `targetAccountIds` on both Frontend (`SocialSchedulerTab.tsx`) and Backend (`marketing.service.ts` `createPost` / `updatePost` / `publishToYouTube`).
  - Add YouTube-specific metadata inputs (`youtubeOptions`) conditionally in `SocialSchedulerTab.tsx` only when at least one `YOUTUBE` platform/account is selected, keeping the composer clean for text/image posts.
- **Rationale**: Matches Spec FR-004/FR-005 and avoids confusing admins with YouTube fields when posting text to Facebook/Threads.
