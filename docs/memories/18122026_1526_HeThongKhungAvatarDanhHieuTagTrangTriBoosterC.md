### 2026-12-18 15:26 (GMT+7) — Hệ thống Khung Avatar, Danh hiệu & Tag trang trí Booster + Cân đối chiều cao danh sách game `/profile`

- **Backend:**
  - `backend/src/database/schemas/BoosterProfile.ts`: Thêm `cosmetics` (`avatarFrame`, `equippedTitle`, `equippedTags`).
  - `backend/src/modules/boosters/boosters.controller.ts`, `boosters.service.ts`, `services/booster-workspace.service.ts`: Thêm `PATCH /api/boosters/cosmetics` (`@Roles(UserRole.BOOSTER)`) validate whitelist Khung Avatar (7 mẫu), Danh hiệu (8 mẫu, hỗ trợ `auto` theo tựa game), tối đa 2 Tag trang trí (8 mẫu) và đồng bộ vào `BoosterProfile.cosmetics` + `User.booster_info.cosmetics`.
- **Frontend:**
  - `src/lib/booster-cosmetics.ts`, `src/components/BoosterAvatarFrame.tsx`, `src/components/BoosterTitleBadges.tsx`: Catalog & component dùng chung (100% `lucide-react`, không emoji, tự suy diễn danh hiệu đúng tựa game `AOV`/`VALORANT`/`TFT`/`LOL` khi chọn `auto`).
  - `src/app/(dashboard)/profile/components/BoosterCosmeticsSection.tsx` & `src/app/(dashboard)/profile/page.tsx`: Giao diện chọn Khung Avatar, Danh hiệu, Tag trang trí kèm Live Preview.
  - `src/app/(dashboard)/booster/dashboard/page.tsx` & `src/app/b/[username]/page.tsx`: Thay viền avatar cứng & nhãn cứng `Booster Thách Đấu` bằng `<BoosterAvatarFrame />` và `<BoosterTitleBadges />`.
  - `src/app/(dashboard)/profile/components/BoosterRankConfigSection.tsx`: Chỉnh `items-stretch` + `max-h-[385px]` cột trái để cân bằng chiều cao với khối cấu hình bên phải trên Desktop `lg+`.
- **Kiểm thử:** Frontend `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi), `npx --prefix backend tsc --noEmit` (0 lỗi).
