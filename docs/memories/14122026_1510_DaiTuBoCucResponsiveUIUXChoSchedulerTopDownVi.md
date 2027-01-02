### 2026-12-14 15:10 (GMT+7) — Đại tu bố cục Responsive UI/UX cho Scheduler (Top-Down) & Video Studio (5-Scene Tabs)

- **`src/app/(dashboard)/admin/marketing/components/SocialSchedulerTab.tsx`:**
  - Chuyển bố cục từ chia đôi lệch chiều cao (5/7) sang **Top-Down**: Khối **Soạn & Lên Lịch Đăng Bài** full-width ở trên chia 2 cột cân đối (`lg:col-span-6` nội dung & media | `lg:col-span-6` kênh đích & thời gian đăng), toàn bộ **Danh Sách Bài Đăng** full-width ở dưới dạng lưới 2 cột (`lg:grid-cols-2`).
  - Gom thanh lọc trạng thái trên 1 dòng gọn gàng (`overflow-x-auto no-scrollbar`), loại bỏ cảm giác cuộn đôi khó chịu.
- **`src/app/(dashboard)/admin/marketing/components/VideoStudioTab.tsx`:**
  - Thay danh sách 5 cảnh cuộn lồng nhau (`lg:max-h-[420px] lg:overflow-y-auto`) bằng **Tab Switcher 5 Cảnh (`Cảnh 1` – `Cảnh 5`)** bấm phát nhảy preview tới đúng cảnh và mở form sửa gọn gàng (loại bỏ hoàn toàn nested scrollbar và giảm ~1,200px cuộn trên mobile).
  - Gom **Kho Mẫu Kịch Bản Nhanh (8 mẫu)** thành thanh trượt ngang (`flex overflow-x-auto no-scrollbar`) trên cả mobile và desktop.
- Kiểm thử: `npx tsc --noEmit` (0 lỗi).
