### 2027-01-02 08:22 (GMT+7) — Minh bạch thu `NET_WINS` (40% + 60%), Lọc Booster Online Realtime & Fix Mobile UI `/admin/finance-v2`

- **[OrderSettlementBanner.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderSettlementBanner.tsx) & [finance-v2.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/finance-v2/finance-v2.service.ts):**
  - Khi bật Model B (`financeV2Enabled`), bấm **"Thanh toán nốt"** luôn mở thẳng VietQR (`OrderDirectCheckoutModal`) thay vì trừ ngầm ví V1 cũ.
  - Trả thêm danh sách `orderPayments` (`PAID`) trong `/api/finance-v2/admin/queue` để hiển thị tách bạch từng đợt **`Cọc 40%`** / **`Thanh toán nốt 60%`** / **`Thanh toán 100%`**.
- **[chat.gateway.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/chat/chat.gateway.ts), [booster-marketplace.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/boosters/services/booster-marketplace.service.ts), [services/[game]/[service]/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/services/[game]/[service]/page.tsx), [services/[game]/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/services/[game]/page.tsx), [boosters/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/boosters/page.tsx):**
  - Thêm `ChatGateway.getOnlineUserIds()` và hỗ trợ `onlineOnly=true` trong `listBoosters()`, chỉ hiển thị các Booster đang thực sự Online realtime (`isOnline && isReady !== false`) để tránh khách đặt phải chờ lâu.
- **[admin/finance-v2/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/admin/finance-v2/page.tsx):**
  - Thêm Tab **`Thu tiền đơn hàng (OrderPayments)`**.
  - Sửa lỗi tràn ngang trên Mobile 375px ở dòng thông tin ngân hàng (`break-words` + `min-w-0 w-full` + khử lặp `Chờ khách cung cấp`) và sửa thanh Tabs bị gãy 2 dòng (`whitespace-nowrap overflow-x-auto no-scrollbar`).
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.
