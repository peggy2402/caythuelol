### 2026-12-27 21:47 (GMT+7) — Bỏ qua OTP thiết bị mới cho tài khoản `ADMIN` (vẫn giữ cơ chế đá phiên cũ)

- **[auth.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/auth/auth.service.ts):** Ngoại lệ `user.role === UserRole.ADMIN` bỏ qua bước `NEW_DEVICE_LOGIN` OTP (tránh kẹt khi email admin nội bộ `admin@leorank.site` không nhận được thư), đồng thời truyền `forceKickPrevious: true` để vẫn đá phiên đăng nhập cũ bảo mật 1 phiên tại 1 thời điểm.
- **Kiểm thử:** `npx --prefix backend tsc --noEmit` & `npm --prefix backend run build` PASS.


<<<<<<< HEAD
