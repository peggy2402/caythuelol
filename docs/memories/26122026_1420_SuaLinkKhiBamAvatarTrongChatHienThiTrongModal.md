### 2026-12-26 14:20 (GMT+7) — Sửa link `/b/[username]` khi bấm avatar trong Chat & hiển thị `"Liên hệ báo giá"` trong modal Thuê Booster

- **[MessageItem.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/chat/MessageItem.tsx):** Cập nhật `handleViewProfile()` điều hướng sang `/b/${encodeURIComponent(message.sender_id.username)}` thay vì `/boosters/${message.sender_id._id}` (chỉ fallback theo `_id` nếu thiếu `username`).
- **[HireBoosterModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/HireBoosterModal.tsx):** Nhận diện dịch vụ báo giá (`top-tuong` / `pricingType === 'QUOTE'`), hiển thị badge `"Báo giá"`, `"Liên hệ báo giá"` và nút `"Nhận báo giá"` thay cho `"Trọn gói"` / `250.000đ`.
- **Kiểm thử:** `npx tsc --noEmit` PASS.
