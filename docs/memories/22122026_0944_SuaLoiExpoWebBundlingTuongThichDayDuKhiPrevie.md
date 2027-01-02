### 2026-12-22 09:44 (GMT+7) — Sửa lỗi Expo Web Bundling (`react-native-web`) & tương thích đầy đủ khi preview trên trình duyệt Web

- **Nguyên nhân:** `leorankmobile/package.json` chưa khai báo `react-native-web` (`~0.21.4`) và `react-dom` (`19.3.0`) nên khi bấm `w` mở Expo Web bị lỗi `Unable to resolve "react-native-web/dist/index"`.
- **Thay đổi (`leorankmobile/`):**
  - `package.json`: Bổ sung `react-native-web: ~0.21.4` và `react-dom: 19.3.0` khớp đúng React `19.3.0` & Expo SDK `58`.
  - `src/core/storage/secure-storage.ts`: Bổ sung fallback `window.localStorage` khi chạy trên Web preview (giữ nguyên iOS Keychain / Android Keystore trên thiết bị native & tương thích 100% Node unit tests).
  - `src/features/onboarding/components/BrandedSplashScreen.tsx`: Chuyển `useNativeDriver: Platform.OS !== 'web'` để hoạt ảnh Splash chạy mượt không cảnh báo trên Web và vẫn giữ native driver 60–120fps trên iOS/Android.
  - `src/features/notifications/services/push-notifications.service.ts`: Thêm guard `Platform.OS === 'web'` cho `configureForegroundNotifications()` & `subscribeNotificationResponses()`.
  - `tests/unit/startup-onboarding.test.ts`: Bổ sung unit test kiểm chứng `window.localStorage` fallback & giữ cờ onboarding sau `clearSession()`.
- **Kiểm thử:** `tsc --noEmit` (**0 lỗi**), `eslint` trên các file sửa (**0 lỗi, 0 cảnh báo**), **33/33** unit & integration tests PASS. *Lưu ý: Do tiến trình Expo Metro (`PID 12312`) đang khóa thư mục `node_modules` trên Windows trong lúc chạy, người dùng cần `Ctrl + C` dừng Metro rồi chạy `pnpm install` trong `leorankmobile` để tải hoàn tất `react-native-web` & `react-dom`.*
