### 2026-12-24 14:44 (GMT+7) — Bổ sung `teamCode` & `clusterGroupId` vào NestJS `TftCompsService` để hiện nút Copy trên Production

- **Nguyên nhân:** Trên Production, `ApiInterceptor` chuyển `/api/tft/comps` sang Backend NestJS (`api.leorankgg.vn`), nơi `TftCompsService` chưa sinh `teamCode` nên UI ẩn nút Copy.
- **Thay đổi ([tft-comps.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/public/services/tft-comps.service.ts)):** Trích xuất mã hex `code`/`codeValue` vào `unitMap`, tạo `teamCode` (`02` + 10 slot × 3 hex + `tftSet`) cho từng đội hình và trả kèm `clusterGroupId`.
- **Kiểm thử:** `npx --prefix backend tsc --noEmit` & `npm --prefix backend run build` PASS.
