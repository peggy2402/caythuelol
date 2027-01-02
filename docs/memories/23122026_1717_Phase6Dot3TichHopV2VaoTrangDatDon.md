### 2026-12-23 17:17 (GMT+7) — Phase 6 (Đợt 3): Tích hợp V2 vào `OrderCheckoutService`, `OrderSettlementService`, Trang Đặt Đơn & `/admin/finance-v2`

- **Thay đổi Backend (`backend/`):**
  - `backend/src/modules/finance-v2/finance-v2.service.ts`: Bổ sung `accrueContractorEarning()` ghi nhận `ContractorEarning` (`HELD` 24h) và bút toán `CONTRACTOR_ACCRUAL` vào `FinancialLedger` (hỗ trợ MongoDB transaction session).
  - `backend/src/modules/orders/orders.module.ts`, `order-checkout.service.ts`, `order-settlement.service.ts`:
    - Khi `FINANCE_MODEL_V2_ENABLED=true`, `OrderCheckoutService` bỏ qua bước trừ `wallet_balance`, khởi tạo đơn ở trạng thái `PENDING_PAYMENT` (`SettlementStatus.NOT_SETTLED`), tạo `OrderPayment` intent qua `FinanceV2Service.createOrderPaymentIntent()` và trả về `{ requiresDirectPayment: true, payment, order }`.
    - Khi `FINANCE_MODEL_V2_ENABLED=true`, `OrderSettlementService` gọi `FinanceV2Service.accrueContractorEarning()` thay vì cộng `pending_balance` vào ví Booster.
- **Thay đổi Frontend (`src/`):**
  - `src/app/services/[game]/[service]/page.tsx`: Khi `POST /api/orders` trả về `requiresDirectPayment: true`, tự động mở `<OrderDirectCheckoutModal>` để khách quét mã VietQR thanh toán trực tiếp theo mã đơn, sau đó điều hướng sang `/orders/:id`.
  - `src/app/(dashboard)/admin/finance-v2/page.tsx` & `src/components/Sidebar.tsx`: Tạo trang **Đối Soát Tài Chính V2** (`/admin/finance-v2`) hiển thị KPI tổng hợp Model B, danh sách duyệt chi trả thù lao CTV (`bankTransferRef`), hoàn tiền về TK gốc bằng Custom Portal Modal (không dùng `alert`/`confirm`/`prompt`), gắn link vào Sidebar Admin & Staff.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npx --prefix backend tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi), **4/4** unit test `finance-v2.utils.test.ts` PASS.
