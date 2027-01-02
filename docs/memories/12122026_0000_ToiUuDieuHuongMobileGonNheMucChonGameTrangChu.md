36. 2026-12-12 — Tối Ưu Điều Hướng Mobile (`/services`), Gọn Nhẹ Mục Chọn Game Trang Chủ & Hiệu Năng 60fps Trang `/services`

- **09:45 – 09:53 (GMT+7) — Điều Hướng Mobile, Trang Chủ & Tối Ưu GPU 60fps `/services`:**
  - **Mobile Navigation (`src/components/Navbar.tsx`):**
    - Bổ sung nút pill **`Dịch vụ`** (`/services`) ngay trên thanh Mobile Top Header để người dùng truy cập danh mục game 1 chạm từ mọi trang mà không cần mở Drawer.
    - Bổ sung đầy đủ các liên kết khám phá chung (**`Dịch vụ`**, **`Booster`**, **`Tin tức`**) vào Mobile Drawer cho cả tài khoản đã đăng nhập (trước đây bị thiếu hẳn nhóm này) và trỏ nút **`Thuê Ngay`** về `/services`.
    - Sửa lỗi huy hiệu VIP bị cắt mép phải cạnh username trong Mobile Drawer (`min-w-0 flex-1`, `truncate`, `shrink-0`).
  - **Trang Chủ (`src/components/home/EsportsGamesGrid.tsx`):**
    - Rút gọn mục _"Chọn Tựa Game Của Bạn"_ còn **6 tựa game nổi bật** theo lưới `grid-cols-2 lg:grid-cols-3` (Mobile chỉ còn 3 hàng gọn nhẹ thay vì sổ 8–18 thẻ dọc gây lag), bỏ `backdrop-blur-md` trên section & bỏ `motion.div` từng card.
    - Thay nút mở rộng 18 game tại chỗ bằng CTA chính **`Xem tất cả 18 tựa game & Dịch vụ →`** dẫn thẳng sang `/services`.
  - **Hiệu Năng 60fps & UI `/services` (`src/components/services/GameCard.tsx`, `src/app/services/page.tsx`, `src/components/services/ServicesHero.tsx`):**
    - Chuyển ảnh nền thẻ game từ raw `<img>` sang Next.js `<Image fill sizes="..." quality={75} />` để tự động nén WebP/AVIF theo kích thước màn hình, bổ sung `[content-visibility:auto]` và bỏ toàn bộ `backdrop-blur-md` trên badge (loại bỏ hàng chục lớp compositing GPU khi cuộn).
    - Thay 2 khối `fixed blur-[140px]/blur-[150px]` + `mix-blend-overlay` gây lag cuộn Mobile trên `/services` bằng `radial-gradient` CSS nhẹ, chuyển lưới Mobile sang `grid-cols-2 lg:grid-cols-4`, bổ sung `<EsportsFooter />`.
    - Cập nhật ô tìm kiếm `ServicesHero` lên `text-base sm:text-sm` + `id`/`name` (chống iOS Safari tự zoom) và thêm hiệu ứng fade mép phải cho thanh lọc danh mục cuộn ngang trên Mobile.
  - **Kiểm thử:** `npx tsc --noEmit` đạt **0 lỗi**.

