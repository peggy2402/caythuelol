### 2026-12-15 00:08 (GMT+7) — Hoàn thiện Module VIP (Auto-Discount đặt đơn, KPI Doanh thu VIP & Responsive)

- **Backend (`backend/src/modules/orders/services/order-checkout.service.ts`):** Tự động áp dụng chiết khấu hội viên VIP còn hạn (`10%–15%`) khi đặt đơn — hạch toán 100% vào `platformSubsidy` (Sàn tài trợ, bảo toàn nguyên vẹn thu nhập `boosterEarnings` của Booster).
- **Backend (`backend/src/modules/vip/vip.service.ts`, `vip.controller.ts`):** Bổ sung API `GET /api/vip/admin/stats` tổng hợp doanh thu bán gói VIP (`TransactionType.VIP_PURCHASE`).
- **Frontend (`src/app/vip/page.tsx`, `src/app/(dashboard)/admin/vip/page.tsx`):**
  - Đổi nội dung `"Giảm 10% - 15% trọn đời"` thành `"Giảm 10% - 15% trong suốt thời hạn VIP"` đúng nghiệp vụ gói thuê bao.
  - Hiển thị KPI **Doanh Thu Gói VIP** thật trên `/admin/vip`, sửa lỗi xuống dòng giá tiền và full-width dropdown bộ lọc trên Mobile 360px.
- Kiểm thử: `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi).
