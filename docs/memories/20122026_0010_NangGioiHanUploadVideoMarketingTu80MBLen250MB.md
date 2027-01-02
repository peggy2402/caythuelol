### 2026-12-20 00:10 (GMT+7) — Nâng giới hạn upload video Marketing từ 80MB lên 250MB (khắc phục lỗi `413 File too large` với `.MOV`)

- **Nguyên nhân:** `FileInterceptor('file', { limits: { fileSize: 80 * 1024 * 1024 } })` trong `marketing.controller.ts` giới hạn 80MB nên video `.MOV` quay từ iPhone (`IMG_1145.MOV`) bị NestJS trả về `413 File too large`.
- **Thay đổi:**
  - `backend/src/modules/marketing/marketing.controller.ts` & `marketing.service.ts`: Nâng giới hạn video từ `80MB` lên `250MB`, đồng thời bắt lỗi dung lượng từ Cloudinary (nếu gói Cloudinary giới hạn 100MB) để trả thông báo tiếng Việt rõ ràng thay vì lỗi 500.
  - `src/app/(dashboard)/admin/marketing/components/SocialSchedulerTab.tsx`: Hiển thị dung lượng (MB) ngay khi chọn tệp và kiểm tra giới hạn 250MB (video) / 15MB (ảnh) phía client trước khi bấm Đăng.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi), `npx --prefix backend tsc --noEmit` (0 lỗi).
