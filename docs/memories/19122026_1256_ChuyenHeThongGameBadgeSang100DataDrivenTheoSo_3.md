### 2026-12-19 12:56 (GMT+7) — Chuyển hệ thống Game Badge sang 100% Data-Driven theo số liệu thực tế

- **Nguyên nhân:** 7 game mặc định trong `GAMES_CATALOG` (`src/lib/games.ts`) bị gán cứng `badgeMode: 'MANUAL'`, Trang chủ & `/services` chỉ đọc `localStorage`/catalog tĩnh mà không lấy số liệu thật từ Backend, và ngưỡng `resolveGameBadge` quá cao (`>= 25` đơn) khiến Liên Quân (`AOV` có 2 đơn thật) không lên `HOT`.
- **Backend (`backend/src/`):**
  - `common/utils/game-metrics.util.ts`: Tách helper dùng chung `computeGameMetricsMap` chuẩn hóa alias game (`LMHT`→`LOL`, `LIENQUAN`→`AOV`, `DTCL`→`TFT`...) và đếm chính xác `activeBoosters` từ cả `BoosterProfile` lẫn `User.booster_info`.
  - `modules/admin/services/admin-analytics.service.ts`: Tái sử dụng `computeGameMetricsMap` trong `getGameMetrics()`.
  - `modules/public/services/public-config.service.ts`, `public.service.ts`, `public.controller.ts`: Thêm endpoint công khai `GET /api/public/games-overview` (cache 30s) trả về `metrics` thực tế & `catalogOverrides`.
- **Frontend (`src/`):**
  - `lib/games.ts`: Xóa toàn bộ `badgeMode: 'MANUAL'` & badge hardcode mặc định; nâng cấp `resolveGameBadge(game, { maxOrders })` theo vị thế thực tế (`AOV` 2 đơn dẫn đầu sàn → `HOT`, game 0 đơn → `null`), bổ sung `fetchPublicGamesCatalog()`.
  - `components/services/GameCard.tsx`, `components/home/EsportsGamesGrid.tsx`, `app/services/page.tsx`: Đồng bộ dữ liệu từ `/api/public/games-overview` và truyền `maxOrders` vào `GameCard`.
  - `app/(dashboard)/admin/games/page.tsx`: Thêm nút **Tất cả về Auto**, sửa dropdown chọn badge `w-full sm:w-56` + nhãn gọn hết cắt chữ, và `text-base sm:text-xs` trên mobile.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi), `npx --prefix backend tsc --noEmit` (0 lỗi).
