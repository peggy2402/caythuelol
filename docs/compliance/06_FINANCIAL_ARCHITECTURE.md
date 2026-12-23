# 06. FINANCIAL ARCHITECTURE (MODEL B — DIRECT SERVICE PROVIDER)

> **Phase 4 — Architecture Design Deliverable** | **Mô hình đã chốt:** Model B — Công ty LeoRank trực tiếp cung ứng dịch vụ cho Khách hàng và ký Hợp đồng Cộng tác viên (CTV) / Khoán việc với Booster.  
> **Trạng thái:** Thiết kế kiến trúc mục tiêu (Chưa áp dụng lên Production cho tới khi hoàn tất Approval Gate).

---

## 1. Nguyên tắc thiết kế cốt lõi (Zero-Wallet, Auditable Ledger)

1. **Xóa bỏ hoàn toàn Customer Wallet (Ví nạp/rút tự do):**
   - Khách hàng **không còn** nạp tiền vào ví chung để giữ số dư hay rút tiền ra.
   - Mọi thanh toán đều gắn chặt với **1 Đơn hàng cụ thể (`Order-Based Checkout`)**.
2. **Dòng tiền 100% qua Tài khoản Ngân hàng Công ty:**
   - Thay thế `ADMIN_BANK_INFO` cá nhân bằng tài khoản ngân hàng mang tên **`[TÊN CÔNG TY TNHH LEORANK]`**.
   - Khách chuyển khoản VietQR / SePay / VNPay đúng số tiền của đơn hàng (`paymentReference` duy nhất) ➔ Đó là **Doanh thu bán dịch vụ trực tiếp của Công ty**, hoàn toàn hợp pháp, không phải thu hộ – chi hộ.
3. **Tách biệt hoàn toàn "Số dư Ví" thành "Sổ cái Thù lao CTV" (`Contractor Earnings Ledger`):**
   - Booster không có "Ví điện tử". Hệ thống chỉ ghi nhận **quyền hưởng thù lao CTV** theo hợp đồng dịch vụ với các trạng thái kế toán rõ ràng:
     `PENDING` ➔ `HELD` (tạm giữ đối soát chất lượng) ➔ `AVAILABLE` (đủ điều kiện thanh toán) ➔ `PAYOUT_REQUESTED` ➔ `PAYOUT_PROCESSING` ➔ `PAID` | `REFUND_PENDING` | `REVERSED` | `DISPUTED`.
4. **Hạch toán Thuế TNCN 10% tại nguồn cho CTV:**
   - Khi lập bảng chi trả thù lao cho Booster (cá nhân không có ĐKKD), nếu tổng chi trả từ **`2.000.000đ/lần`** trở lên (hoặc theo quy định thuế TNCN hiện hành), hệ thống tự động tính & tách:
     - `grossEarnings`: Tổng thù lao trước thuế
     - `pitWithheld` (10%): Thuế TNCN khấu trừ tại nguồn để Công ty kê khai nộp Nhà nước
     - `netPayout`: Số tiền thực chuyển về tài khoản ngân hàng của Booster CTV.
5. **Sổ cái tài chính bất biến (`FinancialLedger` — Append-Only):**
   - Cấm tuyệt đối hành vi sửa tay cộng/trừ `wallet_balance` như ở `AdminFinanceService` cũ. Mọi điều chỉnh (thưởng, phạt, hoàn tiền) phải ghi **bút toán mới có mã tham chiếu** và lưu `FinancialAuditLog`.

---

## 2. Sơ đồ dòng tiền mới (To-Be Money Flow — Model B)

```mermaid
flowchart LR
    C["Khách hàng"] -->|"1. Đặt đơn & Quét QR\nđúng số tiền đơn (Order Checkout)"| CB["TK Ngân hàng Công ty LeoRank\n(Doanh thu trực tiếp)"]
    CB -->|"2. SePay / Cổng TT Webhook\nXác thực HMAC + Idempotency"| OP["OrderPayment: PAID\nOrder: PAID / IN_PROGRESS"]
    OP -->|"3. Hoàn tất & Nghiệm thu đơn"| CE["ContractorEarnings\n(PENDING -> HELD 24h -> AVAILABLE)"]
    CE -->|"4. CTV gửi yêu cầu thanh toán\nhoặc Chốt kỳ thanh toán"| PR["PayoutRequest\nTính PIT 10% nếu >= 2.000.000đ"]
    PR -->|"5. Kế toán/Admin duyệt chi\nChuyển khoản từ TK Công ty"| BO["TK Ngân hàng Booster CTV\n(Trạng thái PAID + Chứng từ)"]
    CB -.->|"6. Hủy đơn / Tranh chấp hợp lệ\nHoàn tiền từ TK Công ty về TK gốc của Khách"| RF["RefundTransaction\n(Không hoàn vào ví nội bộ)"]
```

---

