### 2026-12-15 12:36 (GMT+7) — Sửa triệt để lỗi 403 Booster mới thăng cấp, CookieConsent đè nút Lưu & thừa dấu `+`

- **Backend (`backend/src/common/guards/roles.guard.ts`):** Bổ sung fallback kiểm tra `role` mới nhất từ MongoDB khi JWT cũ chưa kịp refresh (VD: Admin vừa thăng cấp `CUSTOMER -> BOOSTER`), giúp Booster dùng ngay được `/api/boosters/*` mà không bị 403 Forbidden.
- **`src/components/CookieConsent.tsx`:** Căn giữa phía dưới (`sm:left-1/2 sm:-translate-x-1/2 z-[60]`) để không bị Sidebar che bên trái và không đè nút nổi `Lưu toàn bộ thay đổi` bên phải.
- **`src/app/(dashboard)/booster/services/page.tsx`:** Xóa dấu `+` thừa ở nút `Thêm Dịch Vụ Mới Ngay`, hiển thị chi tiết `message` lỗi thật từ Backend khi sync thất bại, và tự động ẩn nút nổi `Lưu toàn bộ thay đổi` khi đang mở bất kỳ modal nào (Bảng giá Rank, Thêm/Sửa dịch vụ, Chọn tướng tủ).
- Kiểm thử: `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi).
