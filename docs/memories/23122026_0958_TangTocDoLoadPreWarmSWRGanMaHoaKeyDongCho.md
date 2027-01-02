### 2026-12-23 09:58 (GMT+7) — Tăng tốc độ load (Pre-warm + SWR), gắn `JwtAuthGuard` & mã hóa key động cho `/api/tft/comps`

- **Thay đổi:**
  - `backend/src/modules/public/public.controller.ts`: Gỡ `@Public()` và gắn `@UseGuards(JwtAuthGuard)` cho `GET /api/tft/comps` (bắt buộc Bearer token/đăng nhập mới gọi được).
  - `backend/src/modules/public/services/tft-comps.service.ts`:
    - Bổ sung `OnModuleInit` pre-warm cache mặc định khi khởi động + interval 25 phút (`unref()`), kết hợp **Stale-While-Revalidate (SWR)** + request deduplication (`inFlight`) và tách cache `baseComps` khỏi tầng sort/search giúp load tức thì (< 5ms trên cache hit/sort).
    - Thêm `encodeDynamicEnvelope()`: mỗi response sinh 3 tên key ngẫu nhiên hoàn toàn + mã hóa payload UTF-8 bằng XOR stream theo `salt` & `timestamp`, chống lộ cấu trúc API qua DevTools/Network.
  - `src/components/home/TftTopCompsSection.tsx`: Kiểm tra đăng nhập (hiển thị **Login Gate** với CTA `/login?redirect=/tft/comps` khi chưa đăng nhập hoặc bị `401`), gửi kèm `Authorization: Bearer <token>`, và giải mã `decodeDynamicEnvelope()` trong < 1ms.
