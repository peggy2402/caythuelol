### 2026-12-19 11:09 (GMT+7) — Sửa badge `ONLINE` giả trên `/b/[username]` sang chấm trạng thái Realtime Socket.IO

- **Nguyên nhân:** `src/app/b/[username]/page.tsx` trước đây render nhãn `ONLINE` / `TẠM NGHỈ` dựa vào `isReady` (cờ bật/tắt nhận đơn thủ công trong DB, mặc định `true`) chứ không kiểm tra Socket.IO realtime như `RelatedBoosters.tsx`, dẫn đến mâu thuẫn (chính Booster đang offline nhưng lại hiện `ONLINE`), đồng thời pill `ONLINE` to che mất phần dưới khung avatar.
- **Thay đổi:**
  - `src/components/BoosterOnlineDot.tsx`: Tạo client component lắng nghe `socket.emit('check_online', userId)` & `user_status` realtime, hiển thị chấm tròn gọn gàng ở góc dưới phải avatar (`bg-emerald-500` phát sáng khi online, `bg-zinc-600` khi offline).
  - `src/app/b/[username]/page.tsx`: Thay pill `ONLINE` / `TẠM NGHỈ` đè khung avatar bằng `<BoosterOnlineDot userId={String(data.user?._id || '')} />`.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).
