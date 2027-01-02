### 2026-12-20 22:45 (GMT+7) — Triển khai SEO Đợt 1 (P0) & Đợt 2 (P1) theo `LEORANK_GG_SEO_IMPLEMENTATION_PLAN.md`

- **Audit Baseline:** Đã crawl trực tiếp 74/74 URL từ `sitemap.xml` (`seo/url-inventory.csv`) và lập kế hoạch tại `seo/implementation-backlog.md`.
- **Triển khai P0 (Canonical & H1):**
  - Tách `src/app/page.tsx` thành Server Component xuất `alternates.canonical: '/'` bọc `src/components/home/HomePageClient.tsx` để `/` có canonical riêng mà không truyền xuống trang con.
  - Tạo `layout.tsx` riêng (kèm `canonical`, `title`, `description`) cho `/blogs`, `/vip`, `/download`, `/contact` và `/boosters/apply` (sửa lỗi trỏ nhầm canonical về `/boosters`); bổ sung `<h1>` cho trạng thái chưa đăng nhập ở `src/app/boosters/apply/page.tsx`.
- **Triển khai P1 (Rút gọn Title `<= 60` ký tự & Description `<= 155` ký tự):**
  - Tối ưu `title`/`description` tại `services/layout.tsx`, `boosters/layout.tsx`, `terms/page.tsx`, `privacy/page.tsx`, `blogs/[slug]/page.tsx`, `b/[username]/page.tsx` (bỏ emoji `⭐` và `(0 đơn)` khỏi SEO title), `services/[game]/layout.tsx`, `services/[game]/[service]/layout.tsx`.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).
