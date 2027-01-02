### 2026-12-27 17:25 (GMT+7) — Sửa lỗi render thừa số `0` ở cột `Giá trị (VNĐ)` trên `/admin/orders`

- **[admin/orders/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/admin/orders/page.tsx):** Đổi điều kiện `{depositAmount && depositAmount < totalAmount && ...}` thành `{Number(depositAmount || 0) > 0 && Number(depositAmount) < totalAmount && ...}` trên cả thẻ Mobile và bảng Desktop để không render số `0` khi `deposit_amount === 0` (đơn báo giá).
- **Kiểm thử:** `npx tsc --noEmit` PASS.
