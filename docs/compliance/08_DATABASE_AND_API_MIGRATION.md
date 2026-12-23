# 08. DATABASE & API MIGRATION PLAN (MODEL B)

> **Phase 4 — Architecture Design Deliverable** | Kế hoạch chuyển đổi an toàn từ kiến trúc `Wallet` cũ sang `Order-Based Checkout` & `Contractor Earnings Ledger`, đảm bảo **không mất dữ liệu lịch sử** và **bảo toàn 100% số dư hiện có của người dùng**.

---

## 1. Chiến lược bảo toàn dữ liệu cũ & Feature Flag

- **Feature Flag (`SystemSetting` / ENV):** `FINANCE_MODEL_V2_ENABLED=false` (mặc định tắt ở giai đoạn chuẩn bị, chỉ bật sau khi hoàn tất Approval Gate & đối soát số dư cũ).
- **Xử lý số dư `wallet_balance` hiện hữu trước ngày chuyển đổi (Cutover Plan):**
  1. **Số dư của Customer hiện đang còn > 0:** Cho phép cửa sổ chuyển tiếp (ví dụ 15–30 ngày) để Khách hàng dùng nốt thanh toán đơn hoặc yêu cầu hoàn về tài khoản ngân hàng gốc, sau đó khóa hẳn chức năng nạp mới vào ví Customer.
  2. **Số dư của Booster hiện đang còn > 0 (`wallet_balance` + `pending_balance`):** Di chuyển toàn bộ sang bảng `contractor_earnings` dưới dạng bút toán `OPENING_BALANCE` đã đối soát, để Booster rút hết bình thường trước khi đóng hoàn toàn cột `wallet_balance` cũ.
  3. **Lưu trữ bất biến:** Giữ nguyên toàn bộ collection `transactions` và `withdrawals` cũ ở chế độ **chỉ đọc (Read-Only)** phục vụ kiểm toán và tra cứu lịch sử.

---

## 2. Thiết kế Collection / Schema mới (`backend/src/database/schemas/`)

| Collection mới | Mục đích chính | Các trường cốt lõi |
|---|---|---|
| `order_payments` | Thanh toán gắn với 1 đơn hàng cụ thể | `orderId`, `customerId`, `paymentReference` (unique), `expectedAmount`, `paidAmount`, `gateway` (`SEPAY_CORPORATE` / `VNPAY`), `gatewayTransactionId` (unique sparse), `status` (`PENDING`/`PAID`/`EXPIRED`/`OVERPAID`/`REFUNDED`), `expiresAt`, `paidAt` |
| `contractor_earnings` | Sổ cái thù lao CTV theo từng đơn hàng | `orderId` (unique per booster), `boosterId`, `grossOrderAmount`, `contractorShareAmount`, `status` (`PENDING`/`HELD`/`AVAILABLE`/`PAYOUT_REQUESTED`/`PAYOUT_PROCESSING`/`PAID`/`DISPUTED`/`REVERSED`), `holdUntil`, `payoutRequestId` |
| `payout_requests` | Đợt chi trả thù lao CTV (có khấu trừ TNCN) | `boosterId`, `earningIds[]`, `grossAmount`, `pitTaxRate` (`0.1` nếu >= 2tr), `pitTaxAmount`, `transferFee`, `netPayoutAmount`, `bankInfoSnapshot`, `status` (`PENDING`/`APPROVED`/`PROCESSING`/`PAID`/`REJECTED`), `bankTransferRef`, `approvedBy`, `paidAt` |
| `refund_transactions` | Yêu cầu & chứng từ hoàn tiền cho Khách | `orderId`, `orderPaymentId`, `customerId`, `refundAmount`, `reason`, `customerBankInfo`, `status` (`PENDING`/`PROCESSING`/`COMPLETED`/`FAILED`), `bankTransferRef`, `processedBy`, `completedAt` |
| `financial_ledger` | Sổ cái kế toán bất biến (Append-Only) | `entryCode` (unique), `entryType` (`ORDER_REVENUE`/`CONTRACTOR_ACCRUAL`/`PAYOUT_DISBURSEMENT`/`PIT_WITHHELD`/`REFUND_OUT`/`LEDGER_ADJUSTMENT`), `direction` (`CREDIT`/`DEBIT`), `amount`, `orderId`, `userId`, `referenceId`, `description`, `createdBy`, `createdAt` |

