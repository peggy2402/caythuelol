### 2026-12-19 15:32 (GMT+7) — Sửa đường dẫn API `games-overview` trên Frontend hết lỗi 404

- **Nguyên nhân:** `PublicController` dùng `@Controller()` (prefix toàn cục `/api`) nên route thật là `GET /api/games-overview`, trong khi `src/lib/games.ts` gọi nhầm `/api/public/games-overview` gây 404.
- **Thay đổi:** Sửa `fetchPublicGamesCatalog()` trong `src/lib/games.ts` gọi đúng `/api/games-overview` (đã verify endpoint live trên Production trả `HTTP/2 200` với số liệu thật `AOV: 2 đơn`, `LOL: 2 boosters`, `VALORANT: 5 boosters`).
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).
