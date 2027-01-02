### 2026-12-18 16:56 (GMT+7) — Sửa lỗi khung avatar đè huy hiệu `ShieldCheck` & bo tròn avatar trên `/booster/dashboard`

- **Nguyên nhân:** Ảnh khung `frameImageUrl` (`z-10`, `-inset-[16%]`) đè lên các badge con (`ShieldCheck` ở `/booster/dashboard`, `ONLINE` ở `/b/[username]`) chưa có `z-20`, đồng thời `dashboard/page.tsx` truyền `shape="rounded"` khiến avatar bên trong vẫn là hình vuông bo góc khi gắn khung tròn ImageKit.
- **Thay đổi:**
  - `src/components/BoosterAvatarFrame.tsx`: Tự động ép `effectiveShape = frame.frameImageUrl ? 'circle' : shape` khi dùng khung ảnh tròn.
  - `src/app/(dashboard)/booster/dashboard/page.tsx`: Thêm `z-20` cho badge `<ShieldCheck />` và tăng khoảng cách `gap-5 sm:gap-7` + `ml-1` để khung không chạm mép/tên.
  - `src/app/b/[username]/page.tsx`: Thêm `z-20` cho badge `ONLINE` / `TẠM NGHỈ` để luôn nổi trên khung avatar.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).
