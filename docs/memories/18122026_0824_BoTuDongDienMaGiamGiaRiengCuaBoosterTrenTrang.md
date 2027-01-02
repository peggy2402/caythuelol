### 2026-12-18 08:24 (GMT+7) — Bỏ tự động điền mã giảm giá riêng của Booster trên trang đặt đơn

- **Nguyên nhân:** `src/app/services/[game]/[service]/page.tsx` trước đó tự động lấy `service_settings.coupon.code` của Booster gán thẳng vào ô `MÃ GIẢM GIÁ (NẾU CÓ)` ở 4 nơi (random mặc định, query `?booster=`, reroll Booster, chọn Booster từ Modal), làm mã riêng do Booster phát hành bị công khai/áp tự động cho mọi khách.
- **Thay đổi (`src/app/services/[game]/[service]/page.tsx`):**
  - Gỡ bỏ auto-fill mã giảm giá Booster ở cả 4 điểm; chỉ áp dụng khi khách hàng tự nhập đúng mã qua `handleApplyCoupon`.
  - Thêm helper `syncCouponOnBoosterChange(...)` chỉ tự gỡ mã Booster cũ khi đổi sang Booster khác không sở hữu mã đó (giữ nguyên mã hệ thống / Loyalty nếu đang áp).
- **Kiểm thử:** Frontend `npx tsc --noEmit` (0 lỗi).
