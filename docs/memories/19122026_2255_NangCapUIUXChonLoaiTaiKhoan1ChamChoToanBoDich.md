### 2026-12-19 22:55 (GMT+7) — Nâng cấp UI/UX Chọn Loại Tài Khoản 1 chạm (`AccountCredentialsSection.tsx`) cho toàn bộ dịch vụ & tựa game

- **Vấn đề:** Bộ chọn `Loại Tài Khoản *` trước đây dùng dropdown xổ xuống nằm gọn trong `sm:col-span-4`, khiến chữ bị cắt cụt (`Riot Gam...`, mô tả bị `...`), phải bấm 2 lần và dễ bị toast nổi ở góc dưới trái che mất trên desktop/mobile.
- **Thay đổi (`src/app/services/[game]/[service]/components/sections/AccountCredentialsSection.tsx`):**
  - Chuyển sang lưới thẻ chọn **1 chạm trực tiếp (`grid-cols-2 sm:grid-cols-3` hoặc `sm:grid-cols-4` cho AOV)** hiển thị đầy đủ icon + tên hãng (`Riot Games`, `Garena`, `Facebook`, `Google`, `Apple`, `Xbox`, `PlayStation`) + nhãn `Khuyên dùng`, không bị cắt chữ hay che khuất.
  - Tách 2 ô `Tài khoản cần cày` và `Mật khẩu tài khoản` sang hàng riêng `grid-cols-1 sm:grid-cols-2` rộng rãi hơn, kèm nút bật/tắt ẩn hiện mật khẩu (`Eye` / `EyeOff`).
  - Áp dụng đồng bộ tự động cho **tất cả dịch vụ của toàn bộ tựa game** trên `/services/[game]/[service]`.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).
