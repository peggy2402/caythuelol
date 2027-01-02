### 2026-12-13 14:07 (GMT+7) — Brand SVG Icons cho 5 nền tảng mạng xã hội (`/admin/marketing?tab=channels`)

- Tạo component dùng chung `src/app/(dashboard)/admin/marketing/components/SocialPlatformIcon.tsx` với bộ vector SVG chuẩn thương hiệu cho **Facebook**, **Instagram**, **Threads**, **X**, và **TikTok**.
- Cập nhật `src/app/(dashboard)/admin/marketing/components/SocialChannelsTab.tsx`: thay thế icon mặc định (`Share2`, `Film`, `AtSign`, `Clapperboard`) bằng `SocialPlatformIcon` trong cả thẻ tài khoản và thanh lọc nền tảng.
- Kiểm thử: `npx tsc --noEmit` (0 lỗi).
