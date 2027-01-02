### 2026-12-31 23:38 (GMT+7) — Sửa lỗi nháy nút Nạp/Rút V1 & làm rõ nhãn `Số dư ví cũ (Hệ thống V1)` trên `/wallet`

- **[wallet/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/wallet/page.tsx):**
  - Thêm trạng thái `financeV2Loaded` kèm skeleton chờ trước khi render khu vực nút hành động, loại bỏ hiện tượng nháy 2 nút `Nạp tiền` / `Rút tiền` khi tải lại trang ở Mô hình B.
  - Khi `financeV2Enabled && userRole === 'CUSTOMER'`, đổi nhãn thành **`Số dư ví cũ (Hệ thống V1)`** thay cho `Số dư hiện tại (Khả dụng rút)`.
- **Kiểm thử:** `npx tsc --noEmit` PASS.
