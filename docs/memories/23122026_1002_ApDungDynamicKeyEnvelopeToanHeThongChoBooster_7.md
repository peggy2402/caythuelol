### 2026-12-23 10:02 (GMT+7) — Áp dụng Dynamic Key Envelope toàn hệ thống cho Boosters Marketplace, Champions & Player Lookup (tất cả tựa game)

- **Thay đổi:**
  - `backend/src/common/utils/dynamic-envelope.util.ts` & `backend/src/common/interceptors/dynamic-envelope.interceptor.ts`: Tách `encodeDynamicEnvelope()` thành utility dùng chung và tạo decorator `@DynamicEnvelope()` (`DynamicEnvelopeInterceptor`) tự động bọc response bằng 3 key ngẫu nhiên + XOR Base64URL.
  - `backend/src/modules/boosters/boosters.controller.ts`: Gắn `@DynamicEnvelope()` cho `GET /api/boosters/marketplace/services` và `GET /api/boosters` (áp dụng cho mọi tựa game `LOL`, `VALORANT`, `AOV`, `TFT`, `WILDRIFT`).
  - `backend/src/modules/public/public.controller.ts` & `tft-comps.service.ts`: Gắn `@DynamicEnvelope()` cho `GET /api/champions` và `POST /api/games/player` (tất cả game), đồng thời tái sử dụng `encodeDynamicEnvelope` trong `TftCompsService`.
  - `src/lib/dynamic-envelope.ts`, `src/components/ApiInterceptor.tsx`, `src/lib/api.ts`, `TftTopCompsSection.tsx`: Tạo `isDynamicEnvelope()` + `decodeDynamicEnvelope()` dùng chung và tích hợp tự động giải mã trong `ApiInterceptor` (`window.fetch`) & `apiFetch`, giúp toàn bộ UI Frontend hoạt động bình thường trong khi Network Tab / curl chỉ thấy key động đã mã hóa.
