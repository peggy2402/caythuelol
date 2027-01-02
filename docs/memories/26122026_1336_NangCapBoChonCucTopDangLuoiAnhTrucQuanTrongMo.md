### 2026-12-26 13:36 (GMT+7) — Nâng cấp bộ chọn Cục Top dạng lưới ảnh trực quan trong modal báo giá & sửa thông số

- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx) & [EditQuoteDetailsModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/EditQuoteDetailsModal.tsx):** Thay thế `<select>` thuần bằng lưới thẻ ảnh Cục Top (`AOV_TOP_BADGES`) hiển thị trực tiếp ảnh huy hiệu + tên + tooltip + viền sáng active (`CheckCircle2`) trên cả Mobile và Desktop.
- **Kiểm thử:** `npx tsc --noEmit` PASS.
