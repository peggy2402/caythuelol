### 2026-12-23 09:10 (GMT+7) — Tách `/tft/comps` thành trang tra cứu Meta ĐTCL độc lập & bố trí lối vào UI/UX

- **Thay đổi:**
  - `HomePageClient.tsx` & `TftTopCompsSection.tsx` & `src/app/tft/comps/page.tsx`: Gỡ bảng đội hình ĐTCL khỏi Trang chủ và bỏ link CTA sang `/services/tft/rank-boost`, giữ `/tft/comps` là trang tra cứu Meta độc lập hoàn toàn.
  - `Navbar.tsx` (Desktop & Mobile Drawer), `MetaNewsSpotlight.tsx`, `EsportsFooter.tsx`, `sitemap.ts`: Thêm lối vào **`Meta ĐTCL`** / **`Đội Hình ĐTCL`** (`/tft/comps`) đúng ngữ cảnh người đọc meta/tin tức và tối ưu SEO.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).
