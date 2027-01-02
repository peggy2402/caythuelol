### 2026-12-18 13:36 (GMT+7) — Nới thoáng UI khối Xem Trước Rank & Rank Đại Diện Toàn Sàn trên Mobile (`/profile`) + sửa nhận diện icon viết tắt Valorant (`Imt 3`)

- **Thay đổi:**
  - `src/app/(dashboard)/profile/components/BoosterRankConfigSection.tsx`:
    - **Khối Xem trước `/b/[username]`:** Bỏ khung bọc lồng đôi gây cảm giác bó/chật trên iPhone 390px, chuyển sang 2 thẻ **Hiện tại** và **Peak Rank** nằm song song (`grid-cols-2 gap-2.5 sm:gap-3`) thoáng rộng hơn, bỏ `truncate` cắt chữ xấu và cho phép xuống dòng gọn (`leading-snug break-words`) với tên rank dài.
    - **Khối Rank đại diện toàn sàn:** Tách thành 2 tầng thoáng trên Mobile (`flex-col sm:flex-row`) thay vì ép chữ + 2 nút chung 1 hàng khiến chữ bị bóp thành 5 dòng hẹp; hiển thị rõ 2 thẻ `Peak` & `Hiện tại` phía trên và 2 nút `Dùng game này` + `Chỉnh sửa` căn đều `grid-cols-2` phía dưới (`sm+` vẫn nằm ngang gọn).
    - Tinh gọn nhãn `Link tra cứu & Ảnh bằng chứng` và phụ đề tiêu đề game để không bị cắt `...` trên mobile.
  - `src/app/(dashboard)/orders/[id]/components/orderHelpers.ts`: Bổ sung nhận diện các ký hiệu viết tắt Valorant phổ biến (`Imt` / `Immo` / `Imm` ➔ `Immortal`, `Asc` ➔ `Ascendant`, `Dia` ➔ `Diamond`, `Plat` ➔ `Platinum`, `Rad` ➔ `Radiant`) giúp rank kiểu `Imt 3` hiển thị đúng huy hiệu `Immortal_3_Rank.png` thay vì rơi nhầm về `Iron_3_Rank.png`.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npx eslint` trên 2 file đã sửa (0 lỗi, 0 cảnh báo), `qa-booster-rank-config.mjs` (**9/9 PASS**), xác minh file badge `Immortal_3_Rank.png` tồn tại trong `public/images/valorant/`. Chưa test trực tiếp trên Chrome thật do remote debugging đang tắt.
