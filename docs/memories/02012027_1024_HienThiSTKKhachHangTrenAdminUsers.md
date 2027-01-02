### 2027-01-02 10:24 (GMT+7) — Hiển thị thông tin ngân hàng (STK) của Khách hàng trên `/admin/users`

- **[admin/users/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/admin/users/page.tsx):** Bổ sung hiển thị `profile.bank_info` (`Tên NH · Số TK`, kèm nút Copy STK 1 chạm và tooltip tên chủ TK) ngay dưới email trên cả giao diện Mobile Card và Desktop Table (hiển thị `Chưa có STK` nếu khách chưa thiết lập).
- **Kiểm thử:** `npx tsc --noEmit` PASS.
