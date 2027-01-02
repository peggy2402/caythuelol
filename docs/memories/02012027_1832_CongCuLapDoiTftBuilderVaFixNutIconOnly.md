# Công cụ Lập Đội TFT `/tft/builder` & Sửa 4 nút Icon-Only trên `/tft/comps/[slug]`
**Thời gian:** 02/01/2027 18:32 (GMT+7)

## Thay đổi
- **Sửa 4 nút thanh tiêu đề trên [TftAcademyCompDetail.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/home/TftAcademyCompDetail.tsx):**
  - Bỏ chữ `"Copy Team Code"`, giữ đồng bộ 4 nút icon-only (`Link2`, `ExternalLink`, `Copy`, `X`).
  - Nút **Open in Builder** (`ExternalLink`) mở thẳng `/tft/builder?comp=[slug]` thay vì trỏ ra ngoài `tftacademy.com`.
- **Trang Công cụ Lập Đội `/tft/builder` ([tft/builder/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/tft/builder/page.tsx) & [TftTeamBuilder.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/home/TftTeamBuilder.tsx)):**
  - Giao diện Tiếng Việt chuẩn theo TFTAcademy Builder: Tộc/Hệ động + Tổng vàng, Bàn cờ 4×7 tương tác (chọn/di chuyển/xóa tướng, gắn/gỡ trang bị), Undo/Redo/Clear, Hiện tên tướng, Copy Team Code (`02...TFTSet19`), Import Team Code, Lõi công nghệ, Đồ thay thế, Mảnh trang bị cần, và kho chọn Tướng + Trang bị Mùa 19 bên dưới.
- **API `/api/tft/academy` ([route.ts](file:///Users/peggy2402/Projects/caythuelol/src/app/api/tft/academy/route.ts)):** Hỗ trợ `?includeAssets=1` trả thêm `allChampions`, `allItems`, `allTraits` kèm `composition` & `hexIndex`.

## Kiểm thử
- `npx tsc --noEmit` **PASS**.
