<!--
Sync Impact Report:
- Version change: uninitialized template -> 1.0.0 (initial ratification from AGENTS.md & project conventions)
- Modified principles:
  - [PRINCIPLE_1_NAME] -> I. Multi-Game All-to-All Architecture (NON-NEGOTIABLE)
  - [PRINCIPLE_2_NAME] -> II. Custom Gaming UI & Zero-Emoji Policy (NON-NEGOTIABLE)
  - [PRINCIPLE_3_NAME] -> III. Multi-Device Responsive & Mobile-First UX
  - [PRINCIPLE_4_NAME] -> IV. Financial Integrity, Security & Zero-Defect QA
  - [PRINCIPLE_5_NAME] -> V. Code Modularity & Component Reuse
- Added sections:
  - Additional Constraints & Production Protection
  - Development Workflow & Quality Gates
  - Governance
- Removed sections: None
- Follow-up TODOs: None
-->

# LEORANK (caythuelol) Constitution

## Core Principles

### I. Multi-Game All-to-All Architecture (NON-NEGOTIABLE)

LeoRank MUST operate as a Multi-Game Boosting Platform following an All-to-All (N-to-N) data and UI model across `LOL`, `VALORANT`, `AOV`, `TFT`, `WILDRIFT`, and future games.
- **1 Game -> N Services**: Each game MUST maintain independent service configs, rank/tier ladders, point units (`LP`, `RR`, `Sao`, `Điểm`), servers, lanes/roles, and champions/agents.
- **1 Booster -> N Games -> N Services**: A Booster MUST be able to activate and configure pricing, max rank, and specialties per game independently.
- **1 Customer -> N Orders**: Order lists (`/orders`, `/booster/my-orders`, `/admin/orders`, `/admin/disputes`, `/booster/jobs`) MUST display game + service name, support filtering by game, and dynamically derive terminology from `gameCode` (never hardcoding LOL-only terms like `LP`, `Tướng`, `OP.GG`, or `Đã cọc` for 100%-paid `RANK_BOOST` orders).

### II. Custom Gaming UI & Zero-Emoji Policy (NON-NEGOTIABLE)

All UI components MUST preserve LeoRank's Dark Gaming / Cyberpunk / Glassmorphism visual identity without browser-native or OS-inconsistent elements.
- **No Native Browser Dialogs**: `window.alert()`, `window.confirm()`, and `window.prompt()` are strictly forbidden. Use `sonner` toasts for status feedback and custom Portal-based modals (`@/components/ui/confirm-modal`, `@/components/ui/dialog`) with backdrop blur (`bg-black/80 backdrop-blur-md`), `ESC`/overlay close support, contextual icon badges, and loading spinners.
- **No Unicode Emoji Icons**: Unicode emojis (`🔒`, `🎮`, `⚡`, `🏆`, `✅`, `❌`, etc.) MUST NOT be used as UI icons. All UI icons MUST use `lucide-react` vector SVG components with explicit `size` and Tailwind color classes.

### III. Multi-Device Responsive & Mobile-First UX

Every page, card, modal, dropdown, table, and toolbar MUST be verified across Small Mobile (`360px`), Standard Mobile (`390px–430px`), Tablet (`768px`), Laptop (`1024px–1280px`), and Desktop (`1440px+`) on Windows, macOS, Android, and iOS.
- Layouts MUST adhere to `responsive-design-system`: `viewportFit: 'cover'`, `100dvh`, `env(safe-area-inset-bottom)`, `text-base` (`16px`) on mobile form inputs to prevent iOS Safari auto-zoom, React Portals for modals/sticky bars, `custom-dark-scrollbar`/`no-scrollbar`, minimum `40–44px` touch targets, and no hover-only interactions.
- Long content overlays on mobile (`< md`), such as `/notifications`, MUST render as dedicated pages with `<BackButton />` rather than cramped dropdown popups.

### IV. Financial Integrity, Security & Zero-Defect QA

Every feature or fix MUST pass multi-role verification before handoff:
- **Financial Accuracy (CPA)**: VND rounding, order pricing, escrow holds, refunds, cancellations, and promo/real-balance separation MUST reconcile with `0 đ` discrepancy.
- **Security (Security Auditor)**: Enforce RBAC, strip internal/sensitive fields from public APIs, prevent XSS/HTML injection (emails and UI), prevent client-side price tampering, and guard against double-submit / race conditions.
- **Completeness**: No placeholder logic, `// TODO` stubs, or fake mocks in production paths.

### V. Code Modularity & Component Reuse

Shared UI widgets and domain logic MUST be reused rather than duplicated:
- Prefer existing shared components: `@/components/BackButton`, `sonner` + `@/lib/toast-notification`, `@/components/ui/confirm-modal`, `@/components/ui/dialog`, and `@/components/ui/ImageLightbox`.
- Extract complex UI sections into focused subcomponents under `components/` and extract long state/API workflows into custom hooks under `hooks/`.
- Preserve existing unrelated business comments and docstrings when modifying files.

## Additional Constraints & Production Protection

- **Production Branch Guard**: `main` auto-deploys to Production (Vercel & Render). All development MUST happen on `dev` or feature/fix branches (`feat/...`, `fix/...`) created from `dev`.
- **No Unapproved Production Push**: Agents MUST push verified work to `origin/dev` first and MUST ask *"Bạn có muốn tôi merge dev ➔ main lên Production luôn không?"* before merging or pushing to `main`. Merging to `main` is permitted ONLY after explicit user confirmation.
- **Database Isolation**: Local development MUST target staging (`caythuelol_staging`). Destructive or mutating scripts MUST NOT run against the Production database (`caythuelol`) unless explicitly requested and confirmed by the user.

## Development Workflow & Quality Gates

1. **Verify First**: Read relevant context and existing call sites before editing.
2. **Pre-Handoff Build & Type Gates**: After code edits, run relevant tests plus `npx tsc --noEmit` (Frontend & Backend), `npm --prefix backend run build` (when Backend is modified), and linter checks on modified files. Report exact verification scope honestly.
3. **Team Sync**: Run `git pull --rebase origin dev` before creating branches or pushing to avoid conflicts.
4. **Memory Logging**: After every feature, architectural upgrade, or bugfix, update `memories.md` with `Last updated: YYYY-MM-DD HH:mm (GMT+7)` and a timestamped changelog entry summarizing modified modules, technical decisions, commit hash, and verification results.

## Governance

- This constitution codifies the mandatory project rules from `AGENTS.md` for Spec Kit workflows (`/speckit-specify`, `/speckit-plan`, `/speckit-tasks`, `/speckit-implement`, `/speckit-analyze`).
- Amendments to principles MUST keep `AGENTS.md` and `.specify/memory/constitution.md` aligned and bump the semantic version (`MAJOR` for breaking rule removals/redefinitions, `MINOR` for new/expanded principles, `PATCH` for clarifications).
- All specs, plans, and implementations MUST be checked for compliance against these principles prior to merging to `dev` or `main`.

**Version**: 1.0.0 | **Ratified**: 2026-12-18 | **Last Amended**: 2026-12-18
