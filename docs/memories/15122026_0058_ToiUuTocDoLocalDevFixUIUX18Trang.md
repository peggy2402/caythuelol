### 2026-12-15 00:58 (GMT+7) — Tối ưu tốc độ Local Dev (`--turbopack`) & Fix UI/UX 18 trang `/admin/*`

- **Hiệu năng Local Dev (`package.json`, `next.config.ts`):** Bật `next dev --turbopack` và `experimental.optimizePackageImports` (`lucide-react`, `recharts`, `framer-motion`, `date-fns`, `react-icons`) giải quyết triệt để tình trạng khựng / `about:blank` khi chuyển tab `/admin/*` ở local.
- **UI/UX `/admin/*` (Browser Audit 16 trang 1280px & 360px):**
  - `src/app/(dashboard)/admin/events/page.tsx`: Sửa bug hiển thị số `0` thừa cạnh badge `ĐANG CHẠY` (`Boolean(evt.maxSlots && ...)`).
  - `src/app/(dashboard)/admin/audit-logs/page.tsx`: Cho cột `Chi tiết` xuống dòng (`max-w-[320px] break-words`) và gọn padding để cột `IP` không bị đẩy ra khỏi màn hình 1280px.
  - `src/app/(dashboard)/admin/games/page.tsx`: Khóa `shrink-0` & `whitespace-nowrap` cho 3 chip thống kê và nút `Đang Hiển Thị`, hết chồng chéo với tên game dài.
- Kiểm thử: `npx tsc --noEmit` (0 lỗi).
