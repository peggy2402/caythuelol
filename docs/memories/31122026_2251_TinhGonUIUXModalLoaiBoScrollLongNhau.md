### 2026-12-31 22:51 (GMT+7) — Tinh gọn UI/UX modal `Cập nhật trận đấu` (`MatchFormModal.tsx`) loại bỏ scroll lồng nhau

- **[MatchFormModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/MatchFormModal.tsx):**
  - Bỏ 2 hộp `max-h` + `overflow-y-auto` lồng nhau và bỏ danh sách lặp thứ hai (`Đã tích chọn X trận`), chỉ giữ **1 vùng cuộn duy nhất** cho danh sách trận đấu.
  - Cho phép nhập nhanh `±LP / ±RR` trực tiếp (inline) ngay trên dòng trận đấu đã tích chọn.
  - Ghim cố định thanh hành động **Sticky Footer** (`Đã chọn X trận` + `Hủy chọn tất cả` + `Lưu X trận đã chọn`) ở đáy modal với `env(safe-area-inset-bottom)`.
- **Kiểm thử:** `npx tsc --noEmit` PASS.
