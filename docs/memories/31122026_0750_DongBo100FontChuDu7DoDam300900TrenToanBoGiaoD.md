### 2026-12-31 07:50 (GMT+7) — Đồng bộ 100% font chữ `Be Vietnam Pro` (đủ 7 độ đậm 300–900) trên toàn bộ giao diện Mobile (iOS, Android & Web)

- **Thay đổi (`leorankmobile/`):**
  - **Đóng gói đầy đủ 7 file font Google Fonts chính thức (`assets/fonts/BeVietnamPro-{Light,Regular,Medium,SemiBold,Bold,ExtraBold,Black}.ttf`) & cài `expo-font@58.0.12`** (`package.json`, `pnpm-lock.yaml`, `app.json`) để chạy mượt ngoại tuyến 100% trên cả iOS, Android và Web.
  - **Hệ thống Typography toàn cục (`src/design-system/typography/be-vietnam-pro.ts`, `typography.ts`, `index.ts`):**
    - Định nghĩa `BE_VIETNAM_PRO_FONTS`, `FontFamily` (`300..900`) và `resolveBeVietnamProFontFamily(fontWeight)` tự động ánh xạ chuẩn từng độ đậm (`fontWeight`) sang đúng static TTF trên iOS/Android (tránh faux-bold / rơi về Roboto/San Francisco) và sang `"Be Vietnam Pro"` trên Web.
    - Bổ sung `installGlobalBeVietnamProTypography()` tự động áp `Be Vietnam Pro` cho **100% `<Text>` và `<TextInput>`** trên toàn bộ các màn hình, modal, tab bar, sidebar drawer, thẻ đơn hàng và nút bấm.
  - **Nạp font toàn cục & đồng bộ Web CSS (`app/_layout.tsx`):**
    - Gọi `useFonts(BE_VIETNAM_PRO_FONTS)` ngay tại `RootLayout` (giữ mượt dưới màn `BrandedSplashScreen` đến khi font sẵn sàng), nâng cấp Google Fonts Web lên đủ `wght@300;400;500;600;700;800;900`, và áp `font-family: "Be Vietnam Pro", ... !important` lên `html, body, #root, [dir="auto"], input, textarea, select, button`.
  - **Gỡ bỏ hoàn toàn các font cũ pha tạp (`Chakra Petch`, `AvenirNext`, `sans-serif-condensed`):** Cập nhật toàn bộ `OnboardingScreen.tsx`, `LoginScreen.tsx`, `RegisterScreen.tsx`, `OtpCodeInput.tsx` về dùng `FontFamily` (`Be Vietnam Pro`).
- **Kiểm thử:** `leorankmobile` `tsc --noEmit` (**0 lỗi**), `eslint` trên cả 8 file (**0 lỗi, 0 cảnh báo**), `LEFTOVER_OLD_FONTS=0`, **45/45** unit & integration tests PASS (12/12 suites), Expo Metro Web live bundle (`http://localhost:8081`) **`200 OK`**.
