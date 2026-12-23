# 01. CURRENT PLATFORM AUDIT — LEORANK GG VIETNAM

> **Phase 1 — Discovery Deliverable** | **Status:** Read-only Audit (Không thay đổi mã nguồn Production)  
> **Ngày kiểm toán:** 2026-12-23  
> **Phạm vi:** Toàn bộ luồng tài chính, ví điện tử nội bộ, thanh toán SePay, đối soát Escrow, rút tiền, phân quyền Admin và công bố pháp lý trên mã nguồn thực tế (`backend/` & `src/`).

---

## 1. Tổng quan kiến trúc công nghệ & vận hành

- **Frontend:** Next.js App Router (`src/app/`), Zustand/Hooks, giao tiếp Backend qua `ApiInterceptor.tsx` / `apiFetch`.
- **Backend:** NestJS (`backend/src/`), MongoDB + Mongoose (`backend/src/database/schemas/`), JWT Auth (`JwtAuthGuard`, `RolesGuard`).
- **Tích hợp thanh toán hiện tại:** Chuyển khoản ngân hàng (VietQR) về tài khoản được cấu hình tại `SystemSetting` (`key: 'ADMIN_BANK_INFO'`), đối soát tự động qua **SePay** (Webhook + Active Sync `POST /api/wallet/sync-sepay`).
- **Tựa game đang hỗ trợ:** Liên Minh Huyền Thoại (`LOL`), VALORANT (`VALORANT`), Liên Quân Mobile (`AOV`), Đấu Trường Chân Lý (`TFT`), Tốc Chiến (`WILDRIFT`).

---

## 2. Sơ đồ dòng tiền hiện tại (As-Is Money Flow)

```mermaid
flowchart LR
    C["Khách hàng (Customer)"] -->|"1. Chuyển khoản VietQR\nvào TK cá nhân Admin"| B["TK Ngân hàng Admin\n(ADMIN_BANK_INFO)"]
    B -->|"2. SePay Webhook / Sync\n(WebhooksService)"| W["User.wallet_balance\n(Ví nội bộ Khách hàng)"]
    W -->|"3. Đặt đơn: Trừ cọc/100%\n(OrderCheckoutService)"| H["Tạm giữ nội bộ\n(PAYMENT_HOLD)"]
    H -->|"4. Hoàn tất đơn\n(OrderSettlementService)"| P["Booster.pending_balance\n(Tạm giữ 24h / WITHDRAWAL_LOCK_HOURS)"]
    P -->|"5. Hết hạn đối soát /\nKhách nghiệm thu"| A["Booster.wallet_balance\n(Số dư khả dụng)"]
    A -->|"6. Tạo yêu cầu rút\n(WalletService.requestWithdrawal)"| WD["Withdrawal (PENDING)\nPhí rút mặc định 5.000đ"]
    WD -->|"7. Admin duyệt tay &\nchuyển khoản ngoài hệ thống"| BO["TK Ngân hàng Booster"]
    W -.->|"Rủi ro CRITICAL: Khách cũng có thể\ntạo yêu cầu rút từ wallet_balance"| WD
```

---

## 3. Kiểm toán chi tiết từng module tài chính trong mã nguồn

### 3.1. Mô hình Ví người dùng & Số dư (`User.ts`, `WalletController`, `WalletService`)
- **Schema (`backend/src/database/schemas/User.ts`):**
  - Mọi tài khoản (`CUSTOMER`, `BOOSTER`, `STAFF`, `ADMIN`) đều dùng chung 2 trường `wallet_balance: number` (số dư khả dụng) và `pending_balance: number` (số dư chờ đối soát).
  - Không tách biệt **tiền nạp của Khách hàng** với **tiền công của Người bán (Booster)** ở tầng tài khoản kế toán.
- **Nạp tiền tự do (`WalletController.deposit` / `confirmDeposit` ➔ `WalletService.confirmDeposit`):**
  - Cho phép người dùng tạo lệnh nạp bất kỳ (`>= 10.000đ`), sinh mã `depositCode` dạng `ZTxxxxxx` và lưu `TransactionType.DEPOSIT` (`PENDING`).
  - Không gắn với đơn hàng cụ thể (`orderId` để trống). Khách nạp tiền trước vào ví chung, sau đó dùng dần hoặc để lưu trữ trên hệ thống.
- **Rút tiền tự do (`WalletController.requestWithdrawal` ➔ `WalletService.requestWithdrawal`):**
  - Endpoint `POST /api/wallet/withdraw` chỉ yêu cầu `JwtAuthGuard` (không giới hạn chỉ `BOOSTER`).
  - Bất kỳ tài khoản nào có `wallet_balance >= 50.000đ` (bao gồm cả **Customer**) đều có thể gửi yêu cầu rút tiền về tài khoản ngân hàng cá nhân với phí mặc định `5.000đ` (`SystemSetting` key `withdraw_fee`).
  - **Hệ quả:** Cấu trúc này hội tụ đủ đặc điểm kỹ thuật của **nạp – giữ hộ – thanh toán – rút tiền (Ví điện tử nội bộ)**.

### 3.2. Cổng nhận tiền & Đối soát SePay (`WebhooksService`)
- **Cơ chế xác thực (`backend/src/modules/webhooks/webhooks.service.ts`):**
  - Hỗ trợ `verifyHmac` (HMAC-SHA256 kèm chống replay 300s) và `verifyApiKey` (fail-closed ở production).
  - Có `gatewayTransactionId` unique index ở `Transaction.ts` để chống cộng tiền trùng lặp (idempotency).
