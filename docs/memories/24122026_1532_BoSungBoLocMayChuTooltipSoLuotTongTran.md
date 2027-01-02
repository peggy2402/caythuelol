### 2026-12-24 15:32 (GMT+7) — Bổ sung Bộ lọc Máy chủ (`VN2`, `KR`, `NA1`, `EUW1`, `TW2`, `Global`) & Tooltip Số lượt/Tổng trận (`/tft/comps`)

- **Backend ([public.controller.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/public/public.controller.ts) & [tft-comps.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/public/services/tft-comps.service.ts)):** Hỗ trợ tham số `server` truyền `&server=${server}` lên MetaTFT `comps_stats`.
- **Frontend ([TftTopCompsSection.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/home/TftTopCompsSection.tsx)):** Thêm dropdown **Máy chủ** trên thanh bộ lọc và tooltip hiển thị chi tiết `{count} người chơi cầm bài này trong {totalMatches/8} trận {queue} ({server})` khi rê chuột vào chỉ số đội hình.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build`.
