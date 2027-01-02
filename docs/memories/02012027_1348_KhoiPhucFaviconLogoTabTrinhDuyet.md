# Khôi phục Favicon / Logo tab trình duyệt (src/app/icon.png & metadata.icons)
**Thời gian:** 02/01/2027 13:48 (GMT+7)

## Nguyên nhân
- Thư mục `public/` và `src/app/` không có `favicon.ico` hoặc `icon.png`, đồng thời `metadata` trong [layout.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/layout.tsx) chưa khai báo `icons`, nên trình duyệt hiển thị icon quả địa cầu mặc định trên tab.

## Thay đổi
- Sao chép [logo.png](file:///Users/peggy2402/Projects/caythuelol/public/logo.png) thành `src/app/icon.png` (chuẩn Next.js App Router).
- Bổ sung `icons` (`icon`, `shortcut`, `apple` trỏ `/logo.png`) vào `metadata` của [layout.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/layout.tsx#L95-L103).

## Kiểm thử
- `npx tsc --noEmit` **PASS**.
