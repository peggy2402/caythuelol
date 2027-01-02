### 2026-12-18 17:01 (GMT+7) — Nâng cấp `BoosterCard` (`/boosters`) với Khung Avatar & Khối Game/Rank đồng bộ

- **Thay đổi:**
  - `backend/src/modules/boosters/services/booster-marketplace.service.ts`: Bổ sung `cosmetics` vào `$addFields` của `listBoosters` để `/boosters` nhận được Khung Avatar & Danh hiệu của Booster.
  - `src/components/BoosterCard.tsx`: Dùng `<BoosterAvatarFrame shape="circle" />` đồng bộ 10 khung ImageKit lên thẻ Booster; gộp khu vực Game + Rank thành khung `rounded-xl` cân đối chiều cao giữa mọi thẻ và loại bỏ tiền tố thừa `RANK VIỆT:` gây cắt chữ `...` xấu.
- **Kiểm thử:** Frontend `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi). Browser audit xác nhận các điểm responsive trên `1440px`, `1280px`, `768px`, `390px`, `360px` trước khi sửa.
