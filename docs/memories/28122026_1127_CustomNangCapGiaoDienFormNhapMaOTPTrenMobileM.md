### 2026-12-28 11:27 (GMT+7) — Custom nâng cấp giao diện Form nhập mã OTP trên Mobile (Midnight Neon & Glassmorphism)

- **Thay đổi (`leorankmobile/`):**
  - **`src/features/authentication/components/OtpCodeInput.tsx`:** Nâng cấp 6 ô nhập OTP theo phong cách kính mờ Midnight Navy (`56px`, bo góc `14px`), chữ số bảng `Chakra Petch` (`24px`) có ánh sáng neon `#92EEFF`, ô đang nhập có viền phát sáng neon + **con trỏ nhấp nháy dọc**, chấm mờ tinh tế ở ô trống, chặn viền trắng trình duyệt Web (`WEB_INPUT_NO_OUTLINE`) và giữ `fontSize: 16` tránh auto-zoom iOS Safari.
  - **`src/features/authentication/screens/LoginScreen.tsx` & `RegisterScreen.tsx`:**
    - Bỏ khung viền hộp thô và vòng tròn icon khiên thừa ở đầu màn OTP, đưa toàn bộ form OTP hòa mượt vào nền Midnight Navy `#050922` đồng bộ hoàn toàn với form Đăng nhập / Đăng ký.
    - Nâng cấp banner nguồn nhận mã OTP (gắn chấm nhịp `PulseDot` sống động) và đồng hồ đếm ngược tabular (`Clock`, chuyển đỏ khi còn `<= 30s`).
    - Thiết kế lại nút CTA chính **`Xác nhận & Đăng nhập`** / **`Xác nhận & Kích hoạt`**: trạng thái chưa đủ 6 số dùng nền kính xanh trầm gọn mắt; khi nhập đủ 6 số tự động phát sáng gradient neon **`#92EEFF`** kèm tia shimmer quét chéo & biểu tượng `ShieldCheck`.
    - Thay thế nút màu vàng rối mắt cũ bằng thẻ **`Gửi mã qua Email dự phòng`** dạng kính mờ có phân cấp 2 dòng rõ ràng (Tiêu đề + Email che) kèm viên thuốc **`Gửi ngay ›`**, phân tách bằng đường kẻ `HOẶC NHẬN QUA EMAIL`.
    - Gom cụm **`Gửi lại mã` / `Gửi lại sau Xs`** và **`Quay lại`** thành hàng nút pill gọn đẹp ở đáy.
- **Kiểm thử:** `leorankmobile` `tsc --noEmit` (**0 lỗi**), `eslint` trên 3 file OTP (**0 lỗi, 0 cảnh báo**), **45/45** unit & integration tests PASS (12/12 suites), Expo Metro Web live bundle (`http://localhost:8081`) **`200 OK`**.
