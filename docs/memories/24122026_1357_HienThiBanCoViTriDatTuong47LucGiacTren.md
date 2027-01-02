### 2026-12-24 13:57 (GMT+7) — Hiển thị Bàn Cờ Vị Trí Đặt Tướng 4×7 Lục Giác Trên `/tft/comps`

- **API ([detail/route.ts](file:///Users/peggy2402/Projects/caythuelol/src/app/api/tft/comps/[compId]/detail/route.ts) & [comps/route.ts](file:///Users/peggy2402/Projects/caythuelol/src/app/api/tft/comps/route.ts)):**
  - Trả về `clusterGroupId` từ `/api/tft/comps` và tạo endpoint `/api/tft/comps/[compId]/detail` lấy dữ liệu `positioning.units` (`cell_1`..`cell_28`) từ MetaTFT `comp_details` (cache 30 phút).
- **UI ([TftHexBoard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/home/TftHexBoard.tsx) & [TftTopCompsSection.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/home/TftTopCompsSection.tsx)):**
  - Render bàn cờ lục giác 4×7 chuẩn ĐTCL trong panel mở rộng của từng đội hình (lazy-fetch khi mở), ánh xạ `cell_1..28` về tọa độ bàn cờ không trùng ô, kèm viền giá tiền, sao 3★, icon mở khóa và trang bị trên từng tướng.
- **Kiểm thử:** `npx tsc --noEmit`.
