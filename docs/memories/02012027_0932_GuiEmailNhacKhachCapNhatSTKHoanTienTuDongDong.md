### 2027-01-02 09:32 (GMT+7) — Gửi Email nhắc Khách cập nhật STK hoàn tiền & Tự động đồng bộ STK vào `RefundTransaction`

- **[finance-v2.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/finance-v2/finance-v2.service.ts) & [finance-v2.controller.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/finance-v2/finance-v2.controller.ts):** Thêm `POST /api/finance-v2/admin/refunds/:refundId/remind-bank` gửi Email (qua `MailService`) + Bell Notification nhắc khách hàng vào `/profile` cập nhật STK ngân hàng nhận hoàn tiền.
- **[users.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/users/users.service.ts):** Khi khách cập nhật `bank_info` trong `/profile`, tự động đồng bộ STK mới vào toàn bộ `RefundTransaction` đang `PENDING`/`PROCESSING` có trạng thái `Chờ khách cung cấp`.
- **[admin/finance-v2/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/admin/finance-v2/page.tsx):** Bổ sung nút **`Nhắc cập nhật STK (Email)`** trên thẻ hoàn tiền khi chưa có STK.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.
