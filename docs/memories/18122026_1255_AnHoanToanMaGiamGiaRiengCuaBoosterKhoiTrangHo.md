### 2026-12-18 12:55 (GMT+7) — Ẩn hoàn toàn mã giảm giá riêng của Booster khỏi trang hồ sơ `/b/[username]` & modal chọn Booster

- **Thay đổi:**
  - `src/app/b/[username]/page.tsx`: Gỡ bỏ banner công khai _"Ưu đãi độc quyền từ {boosterName}"_ hiển thị công khai `coupon.code`.
  - `src/app/services/[game]/[service]/components/modals/BoosterSelectModal.tsx`: Gỡ badge `Voucher -{discountPercent}%` khỏi thẻ chọn Booster công khai.
  - `src/app/services/[game]/[service]/components/sections/BoosterSelectionSection.tsx`: Gỡ auto-apply mã giảm giá riêng khi bấm _Ghép Nhanh Tự Động_; chỉ giữ gỡ mã Booster cũ khi đổi sang Booster không sở hữu mã đó.
- **Kiểm thử:** Frontend `npx tsc --noEmit` (0 lỗi).
