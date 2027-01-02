### 2027-01-01 21:14 (GMT+7) — Tạo file `public/logo-rank-default.png` & khôi phục `DEFAULT_RANK_LOGO`

- **[public/logo-rank-default.png](file:///Users/peggy2402/Projects/caythuelol/public/logo-rank-default.png) & [booster-rank-helpers.ts](file:///Users/peggy2402/Projects/caythuelol/src/lib/booster-rank-helpers.ts):** Tạo ảnh huy hiệu Rank mặc định 256×256 PNG (87KB) lưu vào `public/logo-rank-default.png` và trỏ `DEFAULT_RANK_LOGO = '/logo-rank-default.png'` (vẫn giữ logic tự nhận diện Rank từ tên).
- **Kiểm thử:** `npx tsc --noEmit` PASS.
