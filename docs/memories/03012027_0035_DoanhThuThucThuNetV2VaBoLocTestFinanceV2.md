# Trừ hoàn tiền vào Doanh thu thực thu (Net V2) & Bộ lọc Production/Test ở `/admin/finance-v2`
**Thời gian:** 03/01/2027 00:35 (GMT+7)

## Giải thích & Thay đổi
- **Khấu trừ hoàn tiền khỏi Doanh thu thực thu ([finance-v2.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/finance-v2/finance-v2.service.ts#L630-L715)):**
  - Tính `netPaidRevenue = Math.max(0, grossPaidOrders - completedRefundAmount)` và `totalTransferFee` từ `payoutRequestModel`.
  - Ở [admin/finance-v2/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/admin/finance-v2/page.tsx#L415-L455), thẻ KPI 1 hiển thị rõ **`Doanh thu thực thu (Net V2)`** (`Tổng thu QR - Đã hoàn về TK gốc`) và thẻ KPI 2 hiển thị thêm **`Phí rút thu`**.
- **Bộ lọc `Production` / `Test` / `Tất cả` ([finance-v2.controller.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/finance-v2/finance-v2.controller.ts#L96-L115), [finance-v2.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/finance-v2/finance-v2.service.ts#L630-L735), [admin/finance-v2/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/admin/finance-v2/page.tsx#L390-L410)):**
  - Hỗ trợ query `?scope=prod|test|all` cho cả `/admin/summary` và `/admin/queue` (mặc định `prod` để tách sạch dữ liệu Test/Sandbox khỏi danh sách Production).

## Kiểm thử
- `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build`.
