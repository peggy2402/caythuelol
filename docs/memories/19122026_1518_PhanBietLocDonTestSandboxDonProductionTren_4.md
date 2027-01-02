### 2026-12-19 15:18 (GMT+7) — Phân biệt & lọc Đơn Test (Sandbox) / Đơn Production trên `/admin/orders`

- **Backend (`backend/src/modules/admin/services/admin-disputes.service.ts`):**
  - Mở rộng `getOrders` hỗ trợ tham số `env` (`ALL` | `PRODUCTION` | `TEST`), lọc theo `isTest` / `details.isTest` / `isTestAccount` của `customerId` & `boosterId`, cập nhật `summaryStats` theo đúng môi trường lọc và trả về cờ `isTest` trên từng đơn.
- **Frontend (`src/app/(dashboard)/admin/orders/page.tsx`):**
  - Bổ sung bộ lọc môi trường (`Mọi đơn` / `Đơn Thật` / `Đơn Test`) và gắn badge `SANDBOX` (`<FlaskConical />`) cạnh mã đơn `#BK-...` trên cả Mobile Card View và Desktop Table View.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi), `npx --prefix backend tsc --noEmit` (0 lỗi).
