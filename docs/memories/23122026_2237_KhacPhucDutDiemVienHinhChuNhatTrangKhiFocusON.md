### 2026-12-23 22:37 (GMT+7) — Khắc phục dứt điểm viền hình chữ nhật trắng khi focus ô nhập trên Expo Web (HMR style update + inline `outlineStyle: 'none'`)

- **Nguyên nhân:** Ở bản trước, thẻ `<style id="leorank-mobile-web-polish">` trong `app/_layout.tsx` chỉ ghi CSS khi thẻ chưa tồn tại nên Fast Refresh không cập nhật quy tắc `outline: none`, đồng thời `<TextInput>` của `react-native-web` chưa gán trực tiếp `outlineStyle: 'none'`.
- **Thay đổi (`leorankmobile/`):**
  - `app/_layout.tsx`: Luôn cập nhật lại `style.textContent` kể cả khi thẻ `<style>` đã tồn tại (kèm `outline: 0 none !important; outline-style: none !important; outline-width: 0 !important; box-shadow: none !important;`).
  - `src/features/authentication/screens/LoginScreen.tsx`: Gán trực tiếp inline `WEB_INPUT_NO_OUTLINE` (`outlineStyle: 'none', outlineWidth: 0, outlineColor: 'transparent'`) lên cả 2 `<TextInput>` (Tài khoản & Mật khẩu) để loại bỏ 100% khung hình chữ nhật trắng ngay lập tức.
- **Kiểm thử:** `tsc --noEmit` (**0 lỗi**), `eslint` (**0 lỗi, 0 cảnh báo**), Metro Bundler Web (`http://localhost:8081`) biên dịch **`200 OK`**.
