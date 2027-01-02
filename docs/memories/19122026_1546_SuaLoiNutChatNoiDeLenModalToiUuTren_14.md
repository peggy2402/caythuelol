### 2026-12-19 15:46 (GMT+7) — Sửa lỗi nút Chat nổi (`z-[60]`) đè lên Modal `<Dialog />` & tối ưu `StatusConfirmModal` trên `360x800`

- **Nguyên nhân:** `DialogOverlay` và `DialogContent` trong `src/components/ui/dialog.tsx` dùng `z-50`, thấp hơn nút Chat nổi `z-[60]` trong `ChatWindow.tsx`, khiến nút Chat nổi đè lên góc dưới phải của mọi modal `<Dialog />` trên mobile.
- **Thay đổi:**
  - `src/components/ui/dialog.tsx`: Nâng `DialogOverlay` & `DialogContent` lên `z-[9990]` (kèm `backdrop-blur-sm`) để luôn nổi trên nút Chat (`z-[60]`) và bottom bar.
  - `src/app/(dashboard)/orders/[id]/components/StatusConfirmModal.tsx`: Thêm `max-h-[90dvh]`, `whitespace-nowrap shrink-0` cho nhãn `Dịch vụ:` / `Mục tiêu:` / `Mã đơn hàng:`, và dùng `shortName` trên `< sm` (`LMHT • Cày Cấp Bậc Rank`) tránh cắt chữ.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).
