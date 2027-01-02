### 2026-12-23 09:00 (GMT+7) — Bổ sung API `/api/tft/comps` & Khối "Các Đội Hình ĐTCL Hàng Đầu" (MetaTFT)

- **Thay đổi:**
  - Chuẩn hóa kiểm tra cookie bằng regex `/(?:^|;\s*)token=([^;]+)/` (tránh khớp nhầm cookie phụ có đuôi `token=`), xóa `error` và chuyển về **Login Gate** ngay cả khi nhận `401`/`403` trong response hoặc `statusCode: 401`.
  - Ẩn thanh bộ lọc & nút `Làm mới` khi chưa đăng nhập để người dùng thấy ngay thẻ yêu cầu đăng nhập gọn đẹp.
