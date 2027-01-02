### 2027-01-02 09:00 (GMT+7) — Chuyển `handleExpireOrders()` sang chuẩn Mô hình B (`RefundTransaction` sang `/admin/finance-v2`)

- **[cron.module.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/cron/cron.module.ts) & [cron.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/cron/cron.service.ts):**
  - Import `FinanceV2Module` vào `CronModule`.
  - Cập nhật `handleExpireOrders()` (quét đơn `PAID` quá 3 ngày không có Booster nhận): khi `isV2 === true`, tạo `RefundTransaction` sang `/admin/finance-v2` để Admin hoàn về TK gốc thay vì cộng nhầm vào `wallet_balance` V1.
- **Kiểm thử:** `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.
