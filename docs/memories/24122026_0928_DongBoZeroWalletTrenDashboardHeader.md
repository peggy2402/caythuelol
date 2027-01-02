### 2026-12-24 09:28 (GMT+7) — Đồng bộ Zero-Wallet trên Dashboard Header, `/profile`, `/booster/dashboard` & `/wallet`

- **Thay đổi (`src/`):**
  - [layout.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/layout.tsx): Ẩn số dư `0 đ` ở góc trên phải Dashboard Header khi bật `FINANCE_MODEL_V2_ENABLED` và số dư ví `<= 0` (chỉ hiện nếu còn số dư cũ `> 0`).
  - [profile/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/profile/page.tsx): Ẩn ô `Số dư ví: 0 đ` trên banner Customer và thay thẻ `Số Dư Khả Dụng / Nạp tiền ví` bằng `Thanh Toán Trực Tiếp / Theo từng đơn` khi bật V2 và số dư `<= 0`.
  - [booster/dashboard/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/dashboard/page.tsx) & [wallet/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/wallet/page.tsx): Đổi nhãn `Ký quỹ Escrow` ➔ `Minh bạch 24h` và `Tạm giữ Escrow (24h đối soát)` ➔ `Tạm giữ đối soát 24h (V1 cũ)`.
- **Kiểm thử:** `npx tsc --noEmit`.
