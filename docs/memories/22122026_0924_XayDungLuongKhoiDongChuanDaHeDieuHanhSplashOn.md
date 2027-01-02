### 2026-12-22 09:24 (GMT+7) — Xây dựng luồng khởi động chuẩn đa hệ điều hành (Splash ➔ Onboarding ➔ Login ➔ Home) trên `leorankmobile`

- **Luồng điều hướng 3 kịch bản chuẩn xác:**
  1. **Người lần đầu tải app (`!hasCompletedOnboarding && !authenticated`):** `Splash ➔ Onboarding (4 bước đa tựa game) ➔ Login ➔ Home`.
  2. **Người đã từng tải app / đã đăng xuất (`hasCompletedOnboarding && !authenticated`):** `Splash ➔ Login ➔ Home`.
  3. **Người đã đăng nhập (`authenticated`):** `Splash ➔ Home` (đồng thời tự đánh dấu `hasCompletedOnboarding = true` để lần đăng xuất sau vào thẳng `Splash ➔ Login`).
- **Thay đổi chi tiết (`leorankmobile/`):**
  - `src/core/storage/secure-storage.ts`: Thêm `getHasCompletedOnboarding()` & `setHasCompletedOnboarding()` (`leorank_onboarding_completed_v1`), giữ bền vững không bị xóa khi gọi `clearSession()` lúc đăng xuất.
  - `src/features/onboarding/services/startup-routing.ts` & `stores/onboarding.store.ts`: Bộ định tuyến khởi động thuần khiết (`resolveStartupRoute`, `resolveRouteGuardRedirect`) và Zustand store quản lý trạng thái onboarding.
  - `src/features/onboarding/components/BrandedSplashScreen.tsx`: Màn Splash nhận diện thương hiệu LeoRank phối hợp `expo-splash-screen` (`preventAutoHideAsync` ➔ `hideAsync` ngay khung vẽ đầu tiên để không lóe trắng trên Android 10–15 / iOS 15–18), hoạt ảnh `useNativeDriver: true` 60–120fps, bảo vệ `useSafeAreaInsets` cho cả Home Indicator iOS lẫn thanh điều hướng Android, chỉ mờ dần sau khi route đích đã gắn xong bên dưới (zero-flicker).
  - `src/features/onboarding/screens/OnboardingScreen.tsx` & `app/(auth)/onboarding.tsx`: 4 trang giới thiệu đa tựa game (`Đa tựa game All-to-All`, `Tiến độ & Trận đấu Realtime`, `SePay VietQR & Ký quỹ Escrow`, `Bảo mật OTP 1 thiết bị`) với UI Dark Gaming vector SVG (`lucide-react-native`, 0 emoji), tự co giãn theo màn hình nhỏ (`height < 700` iPhone SE / Android 360px), `maxFontSizeMultiplier` tránh vỡ bố cục khi phóng to chữ hệ điều hành, nút `Bỏ qua`, nút `Quay lại`, chấm chuyển trang bấm được, phản hồi Haptics, hỗ trợ phím Back cứng trên Android và `getItemLayout` mượt trên mọi dòng máy Android/iOS.
  - `app/_layout.tsx`, `app/(auth)/_layout.tsx` & `src/features/orders/screens/DashboardScreen.tsx`: Nối luồng khởi động chuẩn + chặn gọi API Dashboard khi chưa đăng nhập trong lúc cold-start redirect.
  - `tests/unit/startup-onboarding.test.ts`: Thêm 4 bộ kiểm thử tự động phủ cả 3 kịch bản khởi động và kiểm chứng giữ cờ onboarding sau `clearSession()`.
- **Kiểm thử & QA:**
  - `pnpm --dir leorankmobile typecheck`: **0 lỗi**.
  - `eslint` trên toàn bộ file mới/sửa: **0 lỗi, 0 cảnh báo**.
  - Unit & Integration Tests: **32/32 PASS** (0 failures).
  - Rà soát chuẩn UI (`AGENTS.md`): **0 native dialog**, **0 Unicode emoji UI icons**.
  - Metro Bundler Hermes **iOS & Android**: đều biên dịch **`200 OK`**.
  - *Phạm vi chưa chạy thực tế:* Chưa chạm/vuốt trực tiếp trên thiết bị vật lý iPhone/Android (đề nghị Reload Expo Go trên máy thật để kiểm tra trực quan trải nghiệm vuốt & hiệu ứng Splash).
