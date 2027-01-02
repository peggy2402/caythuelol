### 2026-12-27 20:04 (GMT+7) — Cô lập hoàn toàn đơn Sandbox vs Production trên Sàn việc làm & chuẩn hóa biểu đồ Tỷ lệ Dịch vụ Admin

- **[booster-workspace.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/boosters/services/booster-workspace.service.ts):**
  - `getJobMarket()`: Lọc tách biệt theo `user.isTestAccount` (`isTest: true` chỉ hiện cho Booster test như `vixir22225`; `isTest: { $ne: true }` chỉ hiện cho Booster Production) — chặn tuyệt đối việc đơn test Sandbox (như `#BK-XFXTEG`) lọt sang Sàn việc làm Production hoặc ngược lại.
  - `claimJob()` & `requestQuoteRevision()`: Chặn nhận chéo giữa tài khoản Test và đơn Production (hoặc ngược lại).
- **[admin-analytics.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/admin/services/admin-analytics.service.ts):** Loại bỏ các đơn `CANCELLED`, `REFUNDED`, `PENDING_PAYMENT`, `AWAITING_QUOTE`, `QUOTE_REJECTED` khỏi biểu đồ **Tỷ lệ Dịch vụ & Tựa Game** (tránh cộng nhầm `840.000 đ` của đơn đã từ chối báo giá như `#BK-BL1P5A`) và map nhãn `TOP_TUONG` ➔ `Cày Top Tướng`.
- **Kiểm thử:** `npx --prefix backend tsc --noEmit` & `npm --prefix backend run build` PASS.
