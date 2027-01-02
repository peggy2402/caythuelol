### 2026-12-14 00:59 (GMT+7) — Hoãn upload Cloudinary tới lúc bấm Đăng / Lên lịch (chống file rác)

- Cập nhật `src/app/(dashboard)/admin/marketing/components/SocialSchedulerTab.tsx`:
  - Khi bấm **Tải file lên** / **Thêm nhiều ảnh**, file chỉ lưu tạm ở RAM trình duyệt (`pendingFiles` + `URL.createObjectURL`) — **không** đẩy lên Cloudinary ngay.
  - Chỉ tự động upload lên Cloudinary đúng lúc người dùng bấm **Đăng Bài Ngay / Lên Lịch Tự Động / Lưu Bản Nháp**.
- Kiểm thử: `npx tsc --noEmit` (0 lỗi).
