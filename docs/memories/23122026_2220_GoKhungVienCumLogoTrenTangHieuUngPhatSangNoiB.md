### 2026-12-23 22:20 (GMT+7) — Gỡ khung viền cụm Logo & `"Leo Rank GG"` trên `LoginScreen`, tăng hiệu ứng phát sáng nổi bật không viền

- **Thay đổi (`leorankmobile/src/features/authentication/screens/LoginScreen.tsx`):**
  - Bỏ hoàn toàn khung nền và đường viền hộp bao quanh cụm Logo + chữ `"Leo Rank GG"` (cả khung ngoài lẫn khung vuông quanh logo).
  - Tăng kích thước logo (`48×48`) kèm vầng sáng halo neon `#92EEFF` thở nhịp phía sau, nâng cỡ chữ **`Leo Rank GG`** lên `28px` với chữ **`GG`** neon `#92EEFF` phát sáng và bóng đổ sâu (`textShadow`) kết hợp lớp phủ chuyển màu nền navy đậm hơn (`0.94` ở điểm 72%) để nổi rõ tự nhiên trên nền banner đa tựa game.
- **Kiểm thử:** `tsc --noEmit` (**0 lỗi**), `eslint` (**0 lỗi, 0 cảnh báo**), Metro Bundler Web (`http://localhost:8081`) biên dịch **`200 OK`**.
