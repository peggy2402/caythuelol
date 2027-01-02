### 2027-01-01 21:12 (GMT+7) — Sửa lỗi 400 `/logo-rank-default.png` & tự nhận diện icon Rank khi game ở chế độ `DEFAULT`

- **[booster-rank-helpers.ts](file:///Users/peggy2402/Projects/caythuelol/src/lib/booster-rank-helpers.ts):**
  - Đổi `DEFAULT_RANK_LOGO` từ `/logo-rank-default.png` (file không tồn tại, gây lỗi `400 Bad Request` trên `/_next/image`) sang `/logo.png`.
  - Bổ sung logic tự nhận diện ảnh Rank từ tên Rank (VD: `Chiến Thần` / `Chiến Tướng` ➔ AOV `/images/aov/Legend.png`, Valorant, LOL/TFT) ngay cả khi Booster chưa cấu hình `boosterGames` riêng (`gameCode === 'DEFAULT'`).
- **Kiểm thử:** `npx tsc --noEmit` PASS.