- **Giới hạn bản chất pháp lý của SePay:**
  - SePay chỉ cung cấp dịch vụ đọc biến động số dư và bắn webhook từ tài khoản ngân hàng của Admin (`ADMIN_BANK_INFO`).
  - SePay **không** nắm giữ tiền ký quỹ (escrow), **không** thực hiện KYC người bán, **không** hỗ trợ chia tiền tự động đa bên (split settlement) cho sàn TMĐT.

### 3.3. Quy trình Đặt đơn, Tạm giữ & Giải ngân (`OrderCheckoutService`, `OrderSettlementService`)
- **Đặt đơn (`order-checkout.service.ts`):**
  - Kiểm tra `user.wallet_balance >= amountToDeduct` và trừ trực tiếp từ `wallet_balance`, ghi nhận `TransactionType.PAYMENT_HOLD`.
  - Hoa hồng nền tảng (`platform_fee` / `platform_fee_percent`) được snapshot trên đơn hàng (hiện đang hướng tới mức 2% hoặc cấu hình `SystemSetting`).
- **Tạm giữ & Giải ngân (`order-settlement.service.ts`, `escrow-hold.util.ts`):**
  - Sau khi hoàn thành đơn hàng, thu nhập Booster (`boosterEarnings`) được cộng vào `booster.pending_balance` trong thời gian khóa mặc định `24 giờ` (`WITHDRAWAL_LOCK_HOURS`).
  - Hết thời gian khóa hoặc khách nghiệm thu, tiền chuyển từ `pending_balance` sang `wallet_balance` để Booster rút.
- **Hoàn tiền & Tranh chấp (`order-checkout.service.ts`, `admin-disputes.service.ts`):**
  - Khi hủy đơn hoặc khiếu nại được chấp nhận, tiền hoàn được cộng ngược lại vào `customer.wallet_balance` (có thể rút ra hoặc dùng tiếp) thay vì hoàn về phương thức thanh toán gốc.

### 3.4. Quyền Admin đối với số dư tài chính (`AdminFinanceService`)
- Trong `backend/src/modules/admin/services/admin-finance.service.ts` (lines 345–415), Admin có hàm điều chỉnh cộng/trừ trực tiếp `user.wallet_balance` (`ADD_BALANCE` / `SUBTRACT_BALANCE`) kèm ghi `Transaction` và `AuditLog`.
- Dù có `AuditLog`, việc chỉnh sửa trực tiếp số dư một cột `wallet_balance` (không phải sổ cái bút toán kép *double-entry ledger* bất biến) gây khó khăn khi đối chiếu chênh lệch giữa tổng số dư ảo trong DB và số dư tiền thật tại ngân hàng.

### 3.5. Tài liệu pháp lý & Công bố công khai (`src/app/terms/page.tsx`, `src/app/privacy/page.tsx`)
- `TermsPage` hiện tại mô tả công khai:
  - *"LEORANK là sàn giao dịch dịch vụ thể thao điện tử..."*
  - *"Khách hàng nạp tiền vào ví tài khoản thông qua cổng chuyển khoản VietQR / SePay..."*
  - *"Tạm giữ thanh toán đơn hàng... Rút tiền về tài khoản ngân hàng (được Admin kiểm tra và duyệt chuyển khoản)."*
- **Khoảng trống lớn:** Chưa có thông tin **Pháp nhân vận hành** (Tên công ty, Mã số thuế, Địa chỉ trụ sở, Người đại diện pháp luật), chưa có dấu **Đã thông báo / Đã đăng ký Bộ Công Thương (`online.gov.vn`)**, chưa có quy trình xuất hóa đơn điện tử và cơ chế khấu trừ/kê khai thuế cho Booster.

---

## 4. Kết luận Discovery (Gaps Summary)

| Hạng mục | Trạng thái hiện tại trong Code | Mức độ nghiêm trọng |
|---|---|---|
| Pháp nhân & ĐKKD | Chưa có công ty; nhận tiền qua TK cá nhân (`ADMIN_BANK_INFO`) | **CRITICAL** |
| Đăng ký Sàn TMĐT | Tự xưng "Sàn giao dịch" ở `/terms` nhưng chưa đăng ký `online.gov.vn` | **CRITICAL** |
| Customer Wallet | Cho nạp tự do (`confirmDeposit`) & rút tự do (`requestWithdrawal`) | **CRITICAL** |
| Thu hộ – Chi hộ & Escrow | Admin giữ tiền mặt trong TK cá nhân & duyệt chi thủ công | **CRITICAL** |
| Thuế & Hóa đơn | Chưa tách hạch toán doanh thu phí sàn vs tiền giữ hộ Booster; chưa có cơ chế khấu trừ thuế NĐ 117/2025 | **HIGH** |
| Sổ cái kế toán | Ghi đơn bút toán vào `wallet_balance`, Admin có thể cộng/trừ tay | **HIGH** |
| Dữ liệu nhạy cảm game | Mật khẩu game đã mã hóa AES-256-GCM (`PrivacyPage`), nhưng chia sẻ acc vi phạm ToS Riot/Garena | **MEDIUM** |
