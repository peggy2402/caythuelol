### 2026-12-23 09:28 (GMT+7) — Nâng cấp UI/UX `/tft/comps`: sửa lỗi cắt 3 sao, hiển thị đủ 68 đội hình, thêm hàng Tộc/Hệ & Custom Dropdown chuẩn Mobile

- **Nguyên nhân:**
  - `TftCompsService` cắt `detail.stars.slice(0, 4)` và giới hạn `limit` tối đa 60 (trong khi MetaTFT có 68 đội hình), đồng thời `overflow-x-auto` trên container tướng không có `pt-2.5` nên cắt mất huy hiệu `★★★` ở `-top-1.5`.
  - Thanh bộ lọc dùng `<select>` mặc định trình duyệt và dãy tướng tràn ngang trên mobile `360px` gây cắt chữ (`3 Ngày Gần M`, `Sắp xếp: Hạr`) và cắt nửa avatar tướng.
- **Thay đổi:**
  - `backend/src/modules/public/services/tft-comps.service.ts`: Bỏ `.slice(0, 4)` khỏi `detail.stars`, nâng `limit` mặc định lên `100` (tối đa `120`) để trả đủ toàn bộ 68 đội hình.
  - `src/app/tft/comps/page.tsx` & `src/components/home/TftTopCompsSection.tsx`: Thay `<select>` bằng `FilterDropdown` Dark Gaming (không cắt chữ trên mobile, có nút Đặt lại & bộ đếm `X / Y đội hình`), thêm hàng **Tộc/Hệ kích hoạt** phía trên tướng, sửa vùng `pt-2.5` để hiện đủ `★★★` vàng, chuyển dãy tướng trên mobile sang `grid-cols-5` gọn gàng không bị cắt nửa avatar, và thêm nút **"Xem tất cả 68 đội hình"**.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npm run lint` (0 lỗi), `npx --prefix backend tsc --noEmit && npm --prefix backend run build` (0 lỗi), `GET /api/tft/comps?limit=100` trả đủ 68/68 đội hình và `asheStars: ['Annie', 'Ashe', 'Lulu', 'Taric', 'Ziggs']`.
