### 2026-12-31 23:18 (GMT+7) — Thông báo Realtime + Badge Sidebar + Banner chờ duyệt cho Yêu cầu chi trả thù lao Model B (`/admin/finance-v2`)

- **[finance-v2.module.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/finance-v2/finance-v2.module.ts) & [finance-v2.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/finance-v2/finance-v2.service.ts):**
  - Import `NotificationsModule` vào `FinanceV2Module`.
  - Khi Booster gửi yêu cầu thanh toán (`createContractorPayoutRequest`), bắn Bell Notification + Socket Realtime tới toàn bộ `ADMIN` và `STAFF` (quyền `withdrawals` / `transactions`), dẫn thẳng tới `/admin/finance-v2`.
  - Khi Admin duyệt hoặc từ chối chi trả (`processAdminPayout`), tự động bắn thông báo kết quả về cho Booster (`/booster/earnings`).
- **[Sidebar.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/Sidebar.tsx):** Bổ sung đếm số lượng yêu cầu `PENDING` từ `/api/finance-v2/admin/queue` (`pendingFinanceV2Count`), hiển thị badge số đỏ nhấp nháy trực tiếp trên mục **`Đối soát Model B`** và cộng gộp vào folder **`Tài Chính & Kế Toán`**.
- **[admin/finance-v2/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/admin/finance-v2/page.tsx):** Bổ sung Banner cảnh báo nổi bật ở đầu trang khi có yêu cầu chi trả / hoàn tiền chờ duyệt kèm nút lọc nhanh 1 chạm, và phát sự kiện `admin-badges-updated` ngay sau khi duyệt xong.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.
