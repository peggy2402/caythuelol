### 2026-12-22 22:38 (GMT+7) — Loại bỏ hoàn toàn dịch vụ `battle-pass` (Cày Battle Pass / Hợp Đồng Đặc Vụ) khỏi hệ thống

- **Thay đổi:** Gỡ bỏ mẫu và metadata `battle-pass` khỏi `src/lib/games.ts`, `backend/src/modules/boosters/services/booster-marketplace.service.ts`, `src/app/services/[game]/[service]/layout.tsx` và `src/app/services/[game]/[service]/components/ServiceSeoGuideAndFaq.tsx`.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npx --prefix backend tsc --noEmit && npm --prefix backend run build` (0 lỗi).
