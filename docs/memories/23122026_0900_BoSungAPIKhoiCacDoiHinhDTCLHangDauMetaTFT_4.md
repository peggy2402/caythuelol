### 2026-12-23 09:00 (GMT+7) — Bổ sung API `/api/tft/comps` & Khối "Các Đội Hình ĐTCL Hàng Đầu" (MetaTFT)

- **Thay đổi:**
  - `src/app/api/tft/comps/route.ts`: Triển khai Route Handler `GET /api/tft/comps` (cache 30 phút, ghép `comps_data` + `comps_stats` + `TFTSet*_latest_vi_vn.json`), tính chuẩn `avg`, `winRate`, `top4Rate`, `pickRate`, `tier` (`S/A/B/C`), tên Tiếng Việt & icon CDN MetaTFT (`champions`, `traits`, `items`), hỗ trợ lọc `queue` (`1100`/`1160`), `patch`, `days`, `rank`, `sort`, `search`.
  - `src/components/home/TftTopCompsSection.tsx` & `src/app/tft/comps/page.tsx` & `src/components/home/HomePageClient.tsx`: Hiển thị bảng xếp hạng **"Các Đội Hình ĐTCL Hàng Đầu"** trên Trang chủ và trang `/tft/comps` với bộ lọc đầy đủ, viền tướng theo giá vàng, trang bị carry và CTA sang `/services/tft/rank-boost`.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).
