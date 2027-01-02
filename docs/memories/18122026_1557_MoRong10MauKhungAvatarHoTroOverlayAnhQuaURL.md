### 2026-12-18 15:57 (GMT+7) — Mở rộng 10 mẫu Khung Avatar & Hỗ trợ overlay ảnh `.webp` qua URL (`frameImageUrl`)

- **Thay đổi:**
  - `src/lib/booster-cosmetics.ts` & `backend/src/modules/boosters/services/booster-workspace.service.ts`: Mở rộng danh sách lên **10 Khung Avatar** (`cyber_cyan`, `golden_warlord`, `mythic_thunder`, `crimson_dragon`, `frost_diamond`, `emerald_master`, `radiant_prism`, `shadow_assassin`, `mecha_neon`, `imperial_crown`) và thêm trường `frameImageUrl` để gắn trực tiếp link Cloudinary `.webp` không cần lưu trong `public/`.
  - `src/components/BoosterAvatarFrame.tsx`: Hỗ trợ render overlay ảnh khung `.webp` (`frame.frameImageUrl`) đè lên viền avatar tròn/vuông.
- **Kiểm thử:** Frontend `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi).
