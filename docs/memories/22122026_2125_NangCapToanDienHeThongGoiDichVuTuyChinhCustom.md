### 2026-12-22 21:25 (GMT+7) — Nâng cấp Toàn diện Hệ Thống Gói Dịch Vụ Tùy Chỉnh (Custom Services) & Dịch Vụ Mở Rộng Đa Tựa Game

- **Nguyên nhân gốc rễ đã xử lý:**
  - Các gói tùy chỉnh trước đây bị gán cứng `slug: 'custom'` & `serviceType: 'custom'`, khiến tạo gói thứ 2 bị gộp chung vào 1 thẻ trên `/services/[game]` và chỉ có 1 URL `/services/lol/custom`.
  - Trang đặt đơn `/services/[game]/[service]` chưa tách nhánh cho gói tùy chỉnh nên rơi nhầm vào giao diện `Rank Boost` (hiện lộ trình Sắt IV → Cao Thủ, bắt nhập mật khẩu, và lỗi SEO `"custom"`).
- **Thay đổi:**
  - `src/lib/service-slug.ts` & `src/lib/games.ts` & `src/app/(dashboard)/booster/services/components/servicesTypes.ts`: Thêm cơ chế tự sinh `slug` tiếng Việt không dấu (`keo-rank`, `slot-cam-acc`, `slot-cung`, `top-tuong`...), `serviceCode` duy nhất theo game (`LOL_KEO_RANK`, `AOV_SLOT_CUNG`...), và `CustomServiceConfig` (`playMode: 'DUO_INGAME' | 'ACCOUNT_SHARE'`, `unitKind: 'MATCH' | 'HOUR' | 'CUSTOM'`, giới hạn tối đa `24` giờ, `requireChampionSelect`, `allowDiscordOptional`, `allowSchedule`).
  - Bổ sung bộ mẫu dịch vụ chuẩn mới: `keo-rank` (LMHT) và `slot-cam-acc`, `slot-cung`, `top-tuong` (Liên Quân Mobile) ở cả `src/lib/games.ts` và `backend/src/modules/boosters/services/booster-marketplace.service.ts`.
  - `backend/src/modules/boosters/services/booster-workspace.service.ts`: Cập nhật deduplication theo `${sGame}::SLUG::${sSlug}` để không gộp nhầm/làm mất các gói tùy chỉnh khác tên.
  - `src/app/(dashboard)/booster/services/`: Nâng cấp `ServiceUpsertModal.tsx`, `ServiceCardItem.tsx` và `page.tsx` để Booster xem trước mã/URL, chọn đơn vị Trận / Giờ (max 24h) / Trọn gói, và cấu hình chế độ Chơi cùng (không cần mật khẩu) vs Cầm acc.
  - `src/app/services/[game]/page.tsx`, `CustomServiceSection.tsx`, `src/app/services/[game]/[service]/page.tsx`, `OrderSummarySidebar.tsx`, `layout.tsx`, `ServiceSeoGuideAndFaq.tsx`: Hiển thị từng gói tùy chỉnh thành thẻ & URL riêng biệt, giao diện đặt đơn theo Trận / Giờ (1–24h), ẩn mật khẩu & Duo/Livestream khi `playMode === 'DUO_INGAME'`, hỗ trợ chọn Tướng bắt buộc cho `top-tuong`, và sửa lỗi SEO/FAQ chữ `"custom"`.
- **Kiểm thử:** `npx tsc --noEmit` (Frontend 0 lỗi), `npx --prefix backend tsc --noEmit && npm --prefix backend run build` (Backend 0 lỗi), `node --test src/lib/__tests__/service-slug.test.ts` (4/4 PASS).
