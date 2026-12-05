---
name: responsive-design-system
description: Enforce strict multi-device responsive UI/UX standards across Small Mobile (360px Galaxy A55 / iPhone SE), Standard Mobile (390-430px), Tablet (768px), Laptop/MacBook (1024-1280px), and Desktop (1440px+). Use whenever building, auditing, or refactoring any page, card, modal, dropdown, table, or toolbar.
---

# Responsive Multi-Device Design System Skill

Every UI built or modified in LeoRank MUST look balanced, legible, and unbroken across **all 5 viewport tiers**:

| Tier | Reference Devices | Viewport Width | Key Constraints |
| :--- | :--- | :--- | :--- |
| **XS (Small Mobile)** | Samsung Galaxy A55, iPhone SE, Android 360px | `360px – 389px` | Tightest horizontal budget (`~336px` usable). Zero nested heavy padding, zero wrapped prices/badges. |
| **SM (Standard Mobile)** | iPhone 14/15/16 Pro, Pixel | `390px – 639px` | Touch targets ≥ `40px`, single-column stacks, full-width primary CTAs. |
| **MD (Tablet)** | iPad Mini / Air | `640px – 1023px` | 2-column grids where appropriate, horizontal scroll for dense pill bars. |
| **LG (Laptop / MacBook)** | MacBook Air/Pro 13"–14", 1366×768 | `1024px – 1279px` | Short viewport height (`~640–760px` with Dock/Taskbar). Narrow right columns (`col-span-5` ≈ `360–420px`) behave like mobile width! |
| **XL+ (Desktop / 4K)** | 1440px – 2560px monitors | `≥ 1280px` | Generous breathing room, max-width containers (`max-w-7xl`), crisp 2-column or multi-column grids. |

---

## Core Non-Negotiable Rules

### 1. Padding Budget on 360px Mobile (Anti-Nested-Padding)
- Never stack `p-4` + `p-5` + `p-4` across 3 nested wrappers on `< sm` — that steals `96px+` from a `360px` screen.
- **Standard:** Use `p-3 sm:p-5` or `p-3.5 sm:p-6` on mobile cards, and `px-3 sm:px-6` on page containers.

### 2. Narrow Column Awareness (`lg:col-span-5` ≈ Mobile Width!)
- A `col-span-5` sidebar card on a `1280px` MacBook is only `~360–420px` wide.
- **Never** put `sm:grid-cols-2` for long values (emails, Discord IDs, full game names) inside a narrow side column — use clean 1-column rows (`flex items-center justify-between gap-2`) with `min-w-0 flex-1` on the value and `shrink-0` on action buttons (`Copy`, `ExternalLink`).

### 3. Atomic Non-Wrapping Elements (`whitespace-nowrap shrink-0`)
Always apply `whitespace-nowrap shrink-0` to:
- Currency values (`-137.813 đ`, `186.354 đ`) — **never** let `đ` wrap onto a second line.
- Status badges & pills (`Đã thanh toán 100%`, `GMT+7`, `LMHT`, `2 dịch vụ`).
- Timestamps (`05/12/2026 • 21:51`).
- Action buttons & icon buttons.

### 4. Flex Truncation Hygiene (`min-w-0 flex-1`)
- Every flex child containing text next to a badge or button MUST have `min-w-0 flex-1`, otherwise long text pushes buttons out or causes horizontal overflow.
- Never place inline text labels (`<span>✓ Cam kết:</span><span>long text</span>`) in a `flex` row without `shrink-0` — use inline `<span>` inside a `<p>` so text flows naturally.

### 5. Anti-Orphan Separators on `flex-wrap`
- Never put literal separator dots (`<span>•</span>`) between items in a `flex-wrap` container; when an item wraps to line 2, the dot dangles awkwardly at the end of line 1. Use subtle pills or spaced groups (`gap-x-3 gap-y-1.5`) instead.

### 6. Viewport-Clamped Height for Popups, Dropdowns & Modals (`100dvh`)
- Never use fixed pixel `max-h-[500px]` on dropdown lists without clamping the outer container to the viewport.
- **Standard:** Outer container uses `flex flex-col max-h-[min(600px,calc(100dvh-6rem))]`, header & footer use `shrink-0`, and scrollable body uses `flex-1 min-h-0 overflow-y-auto overscroll-contain`.

### 7. Short Labels on `< sm`
- For long badges (e.g., `LEAGUE OF LEGENDS`, `GMT+7 (Việt Nam)`), render the concise label (`LMHT`, `GMT+7`) on `< sm` and the full label on `sm:` so headers stay 1–2 crisp lines.

---

## Pre-Delivery Responsive Checklist
Before finishing any UI edit, verify mentally against `360 × 800` (Galaxy A55) and `1280 × 720` (MacBook 13"):
1. Does any currency `đ`, badge, or date wrap onto 2 lines?
2. Does any button get pushed to a new line leaving dead empty space?
3. Does any dropdown/modal get clipped under the bottom bar or macOS Dock?
4. Does any `flex-wrap` leave an orphan `•` or `|` at line end?
5. Is total nested horizontal padding on `< sm` kept ≤ `48px` per side?
