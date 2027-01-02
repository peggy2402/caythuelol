### 2026-12-26 14:25 (GMT+7) — Cải thiện hiển thị Peak Rank dài trên trang `/b/[username]`

- **[BoosterProfileHeaderActions.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/BoosterProfileHeaderActions.tsx):** Chuyển KPI `Peak Rank` khi dài (`> 16` ký tự) sang `text-xs sm:text-[13px] line-clamp-2` thay vì `truncate` cắt cụt 1 dòng.
- **[BoosterRankShowcase.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/BoosterRankShowcase.tsx):** Bỏ `line-clamp-2` cắt `...` ở thẻ `RANK CAO NHẤT (PEAK)` và tự động tách dòng gọn gàng nếu chuỗi chứa nhiều mốc cách nhau bởi dấu `,` hoặc `;`.
- **Kiểm thử:** `npx tsc --noEmit` PASS.
