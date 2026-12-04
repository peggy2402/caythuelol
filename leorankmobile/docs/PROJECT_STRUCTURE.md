# LeoRank Mobile — Project Structure

```text
leorankmobile/
├── app/                              # Expo Router entry points ONLY (thin route wrappers)
│   ├── _layout.tsx                   # Root providers, ErrorBoundary, AuthGuard, native Stack
│   ├── (auth)/
│   │   ├── _layout.tsx
│   │   └── login.tsx                 # Renders LoginScreen
│   ├── (tabs)/
│   │   ├── _layout.tsx               # Bottom Tabs with live unread badge
│   │   ├── index.tsx                 # Renders DashboardScreen
│   │   ├── orders.tsx                # Renders OrdersScreen
│   │   ├── notifications.tsx         # Renders NotificationsScreen
│   │   └── account.tsx               # Renders AccountWalletScreen
│   └── order/
│       └── [id].tsx                  # Renders OrderDetailScreen (Order summary + realtime chat)
│
├── assets/                           # App icon, splash, and static images
│   └── logo.png
│
├── src/
│   ├── core/                         # App-wide foundation (zero feature imports)
│   │   ├── api/                      # Centralized HTTP client & interceptors
│   │   │   ├── interceptors/
│   │   │   │   ├── auth.interceptor.ts
│   │   │   │   └── error.interceptor.ts
│   │   │   ├── types/api.types.ts
│   │   │   ├── client.ts
│   │   │   └── index.ts
│   │   ├── config/env.ts             # Validated environment config (dev/staging/prod)
│   │   ├── errors/                   # AppError & normalized error codes
│   │   ├── logger/logger.ts          # Structured logger with secret redaction
│   │   ├── platform/                 # iOS / Android capability adapters (.ios.ts / .android.ts)
│   │   └── storage/secure-storage.ts # iOS Keychain / Android Keystore wrapper
│   │
│   ├── design-system/                # Centralized visual language
│   │   ├── colors/palette.ts         # Dark & Light color palettes
│   │   ├── typography/typography.ts  # Font sizes, weights, line heights
│   │   ├── spacing/spacing.ts        # Spacing, radii, platform shadows
│   │   ├── themes/theme.ts           # Composed dark/light theme objects
│   │   └── index.ts
│   │
│   ├── infrastructure/               # External service adapters
│   │   └── realtime/socket.client.ts # Authenticated Socket.IO lifecycle
│   │
│   ├── shared/                       # Cross-feature reusable building blocks
│   │   ├── components/
│   │   │   ├── feedback/ErrorBoundary.tsx
│   │   │   ├── native-button/        # Platform-specific button (.ios.tsx / .android.tsx)
│   │   │   └── ui/                   # Badge, ConfirmModal, EmptyState
│   │   ├── constants/games.ts        # Multi-game All-to-All catalog & label helpers
│   │   ├── types/common.types.ts     # Shared UserRole, Tone, ActionResult
│   │   └── utils/formatters.ts       # Hoisted Intl VND, date & time formatters
│   │
│   └── features/                     # Isolated business feature modules
│       ├── authentication/           # Login, Google PKCE, profile hydration, auth store
│       ├── orders/                   # Dashboard, customer/booster orders, booster job market
│       ├── chat/                     # Order detail + realtime chat hook, mapper & bubbles
│       ├── notifications/            # Notifications list, unread badge, mark-read
│       └── wallet/                   # Wallet balance, transactions, account & logout
│
├── tests/
│   └── unit/                         # Fast Node TypeScript unit tests (config, API, mappers, formatters)
│
├── docs/                             # Engineering documentation
│   ├── ARCHITECTURE.md
│   ├── PROJECT_STRUCTURE.md
│   ├── CODING_STANDARDS.md
│   ├── API_INTEGRATION.md
│   └── PLATFORM_GUIDELINES.md
│
├── app.json                          # Expo CNG native config (bundle ID, package, plugins, scheme)
├── eas.json                          # EAS Build profiles (development, preview, production)
├── babel.config.js                   # Babel preset (expo SDK 58)
├── tsconfig.json                     # Strict TypeScript config + @/* path alias
└── package.json
```

## When to Create a New Module

- **New business domain** (e.g. `payments`, `promotions`, `reviews`, `boosters`): create `src/features/<feature-name>/` with only the subdirectories it actually uses (`types/`, `services/`, `stores/` or `hooks/`, `components/`, `screens/`, `index.ts`), then expose thin route files under `app/`.
- **Reusable UI primitive** used across 2+ features with no business types: add to `src/shared/components/ui/`.
- **Platform-divergent UI**: create a folder under `src/shared/components/<component-name>/` with `<Name>.ios.tsx`, `<Name>.android.tsx`, `<Name>.tsx`, and `index.ts`.
- **External SDK** (analytics, push notifications, Sentry): add an adapter under `src/infrastructure/<service>/` so features never depend directly on third-party SDK APIs.
