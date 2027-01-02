### 2026-12-28 08:05 (GMT+7) — Bổ sung đầy đủ màn hình Đăng ký tài khoản (`RegisterScreen`) trên LeoRank Mobile đồng bộ thiết kế Midnight Navy + Neon `#92EEFF` & luồng kích hoạt Email OTP

- **Thay đổi (`leorankmobile/`):**
  - **API & Trạng thái đăng ký (`auth.types.ts`, `auth.service.ts`, `auth.store.ts`, `register-validation.ts`):**
    - Kết nối trực tiếp `POST /api/auth/register` (`username`, `email`, `phoneNumber`, `password`, `role: 'CUSTOMER'`) và tự động chuyển sang bước nhập mã **Email OTP 6 số** (`POST /api/auth/verify` & `POST /api/auth/resend`), sau đó tự động đăng nhập thẳng vào `Home` (`/(tabs)`).
    - Chuẩn hóa bộ kiểm tra form khớp 100% Backend/Web (`validateRegisterForm()` — username chữ/số >= 3 ký tự không dấu/khoảng trắng, email chuẩn, SĐT Việt Nam, mật khẩu >= 6 ký tự, khớp mật khẩu xác nhận) và thanh đo độ mạnh mật khẩu 3 nấc (`Yếu` / `Trung bình` / `Mạnh`).
  - **Giao diện & Điều hướng (`RegisterScreen.tsx`, `app/(auth)/register.tsx`, `app/(auth)/_layout.tsx`, `LoginScreen.tsx`, `startup-routing.ts`):**
    - Đồng bộ hoàn toàn ngôn ngữ thiết kế của `LoginScreen`: nền Midnight Navy `#050922`, banner tổng hợp đa tựa game zoom-out mượt, cụm Logo phát sáng bám sát viền + `"Leo Rank GG"`, nút quay lại góc trên trái, 5 ô nhập liệu không viền focus trắng (`WEB_INPUT_NO_OUTLINE`, `fontSize: 16` tránh auto-zoom iOS Safari), nút CTA neon **`#92EEFF`** kèm shimmer, nút **Đăng ký nhanh với Google** và liên kết chuyển đổi 2 chiều giữa Đăng nhập ⇄ Đăng ký.
    - Mở quyền đi qua route guard cho `/(auth)/register` trong `resolveRouteGuardRedirect()` khi người dùng đã qua Onboarding nhưng chưa đăng nhập.
  - **Unit Test (`tests/unit/auth-register.test.ts`):** Bổ sung 4 test case kiểm tra validation form đăng ký, thang đo độ mạnh mật khẩu và route guard cho `/(auth)/register`.
- **Kiểm thử:** `tsc --noEmit` (**0 lỗi**), `eslint` trên cả 11 file (**0 lỗi, 0 cảnh báo**), **45/45** unit & integration tests PASS (12/12 suites), Metro Bundler Web (`http://localhost:8081`) biên dịch **`200 OK`**, **0 native dialog / 0 Unicode emoji icon**.
