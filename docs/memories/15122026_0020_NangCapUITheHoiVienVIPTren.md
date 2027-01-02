### 2026-12-15 00:20 (GMT+7) — Nâng cấp UI thẻ hội viên VIP trên `/admin/vip`

- Thiết kế lại thẻ hội viên trong `src/app/(dashboard)/admin/vip/page.tsx` sang bố cục 2 tầng gọn gàng (hàng trên: avatar tròn, username, badge `VIP -10%` 1 dòng `whitespace-nowrap`, nút `+30 Ngày` / `+90 Ngày` 1 dòng; hàng dưới: lưới 3 cột đầy đủ tên gói không bị cắt cụt).
- Kiểm thử: `npx tsc --noEmit` (0 lỗi).
