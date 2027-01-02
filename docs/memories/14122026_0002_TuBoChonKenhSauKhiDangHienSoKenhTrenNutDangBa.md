### 2026-12-14 00:02 (GMT+7) — Tự bỏ chọn kênh sau khi đăng & hiện số kênh trên nút Đăng bài

- Sửa `src/app/(dashboard)/admin/marketing/components/SocialSchedulerTab.tsx`: tự động reset `selectedAccountIds = []` ngay sau khi đăng/lên lịch xong để tránh bị dính tick cũ từ nền tảng khác, đồng thời hiển thị rõ số lượng kênh ngay trên nút submit (`Đăng Bài Ngay (N kênh)`).
- Kiểm thử: `npx tsc --noEmit` (0 lỗi).
