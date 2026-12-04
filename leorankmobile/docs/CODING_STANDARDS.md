# LeoRank Mobile — Coding Standards

## 1. Naming Conventions

| Artifact | Convention | Example |
| --- | --- | --- |
| React Components & Screens | `PascalCase.tsx` | `OrderCard.tsx`, `LoginScreen.tsx` |
| Custom Hooks | `camelCase.ts` prefixed with `use` | `useOrderChat.ts` |
| Services | `kebab-case.service.ts` | `order.service.ts`, `auth.service.ts` |
| Zustand Stores | `kebab-case.store.ts` | `order.store.ts`, `auth.store.ts` |
| Types | `kebab-case.types.ts` | `order.types.ts`, `common.types.ts` |
| Utilities & Config | `kebab-case.ts` | `formatters.ts`, `secure-storage.ts` |
| Platform-specific files | `*.ios.ts(x)` / `*.android.ts(x)` | `NativeButton.ios.tsx`, `platform.android.ts` |
| Unit Tests | `*.test.ts` | `api-client.test.ts` |

---

## 2. Import Rules

- Always use the `@/` path alias (`@/core/...`, `@/design-system/...`, `@/shared/...`, `@/features/...`) instead of deep relative imports (`../../../`).
- Relative imports (`./`, `../`) are allowed **only inside the same module/feature folder**.
- Import from another feature's public `index.ts` only — never reach into another feature's internal `components/` or `services/` unless intentionally exported.
- Group imports in order:
  1. React / React Native
  2. Expo & third-party libraries
  3. Internal `@/` imports (`core` -> `design-system` -> `shared` -> `infrastructure` -> `features`)
  4. Local relative imports

---

## 3. TypeScript Standards

- `strict: true` is mandatory in `tsconfig.json`.
- Avoid `any`. Use `unknown` with runtime type narrowing helpers (`asRecord`, `asString`, `asNumber`) when normalizing untrusted backend JSON payloads.
- Use `import type` for type-only imports so Metro/Hermes strips them cleanly.
- Every service method and store action must have explicit input and return types.

---

## 4. React Native Performance & UI Rules

- **Lists:** Use `@shopify/flash-list` for large scrollable lists; wrap row components in `React.memo`; stabilize `renderItem` and `onPress` with `useCallback`.
- **Styling:** Always use `StyleSheet.create()` backed by tokens from `@/design-system`. Avoid inline object allocations inside hot list items.
- **Images:** Use `expo-image` instead of React Native's default `Image`.
- **Touchables:** Use `Pressable` or `NativeButton` instead of legacy `TouchableOpacity`.
- **Conditional rendering:** Use explicit ternaries (`cond ? <A /> : null`) instead of falsy `&&` to prevent stray string/number crashes outside `<Text>`.
- **No native alert popups:** Never use `Alert.alert`; use `@/shared/components/ui/ConfirmModal` for confirmations and inline feedback banners for status updates.
- **No emoji icons:** Always use `lucide-react-native` vector icons with explicit `size` and `color`.
- **Multi-game discipline:** Never hardcode single-game terminology (`LP`, `Tướng`, `Top/Mid/Bot`); read dynamically from `getGameMeta(gameCode)` in `@/shared/constants/games`.

---

## 5. Error Handling & Logging

- All network and HTTP errors must be normalized into `AppError` (`@/core/errors`).
- Never swallow unexpected errors silently without updating loading/error state or logging via `@/core/logger`.
- Never log JWT tokens, passwords, or PKCE verifiers — `logger` automatically redacts sensitive keys.
