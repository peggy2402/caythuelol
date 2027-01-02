### 2026-12-19 23:41 (GMT+7) — Thêm bộ lọc Nền tảng Mạng xã hội trong tab Lịch đăng bài (`/admin/marketing?tab=scheduler`)

- **Thay đổi (`src/app/(dashboard)/admin/marketing/components/SocialSchedulerTab.tsx`):**
  - Thêm state `postPlatformFilter` (`'ALL' | SocialPlatform`) và hàng pill lọc **Nền tảng** (`Tất cả`, `Facebook`, `YouTube`, `TikTok`, `Instagram`, `Threads`, `X`) kèm icon `SocialPlatformIcon` và bộ đếm số bài theo trạng thái đang chọn.
  - Kết hợp lọc theo cả trạng thái (`statusFilter`) lẫn nền tảng (`postPlatformFilter`), giúp tìm nhanh bài đăng của từng kênh và giới hạn phạm vi `Xóa tất cả` đúng theo bộ lọc đang bật.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).
