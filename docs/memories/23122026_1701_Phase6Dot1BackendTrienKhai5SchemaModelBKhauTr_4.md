### 2026-12-23 17:01 (GMT+7) — Phase 6 (Đợt 1 Backend): Triển khai 5 Schema Model B, `FinanceV2Module`, Khấu trừ TNCN 10% & Cổng Feature Flag `FINANCE_MODEL_V2_ENABLED`

- **Thay đổi (`backend/`):**
  - **5 Mongoose Schemas mới (`backend/src/database/schemas/` & `database.module.ts`):** `OrderPayment.ts`, `ContractorEarning.ts`, `PayoutRequest.ts`, `RefundTransaction.ts`, `FinancialLedger.ts` (append-only, unique `entryCode`).
  - **`FinanceV2Module` (`backend/src/modules/finance-v2/` & `app.module.ts`):**
    - `finance-v2.utils.ts`: `calculatePitBreakdown()` tự động khấu trừ 10% thuế TNCN tại nguồn với đợt chi trả >= `2.000.000đ` (làm tròn chuẩn VND).
    - `finance-v2.service.ts` & `finance-v2.controller.ts`: Cung cấp các endpoint `GET /api/finance-v2/status`, `POST /api/finance-v2/orders/:orderId/payment-intent` (Order-Based Checkout), `POST /api/finance-v2/orders/:orderId/refund-request`, `GET /api/finance-v2/contractor/earnings`, `POST /api/finance-v2/contractor/payouts` (`@Roles(UserRole.BOOSTER)`), và `GET /api/finance-v2/admin/summary`.
  - **Bảo vệ luồng ví cũ (`backend/src/modules/wallet/wallet.service.ts`):** Gắn feature flag `FINANCE_MODEL_V2_ENABLED` (mặc định `false`); khi bật sẽ chặn nạp ví tự do (`confirmDeposit`) và chặn `CUSTOMER` rút ví (`requestWithdrawal`).
- **Kiểm thử:** `npx --prefix backend tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi), **4/4** unit test `finance-v2.utils.test.ts` PASS.