- **11:28 (GMT+7) — Checklist Dự Phòng Chuyển Đổi Domain (`leorank.site` → `leorankgg.vn`):**
  - **8 Dịch vụ & Hạ tầng bên ngoài:**
    1. **DNS / Cloudflare:** Trỏ `@` & `www` về Frontend (Vercel/VPS), trỏ subdomain API (`api.leorankgg.vn` / `apil-lr.leorankgg.vn`) về Backend + SSL; giữ `leorank.site` bật **Redirect 301** sang `https://www.leorankgg.vn` tối thiểu 6–12 tháng (giữ SEO, link cũ & Auto-Updater Desktop).
    2. **Vercel:** Add domain mới, chọn Canonical Primary, cập nhật `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_SOCKET_URL`.
    3. **Backend NestJS (VPS/Coolify/Render):** Gắn domain API + SSL; cập nhật `FRONTEND_URL`, `PUBLIC_WEB_URL`, `API_URL`, `CORS_ORIGINS`, `EMAIL_FROM`.
    4. **SePay (Quan trọng):** Đổi Webhook URL nạp tiền tự động sang domain mới.
    5. **Discord Developer Portal:** Thêm OAuth2 Redirect URI `https://www.leorankgg.vn/api/auth/discord/callback`.
    6. **Google Cloud Console:** Thêm Authorized JS Origins (`https://www.leorankgg.vn`, `https://leorankgg.vn`) & Redirect URI (`/api/auth/google/callback`).
    7. **Email Service (Resend/SMTP):** Verify lại bản ghi DNS (SPF, DKIM, DMARC) cho `leorankgg.vn` (`noreply@leorankgg.vn`, `support@leorankgg.vn`).
    8. **Google Search Console:** Thêm property mới, xác minh, submit `sitemap.xml` và dùng **Change of Address** từ `leorank.site` → `leorankgg.vn`.
  - **4 Nhóm file cần đổi trong Codebase:**
    - **Frontend Next.js:** `next.config.ts`, `src/middleware.ts`, `src/lib/api.ts`, `src/lib/socket.ts`, `src/app/layout.tsx`, `src/app/sitemap.ts`, `src/app/robots.ts`, `src/app/download/page.tsx`, `src/app/install.sh/route.ts`, `src/app/download/updater/[target]/[arch]/[current_version]/route.ts`, `src/app/contact/page.tsx`, `src/app/terms/page.tsx`, `src/app/banned/page.tsx`.
    - **Backend NestJS:** `backend/src/main.ts` (`CORS_ORIGINS`, `.endsWith('.leorank.site')`), `backend/src/modules/auth/auth.controller.ts` (`clearCookie` domain `.leorank.site`, Google callback), `discord-auth.controller.ts`, `desktop.service.ts`, `mail.service.ts`, `discord.service.ts`, `order-lifecycle.service.ts`, `public-config.service.ts`, `admin-analytics.service.ts`.
    - **App Desktop (`leoranksoft`):** `src-tauri/src/security/mod.rs` (`ALLOWED_EXTERNAL_HOSTS`), `src-tauri/tauri.conf.json` (CSP & Updater endpoint) → build release mới.
    - **App Mobile (`leorankmobile`):** `app.json` (`siteUrl`), `src/core/config/env.ts` → build/OTA update mới.
  - **Quy trình Zero-Downtime:** Chạy song song 2 domain trong CORS/OAuth → test xong Login, SePay, Discord Coaching trên `leorankgg.vn` → bật Redirect 301 ở `leorank.site` → phát hành bản cập nhật App Desktop/Mobile.

- **12:00 (GMT+7) — Nâng Cấp Tin Nhắn Discord DM Lịch Coaching Sang Rich Embed + Bullet Highlight + Nút Bấm 1 Chạm:**
  - **Backend (`backend/src/common/discord.service.ts`):** Tạo helper dùng chung `sendCoachingScheduleDm` gửi Discord Rich Embed phân tách rõ từng dòng bullet highlight (`• Tựa game`, `• Thời gian` nổi bật `GMT+7`, `• Ngày`, `• Thời lượng`) kèm Action Row Link Buttons (`Vào phòng Voice Discord`, `Xem đơn #...`), loại bỏ hoàn toàn thẻ OG Preview khổng lồ gây rối màn hình điện thoại.
  - **Đồng bộ toàn bộ 4 điểm gửi DM Coaching:** `order-matches.service.ts` (chốt lịch & đổi lịch), `cron.service.ts` (nhắc lịch T-10p & T-0), `order-lifecycle.service.ts` (bắt đầu buổi học & mở phòng học bù).
  - **Kiểm thử:** `npm --prefix backend run build` đạt **0 lỗi**.

