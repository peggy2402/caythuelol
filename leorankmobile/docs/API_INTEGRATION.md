# LeoRank Mobile — API & Realtime Integration

## 1. Base URL & Environment Strategy

All HTTP calls route through `apiClient` (`src/core/api/client.ts`) using validated configuration from `src/core/config/env.ts`:

| Variable | Purpose | Default |
| --- | --- | --- |
| `EXPO_PUBLIC_APP_ENV` | Runtime environment (`development` \| `staging` \| `production`) | `production` (or `development` in `__DEV__`) |
| `EXPO_PUBLIC_SITE_URL` | Public HTTPS site URL proxying `/api/*` | `https://www.leorank.site` |
| `EXPO_PUBLIC_SOCKET_URL` | Optional Socket.IO endpoint override (e.g. local LAN testing) | Falls back to `EXPO_PUBLIC_SITE_URL` |
| `EXPO_PUBLIC_API_TIMEOUT_MS` | HTTP request timeout in ms (`3000`–`60000`) | `15000` |

> **Security note:** Never store private API keys or backend secrets in `EXPO_PUBLIC_*` variables. Internal backend hostnames must never be exposed in user-facing UI.

---

## 2. Authentication & Interceptors

- **Token storage:** Access JWT is persisted exclusively in **iOS Keychain / Android Keystore** via `secureStorage` (`src/core/storage/secure-storage.ts`) with `AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY`.
- **Auth interceptor (`auth.interceptor.ts`):** Automatically attaches `Authorization: Bearer <token>` when `auth !== false`.
- **401 handling:** When an authenticated endpoint responds with HTTP `401`, `apiClient` invokes the registered unauthorized handler (`useAuthStore.getState().handleUnauthorized()`), clearing stored credentials, disconnecting Socket.IO, resetting feature stores, and redirecting to `/(auth)/login`.
- **Google Sign-In (PKCE S256):** Uses `/api/desktop/auth/google/start` + `/api/desktop/auth/google/exchange` with `expo-crypto` SHA-256 challenge and `expo-web-browser` system auth session (`leorank://auth-callback`).

---

## 3. Existing NestJS Backend Contracts Preserved

| Feature Service | Method & Path | Purpose |
| --- | --- | --- |
| `auth.service.ts` | `POST /api/auth/login` | Identifier + password sign-in |
| `auth.service.ts` | `POST /api/desktop/auth/google/start` | Start PKCE Google OAuth session |
| `auth.service.ts` | `POST /api/desktop/auth/google/exchange` | Exchange PKCE verifier for JWT + user |
| `auth.service.ts` | `GET /api/user/profile` | Refresh authenticated user profile & balances |
| `order.service.ts` | `GET /api/orders` | List Customer orders (multi-game) |
| `order.service.ts` | `GET /api/boosters/my-orders` | List Booster assigned orders |
| `order.service.ts` | `GET /api/boosters/market` | List open Booster market jobs |
| `order.service.ts` | `POST /api/boosters/jobs/:id/claim` | Claim a market job |
| `order.service.ts` | `GET /api/boosters/stats` | Fetch Booster KPI summary |
| `order.service.ts` | `GET /api/orders/:id` | Fetch single order detail |
| `chat.service.ts` | `GET /api/orders/:id/messages` | List order chat messages |
| `chat.service.ts` | `POST /api/orders/:id/messages` | Send text message in order chat |
| `chat.service.ts` | `POST /api/orders/:id/messages/read` | Mark order chat messages as read |
| `notification.service.ts` | `GET /api/notifications` | List notifications |
| `notification.service.ts` | `PATCH /api/notifications/:id/read` | Mark single notification read |
| `notification.service.ts` | `PATCH /api/notifications` | Mark all notifications read |
| `wallet.service.ts` | `GET /api/wallet` + `GET /api/transactions` | Fetch wallet balances and recent transactions |

---

## 4. Realtime Socket.IO Events

Managed by `src/infrastructure/realtime/socket.client.ts`:
- Connects with `{ auth: { token }, transports: ['websocket', 'polling'] }`.
- On connect: emits `join_user` with `userId`.
- On order chat mount: emits `join_order` with `orderId` and listens to `new_message` and `receive_message` (normalized via the single canonical `mapChatMessage` mapper in `chat.service.ts`).
- On unmount: emits `leave_order` and removes listeners cleanly.
