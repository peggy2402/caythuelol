### 2026-12-26 14:56 (GMT+7) — Đồng bộ doanh thu Finance V2 khi khách thanh toán phần còn lại bằng số dư ví cũ

- **[finance-v2.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/finance-v2/finance-v2.service.ts):** Thêm `recordLegacyWalletRemainingPayment()` tạo bản ghi `OrderPayment (PAID)` và `LedgerEntry (ORDER_REVENUE)` cho phần còn lại (`REMAINING`) khi thanh toán từ số dư ví cũ.
- **[order-settlement.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/orders/services/order-settlement.service.ts):** Gọi `recordLegacyWalletRemainingPayment()` trong `payRemaining()` khi `isV2` đang bật, đảm bảo `/admin/finance-v2` cộng đủ cả cọc 40% + 60% còn lại.
- **Kiểm thử:** `npx --prefix backend tsc --noEmit` & `npm --prefix backend run build` PASS.
