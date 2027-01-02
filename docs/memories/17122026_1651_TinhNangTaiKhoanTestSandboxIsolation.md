### 2026-12-17 16:51 (GMT+7) — Tính năng Tài khoản Test / Sandbox Isolation (`isTestAccount`)

- **Mục tiêu:** Cho phép Admin đánh dấu các tài khoản test (như Booster test và Customer test) ngay trên Production để kiểm thử trọn luồng đặt đơn, thanh toán, nhận đơn mà không làm lệch Sổ cái Quỹ tiền mặt, Doanh thu ròng, Bảng xếp hạng hay bắn tin giả lên Telegram/Discord.
- **Backend:**
  - Schema: Thêm `isTestAccount` (indexed) vào `User.ts` và `isTest` (indexed) vào `Order.ts`, `Transaction.ts`, `Withdrawal.ts`.
  - API Admin (`admin.controller.ts`, `admin.service.ts`, `admin-users.service.ts`): Thêm `PATCH /api/admin/users/:id/test-account` (`@Roles(UserRole.ADMIN)`).
  - Auto-tag & Cách ly thông báo (`order-checkout.service.ts`, `admin-finance.service.ts`): Tự động gắn `isTest: true` cho đơn hàng/giao dịch từ tài khoản test; bỏ qua `marketingBotService.notifyNewOrderRealtime` và `discordService.notifyNewOrder` khi `isTestOrder === true`; chỉ thông báo sàn việc làm cho Booster cùng môi trường (`isTestAccount`).
  - Cách ly Sổ cái & Thống kê (`admin-analytics.service.ts`): Thêm helper `getTestAccountFilter()` loại trừ hoàn toàn user `isTestAccount: true` và bản ghi `isTest: true` khỏi `getStats()`, `getTop100Rankings()`, `getGameMetrics()`.
  - Cách ly Auto-Dispatch, Danh sách Booster công khai & Ranking (`auto-dispatch.service.ts`, `booster-marketplace.service.ts`, `ranking.service.ts`): Booster test không nhận đơn khách thật và không hiện trong danh sách công khai; đơn test chỉ khớp với Booster test.
- **Frontend:**
  - `/admin/users` (`src/app/(dashboard)/admin/users/page.tsx`): Hiển thị badge `TEST` và nút bật/tắt **Tài khoản Test (Sandbox)** trong modal chi tiết.
  - `/admin/boosters` (`src/app/(dashboard)/admin/boosters/page.tsx`): Hiển thị badge `TEST` và checkbox bật/tắt **Tài khoản Test (Sandbox)** trong modal chỉnh sửa Booster.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npx --prefix backend tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi). `npx eslint` trên frontend chưa chạy được do lỗi `eslint-config-next` patch trong sandbox.
