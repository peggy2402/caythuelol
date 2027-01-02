### 2026-12-23 16:58 (GMT+7) — Thiết kế lại màn hình Đăng nhập Mobile (`LoginScreen`) chuẩn giao diện mẫu Midnight Navy + Banner đa tựa game + Logo `"Leo Rank GG"` & Animation 60–120fps

- **Thay đổi (`leorankmobile/`):**
  - **Đóng gói Banner tổng hợp icon các tựa game (`assets/auth/login-games-collage.jpg`):** Tối ưu hóa bằng `sharp` (`1170×720` Retina sắc nét) hiển thị tràn viền phía trên màn hình đăng nhập, kết hợp dải chuyển màu mượt vào nền xanh đêm `#050922`.
  - **Thiết kế lại `src/features/authentication/screens/LoginScreen.tsx` khớp bố cục mẫu:**
    - Đặt cụm **Logo LeoRank phát sáng + chữ `"Leo Rank GG"`** nổi bật chính giữa phần chuyển tiếp của ảnh banner đa tựa game.
    - Tiêu đề chào mừng căn giữa (`Chào mừng đến Leo Rank GG`), mô tả phụ, đường kẻ mảnh và form đăng nhập xanh đêm tối giản hiện đại (ô nhập trong mờ có icon `User`/`Lock`/`Eye`, `fontSize: 16` tránh auto-zoom trên iOS Safari, viền sáng vàng hổ phách khi focus).
    - Nút **`Đăng nhập`** gradient cam-vàng phát sáng (`#FF7A00 ➔ #F59E0B ➔ #FBBF24`) kèm hiệu ứng vệt sáng **shimmer** quét ngang mượt mà; giữ đầy đủ nút **Google OAuth**, checkbox **Duy trì đăng nhập 30 ngày**, và toàn bộ bước **Xác thực OTP 1 thiết bị / Email OTP** (đồng hồ đếm ngược, gửi lại mã, kênh dự phòng Email) trong cùng ngôn ngữ thiết kế.
  - **Biên đạo hiệu ứng vào mượt mà 60–120fps:** Ảnh banner zoom-out mượt (`1.12 ➔ 1.02`) + trôi nhẹ liên tục; cụm Logo + `"Leo Rank GG"`, tiêu đề, mô tả, từng ô nhập liệu, nút Đăng nhập, Google OAuth và chân trang bảo mật trượt lên phân tầng (staggered `FadeSlideIn` với `Easing.bezier(0.16, 1, 0.3, 1)`).
- **Kiểm thử:** `tsc --noEmit` (**0 lỗi**), `eslint` (**0 lỗi, 0 cảnh báo**), **41/41** unit & integration tests PASS (11/11 suites), Metro Bundler Web (`http://localhost:8081`) biên dịch **`200 OK`**, **0 native dialog / 0 Unicode emoji icon**.
