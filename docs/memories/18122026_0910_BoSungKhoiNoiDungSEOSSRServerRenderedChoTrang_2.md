### 2026-12-18 09:10 (GMT+7) — Bổ sung khối Nội dung SEO SSR (Server-Rendered) cho trang Dịch vụ từng tựa game

- **Thay đổi:**
  - `src/components/seo/ServiceSeoContent.tsx`: Component Server Component đọc động từ `GAMES_CATALOG` (`getGameById`) để render trực tiếp HTML bảng giá tham khảo, tổng quan dịch vụ uy tín, hệ thống bậc Rank/máy chủ và internal links giữa các dịch vụ/tựa game ngay trong SSR HTML đầu tiên cho Googlebot.
  - `src/app/services/[game]/layout.tsx` & `src/app/services/[game]/[service]/layout.tsx`: Gắn `<ServiceSeoContent gameId={game} />` cho toàn bộ `/services/[game]` và `/services/[game]/[service]` và bổ sung bộ từ khóa tìm kiếm (`cày thuê [game] giá rẻ`, `cày thuê [game] uy tín`, `cày thuê chất lượng`).
- **Kiểm thử:** Frontend `npx tsc --noEmit` (0 lỗi).
