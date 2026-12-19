# Implementation Plan: YouTube Marketing Auto-Publishing

**Branch**: `001-youtube-marketing-publishing` | **Date**: 2026-12-18 | **Spec**: [spec.md](./spec.md)

## Summary

Integrate `YOUTUBE` as a first-class social publishing channel in `/admin/marketing`, reusing LeoRank's existing 1-Click OAuth + AES-GCM encrypted token storage + Scheduler pipeline. Admins connect one or more YouTube channels via Google OAuth 2.0 (`youtube.upload`, `youtube.readonly`, offline `refresh_token`), compose/schedule Video or YouTube Shorts posts with title/description/tags/privacy/optional thumbnail, and publish automatically via YouTube Data API v3 resumable upload.

## Technical Context

**Language/Version**: TypeScript 5.x (Next.js 15 App Router frontend + NestJS backend)
**Primary Dependencies**: Next.js, NestJS, Mongoose, `lucide-react`, `sonner`, native `fetch` (Google OAuth2 & YouTube Data API v3 REST)
**Storage**: MongoDB (`SocialAccount`, `SocialPost`, `Setting` via Mongoose) + Cloudinary media URLs
**Testing**: `npx tsc --noEmit`, `npm --prefix backend run build`, `npx --prefix backend tsc --noEmit`, NestJS unit tests (if applicable)
**Target Platform**: Web (Admin Dashboard `360px`–`1440px+`) + Linux/Render Node.js backend
**Project Type**: Full-stack web application (`src/` Next.js + `backend/` NestJS)
**Performance Goals**: Resumable video upload without blocking event loop; automatic token refresh within 5 minutes of expiry
**Constraints**: Video-only requirement for YouTube; 100-char title & 5,000-char description limits; 100 uploads/day default YouTube API quota; encrypted secrets at rest
**Scale/Scope**: Admin Marketing module (`SocialChannelsTab`, `SocialSchedulerTab`, `SocialPlatformIcon`, `MarketingService`, `MarketingController`, `SocialPost` schema)

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- **I. Multi-Game All-to-All Architecture**: N/A for Marketing channel itself, no game-hardcoding introduced. PASS.
- **II. Custom Gaming UI & Zero-Emoji Policy**: All new YouTube UI elements, badges, and delete/disconnect confirmations MUST use `lucide-react` icons, `sonner` toasts, and custom Portal modals (no `alert`/`confirm`/`prompt`, no emoji icons). PASS.
- **III. Multi-Device Responsive & Mobile-First UX**: YouTube OAuth card, channel badge, and YouTube metadata fields in `SocialSchedulerTab` MUST follow responsive stacking (`360px`–`1440px+`) with `16px` (`text-base`) inputs on mobile and `40–44px` touch targets. PASS.
- **IV. Financial Integrity, Security & Zero-Defect QA**: Google OAuth `clientSecret`, `access_token`, and `refresh_token` MUST be encrypted via `EncryptionUtil` and never returned raw in GET responses. Strict Admin + `marketing` permission guard preserved. PASS.
- **V. Code Modularity & Component Reuse**: Reuse `SocialAccount`, `SocialPost`, `SocialPlatformIcon`, `EncryptionUtil`, and existing OAuth config/exchange patterns from TikTok/Threads. PASS.
- **Production Protection**: Work stays on `dev`, verified before push, and merged to `main` only after explicit user confirmation. PASS.

## Project Structure

### Documentation (this feature)

```text
specs/001-youtube-marketing-publishing/
├── plan.md              # This file (/speckit-plan command output)
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/           # Phase 1 output
│   └── youtube-marketing-api.md
└── tasks.md             # Phase 2 output (/speckit-tasks command)
```

### Source Code (repository root)

```text
backend/src/
├── database/schemas/
│   └── SocialPost.ts                         # Extend SocialPlatform with 'YOUTUBE' + youtubeOptions subdoc
└── modules/marketing/
    ├── marketing.controller.ts               # Add GET/PUT youtube/oauth/config & POST youtube/oauth/exchange
    └── marketing.service.ts                  # Add YouTube OAuth, refreshYouTubeToken, publishToYouTube, video validation

src/app/(dashboard)/admin/marketing/
├── types.ts                                  # Extend SocialPlatform & SocialPostItem with youtubeOptions
├── page.tsx                                  # Handle YouTube OAuth callback query param if needed
└── components/
    ├── SocialPlatformIcon.tsx                # Add YOUTUBE SVG icon
    ├── SocialChannelsTab.tsx                 # Add YOUTUBE option + YouTube 1-Click OAuth config & connect card
    └── SocialSchedulerTab.tsx                # Add YOUTUBE filter/chip, video-only validation, youtubeOptions inputs
```

**Structure Decision**: Extend the existing `backend/src/modules/marketing/` and `src/app/(dashboard)/admin/marketing/` modules directly so YouTube shares the exact same `SocialAccount`, `SocialPost`, Scheduler cron, and Admin UI tabs as Facebook, Instagram, TikTok, and Threads.

## Complexity Tracking

No Constitution violations or extra architectural layers required.
