### 2026-12-15 00:26 (GMT+7) — Cấu hình động toàn bộ 3 gói VIP từ DB trên `/admin/vip`

- **Backend (`backend/src/modules/vip/vip.service.ts`):** Thêm `resolvePlans()` đọc mảng `VIP_CONFIG.plans` từ DB cho cả `getPlans()` (hiển thị `/vip`) lẫn `subscribe()` (trừ tiền ví khi khách mua), đảm bảo đồng bộ 100% giá & số ngày.
- **Frontend (`src/app/(dashboard)/admin/vip/page.tsx`):** Bổ sung trình chỉnh sửa chi tiết cho từng gói VIP (Tên gói, Giá bán, Giá gốc, Số ngày, % Chiết khấu, Badge, Nổi bật) ngay trong tab **Cấu Hình Gói VIP Pass**, đồng thời gỡ bỏ 3 ô cấu hình cũ bị trùng lặp.
- Kiểm thử: `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi).
