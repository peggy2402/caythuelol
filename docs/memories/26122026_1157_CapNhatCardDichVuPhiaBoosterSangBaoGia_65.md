### 2026-12-26 11:57 (GMT+7) — Cập nhật card dịch vụ `top-tuong` phía Booster sang Báo giá (`/booster/services`)

- **[ServiceCardItem.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/services/components/ServiceCardItem.tsx):** Nhận diện `isQuoteTopTuong` (`slug/serviceType === 'top-tuong'`), đổi badge `"Trọn Gói"` thành `"Báo Giá"`, bỏ hiển thị giá cũ `250.000 VNĐ`, thay bằng `"Báo giá theo yêu cầu — Nhập khi nhận đơn trên Sàn việc"` và `"Khách duyệt giá & VietQR"`.
- **Kiểm thử:** `npx tsc --noEmit` PASS.
