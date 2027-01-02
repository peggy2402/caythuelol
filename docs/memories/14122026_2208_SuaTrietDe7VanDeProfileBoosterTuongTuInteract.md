### 2026-12-14 22:08 (GMT+7) — Sửa triệt để 7 vấn đề Profile Booster (`/b/[username]`), `isReady`, Tướng tủ interactive & trang 404

- **Backend (`backend/src/modules/boosters/services/booster-marketplace.service.ts`):** Bổ sung `isReady: user.booster_info?.isReady ?? true` vào `boosterData` trả về từ `GET /api/boosters/:username` (sửa triệt để bug đã tắt `isReady: false` nhưng UI vẫn hiện `"Sẵn sàng nhận đơn"`).
- **`src/components/BoosterProfileHeaderActions.tsx` & `src/app/b/[username]/page.tsx`:**
  - Nâng cấp Player Dossier Card chuẩn mẫu Ảnh 9: lưới KPI 2×2 sắc nét (hết lỗi đè icon), nút `THUÊ NGAY` volt `#CCFF00` + `Chia sẻ hồ sơ` full-width.
  - Chuyển Avatar sang **hình tròn (`rounded-full`)** với badge `ONLINE` / `TẠM NGHỈ` đọc từ `isReady` thật; bỏ hardcode `VERIFIED PRO // 24/7`, đưa lịch làm việc đầy đủ xuống dưới `@username`, xóa chấm tròn trang trí thừa ở `Tiêu chuẩn vận hành`.
- **`src/components/BoosterSpecialtyCard.tsx`:** Thiết kế lại theo mẫu Ảnh 7 (2 cột: danh sách thẻ tướng có thể click chọn bên trái + hộp thông tin ngắn gọn lấy từ Riot DDragon `vi_VN/champion.json` và danh sách vị trí bên phải).
- **`src/app/not-found.tsx`:** Tạo mới trang 404 Dark Gaming Cyberpunk chuẩn LEORANK GG thay cho trang 404 mặc định của Next.js/Vercel.
- Kiểm thử: `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi).
