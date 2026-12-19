# API Contracts: YouTube Marketing Auto-Publishing

**Base Path**: `/api/marketing` (Admin JWT + `marketing` permission guard)

## 1. YouTube OAuth App Configuration

### `GET /api/marketing/youtube/oauth/config`
Returns current OAuth app settings without exposing raw `clientSecret`.
- **Response `200`**:
  ```json
  {
    "success": true,
    "config": {
      "clientId": "123456-abc.apps.googleusercontent.com",
      "hasClientSecret": true,
      "clientSecretMasked": "GOCSPX-****xyz",
      "redirectUri": "https://www.leorankgg.vn/admin/marketing",
      "source": "db"
    }
  }
  ```

### `PUT /api/marketing/youtube/oauth/config`
Saves YouTube Google OAuth Client ID, encrypted Client Secret, and Redirect URI.
- **Request Body**:
  ```json
  {
    "clientId": "string",
    "clientSecret": "string (optional if already saved)",
    "redirectUri": "https://www.leorankgg.vn/admin/marketing"
  }
  ```
- **Response `200`**: `{ "success": true, "config": { ... } }`

### `POST /api/marketing/youtube/oauth/exchange`
Exchanges Google OAuth authorization `code` for tokens, queries `youtube/v3/channels?part=snippet&mine=true`, and upserts the YouTube channel into `SocialAccount`.
- **Request Body**:
  ```json
  {
    "code": "4/0A...",
    "redirectUri": "https://www.leorankgg.vn/admin/marketing"
  }
  ```
- **Response `200`**:
  ```json
  {
    "success": true,
    "account": {
      "_id": "...",
      "platform": "YOUTUBE",
      "externalId": "UC...",
      "name": "LeoRank Official",
      "avatarUrl": "https://...",
      "isActive": true
    }
  }
  ```
- **Error `400`**: Returned when Google account has no YouTube channel, OAuth code is invalid/expired, or credentials are missing.

## 2. Scheduler & Publishing Extensions

### `POST /api/marketing/posts` & `PATCH /api/marketing/posts/:id`
- Accepts `platforms: [..., "YOUTUBE"]`, `mediaType: "VIDEO"`, `mediaUrl: "https://..."`, and optional:
  ```json
  "youtubeOptions": {
    "title": "Video Title (<=100 chars)",
    "privacyStatus": "public",
    "tags": ["leorank", "valorant"],
    "thumbnailUrl": "https://...",
    "madeForKids": false
  }
  ```
- Returns `400 Bad Request` if `YOUTUBE` is targeted without `mediaType === 'VIDEO'` and a valid `mediaUrl`.

### `POST /api/marketing/posts/:id/publish-now`
- Executes `publishToYouTube` for each targeted active `YOUTUBE` account, refreshing expired access tokens automatically, uploading video via YouTube resumable upload, optionally uploading thumbnail, and storing `postId` + `postUrl` (`https://www.youtube.com/watch?v=<videoId>`) in `post.results`.
