### 2026-12-17 19:33 (GMT+7) — Gửi Email thông báo cho các Booster phù hợp khi có đơn mới lên Sàn Việc Làm

- **Thay đổi:**
  - `backend/src/common/mail.service.ts`: Thêm `sendMarketplaceOrderNotification(...)` (HTML template tối giản, có `escapeHtml(...)` chống HTML injection, link thẳng tới `/booster/jobs`).
  - `backend/src/modules/orders/services/order-checkout.service.ts`: Khi đơn công khai (`!validBoosterId`) được đăng lên Sàn Việc Làm, ngoài thông báo In-App + Socket Realtime, hệ thống gửi email bất đồng bộ theo từng batch 5 Booster tới các Booster đủ điều kiện (đúng game, `isReady !== false`, đúng môi trường `isTestAccount`).
- **Kiểm thử:** `npm --prefix backend run build` (0 lỗi), `npx --prefix backend tsc --noEmit` (0 lỗi).
