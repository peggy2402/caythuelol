# LeoRank Mobile (React Native + Expo SDK 58 + TypeScript)

Ứng dụng di động đa nền tảng (**iOS & Android**) cho **Khách hàng & Booster LeoRank**, xây dựng theo kiến trúc **Feature-Based Modular Architecture**, đồng bộ 100% API, xác thực (Password + Google PKCE S256), Socket.IO chat realtime và mô hình đa tựa game All-to-All (`LOL`, `VALORANT`, `TFT`, `WILDRIFT`, `AOV`).

---

## Tài liệu kiến trúc

- [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md) — Kiến trúc tổng thể, ranh giới layer, dependency rules và state management.
- [docs/PROJECT_STRUCTURE.md](./docs/PROJECT_STRUCTURE.md) — Cây thư mục và hướng dẫn mở rộng module mới.
- [docs/CODING_STANDARDS.md](./docs/CODING_STANDARDS.md) — Quy chuẩn TypeScript, đặt tên, import, hiệu năng React Native và xử lý lỗi.
- [docs/API_INTEGRATION.md](./docs/API_INTEGRATION.md) — Cấu hình biến môi trường, HTTP interceptors, danh sách endpoint NestJS và Socket.IO.
- [docs/PLATFORM_GUIDELINES.md](./docs/PLATFORM_GUIDELINES.md) — Phân tách iOS/Android (`.ios.tsx` / `.android.tsx`), Expo Prebuild (CNG) và EAS Build.

---

## Chạy nhanh (macOS & Windows)

```bash
pnpm --dir leorankmobile install
pnpm --dir leorankmobile start
```

- **iOS Simulator (macOS / Xcode 27+ Device Hub):** nhấn `i` hoặc `Shift + i`.
- **Android Emulator (macOS / Windows):** nhấn `a`.
- **Thiết bị thật (Expo Go SDK 58):** đăng nhập cùng tài khoản Expo bằng `pnpm --dir leorankmobile exec expo login` rồi quét mã QR.

---

## Kiểm tra chất lượng & Build

```bash
# TypeScript strict check
pnpm --dir leorankmobile typecheck

# Unit tests (config, API client interceptors, formatters, mappers)
pnpm --dir leorankmobile test

# Build Android Preview APK / Production AAB / iOS IPA (EAS Cloud)
pnpm --dir leorankmobile build:android:preview
pnpm --dir leorankmobile build:android:prod
pnpm --dir leorankmobile build:ios:prod
```
