### 2026-12-15 14:52 (GMT+7) — Sửa màu badge `Tạm nghỉ` trên `BoosterCard`

- **`src/components/BoosterCard.tsx`:** Tách màu badge trạng thái nhận đơn theo `isReady`: giữ xanh lá (`emerald`) khi `Sẵn sàng nhận đơn` và đổi sang xám (`bg-zinc-800/80 border-zinc-700/80 text-zinc-400`) khi `Tạm nghỉ`.
- Kiểm thử: `npx tsc --noEmit` (0 lỗi).
