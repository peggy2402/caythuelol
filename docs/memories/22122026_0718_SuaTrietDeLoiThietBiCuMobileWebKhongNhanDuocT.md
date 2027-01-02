### 2026-12-22 07:18 (GMT+7) — Sửa triệt để lỗi thiết bị cũ (Mobile/Web) không nhận được thông báo & mã OTP khi đăng nhập sang thiết bị mới

- **Chẩn đoán nguyên nhân gốc (5 lỗ hổng liên hoàn đã tái hiện & kiểm chứng):**
  1. **Mobile (`leorankmobile`) chưa từng lắng nghe `device_login_otp` / `device_login_otp_dismissed` / `session_revoked` và chưa có Modal/Thông báo hiển thị OTP:** Mobile vẫn kết nối Socket.IO nên backend đếm `deliveredSockets = 1` (`deliveryChannel = 'DEVICE'`), bỏ qua gửi Email và báo Web chờ mã trên điện thoại, nhưng Mobile bỏ qua hoàn toàn sự kiện socket này.
  2. **Backend `AuthController.login` & `verifyDeviceLogin` đánh mất claim `sid` (`active_session_id`) trên JWT của Mobile/Desktop:** `result.user` trả từ `AuthService` không mang `active_session_id`, nên `SessionService.issueTokenPair` ký JWT với `sid: undefined` ➔ khiến `JwtAuthGuard` trả `401 SESSION_REVOKED` cho các API bảo mật (gồm cả đăng ký Push Token) và làm lệch `sessionId` trên Socket.IO.
  3. **Thiếu Push Notification (`ExpoPushService`) & API kéo lại OTP chờ (`GET /auth/login/pending-device-otp`):** Khi điện thoại khóa màn hình/chạy nền hoặc mạng vừa chập chờn kết nối lại, sự kiện Socket.IO bị trôi mất vĩnh viễn.
  4. **Mobile `socket.client.ts` không bảo toàn listener khi tạo lại `socketInstance`** sau reconnect hoặc refresh token.
  5. **`parseDeviceLabel`** hiển thị `"Trình duyệt trên Thiết bị khác"` cho `Expo/CFNetwork`/`okhttp`.
- **Thay đổi:**
  - **Backend:**
    - `backend/src/common/utils/session-cache.util.ts`: Nâng cấp `parseDeviceLabel(ua, clientType)` nhận diện chuẩn `Ứng dụng LeoRank (iOS/Android)` & `LeoRank Desktop`; bổ sung mã hóa ngắn hạn AES-256-GCM (`encryptShortLivedOtp`/`decryptShortLivedOtp`, tự hủy theo TTL 5 phút).
    - `backend/src/database/schemas/VerificationCode.ts` & `backend/src/common/expo-push.service.ts`: Thêm `otpEncrypted` (TTL 5 phút) và mở rộng payload data `DEVICE_LOGIN_OTP` cho Expo Push ưu tiên cao (`high` / `time-sensitive`).
    - `backend/src/modules/session/session.service.ts`: Gắn bắt buộc `sessionId` vào claim `sid` trong `issueTokenPair` và chặn refresh token của thiết bị đã bị đá (`deviceUuid !== active_device_id`).
    - `backend/src/modules/auth/auth.service.ts` & `auth.controller.ts`: Truyền `sessionId` từ `login`/`verifyDeviceLoginOtp` sang `issueTokenPair` (không lộ `sessionId` ra JSON), bắn kèm Expo Push Notification (`notifyOldMobileDevicePush`) khi tạo/gửi lại OTP, bổ sung `GET /auth/login/pending-device-otp` (bảo vệ bởi `JwtAuthGuard` + kiểm tra khớp tuyệt đối `sid === active_session_id`).
    - `backend/src/modules/auth/device-otp-delivery.test.ts`: Bộ test hồi quy 3 kịch bản (JWT `sid`, Expo Push + pending OTP recovery có cách ly phiên sai, và `parseDeviceLabel`).
  - **Mobile (`leorankmobile`):**
    - `src/infrastructure/realtime/socket.client.ts`: Registry `onLeoRankSocketEvent` & `onLeoRankSocketConnect` tự gắn lại listener mỗi lần reconnect/tạo socket mới, tự kết nối lại khi JWT thay đổi.
    - `src/features/authentication/components/DeviceSessionGuard.tsx` & `app/_layout.tsx`: Guard toàn cục hiển thị popup Dark Gaming 6 ô mã OTP + đếm ngược + rung haptic + thông báo cục bộ (`showLocalDeviceOtpNotification`) + nút **Không phải tôi (Chặn)** gọi `POST /auth/login/deny-device`; tự kéo lại OTP chờ qua `GET /auth/login/pending-device-otp` khi mở app, khi `AppState` chuyển `'active'`, khi Socket connect và khi chạm Push Notification; xử lý đăng xuất gọn gàng kèm thông báo khi nhận `session_revoked`.
    - `src/features/notifications/services/push-notifications.service.ts`: Bổ sung `showLocalDeviceOtpNotification`, `parseDeviceOtpNotificationData`, `onDeviceOtpNotification` và lắng nghe cả foreground receive lẫn notification tap.
    - `src/features/authentication/services/auth.service.ts`, `stores/auth.store.ts`, `types/auth.types.ts`, `index.ts`, `tests/unit/auth-otp.test.ts`: Bổ sung `getPendingDeviceOtp`, `denyDeviceOtp`, reconnect socket sau refresh token và 2 unit test mới.
  - **Web (`src/components/DeviceSessionGuard.tsx`):** Bổ sung `syncPendingOtp` gọi `/api/auth/login/pending-device-otp` khi mount, khi `socket` reconnect, và khi focus/mở lại tab; bổ sung Bearer header + `credentials: 'include'` cho `/api/auth/login/deny-device`.
- **Kiểm thử & Debug:**
  - Backend: `device-otp-delivery.test.ts` (**3/3 PASS** sau khi xác nhận 3/3 RED trước bản vá), `npx tsc -p tsconfig.build.json --noEmit` (**0 lỗi**), `npm --prefix backend run build` (`nest build`, **0 lỗi**).
  - Web: `npx tsc --noEmit` (**0 lỗi**). *(Lưu ý: `npx eslint` ở root gặp lỗi config `@rushstack/eslint-patch` có sẵn với ESLint 9.39.5, không phải lỗi cú pháp code).*
  - Mobile (`leorankmobile`): `pnpm typecheck` (**0 lỗi**), `eslint` trên toàn bộ 8 file mới/sửa (**0 lỗi, 0 cảnh báo**), `auth-otp.test.ts` + 3 bộ integration tests (**11/11 PASS**).
  - *Phạm vi chưa chạy thực tế:* Chưa test chuyển đổi trực tiếp giữa 2 thiết bị vật lý thật (iPhone/Android + Chrome Production) vì Backend mới chưa deploy lên Render Production cho tới khi merge `dev ➔ main`.
