### 2026-12-23 17:10 (GMT+7) — Phase 6 (Đợt 2): Tích hợp SePay Webhook cho `OrderPayment`, Admin Payout/Refund API & Giao diện `/booster/earnings` + `OrderDirectCheckoutModal`

- **Thay đổi Backend (`backend/`):**
  - `backend/src/modules/webhooks/webhooks.module.ts` & `webhooks.service.ts`: Bổ sung nhánh **3.6** nhận diện mã `LR[A-Z0-9]{6,24}` trong SePay Webhook/Sync, tự động đối soát `OrderPayment` (kiểm tra khớp `expectedAmount`, chống trùng `gatewayTransactionId`), chuyển trạng thái đơn `AWAITING_PAYMENT` ➔ `PENDING` (`payment_status: 'PAID'`) và ghi bút toán `ORDER_REVENUE` vào `FinancialLedger`; nếu lệch tiền tự động đẩy vào `UnmatchedDeposit` để Admin xử lý.
  - `backend/src/modules/finance-v2/finance-v2.{service,controller}.ts`: Bổ sung `GET /api/finance-v2/admin/queue`, `POST /api/finance-v2/admin/payouts/:payoutId/process` (duyệt chi trả kèm `bankTransferRef`, ghi `PAYOUT_DISBURSEMENT` & `PIT_WITHHELD`), và `POST /api/finance-v2/admin/refunds/:refundId/process` (xác nhận hoàn tiền về TK gốc, ghi `REFUND_OUT`).
- **Thay đổi Frontend (`src/`):**
  - `src/app/(dashboard)/booster/earnings/page.tsx`: Trang **Thu Nhập & Thanh Toán CTV** hiển thị `HELD` / `AVAILABLE` / `PAID`, bảng tạm tính **Thuế TNCN 10%** tại nguồn, chọn đơn & gửi yêu cầu chi trả kèm lịch sử thanh toán.
  - `src/components/finance/OrderDirectCheckoutModal.tsx`: Modal QR thanh toán trực tiếp cho từng đơn hàng (`Order-Based Checkout`, đếm ngược 30 phút).
  - `src/app/(dashboard)/wallet/page.tsx`: Tự động kiểm tra `GET /api/finance-v2/status`; khi bật `FINANCE_MODEL_V2_ENABLED=true`, ẩn nút nạp/rút ví tự do cho `CUSTOMER` và gắn nút mở `/booster/earnings` cho `BOOSTER`.