---

## 3. Lộ trình chuyển đổi API (Backend NestJS)

| API Cũ (Sẽ vô hiệu hóa / chuyển hướng) | API Mới (Model B) | Thay đổi nghiệp vụ |
|---|---|---|
| `POST /api/wallet` & `POST /api/wallet/confirm` | `POST /api/orders/:id/payment-intent` | Ngừng tạo giao dịch nạp ví tự do; chỉ tạo mã QR thanh toán gắn với `orderId` cụ thể |
| `POST /api/wallet/sync-sepay` | `POST /api/orders/:id/sync-payment` | Đối soát SePay trực tiếp cho đơn hàng `orderId`, không cộng vào ví chung |
| `POST /api/wallet/withdraw` (Mở cho mọi role) | `POST /api/contractor/payouts` (`@Roles(UserRole.BOOSTER)`) | Chặn hoàn toàn Customer gọi rút tiền; chỉ Booster CTV mới được tạo yêu cầu thanh toán thù lao từ `AVAILABLE` earnings |
| `POST /api/admin/users/:id/balance` (Sửa tay) | `POST /api/admin/finance/adjustments` | Bắt buộc ghi bút toán vào `financial_ledger` với lý do & chứng từ, không sửa trực tiếp số dư đơn lẻ |
| `GET /api/wallet` | `GET /api/contractor/earnings` (Booster) & `GET /api/orders/:id/payment` (Customer) | Khách xem trạng thái thanh toán/hoàn tiền trên từng đơn; Booster xem thù lao chờ đối soát & lịch sử chi trả |

---

## 4. Thay đổi giao diện Frontend (`src/`)

1. **Customer (`/wallet` ➔ `/orders` & Checkout Modal):**
   - Gỡ nút **"Nạp tiền vào ví"** trên Navbar/Sidebar/Wallet đối với Customer.
   - Tại trang đặt dịch vụ (`/services/[game]/[service]`): Bước cuối thanh toán hiển thị trực tiếp **Mã QR thanh toán cho đúng đơn hàng đó** (kèm đếm ngược 15 phút & trạng thái realtime qua Socket/Polling).
   - Trang `/orders/[id]`: Hiển thị rõ trạng thái thanh toán, hóa đơn/biên nhận điện tử và nút **Yêu cầu hoàn tiền** (nhập TK ngân hàng nhận hoàn khi đủ điều kiện hủy/khiếu nại).
2. **Booster (`/wallet` ➔ `/booster/earnings`):**
   - Đổi tên hiển thị từ *"Ví Booster"* sang **"Thu nhập & Thanh toán CTV"**.
   - Hiển thị 3 thẻ số liệu rõ ràng: `Đang tạm giữ đối soát (HELD)`, `Khả dụng chờ thanh toán (AVAILABLE)`, `Đã chi trả (PAID)`.
   - Khi tạo yêu cầu nhận thù lao, hiển thị minh bạch bảng tạm tính **Thuế TNCN 10% (nếu >= 2.000.000đ)** và số tiền thực nhận.
3. **Admin (`/admin/withdrawals`, `/admin/transactions`, `/admin/dashboard`):**
   - Bổ sung màn hình **Quản lý Hoàn tiền (`Refunds`)**, **Bảng kê Khấu trừ Thuế TNCN CTV**, và **Đối soát Sổ cái – Sao kê Ngân hàng Công ty**.
