# LEORANK GG — SEO Implementation Backlog (P0 / P1 / P2)

**Website:** https://www.leorankgg.vn/ (non-www `https://leorankgg.vn/` redirect HTTP `308` ➔ `https://www.leorankgg.vn/`)  
**Ngày lập & Baseline Crawl:** 20/12/2026 (GMT+7)  
**Nguồn dữ liệu đo kiểm:** Crawl trực tiếp 74/74 URL trong `https://www.leorankgg.vn/sitemap.xml` (lưu tại [url-inventory.csv](file:///Users/peggy2402/Projects/caythuelol/seo/url-inventory.csv)) + kiểm tra mã nguồn Next.js App Router (`src/app/`).  
**Stack hiện tại:** Next.js 15 App Router + NestJS Backend; metadata SSR qua `layout.tsx` / `generateMetadata()`, `robots.ts`, `sitemap.ts`, JSON-LD tại `src/app/layout.tsx` & `ServiceSeoGuideAndFaq.tsx`.

---

## Tóm tắt Baseline (20/12/2026)

| Chỉ số đo kiểm (74 URL trong `sitemap.xml`) | Kết quả thực tế | Ghi chú |
| :--- | :---: | :--- |
| HTTP Status `200 OK` | **74 / 74** | Không có URL lỗi `404` / `5xx` trong sitemap |
| Thiếu thẻ `<link rel="canonical">` (`C(0)`) | **5 URL** | `/`, `/blogs`, `/vip`, `/download`, `/contact` |
| Canonical trỏ sai URL khác | **1 URL** | `/boosters/apply` trỏ về `/boosters` (thừa hưởng từ `boosters/layout.tsx`) |
| Title dài `> 60` ký tự | **33 / 74 URL** | Tập trung ở `/blogs/[slug]` (86–109 ký tự), `/b/[username]` (67–77 ký tự), `/services` (67), `/boosters` (77), `placements` (63–68) |
| Meta Description dài `> 160` ký tự | **7 / 74 URL** | `/services` (233), `/boosters` (166), `/terms` (174), `/services/aov/placements` (165), `/services/lol/placements` (168), v.v. |
| Thiếu thẻ `<h1>` (`H1(0)`) | **1 URL** | `/boosters/apply` |
| Trùng Title giữa Hub & Rank Boost | **4 cặp** *(đã vá trên `dev`)* | `/services/{lol,aov,valorant,tft}` trùng `<title>` với `.../rank-boost` trên `main` (đã sửa ở commit `f4080d3` trên `dev`) |

---

## P0 — Nền tảng kỹ thuật, Canonical & Trang dịch vụ Liên Quân

| ID | Hạng mục | URL / Phạm vi | Bằng chứng thực tế (20/12/2026) | File dự kiến sửa | Tiêu chí nghiệm thu (DoD) | Rủi ro |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **P0-1** | Merge bản vá trùng `<title>` & thiếu tên dịch vụ tiếng Việt | `/services/[game]` & `/services/[game]/[service]` (đặc biệt `/services/aov/rank-boost`, `/services/aov/star-boost`) | Trên `main`, `/services/aov` và `/services/aov/rank-boost` trùng hệt title (`55` ký tự + đuôi `LEORANK GG`); `/services/aov/star-boost` hiển thị `"star boost Liên Quân uy tín"`. Đã sửa ở nhánh `dev` (`f4080d3`). | `src/app/services/[game]/layout.tsx`, `src/app/services/[game]/[service]/layout.tsx` | Merge `dev` ➔ `main`; kiểm tra HTML live mỗi URL có `<title>` duy nhất `<= 60` ký tự, không lặp `| LeoRank | LEORANK GG`. | Thấp (chỉ sửa metadata) |
| **P0-2** | Bổ sung `canonical` cho Trang chủ & các trang tĩnh chính | `/`, `/blogs`, `/vip`, `/download`, `/contact` | Crawl live 20/12/2026 ghi nhận `C(0)` (không có thẻ `<link rel="canonical">`); `/blogs`, `/vip`, `/download`, `/contact` dùng chung title/description mặc định của root. | `src/app/page.tsx` (hoặc `layout.tsx` con cho `/blogs`, `/vip`, `/download`, `/contact`) | Mỗi trang có đúng 1 thẻ `<link rel="canonical">` trỏ tới URL `https://www.leorankgg.vn/...`, title & description riêng đúng intent. | Thấp |
| **P0-3** | Sửa canonical sai & thiếu `H1` của trang đăng ký Booster | `/boosters/apply` | Crawl live ghi nhận `canonical` trỏ về `https://www.leorankgg.vn/boosters` và `H1(0)`. | `src/app/boosters/apply/layout.tsx` (tạo mới), `src/app/boosters/apply/page.tsx` | `canonical` trỏ đúng `/boosters/apply`, có đúng 1 thẻ `<h1>` rõ ràng, title riêng `<= 60` ký tự. | Thấp |
| **P0-4** | Xác minh Google Search Console, GA4 (qua `GTM-NLQN7HBR`) & OpenSEO Vietnam (`2376` / `vi`) | Toàn site (`leorankgg.vn`) | Root `layout.tsx` có GTM `GTM-NLQN7HBR` và thẻ verify GSC, nhưng chưa xác nhận dữ liệu live trong GSC/GA4; OpenSEO trước đó chạy với `locationCode=2840 (US)` nên volume chưa chuẩn VN. | Cấu hình ngoài code (GSC, GTM/GA4, OpenSEO) | Xác nhận GSC đã verify property `https://www.leorankgg.vn/`, submit lại `sitemap.xml`, GA4 nhận pageview & OpenSEO chuyển sang VN (`2376`/`vi`). | Không (cần quyền chủ dự án) |
| **P0-5** | Tối ưu nội dung & FAQ trang Liên Quân (giữ nguyên giá & luồng checkout) | `/services/aov/rank-boost` & `/services/aov` | Đã có `ServiceSeoContent.tsx` & `ServiceSeoGuideAndFaq.tsx` render SSR; cần đối chiếu H1, bảng giá tham khảo, chính sách Escrow/hoàn tiền khớp 100% logic thực tế và liên kết chéo từ `/services/aov`. | `src/app/services/[game]/[service]/page.tsx`, `src/components/seo/ServiceSeoContent.tsx` | 1 `<h1>` chuẩn intent Liên Quân, bảng giá mobile dễ đọc, không sai lệch giá/chính sách so với checkout. | Trung bình (tránh đụng logic tính giá) |

---

## P1 — Sửa các vấn đề Audit hàng loạt (Title / Meta Description / Content mỏng)

| ID | Hạng mục | URL / Phạm vi | Bằng chứng thực tế (20/12/2026) | File dự kiến sửa | Tiêu chí nghiệm thu (DoD) | Rủi ro |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **P1-1** | Rút gọn Title & Meta Description các trang Hub/Service vượt ngưỡng | `/services` (`T:67, D:233`), `/boosters` (`T:77, D:166`), `/terms` (`D:174`), `/privacy` (lặp `LEORANK`), `.../placements` (`T:63-68, D:165-168`), các game phụ (`pubg`, `codm`, `naraka`) | Crawl live ghi nhận vượt chuẩn hiển thị Google (`> 60` ký tự title / `> 160` ký tự description). | `src/app/services/layout.tsx`, `src/app/boosters/layout.tsx`, `src/app/terms/page.tsx`, `src/app/privacy/page.tsx`, `src/app/services/[game]/layout.tsx`, `src/app/services/[game]/[service]/layout.tsx` | Toàn bộ trang dịch vụ & danh mục có Title `<= 60` ký tự (tính cả suffix template) và Description `120–155` ký tự. | Thấp |
| **P1-2** | Rút gọn Title bài Blog (`/blogs/[slug]`) & chuẩn hóa Description | 11+ bài viết trên `/blogs/[slug]` | Crawl live ghi nhận hầu hết bài blog có Title **86–109 ký tự** do template gắn `| LEORANK Blog | LEORANK GG`. | `src/app/blogs/[slug]/page.tsx` (hoặc `layout.tsx`) | Bỏ phần suffix lặp thừa; cắt gọn SEO title `<= 60` ký tự (vẫn giữ nguyên `<h1>` đầy đủ trong bài). | Thấp |
| **P1-3** | Tối ưu Title & Description trang hồ sơ Booster (`/b/[username]`) | 10+ trang `/b/[username]` | Crawl live ghi nhận Title **67–77 ký tự**, chứa emoji `⭐` và chữ `(0 đơn)`, mô tả ngắn `23–43` ký tự. | `src/app/b/[username]/page.tsx` (hoặc `layout.tsx`) | Title gọn `<= 60` ký tự, bỏ `(0 đơn)` gây giảm CTR, bổ sung meta description tự nhiên `110–155` ký tự dựa trên dữ liệu thật của Booster. | Thấp |
| **P1-4** | Kiểm tra ảnh thiếu `alt` & trang nội dung mỏng | Toàn bộ public pages (`/services`, `/boosters`, `/vip`, `/download`, `/b/[username]`) | Cần quét `<img>` thiếu `alt` và đánh giá 21 URL nội dung mỏng từ báo cáo OpenSEO (nhiều khả năng là các game ít dịch vụ hoặc booster chưa có đánh giá). | Các component public dưới `src/components/` & `src/app/` | 100% ảnh nội dung có `alt` mô tả đúng ngữ cảnh; các trang game/booster mỏng có đủ thông tin hữu ích thật hoặc cấu hình index phù hợp. | Thấp |

---

## P2 — Nội dung chuyên sâu, Schema nâng cao & Đo lường chuyển đổi

| ID | Hạng mục | URL / Phạm vi | Bằng chứng & Ghi chú | File / Tài liệu dự kiến | Tiêu chí nghiệm thu (DoD) | Rủi ro |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **P2-1** | Bổ sung `BreadcrumbList` JSON-LD cho trang game & dịch vụ | `/services/[game]`, `/services/[game]/[service]` | Hiện UI đã có Breadcrumb nhưng chưa có `BreadcrumbList` JSON-LD tương ứng. | `src/components/seo/ServiceSeoContent.tsx` hoặc `ServiceSeoGuideAndFaq.tsx` | Hợp lệ trên Schema Markup Validator, khớp 100% breadcrumb hiển thị. | Thấp |
| **P2-2** | Chuỗi bài viết Blog SEO theo cụm từ khóa Việt Nam | `/blogs/[slug]` | Nghiên cứu SERP VN cho từng chủ đề (Liên Quân, LMHT, Valorant, bảo mật tài khoản, Escrow) trước khi viết; gắn internal link tự nhiên về trang dịch vụ tương ứng. | `seo/content-briefs/` + đăng qua `/admin/blogs` | Mỗi bài giải quyết đúng intent tìm kiếm, không nhồi từ khóa, không bịa số liệu. | Thấp |
| **P2-3** | Đo lường sự kiện chuyển đổi GA4/GTM | Luồng đặt đơn (`/services/[game]/[service]`, `/checkout`, `/orders`) | Cần xác nhận GTM container `GTM-NLQN7HBR` đã gắn GA4 Measurement ID chưa trước khi đẩy event (`view_service`, `begin_checkout`, `purchase`). | `seo/measurement-plan.md`, `src/lib/analytics.ts` | Không gửi dữ liệu nhạy cảm (tài khoản/mật khẩu game); không đếm trùng event. | Trung bình (cần test kỹ) |
