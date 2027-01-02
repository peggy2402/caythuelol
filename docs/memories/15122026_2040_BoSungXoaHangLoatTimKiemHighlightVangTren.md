### 2026-12-15 20:40 (GMT+7) — Bổ sung Xóa hàng loạt & Tìm kiếm highlight vàng trên `SocialChannelsTab`

- **`src/app/(dashboard)/admin/marketing/components/SocialChannelsTab.tsx`:**
  - Thêm ô tìm kiếm theo tên Fanpage/kênh, `@username` và ID với **dropdown gợi ý nhanh** hiển thị **Logo nền tảng + Tên + Username** và **highlight vàng (`bg-amber-400/30 text-amber-200`)** từ khóa khớp cả trong dropdown lẫn trên thẻ danh sách.
  - Bổ sung tính năng **Chọn từng kênh / Chọn tất cả theo bộ lọc / Xóa hàng loạt** kèm `ConfirmModal` xác nhận an toàn (không dùng `window.confirm`).
- Kiểm thử: `npx tsc --noEmit` (0 lỗi).