- **14:15 – 14:29 (GMT+7) — Audit & Chuẩn Hóa Responsive Đa Thiết Bị (`360px`–`1440px+`) Toàn Bộ 6 Cụm Trang (`/services`, `/services/*`, `/wallet`, `/orders`, `/orders/*`, `/b/*` — 59 files):**
  - **Đợt 1 — Hồ sơ Booster công khai `/b/*` (10 files):** Sửa cột hẹp MacBook `lg:col-span-5` trong `BoosterRankShowcase` (`lg:grid-cols-1 xl:grid-cols-2`), `BoosterSpecialtyCard` (pill `flex-wrap`), `BoosterGameSelectorModal` (`max-w-[88%] xl:max-w-[78%]`); đưa `HireBoosterModal` vào `createPortal` + `100dvh`; sửa `ShareProfileButton` iOS zoom (`text-base sm:text-sm`) + `100dvh`; giảm padding lồng trên `360px`, bỏ dấu `•` mồ côi, khóa `lg:sticky` chỉ cho màn cao (`min-height: 950px`), chuẩn hóa `BoosterProfileHeaderActions`, `BoosterReviewList`, `RelatedBoosters`.
  - **Đợt 2 — `/wallet`, `/orders`, `/orders/*` (21 files):** Giảm padding lồng `<main>` (`px-3 py-4 sm:p-6 lg:p-8`) & các card chi tiết; chuẩn hóa `100dvh` flex-scroll clamping cho 11 modal (`DepositModal`, Withdraw Modal, `EditAccountModal`, `CancelOrderModal`, `SettlementModal`, `OrderDisputeBanner`, `EditOptionsModal`, `BatchMatchModal`, `MatchFormModal`, `MatchDetailModal`, `RatingModal`, `ReportRankMismatchModal`); sửa tràn ngang `OrderSettlementBanner`, 2 ô date `/orders`, `OrderBoosterCard` servers; sửa toàn bộ input `< 16px` chống iOS Safari auto-zoom; thêm `whitespace-nowrap shrink-0` cho giá `đ` & badge; thay emoji `💡`/`⭐` sang `lucide-react`.
  - **Đợt 3 — `/services` & `/services/*` (28 files):** Sửa lưới 5 Lane (`grid-cols-3 sm:grid-cols-5`) trong `AddonsAndRolesSection`, lưới Rank/Division trong `RankSelectModal`, gỡ card lồng đôi `PlacementsBoostSection`, giới hạn tooltip `LpGainSection`; chuẩn hóa `100dvh` + `overscroll-contain` cho 8 modal/dropdown (gồm `BoosterHireModal` Portal, `SearchHistoryDropdown`, `SmartSearchHistoryDropdown`); sửa input `< 16px` (`text-base sm:text-sm`); chuẩn hóa `OrderSummarySidebar` non-coaching + `whitespace-nowrap shrink-0` cho giá `đ` & nhãn ngắn `< sm`; gỡ dấu `•` mồ côi & thay emoji `⭐`/`👉`.
  - **Kiểm thử:** `npx tsc --noEmit` toàn dự án Frontend đạt **0 lỗi**.

- **15:07 (GMT+7) — Nghiệm Thu Live `/browser` 3 Màn Hình (`360×800`, `390×844`, `1280×720`) & Tinh Chỉnh Khoảng Thở Navbar `360px`:**
  - Nghiệm thu trực tiếp trên `https://www.leorank.site` cho cả 6 cụm trang (`/services`, `/services/lol`, `/services/lol/rank-boost`, `/wallet`, `/orders`, `/orders/BK-39RARC`, `/b/booster_pro`): `0` lỗi tràn ngang, `0` chữ `đ` rớt dòng, `0` modal bị cắt, `0` lỗi Console.
  - Sửa điểm minor cuối cùng tại `src/components/Navbar.tsx`: thu gọn padding/spacing trên `< sm` (`px-3 sm:px-6`, logo `h-8 w-8 text-base`, nút `Dịch vụ` `px-2 text-[11px]`, avatar `h-7 w-7`, `gap-1`) tạo dư ~40px khoảng thở trên màn `360px` (Galaxy A55 / iPhone SE).

- **15:17 – 15:26 (GMT+7) — Audit & Nâng Cấp UI/UX Đa Thiết Bị (`360px`–`1440px+`) Cho 5 Cụm Trang `/blogs`, `/blogs/*`, `/download`, `/vip`, `/boosters/apply` (14 files):**
  - **`/blogs` & `/blogs/*` (8 files):** Thay nền `fixed blur-[140px]`/`blur-[150px]` bằng `radial-gradient` mượt 60fps; đổi `overflow-x-hidden` → `overflow-x-clip` tại `BlogDetailClient.tsx` để khôi phục `lg:sticky` sidebar; thêm cuộn ngang an toàn cho `<table>`/`<pre>`/`<iframe>` trong prose; clamp `100dvh` cho dropdown tìm kiếm `BlogsHero`; sửa iOS zoom (`text-base sm:text-sm`) trên ô tìm kiếm & comment; hiện nút thao tác trên thiết bị cảm ứng; gỡ dấu `•`/`·` mồ côi; nâng touch target `SocialShare` lên `40×40px`; bổ sung `<EsportsFooter />`.
  - **`/download` (3 files):** Sửa tràn ngang lệnh `curl`/`xattr` trên `360px` (`min-w-0 flex-1 truncate`), giảm padding lồng, chuẩn hóa `ReleaseHistorySection` & `MobileAppStoreBadges`, thay mũi tên Unicode `➔` bằng `lucide-react` `<ArrowRight />`, bổ sung `<EsportsFooter />`.
  - **`/vip` & `/boosters/apply` (3 files):**
    - `/vip`: Thêm bảng so sánh dạng thẻ xếp dọc cho Mobile (`md:hidden`) + bảng Desktop (`hidden md:block`); đưa VIP Subscribe Modal vào `createPortal` + phím `ESC` + `100dvh` + `safe-area`; đổi `scale-[1.02]` → `lg:scale-[1.02]` & `lg:grid-cols-3` chống tràn `360px`/`768px`; thay emoji `👑` bằng `<Crown />`; cập nhật copy đa tựa game.
    - `/boosters/apply` & `BankSelectModal`: Sửa toàn bộ 13 input/select sang `text-base sm:text-sm` chống iOS auto-zoom; giảm padding lồng & co khung QR `w-48 sm:w-64` chống tràn `40px` trên `360px`; đồng bộ tọa độ cảm ứng `SignatureCanvas` qua `ResizeObserver` + `touch-none`; nâng cấp Stepper bar `360px`; chuẩn hóa `100dvh` cho PDF Preview Modal, Resign Modal & `BankSelectModal`; ẩn `blur-[140px]` trên mobile cho 60fps.
  - **Kiểm thử:** `npx tsc --noEmit` đạt **0 lỗi**.

