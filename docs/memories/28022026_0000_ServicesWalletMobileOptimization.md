8. 2026-02-28 — Services, Wallet & Mobile Optimization

- **Services Page (`/services`):**
  - **Architecture:** Shifted to a "Booster First" booking flow (Select Booster -> Configure Service -> Pay).
  - **Mobile UI:** Implemented horizontal scrolling (carousel) for Boosters and Service Tabs to optimize for mobile screens.
  - **Features:** Added advanced filtering for Boosters (Rating, Orders), dynamic service configuration forms (Rank, Mastery, Placements, etc.), and integrated "Champion Select" modal.
  - **SEO:** Added JSON-LD Structured Data, `sitemap.ts`, and `robots.ts`.

- **Wallet System:**
  - **Backend:** Created `Transaction` model and `/api/wallet` endpoints (Deposit, History). Added a Mock Payment Confirm API for testing.
  - **Frontend:** Built `/dashboard/wallet` with real-time balance updates and transaction history table.

- **Boosters Page (`/boosters`):**
  - Redesigned with "Dark Premium" theme (Glassmorphism, Neon effects).
  - Added top navigation with User Info and Language Switcher.

- **Refactoring & Fixes:**
  - **ChampionModal:** Fixed mobile UX (added "Apply Filters" button) and z-index issues.
  - **I18n:** Expanded dictionary significantly to cover all service types and descriptions. Fixed `getNestedValue` crash.
  - **Hydration:** Fixed `bis_skin_checked` hydration mismatch caused by browser extensions.
