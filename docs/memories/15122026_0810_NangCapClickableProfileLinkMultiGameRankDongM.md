### 2026-12-15 08:10 (GMT+7) — Nâng cấp `/admin/boosters` (Clickable Profile Link, Multi-Game Rank động & Mobile Modal)

- **`src/app/(dashboard)/admin/boosters/page.tsx`:**
  - Biến tên Booster trong tab **Danh sách hoạt động** thành link mở thẳng `/b/[username]` khi click (hover cyan + icon `ExternalLink`).
  - Khóa `whitespace-nowrap` cho badge `Hoạt động`, `Tạm khóa`, `Số dư ví`, đồng thời sửa bug nút xóa gọi thiếu tham số `setDemotingBooster(booster)`.
  - Đồng bộ Multi-Game All-to-All trong modal **Thêm Booster**: bổ sung đầy đủ `LOL`, `VALORANT`, `AOV`, `TFT`, `WILDRIFT`, `CS2` và tự động đổi danh sách **Rank cao nhất** tương ứng theo game đang chọn (`Radiant/Immortal` cho Valorant, `Thách Đấu/Chiến Tướng` cho AOV...) + chuyển `grid-cols-1 sm:grid-cols-2` tránh cắt chữ trên mobile.
- **`src/components/admin/UserSelectDropdown.tsx`:** Gọn nút `Đổi` (`whitespace-nowrap shrink-0`) và bổ sung `min-w-0 flex-1` + `overflow-hidden` cho khối user đã chọn để nút không bị tràn ra ngoài viền trên iPhone/mobile.
- Kiểm thử: `npx tsc --noEmit` (0 lỗi).
