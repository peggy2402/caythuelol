# LeoRank Mobile — Architecture Guide

## 1. Architectural Overview

**LeoRank Mobile** is a cross-platform React Native + Expo SDK 58 (TypeScript strict) application serving both **Customers** and **Boosters** across LeoRank's multi-game boosting marketplace (`LOL`, `VALORANT`, `TFT`, `WILDRIFT`, `AOV`).

The application follows a **Feature-Based Modular Architecture** layered cleanly around practical Clean Architecture boundaries:

```text
app/ (Expo Router — thin routes only)
   │
   ▼
src/features/* (Presentation screens, feature hooks, components, Zustand stores, feature services & mappers)
   │
   ├──► src/shared/* (Reusable UI primitives, native platform buttons, multi-game constants, formatters)
   ├──► src/design-system/* (Colors, typography, spacing, radius, shadows, themes)
   ├──► src/infrastructure/* (Socket.IO realtime client, external integrations)
   └──► src/core/* (Validated env config, HTTP API client + interceptors, AppError, logger, secure storage, platform)
```

---

## 2. Layer Responsibilities

### Routing Layer (`app/`)
- Managed exclusively by **Expo Router** (file-based native navigation).
- Route files (`app/(auth)/login.tsx`, `app/(tabs)/*.tsx`, `app/order/[id].tsx`) remain thin wrappers that wire navigation chrome and render feature screens from `src/features/*`.
- `app/_layout.tsx` hosts root providers (`GestureHandlerRootView`, `SafeAreaProvider`, `ErrorBoundary`), auth hydration, and route-group auth guarding.

### Feature Layer (`src/features/*`)
Each business capability is isolated under its own module:
- `authentication`: Password & Google PKCE S256 sign-in, session hydration, profile refresh, auth store.
- `orders`: Customer orders, Booster assigned orders, Booster job market, claim workflow, multi-game order cards, role-aware dashboard.
- `chat`: Order detail header + realtime Socket.IO messaging (`useOrderChat` hook, single canonical message mapper, `MessageBubble`).
- `notifications`: Notification feed, unread badge state, optimistic mark-read & deep-link routing into orders.
- `wallet`: Wallet balances, escrow pending balance, recent transaction history, account settings & logout flow.

### Core Layer (`src/core/*`)
- `config/env.ts`: Startup environment validation (`development`, `staging`, `production`) using `EXPO_PUBLIC_*` variables and `app.json` extras without exposing private secrets.
- `api/`: Centralized `apiClient` built on Fetch with AbortController timeouts, typed request options, `auth.interceptor` (Bearer injection + centralized 401 session invalidation hook), and `error.interceptor` (consistent `AppError` normalization).
- `errors/app-error.ts`: Typed `AppError` with machine-readable error codes (`UNAUTHORIZED`, `FORBIDDEN`, `TIMEOUT`, `NETWORK_ERROR`, `VALIDATION_ERROR`, `API_ERROR`).
- `storage/secure-storage.ts`: Native encrypted token & session persistence backed by **iOS Keychain** and **Android Keystore** (`expo-secure-store`).
- `logger/logger.ts`: Structured logger with automatic token/secret redaction and silent production debug output.
- `platform/`: Explicit platform capability abstraction (`platform.ios.ts` / `platform.android.ts` / `platform.types.ts`).

### Design System (`src/design-system/*`) & Shared (`src/shared/*`)
- Centralized semantic dark/light color tokens, typography scale, spacing, radii, and platform-specific shadow/elevation helpers.
- Generic UI primitives (`ConfirmModal`, `Badge`, `EmptyState`, `ErrorBoundary`, platform-aware `NativeButton`) with zero imports from `src/features/*`.
- Multi-game All-to-All catalog (`src/shared/constants/games.ts`) and hoisted `Intl` formatters (`src/shared/utils/formatters.ts`).

### Infrastructure Layer (`src/infrastructure/*`)
- `realtime/socket.client.ts`: Authenticated Socket.IO connection manager bound to `env.socketUrl` and `secureStorage`.

---

## 3. Dependency Rules

1. **No upward imports:** `core/`, `design-system/`, and `shared/` MUST NEVER import from `features/` or `app/`.
2. **Feature isolation:** Features may import from `core/`, `design-system/`, `shared/`, `infrastructure/`, and public entry points (`index.ts`) of other features only when orchestrating cross-cutting navigation/auth state (never mutate another feature's internal store directly).
3. **Thin routes:** Files in `app/` contain no API calls, DTO mapping, or business logic.
4. **Domain purity:** Pure mappers, formatters, and game normalization helpers do not depend on React Native UI components, allowing fast unit testing in Node.
5. **Zero native browser/OS dialogs:** All confirmations use `@/shared/components/ui/ConfirmModal`; never call `Alert.alert`.
6. **Vector icons only:** All icons use `lucide-react-native` or `react-native-svg`; never use Unicode emojis as UI icons.

---

## 4. State Management Strategy

We use **Zustand** with strict per-domain store separation (avoiding competing state libraries and avoiding one monolithic store):

| Store | Scope | Responsibility |
| --- | --- | --- |
| `useAuthStore` | Global Auth | Session hydration, `authenticated`, `user`, password & Google PKCE sign-in, logout |
| `useOrdersStore` | Feature: `orders` | Customer/Booster orders, Booster job market, job claim lock, booster KPI stats |
| `useNotificationsStore` | Feature: `notifications` | Notification list, unread count derivation, optimistic mark-read |
| `useWalletStore` | Feature: `wallet` | Wallet available/pending balances and recent transactions |
| `useOrderChat` (hook) | Scoped Screen State | Order detail, realtime chat messages, Socket.IO room lifecycle, message composer |

When logging out or receiving a global HTTP `401`, every feature store exposes a `reset()` action invoked cleanly from a central session reset helper so no stale user data leaks between accounts.

---

## 5. Data Flow

```text
Screen / Hook
   │ calls action / service
   ▼
Feature Store / Hook (optimistic updates, loading/error states)
   │ calls typed endpoint service
   ▼
Feature Service (DTO normalization -> typed domain entities)
   │ calls apiClient.request()
   ▼
Core API Client (Auth Interceptor -> Fetch + Timeout -> Error Interceptor)
   │
   ▼
NestJS Backend (https://www.leorankgg.vn/api/*)
```

---

## 6. Platform Separation Strategy

- **Shared by default:** 95%+ of UI and 100% of business logic/services/stores are shared.
- **Simple differences:** Use `Platform.OS` / `Platform.select()` via `src/core/platform/` (keyboard avoiding behavior, shadow vs elevation, Keychain vs Keystore labels).
- **Genuine UI/behavioral differences:** Use React Native platform file extensions (`.ios.tsx` / `.android.tsx`), demonstrated in `src/shared/components/native-button/` (iOS spring opacity + haptic feedback vs Android Material ripple).
- **Native projects (`ios/` & `android/`):** Managed through **Expo Continuous Native Generation (CNG / Prebuild)** — see [PLATFORM_GUIDELINES.md](./PLATFORM_GUIDELINES.md).
