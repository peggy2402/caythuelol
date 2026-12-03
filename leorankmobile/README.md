# LeoRank Mobile (React Native + Expo + TypeScript)

Ứng dụng di động đa nền tảng (**iOS & Android**) cho **Khách hàng & Booster LeoRank**, đồng bộ 100% API, xác thực và kiến trúc đa tựa game All-to-All với hệ thống `leorank.site`.

---

## 1. Cấu trúc thư mục

```text
leorankmobile/
├── app/                      # Expo Router (File-based Native Navigation)
│   ├── _layout.tsx           # Root Stack + Auth Guard
│   ├── (auth)/login.tsx      # Đăng nhập Mật khẩu & Google PKCE S256
│   ├── (tabs)/
│   │   ├── index.tsx         # Tổng quan (Customer & Booster)
│   │   ├── orders.tsx        # Đơn hàng đa tựa game + Chợ nhận đơn (Booster)
│   │   ├── notifications.tsx # Trung tâm thông báo
│   │   └── account.tsx       # Ví LeoRank, lịch sử giao dịch & Tài khoản
│   └── order/[id].tsx        # Chi tiết đơn hàng & Chat Realtime (Socket.IO)
├── src/
│   ├── components/ui/        # ConfirmModal, OrderCard (Dark Gaming UI)
│   ├── constants/games.ts    # Cấu hình Multi-Game All-to-All (LoL, VAL, TFT, WR, AoV)
│   ├── services/             # API client, SecureStore (Keychain/Keystore), Socket.IO
│   ├── stores/               # Zustand stores (Auth & App Data)
│   ├── theme/tokens.ts       # Bảng màu Dark Gaming & formatters
│   └── types/models.ts       # Kiểu dữ liệu chuẩn TypeScript
├── app.json                  # Cấu hình Expo, scheme leorank://, iOS/Android
└── eas.json                  # Cấu hình build APK/AAB/IPA bằng EAS Cloud
```

---

## 2. Hướng dẫn chạy cho team (1 người Windows + 1 người MacBook)

### Yêu cầu chung (Windows & macOS)
- Node.js 20+ và `pnpm` (hoặc `npm`).
- Cài ứng dụng **Expo Go** trên điện thoại Android hoặc iPhone (App Store / Google Play).

### Chạy dự án
```bash
pnpm --dir leorankmobile install
pnpm --dir leorankmobile start
```

- **Bạn dùng Windows:**
  - Nhấn `a` để mở trên **Android Emulator**, HOẶC dùng điện thoại **Android / iPhone** quét mã QR trên terminal bằng app **Expo Go** để test trực tiếp ngay mà không cần MacBook.
  - Nếu 2 máy khác mạng Wi-Fi, chạy `pnpm --dir leorankmobile start -- --tunnel`.
- **Bạn dùng MacBook (Apple Silicon M1+):**
  - Nhấn `i` để chạy trên **iOS Simulator**, nhấn `a` cho **Android Emulator**, hoặc quét QR bằng iPhone thật.

### Kiểm tra lỗi TypeScript trước khi commit
```bash
pnpm --dir leorankmobile typecheck
```

---

## 3. Đóng gói lên Google Play & App Store (EAS Build)

Cả Windows lẫn macOS đều có thể build `.aab` (Android) và `.ipa` (iOS) trên cloud qua **EAS**:

```bash
npm install -g eas-cli
eas login
# Build file APK test nội bộ trên Android:
eas build --platform android --profile preview
# Build production cho cả iOS & Android:
eas build --platform all --profile production
```

> **Lưu ý khi phát hành Store:** Đảm bảo cập nhật `ios.bundleIdentifier` và `android.package` trong `app.json` khớp với định danh ứng dụng đã đăng ký trên App Store Connect / Google Play Console (Android yêu cầu mỗi phân đoạn tên gói bắt đầu bằng chữ cái, ví dụ `site.leorank.mobile`).
