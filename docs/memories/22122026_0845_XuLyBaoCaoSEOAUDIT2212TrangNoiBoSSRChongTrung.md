### 2026-12-22 08:45 (GMT+7) — Xử lý báo cáo SEOAUDIT 22/12 (`noindex` trang nội bộ, `sitemap.ts`, `H1` SSR, chống trùng lặp nội dung dịch vụ)

- **Chống index trang riêng tư & hoàn thiện `sitemap.ts` (Lỗi #1):**
  - Thêm `robots: { index: false, follow: false }` cho `src/app/(auth)/layout.tsx`, `src/app/(dashboard)/dashboard/layout.tsx`, `src/app/checkout/layout.tsx`.
  - Tạo `src/app/help/layout.tsx` (`canonical: '/help'`) và bổ sung `/help`, `/services/cs2/rank-boost`, `/services/dota2/rank-boost` vào `src/app/sitemap.ts`.
- **Sửa thiếu `H1` trong HTML SSR ở `/boosters/apply` (Lỗi #5):** Thêm `<h1>Ứng Tuyển Booster Game Chuyên Nghiệp</h1>` ngay trong trạng thái tải SSR của `src/app/boosters/apply/page.tsx`.
- **Chống trùng lặp nội dung 50–100% giữa các trang dịch vụ & tối ưu GEO (Lỗi #2 & #15):**
  - Nâng cấp `src/app/services/[game]/[service]/components/ServiceSeoGuideAndFaq.tsx` với bộ nội dung riêng biệt cho từng `serviceSlug` (`rank-boost`, `star-boost`, `net-wins`, `placements`, `promotion`, `champion-mastery`, `arena`, `leveling`, `coaching`) kèm tiêu đề H2 dạng câu hỏi trực tiếp và trả lời ngắn 2–3 câu.
- **Schema `Organization` (`src/app/layout.tsx`):** Bổ sung `contactPoint` hỗ trợ khách hàng tiếng Việt.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).
