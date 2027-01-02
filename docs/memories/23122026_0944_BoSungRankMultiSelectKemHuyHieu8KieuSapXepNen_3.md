### 2026-12-23 09:44 (GMT+7) — Bổ sung Rank Multi-select kèm huy hiệu, 8 kiểu Sắp xếp (nền đặc) & Icon Khóa Mở Tướng Set 19 trên `/tft/comps`

- **Thay đổi:**
  - `backend/src/modules/public/services/tft-comps.service.ts` & `public.controller.ts`:
    - Hỗ trợ lọc `rank` nhiều bậc phân tách dấu phẩy (`IRON` ➔ `CHALLENGER`), thêm `isUnlockable` & `unlockCondition` từ `u.unlock.manual_conditions` (`TFTSet19_latest_vi_vn.json`).
    - Tính thêm `top2Rate`, `winShare`, `top4Share`, `diffPlace` và hỗ trợ sắp xếp theo 8 tiêu chí kèm `sortDir` (`asc` | `desc`).
  - `src/components/home/TftTopCompsSection.tsx`:
    - Tạo `RankFilterDropdown` chọn nhiều bậc Rank kèm ảnh `/images/ranks/*.png` và nút **Áp Dụng**; chuyển toàn bộ dropdown sang nền đặc `#181a20` không xuyên thấu.
    - Nâng cấp dropdown **Sắp Xếp Theo** với 8 tiêu chí sạch (không lặp `"Xếp:"`) kèm nút đảo chiều `ArrowUp`/`ArrowDown`.
    - Hiển thị badge **Khóa Mở (`Unlock`)** kèm tooltip điều kiện mở khóa trong trận cho tướng Set 19 (`isUnlockable`).
