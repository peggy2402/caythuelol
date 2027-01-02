### 2026-12-19 22:10 (GMT+7) — Nâng cấp UI/UX Mobile cho `MatchFormModal` & `OrderMatchHistoryList` (`/orders/[id]`)

- **Vấn đề:**
  1. `MatchFormModal` dùng `z-50` nên bị nút Chat nổi (`z-[60]` trong `ChatWindow.tsx`) đè lên góc dưới phải trên mobile (`360x800` & iPhone).
  2. Toàn bộ phần nhập Match ID, danh sách 10 trận gần đây (kèm chữ `"Bấm chọn"` thừa) và form nhập thủ công + nút Lưu xếp chồng dọc, khiến người dùng mobile phải cuộn rất dài mới thấy form hoặc nút submit.
  3. Trong `OrderMatchHistoryList`, 2 nút `Nhập nhanh danh sách (Paste)` và `Thêm thủ công 1 trận` xếp dọc tốn diện tích, và card trận LMHT lặp lại dòng `KDA: 5/10/4 (171 CS)` ngay dưới khối `5 / 10 / 4 • 0.90:1 KDA`.
- **Thay đổi:**
  - `src/app/(dashboard)/orders/[id]/components/MatchFormModal.tsx`:
    - Render qua `createPortal(..., document.body)` với `z-[9990]` và hỗ trợ bấm backdrop để đóng, loại bỏ hoàn toàn lỗi nút Chat nổi đè lên modal; bo tròn dạng bottom-sheet trên mobile (`rounded-t-2xl sm:rounded-2xl`).
    - Tách luồng thêm trận Riot Games thành 2 tab gọn gàng (`Từ lịch sử / Match ID` và `Nhập thủ công`), tự động chuyển sang tab `Nhập thủ công` sau khi `Lấy Info` thành công; bỏ chữ `"Bấm chọn"` thừa ở từng dòng trận gần đây để tăng khoảng thở trên màn 360px.
    - Ghim nút submit (`Thêm trận đấu` / `Lưu thay đổi`) ở footer cố định có `env(safe-area-inset-bottom)` để luôn thấy ngay không cần cuộn.
  - `src/app/(dashboard)/orders/[id]/components/OrderMatchHistoryList.tsx`:
    - Chuyển 2 nút đầu mục sang `grid-cols-2` gọn gàng trên mobile (`Paste nhanh` / `Thêm 1 trận`); nâng modal xác nhận xóa tất cả lên `z-[9990]`.
    - Khử trùng lặp dòng `KDA: X/Y/Z` khi card đã hiển thị KDA ở header (chỉ giữ badge thông tin phụ như `171 CS` nếu có).
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).
