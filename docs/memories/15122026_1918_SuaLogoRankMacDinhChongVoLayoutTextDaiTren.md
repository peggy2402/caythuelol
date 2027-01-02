### 2026-12-15 19:18 (GMT+7) — Sửa logo rank mặc định & chống vỡ layout text dài trên `BoosterRankShowcase`

- **`src/components/BoosterRankShowcase.tsx` & `public/logo-rank-default.png`:**
  - Khi Booster chưa cấu hình `boosterGames` cụ thể, bỏ fallback ép cứng `'LOL'` (LMHT) — chuyển sang trạng thái `DEFAULT`, hiển thị nhãn **Đa tựa game** và dùng logo mặc định `/logo-rank-default.png` (cũng áp dụng cho mọi tựa game chưa có bộ icon rank riêng).
  - Tự động thu nhỏ chữ (`text-xs sm:text-[13px] font-bold line-clamp-2` kèm tooltip `title`) khi Booster nhập chuỗi Rank quá dài (`> 26` ký tự) để 2 thẻ Rank Hiện Tại / Rank Cao Nhất luôn cân đối, không bị kéo giãn vỡ layout.
- Kiểm thử: `npx tsc --noEmit` (0 lỗi).
