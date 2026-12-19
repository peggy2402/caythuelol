# Data Model: YouTube Marketing Auto-Publishing

**Feature**: `001-youtube-marketing-publishing`
**Date**: 2026-12-18

## 1. `SocialPlatform` Enum Extension

- **Location**: `backend/src/database/schemas/SocialPost.ts`, `backend/src/database/schemas/SocialAccount.ts`, `src/app/(dashboard)/admin/marketing/types.ts`
- **Change**: Add `'YOUTUBE'` to `SocialPlatform`:
  `'FACEBOOK' | 'INSTAGRAM' | 'X' | 'TIKTOK' | 'THREADS' | 'YOUTUBE'`

## 2. `SocialAccount` (Existing Collection — No Breaking Changes)

Reuses existing encrypted credential fields in `backend/src/database/schemas/SocialAccount.ts`:
- `platform`: `'YOUTUBE'`
- `externalId`: YouTube Channel ID (`UC...`)
- `name`: YouTube Channel Title
- `avatarUrl`: Channel thumbnail URL (`snippet.thumbnails.default.url` / `medium`)
- `accessTokenEnc`: Encrypted Google OAuth2 access token
- `refreshTokenEnc`: Encrypted Google OAuth2 refresh token
- `tokenExpiresAt`: Access token expiration timestamp
- `isActive`: Boolean flag
- `metadata`: Optional `{ customUrl?: string; subscriberCount?: string }`

## 3. `SocialPost` (`youtubeOptions` Extension)

- **Location**: `backend/src/database/schemas/SocialPost.ts`
- **New Subdocument `IYouTubePostOptions`**:
  - `title?: string` — Max 100 characters (falls back to `post.title` or first 100 chars of `caption`)
  - `privacyStatus?: 'public' | 'unlisted' | 'private'` — Default `'public'`
  - `tags?: string[]` — Optional keyword tags (trimmed, empty entries removed)
  - `thumbnailUrl?: string` — Optional custom thumbnail image URL
  - `madeForKids?: boolean` — Default `false` (`selfDeclaredMadeForKids`)

### Validation Rules
- If `platforms` or resolved `targetAccountIds` includes `'YOUTUBE'`:
  - `mediaType` MUST be `'VIDEO'` AND `mediaUrl` MUST be a non-empty valid HTTP(S) URL.
  - `youtubeOptions.title` (if provided) MUST be trimmed and <= 100 characters (truncated safely on publish if needed).
  - `caption` (used as YouTube `snippet.description`) truncated safely to <= 5,000 characters on publish.
  - `privacyStatus` MUST be one of `'public' | 'unlisted' | 'private'`.

## 4. `Setting` (`youtube_oauth_app_config`)

Stored in existing `Setting` collection under key `'youtube_oauth_app_config'`:
- `clientId`: Google OAuth Client ID (string)
- `clientSecretEnc`: AES-GCM encrypted Google OAuth Client Secret
- `redirectUri`: OAuth callback URL (defaults to `'https://www.leorankgg.vn/admin/marketing'`)
- `updatedAt`: ISO timestamp
