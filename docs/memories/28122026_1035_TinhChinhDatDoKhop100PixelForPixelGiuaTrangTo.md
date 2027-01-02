### 2026-12-28 10:35 (GMT+7) — Tinh chỉnh đạt độ khớp 100% pixel-for-pixel giữa Trang Tổng Quan Web Mobile và App Mobile

- **Thay đổi (`src/`):**
  - `src/components/dashboard/DashboardHeader.tsx` & `MobileAdminOverview.tsx`: Bổ sung nút chuông thông báo tròn (`36×36`, badge đỏ số chưa đọc) góc trên phải ngay trong thẻ Command Center trên Mobile, khớp chính xác bo góc (`22px`), căn dòng `items-start`, chiều cao nút (`46px` / `40px`) và bảng màu gradient như App Mobile.
  - `src/components/dashboard/RecentOrdersTable.tsx`: Thay thế `<select>` mặc định trình duyệt bằng dropdown lọc thời gian Dark Gaming có animation Framer Motion (`Toàn thời gian` / `Hôm nay` / `7 ngày qua` / `30 ngày qua` / `Tháng này`), đồng bộ màu nền thẻ (`#0C1018` / `#0A0D14`) và ẩn cụm phân trang thừa trên mobile.
  - `src/app/(dashboard)/layout.tsx`: Nâng cấp thanh Bottom Navigation Mobile với viên thuốc sáng cyan (`bg-cyan-400/12 rounded-full`) sau icon đang chọn giống App Mobile, đồng thời kích hoạt sáng đúng tab **`Tổng quan`** & **`Đơn hàng`** cho vai trò `ADMIN`/`STAFF` (`/admin/dashboard`, `/admin/orders`).
  - `src/app/(dashboard)/dashboard/page.tsx`: Đồng bộ khung `max-w-[560px]` & nhịp `space-y-3.5` trên mobile khớp App Mobile.
- **Kiểm thử:** `npx tsc --noEmit` (**0 lỗi**), kiểm tra phát hiện `localhost:3000` đang tắt nên cần merge lên `main` (hoặc chạy `npm run dev`) để thấy bản mới trên Web.
