### 2026-12-23 22:32 (GMT+7) — Gỡ viền focus trắng mặc định của trình duyệt trên toàn bộ ô nhập Mobile Web & tinh chỉnh UI ô Tài khoản / Mật khẩu

- **Thay đổi (`leorankmobile/`):**
  - `app/_layout.tsx`: Bổ sung CSS toàn cục cho Expo Web tắt triệt để `outline` trắng mặc định khi focus trên `input`/`textarea`/`select`, ẩn nút mắt trùng lặp `::-ms-reveal` / `::-ms-clear` của trình duyệt, và khóa nền `:-webkit-autofill` không bị đổi sang màu trắng khi Chrome tự điền email/mật khẩu.
  - `src/features/authentication/screens/LoginScreen.tsx`: Nâng cấp cả 2 ô nhập Tài khoản & Mật khẩu (`height: 52`, nền kính mượt, con trỏ `selectionColor: #92EEFF`, chỉ khung ngoài phát sáng nhẹ `#92EEFF` khi focus) và tinh chỉnh nút ẩn/hiện mật khẩu thành nút bo góc phản hồi đàn hồi (`AnimatedPressable`) sáng neon `#92EEFF` khi đang hiện mật khẩu.
- **Kiểm thử:** `tsc --noEmit` (**0 lỗi**), `eslint` (**0 lỗi, 0 cảnh báo**), Metro Bundler Web (`http://localhost:8081`) biên dịch **`200 OK`**.
