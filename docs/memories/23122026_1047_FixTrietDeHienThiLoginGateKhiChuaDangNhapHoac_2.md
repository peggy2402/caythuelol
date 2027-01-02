### 2026-12-23 10:47 (GMT+7) — Fix triệt để hiển thị Login Gate khi chưa đăng nhập hoặc bị 401 trên `/tft/comps`

- **Thay đổi (`src/components/home/TftTopCompsSection.tsx`):**
  - Chuẩn hóa kiểm tra cookie bằng regex `/(?:^|;\s*)token=([^;]+)/` (tránh khớp nhầm cookie phụ có đuôi `token=`), xóa `error` và chuyển về **Login Gate** ngay cả khi nhận `401`/`403` trong response hoặc `statusCode: 401`.
  - Ẩn thanh bộ lọc & nút `Làm mới` khi chưa đăng nhập để người dùng thấy ngay thẻ yêu cầu đăng nhập gọn đẹp.
