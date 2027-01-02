### 2026-12-15 17:32 (GMT+7) — Sửa lỗi đăng ký Booster vẫn bắt đóng phí 50.000đ khi Admin đã tắt `depositRequired`

- **`backend/src/modules/boosters/services/booster-onboarding.service.ts`:**
  - Inject `SystemSetting` và đọc động `booster_registration_config` (`depositRequired`, `depositAmount`) thay vì hardcode `depositAmount: 50000` và `applicationStatus: 'PENDING_PAYMENT'`.
  - Khi `depositRequired: false`, hồ sơ nộp mới/cập nhật đi thẳng sang `PENDING_REVIEW` (`depositAmount: 0`, `paymentStatus: 'PAID'`), và tự động mở khóa cho các hồ sơ cũ đang kẹt ở `PENDING_PAYMENT` khi gọi `getMyApplication` / `getPaymentStatus`.
- Kiểm thử: `npm --prefix backend run build` (0 lỗi).
