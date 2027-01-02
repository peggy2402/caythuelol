### 2026-12-18 14:34 (GMT+7) — Vá lỗ hổng chốt Hoàn thành đơn hàng khi ở 0 tiến độ (`completeOrder`)

- **Nguyên nhân:** Khi Booster quên chưa cập nhật trận đấu / chỉ số thực tế (`0 tiến độ`) mà bấm **Hoàn thành đơn hàng** (`POST /api/orders/:id/complete`), `calculateSettlement` trả về `actualTotal = 0 đ` và `refundAmount = 100% tiền cọc`, khiến hệ thống tự động hoàn sạch cọc về ví khách và đánh dấu đơn `COMPLETED` với `0 đ` (mất phí sàn & công cày nếu đã cày ngoài game).
- **Thay đổi:**
  - `backend/src/modules/orders/services/order-lifecycle.service.ts`: Chặn `completeOrder` ném `400 Bad Request` nếu `actualTotal <= 0`, tuyệt đối không cho đánh dấu `COMPLETED` và hoàn cọc ở trạng thái `0 tiến độ`.
  - `src/app/(dashboard)/orders/[id]/page.tsx`: Chặn ngay tại `handleUpdateStatus('COMPLETED')` với đơn `UNIT_BASED`/`NET_WINS` khi `match_history` rỗng và `current_lp <= start_lp`, đồng thời ưu tiên hiển thị `err.message` từ API khi có lỗi.
- **Kiểm thử:** Frontend `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi), `npx --prefix backend tsc -p tsconfig.build.json --noEmit` (0 lỗi).