- **15:44 (GMT+7) — Xác Minh Tên Miền Discord Chính Chủ (`.well-known/discord`) & Cập Nhật Link Discord Admin (`_haruharuki`):**
  - Tạo file `public/.well-known/discord` chứa mã xác minh `dh=3e03ae9047180ed99baaf48b5b667cc43d306942` để xác thực kết nối tên miền `leorank.site` tích xanh trên hồ sơ Discord cá nhân của Admin.
  - Thay toàn bộ link `discord.gg/leorank` chưa hoạt động sang link hồ sơ Discord Admin thật `https://discord.com/users/733077895190413383` tại `src/app/boosters/apply/page.tsx`, `src/app/contact/page.tsx` và `src/app/banned/page.tsx`.

- **16:48 – 16:52 (GMT+7) — Khóa Above-The-Fold Full-Viewport (`100dvh`) & Co Giãn Đa Màn Hình Cho Hero Trang Chủ (`HeroSection.tsx`, `globals.css`, `page.tsx`):**
  - Thêm `.hero-full-viewport` trong `src/app/globals.css` với chuỗi fallback tường minh `min-height: 100vh; min-height: 100svh; min-height: 100dvh;` (tránh xung đột thứ tự utility Tailwind v4 và tương thích hoàn toàn Windows, macOS, iOS Safari, Android).
  - Nâng cấp `src/components/home/HeroSection.tsx` sử dụng công thức co giãn linh hoạt theo cả chiều rộng lẫn chiều cao khung nhìn (`clamp(..., min(vw, vh), ...)`, `pt-[calc(5rem+clamp(...))]`, `pb-[calc(...+env(safe-area-inset-bottom))]`, `whitespace-nowrap` cho CTA/tags) giúp toàn bộ khối Hero vừa trọn 1 màn hình đầu tiên trên mọi kích thước (360×680, 390×844, 768×1024, laptop Windows 125%/150% DPI scaling `1280×585`, MacBook 13"/14", Full HD 1080p, 2K/4K), tuyệt đối không bị lộ phần "Chọn Tựa Game Của Bạn" bên dưới khi chưa cuộn và không bị tràn/cắt chữ trên màn hình thấp.
  - Chuyển wrapper `src/app/page.tsx` từ `overflow-x-hidden` sang `overflow-x-clip` để cuộn mượt hơn trên iOS Safari và không cản trở `sticky`.

- **16:58 (GMT+7) — Cuộn Mượt (`< 1s`) Khi Bấm "Tính Giá & Đặt Cày Ngay" (`HeroSection.tsx`):**
  - Gắn `smoothScrollToElement('calculator-section', { maxDurationMs: 720, offsetPx: 64 })` từ `@/lib/smoothScroll` (`requestAnimationFrame` + `easeInOutCubic`, tự hiệu chỉnh vị trí đích từng frame & hủy ngay khi người dùng cuộn/chạm) cho nút CTA `#calculator-section` trong `HeroSection.tsx`.

