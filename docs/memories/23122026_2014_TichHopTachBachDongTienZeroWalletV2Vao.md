### 2026-12-23 20:14 (GMT+7) — Tích hợp & Tách bạch Dòng tiền Zero-Wallet (V2) vào `/admin/dashboard`

- **Backend (`backend/src/modules/admin/services/admin-analytics.service.ts`):**
  - Inject optional `OrderPayment`, `PayoutRequest`, `RefundTransaction` và trả về object `stats.financeV2` tách bạch hoàn toàn khỏi số liệu Ví cũ (V1), bao gồm cả số liệu **lũy kế (all-time)** và **theo kỳ lọc (period)**: `PaidOrders`, `PayoutsNet`, `PitWithheld`, `RefundsOut`, `NetCash`, `awaitingPaymentsCount`.
- **Frontend (`src/app/(dashboard)/admin/dashboard/page.tsx`):**
  - Gắn nhãn rõ `Luồng Ví cũ (V1)` cho khối Balance Sheet V1 và bổ sung khối riêng biệt **Dòng tiền Zero-Wallet (V2 — Thanh toán trực tiếp theo đơn)** kèm link nhanh sang `/admin/finance-v2`.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build`.
