### 2026-12-24 08:47 (GMT+7) — Khắc phục thiếu mã VietQR & Thông tin Ngân hàng trong `OrderDirectCheckoutModal`

- **Nguyên nhân:** `FinanceV2Service.createOrderPaymentIntent()` chưa trả về `bankInfo` (đọc từ `SystemSetting` `ADMIN_BANK_INFO`), khiến `OrderDirectCheckoutModal` nhận `bankInfo = null` và ẩn cả ảnh QR lẫn thông tin tài khoản thụ hưởng.
- **Thay đổi:**
  - [finance-v2.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/finance-v2/finance-v2.service.ts) & [order-checkout.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/orders/services/order-checkout.service.ts): Đọc `ADMIN_BANK_INFO` và trả về `bankInfo` chuẩn hóa cùng `payment` intent.
  - [OrderDirectCheckoutModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/finance/OrderDirectCheckoutModal.tsx) & [page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/services/[game]/[service]/page.tsx): Hiển thị đầy đủ ảnh VietQR (`qr.sepay.vn` + fallback `img.vietqr.io`), Ngân hàng, Số tài khoản (có nút Copy), Chủ tài khoản, Số tiền (có nút Copy), Nội dung chuyển khoản (`LR...`), và tự động poll mỗi 5 giây để chuyển sang trang chi tiết đơn ngay khi thanh toán thành công.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build`.
