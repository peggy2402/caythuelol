# Ping Booster qua Email (10 lần, 30s/lần) & Trạng thái Realtime Chưa/Đã sẵn sàng
**Thời gian:** 02/01/2027 11:45 (GMT+7)

## Thay đổi
- **Backend — API Ping Booster & Email:**
  - [mail.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/common/mail.service.ts): Bổ sung `sendBoosterPingEmail()` gửi thông báo rõ tựa game, dịch vụ và khách hàng đang chờ đặt đơn kèm CTA mở web để chuyển sang `Đã sẵn sàng`.
  - [booster-marketplace.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/boosters/services/booster-marketplace.service.ts): Thêm `pingBooster()` với cơ chế chống spam (`pingCooldownMap`): tối đa **10 lần/24h** mỗi cặp khách-booster, giãn cách tối thiểu **30 giây** (`429 Too Many Requests` kèm `retryAfterSeconds`), đồng thời gửi Email + In-App/Web Push notification.
  - [boosters.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/boosters/boosters.service.ts) & [boosters.controller.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/boosters/boosters.controller.ts): Mở endpoint `POST /api/boosters/:id/ping` (yêu cầu JWT).
- **Frontend — Trạng thái Realtime trên mọi Game/Dịch vụ & Nút Ping:**
  - [BoosterCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/BoosterCard.tsx): Lắng nghe Socket.io `user_status`, hiển thị chính xác **`Đã sẵn sàng`** (Online + `isReady`) hoặc **`Chưa sẵn sàng`** (Offline) hoặc **`Tạm nghỉ`** (`!isReady`) trên toàn bộ `/boosters` và `/services/[game]`.
  - [BoosterSelectionSection.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/services/[game]/[service]/components/sections/BoosterSelectionSection.tsx): Đồng bộ realtime `user_status` cho thẻ Booster đang chọn (màu viền, dot, badge `Đã sẵn sàng` / `Chưa sẵn sàng`); khi Booster `Chưa sẵn sàng`, hiển thị nút **`Ping Email (10/10)`** kèm bộ đếm ngược **30 giây** giữa các lần ping, tự ẩn ngay khi Booster mở web.

## Kiểm thử
- `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build`.