- **17:15 – 17:19 (GMT+7) — Chuyển Đổi Domain Chính Thức `leorank.site` → `www.leorankgg.vn` & `api.leorankgg.vn` (Zero-Downtime Dual-Domain — 65 files):**
  - **Frontend Next.js (28 files):** Cập nhật `next.config.ts`, `middleware.ts`, `api.ts`, `socket.ts`, `ApiInterceptor.tsx`, SEO (`layout.tsx`, `sitemap.ts`, `robots.ts`), `download`, `install.sh`, `updater`, `contact`, `terms`, `banned`, `EsportsFooter`, `CoachingOrderView`, `ShareProfileButton`, các trang Admin; giữ clear cookie song song `.leorankgg.vn` + `.leorank.site` tại `login`/`register`/`verify-otp`.
  - **Backend NestJS (15 files):** Mở rộng CORS song song `.leorankgg.vn` + `.leorank.site` tại `main.ts` & `chat.gateway.ts`; clear cookie song song tại `auth.controller.ts`; chuẩn hóa canonical `https://www.leorankgg.vn` tại `discord-auth.controller.ts`; cập nhật toàn bộ link/email sang `www.leorankgg.vn`, `api.leorankgg.vn`, `noreply@leorankgg.vn` tại `mail.service.ts`, `discord.service.ts`, `ics.util.ts`, `order-lifecycle.service.ts`, `order-matches.service.ts`, `cron.service.ts`, `desktop.service.ts`, `webhooks.service.ts`, `public-config.service.ts`, `admin-analytics.service.ts`, `admin-cms.service.ts`.
  - **Desktop App (`leoranksoft`, 13 files) & Mobile App (`leorankmobile`, 9 files):** Cập nhật API/Website/Updater URL sang `https://www.leorankgg.vn`, giữ dual-domain trong `ALLOWED_EXTERNAL_HOSTS`, `capabilities/default.json` và CSP `img-src`; cập nhật `app.json`, `env.ts` và toàn bộ test suites.
  - **Kiểm thử:** Frontend `npx tsc --noEmit` **0 lỗi**, Backend `nest build` **0 lỗi**, `leorankmobile` test **18/18 PASS**, `leoranksoft/frontend` test **4/4 PASS**.

- **17:36 (GMT+7) — Sửa Nhãn Cọc Escrow Hardcode `(40%)` Trong Thông Báo Discord Admin (`discord.service.ts`):**
  - Tính động `depositPct = Math.round((depositAmount / totalAmount) * 100)` trong `DiscordService.notifyNewOrder` thay vì hardcode `Cọc Escrow (40%)`; tự đổi tiêu đề & nhãn sang `Đã thanh toán (100%)` với gói trả đủ 100%, và đổi nhãn `Coach phụ trách` cho đơn Coaching.

- **17:40 (GMT+7) — Rà Soát Sạch Toàn Bộ `.github/workflows` & 3 Project (`backend`, `leorankmobile`, `leoranksoft`):**
  - Cập nhật link tải chính thức sang `https://www.leorankgg.vn/download` trong `.github/workflows/desktop-release.yml`, cập nhật `backend/scripts/prepare-production-launch.ts` và `backend/scripts/verify-event-accounting.ts`.
  - Xác nhận `leorankmobile` (0 tham chiếu cũ), `leoranksoft` và `backend/src` chỉ giữ duy nhất các dòng dual-domain tương thích ngược có chủ đích.

- **17:56 (GMT+7) — Nâng Cấp Toàn Diện SEO `robots.ts` & `sitemap.ts` Cho `www.leorankgg.vn`:**
  - `src/app/robots.ts`: Chặn toàn bộ trang private/auth (`/orders/`, `/wallet/`, `/profile/`, `/booster/`, `/checkout/`, `/notifications/`, `/favorites/`, `/loyalty/`, `/login`, `/register`, `/banned`, `/maintenance`) để bảo toàn crawl budget & tránh cảnh báo redirect trong Google Search Console; thêm `host: baseUrl`.
  - `src/app/sitemap.ts`: Tự động sinh URL cho toàn bộ 18 trang danh mục game (`/services/[game]`) + dịch vụ chi tiết từ `GAMES_CATALOG`, bổ sung `/download`, `/contact`, `/terms`, `/privacy`, bỏ `/loyalty` (private), và fetch song song (`Promise.allSettled` + timeout 4s) toàn bộ bài viết `/blogs/[slug]` & hồ sơ Booster `/b/[username]`.

