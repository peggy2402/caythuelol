### 2026-12-13 23:20 (GMT+7) — Nâng cấp `/admin/marketing?tab=scheduler`: Xóa tất cả + Lọc nền tảng khi chọn kênh đích

- **Backend (`marketing.controller.ts`, `marketing.service.ts`):** Thêm `POST /api/admin/marketing/posts/bulk-delete` xóa hàng loạt bài đăng theo danh sách ID và tự động dọn media Cloudinary không còn sử dụng.
- **Frontend (`SocialSchedulerTab.tsx`):**
  - Thêm thanh lọc nền tảng (`Tất cả`, `FACEBOOK`, `INSTAGRAM`, `THREADS`, `TIKTOK`, `X`) kèm `SocialPlatformIcon` trong mục _Chọn Fanpage / Tài khoản đích_, nút _Chọn tất cả (nhóm đang lọc)_ + _Bỏ hết_, và hiển thị `@handle` trên từng thẻ kênh.
  - Thêm nút **Xóa tất cả (N)** kèm `ConfirmModal` xác nhận trên thanh công cụ danh sách bài đăng.
- Kiểm thử: `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi).
