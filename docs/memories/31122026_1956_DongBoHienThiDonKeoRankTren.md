### 2026-12-31 19:56 (GMT+7) — Đồng bộ hiển thị đơn Kéo Rank (`BY_RANK_TIER` & `UNIT`) trên `/booster/jobs`

- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Bổ sung nhánh `details?.is_custom_service` trong `renderJobInfo()` để hiển thị rõ `Mục tiêu Rank: [current_rank] ➔ [desired_rank]` (cho gói theo Rank) và `Số lượng: [quantity] [unit_name]` (cho gói Trận/Giờ) trên Sàn việc làm.
- **Kiểm thử:** `npx tsc --noEmit` PASS.
