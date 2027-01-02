### 2026-12-15 01:05 (GMT+7) — Hoàn thiện Breadcrumb động & Polish bảng `/admin/*`

- **`src/app/(dashboard)/layout.tsx`:** Bổ sung đầy đủ Breadcrumb cho `/admin/games`, `/admin/events`, `/admin/staffs`, `/admin/deposits`, `/admin/vip`.
- **`src/app/(dashboard)/admin/users/page.tsx`, `admin/staffs/page.tsx`, `admin/traffic/page.tsx`:** Tinh chỉnh padding bảng (`px-3.5`) để cột `Hành động` hiển thị trọn vẹn ở 1280px; khóa `whitespace-nowrap shrink-0` cho các badge vai trò, trạng thái, số tiền và nút CTA header.
- Kiểm thử: `npx tsc --noEmit` (0 lỗi).
