3. 2026-02-27 — UI Redesign, I18n & Google Auth

- **UI/UX Overhaul:**
  - Refactored Homepage (`page.tsx`) with "Esports/Cinematic" style using TailwindCSS 4.
  - Switched font to **Be Vietnam Pro** for better Vietnamese typography.
  - Implemented **Internationalization (i18n)** system (Context API) supporting VI, EN, KR, JP.
  - Updated all main pages (Home, Login, Register, Dashboard) to use dynamic translations.

- **Authentication:**
  - Integrated **Google OAuth** login flow (`/api/auth/google`).
  - Added `google-callback` page to handle JWT storage from social login.

- **Infrastructure & Fixes:**
  - Updated `next.config.ts` to allow Google Avatar images and ignore ESLint during build.
  - Fixed `mongoose` version issues and created `Transaction` model.
  - Addressed hydration mismatch warnings and Next.js security updates.
