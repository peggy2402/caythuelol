### 2026-12-24 09:05 (GMT+7) — Ẩn số dư `0đ` trên Navbar khi bật Zero-Wallet & Thêm nút Giả lập thanh toán cho Tài khoản Test

- **Backend (`backend/src/modules/finance-v2/`):**
  - Bổ sung `simulateTestOrderPayment()` và endpoint `POST /api/finance-v2/orders/:orderId/simulate-test-payment` kiểm tra chặt `user.isTestAccount === true` và `order.isTest === true` trước khi đánh dấu `OrderPayment` & `Order` sang `PAID` (tuyệt đối chặn tài khoản thường).
- **Frontend (`src/`):**
  - [OrderDirectCheckoutModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/finance/OrderDirectCheckoutModal.tsx): Khi `payment.isTest === true`, hiển thị nút **Giả lập thanh toán thành công (Tài khoản Test)** giúp test end-to-end luồng Model B không cần chuyển khoản tiền thật.
  - [Navbar.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/Navbar.tsx): Tự động kiểm tra `GET /api/finance-v2/status`; khi bật V2 và `wallet_balance <= 0`, ẩn dòng `0đ` ở cả Desktop & Mobile để tránh gây hiểu nhầm cho khách hàng.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build`.
