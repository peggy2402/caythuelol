### 2026-12-19 14:02 (GMT+7) — Sửa triệt để lỗi đè layout Card List & Responsive trên `/admin/games`

- **Nguyên nhân:** Card List dùng `lg:flex-row` kết hợp `min-w-[280px]` và `lg:max-w-xl` ở khối giữa, khiến ở `1024px`–`1440px` (khi sidebar đang mở) khối metrics (`Đánh giá`) tràn ra ngoài `max-w-xl` và đè trực tiếp lên nút `Đang Hiển Thị` / Sửa / Xóa.
- **Thay đổi (`src/app/(dashboard)/admin/games/page.tsx`):**
  - Chuyển card sang `xl:flex-row` (dưới `xl`, gồm cả `1024px`, tự động xuống hàng gọn gàng thành 2 tầng), bỏ `min-w-[280px]` và bỏ `lg:max-w-xl` để ở `1280px`–`1440px+` các cột tự co giãn không bao giờ đè nhau.
  - Đưa 4 nút Header (`Tất cả về Auto`, `Mặc Định`, `Thêm Game Mới`, `Lưu Hệ Thống`) thành 1 hàng gọn trên `1440px` (`xl:flex-row`) và lưới `grid-cols-2` cân đối trên Mobile.
  - Thay emoji `⚡` / `⚙️` ở nút `Auto`/`Manual` bằng icon `lucide-react` (`<Zap />`, `<Settings />`); thêm `whitespace-nowrap` & `custom-dark-scrollbar` cho chế độ Table.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).
