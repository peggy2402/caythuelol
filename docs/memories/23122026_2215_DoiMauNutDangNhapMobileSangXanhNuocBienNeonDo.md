### 2026-12-23 22:15 (GMT+7) — Đổi màu nút Đăng nhập Mobile sang xanh nước biển neon `#92EEFF` đồng bộ thương hiệu

- **Thay đổi (`leorankmobile/src/features/authentication/screens/LoginScreen.tsx`):**
  - Chuyển nút CTA **`Đăng nhập`** và **`Xác nhận & Đăng nhập` (OTP)** sang gradient xanh nước biển neon **`#92EEFF ➔ #74E8FF ➔ #52DFFF`** kèm glow phát sáng `#92EEFF`, chữ đậm `#050922` tương phản cao (WCAG AAA) và giữ độ sáng rõ ràng ở trạng thái chưa nhập (`opacity: 0.72`).
  - Đồng bộ màu viền focus ô nhập liệu, icon focus và checkbox **Duy trì đăng nhập** sang neon `#92EEFF`.
- **Kiểm thử:** `tsc --noEmit` (**0 lỗi**), `eslint` (**0 lỗi, 0 cảnh báo**), Metro Bundler Web (`http://localhost:8081`) biên dịch **`200 OK`**.
