### 2026-12-14 15:58 (GMT+7) — Thêm chế độ xem Grid/List & Logo nền tảng trên thẻ bài đăng Scheduler

- Cập nhật `src/app/(dashboard)/admin/marketing/components/SocialSchedulerTab.tsx`:
  - Thêm nút chuyển đổi chế độ xem **Lưới 2 cột / Danh sách (List)** trên MacBook/PC/Desktop (`LayoutGrid` / `List`).
  - Thay chữ tên nền tảng (`FACEBOOK`, `INSTAGRAM`, `THREADS`, `TIKTOK`, `X`) trên các thẻ kết quả bằng **Logo thương hiệu (`SocialPlatformIcon`)** kèm tên kênh cho trực quan, dễ nhận biết.
- Kiểm thử: `npx tsc --noEmit` (0 lỗi).
