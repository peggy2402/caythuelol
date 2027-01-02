### 2027-01-02 09:07 (GMT+7) — Bắt buộc nhập STK ngân hàng khi Khách hủy đơn đã thanh toán ở Mô hình B

- **[CancelOrderModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/CancelOrderModal.tsx) & [orders/[id]/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/page.tsx):**
  - Cập nhật text sang hoàn về **STK ngân hàng** (thay cho ví V1) khi bật Model B.
  - Bắt buộc nhập đủ 3 trường (`Tên ngân hàng`, `Số tài khoản`, `Tên chủ tài khoản`) nếu là đơn đã thanh toán ở Mô hình B (tự động điền sẵn nếu khách đã lưu trong `/profile`).
- **[orders.controller.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/orders/orders.controller.ts), [orders.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/orders/orders.service.ts), [order-checkout.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/orders/services/order-checkout.service.ts), [finance-v2.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/finance-v2/finance-v2.service.ts):**
  - Kiểm tra bắt buộc thông tin ngân hàng ở Backend khi hủy đơn đã thanh toán ở Model B, tự động lưu `profile.bank_info` cho khách, lưu thẳng vào `RefundTransaction.customerBankInfo` và bắn thông báo chuông/realtime cho Admin (`/admin/finance-v2`).
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.