## 3. Vòng đời thanh toán & hoàn tiền chi tiết

### 3.1. Thanh toán đơn hàng (`Order-Based Checkout`)
1. Khách hàng chọn dịch vụ theo **Bảng giá chuẩn của Công ty LeoRank** (tất cả tựa game `LOL`, `VALORANT`, `AOV`, `TFT`, `WILDRIFT`).
2. Backend tạo `Order` (trạng thái `AWAITING_PAYMENT`, TTL giữ đơn 15–30 phút) và `OrderPayment` với `paymentReference` duy nhất (ví dụ `LR<OrderCode>`).
3. Khách hàng quét VietQR thanh toán đúng `expectedAmount`.
4. `WebhooksService` nhận webhook SePay:
   - Kiểm tra chữ ký HMAC + chống replay 300s + kiểm tra trùng `gatewayTransactionId`.
   - Đối chiếu `transferAmount === expectedAmount` và `paymentReference`.
   - Nếu **khớp**: Cập nhật `OrderPayment = PAID`, `Order = PAID`, ghi bút toán `ORDER_REVENUE` vào `FinancialLedger`.
   - Nếu **sai số tiền** (chuyển thừa/thiếu): Ghi nhận `UnmatchedDeposit` để Admin/Kế toán xử lý hoàn trả phần chênh lệch từ TK Công ty, tuyệt đối không tự động cộng vào ví ảo.

### 3.2. Hoàn tiền (`Refund Flow`)
- Áp dụng cho: Hủy đơn trước khi Booster bắt đầu; Booster không hoàn thành; Khiếu nại của Khách hàng được chấp nhận; Thanh toán trùng lặp (`duplicate webhook/transfer`).
- Tạo bản ghi `RefundTransaction` (`PENDING` ➔ `PROCESSING` ➔ `COMPLETED` / `FAILED`).
- **Hoàn tiền về tài khoản ngân hàng gốc của Khách hàng** (hoặc thông tin TK ngân hàng xác thực của Khách trên đơn hoàn tiền) từ **Tài khoản Công ty**, kèm mã tham chiếu giao dịch ngân hàng (`bankTransferRef`) và bút toán âm tương ứng trên `FinancialLedger`.
- **Không** cộng tiền hoàn lại vào `wallet_balance` để tránh biến tướng thành ví rút tiền.

### 3.3. Chi trả thù lao CTV (`Contractor Settlement`)
- Khi đơn hàng hoàn tất (`COMPLETED`), hệ thống tạo bản ghi `ContractorEarning` gắn với `orderId` và `boosterId` ở trạng thái `HELD` trong thời gian đối soát (`WITHDRAWAL_LOCK_HOURS`, mặc định 24h) hoặc chuyển sang `AVAILABLE` ngay khi Khách hàng bấm xác nhận nghiệm thu hài lòng.
- Booster CTV tạo yêu cầu thanh toán (`PayoutRequest`) từ các khoản `AVAILABLE`.
- Hệ thống tự động kiểm tra ngưỡng khấu trừ thuế TNCN 10% (theo quy định thuế đối với cá nhân không ký hợp đồng lao động từ 3 tháng trở lên), hiển thị rõ `Gross`, `Thuế TNCN khấu trừ (10%)`, `Phí chuyển khoản (nếu có)`, và `Thực nhận`.
- Chỉ sau khi kế toán/Admin chuyển khoản thành công từ Tài khoản Công ty và nhập `bankTransferRef` (hoặc nhận callback từ API chi hộ ngân hàng), trạng thái mới được đánh dấu `PAID`.

---

## 4. Thiết kế Admin Finance Dashboard mới

Admin Dashboard (`/admin/dashboard`, `/admin/transactions`, `/admin/withdrawals`) bổ sung các chỉ số đối soát chuẩn kế toán doanh nghiệp:
- **Tổng doanh thu đã thu (`Gross Paid Orders`):** Tổng tiền khách đã thanh toán thành công vào TK Công ty.
- **Đơn chờ thanh toán / Quá hạn (`Awaiting / Expired Payments`).**
- **Tổng thù lao CTV đang tạm giữ (`HELD`) & Chờ chi trả (`AVAILABLE` / `PAYOUT_REQUESTED`).**
- **Thuế TNCN đã khấu trừ chờ nộp (`PIT Withheld Liability`).**
- **Nghĩa vụ hoàn tiền (`Refund Pending / Completed`).**
- **Chênh lệch đối soát ngân hàng (`Bank Reconciliation Diff`):** Đối chiếu giữa `FinancialLedger` và sao kê SePay/Ngân hàng.
- **Khóa quyền sửa số dư tay:** Gỡ bỏ nút cộng/trừ `wallet_balance` tự do; mọi khoản thưởng/phạt đều phải tạo bản ghi `LedgerAdjustment` có lý do, chứng từ và `AuditLog`.
