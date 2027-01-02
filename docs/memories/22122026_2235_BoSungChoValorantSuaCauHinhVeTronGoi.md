### 2026-12-22 22:35 (GMT+7) — Bổ sung `Kéo Rank` cho Valorant & sửa cấu hình `Battle Pass / Hợp Đồng Đặc Vụ` về Trọn gói

- **Nguyên nhân đã sửa:** `ServiceUpsertModal.tsx` dùng `!isBuiltInDedicatedSlug(...)` cho `isExtensibleCustom` nên `battle-pass` (`FIXED`) bị hiển thị nhầm form `Giá / Số Trận` (`140.000 đ/Trận`) & `Giá / Giờ`.
- **Thay đổi:**
  - `src/lib/games.ts` & `backend/src/modules/boosters/services/booster-marketplace.service.ts`: Bổ sung mẫu `keo-rank` (**Kéo Rank Valorant — Chơi Cùng Không Cần Mật Khẩu**, hỗ trợ Giá/Trận & Giá/Giờ tối đa 24h) cho `VALORANT`, đồng thời làm rõ mô tả `battle-pass` (Cầm acc cày XP Battle Pass 1–50 / mở khóa Đặc vụ — trọn gói).
  - `ServiceUpsertModal.tsx`: Giới hạn `isExtensibleCustom` chỉ áp dụng cho `['keo-rank', 'slot-cam-acc', 'slot-cung', 'top-tuong', 'custom']`, trả `battle-pass` về đúng form **Giá Trọn Gói Dịch Vụ (VNĐ)**.
  - `layout.tsx` & `ServiceSeoGuideAndFaq.tsx`: Bổ sung tiêu đề SEO & FAQ cho `battle-pass`.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npx --prefix backend tsc --noEmit && npm --prefix backend run build` (0 lỗi).
