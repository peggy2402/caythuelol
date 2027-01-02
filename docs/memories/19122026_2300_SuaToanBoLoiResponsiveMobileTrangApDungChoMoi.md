### 2026-12-19 23:00 (GMT+7) — Sửa toàn bộ lỗi Responsive Mobile (`360x800` / `390x844`) trang `/services/[game]/[service]` (áp dụng cho mọi game & dịch vụ)

- **Vấn đề phát hiện khi audit thực tế:**
  1. Khoảng trống đen ~200px giữa FAQ và khối `ServiceSeoContent` do `<main>` mang `pb-[calc(8.5rem+...)]` nằm phía trên `<ServiceSeoContent>`, trong khi thanh Sticky Bottom Checkout Bar (`z-50`) lại đè che nửa dưới mục `"Dịch vụ cày thuê game khác:"` ở cuối trang.
  2. `RankSelectModal` dùng `z-50` không qua `createPortal` nên bị Sticky Bottom Checkout Bar đè lên viền dưới trên mobile; banner `"Đang chọn mốc rank đích..."` bị cắt chữ và lưới 4 cột `Bậc I–IV` bị xuống 4 dòng chật chội.
  3. Card `20 - 24 LP` trong `LpGainSection` bị rớt 2 dòng do badge `"Chuẩn 0%"`, card `15 - 19 LP` bị khoảng trống giữa thân do `justify-between`.
  4. Placeholder ô tra cứu `RiotAccountCheckerSection`, `ServerSelectModal`, `BoosterSelectModal` bị cắt chữ trên `360px`.
- **Thay đổi:**
  - `src/app/services/[game]/[service]/page.tsx`: Giảm `pb` của `<main>` xuống `pb-8 sm:pb-12 xl:pb-16` để nối mạch tự nhiên sang `ServiceSeoContent`.
  - `src/components/seo/ServiceSeoContent.tsx`: Thêm `pb-[calc(6.5rem+env(safe-area-inset-bottom))]` trên `< xl` để cuộn tới cuối trang không bị thanh Sticky Bottom Bar che khuất link game khác.
  - `src/app/services/[game]/[service]/components/modals/RankSelectModal.tsx`: Render qua `createPortal(..., document.body)` với `z-[9990]`, cho banner thông báo xếp dọc gọn trên mobile, và chuyển lưới 4 bậc sang `grid-cols-2 sm:grid-cols-4`.
  - `src/app/services/[game]/[service]/components/sections/LpGainSection.tsx`: Dùng `justify-start gap-2`, `whitespace-nowrap text-[13px] sm:text-sm` cho nhãn LP và hiển thị `0%` gọn trên `< sm`.
  - `RiotAccountCheckerSection.tsx`, `ServerSelectModal.tsx`, `BoosterSelectModal.tsx`: Rút gọn placeholder vừa vặn khung `360px` và thu gọn badge `Đang chọn` trên mobile.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).