- **18:26 – 18:33 (GMT+7) — Xây Dựng Module Admin Video Studio & Auto-Post Đa Kênh (`/admin/marketing`):**
  - **Backend (`backend/src/database/schemas/SocialPost.ts`, `backend/src/modules/marketing/`):**
    - Tạo schema `SocialPost` (lưu chiến dịch, caption, mediaUrl Cloudinary, danh sách nền tảng, trạng thái, lịch hẹn `scheduledAt`, log kết quả từng nền tảng).
    - Xây dựng `MarketingService` & `MarketingController` (RBAC `@Roles(UserRole.ADMIN)`): mã hóa AES-256 toàn bộ token mạng xã hội trong `SystemSetting` (không bao giờ trả raw token về client), upload video/ảnh tới 80MB lên Cloudinary (`leorank/marketing`), tích hợp API thật cho **Facebook Page (Graph API v21.0)**, **Instagram Reels (Container + Poll + Publish)**, **X / Twitter (OAuth 1.0a + X API v2)**, và **TikTok Content Posting API v2 (Inbox Draft `PULL_FROM_URL`)**.
    - Gắn Cron tự động chạy mỗi phút (`@Cron(CronExpression.EVERY_MINUTE)`) với khóa atomic chống double-post để tự động đăng các bài `SCHEDULED` đến giờ.
  - **Frontend (`src/app/(dashboard)/admin/marketing/`, `Sidebar.tsx`, `layout.tsx`, `Navbar.tsx`):**
    - Thêm mục **`Video Studio & Auto-Post`** vào nhóm _Marketing & Sự Kiện_ trên Sidebar & Mobile Drawer Admin.
    - Dựng 3 tab đầy đủ: (1) **Video Studio 9:16 (`1080×1920`, 35s)** chạy Canvas + Web Audio API ngay trên trình duyệt Admin, hỗ trợ đổi template kịch bản, thay ảnh 5 cảnh, nạp giọng đọc MP3/WAV, tải `.mp4` hoặc **Xuất .MP4 & Chuyển thẳng sang Lịch đăng** qua Cloudinary; (2) **Lịch Đăng Bài** kèm gói Hashtag SEO, bộ lọc trạng thái, thử lại kênh lỗi & Custom Confirm Modal; (3) **Kết Nối Kênh** cho Facebook, Instagram, X, TikTok.
  - **Kiểm thử:** Frontend `npx tsc --noEmit` **0 lỗi**, Backend `nest build` **0 lỗi**.

- **19:49 (GMT+7) — Nâng Cấp X (Twitter) Sang Chuẩn Mới OAuth 2.0 + Tự Động Refresh Token (`marketing.service.ts`, `SocialChannelsTab.tsx`):**
  - Hỗ trợ nhập trực tiếp `Client ID`, `Client Secret`, `OAuth 2.0 Access Token`, `OAuth 2.0 Refresh Token` (tương thích 100% thay đổi mới của X từ 01/12/2026); tự động gọi `POST /2/oauth2/token` gia hạn & lưu mã hóa AES-256 khi token hết hạn 401.

- **19:51 (GMT+7) — Bổ Sung Nút "Kiểm Tra Kết Nối" Cho Cả 4 Nền Tảng Trên `/admin/marketing`:**
  - Thêm endpoint `POST /api/admin/marketing/channels/:platform/test` trong `MarketingController` & `MarketingService` gọi trực tiếp API xác thực thật của từng nền tảng (Facebook Page `GET /{pageId}`, Instagram `GET /{igUserId}`, X `GET /2/users/me` có auto-refresh, TikTok `creator_info/query`) mà không đăng bài rác.
  - Gắn nút **`Kiểm tra kết nối`** kèm hộp kết quả xanh/đỏ trực quan ngay dưới từng thẻ nền tảng trong `SocialChannelsTab.tsx`.

- **20:03 (GMT+7) — Bổ Sung Nền Tảng Threads (Meta Threads API v1.0) Vào `/admin/marketing`:**
  - Mở rộng `SocialPlatform` thêm `'THREADS'` (đủ 5 nền tảng: Facebook, Instagram, Threads, X, TikTok).
  - Tích hợp thật Meta Threads API v1.0 (`POST /v1.0/{userId}/threads` hỗ trợ cả `VIDEO`, `IMAGE`, `TEXT` → poll `FINISHED` cho video → `threads_publish`) và nút **Kiểm tra kết nối** (`GET /v1.0/me`) trong `marketing.service.ts` & `SocialChannelsTab.tsx`.

