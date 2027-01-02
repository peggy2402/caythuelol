### 2026-12-13 22:09 (GMT+7) — Sắp xếp danh sách lịch đăng bài tăng dần theo giờ/ngày (`?tab=scheduler`)

- Cập nhật `src/app/(dashboard)/admin/marketing/components/SocialSchedulerTab.tsx`: mặc định sắp xếp **tăng dần** theo mốc thời gian (`scheduledAt || publishedAt || createdAt`, VD: `22:30 13/12/2026` → `22:35 13/12/2026` → `00:15 14/12/2026`), kèm nút đổi nhanh **Tăng dần / Giảm dần** cạnh nút **Làm mới**.
- Kiểm thử: `npx tsc --noEmit` (0 lỗi).
