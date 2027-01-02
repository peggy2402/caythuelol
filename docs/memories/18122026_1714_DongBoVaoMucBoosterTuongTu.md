### 2026-12-18 17:14 (GMT+7) — Đồng bộ `<BoosterAvatarFrame />` vào mục "Booster tương tự" (`RelatedBoosters.tsx`)

- **Thay đổi:**
  - `src/components/RelatedBoosters.tsx`: Thay thế vòng tròn `<BoosterAvatar />` tĩnh bằng `<BoosterAvatarFrame shape="circle" />` đọc `cosmetics.avatarFrame` / `booster_info.cosmetics.avatarFrame` và nâng chấm trạng thái online/offline lên `z-20` để không bị khung ảnh che khuất.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).