- **21:33 – 21:38 (GMT+7) — Nâng Cấp `/admin/marketing` Lên Kiến Trúc Multi-Account (Không Giới Hạn Fanpage/Tài Khoản) + Đồng Bộ Fanpage FB 1 Chạm + Rải Lịch Chống Spam:**
  - **Backend (`SocialAccount.ts`, `SocialPost.ts`, `marketing.service.ts`, `marketing.controller.ts`):**
    - Tạo collection `SocialAccount` lưu không giới hạn tài khoản/Fanpage (mã hóa AES-256 riêng từng tài khoản, phân nhóm `groupTag`, lưu lịch sử kiểm tra kết nối).
    - Thêm API `POST /api/admin/marketing/accounts/sync-facebook`: nhận 1 Facebook User Access Token → tự động gọi `GET /me/accounts` kéo toàn bộ Fanpage + tài khoản Instagram Business gắn kèm vào DB chỉ trong 1 chạm.
    - Mở rộng `SocialPost` hỗ trợ `targetAccountIds` & `staggerMinutes` (chống bóp tương tác: khi chọn nhiều tài khoản với `staggerMinutes > 0`, tự tách lịch rải cách nhau 5/10/15 phút giữa các Fanpage/nick).
  - **Frontend (`SocialChannelsTab.tsx`, `SocialSchedulerTab.tsx`, `page.tsx`):**
    - Tab Kết Nối Kênh mới: khung **Kéo Hàng Loạt Fanpage FB & Instagram**, Form thêm không giới hạn nick TikTok/X/Threads/FB/IG, danh sách thẻ tài khoản lọc theo nền tảng kèm nút **Kiểm tra kết nối** & **Xóa** riêng từng nick.
    - Tab Lịch Đăng Bài mới: chọn trực tiếp nhiều Fanpage/tài khoản đích + nút **Chọn tất cả** + tùy chọn **Rải lịch chống bóp tương tác (0/5/10/15 phút)**.
  - **Kiểm thử:** Frontend `npx tsc --noEmit` (**0 lỗi**), Backend `nest build` (**0 lỗi**).

- **21:51 – 21:58 (GMT+7) — Audit `/browser` & Sửa Triệt Để UI/UX + Giữ Trạng Thái Tab Khi Reload Cho `/admin/marketing`:**
  - **Giữ trạng thái Tab (`page.tsx`):** Đồng bộ `activeTab` vào URL query `?tab=studio|scheduler|channels` + `sessionStorage` (bọc `<Suspense>`) để F5 reload hoặc Back/Forward luôn giữ đúng tab đang chọn.
  - **Sửa P0/P1/P2 từ audit live (`360×800`, `390×844`, `1280×720`, `1440×900`):**
    - Sửa tràn ngang `1280×720` ở Tab 2 (`min-w-0` trên cả 2 cột grid + `overflow-x-clip` + `flex-wrap` filter pills).
    - Chặn lỗi Chrome Autofill nền trắng chói đè lên ô `Handle` / `Client Secret` bằng đầy đủ `id`/`name` + `autoComplete="off"` / `autoComplete="new-password"` + `data-lpignore="true"`.
    - Chuyển thanh 3 tab trên Mobile sang lưới 3 cột gọn (`Studio`, `Lịch`, `Kênh`) để thấy đủ cả 3 tab trên `360px` không bị giấu tab 3 hay cắt glow.
    - `VideoStudioTab.tsx`: bỏ bẫy cuộn nội bộ trên Mobile, đổi Voice-Over sang `<textarea rows={2}>`, co preview trên `1280×720`, căn đều chiều cao 2 thẻ template.
    - `SocialSchedulerTab.tsx` & `SocialChannelsTab.tsx`: thêm `[color-scheme:dark]` hiện rõ icon lịch, sửa nhãn rớt chữ trên `360px`, `items-stretch h-full` cân bằng chiều cao 2 thẻ trên Desktop, `sm:grid-cols-2 2xl:grid-cols-3` chống bóp cột ở `1280px`, `flex-wrap` hiện đủ 5 filter nền tảng.
  - **Kiểm thử:** `npx tsc --noEmit` đạt **0 lỗi**.

- **23:25 (GMT+7) — Thay Thế Toàn Bộ `<select>` Native Thô Cứng Bằng Nút Pill Dark Gaming Trên `/admin/marketing`:**
  - Chuyển bộ chọn **Phân loại kênh theo game** (`Chung`, `LMHT`, `VALORANT`, `Liên Quân`, `TFT`) trong `SocialChannelsTab.tsx` và bộ chọn **Rải lịch chống spam** (`Cùng lúc`, `Cách 5p/10p/15p`) trong `SocialSchedulerTab.tsx` từ `<select>` native sang dãy nút Pill Dark Gaming 1 chạm, đồng thời bổ sung nút chọn nhanh theo Nhóm Game (`+LMHT`, `+VALORANT`...) trong Lịch Đăng Bài.

