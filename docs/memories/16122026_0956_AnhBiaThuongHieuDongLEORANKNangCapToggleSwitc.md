### 2026-12-16 09:56 (GMT+7) — Ảnh bìa thương hiệu động LEORANK (`/api/og/blog`) & nâng cấp Toggle Switch UI trên `/admin/blogs`

- **`src/app/api/og/blog/route.tsx`:** Tạo Dynamic OG Image API (`1200×630`, Edge Runtime, Cache-Control 7 ngày) tự động render ảnh bìa thương hiệu riêng cho từng bài viết theo tựa game (LMHT, Valorant, Liên Quân, ĐTCL, Tốc Chiến, CS2) kèm tiêu đề và logo LEORANK GG — miễn phí 100%, không tốn Cloudinary, không lỗi 404.
- **`backend/src/modules/blogs/ai-blog-research.service.ts`:** Tự động gán `/api/og/blog?title=...&game=...` làm thumbnail cho mọi bài viết AI tạo mới và bộ 10 bài chuẩn game.
- **`src/app/(dashboard)/admin/blogs/page.tsx`:** Thay 2 nút chữ mơ hồ thành **Toggle Switch ON/OFF** ("Tự chạy 09:00 hằng ngày: BẬT/TẮT") và **Segmented Control 2 ô** (`Đăng công khai` | `Lưu bản nháp`); thêm nút **"Tự tạo ảnh bìa LEORANK"** 1 chạm trong modal soạn bài.
- Kiểm thử: `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi). Push lên nhánh `dev`.
