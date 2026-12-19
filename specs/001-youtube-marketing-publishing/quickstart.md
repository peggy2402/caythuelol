# Quickstart & Validation Guide: YouTube Marketing Auto-Publishing

**Feature**: `001-youtube-marketing-publishing`

## Prerequisites

1. In Google Cloud Console:
   - Enable **YouTube Data API v3** in the project.
   - Add `https://www.leorankgg.vn/admin/marketing` (and `http://localhost:3000/admin/marketing` for local testing) to **Authorized redirect URIs** of the OAuth 2.0 Web Client.
   - If OAuth Consent Screen is in **Testing** mode, add the YouTube channel's Google email under **Test users**.

## Validation Scenarios

### Scenario 1: 1-Click Connect YouTube Channel
1. Navigate to `/admin/marketing?tab=channels`.
2. Open the **YouTube OAuth 1-Click** card, enter Client ID, Client Secret, and Redirect URI, then save.
3. Click **Kết nối YouTube (1-Click)**, authorize `youtube.upload` and `youtube.readonly` on Google's consent screen.
4. **Expected**: Redirects back to `/admin/marketing`, exchanges code automatically, and displays the YouTube channel card (`YOUTUBE` badge, channel name, avatar, active status).

### Scenario 2: Validation Gate for Non-Video Posts
1. Open `/admin/marketing?tab=scheduler`.
2. Select a `YOUTUBE` account, leave media type as `TEXT` or `IMAGE`, and attempt to publish or schedule.
3. **Expected**: Both UI and `POST /api/marketing/posts` reject the request with a clear Vietnamese message stating YouTube only supports video content.

### Scenario 3: Publish Video / Shorts & Verify Result Link
1. Select a `YOUTUBE` account (optionally alongside `TIKTOK`), upload/attach an `.mp4` video.
2. Fill YouTube title, description, tags, and `privacyStatus` (use `unlisted` or `private` during test).
3. Click **Đăng ngay** (or schedule 1 minute ahead).
4. **Expected**: Post transitions to `PUBLISHED`, `results` contains the YouTube video ID and clickable `https://www.youtube.com/watch?v=...` link, and video appears in YouTube Studio.

### Scenario 4: Build & Typecheck Gates
```bash
npx tsc --noEmit
npm --prefix backend run build
npx --prefix backend tsc --noEmit
```
All three commands must exit with code `0`.
