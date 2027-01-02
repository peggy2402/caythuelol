### 2026-12-26 01:28 (GMT+7) — Nâng cấp UI/UX chọn Rank bằng ảnh huy hiệu AOV & ẩn Máy chủ/Chế độ trên `/services/aov/top-tuong`

- **[CustomServiceSection.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/services/[game]/[service]/components/sections/CustomServiceSection.tsx):**
  - Xóa khối trùng lặp và ẩn hộp `"Giá Trọn Gói Dịch Vụ"` khi `isAovTopTuong === true`.
  - Thay dropdown `<select>` bằng lưới chọn **9 bậc Rank Liên Quân** kèm ảnh huy hiệu thực tế từ `public/images/aov/*.png` (`Bronze.png`, `Silver.png`, `Gold.png`, `Platium.png`, `Diamond.png`, `Veteran.png`, `Master.png`, `Grandmaster_I.png`, `Conqueror.png`), kết hợp pill chọn Bậc (`V`/`IV`/`III`/`II`/`I`) và bộ đếm `-`/`+` Số sao hiện tại.
  - Ẩn khối `Máy Chủ (Server)` và `Chế Độ / Xếp Hạng` đối với `top-tuong` AOV (mặc định máy chủ VN).
- **Kiểm thử:** `npx tsc --noEmit` PASS.
