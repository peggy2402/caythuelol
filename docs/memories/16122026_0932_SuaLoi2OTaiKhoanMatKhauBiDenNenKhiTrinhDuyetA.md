### 2026-12-16 09:32 (GMT+7) — Sửa lỗi 2 ô Tài khoản & Mật khẩu bị đen nền khi trình duyệt autofill trên trang Đăng nhập

- **Nguyên nhân:** Rule `input:-webkit-autofill` toàn cục trong `src/app/globals.css` ép cứng nền `#09090b` (đen) + chữ trắng cho mọi `<input>` tự động điền, đè lên các ô nền sáng (`bg-zinc-50`) trên trang `/login`, `/register` và `/forgot-password`.
- **Thay đổi:**
  - `src/app/globals.css`: Bổ sung rule `input.autofill-light:-webkit-autofill`, `input.bg-zinc-50:-webkit-autofill`, `input.bg-white:-webkit-autofill` giữ nền sáng `#fafafa` và chữ tối `#18181b` cho toàn bộ ô nhập liệu nền sáng (vẫn giữ nguyên autofill nền tối cho khu vực Dark Gaming UI).
  - `src/app/(auth)/login/page.tsx`: Gắn class `autofill-light`, chuẩn hóa `text-base sm:text-sm` chống auto-zoom iOS trên 2 ô tài khoản/mật khẩu và chỉnh hover icon ẩn/hiện mật khẩu sang `hover:text-zinc-800`.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npx eslint src/app/(auth)/login/page.tsx` (0 lỗi).
