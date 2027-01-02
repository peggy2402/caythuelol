### 2026-12-23 09:15 (GMT+7) — Bổ sung endpoint `GET /api/tft/comps` trên NestJS Backend & ẩn thông báo lỗi kỹ thuật trên UI `/tft/comps`

- **Nguyên nhân:** `ApiInterceptor.tsx` tự động chuyển hướng mọi `fetch('/api/...')` sang Backend (`NEXT_PUBLIC_API_URL`, port `4000` ở local / `api.leorankgg.vn` ở production), nên request tới `/api/tft/comps` trả về `404 Cannot GET /api/tft/comps?...` và UI `TftTopCompsSection.tsx` hiển thị nguyên văn chuỗi lỗi kỹ thuật này.
- **Thay đổi:**
  - `backend/src/modules/public/services/tft-comps.service.ts` & `public.module.ts` & `public.controller.ts`: Triển khai endpoint công khai `@Public() @Get('tft/comps')` trên NestJS Backend (cache 30 phút, tải MetaTFT `comps_data`, `comps_stats`, và dữ liệu tiếng Việt `TFTSet*_latest_vi_vn.json`), tính chuẩn `avg`, `winRate`, `top4Rate`, `pickRate`, `tier`, hỗ trợ lọc `queue`, `patch`, `days`, `rank`, `sort`, `search`, `limit`.
  - `src/components/home/TftTopCompsSection.tsx`: Ẩn toàn bộ thông báo lỗi API/path kỹ thuật (`Cannot GET /api/...`), chỉ hiển thị thông báo thân thiện `"Không thể tải dữ liệu đội hình ĐTCL lúc này. Vui lòng thử lại sau."`.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npx --prefix backend tsc --noEmit && npm --prefix backend run build` (0 lỗi).
