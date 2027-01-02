### 2026-12-21 00:05 (GMT+7) — Hoàn thiện các task SEO còn lại (`P0-5`, `P1-4`, `P2-1`, `P2-3`)

- **`P1-4` (Alt ảnh trên trang công khai):** Bổ sung `alt` mô tả đúng ngữ cảnh cho `BoosterSelectModal.tsx`, `PointAndStarBoostSection.tsx`, `RankLadderSection.tsx` và `ChampionModal.tsx`.
- **`P0-5` & `P2-1` (Nội dung SEO riêng từng game & `BreadcrumbList` JSON-LD):**
  - `src/components/seo/ServiceSeoContent.tsx`: Bổ sung nội dung đặc thù thực tế cho từng game (`aov`, `lol`, `valorant`, `tft`) và schema `BreadcrumbList` JSON-LD cho `/services/[game]`.
  - `src/app/services/[game]/[service]/components/ServiceSeoGuideAndFaq.tsx`: Bổ sung schema `BreadcrumbList` JSON-LD 4 cấp cho `/services/[game]/[service]`.
- **`P2-3` (Event tracking an toàn qua GTM `dataLayer`):**
  - Tạo `src/lib/analytics.ts` (`trackSeoEvent`) đẩy `view_service` và `begin_checkout` lên `window.dataLayer` tại `src/app/services/[game]/[service]/page.tsx` (tuyệt đối không gửi thông tin tài khoản game hay dữ liệu nhạy cảm).
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).
