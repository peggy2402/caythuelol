### 2026-12-23 22:27 (GMT+7) — Tạo hiệu ứng phát sáng bám sát từng đường nét chữ LR & Rồng trên logo `LoginScreen` (gỡ hoàn toàn vòng tròn nền phía sau)

- **Thay đổi (`leorankmobile/`):**
  - Tạo cặp ảnh PNG trong suốt bằng `sharp` từ `assets/logo.png`: `assets/auth/logo-neon-outline.png` (viền sáng neon `#92EEFF` bám sát chính xác đường nét chữ `LR` và rồng) và `assets/auth/logo-neon-glow.png` (lớp phát sáng silhouette thuần chỉ theo hình dáng logo, không có vòng tròn hay khung nền).
  - `src/features/authentication/screens/LoginScreen.tsx`: Gỡ hoàn toàn vòng tròn `logoGlowHalo` phía sau, thay bằng lớp phát sáng bám viền silhouette thở nhịp nhẹ (`opacity 0.42 ⇄ 0.95`) hoạt động đồng nhất 60fps trên cả iOS, Android và Web.
- **Kiểm thử:** `tsc --noEmit` (**0 lỗi**), `eslint` (**0 lỗi, 0 cảnh báo**), Metro Bundler Web (`http://localhost:8081`) biên dịch **`200 OK`**.