- **23:38 (GMT+7) — Bộ Chọn Đa Tựa Game Đọc Động 100% + Kho 8 Mẫu Kịch Bản & AI/Smart Generator (`/admin/marketing`):**
  - **Đọc động toàn bộ tựa game (`GameGroupPicker.tsx`, `SocialChannelsTab.tsx`):** Bỏ hoàn toàn danh sách 4 game hardcode; tạo component `GameGroupPicker` đọc động 100% danh sách toàn bộ tựa game đang hoạt động từ `getStoredGamesCatalog()` (18+ game + đồng bộ `games-catalog-updated`), tích hợp tìm kiếm nhanh không gây iOS zoom (`text-base sm:text-xs`), hỗ trợ nhãn tùy chỉnh và đóng bằng `ESC` / click ngoài.
  - **Backend AI & Smart Content Generator (`backend/src/modules/marketing/marketing.controller.ts`, `marketing.service.ts`):** Bổ sung endpoint `POST /admin/marketing/generate-script` (Admin RBAC) — tự gọi **Gemini 2.5 Flash** khi cấu hình `GEMINI_API_KEY` trên Render, hoặc fallback tức thì sang **Smart Generator đa tựa game** xáo trộn Hook/Nội dung/CTA/Hashtag theo đúng tựa game & mục tiêu chiến dịch (`BRAND`, `RANK_BOOST`, `COACHING`, `VIP_PROMO`, `RECRUIT_BOOSTER`, `TRENDING`), tuyệt đối không bịa số liệu giả và không dùng emoji.
  - **Mở rộng Video Studio (`types.ts`, `VideoStudioTab.tsx`):** Nâng cấp kho mẫu nhanh từ 2 → **8 mẫu kịch bản 35s**; tích hợp khung **Tự Sinh Kịch Bản 5 Cảnh + Caption & Hashtag** dùng `GameGroupPicker` động, tự đồng bộ banner game sang Cảnh 1, cho phép sửa/sao chép Caption hoặc gửi thẳng sang Tab Lịch Đăng Bài (`onSendToScheduler`).
  - **Kiểm thử:** Frontend `npx tsc --noEmit` đạt **0 lỗi**, Backend `npm --prefix backend run build` (`nest build`) đạt **0 lỗi**.

- **23:47 (GMT+7) — Tách Biệt Triệt Để Development / Staging / Production (Bảo vệ dữ liệu Khách hàng & Booster):**
  - **Phát hiện rủi ro P0:** `backend/.env` máy local để `NODE_ENV=development` nhưng `MONGODB_URI` trỏ thẳng DB Production `caythuelol` + Discord Webhook thật + Resend thật + 10 Cron Job → chạy `start:dev` sẽ ghi vào dữ liệu thật và chạy Cron trùng với Render (tự hoàn tiền/hoàn thành đơn/đăng bài MXH 2 lần).
  - **`backend/src/config/environment-guard.ts` (mới):** Biến `APP_ENV` (`production|staging|development`); `assertSafeEnvironment()` gọi đầu `bootstrap()` trong `main.ts` — chặn khởi động nếu Dev/Staging trỏ DB không có hậu tố `_staging|_dev|_test|_local`, hoặc Production trỏ DB Staging; log banner môi trường + URI đã che mật khẩu. Chỉ cưỡng chế khi `APP_ENV` khai báo tường minh → Render hiện tại không bị ảnh hưởng.
  - **`app.module.ts`:** `ENABLE_CRON=false` → không đăng ký `ScheduleModule` (tắt toàn bộ Cron trên máy Dev).
  - **`mail.service.ts`:** Khi `APP_ENV=staging|development` mọi email chuyển về `MAIL_DEV_REDIRECT_TO` (tiêu đề gắn `[DEVELOPMENT → email gốc]`), để trống thì chỉ ghi log.
  - **File môi trường (gitignored):** Sao lưu cấu hình cũ sang `backend/.env.production.local`; viết lại `backend/.env` = Development (DB `caythuelol_staging`, localhost, JWT riêng, Cron tắt, Discord Webhook trống, `GEMINI_API_KEY=` chờ điền); tạo `.env.development.local` cho Frontend trỏ `http://localhost:4000`. Thêm `backend/.env.example` (không bí mật) + `!.env.example` trong `.gitignore`.
  - **Kiểm thử:** `nest build` 0 lỗi; chạy thử 5 kịch bản guard (Dev→DB prod: CHẶN, Dev→staging: OK, Prod→staging: CHẶN, Prod→prod: OK, không APP_ENV: bỏ qua + không sandbox email) đều đúng.
