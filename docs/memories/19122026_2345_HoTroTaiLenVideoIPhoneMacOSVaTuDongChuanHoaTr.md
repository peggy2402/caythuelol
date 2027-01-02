### 2026-12-19 23:45 (GMT+7) — Hỗ trợ tải lên video `.mov` (iPhone / macOS) và tự động chuẩn hóa `.mp4` trên Cloudinary (`/admin/marketing?tab=scheduler`)

- **Nguyên nhân:** `<input type="file" accept="...">` ở `SocialSchedulerTab.tsx` trước đó chỉ liệt kê `video/mp4,video/webm,image/*` nên trình duyệt ẩn/làm mờ file `.mov` (`video/quicktime`).
- **Thay đổi:**
  - `src/app/(dashboard)/admin/marketing/components/SocialSchedulerTab.tsx`: Bổ sung `video/quicktime,.mov` vào thuộc tính `accept` và cập nhật nhãn thành `Video (.mp4, .mov, .webm) đính kèm`.
  - `backend/src/modules/marketing/marketing.service.ts`: Khi `uploadMedia` nhận video không phải `video/mp4` (như `.mov` / `.webm`), truyền `format: 'mp4'` cho `cloudinary.uploader.upload_stream` để Cloudinary tự động chuyển sang URL `.mp4`, đảm bảo tương thích với Facebook, Instagram, Threads, TikTok và YouTube.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi), `npx --prefix backend tsc --noEmit` (0 lỗi).
