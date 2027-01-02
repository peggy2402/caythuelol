# Tích hợp TFTAcademy API Mùa 19 vào `/tft/comps` & `/api/tft/academy`
**Thời gian:** 02/01/2027 17:05 (GMT+7)

## Thay đổi
- **API Route mới:** [api/tft/academy/route.ts](file:///Users/peggy2402/Projects/caythuelol/src/app/api/tft/academy/route.ts)
  - Gọi song song các endpoint công khai của TFTAcademy (`tierlist/comps?set=19`, `tierlist/items?set=19`, `tierlist/augments?set=19`, `assets/{champions,items,augments,traits}?set=19`, `__data.json`), cache 30 phút (`s-maxage=1800`) và map `apiName` sang tên + icon.
- **UI Components:**
  - [TftAcademySection.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/home/TftAcademySection.tsx): Hiển thị 3 tab (`Đội hình`, `Trang bị`, `Lõi công nghệ`) với Tierlist `S / A / B / C / X`, lọc theo lối chơi, tìm kiếm tướng/bài đấu, và bảng hướng dẫn chi tiết (`Early Comp`, `Final Comp + Items`, `Carousel`, `Augments`, `Stage Tips`).
  - [TftCompsTabsClient.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/home/TftCompsTabsClient.tsx) & [tft/comps/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/tft/comps/page.tsx): Bổ sung chuyển tab giữa **TFTAcademy (Mùa 19 • Guide & Tierlist)** và **MetaTFT (Thống kê Rank & Winrate)**.

## Kiểm thử
- `npx tsc --noEmit` **PASS**.
