### 2026-12-15 14:30 (GMT+7) — Cập nhật Banner GIF mặc định cho trang Profile Booster (`/b/[username]`)

- **`src/app/b/[username]/page.tsx` & `public/banner_booster_default.gif`:** Thay thế nền chấm tech-grid tĩnh ở đầu thẻ Player Dossier Card bằng ảnh động `/banner_booster_default.gif` (`h-28 sm:h-32`, `object-cover object-center`) kèm lớp gradient phủ nhẹ (`from-[#11131A]/85 via-black/15 to-black/40`) và badge `VERIFIED` kính mờ (`backdrop-blur-md bg-black/65`) để giữ độ tương phản sắc nét với avatar tròn chồng lên.
- Kiểm thử: `npx tsc --noEmit` (0 lỗi).
