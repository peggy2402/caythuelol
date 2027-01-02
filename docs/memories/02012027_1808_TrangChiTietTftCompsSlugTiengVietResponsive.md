# Trang chi tiết đội hình TFT `/tft/comps/[slug]` & UI/UX chuẩn TFTAcademy (Tiếng Việt + Mobile-First)
**Thời gian:** 02/01/2027 18:08 (GMT+7)

## Thay đổi
- **API `/api/tft/academy` ([route.ts](file:///Users/peggy2402/Projects/caythuelol/src/app/api/tft/academy/route.ts)):**
  - Hỗ trợ `?slug=...` để trả về đầy đủ `maxCap`, `levelUpUnits`, `altBuilds`, `traitsSummary`, `generalTip`, `tips` và tự động dịch sang Tiếng Việt (kèm cache RAM 30 phút).
- **Trang chi tiết riêng `/tft/comps/[slug]`:**
  - [tft/comps/[slug]/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/tft/comps/[slug]/page.tsx) & [TftAcademyCompDetail.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/home/TftAcademyCompDetail.tsx):
    - Cột trái: Hero Card theo màu Tier (Avatar lục giác chủ lực, Style & Độ khó Tiếng Việt, Tộc/Hệ) + Lõi Công Nghệ & thứ tự ưu tiên.
    - Cột phải: Đội hình chính (`Final Comp` + `+ Max Cap`), 3 cột (`Tướng Đầu Trận`, `Ưu Tiên Đồ`, `Tướng Linh Hoạt`), Bàn cờ lục giác `4×7` (`Positioning Example` + toggle Hiện tên tướng), `Đồ Thay Thế` (`Alt Builds`), nút Copy Link & Đóng (`X`).
    - Khối `Mẹo Tổng Quan` & `Hướng dẫn theo từng Stage` tự động dịch Tiếng Việt.
- **Danh sách `/tft/comps` ([TftAcademySection.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/home/TftAcademySection.tsx)):**
  - Chuyển sang thẻ lục giác gọn gàng theo từng Tier `S/A/B/C/X`, bấm vào mở thẳng `/tft/comps/[slug]` thay vì hiển thị ở cuối trang, responsive trên mọi thiết bị (`360px` ➔ `1440px+`).

## Kiểm thử
- `npx tsc --noEmit` **PASS**.
