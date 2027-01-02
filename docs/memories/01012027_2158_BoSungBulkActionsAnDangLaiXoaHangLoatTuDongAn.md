### 2027-01-01 21:58 (GMT+7) — Bổ sung Bulk Actions (Ẩn/Đăng lại/Xóa hàng loạt) & Tự động ẩn tin AI cũ (>90 ngày & ít lượt đọc) cho Blogs

- **[admin.controller.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/admin/admin.controller.ts), [admin-cms.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/admin/services/admin-cms.service.ts), [cron.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/cron/cron.service.ts):**
  - Thêm `POST /api/admin/blogs/bulk` (`PUBLISH` / `UNPUBLISH` / `DELETE` nhiều bài) và `POST /api/admin/blogs/archive-old-ai`.
  - Tích hợp vào Cron tối ưu hàng tuần (`handleWeeklySystemOptimization`): tự động chuyển sang Draft (`isPublished: false`) các bài `isAiGenerated: true` đã đăng > 90 ngày và có `< 50` lượt đọc (giữ nguyên 100% bài thủ công/Cẩm nang SEO & bài nhiều lượt đọc, không xóa cứng để tránh lỗi 404 SEO).
- **[admin/blogs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/admin/blogs/page.tsx):** Thêm checkbox chọn từng bài/chọn tất cả, thanh Bulk Actions (`Ẩn bài`, `Đăng lại`, `Xóa`) kèm `<ConfirmModal />` và nút `Dọn tin AI cũ (>90 ngày)`.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.
