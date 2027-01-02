### 2026-12-13 23:59 (GMT+7) — Floating Progress Drawer (0–100%) & Phím tắt `Cmd/Ctrl + Click` chọn nhanh nền tảng

- Cập nhật `src/app/(dashboard)/admin/marketing/components/SocialSchedulerTab.tsx`:
  - Thêm khối nổi góc dưới phải (React Portal) theo dõi tiến độ đăng từng kênh `0% → 100%` khi đăng ngay đa kênh, có nút Mở rộng/Thu gọn xem trạng thái từng kênh (đang chờ, đang đăng, thành công kèm link, hoặc lỗi) và nút Đóng khi xong.
  - Thêm phím tắt `⌘ (Cmd) / Ctrl + Click` vào pill nền tảng (`FACEBOOK`, `INSTAGRAM`, `THREADS`, `TIKTOK`, `X`) để chọn/bỏ chọn nhanh toàn bộ kênh của nền tảng đó.
- Kiểm thử: `npx tsc --noEmit` (0 lỗi).
