### 2026-12-18 10:28 (GMT+7) — Gọn hóa hoàn toàn UI/UX cấu hình Rank & Peak Rank theo từng tựa game trong `/profile` (Booster) & đồng bộ hiển thị lên `/b/[username]`

- **Thay đổi kiến trúc & UI/UX đa thiết bị (Mobile 360px–430px, Tablet 768px, Laptop/MacBook 1024–1280px, Desktop 1440px+ — Windows, macOS, Android, iOS):**
  - `src/lib/booster-rank-helpers.ts`: Single Source of Truth cho ảnh huy hiệu Rank (`getGameRankIcon` cho `LOL`, `TFT`, `WILDRIFT`, `VALORANT`, `VALMOBILE`, `AOV`), danh sách gợi ý chọn nhanh bậc rank chuẩn theo từng tựa game (`getGameRankPresets`), và nhãn/placeholder link tra cứu động theo game (`getGameTrackerMeta` — xóa bỏ hoàn toàn placeholder `TEST` và `op.gg` hardcode).
  - `src/app/(dashboard)/profile/components/BoosterRankConfigSection.tsx`:
    - **Mobile / Tablet (`< lg`):** Thay bức tường 18 thẻ game cao `~1.100px` (phải cuộn 2 màn hình mới thấy form) thành thanh chọn tựa game cuộn ngang siêu gọn (`~82px`, tự đưa các game đã cấu hình lên đầu) kèm nút **Tất cả (18)** mở Bottom-Sheet Portal (`createPortal`, `88dvh`, `safe-area-inset-bottom`, tìm kiếm nhanh, lọc `Đã bật`, đóng bằng `ESC`) ➔ **form cấu hình Peak Rank & Current Rank hiện ngay trên màn hình đầu tiên**.
    - **Laptop / Desktop (`lg+`):** Bố cục 2 cột song song (`lg:col-span-5` danh sách game có ô tìm kiếm + cuộn `custom-dark-scrollbar` | `lg:col-span-7` form cấu hình + xem trước trực tiếp).
    - **Xem trước trực tiếp `/b/[username]`:** Hiển thị live 2 thẻ **Rank Hiện Tại** & **Peak Rank** kèm đúng huy hiệu Rank của tựa game đang chọn (tự động đổi bố cục `1 cột` trên `360px` và `2 cột` từ `400px+`), chip gợi ý chọn nhanh 1 chạm theo đúng game, thu gọn thông minh khối **Link tra cứu & Ảnh bằng chứng** (có `<ImageLightbox />`) và khối **Rank đại diện toàn sàn** (kèm nút 1 chạm **Dùng game này**), dùng `<ConfirmModal />` khi xóa rank và `text-base sm:text-sm` trên toàn bộ input chống iOS Safari auto-zoom.
  - `src/app/(dashboard)/profile/page.tsx`:
    - Tích hợp `<BoosterRankConfigSection />`, gọn hóa thanh tab Booster trên mobile thành 1 hàng cuộn ngang `no-scrollbar` thay vì rớt 3–4 dòng, tự động chọn sẵn tựa game đầu tiên Booster đã cấu hình thay vì luôn ép mở `LOL`.
    - **Fix bug nghiêm trọng trong `handleUpdateGameRank`:** trước đây dán `opggLink` hoặc `rankImageUrl` trước khi nhập Rank trên game mới sẽ ghi đè luôn URL vào `ranks[1]`; đồng thời sửa lỗi lưu `N/A` và không `.trim()` trên controlled input để Booster gõ được dấu cách (`VD: Thách Đấu 1200 LP`).
  - `src/components/BoosterRankShowcase.tsx` & `src/app/b/[username]/page.tsx`:
    - Dùng chung `getGameRankIcon` & `isValidRankValue`, hiển thị đủ các tựa game Booster đã cấu hình Rank trong khối **Trình độ & Cấp bậc Booster** (ưu tiên game đang mở dịch vụ lên đầu; riêng khối **Tựa Game & Dịch Vụ Cung Cấp** vẫn giữ đúng rule chỉ hiện game có dịch vụ), sửa fallback `highestRankDisplay` ưu tiên `ranks[1]` của chính game đó trước khi rơi về `defaultHighestRank`.
- **Kiểm thử & Debug:**
  - `npx tsc --noEmit`: **0 lỗi**.
  - `npx eslint` trên cả 5 file mới/sửa: **0 lỗi** (0 cảnh báo trên toàn bộ 3 file mới/refactor rank).
  - `npm run build` (`next build` Next.js 15.2.8): **PASS** (`59/59` trang build thành công, `/profile` `32.7 kB`, `/b/[username]` `22.9 kB`).
  - Script QA tự động (`qa-booster-rank-config.mjs`): **9/9 suite PASS** (0 native dialog, 0 emoji UI, 0 placeholder `TEST`, 100% input có `text-base`, Portal + `88dvh` + `safe-area-inset-bottom` + `ESC`, regression guard cho bug URL ghi vào `ranks[1]` và bug mất dấu cách khi gõ).
  - _Phạm vi chưa chạy thực tế:_ Chưa kiểm thử trực quan trực tiếp trên Chrome/iOS/Android thật do remote debugging đang tắt.
