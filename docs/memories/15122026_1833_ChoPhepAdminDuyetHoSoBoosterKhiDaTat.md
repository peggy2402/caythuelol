### 2026-12-15 18:33 (GMT+7) — Cho phép Admin duyệt hồ sơ Booster khi đã tắt `depositRequired`

- **`backend/src/modules/admin/services/admin-users.service.ts`:**
  - Trong `approveBooster()`: kiểm tra `booster_registration_config.depositRequired` từ `SystemSetting`; chỉ chặn `paymentStatus != PAID` khi `depositRequired === true`. Khi đang tắt phí kích hoạt, Admin duyệt thẳng hồ sơ và set `depositAmount = 0` cho hồ sơ chưa đóng phí.
  - Sửa `totalRegistrationRevenue` không fallback `|| 50000` cho hồ sơ miễn phí (`depositAmount = 0`).
- Kiểm thử: `npm --prefix backend run build` (0 lỗi).
