### 2026-12-16 08:57 (GMT+7) — Nâng cấp toàn diện Module `/admin/blogs` & Hệ thống AI Tự Động Nghiên Cứu Tin Game (100% Tự Động)

- **Backend:**
  - `backend/src/database/schemas/Blog.ts`: Bổ sung `sourceUrl`, `sourceName`, `isAiGenerated` để minh bạch nguồn tin thật & chống tin giả.
  - `backend/src/modules/blogs/ai-blog-research.service.ts`: Xây dựng `AiBlogResearchService` gồm: quét tin nóng thật từ Google News RSS chuyên ngành Game (lọc bỏ từ khóa nhạy cảm/cấm), biên tập chuẩn SEO bằng Gemini API với Strict Anti-Hallucination & Legal Safety Prompt (chống bịa đặt số liệu/phát ngôn), Cron tự động hằng ngày lúc 09:00 GMT+7 (`ai_blog_auto_config`), và hàm `replaceWith10GamingPosts()` thay thế toàn bộ bài cũ bằng 10 bài chuyên sâu chuẩn ngành Game.
  - `backend/src/modules/admin/admin.controller.ts` & `admin.module.ts` & `blogs.module.ts`: Mở 5 API mới (`/admin/blogs/ai/config`, `/admin/blogs/ai/trending`, `/admin/blogs/ai/generate`, `/admin/blogs/ai/replace-10-gaming`).
- **Frontend (`src/app/(dashboard)/admin/blogs/page.tsx`):**
  - Thiết kế lại giao diện CMS cho team Marketing (3 KPI cards, tìm kiếm + lọc Published/Draft, thumbnail tải nhanh `<img>`, badge `AI Research`, nút xem nhanh `/blogs/[slug]`).
  - Modal Thêm/Chỉnh sửa có dấu `*` đỏ bắt buộc cho Tiêu đề, Mô tả ngắn, Nội dung; Sticky Header/Footer chuẩn `100dvh`; Preview ảnh Thumbnail + chọn nhanh banner game; Dark Mode cho `QuillEditor` chống chói và chống tràn viền.
  - Tích hợp khung **AI Tự Động Nghiên Cứu & Đăng Tin Game** (bật/tắt tự động 09:00 sáng, quét tin hot theo từ khóa, viết bài 1 chạm, nút **Bộ 10 Bài Chuẩn Game** kèm `ConfirmModal`).
- Kiểm thử: `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi). Push lên nhánh `dev`.
