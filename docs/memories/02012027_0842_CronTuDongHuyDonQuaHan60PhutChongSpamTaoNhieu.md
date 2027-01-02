### 2027-01-02 08:42 (GMT+7) — Cron tự động hủy đơn `PENDING_PAYMENT` quá hạn 60 phút & chống spam tạo nhiều đơn chưa thanh toán

- **[cron.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/cron/cron.service.ts):** Thêm `@Cron('*/15 * * * *') handleExpireUnpaidPendingOrders()` tự động đánh dấu `OrderPayment` hết hạn (`EXPIRED`) và hủy các đơn `PENDING_PAYMENT` quá 60 phút chưa phát sinh thanh toán `PAID` (tuyệt đối không hoàn tiền vào ví Customer và không tạo `RefundTransaction`).
- **[order-checkout.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/orders/services/order-checkout.service.ts):** Giới hạn tối đa 2 đơn `PENDING_PAYMENT` trong vòng 60 phút/khách hàng ở Mô hình B để tránh spam tạo đơn rác chưa thanh toán.
- **Kiểm thử:** `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.
