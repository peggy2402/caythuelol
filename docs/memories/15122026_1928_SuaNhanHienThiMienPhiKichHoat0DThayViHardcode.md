### 2026-12-15 19:28 (GMT+7) — Sửa nhãn hiển thị "Miễn phí kích hoạt (0 đ)" thay vì hardcode SePay 50.000đ

- **`src/app/boosters/apply/page.tsx` & `src/app/(dashboard)/admin/boosters/page.tsx`:** Khi `paidAmount || depositAmount === 0` (đăng ký miễn phí do Admin tắt phí kích hoạt), hiển thị **"Hồ Sơ Đã Được Tiếp Nhận (Miễn Phí Kích Hoạt)"** và **"Miễn phí kích hoạt (0 đ)"** thay vì hardcode `"50.000 đ qua SePay"`.
- **Production DB (`boosterapplications`):** Đã kiểm tra và xác nhận cả 2 hồ sơ miễn phí hiện có đều là `depositAmount: 0, paidAmount: 0` (doanh thu đăng ký = `0 đ`).
- Kiểm thử: `npx tsc --noEmit` (0 lỗi).
