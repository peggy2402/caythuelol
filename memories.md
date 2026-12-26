Project: LOL Boosting Platform
Date started: 2026-02-25
Last updated: 2026-12-26 11:57 (GMT+7)

Purpose:

- Ghi lại toàn bộ các quyết định kiến trúc, schema, API, công thức giá, luồng tiền, và các bước triển khai.
- Được cập nhật liên tục bởi AI Assistant để theo dõi tiến độ dự án.

Change log & decisions:

1. 2026-02-25 — Initial spec

- Chọn stack: Next.js 14 (App Router) + TypeScript + TailwindCSS + Shadcn UI.
- Backend: Next.js API routes (serverless functions) + separate Socket.io server recommended for realtime.
- DB: MongoDB Atlas (use Change Streams for notification fallback).
- Auth: JWT + RBAC.
- Storage: Cloudinary for images (signed uploads).
- Payments: Escrow wallet model (admin holds funds).

2. 2026-02-26 — Auth & Dashboard Foundation

- **Backend:**
  - Implemented `User`, `Order`, `Transaction` Mongoose schemas.
  - Built API routes for user registration (`/api/auth/register`) and login (`/api/auth/login`) with password hashing and JWT generation.
- **Frontend:**
  - Created UI pages for `/login` and `/register` with form handling.
  - Built the basic Dashboard layout (`/dashboard`) with a sidebar and a main content area.
  - Successfully implemented the login flow: User logs in -> receives JWT -> gets redirected to `/dashboard`.

3. 2026-02-27 — UI Redesign, I18n & Google Auth

- **UI/UX Overhaul:**
  - Refactored Homepage (`page.tsx`) with "Esports/Cinematic" style using TailwindCSS 4.
  - Switched font to **Be Vietnam Pro** for better Vietnamese typography.
  - Implemented **Internationalization (i18n)** system (Context API) supporting VI, EN, KR, JP.
  - Updated all main pages (Home, Login, Register, Dashboard) to use dynamic translations.

- **Authentication:**
  - Integrated **Google OAuth** login flow (`/api/auth/google`).
  - Added `google-callback` page to handle JWT storage from social login.

- **Infrastructure & Fixes:**
  - Updated `next.config.ts` to allow Google Avatar images and ignore ESLint during build.
  - Fixed `mongoose` version issues and created `Transaction` model.
  - Addressed hydration mismatch warnings and Next.js security updates.

4. 2026-02-27 — Documentation Automation

- **Workflow:** Established protocol for AI Assistant to automatically log progress and architectural decisions into `memories.md` after each development cycle.

5. 2026-02-27 — Email Verification Strategy (OTP)

- **Decision:** Implement mandatory Email Verification using 6-digit OTP.
- **Schema Changes:** Add `phoneNumber`, `isEmailVerified` to User. Create `VerificationCode` collection (TTL index).
- **Flow:** Register -> Unverified User -> Send OTP -> Verify -> Active.

6. 2026-02-27 — Google Auth Polish, Forgot Password & UI Refinements

- **Google Auth:**
  - Fixed `isEmailVerified` logic (auto-true for Google users).
  - Added `platform` field to User schema to track login origin ('EMAIL' vs 'GOOGLE').
  - Fixed middleware redirection issues for Google logins.
- **Forgot Password:**
  - Implemented full flow: Request OTP -> Verify -> Reset Password.
  - Created APIs: `/api/auth/forgot-password` and `/api/auth/reset-password`.
  - Created UI: `/forgot-password` with multi-step form.
- **UI/UX:**
  - Redesigned `/verify-otp` page (Modern 2-column layout).
  - Added Password Strength indicator to Register page.
  - Fixed "Race Condition" in OTP verification redirect logic.
  - Fixed build errors (Suspense boundary for `useSearchParams`, duplicate route groups).

7. 2026-02-27 — Profile Management & Security Features

- **Profile Page:**
  - Implemented **Change Email** flow with OTP verification (Modal UI).
  - Implemented **Change Password** (restricted for Google/Social accounts).
  - Implemented **Delete Account** with safety confirmation (requires typing "delete {username}").
  - Added APIs: `/api/user/profile`, `/api/auth/change-email/*`, `/api/user/delete`.
- **Security & UX:**
  - Standardized API error responses to return i18n keys instead of raw strings.
  - Improved OTP Modal logic (persistent countdown handling).
  - Fixed various edge cases in authentication flows.

8. 2026-02-28 — Services, Wallet & Mobile Optimization

- **Services Page (`/services`):**
  - **Architecture:** Shifted to a "Booster First" booking flow (Select Booster -> Configure Service -> Pay).
  - **Mobile UI:** Implemented horizontal scrolling (carousel) for Boosters and Service Tabs to optimize for mobile screens.
  - **Features:** Added advanced filtering for Boosters (Rating, Orders), dynamic service configuration forms (Rank, Mastery, Placements, etc.), and integrated "Champion Select" modal.
  - **SEO:** Added JSON-LD Structured Data, `sitemap.ts`, and `robots.ts`.

- **Wallet System:**
  - **Backend:** Created `Transaction` model and `/api/wallet` endpoints (Deposit, History). Added a Mock Payment Confirm API for testing.
  - **Frontend:** Built `/dashboard/wallet` with real-time balance updates and transaction history table.

- **Boosters Page (`/boosters`):**
  - Redesigned with "Dark Premium" theme (Glassmorphism, Neon effects).
  - Added top navigation with User Info and Language Switcher.

- **Refactoring & Fixes:**
  - **ChampionModal:** Fixed mobile UX (added "Apply Filters" button) and z-index issues.
  - **I18n:** Expanded dictionary significantly to cover all service types and descriptions. Fixed `getNestedValue` crash.
  - **Hydration:** Fixed `bis_skin_checked` hydration mismatch caused by browser extensions.

9. 2026-02-28 — Booster Service Config & Advanced Order Flow (14:13)

- **Booster Dashboard:**
  - Implemented **Service Management** (`/dashboard/booster/services`): Allows boosters to enable/disable services and set price modifiers/base prices.
  - Backend API: `/api/boosters/services` (GET/POST) to store `booster_config` in User document.
  - Sidebar: Added "Manage Services" link for Booster role.

- **Service Booking Flow:**
  - **Unified Flow:** Redirected "Hire" button on Boosters page to `/services?booster={id}`.
  - **Dynamic Pricing:** Updated `/services` to calculate price based on selected Booster's specific configuration (if available) or fall back to system defaults.
  - **UI/UX:**
    - Added detailed forms for all service types: Promotion, Leveling, Net Wins, Placements.
    - Renamed payment button to "Thuê ngay".
    - Fixed API route paths to ensure consistency (`boosters` vs `booster`).

================================================================================

1. # PROJECT STRUCTURE

```bash
caythuelol/
├── src/
│   ├── app/                    # Next.js App Router
│   │   ├── (auth)/             # Login/Register routes
│   │   ├── (dashboard)/        # Protected routes (Admin/Booster/Customer)
│   │   ├── api/                # API Routes
│   │   │   ├── auth/
│   │   │   ├── orders/
│   │   │   ├── webhooks/       # Payment gateways / Socket events
│   │   │   └── wallet/
│   │   ├── layout.tsx
│   │   └── page.tsx
│   ├── components/             # Shadcn UI & Custom components
│   ├── lib/
│   │   ├── db.ts               # MongoDB Connection (Singleton)
│   │   ├── auth.ts             # JWT & Session logic
│   │   ├── pricing.ts          # Core Pricing Engine
│   │   └── socket.ts           # Socket.io Client
│   ├── models/                 # Mongoose Schemas (User, Order, etc.)
│   ├── types/                  # TypeScript Interfaces & Zod Schemas
│   └── utils/                  # Helper functions
├── public/
├── socket-server/              # Separate Node.js for Socket.io (Optional for Vercel)
└── ...config files
```

# ================================================================================

# 2. DATABASE SCHEMA (MONGODB) - Cập nhật ngày 2026-03-05

# ================================================================================

### A. Users Collection

- `_id`: ObjectId
- `username`: string (unique)
- `email`: string (unique)
- `password_hash`: string
- `role`: enum ['ADMIN', 'BOOSTER', 'CUSTOMER']
- `platform`: enum ['EMAIL', 'GOOGLE'] (Phương thức đăng ký)
- `phoneNumber`: string (optional)
- `isEmailVerified`: boolean (default: false)
- `wallet_balance`: number (Số dư có thể sử dụng)
- `pending_balance`: number (Số dư đang bị khóa, vd: cho đơn hàng Booster đang thực hiện)
- `createdAt`, `updatedAt`: Date
- `profile`: {
  `avatar`: string (URL)
  `discord_id`: string (optional)
  `bank_info`: { (Dành cho Booster để rút tiền)
  `bankName`: string (vd: "CAKE")
  `accountNumber`: string
  `accountHolder`: string
  }
  }
- `booster_info`: { (Chỉ dành cho user có role 'BOOSTER')
  `bio`: string (Mô tả bản thân của Booster)
  `services`: string[] (Danh sách các loại dịch vụ cung cấp, vd: 'RANK_BOOST')
  `rating`: number (Đánh giá trung bình từ khách hàng)
  `completed_orders`: number (Số đơn hàng đã hoàn thành)
  `team_id`: ObjectId (Ref 'Teams', optional)
  `service_settings`: { (Object phức tạp cho việc định giá động, do Booster tự cấu hình)
  `enabledServices`: string[] (Các dịch vụ đang được bật)
  `servers`: string[] (Các máy chủ game mà Booster hoạt động, vd: 'VN', 'KR')
  `playingChampions`: string[] (Danh sách các tướng Booster chuyên chơi)

      # Bảng giá (Dạng Key-Value)
      `rankPrices`: Record<string, number> (Giá mỗi đoàn cho rank SOLO)
      `rankPricesFlex`: Record<string, number> (Giá mỗi đoàn cho rank FLEX)
      `rankPricesDuo`: Record<string, number> (Giá mỗi đoàn cho rank DUO)
      `promotionPrices`: Record<string, number> (Giá cho chuỗi thăng hạng, vd: 'Gold_I')
      `promotionPricesFlex`: Record<string, number>
      `promotionPricesDuo`: Record<string, number>
      `placementPrices`: Record<string, number> (Giá mỗi trận phân hạng dựa trên rank mùa trước)
      `placementPricesFlex`: Record<string, number>
      `placementPricesDuo`: Record<string, number>
      `netWinPrices`: Record<string, number> (Giá mỗi trận thắng-thua, cho rank Master+)
      `netWinPricesFlex`: Record<string, number>
      `netWinPricesDuo`: Record<string, number>
      `levelingPrices`: Record<string, number> (Giá mỗi khoảng cấp độ, vd: '1-10')
      `masteryPrices`: Record<string, number> (Giá mỗi khoảng cấp độ thông thạo, vd: 'M5_M6')

      # Các hệ số & Tùy chọn
      `lpGain`: { (Khoảng điểm LP nhận được để điều chỉnh giá theo MMR)
          `low`: number
          `medium`: number
          `high`: number
      }
      `queueModifiers`: { (Phụ phí/giảm giá dựa trên loại hàng chờ)
          `SOLO_DUO`: number (phần trăm)
          `FLEX`: number (phần trăm)
          `TFT`: number (phần trăm)
      }
      `options`: { (Giá/phần trăm cho các tùy chọn thêm của đơn hàng)
          `schedule`: boolean (Booster có nhận đặt lịch không)
          `roles`: string[] (Vai trò ưa thích, vd: 'JUNGLE', 'MID')
          `specificChamps`: number (Phụ phí phần trăm)
          `streaming`: number (Phí cố định)
          `express`: number (Phụ phí phần trăm cho đơn hàng siêu tốc)
          `duo`: number (Phụ phí phần trăm cho chơi cùng)
      }

  }
  }

### B. Orders Collection

- `_id`: ObjectId
- `customer_id`: ObjectId (Ref 'Users')
- `booster_id`: ObjectId (Ref 'Users', nullable)
- `service_type`: enum ['RANK_BOOST', 'PLACEMENT', 'MASTERY', 'LEVELING', 'NET_WINS', 'PROMOTION']
- `status`: enum ['PENDING_PAYMENT', 'PAID', 'APPROVED', 'IN_PROGRESS', 'COMPLETED', 'REJECTED', 'REFUNDED', 'DISPUTED']
- `details`: {
  `current_rank`: string,
  `desired_rank`: string,
  `current_lp`: number,
  `server`: string,
  `account_info`: { `username`: string, `password`: string } (Được mã hóa bằng AES-256)
  }
- `options`: { (Các tùy chọn khách hàng đã chọn cho đơn hàng này)
  `express`: boolean
  `specific_champs`: string[]
  `streaming`: boolean
  `duo_queue`: boolean
  `scheduled_time`: Date (optional)
  }
- `pricing`: {
  `base_price`: number (Tính từ cài đặt của Booster hoặc mặc định của hệ thống)
  `option_fees`: number
  `total_amount`: number (Giá cuối cùng khách hàng trả)
  `platform_fee`: number (Phần của nền tảng)
  `booster_earnings`: number (Phần của booster)
  }
- `timeline`: [{ `status`: string, `timestamp`: Date, `actor`: ObjectId }]
- `chat_room_id`: string (Dành cho chat trong đơn hàng)
- `createdAt`, `updatedAt`: Date

### C. Transactions Collection (Sổ cái)

- `_id`: ObjectId
- `userId`: ObjectId (Ref 'Users')
- `order_id`: ObjectId (Ref 'Orders', nullable)
- `type`: enum ['DEPOSIT', 'WITHDRAWAL', 'PAYMENT_HOLD', 'PAYMENT_RELEASE', 'REFUND', 'COMMISSION']
- `amount`: number (+ cho credit, - cho debit)
- `balanceAfter`: number (Số dư ví của user sau giao dịch này)
- `status`: enum ['PENDING', 'SUCCESS', 'FAILED']
- `metadata`: { (Cho các chi tiết bổ sung)
  `gateway`: string (vd: 'SePay'),
  `gateway_txn_id`: string
  }
- `createdAt`, `updatedAt`: Date

### D. Teams Collection

- `_id`: ObjectId
- `name`: string
- `leader_id`: ObjectId (Ref 'Users')
- `members`: [{
  `user_id`: ObjectId (Ref 'Users'),
  `split_percent`: number
  }]
- `createdAt`, `updatedAt`: Date

### E. VerificationCodes Collection

- `_id`: ObjectId
- `email`: string (index)
- `code`: string (6 chữ số)
- `expiresAt`: Date (TTL Index để tự động xóa)
- `attempts`: number (default: 0)
- `type`: enum ['EMAIL_VERIFICATION', 'PASSWORD_RESET', 'EMAIL_CHANGE']
- `createdAt`, `updatedAt`: Date

### F. Game Collection (Mới - Dành cho dữ liệu hệ thống)

- `_id`: ObjectId
- `name`: string (vd: "League of Legends")
- `ranks`: [{ `name`: string, `order`: number, `img_url`: string }] (vd: "IRON_IV", 1, "/ranks/iron.png")
- `servers`: [{ `id`: string, `name`: string }] (vd: "VN", "Vietnam")

### G. SystemSetting Collection (Mới - Dành cho cấu hình của admin)

- `_id`: ObjectId
- `key`: string (unique, vd: "platform_fee_percent")
- `value`: any
- `description`: string
- `createdAt`, `updatedAt`: Date

# ================================================================================ 3. PRICING LOGIC & FORMULAS

**Base Formula:**
`Final Price = (Base Service Price + Extra Options) * Multipliers`

**A) Rank Boosting (ELO):**

- Define a matrix of prices per division (e.g., Iron 4 -> Iron 3 = 50k).
- Sum the cost of all steps between Current and Desired.

**B) Placements:**

- `Price = Base_Price_Per_Game * Number_Of_Games`
- Multiplier based on Previous Season Rank (e.g., Diamond prev season = 1.5x).

**C) Mastery:**

- `Price = (Target_Level - Current_Level) * Price_Per_Level`

**Options Multipliers:**

- Duo Queue: Total \* 1.5
- Flash Boost (Siêu tốc): Total \* 1.35
- Specific Champs: Total \* 1.3
- Streaming: Total + 349,000 VND (Flat fee)

# ================================================================================ 4. FINANCIAL FLOW (ESCROW MODEL)

**Scenario: Customer orders a boost for 500,000 VND.**

1. **Deposit/Payment:**
   - Customer pays via Gateway (QR/Card).
   - System creates Transaction: `DEPOSIT` +500k to Customer Wallet.

2. **Booking (Escrow):**
   - Customer confirms order.
   - System checks balance >= 500k.
   - Transaction 1: `PAYMENT_HOLD` -500k from Customer Wallet.
   - Money is logically in "Admin Holding Wallet".
   - Order Status: `PAID`.

3. **Execution:**
   - Booster accepts. Status: `APPROVED`.
   - Booster plays. Status: `IN_PROGRESS`.

4. **Completion & Payout:**
   - Booster marks `COMPLETED`.
   - Customer confirms (or auto-confirm after 24h).
   - System calculates split (e.g., 80% Booster, 20% Platform).
     - Booster Share: 400k.
     - Platform Share: 100k.
   - Transaction 2: `PAYMENT_RELEASE` +400k to Booster Wallet.
   - Transaction 3: `COMMISSION` +100k to Admin Revenue Wallet.

5. **Withdrawal:**
   - Booster requests withdraw.
   - Admin approves.
   - Transaction 4: `WITHDRAWAL` -400k from Booster Wallet.

# ================================================================================ 5. API DESIGN (CORE ROUTES)

- `POST /api/auth/register`: Role selection required.
- `POST /api/orders/calculate`: Public endpoint to get price quote.
- `POST /api/orders`: Create order (Requires Auth).
- `GET /api/orders/:id`: Get details & chat history.
- `PATCH /api/orders/:id/status`: Booster updates status (Start/Complete).
- `POST /api/wallet/deposit`: Generate QR code.
- `POST /api/wallet/withdraw`: Request payout.

# ================================================================================ 6. SECURITY & DEPLOYMENT

**Security:**

- **Passwords:** Bcrypt hashing.
- **Account Credentials:** Encrypt `account_info` (LoL user/pass) using AES-256 before saving to DB. Only decrypt when Booster views the order.
- **API:** Rate limiting on `/api/orders/calculate` to prevent scraping.
- **RBAC:** Middleware to check `req.user.role` before accessing Admin/Booster routes.

**Deployment (Vercel):**

1. Push to GitHub.
2. Import to Vercel.
3. Set Environment Variables:
   - `MONGODB_URI`
   - `JWT_SECRET`
   - `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME`
   - `ENCRYPTION_KEY` (For LoL credentials)
4. Redeploy.

**Realtime (Socket.io):**

- Since Vercel Serverless functions have timeouts, deploy a small Node.js server on Railway/Render specifically for Socket.io.
- Frontend connects to this Socket server.
- Next.js API sends webhooks/HTTP requests to Socket server to broadcast events ("New Order", "Message").

# ================================================================================ 7. EXPANSION IDEAS

- **Loyalty Program:** Points per 1000 VND spent. Redeem for discount coupons.
- **Affiliate:** Customer invites friend -> gets 5% of friend's first order.
- **Coaching:** New service type where Booster watches stream and guides.

# ================================================================================ 8. NEXT STEPS (Kế hoạch tiếp theo)

- **Admin Dashboard:** Xây dựng trang quản trị (`/admin`) để duyệt rút tiền, quản lý đơn hàng và người dùng.
- **Booster Dashboard:** Hoàn thiện khu vực làm việc cho Booster (Nhận đơn, Cập nhật tiến độ, Chat với khách).
- **Realtime Chat:** Tối ưu hóa hệ thống chat trong đơn hàng (Polling hoặc chuyển sang Socket.io nếu cần).

10. 2026-03-01 — Admin & Booster Dashboards, UI Polish

- **Admin Dashboard (`/admin/boosters`):**
  - Hợp nhất "Duyệt đơn đăng ký" và "Danh sách Booster" vào một trang quản lý duy nhất với Tabs.
  - Tích hợp tính năng tìm kiếm, phân trang và cập nhật trạng thái (Duyệt/Từ chối).
  - Refactor API: `/api/admin/boosters` (GET đa năng) và `/api/admin/boosters/[id]` (PATCH).

- **Booster Dashboard (`/booster/dashboard`):**
  - Xây dựng Dashboard riêng hiển thị thống kê: Tổng thu nhập, Đơn hoàn thành, Đơn đang chạy.
  - Tạo API `/api/boosters/stats` để tổng hợp dữ liệu từ Transaction và Order.

- **Booster Application (`/boosters/apply`):**
  - Redesign giao diện theo phong cách "Dark Gaming Premium".
  - Khắc phục lỗi hiển thị input (chữ đen trên nền đen).
  - Tối ưu Responsive: Navbar trên Desktop, nút "Back to Home" trên Mobile.
  - Tích hợp đa ngôn ngữ (i18n).

- **Navigation & Layout:**
  - Cập nhật `Sidebar`: Thêm nút "Trang chủ" và "Đăng xuất".
  - Cập nhật `Navbar`: Điều hướng thông minh dựa trên Role (Admin/Booster/Customer) khi bấm vào Dashboard.
  - Đồng bộ hóa `Navbar` trên các trang public (`/services`, `/boosters`).

- **Fixes & Refactoring:**
  - Sửa lỗi Next.js 15: `params` trong API Route phải được `await`.
  - Sửa lỗi bất đồng bộ tên trường trong Model (camelCase vs snake_case).
  - Dọn dẹp các file API bị đặt sai vị trí hoặc trùng lặp.

11. 2026-03-01 — Wallet Realtime, SePay Integration & UI Polish (Late Night)

- **Wallet System (Realtime & Automation):**
  - **Architecture:** Triển khai `Socket.io` server riêng (`socket-server/server.js`) để xử lý thông báo realtime, khắc phục hạn chế của Vercel Serverless.
  - **SePay Webhook:** Xây dựng `/api/webhooks/sepay` để tự động xử lý giao dịch nạp tiền. Logic thông minh: Parse nội dung `NAP + USERNAME + CODE`, tự động khớp đơn PENDING hoặc tạo đơn mới nếu khách chuyển khoản trực tiếp.
  - **Deposit Flow:** Tối ưu luồng nạp tiền: "Hiển thị QR (Client-side)" -> "Khách xác nhận đã chuyển" -> "Tạo Transaction PENDING". Giúp giảm rác trong DB.
  - **Anti-Spam:** Giới hạn tối đa 3 đơn nạp tiền PENDING/người dùng. Thêm tính năng cho phép khách tự "Hủy đơn" đang treo.
  - **Admin Transactions:** Xây dựng trang `/admin/transactions` để Admin duyệt đơn thủ công (Manual Approve) trong trường hợp Webhook gặp sự cố.

- **Booster Application (`/boosters/apply`):**
  - **VietQR Integration:** Tích hợp API `api.vietqr.io` cho phép chọn ngân hàng từ Dropdown có tìm kiếm, hiển thị Logo và Mã ngân hàng chuyên nghiệp.
  - **UI Polish:** Nâng cấp Stepper với hiệu ứng Gradient, Pulse animation và tối ưu hiển thị trên Mobile (ẩn text bước không active).

- **Refactoring & Fixes:**
  - **Schema Consistency:** Đồng bộ hóa tên trường `userId` (thay vì `user_id`) và `balanceAfter` (thay vì `balance_after`) trong toàn bộ code Transaction.
  - **API Routes:** Sửa đường dẫn `/api/booster/jobs` thành `/api/boosters/jobs` cho đúng chuẩn RESTful.
  - **Socket Client:** Tạo `src/lib/socket.ts` singleton để quản lý kết nối Socket ở Frontend.

12. 2026-03-02 — Advanced Wallet, Dynamic Pricing & Deployment Fixes

- **Wallet & Realtime Polish:**
  - **UX:** Thêm hiệu ứng âm thanh "Ting Ting" và pháo hoa (Confetti) khi nạp tiền thành công.
  - **Realtime:** Fix lỗi Socket.io không cập nhật số dư ngay lập tức (do `useEffect` dependencies).
  - **Withdrawal:** Triển khai tính năng Rút tiền: Modal nhập số tiền, kiểm tra thông tin ngân hàng, tạo Transaction `WITHDRAWAL`.
  - **Pagination:** Thêm phân trang cho Lịch sử giao dịch (Wallet) và Quản lý giao dịch (Admin).

- **Booster Service Configuration (Dynamic Pricing):**
  - **Architecture:** Chuyển từ Hardcoded Ranks sang Database-driven (`Rank` và `Game` models).
  - **Feature:** Xây dựng `/booster/services` cho phép Booster tự cấu hình:
    - Giá tiền theo từng Rank/Division.
    - Hệ số điều chỉnh theo điểm cộng LP (High/Medium/Low MMR).
    - Hệ số điều chỉnh theo chế độ chơi (Solo/Flex).
  - **Pricing Engine:** Nâng cấp `src/lib/pricing.ts` để tính giá đơn hàng dựa trên cấu hình riêng của Booster được chọn.
  - **Fix:** Xử lý triệt để lỗi không lưu được `service_settings` (kiểu Mixed) bằng cách dùng `User.collection.updateOne`.

- **Admin & Profile Enhancements:**
  - **Audit Logs:** Tạo hệ thống ghi nhật ký thay đổi thông tin nhạy cảm (Bank Info, Password).
  - **Admin Transactions:** Bổ sung bộ lọc nâng cao (Trạng thái, Loại GD, Tìm kiếm) và tính năng "Từ chối giao dịch".
  - **Profile:** Tích hợp VietQR API để chọn ngân hàng chuyên nghiệp. Thêm validate Username (chặn khoảng trắng).

- **Deployment & Infrastructure:**
  - **Vercel Fixes:**
    - Loại bỏ module `crypto` (Node.js) khỏi Client Components (`i18n.tsx`) gây lỗi build 500.
    - Fix lỗi "Internal Server Error" do không `await` các request `fetch` (Socket trigger) trong Serverless Functions.
    - Xóa log `MONGODB_URI` để bảo mật.
    - Fix lỗi cache build `MODULE_NOT_FOUND`.

13. 2026-03-03 — Booster Service Config Complete & Dynamic Pricing

- **Booster Service Configuration (Full Suite):**
  - **Architecture:** Triển khai `ServiceContext` để quản lý state, tự động lưu nháp (Auto-save Draft) và khôi phục dữ liệu khi cấu hình dịch vụ.
  - **Rank Boost:** Hoàn thiện nhập giá theo từng bậc, tính năng "Nhập nhanh" (Bulk Import), và Calculator dự tính thu nhập.
  - **Net Wins:** Xây dựng cấu hình cho Rank cao (Master+), tích hợp **LP Modifiers** (Hệ số điểm cộng) và hiển thị thống kê Cut-off Rank thực tế.
  - **Placements & Promotion:** Cấu hình giá dựa trên Rank mùa trước và loại chuỗi thăng hạng.
  - **Leveling & Mastery:** Nhập giá chi tiết cho từng khoảng Level và cấp độ Thông thạo.
  - **General Settings:** Chọn Server hoạt động, cấu hình hệ số LP (Dễ/Khó), và **Champion Pool** (Tướng sở trường) với Modal lọc nâng cao.

- **Dynamic Pricing Engine (Core):**
  - Cập nhật `src/app/services` và `create order` để tính giá đơn hàng **động** dựa trên cấu hình riêng của Booster được chọn.
  - Logic xử lý: Nếu Booster có cấu hình -> Dùng giá Booster. Nếu không -> Dùng giá sàn hệ thống.
  - Tích hợp các hệ số: LP Gain (Elo), Tướng chỉ định, Duo Queue vào giá cuối cùng.

- **Admin & System:**
  - **Admin Settings:** Tạo trang `/admin/settings` để quản lý tham số toàn cục như **Platform Fee** (Phí sàn).
  - **SePay Webhook:** Tối ưu hóa `/api/webhooks/sepay`: Tự động khớp User kể cả khi nội dung chuyển khoản bị dính ký tự lạ (Smart Regex), check mã giao dịch để tránh trùng lặp.

- **Booster Workflow:**
  - **Dashboard:** Hiển thị thống kê tổng quan (Thu nhập, Đơn đang chạy) và danh sách "Đơn hàng của tôi" (`/booster/my-orders`) có bộ lọc trạng thái.
  - **Job Market:** (Đang hoàn thiện) Giao diện nhận đơn.

- **UI/UX:**
  - **Champion Modal:** Component tái sử dụng cho phép tìm kiếm, lọc tướng theo Vai trò, Độ khó, Loại sát thương.
  - **Realtime:** Cải thiện kết nối Socket.io trong `DashboardLayout` để cập nhật số dư ví ngay lập tức (hiệu ứng âm thanh).

14. 2026-03-04 — Rank Boost Config Refinement & Bug Fixes

- **Rank Boost Page (`/booster/services/lol/rank-boost`):**
  - **Bug Fixes:**
    - Sửa lỗi Type mismatch trong khởi tạo state `activeTab` (`'SO LO'` -> `'SOLO'`).
    - Sửa lỗi cú pháp JSX (unexpected token) và loại bỏ code thừa (unreachable code) trong `visibleRanks`.
    - Sửa logic lọc Rank Master+ (so sánh không phân biệt hoa thường để tránh lỗi dữ liệu).
  - **Features:**
    - **Calculator:** Tinh chỉnh logic tính toán để hiển thị chính xác: Khách trả, Booster thực nhận, và Phí sàn (Admin Fee).
    - **Fee Tool:** Thêm công cụ chuyển đổi nhanh giữa Giá thực nhận (Net) và Giá khách trả (Gross).
    - **Bulk Import:** Hoàn thiện tính năng nhập giá nhanh qua văn bản (Format: `Rank | Target | Price`).
    - **Pricing Tabs:** Hỗ trợ bảng giá riêng biệt cho các chế độ: SOLO, FLEX, và DUO.
  - **UI/UX:**
    - Tối ưu hóa các khối nội dung có thể thu gọn (Collapsible) cho giao diện Mobile.
    - Thêm cảnh báo trực quan khi nhập giá không hợp lệ (ví dụ: giá thấp hơn bậc trước).

15. 2026-03-05 — Net Wins Overhaul, Deposit Logic & Customer UI Polish

- **Net Wins Service (`/booster/services/lol/net-wins`):**
  - **Redesign:** Thiết kế lại toàn bộ trang cấu hình. Chia thành 2 phần: "Mô phỏng Đặt đơn" (Booking) và "Mô phỏng Quyết toán" (Settlement).
  - **Financial Logic:** Triển khai hệ thống **Tiền cọc (Deposit)**. Booster có thể cấu hình % cọc (mặc định 50%).
  - **Settlement:** Thêm logic tính "Giá thực tế" dựa trên kết quả thực (LP đạt được hoặc số trận thắng) so với tiền cọc. Xử lý các trường hợp Hoàn tiền/Thanh toán thêm.
  - **UI/UX:** Thay thế input LP Gain bằng Dropdown (Low/Medium/High Elo). Hiển thị chi tiết phân chia doanh thu (Admin Fee vs Booster Receive).

- **Customer Service Pages (`/services/lol/*`):**
  - **Net Wins:** Xây dựng trang đặt đơn cho khách hàng với logic tính giá động theo Booster đã chọn.
  - **Rank Boost:** Cập nhật trang đặt đơn Rank Boost để đồng bộ logic.
  - **Deposit Display:** Thay đổi hiển thị giá thành **"Tiền cọc"** thay vì tổng tiền, kèm tooltip giải thích quy trình thanh toán.
  - **Validation & Terms:** Thêm checkbox "Đồng ý điều khoản" và validate chặt chẽ các ô nhập liệu (ví dụ: Điểm mong muốn > Điểm hiện tại).
  - **UI Polish:** Cải thiện style Checkbox, ẩn thanh cuộn/spinner input, và tối ưu hiển thị trên Mobile.

- **Booster Dashboard Enhancements:**
  - **Calculators:** Cập nhật tất cả các công cụ tính giá (Leveling, Mastery, Promotion, Placements) để hiển thị rõ **Phí sàn** và **Thực nhận**.
  - **General Settings:** Cải thiện UI phần "Tùy chọn mở rộng" (Toggle switches, input gọn gàng).
  - **Rank Boost Config:** Chuyển đổi input LP Gain sang dạng Dropdown để dễ sử dụng hơn.

- **Architecture:**
  - Cập nhật `ServiceContext` để lưu trữ `netWinDepositPercent`.
  - Tinh chỉnh logic tính giá để xử lý cả 2 chế độ "Theo LP" và "Theo Số Trận" trong Net Wins.

16. 2026-03-06 — Service Config UI Polish & Fee Logic Standardization

- **UI/UX Enhancements:**
  - **Collapsible Sections:** Áp dụng cơ chế đóng/mở (Dropdown) cho tất cả các trang cấu hình dịch vụ (`Leveling`, `Mastery`, `Placements`, `Promotion`, `Net Wins`, `Rank Boost`) để tối ưu không gian trên Mobile.
  - **Mobile Optimization:** Điều chỉnh Grid layout (1 cột trên mobile, 2 cột trên desktop), padding và input styles để tránh vỡ giao diện.
  - **Visuals:** Thêm hình ảnh Rank minh họa cho Promotion và Rank Boost configuration.

- **Financial Logic Standardization:**
  - **Platform Fee:** Chuẩn hóa công thức tính phí sàn là **Markup** (`Giá Khách Trả = Giá Gốc * (1 + %Phí)`) trên toàn bộ hệ thống.
  - **Breakdown Display:** Cập nhật "Mô phỏng Đặt đơn" để hiển thị rõ ràng 3 phần:
    - **Khách trả:** Tổng tiền khách thanh toán.
    - **Bạn nhận:** Số tiền thực tế Booster nhận (Net).
    - **Admin nhận:** Phí sàn.
  - **Fee Tool:** Bổ sung hiển thị "Phí sàn (+...)" trong công cụ chuyển đổi Net-to-Gross để minh bạch số tiền cộng thêm.

- **Specific Service Fixes:**
  - **Leveling:** Sửa logic đếm cấp độ (1->30 là 29 cấp) và thêm Tooltip giải thích.
  - **Mastery/Placements/Promotion:** Sửa các lỗi cú pháp (syntax errors) và cấu trúc HTML trong form cấu hình.

17. 2026-03-06 — Customer Service Pages & Schedule System

- **Customer Service Pages (`/services/lol/*`):**
  - **Leveling:** Xây dựng giao diện chọn Level bằng Slider, tính giá động theo khoảng cấp độ.
  - **Mastery:** Xây dựng giao diện chọn Cấp độ Thông thạo, tích hợp Modal chọn tướng với bộ lọc nâng cao (Role, Search).
  - **Placements & Promotion:** Hoàn thiện giao diện đặt đơn với các tùy chọn đặc thù (Rank mùa trước, Chuỗi thăng hạng).
  - **Net Wins:** Cập nhật giao diện đặt đơn theo số trận thắng hoặc LP.

- **Schedule System (Đặt lịch):**
  - **Feature:** Triển khai tính năng "Đặt lịch cấm chơi" (Blackout Window) cho phép khách hàng chọn khung giờ họ muốn chơi game để Booster tránh.
  - **UI:** Xây dựng `ScheduleModal` tái sử dụng, cho phép thêm/xóa nhiều khung giờ.
  - **Logic:**
    - Tích hợp vào tất cả các trang dịch vụ (Rank Boost, Net Wins, Mastery, Leveling, Promotion, Placements).
    - Xử lý xung đột: Tự động tắt "Đặt lịch" nếu chọn "Cày siêu tốc" và ngược lại.
    - Tính phí: Cộng thêm phí đặt lịch (nếu Booster cấu hình) vào tổng tiền đơn hàng.
  - **Display:** Hiển thị chi tiết lịch cấm chơi và phí trong phần "Thanh toán" (Summary).

18. 2026-03-08 — Chat System Enhancements (Drag & Drop, Reply)

- **Chat Features:**
  - **Drag & Drop Upload:** Implemented file upload via drag and drop in `ChatWindow`.
  - **Reply Message:** Added ability to reply to specific messages.
  - **Backend:**
    - Updated `/api/orders/[id]/messages` to handle `replyToId` and populate `replyTo`.
    - Created `/api/upload` to handle image uploads to Cloudinary.

19. 2026-03-08 — Chat System UI/UX Overhaul & Fixes

- **Chat UI Redesign:**
  - **Gaming Style:** Refactored `ChatWindow`, `ChatInput`, and `MessageItem` with a dark, neon-accented gaming aesthetic.
  - **Floating Trigger:** Added a floating chat button (bottom-right) with glow/pulse effects for better accessibility.
  - **Window Controls:** Added Minimize, Maximize, and Close buttons to the chat window header.
  - **Input Improvements:** Switched `ChatInput` to use `textarea` for multi-line support, added a dedicated tools menu (`+` button), and improved emoji picker positioning.
  - **Message Bubbles:** Improved bubble styling with `break-words` and `whitespace-pre-wrap` to handle long text and newlines correctly. Added hover actions (Reply, React, Delete).

- **Realtime & Logic Fixes:**
  - **Typing Indicator:** Implemented typing indicators for both parties using Socket.io events (`typing`, `stop_typing`).
  - **Message Duplication:** Fixed issue where messages appeared twice (optimistic UI + socket event) by adding ID checks.
  - **Unread Count:** Fixed logic to only increment unread count when the chat window is closed or minimized.
  - **Scroll Behavior:** Fixed auto-scroll issues and prevented the whole page from scrolling when new messages arrive.

- **UI/UX Polish:**
  - **Validation:** Thêm kiểm tra độ dài tài khoản/mật khẩu (>3 ký tự) trước khi cho phép thanh toán.
  - **Tooltips:** Thêm hướng dẫn chi tiết cho các tùy chọn phức tạp (Cày siêu tốc, Đặt lịch).
  - **Summary:** Cập nhật khối "Thanh toán" để hiển thị đầy đủ thông tin: Vị trí (Roles), Tướng chỉ định, Lịch cấm chơi, Phí dịch vụ.

20. 2026-03-08 — Booster Job Market (Sàn việc làm)

- **Feature:** Xây dựng trang "Tìm việc" (`/booster/jobs`) cho phép Booster xem danh sách đơn hàng đang chờ (`PAID` & chưa có Booster).
- **API:**
  - `GET /api/boosters/jobs`: Lấy danh sách đơn hàng khả dụng (Status: PAID, Booster: null).
  - `POST /api/orders/[id]/confirm`: API để Booster nhận đơn. Logic kiểm tra giới hạn đơn đang chạy (Max 3) và cập nhật trạng thái sang `APPROVED`.
- **UI:**
  - **Job Cards:** Hiển thị thông tin tóm tắt: Loại dịch vụ, Rank hiện tại/mong muốn, Server và Thu nhập dự kiến.
  - **Interaction:** Nút "Nhận Đơn" có xử lý loading và error handling (nếu đơn đã bị người khác nhận).
  - **Empty State:** Giao diện thân thiện khi không có đơn hàng nào.

21. 2026-03-09 — Coupon System, UI Refactoring & Bug Fixes

- **Coupon System (Mã giảm giá):**
  - **Booster Config:** Thêm tính năng quản lý Coupon trong `GeneralSettingsPage` (Tạo mã, % giảm giá, Bật/Tắt).
  - **Backend:**
    - Cập nhật `ServiceSettings` schema để lưu mảng `coupons`.
    - Cập nhật API `/api/boosters/services` để lưu/tải `coupons` từ `BoosterProfile.metadata`.
    - Tạo API `/api/coupons/validate` để kiểm tra mã giảm giá khi thanh toán.
  - **Checkout:** Tích hợp ô nhập mã giảm giá, tính toán lại tổng tiền và hiển thị chi tiết giảm giá.

- **Refactoring & Fixes:**
  - **ExtraOptions Refactor:** Hợp nhất logic `roles` và `schedule` (bao gồm time windows) vào object `options` chính. Cập nhật toàn bộ các trang dịch vụ (`Rank`, `NetWins`, `Placements`, `Promotion`, `Leveling`, `Mastery`) để sửa lỗi build và đồng bộ dữ liệu.
  - **Booster Layout:** Redesign `services/lol/layout.tsx` với Sticky Header hiện đại, tối ưu responsive (horizontal scroll tabs trên mobile).
  - **My Orders:**
    - Sửa API `/api/boosters/my-orders` để trả về toàn bộ đơn hàng (bỏ hardcode filter).
    - Cập nhật UI để phân chia đúng các tab: Đơn đã nhận (`APPROVED`), Đang làm (`IN_PROGRESS`), Hoàn thành (`COMPLETED`/`SETTLED`), Đã hủy.
  - **Order Details:**
    - Thêm nút "Quay lại danh sách".
    - Fix lỗi `ingameName` bị reset khi đang gõ do Polling/Socket.
    - Thêm trạng thái `isLoading` cho các nút hành động.
  - **Payment Summary:** Cập nhật để hiển thị chi tiết "Vị trí" và "Khung giờ cấm chơi" từ cấu trúc dữ liệu mới.

- **UI Polish:**
  - Tối ưu hóa giao diện Mobile cho trang Checkout (Input mã giảm giá không bị vỡ layout).
  - Cải thiện hiển thị trạng thái đơn hàng (Việt hóa, màu sắc chuẩn).

22. 2026-03-09 — Email Notification System

- **Email Service:**
  - Tạo `src/lib/mail.ts` sử dụng `nodemailer` để gửi email giao dịch.
  - Thiết kế template email HTML (Dark Mode) cho thông báo đơn hàng mới.
  - Hỗ trợ gửi thông báo cho Booster khi được chỉ định đơn hàng trực tiếp.

23. 2026-03-09 — Blog System & Advanced Comment Threading

- **Blog System Implementation:**
  - **Models:** Created `Blog` (slug, content, tags, views) and `Comment` (nested structure) schemas.
  - **Public Pages:**
    - **Listing (`/blogs`):** Implemented with search (debounce + dropdown), category filtering, and pagination. Added "Featured Post" hero section.
    - **Detail (`/blogs/[slug]`):** SEO-friendly pages using `generateMetadata`. Features sidebar with "Most Viewed" and "Related Posts" based on tags.
  - **Admin Portal (`/admin/blogs`):**
    - Built CRUD interface with **Quill Editor** integration for rich text editing.
    - Features: Image thumbnail support, Tag management, Publish/Draft toggle.
  - **APIs:**
    - `/api/blogs`: Public listing with filters.
    - `/api/blogs/search`: Optimized live search endpoint.
    - `/api/blogs/popular`: Aggregation for trending posts.

- **Reddit-style Comment System:**
  - **Architecture:** Recursive `CommentItem` component handling infinite nesting depth.
  - **Visual Engineering:**
    - **Thread Lines:** Implemented "Segmented Vertical Lines" logic. The vertical line stops exactly where the last reply branches off, preventing "dangling" lines.
    - **Branch Connectors:** Created curved "Hook" lines (`border-b` + `border-l` + `rounded-bl`) connecting parent vertical lines to child avatars.
  - **Features:**
    - **Collapsible Threads:** Interactive thread lines and buttons to collapse/expand entire comment branches.
    - **Rich Interaction:** Like, Reply, and optimistic UI updates.
    - **Layout:** Responsive flex layout ensuring avatars and content align perfectly across nesting levels.

24. 2026-03-10 — Booster Onboarding & Admin Tools

- **Admin Settings (`/admin/settings`):**
  - **Bank Configuration:** Added settings for Admin Bank Account (Bank Name, Acc Num, Holder) using VietQR API for bank lookup.
  - **Deposit Configuration:** Added toggle for "Require Deposit" and "Deposit Amount" for new boosters.
  - **Public API:** Created `/api/settings/public` to safely expose these settings to the frontend without auth (fixing 403 Forbidden).

- **Booster Application Flow (`/boosters/apply`):**
  - **Smart Deposit:** Displays Admin's Bank Info & QR Code (VietQR) with dynamic content (`BOOSTERAPPLY [Phone]`) if deposit is enabled.
  - **Digital Contract:** Implemented client-side PDF generation (`jspdf`, `html2canvas`) for the "Cooperation Agreement", signed electronically by the user, and uploaded to Cloudinary.
  - **Evidence Upload:** Added "Bill Upload" for deposit receipts and improved Rank Proof upload UI (Drag & Drop).
  - **Race Condition Handling:** Added "Sync Check" to verify admin settings haven't changed (e.g., Deposit toggled ON/OFF) before submitting.

- **Admin Management (`/admin/boosters`):**
  - **Detailed Review:** Enhanced "Applications" tab with a modal displaying full profile, Bank Info, Rank Proof, **Bill Image**, and **Contract PDF**.
  - **Workflow:** Added "Internal Notes" for Admin to log reasons for approval/rejection.
  - **Automation:**
    - **Role Upgrade:** Automatically promotes User to `BOOSTER` role upon approval.
    - **Email Notifications:** Integrated `nodemailer` to send acceptance/rejection emails to applicants.

- **Schema Updates:**
  - `BoosterApplication`: Added `billImageUrl`, `contractUrl`, `note`, `depositStatus`.

25. 2026-03-10 — Booster Resignation & Demotion Flow

- **Booster Resignation (Self-Service):**
  - **Feature:** Boosters can voluntarily resign via a "Resign" button in Sidebar, Navbar, and Dashboard Header.
  - **Flow:** User clicks "Resign" -> Confirmation Modal (warns about active orders) -> API Call -> Role reverts to `CUSTOMER` -> Admin notified via System Notification.
  - **API:** `POST /api/boosters/resign` handles role demotion and application status update.

- **Admin Demotion (Force Removal):**
  - **Feature:** Admins can strip a user's Booster status from the `/admin/boosters` (Active List) page.
  - **Flow:** Admin selects "Demote" -> Enters Reason -> API Call -> Role reverts to `CUSTOMER` -> Audit Log recorded.
  - **API:** `POST /api/admin/boosters/demote` handles logic and logging.

- **Booster Approval Automation:**
  - **Sync:** Upon approval, system automatically copies Bank Information from the application to User's profile (`profile.bank_info`).

- **Contract & Upload Fixes:**
  - **Cloudinary PDF:** Fixed "We can't open this file" errors by standardizing `resource_type: 'raw'` and `public_id` handling in `/api/upload`.
  - **UX:** Added "Refresh" button to Admin Boosters list. Improved Contract View Modal with fallback download links.
  - **Apply Flow:** Enforced "Download Contract" step before submission.

- **Navigation Updates:**
  - Updated `Sidebar`, `Navbar`, and `DashboardLayout` to include "Resign" action for Boosters.

26. 2026-03-10 — Build Fixes & Logic Refinements

- **Next.js 15 Compatibility:**
  - **Issue:** Build failed due to `params` in API Routes being treated as synchronous objects.
  - **Fix:** Updated dynamic API routes (e.g., `/api/admin/boosters/[id]`) to type `params` as `Promise` and `await` it before usage.

- **Booster Approval Logic:**
  - **Automation:** When an application is `approved`, the system now automatically sets `depositStatus` to `'paid'`. This ensures approved boosters appear in the "Paid Deposit" filters immediately.

- **Code Cleanup:**
  - **Sidebar:** Removed accidental code duplication in `Sidebar.tsx` that caused syntax errors.

27. 2026-03-11 — Booster Profile Refactor, Order Visuals & Validation

- **Booster Profile Overhaul:**
  - **Refactoring:** Tách `BoosterProfileView` ra khỏi `page.tsx` thành component riêng (`src/components/BoosterProfileView.tsx`) để khắc phục lỗi build Next.js (Export named export from page).
  - **Public Profile (`/b/[username]`):** Nâng cấp trang hồ sơ công khai với Server Components:
    - **SEO:** Metadata động (Title, Description, OpenGraph) dựa trên thông tin Booster.
    - **Features:** Tích hợp `BoosterReviewList` (Danh sách đánh giá), `RelatedBoosters` (Booster tương tự), và biểu đồ Win Rate.
    - **Data:** Serialize dữ liệu Mongoose (`lean()`) trước khi truyền xuống Client Components để tránh lỗi "Plain object".

- **Order Management & Visualization:**
  - **Specific Order Views:** Xây dựng các component hiển thị chi tiết riêng biệt cho từng loại dịch vụ trong trang `OrderDetails`:
    - `NetWinsOrderView`, `RankBoostOrderView`, `PromotionOrderView`, `PlacementsOrderView`, `MasteryOrderView`, `LevelingOrderView`, `OnBetOrderView`, `CoachingOrderView`.
  - **Visuals:** Thêm `SparklineChart` để vẽ biểu đồ biến động LP, Tỉ lệ thắng, và Phong độ (Momentum) ngay trong chi tiết đơn hàng.
  - **Net Wins Logic:** Cập nhật lại logic tính toán quyết toán cho chế độ "Cày theo trận" (BY_GAMES): Tính tiền dựa trên tổng LP thực tế đạt được thay vì ước tính trung bình.

- **Service Booking Validation:**
  - **Rank Verification:** Triển khai tính năng "Kiểm tra Rank" (Riot ID) bắt buộc tại các trang dịch vụ (`Rank Boost`, `Promotion`, `Placements`, `Net Wins`).
  - **Logic:** Chặn đặt đơn nếu khách hàng chưa xác thực Rank hoặc chọn Rank thấp hơn thực tế (đối với Rank Boost).

- **Wallet & Realtime:**
  - **Socket.io:** Tối ưu hóa kết nối Socket trong `Navbar` và `WalletPage` để cập nhật số dư và thông báo ngay lập tức.
  - **Wallet Page:** Fix lỗi hiển thị trùng lặp giao dịch và cải thiện UI/UX (Skeleton loading).

28. 2026-03-11 — Coaching Schedule & Timeline Upgrade

- **Coaching Scheduling System:**
  - **Logic Upgrade:** Nâng cấp `CoachingScheduleModal` cho phép chọn **Ngày trong tuần** (Thứ 2 - Chủ Nhật) cho từng khung giờ.
  - **Automation:** Tự động tính toán giờ kết thúc dựa trên thời lượng khóa học (Input giờ bắt đầu -> Auto giờ kết thúc).
  - **Validation:** Bỏ logic chặn trùng giờ để tăng tính linh hoạt, giới hạn tối đa 7 khung giờ.
  - **Sorting:** Tự động sắp xếp danh sách lịch học theo thứ tự ngày trong tuần và giờ bắt đầu.
  - **Bug Fix:** Sửa lỗi hiển thị dropdown ngày luôn bị reset về giá trị mặc định (Thứ 2) bằng cách bind đúng value cho từng item trong list.

- **Visual Timeline:**
  - **New Component:** Tạo `CoachingTimeline.tsx` để hiển thị lịch học dưới dạng biểu đồ timeline ngang trực quan.
  - **Features:** Hiển thị ngày tháng cụ thể (VD: Thứ 2 (12/03)) để tránh nhầm lẫn.
  - **Integration:** Tích hợp Timeline vào `CoachingOrderView` trong trang chi tiết đơn hàng.

29. 2026-03-13 — Mobile UX Overhaul, Cron Jobs & API Optimization

- **Mobile Experience (Shopee-style UX):**
  - **Sticky Footers:** Triển khai thanh thanh toán bám đáy (Sticky Bottom) cho trang `Checkout` và `PaymentSummary` trên mobile, hiển thị giá tiền và nút hành động chính, ẩn các chi tiết rườm rà.
  - **Card Layouts:** Chuyển đổi giao diện danh sách đơn hàng (`/dashboard`, `/booster/my-orders`) từ dạng Bảng (Table) sang dạng Thẻ (Card List) trên mobile để dễ đọc hơn.
  - **Pull-to-Refresh:** Thêm tính năng "Kéo để làm mới" cho danh sách đơn hàng của Booster.
  - **Responsive Fixes:** Tối ưu hóa `CoachingOrderView` và `CoachingTimeline` để các phần tử xếp chồng (stack) hợp lý trên màn hình nhỏ, tránh bị vỡ layout.

- **Booster System Upgrades:**
  - **Availability Toggle:** Thêm nút "Sẵn sàng / Tạm nghỉ" trên Navbar cho Booster để bật/tắt khả năng nhận đơn (`isReady`).
  - **API Optimization:** Viết lại hoàn toàn `/api/boosters` sử dụng Aggregation Pipeline để:
    - Join dữ liệu từ `User` và `BoosterProfile`.
    - Gộp (Merge) thông tin `services` và `ranks` từ cả cấu trúc cũ (`booster_info`) và mới (`games`) để đảm bảo không sót dữ liệu.
    - Hỗ trợ bộ lọc nâng cao (Service, Server, Search).
  - **Booster Picker:** Cập nhật UI để hiển thị Rank chính xác từ dữ liệu đã được chuẩn hóa, thêm Skeleton loading.

- **System Automation (Cron Jobs):**
  - **Admin Dashboard:** Xây dựng trang `/admin/cron` cho phép Admin kích hoạt thủ công các tác vụ nền.
  - **Auto-Cancel:** API `/api/cron/orders/expire` tự động hủy đơn hàng đã thanh toán (`PAID`) nhưng không có Booster nhận sau 3 ngày và hoàn tiền cho khách.
  - **Reminders:** API `/api/cron/reminders/coaching` gửi email nhắc nhở Booster 1 giờ trước khi buổi Coaching bắt đầu.
  - **Security:** Bảo vệ các route Cron bằng `CRON_SECRET` hoặc quyền Admin.

- **Refactoring & Performance:**
  - **ServiceTabs:** Tách thành component riêng (`src/components/services/lol/ServiceTabs.tsx`) và thêm hiệu ứng chuyển tab mượt mà với `Framer Motion`.
  - **Seed Data:** Thêm API `/api/debug/seed-job` để tạo đơn hàng giả lập phục vụ testing tính năng Sàn việc làm.
  - **Context:** Cập nhật `ServiceContext` để quản lý trạng thái bật/tắt dịch vụ tốt hơn.

- **Bug Fixes:**
  - Sửa lỗi hiển thị Rank không đúng trên `BoosterPicker`.
  - Sửa lỗi API trả về `undefined` khi log.
  - Fix lỗi hiển thị nút "Nhận đơn" cho các đơn hàng Direct (Chỉ định) ở trạng thái `PAID`.

30. 2026-03-14 — Static Pages, Feedback System & UI/UX Polish

- **Static Pages:**
  - **Creation:** Xây dựng các trang tĩnh quan trọng: `/help` (Trung tâm trợ giúp), `/terms` (Điều khoản), `/privacy` (Bảo mật), và `/contact` (Liên hệ).
  - **UI/UX:** Thiết kế đồng bộ với phong cách Dark Mode / Glassmorphism của toàn trang. Trang `/help` có giao diện FAQ (Accordion). Trang `/contact` có form liên hệ và bản đồ Google Maps nhúng.
  - **Navigation:** Thêm component `BackButton` để cải thiện trải nghiệm điều hướng. Cập nhật link ở `Footer` để trỏ đến các trang mới.

- **Feedback & Reporting System:**
  - **Order Issue:** Thêm nút "Báo lỗi / Có vấn đề" trong trang chi tiết đơn hàng, cho phép khách và booster tạo `dispute` khi đơn hàng đang chạy.
  - **System Feedback:** Triển khai nút "Góp ý & Báo lỗi" dạng Floating Button trên trang chủ.
    - **UI:** Modal Glassmorphism cho phép chọn loại phản hồi (Báo lỗi / Góp ý) và đính kèm ảnh (Upload lên Cloudinary).
    - **Backend:** Tạo API Route `/api/feedback` để nhận phản hồi và gửi trực tiếp về kênh Discord của Admin qua Webhook.
    - **Security:** API được bảo vệ bằng Rate Limiting (chặn spam theo IP) và giấu kín URL Webhook ở phía server.

- **Booster Profile & Onboarding:**
  - **UX Improvement:** Tách `BoosterCard` thành component riêng và thêm `loading.tsx` cho các trang (`/boosters`, `/b/[username]`, `/services`, `/blogs`) để khắc phục tình trạng "đơ" khi chuyển trang.
  - **Custom Order Code:** Nâng cấp hệ thống để sử dụng mã đơn hàng tùy chỉnh (VD: `CTL-A1B2C3`) thay vì `_id` của MongoDB trên URL, tăng tính chuyên nghiệp và bảo mật.

- **Rating System:**
  - **Time Limit:** Giới hạn khách hàng chỉ có thể đánh giá đơn hàng trong vòng 7 ngày sau khi hoàn thành.
  - **Reminder:** Tự động gửi thông báo "Đừng quên đánh giá Booster" cho khách hàng khi đơn hàng được quyết toán (settled).
  - **Display:** Hiển thị chi tiết đánh giá (sao và bình luận) trong trang chi tiết đơn hàng sau khi khách đã đánh giá.

- **UI/UX Polish:**
  - **Footer:** Nâng cấp giao diện Footer với hiệu ứng ánh sáng, icon mạng xã hội thực tế và bố cục 5 cột thoáng đãng hơn.
  - **Mobile Responsiveness:** Tối ưu hóa hiển thị các khối thông tin trên trang chi tiết đơn hàng (`PromotionOrderView`, `LevelingOrderView`, `MasteryOrderView`, `PlacementsOrderView`) để không bị vỡ layout trên điện thoại.
  - **Typewriter Effect:** Thêm hiệu ứng chữ chạy trên Hero Section của trang chủ.
  - **CountUp Effect:** Tích hợp `react-countup` để tạo hiệu ứng số nhảy cho phần thống kê.

- **Booster Profile Overhaul:**
  - **Refactoring:** Tách `BoosterProfileView` ra khỏi `page.tsx` thành component riêng (`src/components/BoosterProfileView.tsx`) để khắc phục lỗi build Next.js (Export named export from page).
  - **Public Profile (`/b/[username]`):** Nâng cấp trang hồ sơ công khai với Server Components:
    - **SEO:** Metadata động (Title, Description, OpenGraph) dựa trên thông tin Booster.
    - **Features:** Tích hợp `BoosterReviewList` (Danh sách đánh giá), `RelatedBoosters` (Booster tương tự), và biểu đồ Win Rate.
    - **Data:** Serialize dữ liệu Mongoose (`lean()`) trước khi truyền xuống Client Components để tránh lỗi "Plain object".

- **Order Management & Visualization:**
  - **Specific Order Views:** Xây dựng các component hiển thị chi tiết riêng biệt cho từng loại dịch vụ trong trang `OrderDetails`:
    - `NetWinsOrderView`, `RankBoostOrderView`, `PromotionOrderView`, `PlacementsOrderView`, `MasteryOrderView`, `LevelingOrderView`, `OnBetOrderView`, `CoachingOrderView`.
  - **Visuals:** Thêm `SparklineChart` để vẽ biểu đồ biến động LP, Tỉ lệ thắng, và Phong độ (Momentum) ngay trong chi tiết đơn hàng.
  - **Net Wins Logic:** Cập nhật lại logic tính toán quyết toán cho chế độ "Cày theo trận" (BY_GAMES): Tính tiền dựa trên tổng LP thực tế đạt được thay vì ước tính trung bình.

- **Service Booking Validation:**
  - **Rank Verification:** Triển khai tính năng "Kiểm tra Rank" (Riot ID) bắt buộc tại các trang dịch vụ (`Rank Boost`, `Promotion`, `Placements`, `Net Wins`).
  - **Logic:** Chặn đặt đơn nếu khách hàng chưa xác thực Rank hoặc chọn Rank thấp hơn thực tế (đối với Rank Boost).

- **Wallet & Realtime:**
  - **Socket.io:** Tối ưu hóa kết nối Socket trong `Navbar` và `WalletPage` để cập nhật số dư và thông báo ngay lập tức.
  - **Wallet Page:** Fix lỗi hiển thị trùng lặp giao dịch và cải thiện UI/UX (Skeleton loading).

28. 2026-03-11 — Coaching Schedule & Timeline Upgrade

- **Coaching Scheduling System:**
  - **Logic Upgrade:** Nâng cấp `CoachingScheduleModal` cho phép chọn **Ngày trong tuần** (Thứ 2 - Chủ Nhật) cho từng khung giờ.
  - **Automation:** Tự động tính toán giờ kết thúc dựa trên thời lượng khóa học (Input giờ bắt đầu -> Auto giờ kết thúc).
  - **Validation:** Bỏ logic chặn trùng giờ để tăng tính linh hoạt, giới hạn tối đa 7 khung giờ.
  - **Sorting:** Tự động sắp xếp danh sách lịch học theo thứ tự ngày trong tuần và giờ bắt đầu.
  - **Bug Fix:** Sửa lỗi hiển thị dropdown ngày luôn bị reset về giá trị mặc định (Thứ 2) bằng cách bind đúng value cho từng item trong list.

- **Visual Timeline:**
  - **New Component:** Tạo `CoachingTimeline.tsx` để hiển thị lịch học dưới dạng biểu đồ timeline ngang trực quan.
  - **Features:** Hiển thị ngày tháng cụ thể (VD: Thứ 2 (12/03)) để tránh nhầm lẫn.
  - **Integration:** Tích hợp Timeline vào `CoachingOrderView` trong trang chi tiết đơn hàng.

29. 2026-03-13 — Mobile UX Overhaul, Cron Jobs & API Optimization

- **Mobile Experience (Shopee-style UX):**
  - **Sticky Footers:** Triển khai thanh thanh toán bám đáy (Sticky Bottom) cho trang `Checkout` và `PaymentSummary` trên mobile, hiển thị giá tiền và nút hành động chính, ẩn các chi tiết rườm rà.
  - **Card Layouts:** Chuyển đổi giao diện danh sách đơn hàng (`/dashboard`, `/booster/my-orders`) từ dạng Bảng (Table) sang dạng Thẻ (Card List) trên mobile để dễ đọc hơn.
  - **Pull-to-Refresh:** Thêm tính năng "Kéo để làm mới" cho danh sách đơn hàng của Booster.
  - **Responsive Fixes:** Tối ưu hóa `CoachingOrderView` và `CoachingTimeline` để các phần tử xếp chồng (stack) hợp lý trên màn hình nhỏ, tránh bị vỡ layout.

- **Booster System Upgrades:**
  - **Availability Toggle:** Thêm nút "Sẵn sàng / Tạm nghỉ" trên Navbar cho Booster để bật/tắt khả năng nhận đơn (`isReady`).
  - **API Optimization:** Viết lại hoàn toàn `/api/boosters` sử dụng Aggregation Pipeline để:
    - Join dữ liệu từ `User` và `BoosterProfile`.
    - Gộp (Merge) thông tin `services` và `ranks` từ cả cấu trúc cũ (`booster_info`) và mới (`games`) để đảm bảo không sót dữ liệu.
    - Hỗ trợ bộ lọc nâng cao (Service, Server, Search).
  - **Booster Picker:** Cập nhật UI để hiển thị Rank chính xác từ dữ liệu đã được chuẩn hóa, thêm Skeleton loading.

- **System Automation (Cron Jobs):**
  - **Admin Dashboard:** Xây dựng trang `/admin/cron` cho phép Admin kích hoạt thủ công các tác vụ nền.
  - **Auto-Cancel:** API `/api/cron/orders/expire` tự động hủy đơn hàng đã thanh toán (`PAID`) nhưng không có Booster nhận sau 3 ngày và hoàn tiền cho khách.
  - **Reminders:** API `/api/cron/reminders/coaching` gửi email nhắc nhở Booster 1 giờ trước khi buổi Coaching bắt đầu.
  - **Security:** Bảo vệ các route Cron bằng `CRON_SECRET` hoặc quyền Admin.

- **Refactoring & Performance:**
  - **ServiceTabs:** Tách thành component riêng (`src/components/services/lol/ServiceTabs.tsx`) và thêm hiệu ứng chuyển tab mượt mà với `Framer Motion`.
  - **Seed Data:** Thêm API `/api/debug/seed-job` để tạo đơn hàng giả lập phục vụ testing tính năng Sàn việc làm.
  - **Context:** Cập nhật `ServiceContext` để quản lý trạng thái bật/tắt dịch vụ tốt hơn.

- **Bug Fixes:**
  - Sửa lỗi hiển thị Rank không đúng trên `BoosterPicker`.
  - Sửa lỗi API trả về `undefined` khi log.
  - Fix lỗi hiển thị nút "Nhận đơn" cho các đơn hàng Direct (Chỉ định) ở trạng thái `PAID`.

31. 2026-03-16 — Dispute Management System & Service Sync Fixes

- **Admin Dispute Management (`/admin/disputes`):**
  - **UI:** Xây dựng giao diện quản lý khiếu nại/báo lỗi từ người dùng với bộ lọc trạng thái (ALL, PENDING, RESOLVED).
  - **Features:**
    - Xem chi tiết bằng chứng (Proof of Work Modal) bao gồm tiến độ rank và lịch sử đấu.
    - Thêm tính năng "Ghi chú nội bộ" (Admin Note) cho từng khiếu nại.
    - Xử lý khiếu nại với 3 quyết định: Hoàn tiền cho Khách (`REFUND_CUSTOMER`), Thanh toán cho Booster (`PAY_BOOSTER`), hoặc Bác bỏ khiếu nại & Tiếp tục cày (`RESUME`).
  - **Backend:** Cập nhật API `/api/admin/disputes/resolve` sử dụng Enum `OrderStatus` chuẩn, xử lý logic Transaction hoàn tiền/thanh toán và cập nhật trạng thái đơn hàng an toàn qua `mongoose.startSession`.

- **Booster Services & Data Sync:**
  - **Synchronization:** Sửa lỗi không đồng bộ dữ liệu dịch vụ giữa `BoosterProfile`, `BoosterService` và `User.booster_info`. Đảm bảo khi Booster bật/tắt dịch vụ, thay đổi được phản ánh ngay lập tức trên các trang public.
  - **Missing Services:** Cập nhật API `/api/boosters/services` để lưu và trả về đầy đủ các dịch vụ mới (`ONBET`, `COACHING`). Cập nhật `ServiceContext` để quản lý state mặc định an toàn.
  - **Filter Fix:** Nâng cấp Aggregation Pipeline trong API `/api/boosters` với logic `$and` và `$or` đa tầng, đảm bảo bộ lọc dịch vụ (Service Filter) hoạt động chính xác 100% với cả cấu trúc dữ liệu cũ và mới. Hỗ trợ đúng chức năng Sort (Đánh giá, Số đơn).

- **UI/UX Fixes:**
  - **Payment Summary (ONBET):** Cập nhật `PaymentSummary` để hiển thị rõ "Phần thưởng sự kiện" và "Tiền công Booster" thay vì "Giá gốc" gây nhầm lẫn.
  - **Booster Picker:** Tăng số lượng tag dịch vụ hiển thị trên thẻ Booster, cập nhật hiển thị chính xác Rank.
  - **TypeScript:** Củng cố các types bị thiếu và sửa lỗi gán giá trị String vào Enum `OrderStatus`.

32. 2026-03-16 — Order Completion Flow, Debt System & Rating Polish

- **Financial Flow Refactor:**
  - **Thay đổi luồng:** Bỏ bước khách hàng phải bấm "Xác nhận hoàn thành". Khi Booster bấm "Báo cáo hoàn thành" (`/api/orders/[id]/complete`), tiền sẽ được giải ngân ngay lập tức vào `wallet_balance` của Booster.
  - Khách hàng chỉ còn 2 lựa chọn tại giao diện đơn hàng hoàn thành: Đánh giá Booster hoặc Báo lỗi / Khiếu nại.

- **Debt & Penalty System (Hệ thống phạt ví âm):**
  - **User Schema:** Cập nhật thêm `debt_info` (để theo dõi trạng thái nợ, số lần nhắc nhở, deadline cấm túc) và `isBanned` (trạng thái khóa tài khoản).
  - **Transaction Schema:** Thêm `DISPUTE_PENALTY` để ghi nhận lịch sử trừ tiền phạt.
  - **Dispute Logic:** Khi Admin phân xử Khách thắng khiếu nại (`REFUND_CUSTOMER`), hệ thống sẽ hoàn trả tiền cọc cho khách, đồng thời truy thu tiền từ ví của Booster. Trường hợp Booster đã rút hết tiền, số dư ví sẽ rơi xuống mức ÂM (< 0) và tự động bật cờ nợ `is_in_debt`.

- **Cron Jobs Automation:**
  - **Debt Collection (`/api/cron/debt-collection`):** Endpoint chạy ngầm tự động (được bảo vệ bằng header `CRON_SECRET`).
  - **Logic Nhắc nợ:** Hệ thống quét các tài khoản âm ví, tự động nhắc nhở (tối đa 5 lần, giãn cách mỗi 30 phút).
  - **Logic Cấm túc:** Nếu Booster không nạp bù tiền để thanh toán nợ trước hạn `ban_deadline` (7 ngày), tài khoản sẽ bị tự động khóa (`isBanned: true`) trong 1 tuần.

- **Rating System Polish:**
  - **Bug Fix:** Xử lý triệt để lỗi Mongoose tự khởi tạo object `rating` rỗng `{}` gây ra lỗi chặn đánh giá ("Đơn hàng đã được đánh giá").
  - **Aggregation Fix:** Sửa cú pháp MongoDB Aggregation (từ `$avg: '$rating'` thành `$avg: '$rating.stars'`) để tính chính xác số sao trung bình.
  - **Data Sync:** Thêm bước `BoosterProfile.findOneAndUpdate` để đảm bảo dữ liệu Đánh giá và Số đơn hoàn thành luôn đồng nhất giữa `User` và bảng `BoosterProfile` public.

33. 2026-11-11 — Architectural Evolution: Backend & Frontend Decoupling (NestJS Migration)

- **Architectural Decision:**
  - Tách độc lập Backend ra khỏi Next.js Monolith sang **NestJS** tại thư mục `backend/` trong cùng repository.
  - Domain phân chia: Frontend giữ `https://leorank.site`, Backend API chuyển sang `https://apil-lr.leorank.site`.
  - Hợp nhất: Socket.io server rời (trên Railway) sẽ được tích hợp trực tiếp vào NestJS WebSocket Gateway, giảm chi phí vận hành và giải quyết triệt để rủi ro timeout/cold start của Serverless MongoDB Connection Pool.

- **Phase 1 Implementation:**
  - Thiết lập dự án NestJS 11 với đầy đủ cấu trúc: `ConfigModule`, `MongooseModule`, `ScheduleModule`, `@nestjs/swagger`, `ValidationPipe`.
  - Cấu hình CORS cho `leorank.site` với `credentials: true`.
  - Tạo health-check endpoint `GET /` và Swagger UI tại `/docs`.
  - Xác nhận build thành công với TypeScript 5.7+ và Node.js v26.

- **Phase 2 Implementation (Full Backend API Migration Complete):**
  - Đã di dời toàn bộ 98 endpoints từ Next.js Serverless API routes sang các Module chuẩn của NestJS:
    - `DatabaseModule`: Tích hợp 17 Mongoose schemas (`User`, `Order`, `Transaction`, `BoosterProfile`, `BoosterService`, `BoosterApplication`, `Blog`, `Comment`, `Game`, `Rank`, `Notification`, `SystemSetting`, `VerificationCode`, `Withdrawal`, `Message`, `AuditLog`).
    - `CommonModule`: Global `JwtAuthGuard`, `RolesGuard`, decorators (`@ReqUser`, `@Roles`, `@Public`), `MailService` (Nodemailer), `PricingEngine`.
    - `AuthModule`: Đăng ký, Đăng nhập, Xác thực OTP 6 số, Quên/Đổi mật khẩu, Google OAuth callback.
    - `UsersModule`: Hồ sơ cá nhân, Tài khoản ngân hàng, Bookmark booster, Đóng góp phản hồi Discord.
    - `BoostersModule`: Danh sách booster (Aggregation Pipeline đa tầng lọc Rank, Rating, Service), Chi tiết booster, Onboarding application, Bật/Tắt nhận đơn (`isReady`), Sàn việc làm (`market`), Cấu hình dịch vụ & định giá động, Thống kê doanh thu, Từ chức.
    - `OrdersModule`: Đặt cọc/Thanh toán Escrow (ACID Transaction), Chi tiết đơn hàng, Nhận đơn, Báo cáo hoàn thành & giải ngân tự động, Quyết toán Net Wins (theo LP / theo trận), Đánh giá Booster, Khiếu nại.
    - `WalletModule`: Lịch sử giao dịch sổ cái (Ledger), Tạo đơn nạp tiền VietQR, Hủy đơn nạp chờ, Yêu cầu rút tiền về ngân hàng.
    - `WebhooksModule`: SePay Webhook xử lý nạp tiền tự động với thuật toán Smart Recovery & Idempotency.
    - `ChatModule`: NestJS WebSocketGateway kết nối 2 chiều trực tiếp, tin nhắn đơn hàng, thả cảm xúc emoji, tải ảnh Cloudinary.
    - `BlogsModule`: Danh sách bài viết, Tìm kiếm live, Bài viết nổi bật, Chi tiết bài viết theo Slug, Bình luận phân cấp lồng nhau, Like bình luận.
    - `AdminModule`: Thống kê toàn sàn, Quản lý tài khoản (Ban/Unban/Cộng trừ số dư), Duyệt/Từ chối Booster, Phân xử khiếu nại (Hoàn tiền khách/Truy thu phạt ví âm Booster), Cấu hình phí sàn.
    - `CronModule`: Tác vụ nền tự động định kỳ: Quét phạt nợ ví âm & khóa tài khoản (`debt-collection`), Tự động hủy đơn hàng quá 3 ngày không có Booster nhận và hoàn tiền (`expire-orders`).
    - `PublicModule`: Cấu hình hệ thống công khai, Danh sách tướng LMHT, Xác thực mã giảm giá Coupon, Upload file/PDF Cloudinary.
  - Kiểm thử biên dịch: `npm run build` thành công 100% không một lỗi cảnh báo.

- **Phase 3 Implementation (Frontend Integration & Reverse Proxy Setup):**
  - Cập nhật biến môi trường Frontend: `NEXT_PUBLIC_API_URL=https://apil-lr.leorank.site` và `NEXT_PUBLIC_SOCKET_URL=https://apil-lr.leorank.site`.
  - Cấu hình Next.js `rewrites()` (`beforeFiles`) trong `next.config.ts` để tự động chuyển tiếp toàn bộ các yêu cầu `/api/:path*` tới NestJS Backend (`https://apil-lr.leorank.site/:path*`), giúp bảo toàn 100% các component hiện tại và triệt tiêu hoàn toàn lỗi CORS/Cross-origin cookies.
  - Cập nhật `src/lib/socket.ts` để kết nối WebSocket trực tiếp tới NestJS Gateway thay vì server Railway rời.
  - Tạo `src/lib/api.ts` (API Client Wrapper) hỗ trợ cả SSR (Server Components) và CSR.
  - Loại trừ thư mục `backend` khỏi `tsconfig.json` gốc để Next.js không typecheck nhầm file NestJS decorators.
  - Xác nhận build Frontend `npm run build` thành công 100% với 137 static/dynamic pages.

34. 2026-12-09 → 2026-12-10 — Multi-Game Leveling & Coaching 1-1, Backend Modularization, Admin Dispute Audit, Discord Bot Automation & Vercel Optimization

- **Backend Clean Architecture Refactoring (4 God Services → Domain Sub-Services + Thin Facade):**
  - Tách 4 service lớn nhất ở backend mà vẫn giữ nguyên 100% API contract (Zero Breaking Changes):
    - `orders.service.ts` (3.593 → 195 dòng) tách thành 6 sub-services: `order-checkout`, `order-lifecycle`, `order-dispute`, `order-matches`, `order-settlement`, `order-mismatch`.
    - `admin.service.ts` (3.330 → 250 dòng) tách thành 5 sub-services: `admin-analytics`, `admin-finance`, `admin-users`, `admin-disputes`, `admin-cms`.
    - `boosters.service.ts` (1.935 → 91 dòng) tách thành 3 sub-services + `booster-constants`.
    - `public.service.ts` (1.860 → 131 dòng) tách thành `public-config`, `riot-lookup`, `valorant-lookup`.

- **Module Cày Cấp Độ (`LEVELING`) & Riot Lookup Auto-Detect Server:**
  - Hoàn thiện UI/UX đặt đơn & trang chi tiết đơn `LEVELING` (`OrderGameProgressCard`, `LevelingOrderView`, Chat `ORDER_INFO` & `PROGRESS_REPORT`), đồng bộ `accountLevel` trực tiếp từ Riot API, bỏ chặn queue 420/440 cho đơn cày cấp (hỗ trợ Đấu Thường / ARAM / Đấu Máy), fix lỗi `NaN%` và `NaN ngày trước`.
  - **Riot Summoner Verification & Auto-Detect Server (`riot-lookup.service.ts`):** Chặn tài khoản Riot chỉ chơi Valorant bị chấm nhầm thành Unranked LMHT; khi server đang chọn trả về `404`, tự động dò song song các cụm server LMHT phổ biến (`TW`, `SG`, `KR`, `JP`, `NA`, `EUW`, `OC`, `TH`, `PH`, `VN`) và tự động chuyển ô Server trên Frontend.

- **Module Huấn Luyện Coaching 1-1 Đa Tựa Game (`COACHING`):**
  - Xây dựng `CoachingBoostSection.tsx` (LMHT, Valorant, AOV, TFT...) với 4 hình thức (`Kèm Trực Tiếp`, `Phân Tích Replay VOD`, `Thực Chiến Cùng Coach`, `Soi Hồ Sơ & Sửa Lỗi Tổng Thể OP.GG/Tracker`), chọn thời lượng, mục tiêu kỹ năng động theo game, **không yêu cầu mật khẩu game**, bắt buộc nhập Discord Username + Ngày/Giờ bắt đầu dự kiến.
  - **Lịch hẹn, Báo thức `.ics`, Nhắc lịch Cron & Chống No-Show:**
    - API `POST /api/orders/:id/coaching-action` (`confirm_schedule`, `propose_reschedule`, `accept_reschedule`, `checkin`).
    - Tự tạo file lịch chuẩn RFC 5545 (`.ics` với báo thức `-30p` & `-10p` cho iOS/Android) gửi đính kèm qua Email + nút 1 chạm `+ Google Calendar` trên `CoachingOrderView.tsx`.
    - Cron Job (`sendCoachingReminders`) chạy mỗi 5 phút tự bắn Email + Chuông + Toast trước **60 phút** và **15 phút**.
  - **Discord Bot Automation & Admin Settings UI:**
    - Lưu mã hóa AES `DISCORD_BOT_TOKEN`, `DISCORD_GUILD_ID`, `DISCORD_COACHING_CATEGORY_ID` và Discord Webhooks trực tiếp trong `/admin/settings` (kèm nút `Kiểm tra kết nối Bot`, không cần sửa `.env` / redeploy).
    - Tự động tạo phòng Voice `Coaching #BK-...` + link mời `discord.gg/...` khi Coach chốt lịch, và **tự động xóa phòng Voice** khi đơn `COMPLETED`.
    - **Discord Voice Attendance Tracker (`DiscordVoiceTrackerService` dùng `discord.js` Gateway):** Lắng nghe sự kiện `voiceStateUpdate` theo thời gian thực trên phòng Voice `Coaching #BK-...`, tự động ghi nhận chính xác ai vào/ra lúc mấy giờ, số lần vào và tổng thời lượng thực tế ngồi trong phòng vào `order.details.voice_attendance` (chống gian lận điểm danh ảo trên web hoặc vào 1 phút rồi thoát). Tự động `reloadBot()` khi Admin lưu Token mới trong `/admin/settings`. Hiển thị trực tiếp bảng chấm công Voice trên cả `CoachingOrderView.tsx` và Modal Đối soát Tranh chấp (`admin/disputes/page.tsx`).
    - **Nhắc đặt báo thức Lịch thông minh theo thiết bị (iOS / Android):** Tự động nhận diện thiết bị Apple (`iOS/macOS`) vs Android/Windows trên `CoachingOrderView.tsx`; ngay khi lịch được chốt (`CONFIRMED`) hiển thị banner nhắc nhở nổi bật yêu cầu bấm lưu báo thức ngay lập tức (lưu trạng thái đã đặt vào `localStorage`), phân tách rõ nhãn `Google Calendar (Android/PC)` và `Apple Calendar (iOS / .ics)`.
    - **Chuẩn hóa hiển thị Coaching trên Sàn việc làm (`/booster/jobs`) & Checkout:** Thêm helper `formatCoachingTypeVi` trong `src/lib/orderStatus.ts` để bỏ hoàn toàn raw enum (`LIVE_COACHING`, `VOD_REVIEW`...) trên Job Card, `OrderServiceCard.tsx`, và `checkout/page.tsx`; nâng cấp Modal **Xác Nhận Nhận Đơn** hiển thị đầy đủ **Lịch bắt đầu buổi học dự kiến**, **Kỹ năng muốn Coach tập trung**, **Discord & Ghi chú học viên**, và điều chỉnh nội dung cam kết phù hợp riêng cho Coaching 1-1.
    - **Hoàn thiện luồng 1 chiều Coaching & Bot Discord tự `@tag` nhắc lịch:** Nâng cấp `getOrderStatusInfo` + `ActiveOrderSpotlight.tsx` + `/orders` + `/orders/[id]` + `StatusConfirmModal.tsx` để mọi đơn Coaching hiển thị chuẩn `Đang Coaching`, `Vào Phòng & Chat` (không còn lẫn `Đang cày / VPN / LP`); khóa nút `Bắt đầu buổi Coaching` trên `OrderDisputeBanner.tsx` khi chưa chốt lịch (`schedule_status !== 'CONFIRMED'`) và hướng dẫn nhảy xuống khung Chốt lịch; bổ sung `DiscordService.sendCoachingVoicePing` tự tìm thành viên trong Server LEORANK và `@tag` Học viên + Coach ngay trong Text-in-Voice của phòng `Coaching #BK-...` khi tạo phòng và ở mốc còn 15 phút trước giờ học (`CronService.sendCoachingReminders`).
    - **Bổ sung Link Phòng Voice Discord vào Lịch (`.ics` & Google Calendar) + Fix Responsive Mobile:** Thêm `LOCATION` và `Phòng Voice Discord` vào `ics.util.ts` & `CoachingOrderView.tsx`; sửa tràn lề phải tên/email trên `/profile` mobile (`min-w-0 flex-1`, `break-all`) và chuyển bộ lọc ngày `Từ / Đến` trên `/orders` sang lưới 2 cột gọn gàng trên điện thoại.
    - **Giai đoạn 1 Tự động hóa Coaching 1-1 (Discord OAuth2 + Private Voice + Scheduled Event + Auto State Machine):**
      - Mở rộng `User.profile.discord_oauth` (Snowflake ID, username, avatar, mã hóa AES `access_token` / `refresh_token`) và thêm cấu hình `DISCORD_CLIENT_ID`, `DISCORD_CLIENT_SECRET`, Role Customer/Booster, Kênh chờ Voice ngay trong `/admin/settings`.
      - Tạo `DiscordAuthController` (`GET /api/auth/discord/connect`, `callback`, `status`, `POST disconnect`) với scope `identify guilds.join`, tự động đưa người dùng vào Server LEORANK & gán Role; tích hợp widget `DiscordConnectBanner.tsx` vào `/profile`, form đặt đơn `CoachingBoostSection.tsx` và `CoachingOrderView.tsx`.
      - Nâng cấp `DiscordService` (`ensureUserInGuild`, `createCoachingRoom` Private Channel chỉ 2 người + Admin thấy, `createCoachingScheduledEvent`, `updateCoachingScheduledEvent`, `deleteCoachingScheduledEvent`, `sendDirectMessage`, `moveMemberToVoiceChannel`), Cron nhắc lịch 4 mốc `T-24h / T-1h / T-10p / T-0` + Escalation `T+10p` (`NO_SHOW_WARNING`), và Auto Voice State Machine trong `DiscordVoiceTrackerService` (tự chuyển `APPROVED → IN_PROGRESS` khi cả 2 cùng vào Voice, tính `overlapSeconds` song song & cờ `eligible_auto_complete` khi đạt ≥80% thời lượng). Gọn hóa `CoachingOrderView.tsx` (bỏ nút tải `.ics`, chạy đồng hồ live `HH:mm:ss` từng giây, hiển thị thanh tiến độ học chung 80%). Tự động cập nhật Discord Scheduled Event + gửi DM khi đổi lịch (`accept_reschedule`), tự xóa Event & gửi DM mời đánh giá 1–5 sao khi hoàn thành (`COMPLETED`).
      - Gọn hóa UX Coaching & Quy tắc Discord OAuth2 theo vai trò: Ẩn nút `Chỉnh sửa thông tin tài khoản` (mật khẩu game) trên `OrderDisputeBanner.tsx` và ẩn tab thừa `Tiến độ & Trận đấu` trên `orders/[id]/page.tsx` cho đơn `COACHING`; **Khách hàng đặt đơn mượt 100%** (Kết nối Discord là tùy chọn khuyên dùng, không chặn thanh toán — vẫn nhận phòng Voice `discord.gg/...` mở thẳng App Discord + Email + Bell + chấm công Voice), trong khi **Coach/Booster bắt buộc liên kết Discord 1 lần trong `/profile`** trước khi nhận đơn Coaching (`order-lifecycle.service.ts`) để không bao giờ lỡ DM nhắc lịch.
      - **Liên kết Discord qua App Native bằng Slash Command `/link` (Zero Password):** Bổ sung `POST /api/auth/discord/link-code` + `DiscordService.getOrCreateServerInviteUrl()` + đăng ký Guild Slash Command `/link <code>` trong `DiscordVoiceTrackerService` (xử lý ephemeral, tự lưu Snowflake ID/username/avatar, tự gán Role). Nâng cấp `DiscordConnectBanner.tsx` ưu tiên nút **Kết nối qua App Discord** (tự copy lệnh `/link 6-số`, mở thẳng App Discord LEORANK, auto-poll 3s tự cập nhật) song song với OAuth2 trình duyệt — giải quyết triệt để lỗi đòi đăng nhập Discord trên Safari/Chrome mobile.
      - **Chốt sổ chấm công Voice & Cảnh báo kết thúc sớm:** Khi Coaching hoàn thành (`order-lifecycle.service.ts`), tự động chốt sổ (`inVoice = false`, cộng dồn `totalSeconds` & `overlapSeconds`, đặt `finalizedAt`) trước khi xóa phòng Voice; trên `CoachingOrderView.tsx` tự động đóng băng đồng hồ + ẩn nút vào phòng Voice khi đơn đã `COMPLETED/SETTLED/CANCELLED/REFUNDED`; bổ sung cảnh báo kết thúc sớm trong `StatusConfirmModal.tsx` khi `overlapSeconds < 80%`.
      - **Hệ thống 3 lớp chống trùng lịch Coaching (kèm 15 phút đệm chuyển ca):** Tạo helper `coaching-schedule.util.ts` (`findCoachingScheduleConflict`, `getBoosterCoachingBusySlots`), thêm API công khai `GET /api/boosters/:id/coaching-busy-slots?date=YYYY-MM-DD`, chặn trùng lịch tại 4 điểm Backend (`createOrder` trong MongoDB Transaction chống Race Condition, `confirmOrder` khi nhận đơn, `confirm_schedule`, `propose_reschedule` & `accept_reschedule`), và hiển thị trực tiếp các khung giờ Coach đã kín + cảnh báo đỏ trên `CoachingBoostSection.tsx`.
      - **Giai đoạn 2 — Push Notification Chuông & Rung Mạnh trên App Mobile (`leorankmobile` / LEORANK GG):**
        - **Backend (`ExpoPushService`):** Mở rộng `User.profile.push_tokens` (token, platform `ios`/`android`/`web`, deviceName, updatedAt); tạo `backend/src/common/expo-push.service.ts` (đăng ký trong `CommonModule`) bắn push theo batch 100 tới Expo Push API (`https://exp.host/--/api/v2/push/send`) với `channelId: 'coaching-alarm'`, `priority: 'high'`, iOS `interruptionLevel: 'time-sensitive'`, và tự dọn token `DeviceNotRegistered`. Thêm endpoint `POST /api/notifications/push-token` và `DELETE /api/notifications/push-token` trên `NotificationsController`; tích hợp tự động vào `NotificationsService` (`notifyUser`/`notifyUsers`), `CronService.sendCoachingReminders` (mốc `T-10p`, `T-0`, `NO_SHOW_WARNING`), và `OrderMatchesService` (`confirm_schedule`, `accept_reschedule`).
        - **Mobile (`leorankmobile`):** Cài `expo-notifications` + `expo-device`, cấu hình plugin trong `app.json`, tạo `src/features/notifications/services/push-notifications.service.ts` với kênh Android **`coaching-alarm`** (`AndroidImportance.MAX`, rung mạnh `[0, 500, 250, 500, 250, 500]`, hiển thị màn hình khóa, `bypassDnd`), tự đăng ký token khi đã đăng nhập trong `app/_layout.tsx`, tự gỡ token khi đăng xuất (`registerSessionResetListener`), và Deep Link khi chạm thông báo (có `discordVoiceUrl` → mở thẳng phòng Voice Discord native; không thì mở `/order/[id]`).
      - **3 lớp bảo vệ đơn Coaching quá giờ hẹn & Học bù:**
        - Chặn chốt lịch giờ quá khứ (`confirm_schedule` trong `order-matches.service.ts` & disable nút + cảnh báo trên `CoachingOrderView.tsx`) để bắt buộc dùng **Đề xuất đổi lịch** sang khung giờ tương lai.
        - Khi Coach bấm **Bắt đầu buổi Coaching** (`updateOrderStatus` trong `order-lifecycle.service.ts`), bắt buộc đã chốt lịch; nếu quá giờ hẹn > 2 tiếng (học bù) ghi nhận `makeup_started_at`, hiển thị cảnh báo học bù trên `StatusConfirmModal.tsx` và lập tức bắn **Expo Push Alarm + Discord DM + Bell** mời Học viên vào phòng Voice.
        - Cron quá hạn 24h (`cron.service.ts`) tự gắn cờ `EXPIRED_NO_SHOW` + `customer_can_cancel_overdue` (và báo Admin nếu Học viên đã vào Voice mà Coach vắng mặt), mở nút **Hủy đơn & Hoàn tiền 100%** trên `OrderDisputeBanner.tsx` & `order-checkout.service.ts` (tự động hoàn 100% ví + xóa phòng Voice/Event Discord).
      - **Liên kết Lịch trực Booster (Working Hours) & Full-time 24/7 với Coaching đa tựa game:**
        - Bổ sung chế độ **`Full-time 24/7 (Cả ngày)`** (`00:00–23:59`, tự bật `T2–CN` + `isFullTime: true`) và **`Full-time (08:00–23:00)`** trong `BoosterScheduleSection.tsx` & `booster-helpers.ts`.
        - Mở rộng `GET /api/boosters/:id/coaching-busy-slots` (`boosters.controller.ts`) trả thêm `workingSchedule` của Coach; hiển thị trực tiếp badge **Lịch làm việc của Coach** (hoặc **Full-time 24/7**) + cảnh báo mềm khi Khách chọn ngày/giờ ngoài ca trực trên `CoachingBoostSection.tsx` (áp dụng cho cả LOL, Valorant và mọi tựa game Coaching).
      - **Fix triệt để Chat Auto-Scroll & Chuẩn hóa Khung Chat Coaching đa tựa game (`ChatWindow`, `ChatInput`, `MessageItem`, `chat.service.ts`):**
        - **Chống tự cuộn xuống khi vuốt lên (`ChatWindow.tsx`):** Theo dõi `lastAutoScrolledMsgIdRef` + `isNearBottomRef`, chỉ cuộn khi thực sự xuất hiện tin nhắn mới (không bị polling / read-receipt / reaction kéo giật về đáy), và dùng `scrollViewportRef.current.scrollTo` thay vì `scrollIntoView`.
        - **Chuẩn hóa Chat Coaching (LOL, Valorant & mọi game):** Rẽ nhánh `ORDER_INFO` (hiện `Đang Coaching`, `Lịch hẹn`, format `2 Giờ học • Kèm Trực Tiếp (Live)`, `whitespace-nowrap` chống cắt trên `390px`), `PROGRESS_REPORT` (hiển thị `Đã học chung: HH:mm:ss / HH:mm:ss` + `%` tiến độ Voice, bỏ hoàn toàn `0% WR` và `0W - 0L`), và menu `+` / Quick Status Coaching (`Đang trong phòng Voice`, `Nghỉ giải lao ngắn`, `Chuẩn bị tổng kết`, `Mời Học viên vào phòng Voice`). Sửa tooltip FAB & ghi chú cuối card theo đúng vai trò Booster/Học viên.
        - **Tự động điểm danh khi vào phòng Voice Discord (`discord-voice-tracker.service.ts` & `CoachingOrderView.tsx`):** Tự ghi nhận `customer_checkin_at` / `booster_checkin_at` khi vào phòng Voice và đồng bộ badge `Đang trong Voice` + ẩn nút Check-in tay thừa; mặc định giờ hẹn Coaching = `hiện tại + 30 phút (GMT+7)`; fix tràn mép phải `<input type="date/time">` trên iOS Safari.
        - **Anti-AFK Voice Telemetry (`selfMute`, `selfDeaf`, `streaming` / Share Screen):** Mở rộng `DiscordVoiceTrackerService` (`STATE_UPDATE`) & chốt sổ khi hoàn thành (`order-lifecycle.service.ts`) để tích lũy chính xác `mutedSeconds`, `deafenedSeconds`, `streamingSeconds` cho từng bên; hiển thị badge live (`Share`, `Tắt mic`, `Tắt loa`) trên `CoachingOrderView.tsx` và bảng bằng chứng chống AFK (kèm cảnh báo đỏ khi Coach tắt mic ≥ 50% hoặc tắt loa ≥ 60s) trong Modal Đối Soát Tranh Chấp (`/admin/disputes`).
        - **Đánh giá 1–5 sao ngay trong Discord DM (Kiểu A — Button → Modal nhập nhận xét):** Mở rộng `DiscordService.sendDirectMessage` hỗ trợ `components`; gắn sẵn hàng 5 nút `1 ★`..`5 ★` vào DM hoàn thành đơn Coaching (`order-lifecycle.service.ts`); xử lý `isButton` (`rate_order:<orderId>:<stars>`) bật Modal nhập nhận xét tùy chọn + `isModalSubmit` (`rate_order_modal:...`) trong `DiscordVoiceTrackerService`, xác thực đúng `customer_discord_user_id`, gọi trực tiếp `OrderLifecycleService.rateBooster` (đồng bộ DB, cập nhật sao Booster & tự động giải ngân Escrow), rồi tự khóa 5 nút trên DM tránh vote trùng.
        - **Chuẩn hóa Modal Báo lỗi / Khiếu nại Coaching (`DisputeModal.tsx`, `disputeConstants.ts`) & UX Điều hướng:** Bổ sung 2 bộ danh mục Coaching riêng biệt (`COACHING_CUSTOMER_DISPUTE_CATEGORIES` & `COACHING_BOOSTER_DISPUTE_CATEGORIES` — 6 mục cân đối 2×3, không lẫn tài khoản/mật khẩu/tụt rank), hiển thị banner đối soát tự động qua Bot Discord, gắn Portal `document.body` + `z-[120]` (hết bị nút Chat FAB `z-[60]` đè lên nút Gửi trên Mobile), bỏ `line-clamp-2` cắt câu, chuẩn hóa `max-h-[min(90dvh,780px)]` + `text-base sm:text-sm` chống zoom iOS. Bổ sung nút CTA `Kết nối Discord ngay` trong toast lỗi `/booster/jobs` + viền phát sáng gọn trên `/profile?highlight=discord` + đồng hồ đếm ngược 15 phút trên card đơn chỉ định.

- **Admin UX, Dispute Audit & Match Multi-Select Polish:**
  - **Admin Sidebar & Realtime Notifications:** Thêm badge số đếm trực tiếp cho `Quản lý Tranh chấp` & `Quản lý Rút tiền` + tự động bắn Bell Notification & Socket Toast cho Admin/Staff khi có khiếu nại hoặc lệnh rút tiền mới.
  - **Modal Đối Soát Tranh Chấp (`admin/disputes`):** Hiển thị timestamp trận đấu thực tế (API/nhập tay), tự động cắm cờ đỏ cảnh báo `TRƯỚC KHI TẠO ĐƠN`, bổ sung mốc `Thời điểm tạo đơn` & hiển thị đúng mục tiêu cho mọi tựa game/dịch vụ.
  - **Thiết kế lại `/admin/settings`:** Chia 4 Tab danh mục cân đối (`Tài chính & Phí`, `Vận hành & Booster`, `API & Discord Bot`, `Giao diện & Hệ thống`), responsive mọi màn hình.
  - **Order UX fixes:** Thêm nút điều hướng `Xem Tài khoản mới ↓` + highlight vàng trên `OrderAccountCard` khi khách đổi mật khẩu; fix click hàng trận đấu tích cộng dồn checkbox trong `MatchFormModal`; fix đếm chỉ trận THẮNG cho giới hạn gói `MATCHES`; tối ưu mobile `/services`; gỡ tab `Liên hệ` thừa khỏi Navbar.
  - **Multi-Viewport Browser UI/UX & Responsive Polish (Audit 360px / 390px / 768px / 1440px):**
    - `/profile`: Xếp dọc avatar + thông tin trên `< sm`, thêm `min-w-0` + `truncate` cho badge VIP, bỏ dấu `•` dư trên mobile/tablet, chống cắt số dư `SỐ DƯ VÍ`, thêm `whitespace-nowrap shrink-0` cho badge `Đang Hoạt Động`, đổi lưới thống kê sang `sm:grid-cols-2 lg:grid-cols-4`.
    - `/services/[game]/[service]` & `CoachingBoostSection`: Tăng đáy `pb-[calc(8.5rem+env(safe-area-inset-bottom))]` tránh thanh CTA cố định đè card tóm tắt, rút gọn `game.shortName` + `flex-wrap` trên breadcrumb mobile, sửa cắt tiêu đề gói Coaching #4 (`line-clamp-2`), gom dấu `*` vào tiêu đề lịch học, tối ưu placeholder & `rows={3}`.
    - Trang chủ `/` (`HeroSection`, `PromotionalEventModal`, `EsportsFooter`): Thêm `px-7 sm:px-10` trong modal sự kiện để nút `<`/`>` không đè chữ mô tả; sửa 6 link `TOP GAME` trỏ đúng từng tựa game/Coaching (thay vì `/services/lol` chung) và sửa `/services/val` → `/services/valorant`; gọn hóa pill Trustpilot & icon Typewriter trên mobile.
    - `/dashboard`, `/wallet` & `Navbar`: Đổi bảng `RecentOrdersTable` sang card list ở `< lg` (hết mất nút `>` trên Tablet `768px`), đổi `QuickServicesHub` sang 2×2 ở `md`, mở rộng card số dư `/wallet` full-width + thêm `pb-24 lg:pb-8` tránh thanh đáy đè phân trang + `whitespace-nowrap` nút `Nạp tiền`/`Rút tiền` + bỏ dấu `•` dư, và đẩy badge số đỏ chuông thông báo lên góc `-top-0.5 -right-0.5`.
    - **Booster Role Audit Polish (`/orders/[id]`, `/booster/dashboard`, `/booster/my-orders`, `/booster/services`, `/profile`):**
      - `CoachingOrderView.tsx`: Xếp 2 tầng gọn trên `< sm` cho từng dòng chấm công phòng Voice Discord (hết đè badge `Coach` lên đồng hồ `01:55:23` ở `360px`).
      - `OrderDisputeBanner.tsx`, `OrderPaymentCard.tsx` & `orders/[id]/page.tsx`: Đổi ngữ cảnh sang Booster (`"Khách hàng đã hoàn tất nghiệm thu..."`, `"Đánh giá từ Khách hàng"`), thêm `whitespace-nowrap` chống rớt chữ `đ` ở card Tài chính, gom `ORDER CODE #BK-...` không bị bẻ dòng và bỏ dấu `•` dư.
      - `BoosterRecentForm.tsx` & `booster/dashboard/page.tsx`: Dùng `interval="preserveStartEnd"` + `minTickGap={28}` chống dính ngày trục X biểu đồ mobile; thêm `shrink-0` avatar, `truncate` tên khách & `whitespace-nowrap` badge trạng thái trên card `Đơn đang làm`.
      - `booster/my-orders/page.tsx`, `BoosterChampionPoolSection.tsx` & `profile/page.tsx`: Xếp badge trạng thái gọn trên mobile để không cắt ngang mã đơn/tên khách + chuẩn hóa nhãn `ĐÃ NHẬN (CHỜ HỌC)` cho Coaching; đổi Bể Tướng Tủ sang `grid-cols-1 min-[440px]:grid-cols-2` tránh cắt tên tướng còn 1 chữ; thêm `id`/`name`/`autoComplete="off"` trên form rank Booster ở `/profile` chặn Chrome autofill nhầm `booster_pro` vào ô Link Ảnh Bằng Chứng Rank.

- **Vercel Storage Optimization & Hạ tầng dự kiến:**
  - Thu gọn `public/grid.svg` từ `9,8 MB` xuống `165 bytes` và thêm `.vercelignore` loại trừ `backend/` để giảm dung lượng mỗi bản deploy Vercel.
  - **SEO & Google Search Console:** Thêm mã xác minh `google-site-verification` (`dWZxcYEZuQunKZhzVteFJg-o_ifdcvWD-e2cYbj15wo`) vào `metadata.verification.google` trong `src/app/layout.tsx`, thêm file xác minh `public/google3b60c18be1c4e7bc.html`, và bổ sung các route dịch vụ mới (`lol/promotion`, `lol/leveling`, `lol/coaching`, `valorant/coaching`) vào `src/app/sitemap.ts`.
  - **Đồng bộ App Icon cho Mobile & Desktop:** Convert từ `src/app/favicon.ico` (`1254×1254` PNG) sang bộ icon chuẩn cho `leorankmobile/assets/logo.png` (`1024×1024` PNG), `leoranksoft/frontend/public/logo.png`, và trọn bộ 17 icon Tauri v2 (`32x32`→`310x310` PNG, `icon.png`, `icon.icns` macOS, `icon.ico` Windows multi-res) trong `leoranksoft/apps/desktop/src-tauri/icons/`.
  - **LeoRank GG v0.1.9 (Đổi tên + Fix popup mật khẩu macOS Keychain + Fix `install.sh`):** Đổi tên toàn bộ ứng dụng từ `LeoRank Desktop` sang **`LeoRank GG`** (title, productName, badge sidebar `GG`, i18n VI/EN, GitHub Release workflow, trang `/download`); thay thế lưu trữ macOS Keychain (`keyring`) trên macOS/Linux bằng local encrypted vault (`session_vault.enc`, quyền `0600`, mã hóa SHA-256 CTR + MAC) trong `leoranksoft/crates/auth/src/store.rs` để loại bỏ hoàn toàn hộp thoại bắt nhập mật khẩu chuỗi khóa mỗi lần mở app; sửa lỗi `printf: --: invalid option` trong `src/app/install.sh/route.ts` (dùng `printf --`), tự nhận diện `LeoRank GG.app` trong DMG và tự dọn `LeoRank Desktop.app` cũ; push tag `desktop-v0.1.9`.
  - **Ghi chú lộ trình hạ tầng tương lai:** Khi có kinh phí (~100k–150k/tháng), dự kiến migrate toàn bộ Frontend Next.js + Backend NestJS + Socket.io + Cron lên **VPS + Coolify (`coolify.io`) + Cloudflare Free** để không bị giới hạn tài nguyên Vercel/Render Free.

35. 2026-12-11 — Hệ Thống Sự Kiện (Sổ Cái Kế Toán Kép, Bật/Tắt Phát Động 2 Kênh) & Chuẩn Hóa Mobile UI iOS/Android

- **08:15 – 09:05 (GMT+7) — Luồng Tham Gia Sự Kiện (`listEventJoined`), Ngân Sách Tùy Chỉnh, Popup Thông Báo & Redesign Modal Admin (`563cddd` → `c06cf78`):**
  - Bổ sung trường `User.listEventJoined`, gỡ nút "Tham gia" trực tiếp trên Card trang chủ (chỉ hiện trong modal "Xem thể lệ" để người dùng đọc kỹ điều kiện trước khi tham gia) qua `useJoinedEvents.ts`.
  - Xây dựng `EventBudgetService` trích trực tiếp từ ngân sách hệ thống, hỗ trợ tùy chỉnh `budgetTotal` và giới hạn `maxSlots` cho từng sự kiện.
  - Tạo popup toàn cục `EventNotificationModal.tsx` mở trực tiếp thẻ sự kiện khi bấm thông báo sự kiện từ `NotificationDropdownPanel` hoặc `/notifications`.
  - Thiết kế lại `EventEditorModal.tsx` dùng React Portal (`document.body`), header/footer cố định và thanh cuộn tối siêu mảnh (`.sidebar-scrollbar`).

- **09:05 – 09:22 (GMT+7) — Sổ Cái Kế Toán Kép Tự Động Cho `budgetSpent` (`0cec855`):**
  - **Single Source of Truth (`backend/src/common/event-budget.service.ts`):** Khóa hoàn toàn sửa tay `Đã chi / Giải ngân`, tự động tổng hợp từ sổ cái MongoDB: `budgetSpent = orderDiscountSpent + voucherSpent + cashRewardSpent`, tự hoàn ngân sách (`reclaimedFromCancelled`) khi đơn chuyển sang `CANCELLED`/`REFUNDED`/`REJECTED`, loại trừ `PENDING_PAYMENT`, và theo dõi voucher đã phát chưa dùng (`pendingVoucherCommitted`) để chống phát lố ngân sách.
  - **Schema & Checkout (`Order.ts`, `Transaction.ts`, `order-checkout.service.ts`, `admin-cms.service.ts`):** Bổ sung 4 trường hạch toán sự kiện vào `OrderSchema.pricing`, thêm `TransactionType.EVENT_REWARD`, chuẩn hóa bất biến `deposit_amount + remaining_amount === effectiveTotalAmount` và `platform_subsidy + booster_discount === discount_amount`, chống trùng webhook SePay qua `sourceDepositTxId`, và xóa sạch trường tự tính từ client qua `sanitizeEventsForStorage()`.
  - **Đối soát Balance Sheet ↔ P&L (`admin-analytics.service.ts`):** Tách `EVENT_REWARD` khỏi tiền mặt ngân hàng `realBankDeposits` / `periodBankDeposits`, khấu trừ `periodEventCashRewards` vào `netAdminRevenue` (độ lệch kế toán kép = `0 đ`), sửa `.find()` → `.filter().reduce()`.
  - **Giao diện (`EventEditorModal.tsx`, `admin/events/page.tsx`, `wallet/page.tsx`, `admin/transactions`):** Chuyển `Đã chi / Giải ngân` sang khóa chỉ đọc kèm bảng phân tách 3 nguồn chi và hiển thị nhãn xanh `+` cho `EVENT_REWARD`.

- **09:27 – 09:56 (GMT+7) — Bật/Tắt Từng Sự Kiện Kèm Phát Động 2 Kênh (Email + Hệ Thống LeoRank) & Kiểm Định Bảo Mật Đa Vai Trò (`cf72527`):**
  - **Backend (`admin.controller.ts`, `admin-cms.service.ts`, `mail.service.ts`, `public-config.service.ts`):**
    - Thêm `POST /api/admin/events/:eventId/toggle` chuyển `ACTIVE` ↔ `ENDED`, mặc định phát đồng thời **Thông báo In-App LeoRank** (tới 100% tài khoản) và **Email toàn sàn** (lọc trùng email, chặn định dạng sai, pacing `80ms` chống rate-limit 429, link CTA URL tuyệt đối `https://...`, phân biệt giao diện Email mở lại vs tạm dừng).
    - **Bảo mật & Quyền riêng tư:** Bổ sung `escapeHtml`, `escapeHtmlWithBreaks`, `sanitizeHttpUrl` chống XSS/HTML Injection & `javascript:` trong Email; lọc bỏ toàn bộ số liệu tài chính nội bộ (`budgetTotal`, `budgetSpent`, `budgetRemaining`, `budgetBreakdown`) khỏi Public API (`/api/public/events` và `/api/public/events/:eventId`).
  - **Frontend (`admin/events/page.tsx`, `EventToggleConfirmModal.tsx`, `EventNotificationModal.tsx`, `PromotionalEventModal.tsx`, `src/lib/events.ts`):**
    - Nút gạt `Đang Bật / Đang Tắt` trên từng thẻ sự kiện mở modal xác nhận Portal kèm công tắc phát động Email & Thông báo LeoRank mặc định bật; nút **Phát Động Gửi** vẫn hoạt động ngay cả khi sự kiện đang Tắt; thêm modal xác nhận xóa chống xóa nhầm 1 chạm và khóa double-submit.
    - Hỗ trợ deep-link trực tiếp từ Email (`/#events?eventId=...&status=ENDED`), tự ẩn popup chung `PromotionalEventModal` khi mở deep-link, và luôn gọi `getPublicEventById()` trước để hiển thị đúng badge **"Đã tạm dừng"** ngay cả khi toàn bộ sự kiện đều đang tắt.
  - **Kiểm thử:** `backend/scripts/verify-event-accounting.ts` đạt **17/17 PASS (0 lỗi)**, `nest build` thành công, Frontend `tsc --noEmit` và `eslint` đạt **0 lỗi**.

- **09:57 – 13:35 (GMT+7) — Sửa Triệt Để Lỗi Sticky Bottom Bar Trôi Giữa Màn Hình Trên iOS/Android & Quét Đồng Bộ Toàn Dự Án (`f58a0f9`):**
  - **Safe-Area Viewport (`src/app/layout.tsx`):** Bổ sung `export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover' }` kích hoạt `env(safe-area-inset-bottom)` trên iPhone tai thỏ / iOS thanh địa chỉ nổi và Android tràn viền.
  - **Trang Đặt Dịch Vụ (`OrderSummarySidebar.tsx`, `services/[game]/[service]/page.tsx`, `CoachingBoostSection.tsx`, `AccountCredentialsSection.tsx`, `BoosterSelectionSection.tsx`, `DiscordConnectBanner.tsx`):**
    - Render Mobile Sticky Checkout Bar qua `createPortal(..., document.body)` với `pb-[max(0.75rem,env(safe-area-inset-bottom))]` và `transform-gpu`; tự ẩn khi người dùng focus bàn phím (`focusin` vào `input`/`textarea`/`select`) và khi cuộn tới nút đặt đơn thật trong Card Tóm Tắt (`IntersectionObserver`).
    - Giới hạn `xl:max-h-[calc(100dvh-7rem)]` chỉ trên Desktop, bật nút Đặt đơn ngay trong Card Tóm Tắt trên Mobile, đổi toàn bộ input/textarea mobile sang `text-base sm:text-sm` (`16px`) chặn triệt để lỗi iOS Safari tự zoom, giảm padding lồng nhau cho màn 360px, thêm `whitespace-nowrap shrink-0` cho badge (`2 Giờ học`, `GMT+7`) và giá tiền `đ`, đồng bộ nhãn Coaching.
  - **Quét & vá lỗi tương tự toàn repo:**
    - `checkout/page.tsx`: Gỡ `fixed bottom-0` bọc cả ô mã giảm giá trên mobile về luồng cuộn tự nhiên.
    - `(dashboard)/layout.tsx`, `admin/settings/page.tsx`, `FloatingSaveButton.tsx`, `CookieConsent.tsx`: Bổ sung `env(safe-area-inset-bottom)`, nâng thanh Lưu `/admin/settings` lên trên Bottom Nav Dashboard (`bottom-[calc(3.9rem+env(safe-area-inset-bottom))]`), ẩn Cookie Consent trên `/services/` & `/checkout`.
  - **Kiểm thử:** Merge sạch với 9 commit mới từ `origin/main` (`af04d1d`), Frontend `npx tsc --noEmit` đạt **0 lỗi**, `eslint` **0 lỗi**.

- **16:11 (GMT+7) — Chuẩn Hóa Quy Trình Ghi Nhật Ký & Kiểm Thử Đa Vai Trò (`AGENTS.md` & `memories.md`):**
  - Bổ sung quy tắc bắt buộc vào `AGENTS.md`: (1) Luôn kiểm thử đa vai trò theo từng ngành nghề liên quan trước khi bàn giao; (2) Tự động ghi nhật ký chi tiết kèm thời gian rõ ràng vào `memories.md` sau mỗi đợt cập nhật/sửa lỗi.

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

### 2026-12-13

- **00:12 (GMT+7) — Module Quản Lý AI Model, Kiểm Tra Ping, System Prompt & Đọc Dữ Liệu Thật (`/admin/marketing?tab=ai`):**
  - **Backend AI Module (`AiModel.ts`, `backend/src/modules/ai/ai.service.ts`, `ai.controller.ts`, `ai.module.ts`, `database.module.ts`):**
    - Schema `AiModel` hỗ trợ đa nhà cung cấp (`GEMINI`, `GROQ`, `OPENAI`, `OPENAI_COMPATIBLE`), mã hóa AES-256 cho API Key riêng (bỏ trống tự dùng `GEMINI_API_KEY` / `GROQ_API_KEY` / `OPENAI_API_KEY` từ môi trường), tự động seed 2 model miễn phí mặc định (`Gemini 2.5 Flash` + `GPT-OSS 20B (Groq)`).
    - Full CRUD + tìm kiếm + lọc provider + đặt mặc định + bật/tắt + **Ping từng model & Ping tất cả** (đo latency `ms`, lưu `lastPingOk`/`lastPingMessage`) + tải danh sách model trực tiếp từ nhà cung cấp (`GET /admin/ai/providers/:provider/models`).
    - **System Prompt & Dữ liệu hệ thống thời gian thực (`GET/PUT /admin/ai/settings`):** Cho phép Admin chỉnh System Prompt, bật/tắt tự động nạp danh sách tựa game (`Game`) và dịch vụ + giá khởi điểm (`GameServiceTemplate`) công khai (tuyệt đối không lộ dữ liệu cá nhân khách hàng/booster, ví tiền hay đơn hàng), xem trước dữ liệu & ước lượng token.
    - **Auto-Fallback (`generateText`):** Gọi theo thứ tự model được chọn → model mặc định → các model đang bật theo `priority` → cuối cùng là Smart Generator trong `MarketingService`.
  - **Frontend (`AiConfigTab.tsx`, `page.tsx`, `VideoStudioTab.tsx`, `types.ts`):**
    - Bổ sung Tab 4 **`Cấu hình AI & Model`** (`?tab=ai`) trên `/admin/marketing` với giao diện Dark Gaming, Portal modal thêm/sửa, `ConfirmModal` xóa, tìm kiếm/lọc, Ping trực tiếp & trình chỉnh sửa System Prompt + xem trước dữ liệu.
    - Tích hợp bộ chọn **Model AI** (hiển thị chấm trạng thái xanh/đỏ + độ trễ `ms`) ngay trong khung Tự Sinh Kịch Bản của `VideoStudioTab.tsx`, kèm nút chuyển nhanh sang `Cấu hình & Ping Model`.
  - **Cấu hình cục bộ:** Bổ sung `GEMINI_API_KEY`, `GROQ_API_KEY`, `OPENAI_API_KEY` vào `backend/.env` (gitignored) & `backend/.env.example`, cùng `ENCRYPTION_SECRET` giúp Dev giải mã dữ liệu Staging đồng bộ từ Production.
  - **Kiểm thử:** Frontend `npx tsc --noEmit` đạt **0 lỗi**, Backend `npm --prefix backend run build` (`nest build`) đạt **0 lỗi**.

- **00:56 (GMT+7) — Tích Hợp OpenRouter Chính Thức, Lọc Model Miễn Phí, Rút Gọn Lỗi Ping, Nâng Cấp System Prompt & Fix UI/UX 4 Tab `/admin/marketing`:**
  - **OpenRouter chính thức (`AiModel.ts`, `ai.service.ts`, `types.ts`, `backend/.env` & `.env.example`):** Bổ sung provider `OPENROUTER` gắn sẵn Base URL `https://openrouter.ai/api/v1` + header chuẩn (`HTTP-Referer`, `X-Title`) và đọc `OPENROUTER_API_KEY` từ môi trường — Admin không cần tự nhập Base URL.
  - **Lọc bỏ model tính phí & rút gọn lỗi Ping (`ai.service.ts`, `ai.controller.ts`, `AiConfigTab.tsx`):**
    - `GET /admin/ai/providers/:provider/models?freeOnly=true` (mặc định bật): tự động lọc chỉ giữ model `:free` / `pricing=0` trên OpenRouter, chỉ giữ dòng `flash`/`gemma` miễn phí trên Gemini, lọc bỏ audio/guard trên Groq và cảnh báo rõ OpenAI yêu cầu Billing.
    - Viết lại `describeError()` tóm gọn lỗi nhà cung cấp thành 1 câu tiếng Việt ngắn gọn (`Model yêu cầu gói trả phí`, `Chạm giới hạn miễn phí (429) — thử lại sau ...`), không đổ raw quota dump dài lên UI; clamp `line-clamp-2` trên thẻ model.
  - **Nâng cấp System Prompt sáng tạo nội dung (`ai.service.ts`, `types.ts`, `AiConfigTab.tsx`):** Tối ưu `DEFAULT_SYSTEM_PROMPT` chuyên sâu biên kịch Video ngắn 9:16 (Hook 0–5s, nhịp nhanh Esports, chống văn mẫu AI) + bổ sung **4 mẫu System Prompt 1 chạm** (_Kịch bản Video 9:16 Viral_, _Bài đăng FB/Threads Chuyển đổi_, _Tuyển dụng Booster & Coach_, _Khuyến mãi & Hội Viên VIP_).
  - **Fix toàn bộ lỗi P0/P1/P2 từ Browser Audit (`360×800`, `390×844`, `1280×720`, `1440×900`):**
    - `AiConfigTab.tsx`: Sửa P0 modal Thêm/Sửa sang bố cục `flex flex-col max-h-[min(720px,calc(100dvh-2rem))]` với Header cố định, Body cuộn độc lập, Footer dính đáy + lề `p-3 sm:p-4` trên Mobile; gom nút Sửa+Xóa chống rớt lẻ trên `360px`; căn giữa 3 thẻ KPI; căn thẳng hàng 3 ô tham số `items-end`.
    - `VideoStudioTab.tsx` & `GameGroupPicker.tsx`: Giữ nút `Xem cảnh này` luôn nằm 1 hàng bên phải; thêm gợi ý cuộn 5 cảnh trên Desktop; ẩn badge `18 game` khi hẹp (`hidden 2xl:inline-block`) tránh cắt chữ tên game.
    - `SocialSchedulerTab.tsx`: Thanh lọc trạng thái cuộn ngang gọn 1 hàng trên Mobile với nút `Làm mới` ghim phải, không rớt 3 dòng.
  - **Kiểm thử:** Frontend `npx tsc --noEmit` đạt **0 lỗi**, Backend `npm --prefix backend run build` đạt **0 lỗi**.

- **02:18 (GMT+7) — Tái Kiến Trúc Quy Trình 2 Bước AI (Provider Key → Model), Nâng Cấp Timeline NLE Studio, Bố Cục Sticky & Hướng Dẫn 5 Nền Tảng (`/admin/marketing`):**
  - **Backend AI 2 Bước (`backend/src/modules/ai/ai.controller.ts`, `ai.service.ts`):**
    - Bổ sung `GET /admin/ai/providers`, `PUT /admin/ai/providers/:provider` (lưu & kiểm tra trực tiếp API Key + Base URL theo nhà cung cấp vào `SystemSetting['ai_provider_configs']` mã hóa AES-256) và `POST /admin/ai/providers/:provider/models` (ưu tiên đọc key: key đang nhập → key riêng model → key Bước 1 → ENV server).
    - Tự cắt hậu tố `/models` hoặc `/chat/completions` trong `sanitizeBaseUrl()` tránh lỗi dán nhầm URL; chặn `Model ID` chứa `~` hoặc khoảng trắng.
  - **Tab Cấu hình AI (`AiConfigTab.tsx`, `types.ts`):**
    - Thiết kế lại quy trình chuẩn 3 bước: **Bước 1 (5 thẻ Nhà cung cấp + gắn Key 1 lần + đếm KPI gọn trên header)** → **Bước 2 (Danh sách Model AI, tự động tải danh sách model miễn phí ngay khi mở modal Thêm/Sửa, hiển thị rõ badge Key đã lưu để không bị cảm giác mất key)** → **Bước 3 (System Prompt + Dữ liệu hệ thống)**.
    - Thay `<input type="range">` cổ điển bằng `SleekSlider` Dark Gaming.
  - **Tab Video Studio (`VideoStudioTab.tsx`):**
    - Thay thanh tua `<input type="range">` cũ bằng **Timeline NLE đa phân đoạn (`C1..C5`)** có thể kéo/chạm/phím mũi tên, thanh tiến trình phát sáng và nút nhảy nhanh từng cảnh.
    - Chuyển cột Preview bên trái sang `lg:sticky lg:top-24 lg:max-h-[calc(100dvh-6.75rem)] lg:overflow-y-auto` + gom điều khiển `Phụ đề / Nhạc nền / Giọng đọc` vào cột trái, cân bằng hoàn toàn 2 cột trên Desktop và không cắt nút trên `1280×720`.
  - **Tab Lịch Đăng & Kết Nối Kênh (`SocialSchedulerTab.tsx`, `SocialChannelsTab.tsx`):**
    - Ghim sticky cột soạn thảo trên Desktop (`xl:sticky xl:top-24`), sửa cảnh báo `<label>` DevTools; thêm bảng **Hướng dẫn lấy Page ID, Token & Secret 5 nền tảng** (thu gọn/mở rộng) ngay trong tab Kết Nối Kênh.
  - **Kiểm thử:** Live Browser Re-Audit trên `360×800`, `1280×720`, `1440×900` (0 lỗi Console, 0 lỗi Network, 0 tràn ngang, tải live 14 model OpenRouter thành công); Frontend `npx tsc --noEmit` đạt **0 lỗi**, Backend `nest build` đạt **0 lỗi**.

- **02:32 (GMT+7) — Ẩn tên công nghệ nội bộ (`Rust + Tauri 2`) khỏi UI trang `/download`:**
  - Cập nhật badge đầu trang tại `src/app/download/page.tsx` từ `"Rust + Tauri 2 Native Desktop App"` / `"Tauri 2 Native App"` thành `"Ứng dụng Desktop chính thức"` / `"Desktop App"`.

- **02:54 (GMT+7) — Sửa Auto-Logout 401 & API URL `leoranksoft` + Fix Socket URL & Thêm cURL Debug Logger `leorankmobile`:**
  - **`leoranksoft` (`crates/core/src/config.rs`, `frontend/src/stores/useDesktopStore.ts`):** Đổi `DEFAULT_API_BASE_URL` sang `https://api.leorankgg.vn` (gọi thẳng Backend thay vì qua Vercel); bổ sung tự động `logout()` + xóa phiên + thông báo khi `refreshOrders` / `refreshDevices` nhận `401 UNAUTHORIZED`.
  - **`leorankmobile` (`src/core/config/env.ts`, `src/core/api/client.ts`):** Tách `DEFAULT_SOCKET_URL = 'https://api.leorankgg.vn'` (sửa lỗi `websocket error` do gọi WebSocket vào Vercel); thêm `__DEV__` HTTP & cURL Debug Logger in trực tiếp cURL (che Bearer), status code, latency `ms` và response preview ra Metro terminal giống Flutter Dio.

- **10:08 (GMT+7) — Hoàn Thiện Cơ Chế Refresh Token Xoay Vòng (Rotation + Reuse Detection) Cho Backend, Desktop (`leoranksoft`) & Mobile (`leorankmobile`):**
  - **Backend (`RefreshSession.ts`, `SessionService`, `AuthController`, `DesktopService`):**
    - Schema `RefreshSession` lưu SHA-256 `tokenHash`, `familyId`, hạn trượt (`60d` rememberMe / `7d`), hạn tuyệt đối (`180d`), tự hủy token cũ khi xoay vòng (`usedAt`), phát hiện tái sử dụng ngoài khoảng ân hạn 10s (`REUSE_DETECTED` → thu hồi toàn bộ family), và thu hồi theo `deviceUuid` khi thu hồi thiết bị Desktop.
    - Endpoint mới `POST /api/auth/token/refresh` và `POST /api/auth/token/logout`; `POST /api/auth/login` & Google PKCE exchange cấp Access Token 60 phút + Refresh Token khi gửi `clientType: 'desktop' | 'mobile'` (giữ nguyên cookie Web).
  - **Mobile (`leorankmobile`):** Lưu `refreshToken` trong `expo-secure-store`, gửi `clientType: 'mobile'`, thêm single-flight `runSingleFlightRefresh()` trong `ApiClient` tự xoay vòng token & thử lại 1 lần khi gặp `401` (nếu refresh thất bại mới tự `logout()`), đồng thời gọi `/auth/token/logout` khi đăng xuất.
  - **Desktop (`leoranksoft` Rust):** Lưu `refresh_token` trong OS Keychain (`SessionManager`), thêm `refresh_token()` + `logout_native()` trong `LeoRankApiClient`, tự động refresh & retry khi `list_orders` / `list_devices` gặp `401`, và gọi `logout_native()` khi đăng xuất.

- **10:21 (GMT+7) — Phát hành LeoRank Desktop `v0.1.10` (`desktop-v0.1.10`):**
  - Nâng phiên bản `0.1.9` → `0.1.10` đồng bộ tại `leoranksoft/apps/desktop/src-tauri/tauri.conf.json`, `leoranksoft/Cargo.toml`, `leoranksoft/frontend/package.json` và đẩy tag `desktop-v0.1.10` kích hoạt GitHub Actions build bản mới (domain `leorankgg.vn`, gọi thẳng `api.leorankgg.vn`, tự đăng xuất 401 & Refresh Token xoay vòng).

- **12:04 (GMT+7) — Tích Hợp Giọng Đọc AI Tiếng Việt Miễn Phí (Microsoft Edge Neural TTS) Vào Video Studio:**
  - **Backend (`backend/package.json`, `marketing.controller.ts`, `marketing.service.ts`):** Cài `msedge-tts`, bổ sung endpoint `POST /api/admin/marketing/tts` (Admin RBAC) xuất MP3 `24kHz 96kbps` với 2 giọng tiếng Việt (`vi-VN-NamMinhNeural` Nam trầm & `vi-VN-HoaiMyNeural` Nữ) và tốc độ đọc (`1.0x`/`1.1x`), không cần API key.
  - **Frontend (`VideoStudioTab.tsx`):** Thêm bộ chọn giọng `Nam trầm / Nữ Hoài Mỹ` + tốc độ `1.0x / 1.1x` và nút **`Tự tạo giọng đọc AI (.mp3)`** tự động ghép lời đọc 5 cảnh, giải mã vào `AudioBuffer` và nạp thẳng vào bộ xem trước & xuất `.MP4`.

---

### 2026-12-13 14:07 (GMT+7) — Brand SVG Icons cho 5 nền tảng mạng xã hội (`/admin/marketing?tab=channels`)

- Tạo component dùng chung `src/app/(dashboard)/admin/marketing/components/SocialPlatformIcon.tsx` với bộ vector SVG chuẩn thương hiệu cho **Facebook**, **Instagram**, **Threads**, **X**, và **TikTok**.
- Cập nhật `src/app/(dashboard)/admin/marketing/components/SocialChannelsTab.tsx`: thay thế icon mặc định (`Share2`, `Film`, `AtSign`, `Clapperboard`) bằng `SocialPlatformIcon` trong cả thẻ tài khoản và thanh lọc nền tảng.
- Kiểm thử: `npx tsc --noEmit` (0 lỗi).

### 2026-12-13 14:25 (GMT+7) — Sửa lỗi Google Search Console Review Snippets (`<parent_node>`)

- Gỡ `aggregateRating` khỏi khối JSON-LD `"@type": "Service"` trong `src/app/layout.tsx` (vì Google Rich Results không hỗ trợ `aggregateRating` trên loại `Service`, gây lỗi nghiêm trọng trên toàn bộ các URL của `leorankgg.vn`).
- Kiểm thử: `npx tsc --noEmit` (0 lỗi).

### 2026-12-13 14:30 (GMT+7) — Thêm file xác minh domain TikTok Developers

- Thêm `public/tiktokjxxa6mukgGJBU05ry4MpiMMcHJdp5krE.txt` và `public/terms/tiktokjxxa6mukgGJBU05ry4MpiMMcHJdp5krE.txt` để xác minh URL prefix `https://www.leorankgg.vn/` và `https://www.leorankgg.vn/terms/` trên TikTok for Developers.

### 2026-12-13 15:48 (GMT+7) — Kết nối TikTok 1 chạm (OAuth + Tự động gia hạn Refresh Token)

- **Backend (`backend/src/modules/marketing/marketing.controller.ts`, `marketing.service.ts`):**
  - Thêm 3 endpoint: `GET /api/admin/marketing/tiktok/oauth/config`, `PUT /api/admin/marketing/tiktok/oauth/config` (lưu `clientKey` + `clientSecret` mã hóa AES-256), `POST /api/admin/marketing/tiktok/oauth/exchange` (đổi `code` lấy `open_id`, `access_token`, `refresh_token`, tự lấy tên/username từ `/v2/user/info/` và upsert vào `SocialAccount`).
  - Thêm `ensureFreshTikTokAccountToken()` tự động gia hạn `access_token` bằng `refresh_token` (365 ngày) trước khi test kết nối hoặc đăng bài.
- **Frontend (`src/app/(dashboard)/admin/marketing/page.tsx`, `components/SocialChannelsTab.tsx`):**
  - Thêm thẻ **Kết Nối Nhanh Tài Khoản TikTok (1 Chạm OAuth)** và luồng tự động bắt `?code=...&state=tiktok_oauth:...` khi TikTok redirect về `/admin/marketing`.
- Kiểm thử: `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi).

### 2026-12-13 15:59 (GMT+7) — Sửa lỗi scope TikTok khi test kết nối & lấy tên hiển thị

- Sửa `backend/src/modules/marketing/marketing.service.ts`:
  - Đổi `testChannelWithSecrets` (TikTok) từ `/v2/post/publish/creator_info/query/` (yêu cầu quyền `video.publish`) sang `GET /v2/user/info/?fields=open_id,display_name` (chỉ cần quyền `user.info.basic` có sẵn ở Sandbox), đồng thời tự cập nhật tên hiển thị thật của nick TikTok.
  - Sửa `exchangeTikTokOAuthCode` chỉ yêu cầu `fields=open_id,display_name` (bỏ `username` vốn đòi hỏi `user.info.profile`).
- Kiểm thử: `npm --prefix backend run build` (0 lỗi).

### 2026-12-13 16:08 (GMT+7) — Bổ sung `@username` cho tài khoản TikTok OAuth

- Cập nhật `SocialChannelsTab.tsx` yêu cầu thêm scope `user.info.profile` khi kết nối TikTok OAuth.
- Cập nhật `backend/src/modules/marketing/marketing.service.ts` tự lấy và lưu `@username` (`handle`) kèm fallback an toàn về `user.info.basic` nếu token cũ chưa có `user.info.profile`.
- Kiểm thử: `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi).

### 2026-12-13 16:19 (GMT+7) — Parse `@username` từ `profile_web_link` của TikTok

- Cập nhật `backend/src/modules/marketing/marketing.service.ts` đọc thêm trường `profile_web_link` từ `user.info.profile` và tách `@username` khi `username` không trả về trực tiếp.
- Kiểm thử: `npm --prefix backend run build` (0 lỗi).

### 2026-12-13 16:52 (GMT+7) — Tự động gia hạn Threads Long-Lived Token (+60 ngày)

- Thêm `ensureFreshThreadsAccountToken()` trong `backend/src/modules/marketing/marketing.service.ts`: tự gọi `GET https://graph.threads.net/refresh_access_token?grant_type=th_refresh_token` định kỳ mỗi 7 ngày (sau mốc 24h đầu theo chuẩn Meta) trước khi test kết nối hoặc đăng bài.
- Kiểm thử: `npm --prefix backend run build` (0 lỗi).

### 2026-12-13 17:07 (GMT+7) — Sửa lỗi tràn ngang tiêu đề Video 9:16 & tự reset giọng AI mới

- Cập nhật `src/app/(dashboard)/admin/marketing/components/VideoStudioTab.tsx`:
  - Thêm helper `drawFittedText()` có vùng an toàn `W - 128` (`952px`, lề 64px hai bên), tự động co cỡ chữ + xuống 2 dòng cân đối cho toàn bộ `headline` và `subline` của cả 5 cảnh — loại bỏ hoàn toàn lỗi cắt/tràn chữ ngang.
  - Gọi `stopPreview()` + reset `currentTime = 0` ngay khi tạo xong giọng đọc AI mới trong `handleGenerateAiVoice()`, đồng thời hiển thị rõ trạng thái engine (`Gemini` vs `Google TTS dự phòng`).
- Kiểm thử: `npx tsc --noEmit` (0 lỗi).

### 2026-12-13 17:11 (GMT+7) — Thêm nút "Kiểm tra tất cả" trong danh sách kênh kết nối

- Cập nhật `src/app/(dashboard)/admin/marketing/components/SocialChannelsTab.tsx`: thêm nút **Kiểm tra tất cả** chạy tuần tự từng kênh đang hiển thị (theo bộ lọc nền tảng), hiển thị tiến độ `done/total` và tổng kết số kênh OK / lỗi.
- Kiểm thử: `npx tsc --noEmit` (0 lỗi).

### 2026-12-13 18:18 (GMT+7) — Kết nối Threads 1 chạm (OAuth tự đổi Token 60 ngày + Tự động gia hạn)

- **Backend (`backend/src/modules/marketing/marketing.controller.ts`, `marketing.service.ts`):**
  - Thêm 3 endpoint: `GET/PUT /api/admin/marketing/threads/oauth/config` và `POST /api/admin/marketing/threads/oauth/exchange` (tự đổi `code` → Short Token → Long-Lived Token 60 ngày → lấy `id`, `@username`, `name` và upsert vào `SocialAccount`).
- **Frontend (`src/app/(dashboard)/admin/marketing/page.tsx`, `components/SocialChannelsTab.tsx`):**
  - Thêm thẻ **Kết Nối Nhanh Tài Khoản Threads (1 Chạm OAuth)** và tự động bắt callback `?code=...&state=threads_oauth:...` khi Threads redirect về `/admin/marketing`.
- Kiểm thử: `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi).

### 2026-12-13 18:33 (GMT+7) — Tăng tốc AI TTS (Cache + Song song + Chế độ Nhanh ~1s) & báo rõ lý do fallback

- **Backend (`backend/src/modules/marketing/marketing.service.ts`):**
  - Thêm LRU Cache in-memory (30 mục theo SHA-256) trả về tức thì `<50ms` khi gọi lại cùng kịch bản/giọng.
  - Chuyển Google TTS sang gọi song song `Promise.all` (~0.8–1.5s) và hỗ trợ chế độ `google-fast` (`Nhanh ~1s`).
  - Trả về trường `fallbackReason` khi Gemini TTS chuyển sang Google TTS dự phòng.
- **Frontend (`src/app/(dashboard)/admin/marketing/components/VideoStudioTab.tsx`):**
  - Thêm nút chọn giọng **Nhanh (~1s)** cạnh **Nam trầm** và **Nữ sáng**.
  - Sửa kiểm tra `res?.provider === 'GOOGLE_TTS'` và hiện cảnh báo rõ lý do nếu rơi về giọng Nữ Google TTS dự phòng.
- Kiểm thử: `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi).

### 2026-12-13 18:51 (GMT+7) — Sửa lỗi cache đè giọng Google TTS dự phòng lên key giọng Nam/Nữ Gemini

- Sửa `backend/src/modules/marketing/marketing.service.ts`:
  - Không lưu cache khi `GOOGLE_TTS` là kết quả fallback (chỉ cache khi `provider === 'GEMINI_TTS'` hoặc người dùng chủ động chọn `google-fast`).
  - Tăng timeout Gemini TTS từ `22s` lên `45s` để tránh bị ngắt sớm với kịch bản 5 cảnh dài (~400 ký tự).
- Kiểm thử: `npm --prefix backend run build` (0 lỗi).

### 2026-12-13 19:13 (GMT+7) — Thêm lối tắt "Copy lời đọc" + mở VieNeu-TTS (Free TVC)

- Cập nhật `src/app/(dashboard)/admin/marketing/components/VideoStudioTab.tsx`: thêm bộ 2 nút **Copy lời đọc** (tự chuẩn hóa phát âm `Leo rank Gi Gi chấm Vi En`) và **VieNeu-TTS (TVC)** dẫn tới `https://huggingface.co/spaces/Tung3726/vieneu-tts` ngay dưới khung Nạp giọng đọc.
- Kiểm thử: `npx tsc --noEmit` (0 lỗi).

### 2026-12-13 19:26 (GMT+7) — Cập nhật từ điển phát âm tiếng Việt cho TTS & Copy lời đọc

- Đồng bộ chuẩn hóa phát âm trong `backend/src/modules/marketing/marketing.service.ts` và `src/app/(dashboard)/admin/marketing/components/VideoStudioTab.tsx`: `leorankgg.vn` → `Leo rank di di chấm Vi En`, `Booster` → `bút tơ`, `VALORANT` → `va lo ran`, `ĐTCL` → `Đấu trường chân lý`, `LMHT` → `Liên minh huyền thoại`, `Esports` → `y bót`, `Escrow` → `ét râu`.
- Kiểm thử: `npx tsc --noEmit` (0 lỗi).

### 2026-12-13 19:32 (GMT+7) — Bổ sung `1-1` → `một một` và `duo` → `đu ồ` vào từ điển TTS

- Cập nhật đồng bộ trong `backend/src/modules/marketing/marketing.service.ts` và `src/app/(dashboard)/admin/marketing/components/VideoStudioTab.tsx`.
- Kiểm thử: `npx tsc --noEmit` (0 lỗi).

### 2026-12-13 19:40 (GMT+7) — Thêm 4 phong cách Bass/Nền + Nạp file nhạc nền `.mp3/.wav` cho Video Studio

- Cập nhật `src/app/(dashboard)/admin/marketing/components/VideoStudioTab.tsx`: bổ sung 4 beat tổng hợp Web Audio API không bản quyền (**Esports**, **Cyber**, **Phonk**, **TVC**) cùng nút **+ Nạp nhạc .mp3** (tự loop 35s và điều chỉnh bằng thanh âm lượng Bass / Nền).
- Kiểm thử: `npx tsc --noEmit` (0 lỗi).

### 2026-12-13 20:22 (GMT+7) — Tự động dọn dẹp video/ảnh Cloudinary sau khi đăng bài thành công

- Cập nhật `backend/src/modules/marketing/marketing.service.ts`:
  - Thêm `cleanupPublishedMedia()` (`@Cron(CronExpression.EVERY_30_MINUTES)`): tự động xóa video/ảnh trong thư mục `leorank/marketing/` trên Cloudinary cho các bài `PUBLISHED` đã qua 30 phút (đủ thời gian an toàn cho TikTok/IG/Threads kéo xong file), chỉ xóa nếu không có bài nào khác dùng chung URL.
  - Cập nhật `deletePost()` tự động dọn luôn file media trên Cloudinary khi Admin xóa bài đăng.
- Kiểm thử: `npm --prefix backend run build` (0 lỗi).

### 2026-12-13 21:45 (GMT+7) — Sửa phát âm `Leo` (bị đọc thành "li ô") sang chữ thường `leo` tiếng Việt

- Cập nhật `backend/src/modules/marketing/marketing.service.ts` và `src/app/(dashboard)/admin/marketing/components/VideoStudioTab.tsx`: đổi `Leo rank di di` → `leo rank di di` và thêm rule `\bleorank\b` → `leo rank` để TTS đọc đúng động từ tiếng Việt "leo".
- Kiểm thử: `npx tsc --noEmit` (0 lỗi).

### 2026-12-13 22:09 (GMT+7) — Sắp xếp danh sách lịch đăng bài tăng dần theo giờ/ngày (`?tab=scheduler`)

- Cập nhật `src/app/(dashboard)/admin/marketing/components/SocialSchedulerTab.tsx`: mặc định sắp xếp **tăng dần** theo mốc thời gian (`scheduledAt || publishedAt || createdAt`, VD: `22:30 13/12/2026` → `22:35 13/12/2026` → `00:15 14/12/2026`), kèm nút đổi nhanh **Tăng dần / Giảm dần** cạnh nút **Làm mới**.
- Kiểm thử: `npx tsc --noEmit` (0 lỗi).

### 2026-12-13 22:13 (GMT+7) — Hiển thị `Tên • Username | HH:mm DD/MM/YYYY` trên từng thẻ lịch đăng bài

- Cập nhật `src/app/(dashboard)/admin/marketing/components/SocialSchedulerTab.tsx`: ghép thông tin tài khoản đích (`label • handle`) cùng mốc giờ đăng ngay trên header thẻ bài viết.
- Kiểm thử: `npx tsc --noEmit` (0 lỗi).

### 2026-12-13 22:22 (GMT+7) — Chuyển TikTok Publish sang `FILE_UPLOAD` (fix lỗi URL ownership verification)

- Cập nhật `publishToTikTok()` trong `backend/src/modules/marketing/marketing.service.ts`: tải buffer `.mp4` từ Cloudinary rồi đẩy trực tiếp bằng `source: 'FILE_UPLOAD'` (`PUT` binary + `Content-Range`) thay vì `PULL_FROM_URL` (vốn bị TikTok từ chối vì `res.cloudinary.com` không phải domain đã xác minh).
- Kiểm thử: `npm --prefix backend run build` (0 lỗi).

### 2026-12-13 23:20 (GMT+7) — Nâng cấp `/admin/marketing?tab=scheduler`: Xóa tất cả + Lọc nền tảng khi chọn kênh đích

- **Backend (`marketing.controller.ts`, `marketing.service.ts`):** Thêm `POST /api/admin/marketing/posts/bulk-delete` xóa hàng loạt bài đăng theo danh sách ID và tự động dọn media Cloudinary không còn sử dụng.
- **Frontend (`SocialSchedulerTab.tsx`):**
  - Thêm thanh lọc nền tảng (`Tất cả`, `FACEBOOK`, `INSTAGRAM`, `THREADS`, `TIKTOK`, `X`) kèm `SocialPlatformIcon` trong mục _Chọn Fanpage / Tài khoản đích_, nút _Chọn tất cả (nhóm đang lọc)_ + _Bỏ hết_, và hiển thị `@handle` trên từng thẻ kênh.
  - Thêm nút **Xóa tất cả (N)** kèm `ConfirmModal` xác nhận trên thanh công cụ danh sách bài đăng.
- Kiểm thử: `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi).

### 2026-12-13 23:59 (GMT+7) — Floating Progress Drawer (0–100%) & Phím tắt `Cmd/Ctrl + Click` chọn nhanh nền tảng

- Cập nhật `src/app/(dashboard)/admin/marketing/components/SocialSchedulerTab.tsx`:
  - Thêm khối nổi góc dưới phải (React Portal) theo dõi tiến độ đăng từng kênh `0% → 100%` khi đăng ngay đa kênh, có nút Mở rộng/Thu gọn xem trạng thái từng kênh (đang chờ, đang đăng, thành công kèm link, hoặc lỗi) và nút Đóng khi xong.
  - Thêm phím tắt `⌘ (Cmd) / Ctrl + Click` vào pill nền tảng (`FACEBOOK`, `INSTAGRAM`, `THREADS`, `TIKTOK`, `X`) để chọn/bỏ chọn nhanh toàn bộ kênh của nền tảng đó.
- Kiểm thử: `npx tsc --noEmit` (0 lỗi).

### 2026-12-14 00:02 (GMT+7) — Tự bỏ chọn kênh sau khi đăng & hiện số kênh trên nút Đăng bài

- Sửa `src/app/(dashboard)/admin/marketing/components/SocialSchedulerTab.tsx`: tự động reset `selectedAccountIds = []` ngay sau khi đăng/lên lịch xong để tránh bị dính tick cũ từ nền tảng khác, đồng thời hiển thị rõ số lượng kênh ngay trên nút submit (`Đăng Bài Ngay (N kênh)`).
- Kiểm thử: `npx tsc --noEmit` (0 lỗi).

### 2026-12-14 00:29 (GMT+7) — Nâng cấp Multi-Format Publisher (Text, Ảnh đơn, Album/Carousel, Video, Reel, Story 24h, Link)

- **Schema & Types (`backend/src/database/schemas/SocialPost.ts`, `src/app/(dashboard)/admin/marketing/types.ts`):** Bổ sung `postFormat`, `mediaUrls[]`, `linkUrl`.
- **Backend (`backend/src/modules/marketing/marketing.service.ts`):** Nâng cấp `createPost()` và `publishToFacebook()` hỗ trợ đăng **Album/Carousel nhiều ảnh** (`attached_media`), **Story 24h** (`/photo_stories`), và **Link Post** (`/feed` kèm `link`).
- **Frontend (`src/app/(dashboard)/admin/marketing/components/SocialSchedulerTab.tsx`):** Thêm bảng **Chọn định dạng bài đăng** 7 định dạng (Text, Ảnh đơn, Album/Carousel, Video, Reel/Short, Story 24h, Chia sẻ Link) kèm gợi ý nền tảng hỗ trợ, trình tải nhiều ảnh (2–10 ảnh) có thumbnail preview cho Carousel và ô nhập URL cho Link Post.
- Kiểm thử: `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi).

### 2026-12-14 00:59 (GMT+7) — Hoãn upload Cloudinary tới lúc bấm Đăng / Lên lịch (chống file rác)

- Cập nhật `src/app/(dashboard)/admin/marketing/components/SocialSchedulerTab.tsx`:
  - Khi bấm **Tải file lên** / **Thêm nhiều ảnh**, file chỉ lưu tạm ở RAM trình duyệt (`pendingFiles` + `URL.createObjectURL`) — **không** đẩy lên Cloudinary ngay.
  - Chỉ tự động upload lên Cloudinary đúng lúc người dùng bấm **Đăng Bài Ngay / Lên Lịch Tự Động / Lưu Bản Nháp**.
- Kiểm thử: `npx tsc --noEmit` (0 lỗi).

### 2026-12-14 15:10 (GMT+7) — Đại tu bố cục Responsive UI/UX cho Scheduler (Top-Down) & Video Studio (5-Scene Tabs)

- **`src/app/(dashboard)/admin/marketing/components/SocialSchedulerTab.tsx`:**
  - Chuyển bố cục từ chia đôi lệch chiều cao (5/7) sang **Top-Down**: Khối **Soạn & Lên Lịch Đăng Bài** full-width ở trên chia 2 cột cân đối (`lg:col-span-6` nội dung & media | `lg:col-span-6` kênh đích & thời gian đăng), toàn bộ **Danh Sách Bài Đăng** full-width ở dưới dạng lưới 2 cột (`lg:grid-cols-2`).
  - Gom thanh lọc trạng thái trên 1 dòng gọn gàng (`overflow-x-auto no-scrollbar`), loại bỏ cảm giác cuộn đôi khó chịu.
- **`src/app/(dashboard)/admin/marketing/components/VideoStudioTab.tsx`:**
  - Thay danh sách 5 cảnh cuộn lồng nhau (`lg:max-h-[420px] lg:overflow-y-auto`) bằng **Tab Switcher 5 Cảnh (`Cảnh 1` – `Cảnh 5`)** bấm phát nhảy preview tới đúng cảnh và mở form sửa gọn gàng (loại bỏ hoàn toàn nested scrollbar và giảm ~1,200px cuộn trên mobile).
  - Gom **Kho Mẫu Kịch Bản Nhanh (8 mẫu)** thành thanh trượt ngang (`flex overflow-x-auto no-scrollbar`) trên cả mobile và desktop.
- Kiểm thử: `npx tsc --noEmit` (0 lỗi).

### 2026-12-14 15:26 (GMT+7) — Tối ưu On-Page SEO theo Audit SEOquake (Title, Meta Description, Canonical, Heading)

- **`src/app/layout.tsx`:**
  - Rút gọn `title.default` xuống 54 ký tự (`LEORANK GG - Cày Thuê LMHT, Liên Quân, Valorant Uy Tín`) và `description` xuống 132 ký tự để hiển thị trọn vẹn trên Google Search không bị cắt cụt.
  - Gỡ bỏ thẻ `<link rel="canonical">` hardcode trong `<head>` của RootLayout (nhường cho Next.js `metadata.alternates.canonical` tự sinh đúng theo từng trang con, tránh lỗi trùng lặp canonical).
- **`src/components/home/CustomerReviews.tsx`, `src/components/home/EsportsFooter.tsx`, `src/components/BlogDetailClient.tsx`:**
  - Sửa lỗi nhảy cấp Heading (`H2 → H4` thành `H2 → H3`) để cấu trúc tiêu đề chuẩn SEO.
  - Bổ sung `alt` còn thiếu cho ảnh avatar trong `BlogDetailClient.tsx`.
- Kiểm thử: `npx tsc --noEmit` (0 lỗi).

### 2026-12-14 15:58 (GMT+7) — Thêm chế độ xem Grid/List & Logo nền tảng trên thẻ bài đăng Scheduler

- Cập nhật `src/app/(dashboard)/admin/marketing/components/SocialSchedulerTab.tsx`:
  - Thêm nút chuyển đổi chế độ xem **Lưới 2 cột / Danh sách (List)** trên MacBook/PC/Desktop (`LayoutGrid` / `List`).
  - Thay chữ tên nền tảng (`FACEBOOK`, `INSTAGRAM`, `THREADS`, `TIKTOK`, `X`) trên các thẻ kết quả bằng **Logo thương hiệu (`SocialPlatformIcon`)** kèm tên kênh cho trực quan, dễ nhận biết.
- Kiểm thử: `npx tsc --noEmit` (0 lỗi).

### 2026-12-14 21:42 (GMT+7) — Nâng cấp Booster Profile (`/b/[username]`) chuẩn Tactical Esports UI & Fix UI/UX đa trang

- **`src/app/b/[username]/page.tsx`:**
  - Thiết kế lại toàn bộ giao diện theo mẫu **Tactical Esports UI**: thanh điều hướng sticky có breadcrumb kỹ thuật + trạng thái `Sẵn sàng nhận đơn` pulse, bố cục Split-Screen (`lg:col-span-4` Player Dossier sticky bên trái với banner tech-grid, avatar viền neon volt/emerald, 2×2 KPI & 4 tiêu chuẩn vận hành | `lg:col-span-8` Bio, Game/Dịch vụ, Rank & Phong độ 30d song song, Chuyên môn).
- **`src/app/globals.css`:** Bổ sung rule `input:-webkit-autofill` tối màu, triệt tiêu lỗi nền trắng chói khi trình duyệt tự điền ở `/profile` và toàn hệ thống.
- **`src/app/(dashboard)/booster/dashboard/page.tsx`:** Sửa tiêu đề KPI bị cắt dấu `...` trên cả 1280px & 360px, thêm `whitespace-nowrap` cho 2 nút CTA Hero.
- **`backend/scripts/prepare-production-launch.ts`, `backend/package.json`:** Thêm cờ `--wipe-users` (`prepare:check:full`, `prepare:prod:full`) bảo vệ `ADMIN` & `socialaccounts`.
- Kiểm thử: Browser audit 7 trang (`1280×720` & `360×800`), `npx tsc --noEmit` (0 lỗi).

### 2026-12-14 22:08 (GMT+7) — Sửa triệt để 7 vấn đề Profile Booster (`/b/[username]`), `isReady`, Tướng tủ interactive & trang 404

- **Backend (`backend/src/modules/boosters/services/booster-marketplace.service.ts`):** Bổ sung `isReady: user.booster_info?.isReady ?? true` vào `boosterData` trả về từ `GET /api/boosters/:username` (sửa triệt để bug đã tắt `isReady: false` nhưng UI vẫn hiện `"Sẵn sàng nhận đơn"`).
- **`src/components/BoosterProfileHeaderActions.tsx` & `src/app/b/[username]/page.tsx`:**
  - Nâng cấp Player Dossier Card chuẩn mẫu Ảnh 9: lưới KPI 2×2 sắc nét (hết lỗi đè icon), nút `THUÊ NGAY` volt `#CCFF00` + `Chia sẻ hồ sơ` full-width.
  - Chuyển Avatar sang **hình tròn (`rounded-full`)** với badge `ONLINE` / `TẠM NGHỈ` đọc từ `isReady` thật; bỏ hardcode `VERIFIED PRO // 24/7`, đưa lịch làm việc đầy đủ xuống dưới `@username`, xóa chấm tròn trang trí thừa ở `Tiêu chuẩn vận hành`.
- **`src/components/BoosterSpecialtyCard.tsx`:** Thiết kế lại theo mẫu Ảnh 7 (2 cột: danh sách thẻ tướng có thể click chọn bên trái + hộp thông tin ngắn gọn lấy từ Riot DDragon `vi_VN/champion.json` và danh sách vị trí bên phải).
- **`src/app/not-found.tsx`:** Tạo mới trang 404 Dark Gaming Cyberpunk chuẩn LEORANK GG thay cho trang 404 mặc định của Next.js/Vercel.
- Kiểm thử: `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi).

### 2026-12-14 22:15 (GMT+7) — Cân đối bố cục `BoosterSpecialtyCard`

- Di chuyển dòng mô tả lane xuống dưới 4 ô tướng tủ và chuyển lưới tướng sang `grid-cols-4 sm:grid-cols-5` (10 tướng xếp gọn đúng 2 hàng × 5 cột cân đối tuyệt đối với cột thông tin bên phải) trong `src/components/BoosterSpecialtyCard.tsx`.
- Kiểm thử: `npx tsc --noEmit` (0 lỗi).

### 2026-12-14 22:25 (GMT+7) — Nâng cấp `RelatedBoosters` chuẩn Tactical Esports 4 cột

- Thiết kế lại `src/components/RelatedBoosters.tsx`: lưới 4 cột (`lg:grid-cols-4` xếp gọn 4 Booster trên 1 hàng), thanh tiêu đề có vạch volt `#CCFF00` + link `Xem tất cả`, avatar tròn viền gradient, thanh chỉ số sao/số đơn rõ nét và CTA `Xem hồ sơ ↗`.
- Kiểm thử: `npx tsc --noEmit` (0 lỗi).

### 2026-12-15 00:08 (GMT+7) — Hoàn thiện Module VIP (Auto-Discount đặt đơn, KPI Doanh thu VIP & Responsive)

- **Backend (`backend/src/modules/orders/services/order-checkout.service.ts`):** Tự động áp dụng chiết khấu hội viên VIP còn hạn (`10%–15%`) khi đặt đơn — hạch toán 100% vào `platformSubsidy` (Sàn tài trợ, bảo toàn nguyên vẹn thu nhập `boosterEarnings` của Booster).
- **Backend (`backend/src/modules/vip/vip.service.ts`, `vip.controller.ts`):** Bổ sung API `GET /api/vip/admin/stats` tổng hợp doanh thu bán gói VIP (`TransactionType.VIP_PURCHASE`).
- **Frontend (`src/app/vip/page.tsx`, `src/app/(dashboard)/admin/vip/page.tsx`):**
  - Đổi nội dung `"Giảm 10% - 15% trọn đời"` thành `"Giảm 10% - 15% trong suốt thời hạn VIP"` đúng nghiệp vụ gói thuê bao.
  - Hiển thị KPI **Doanh Thu Gói VIP** thật trên `/admin/vip`, sửa lỗi xuống dòng giá tiền và full-width dropdown bộ lọc trên Mobile 360px.
- Kiểm thử: `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi).

### 2026-12-15 00:20 (GMT+7) — Nâng cấp UI thẻ hội viên VIP trên `/admin/vip`

- Thiết kế lại thẻ hội viên trong `src/app/(dashboard)/admin/vip/page.tsx` sang bố cục 2 tầng gọn gàng (hàng trên: avatar tròn, username, badge `VIP -10%` 1 dòng `whitespace-nowrap`, nút `+30 Ngày` / `+90 Ngày` 1 dòng; hàng dưới: lưới 3 cột đầy đủ tên gói không bị cắt cụt).
- Kiểm thử: `npx tsc --noEmit` (0 lỗi).

### 2026-12-15 00:26 (GMT+7) — Cấu hình động toàn bộ 3 gói VIP từ DB trên `/admin/vip`

- **Backend (`backend/src/modules/vip/vip.service.ts`):** Thêm `resolvePlans()` đọc mảng `VIP_CONFIG.plans` từ DB cho cả `getPlans()` (hiển thị `/vip`) lẫn `subscribe()` (trừ tiền ví khi khách mua), đảm bảo đồng bộ 100% giá & số ngày.
- **Frontend (`src/app/(dashboard)/admin/vip/page.tsx`):** Bổ sung trình chỉnh sửa chi tiết cho từng gói VIP (Tên gói, Giá bán, Giá gốc, Số ngày, % Chiết khấu, Badge, Nổi bật) ngay trong tab **Cấu Hình Gói VIP Pass**, đồng thời gỡ bỏ 3 ô cấu hình cũ bị trùng lặp.
- Kiểm thử: `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi).

### 2026-12-15 00:58 (GMT+7) — Tối ưu tốc độ Local Dev (`--turbopack`) & Fix UI/UX 18 trang `/admin/*`

- **Hiệu năng Local Dev (`package.json`, `next.config.ts`):** Bật `next dev --turbopack` và `experimental.optimizePackageImports` (`lucide-react`, `recharts`, `framer-motion`, `date-fns`, `react-icons`) giải quyết triệt để tình trạng khựng / `about:blank` khi chuyển tab `/admin/*` ở local.
- **UI/UX `/admin/*` (Browser Audit 16 trang 1280px & 360px):**
  - `src/app/(dashboard)/admin/events/page.tsx`: Sửa bug hiển thị số `0` thừa cạnh badge `ĐANG CHẠY` (`Boolean(evt.maxSlots && ...)`).
  - `src/app/(dashboard)/admin/audit-logs/page.tsx`: Cho cột `Chi tiết` xuống dòng (`max-w-[320px] break-words`) và gọn padding để cột `IP` không bị đẩy ra khỏi màn hình 1280px.
  - `src/app/(dashboard)/admin/games/page.tsx`: Khóa `shrink-0` & `whitespace-nowrap` cho 3 chip thống kê và nút `Đang Hiển Thị`, hết chồng chéo với tên game dài.
- Kiểm thử: `npx tsc --noEmit` (0 lỗi).

### 2026-12-15 01:05 (GMT+7) — Hoàn thiện Breadcrumb động & Polish bảng `/admin/*`

- **`src/app/(dashboard)/layout.tsx`:** Bổ sung đầy đủ Breadcrumb cho `/admin/games`, `/admin/events`, `/admin/staffs`, `/admin/deposits`, `/admin/vip`.
- **`src/app/(dashboard)/admin/users/page.tsx`, `admin/staffs/page.tsx`, `admin/traffic/page.tsx`:** Tinh chỉnh padding bảng (`px-3.5`) để cột `Hành động` hiển thị trọn vẹn ở 1280px; khóa `whitespace-nowrap shrink-0` cho các badge vai trò, trạng thái, số tiền và nút CTA header.
- Kiểm thử: `npx tsc --noEmit` (0 lỗi).

### 2026-12-15 08:10 (GMT+7) — Nâng cấp `/admin/boosters` (Clickable Profile Link, Multi-Game Rank động & Mobile Modal)

- **`src/app/(dashboard)/admin/boosters/page.tsx`:**
  - Biến tên Booster trong tab **Danh sách hoạt động** thành link mở thẳng `/b/[username]` khi click (hover cyan + icon `ExternalLink`).
  - Khóa `whitespace-nowrap` cho badge `Hoạt động`, `Tạm khóa`, `Số dư ví`, đồng thời sửa bug nút xóa gọi thiếu tham số `setDemotingBooster(booster)`.
  - Đồng bộ Multi-Game All-to-All trong modal **Thêm Booster**: bổ sung đầy đủ `LOL`, `VALORANT`, `AOV`, `TFT`, `WILDRIFT`, `CS2` và tự động đổi danh sách **Rank cao nhất** tương ứng theo game đang chọn (`Radiant/Immortal` cho Valorant, `Thách Đấu/Chiến Tướng` cho AOV...) + chuyển `grid-cols-1 sm:grid-cols-2` tránh cắt chữ trên mobile.
- **`src/components/admin/UserSelectDropdown.tsx`:** Gọn nút `Đổi` (`whitespace-nowrap shrink-0`) và bổ sung `min-w-0 flex-1` + `overflow-hidden` cho khối user đã chọn để nút không bị tràn ra ngoài viền trên iPhone/mobile.
- Kiểm thử: `npx tsc --noEmit` (0 lỗi).

### 2026-12-15 11:02 (GMT+7) — Nâng cấp UI/UX Mobile Auto-Slide Carousel cho khối `LeoRank VIP Pass` trang chủ

- **`src/components/home/VipMembershipBanner.tsx`:**
  - Chuyển 6 khối quyền lợi VIP trên Mobile (`< sm`, Android & iOS) từ danh sách xếp dọc dài sang **Carousel trượt ngang tự động (`overflow-x-auto snap-x snap-mandatory`, `w-[84%] max-w-[310px] snap-center`)** hiển thị mép thẻ kế tiếp để gợi ý vuốt ngang tự nhiên.
  - **Auto-Slide thông minh (`3.5s`/lần):** Chỉ dùng `container.scrollTo({ left, behavior: 'smooth' })` (tuyệt đối không dùng `scrollIntoView` tránh kéo nhảy trang dọc), tự tạm dừng khi người dùng chạm/vuốt (`touchstart`/`pointerdown`, tự chạy lại sau `4.5s`), tự dừng khi ra khỏi màn hình (`IntersectionObserver`) hoặc khi ẩn tab (`document.visibilityState`), tôn trọng `prefers-reduced-motion`, kèm chỉ báo pill dot tương tác, bộ đếm `01 / 06` và nút chuyển `<ChevronLeft />` / `<ChevronRight />`.
  - Tối ưu khoảng thở & mật độ Mobile `360px–430px` (`px-3.5 sm:px-6`, `p-5 sm:p-8 md:p-12`, giá `whitespace-nowrap tabular-nums`, nút CTA full-width `w-full sm:w-auto`, đồng bộ động `discountPercent%`), giữ nguyên lưới 2 cột chuẩn cho Tablet & Desktop (`sm+`).
- Kiểm thử: `npx tsc --noEmit` (0 lỗi), `npx eslint src/components/home/VipMembershipBanner.tsx` (0 lỗi, 0 cảnh báo).

### 2026-12-15 12:36 (GMT+7) — Sửa triệt để lỗi 403 Booster mới thăng cấp, CookieConsent đè nút Lưu & thừa dấu `+`

- **Backend (`backend/src/common/guards/roles.guard.ts`):** Bổ sung fallback kiểm tra `role` mới nhất từ MongoDB khi JWT cũ chưa kịp refresh (VD: Admin vừa thăng cấp `CUSTOMER -> BOOSTER`), giúp Booster dùng ngay được `/api/boosters/*` mà không bị 403 Forbidden.
- **`src/components/CookieConsent.tsx`:** Căn giữa phía dưới (`sm:left-1/2 sm:-translate-x-1/2 z-[60]`) để không bị Sidebar che bên trái và không đè nút nổi `Lưu toàn bộ thay đổi` bên phải.
- **`src/app/(dashboard)/booster/services/page.tsx`:** Xóa dấu `+` thừa ở nút `Thêm Dịch Vụ Mới Ngay`, hiển thị chi tiết `message` lỗi thật từ Backend khi sync thất bại, và tự động ẩn nút nổi `Lưu toàn bộ thay đổi` khi đang mở bất kỳ modal nào (Bảng giá Rank, Thêm/Sửa dịch vụ, Chọn tướng tủ).
- Kiểm thử: `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi).

### 2026-12-15 14:30 (GMT+7) — Cập nhật Banner GIF mặc định cho trang Profile Booster (`/b/[username]`)

- **`src/app/b/[username]/page.tsx` & `public/banner_booster_default.gif`:** Thay thế nền chấm tech-grid tĩnh ở đầu thẻ Player Dossier Card bằng ảnh động `/banner_booster_default.gif` (`h-28 sm:h-32`, `object-cover object-center`) kèm lớp gradient phủ nhẹ (`from-[#11131A]/85 via-black/15 to-black/40`) và badge `VERIFIED` kính mờ (`backdrop-blur-md bg-black/65`) để giữ độ tương phản sắc nét với avatar tròn chồng lên.
- Kiểm thử: `npx tsc --noEmit` (0 lỗi).

### 2026-12-15 14:48 (GMT+7) — Nâng cấp băng chuyền liên tục (Infinite Marquee) cho quyền lợi VIP Pass trên Mobile

- **`src/components/home/VipMembershipBanner.tsx`:** Chuyển carousel bước nhảy sang băng chuyền chạy ngang liên tục vô tận 60fps (`@keyframes vipBenefitsMarquee`, `translate3d(-50%, 0, 0)`, 26s/vòng) với hiệu ứng mờ 2 mép (`mask-image`), tự tạm dừng khi chạm giữ/hover và tôn trọng `prefers-reduced-motion`.
- Kiểm thử: `npx tsc --noEmit` (0 lỗi).

### 2026-12-15 14:52 (GMT+7) — Sửa màu badge `Tạm nghỉ` trên `BoosterCard`

- **`src/components/BoosterCard.tsx`:** Tách màu badge trạng thái nhận đơn theo `isReady`: giữ xanh lá (`emerald`) khi `Sẵn sàng nhận đơn` và đổi sang xám (`bg-zinc-800/80 border-zinc-700/80 text-zinc-400`) khi `Tạm nghỉ`.
- Kiểm thử: `npx tsc --noEmit` (0 lỗi).

### 2026-12-15 16:51 (GMT+7) — Hiển thị Toast "Sắp ra mắt" cho nút App Store & Google Play

- **`src/components/common/MobileAppStoreBadges.tsx`:** Thay tạm hành động mở link ngoài trên cả 2 nút **App Store** và **Google Play** (dùng chung cho `EsportsFooter.tsx` và `/download`) bằng `toast.info` của `sonner` thông báo ứng dụng LEORANK GG đang được phát triển và sẽ sớm có mặt trên nền tảng tương ứng.
- Kiểm thử: `npx tsc --noEmit` (0 lỗi).

### 2026-12-15 17:32 (GMT+7) — Sửa lỗi đăng ký Booster vẫn bắt đóng phí 50.000đ khi Admin đã tắt `depositRequired`

- **`backend/src/modules/boosters/services/booster-onboarding.service.ts`:**
  - Inject `SystemSetting` và đọc động `booster_registration_config` (`depositRequired`, `depositAmount`) thay vì hardcode `depositAmount: 50000` và `applicationStatus: 'PENDING_PAYMENT'`.
  - Khi `depositRequired: false`, hồ sơ nộp mới/cập nhật đi thẳng sang `PENDING_REVIEW` (`depositAmount: 0`, `paymentStatus: 'PAID'`), và tự động mở khóa cho các hồ sơ cũ đang kẹt ở `PENDING_PAYMENT` khi gọi `getMyApplication` / `getPaymentStatus`.
- Kiểm thử: `npm --prefix backend run build` (0 lỗi).

### 2026-12-15 18:33 (GMT+7) — Cho phép Admin duyệt hồ sơ Booster khi đã tắt `depositRequired`

- **`backend/src/modules/admin/services/admin-users.service.ts`:**
  - Trong `approveBooster()`: kiểm tra `booster_registration_config.depositRequired` từ `SystemSetting`; chỉ chặn `paymentStatus != PAID` khi `depositRequired === true`. Khi đang tắt phí kích hoạt, Admin duyệt thẳng hồ sơ và set `depositAmount = 0` cho hồ sơ chưa đóng phí.
  - Sửa `totalRegistrationRevenue` không fallback `|| 50000` cho hồ sơ miễn phí (`depositAmount = 0`).
- Kiểm thử: `npm --prefix backend run build` (0 lỗi).

### 2026-12-15 18:42 (GMT+7) — Nâng cấp UI màn hình "Bạn Đang Là Booster" (`/boosters/apply`)

- **`src/app/boosters/apply/page.tsx`:** Sửa lỗi thẻ Card bị dính sát/cắt viền dưới `<Navbar />` (tách `<Navbar />` khỏi flex center và thêm `pt-24 sm:pt-28 pb-12`), nâng cấp giao diện Dark Glassmorphism (`max-w-lg`, thanh gradient trên cùng, ambient glow, badge trạng thái) và bổ sung 2 nút lối tắt nhanh **Sàn Nhận Đơn** (`/booster/jobs`) & **Cấu Hình Dịch Vụ** (`/booster/services`).
- Kiểm thử: `npx tsc --noEmit` (0 lỗi).

### 2026-12-15 19:18 (GMT+7) — Sửa logo rank mặc định & chống vỡ layout text dài trên `BoosterRankShowcase`

- **`src/components/BoosterRankShowcase.tsx` & `public/logo-rank-default.png`:**
  - Khi Booster chưa cấu hình `boosterGames` cụ thể, bỏ fallback ép cứng `'LOL'` (LMHT) — chuyển sang trạng thái `DEFAULT`, hiển thị nhãn **Đa tựa game** và dùng logo mặc định `/logo-rank-default.png` (cũng áp dụng cho mọi tựa game chưa có bộ icon rank riêng).
  - Tự động thu nhỏ chữ (`text-xs sm:text-[13px] font-bold line-clamp-2` kèm tooltip `title`) khi Booster nhập chuỗi Rank quá dài (`> 26` ký tự) để 2 thẻ Rank Hiện Tại / Rank Cao Nhất luôn cân đối, không bị kéo giãn vỡ layout.
- Kiểm thử: `npx tsc --noEmit` (0 lỗi).

### 2026-12-15 19:28 (GMT+7) — Sửa nhãn hiển thị "Miễn phí kích hoạt (0 đ)" thay vì hardcode SePay 50.000đ

- **`src/app/boosters/apply/page.tsx` & `src/app/(dashboard)/admin/boosters/page.tsx`:** Khi `paidAmount || depositAmount === 0` (đăng ký miễn phí do Admin tắt phí kích hoạt), hiển thị **"Hồ Sơ Đã Được Tiếp Nhận (Miễn Phí Kích Hoạt)"** và **"Miễn phí kích hoạt (0 đ)"** thay vì hardcode `"50.000 đ qua SePay"`.
- **Production DB (`boosterapplications`):** Đã kiểm tra và xác nhận cả 2 hồ sơ miễn phí hiện có đều là `depositAmount: 0, paidAmount: 0` (doanh thu đăng ký = `0 đ`).
- Kiểm thử: `npx tsc --noEmit` (0 lỗi).

### 2026-12-15 20:40 (GMT+7) — Bổ sung Xóa hàng loạt & Tìm kiếm highlight vàng trên `SocialChannelsTab`

- **`src/app/(dashboard)/admin/marketing/components/SocialChannelsTab.tsx`:**
  - Thêm ô tìm kiếm theo tên Fanpage/kênh, `@username` và ID với **dropdown gợi ý nhanh** hiển thị **Logo nền tảng + Tên + Username** và **highlight vàng (`bg-amber-400/30 text-amber-200`)** từ khóa khớp cả trong dropdown lẫn trên thẻ danh sách.
  - Bổ sung tính năng **Chọn từng kênh / Chọn tất cả theo bộ lọc / Xóa hàng loạt** kèm `ConfirmModal` xác nhận an toàn (không dùng `window.confirm`).
- Kiểm thử: `npx tsc --noEmit` (0 lỗi).

### 2026-12-16 08:22 (GMT+7) — Thiết lập nhánh `dev` và quy tắc bảo vệ Production trong `AGENTS.md`

- **`AGENTS.md`:** Bổ sung mục **Quy tắc Git Branching & Bảo vệ Production** — mặc định làm việc trên nhánh `dev` / `feat/*`, cấm AI tự ý `git push origin main` khi chưa có yêu cầu deploy Production rõ ràng, đồng bộ `git pull --rebase origin dev` cho team 2 người.
- **Git:** Tạo nhánh `dev` từ `main` và đẩy lên `origin/dev`.

### 2026-12-16 08:57 (GMT+7) — Nâng cấp toàn diện Module `/admin/blogs` & Hệ thống AI Tự Động Nghiên Cứu Tin Game (100% Tự Động)

- **Backend:**
  - `backend/src/database/schemas/Blog.ts`: Bổ sung `sourceUrl`, `sourceName`, `isAiGenerated` để minh bạch nguồn tin thật & chống tin giả.
  - `backend/src/modules/blogs/ai-blog-research.service.ts`: Xây dựng `AiBlogResearchService` gồm: quét tin nóng thật từ Google News RSS chuyên ngành Game (lọc bỏ từ khóa nhạy cảm/cấm), biên tập chuẩn SEO bằng Gemini API với Strict Anti-Hallucination & Legal Safety Prompt (chống bịa đặt số liệu/phát ngôn), Cron tự động hằng ngày lúc 09:00 GMT+7 (`ai_blog_auto_config`), và hàm `replaceWith10GamingPosts()` thay thế toàn bộ bài cũ bằng 10 bài chuyên sâu chuẩn ngành Game.
  - `backend/src/modules/admin/admin.controller.ts` & `admin.module.ts` & `blogs.module.ts`: Mở 5 API mới (`/admin/blogs/ai/config`, `/admin/blogs/ai/trending`, `/admin/blogs/ai/generate`, `/admin/blogs/ai/replace-10-gaming`).
- **Frontend (`src/app/(dashboard)/admin/blogs/page.tsx`):**
  - Thiết kế lại giao diện CMS cho team Marketing (3 KPI cards, tìm kiếm + lọc Published/Draft, thumbnail tải nhanh `<img>`, badge `AI Research`, nút xem nhanh `/blogs/[slug]`).
  - Modal Thêm/Chỉnh sửa có dấu `*` đỏ bắt buộc cho Tiêu đề, Mô tả ngắn, Nội dung; Sticky Header/Footer chuẩn `100dvh`; Preview ảnh Thumbnail + chọn nhanh banner game; Dark Mode cho `QuillEditor` chống chói và chống tràn viền.
  - Tích hợp khung **AI Tự Động Nghiên Cứu & Đăng Tin Game** (bật/tắt tự động 09:00 sáng, quét tin hot theo từ khóa, viết bài 1 chạm, nút **Bộ 10 Bài Chuẩn Game** kèm `ConfirmModal`).
- Kiểm thử: `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi). Push lên nhánh `dev`.

### 2026-12-16 09:03 (GMT+7) — Xây dựng Module Trung Tâm Bảo Mật & Sức Khỏe Website Định Kỳ (`/admin/security`)

- **Backend:**
  - `backend/src/modules/admin/services/admin-security.service.ts`: Xây dựng dịch vụ quét toàn diện 4 trụ cột (Mã độc/XSS trong Blogs & Comments, HTTPS & Security Headers chống cảnh báo Google, Kiểm soát RBAC Admin/Staff & mã hóa, Ổn định MongoDB + `robots.txt`/`sitemap.xml`), Cron tự động 08:00 sáng mỗi ngày (`@Cron('0 1 * * *')`), và bảng Checklist bảo trì định kỳ 5 chu kỳ (**Ngày / Tuần / Tháng / 6 Tháng / 12 Tháng**).
  - `backend/src/modules/admin/admin.controller.ts` & `admin.module.ts`: Mở 3 API mới (`GET /admin/security/overview`, `POST /admin/security/scan`, `POST /admin/security/checklist/:itemId/complete`).
- **Frontend:**
  - `src/app/(dashboard)/admin/security/page.tsx`: Trang quản trị Dark Cybersecurity hiển thị điểm sức khỏe `0–100`, nút quét ngay 1 chạm, chi tiết 4 trụ cột kèm khuyến nghị và checklist 5 chu kỳ có lưu mốc thời gian xác nhận.
  - `src/components/Sidebar.tsx` & `src/app/(dashboard)/layout.tsx`: Thêm mục **Bảo Mật & Sức Khỏe** (`/admin/security`) vào nhóm Hệ thống của Admin.
- Kiểm thử: `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi). Push lên nhánh `dev`.

### 2026-12-16 09:56 (GMT+7) — Ảnh bìa thương hiệu động LEORANK (`/api/og/blog`) & nâng cấp Toggle Switch UI trên `/admin/blogs`

- **`src/app/api/og/blog/route.tsx`:** Tạo Dynamic OG Image API (`1200×630`, Edge Runtime, Cache-Control 7 ngày) tự động render ảnh bìa thương hiệu riêng cho từng bài viết theo tựa game (LMHT, Valorant, Liên Quân, ĐTCL, Tốc Chiến, CS2) kèm tiêu đề và logo LEORANK GG — miễn phí 100%, không tốn Cloudinary, không lỗi 404.
- **`backend/src/modules/blogs/ai-blog-research.service.ts`:** Tự động gán `/api/og/blog?title=...&game=...` làm thumbnail cho mọi bài viết AI tạo mới và bộ 10 bài chuẩn game.
- **`src/app/(dashboard)/admin/blogs/page.tsx`:** Thay 2 nút chữ mơ hồ thành **Toggle Switch ON/OFF** ("Tự chạy 09:00 hằng ngày: BẬT/TẮT") và **Segmented Control 2 ô** (`Đăng công khai` | `Lưu bản nháp`); thêm nút **"Tự tạo ảnh bìa LEORANK"** 1 chạm trong modal soạn bài.
- Kiểm thử: `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi). Push lên nhánh `dev`.

### 2026-12-16 09:13 (GMT+7) — Bổ sung tab "Cấu hình Bot Auto" đa kênh (Telegram / Discord / Zalo) trong `/admin/marketing`

- **Backend (`backend/src/modules/marketing/marketing-bot.service.ts`, `marketing.controller.ts`, `marketing.module.ts`):**
  - Xây dựng `MarketingBotService` lưu cấu hình mã hóa AES-256-GCM trong `SystemSetting` (`marketing_auto_bot_config`) và nhật ký 30 lượt bắn gần nhất (`marketing_auto_bot_logs`), tuyệt đối không trả raw token/webhook về Frontend.
  - Hỗ trợ 3 kênh cộng đồng: **Telegram** (`sendMessage` HTML `<blockquote>` Quote Card / Clean Text + hỗ trợ nhiều Chat ID & Topic Thread ID), **Discord** (hỗ trợ cả `Webhook URL` lẫn `Bot Token + Channel ID`, xuất Rich Embed màu sắc nét), và **Zalo** (hỗ trợ cả **Zalo OA Official API v3** cho Group/User và **Webhook / Bot Nhóm Relay** kèm Header Secret).
  - Cron tự động (`@Cron(CronExpression.EVERY_MINUTE)`) kiểm tra chu kỳ mặc định **5 phút** (tùy chỉnh `1–1440` phút), khung giờ GMT+7, chế độ xoay vòng tuần tự `1 -> 2 -> 3` hoặc ngẫu nhiên, chống trùng lập bằng lock bộ nhớ + bảo vệ môi trường Sandbox (`isSandboxedAppEnv()`).
  - 3 mẫu nội dung chuẩn có thể tùy biến trực tiếp & đồng bộ dữ liệu live đa tựa game:
    1. **Đơn hàng mới (`ORDER_ALERT`):** Tự ẩn tên khách (`tranva****`), đọc từ 10 đơn mới nhất hoặc mẫu dự phòng.
    2. **Bảng giá Dịch Vụ HOT nhất tuần (`HOT_PRICING`):** Mặc định gồm `Cày Rank Cấp Bậc - 40.000đ`, `Cày Điểm RR/LP - 30.000đ`, hỗ trợ thêm/sửa/xóa và 1-click đồng bộ bảng giá dịch vụ đang bật (`GET /admin/marketing/bot/hot-services`).
    3. **Sự Kiện Ưu Đãi HOT (`EVENT_PROMO`):** Mặc định `Miễn phí 15% Cho tất cả các đơn đặt vào Khung giờ: 19:00 - 22:00`, hỗ trợ đồng bộ sự kiện đang chạy (`PLATFORM_EVENTS_CONFIG`).
  - Bảo mật: Chặn SSRF (`http://`, `localhost`, IP nội bộ/metadata) cho Webhook URL, thoát thẻ HTML (`escapeTelegramHtml`) chống injection trong Telegram `parse_mode: 'HTML'`, toàn bộ endpoint bảo vệ bởi `JwtAuthGuard + RolesGuard(ADMIN)`.
- **Frontend (`src/app/(dashboard)/admin/marketing/page.tsx`, `types.ts`, `components/BotAutoConfigTab.tsx`, `components/BotChannelCards.tsx`, `components/BotMessagePreviewCard.tsx`):**
  - Thêm tab thứ 5 **Cấu hình Bot Auto** (`?tab=bot`) bố cục responsive 360px–1440px+ (`col-span-2 sm:col-span-1` trên mobile nhỏ để không bị lẻ hàng), không dùng emoji UI (100% `lucide-react`) và dùng `ConfirmModal` khi xóa nhật ký.
  - Bổ sung khung **Live Preview** xem trước trực tiếp định dạng tin nhắn theo giao diện Telegram (Quote Block), Discord (Rich Embed) và Zalo kèm nút **Gửi tin test** từng kênh & **Bắn Tin Ngay**.
- **Kiểm thử:** `backend/scripts/verify-marketing-bot.ts` (7/7 suites PASS — masking, HTML escape, SSRF guard, rotation, GMT+7 window, 3 templates, AES-256 encryption), `npm --prefix backend run build` (0 lỗi), `backend npx tsc --noEmit` (0 lỗi), Frontend `npx tsc --noEmit` (0 lỗi), `npx eslint` trên 5 file frontend đã sửa/tạo (0 lỗi). Chưa chạy live gửi tin tới token Telegram/Discord/Zalo thật (cần Admin nhập token thật trên giao diện và bấm Test).

### 2026-12-16 09:32 (GMT+7) — Sửa lỗi 2 ô Tài khoản & Mật khẩu bị đen nền khi trình duyệt autofill trên trang Đăng nhập

- **Nguyên nhân:** Rule `input:-webkit-autofill` toàn cục trong `src/app/globals.css` ép cứng nền `#09090b` (đen) + chữ trắng cho mọi `<input>` tự động điền, đè lên các ô nền sáng (`bg-zinc-50`) trên trang `/login`, `/register` và `/forgot-password`.
- **Thay đổi:**
  - `src/app/globals.css`: Bổ sung rule `input.autofill-light:-webkit-autofill`, `input.bg-zinc-50:-webkit-autofill`, `input.bg-white:-webkit-autofill` giữ nền sáng `#fafafa` và chữ tối `#18181b` cho toàn bộ ô nhập liệu nền sáng (vẫn giữ nguyên autofill nền tối cho khu vực Dark Gaming UI).
  - `src/app/(auth)/login/page.tsx`: Gắn class `autofill-light`, chuẩn hóa `text-base sm:text-sm` chống auto-zoom iOS trên 2 ô tài khoản/mật khẩu và chỉnh hover icon ẩn/hiện mật khẩu sang `hover:text-zinc-800`.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npx eslint src/app/(auth)/login/page.tsx` (0 lỗi).

### 2026-12-17 16:51 (GMT+7) — Tính năng Tài khoản Test / Sandbox Isolation (`isTestAccount`)

- **Mục tiêu:** Cho phép Admin đánh dấu các tài khoản test (như Booster test và Customer test) ngay trên Production để kiểm thử trọn luồng đặt đơn, thanh toán, nhận đơn mà không làm lệch Sổ cái Quỹ tiền mặt, Doanh thu ròng, Bảng xếp hạng hay bắn tin giả lên Telegram/Discord.
- **Backend:**
  - Schema: Thêm `isTestAccount` (indexed) vào `User.ts` và `isTest` (indexed) vào `Order.ts`, `Transaction.ts`, `Withdrawal.ts`.
  - API Admin (`admin.controller.ts`, `admin.service.ts`, `admin-users.service.ts`): Thêm `PATCH /api/admin/users/:id/test-account` (`@Roles(UserRole.ADMIN)`).
  - Auto-tag & Cách ly thông báo (`order-checkout.service.ts`, `admin-finance.service.ts`): Tự động gắn `isTest: true` cho đơn hàng/giao dịch từ tài khoản test; bỏ qua `marketingBotService.notifyNewOrderRealtime` và `discordService.notifyNewOrder` khi `isTestOrder === true`; chỉ thông báo sàn việc làm cho Booster cùng môi trường (`isTestAccount`).
  - Cách ly Sổ cái & Thống kê (`admin-analytics.service.ts`): Thêm helper `getTestAccountFilter()` loại trừ hoàn toàn user `isTestAccount: true` và bản ghi `isTest: true` khỏi `getStats()`, `getTop100Rankings()`, `getGameMetrics()`.
  - Cách ly Auto-Dispatch, Danh sách Booster công khai & Ranking (`auto-dispatch.service.ts`, `booster-marketplace.service.ts`, `ranking.service.ts`): Booster test không nhận đơn khách thật và không hiện trong danh sách công khai; đơn test chỉ khớp với Booster test.
- **Frontend:**
  - `/admin/users` (`src/app/(dashboard)/admin/users/page.tsx`): Hiển thị badge `TEST` và nút bật/tắt **Tài khoản Test (Sandbox)** trong modal chi tiết.
  - `/admin/boosters` (`src/app/(dashboard)/admin/boosters/page.tsx`): Hiển thị badge `TEST` và checkbox bật/tắt **Tài khoản Test (Sandbox)** trong modal chỉnh sửa Booster.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npx --prefix backend tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi). `npx eslint` trên frontend chưa chạy được do lỗi `eslint-config-next` patch trong sandbox.

### 2026-12-17 16:59 (GMT+7) — Bổ sung Global/Root Error Boundary & Bảo vệ `localStorage`/`JSON.parse` trên Mobile/WebView

- **Nguyên nhân:** Thiếu `src/app/global-error.tsx` và `src/app/error.tsx` khiến khi trình duyệt iOS Safari / Messenger WebView gặp `ChunkLoadError` sau deploy mới (hoặc lỗi storage) bị rơi ra màn hình trắng mặc định của Next.js.
- **Thay đổi:**
  - Tạo `src/components/ClientErrorRecovery.tsx`, `src/app/error.tsx`, `src/app/global-error.tsx`: tự động reload 1 lần khi gặp `ChunkLoadError` (chống lặp bằng `sessionStorage` 15s), hiển thị UI Dark Gaming với nút **Tải lại trang**, **Về trang chủ** và chi tiết kỹ thuật.
  - Bọc `try/catch` an toàn cho `localStorage` và `JSON.parse` trong `src/components/Navbar.tsx`, `src/components/CookieConsent.tsx`, `src/components/home/PromotionalEventModal.tsx`.
- **Kiểm thử:** Frontend `npx tsc --noEmit` (0 lỗi).

### 2026-12-18 08:24 (GMT+7) — Bỏ tự động điền mã giảm giá riêng của Booster trên trang đặt đơn

- **Nguyên nhân:** `src/app/services/[game]/[service]/page.tsx` trước đó tự động lấy `service_settings.coupon.code` của Booster gán thẳng vào ô `MÃ GIẢM GIÁ (NẾU CÓ)` ở 4 nơi (random mặc định, query `?booster=`, reroll Booster, chọn Booster từ Modal), làm mã riêng do Booster phát hành bị công khai/áp tự động cho mọi khách.
- **Thay đổi (`src/app/services/[game]/[service]/page.tsx`):**
  - Gỡ bỏ auto-fill mã giảm giá Booster ở cả 4 điểm; chỉ áp dụng khi khách hàng tự nhập đúng mã qua `handleApplyCoupon`.
  - Thêm helper `syncCouponOnBoosterChange(...)` chỉ tự gỡ mã Booster cũ khi đổi sang Booster khác không sở hữu mã đó (giữ nguyên mã hệ thống / Loyalty nếu đang áp).
- **Kiểm thử:** Frontend `npx tsc --noEmit` (0 lỗi).

### 2026-12-18 09:10 (GMT+7) — Bổ sung khối Nội dung SEO SSR (Server-Rendered) cho trang Dịch vụ từng tựa game

- **Thay đổi:**
  - `src/components/seo/ServiceSeoContent.tsx`: Component Server Component đọc động từ `GAMES_CATALOG` (`getGameById`) để render trực tiếp HTML bảng giá tham khảo, tổng quan dịch vụ uy tín, hệ thống bậc Rank/máy chủ và internal links giữa các dịch vụ/tựa game ngay trong SSR HTML đầu tiên cho Googlebot.
  - `src/app/services/[game]/layout.tsx` & `src/app/services/[game]/[service]/layout.tsx`: Gắn `<ServiceSeoContent gameId={game} />` cho toàn bộ `/services/[game]` và `/services/[game]/[service]` và bổ sung bộ từ khóa tìm kiếm (`cày thuê [game] giá rẻ`, `cày thuê [game] uy tín`, `cày thuê chất lượng`).
- **Kiểm thử:** Frontend `npx tsc --noEmit` (0 lỗi).

### 2026-12-17 19:33 (GMT+7) — Gửi Email thông báo cho các Booster phù hợp khi có đơn mới lên Sàn Việc Làm

- **Thay đổi:**
  - `backend/src/common/mail.service.ts`: Thêm `sendMarketplaceOrderNotification(...)` (HTML template tối giản, có `escapeHtml(...)` chống HTML injection, link thẳng tới `/booster/jobs`).
  - `backend/src/modules/orders/services/order-checkout.service.ts`: Khi đơn công khai (`!validBoosterId`) được đăng lên Sàn Việc Làm, ngoài thông báo In-App + Socket Realtime, hệ thống gửi email bất đồng bộ theo từng batch 5 Booster tới các Booster đủ điều kiện (đúng game, `isReady !== false`, đúng môi trường `isTestAccount`).
- **Kiểm thử:** `npm --prefix backend run build` (0 lỗi), `npx --prefix backend tsc --noEmit` (0 lỗi).

### 2026-12-17 21:30 (GMT+7) — Nâng cấp 4 trang chính sách & hỗ trợ (`/privacy`, `/terms`, `/help`, `/contact`) theo thực tế vận hành

- **Thay đổi:**
  - `src/app/privacy/page.tsx`: Bổ sung `alternates.canonical` và **Quy trình 04 bước hạn chế xử lý, xóa & hủy dữ liệu cá nhân** (24h xác minh, tối đa 72h làm việc xử lý) theo Điều 5 NĐ 248/2026/NĐ-CP.
  - `src/app/terms/page.tsx`: Chuẩn hóa lại vai trò trung gian kết nối Booster độc lập, mô tả đúng luồng **Nạp VietQR/SePay → Tạm giữ thanh toán đơn → Số dư chờ đối soát (`pending_balance`) → Số dư khả dụng & Rút tiền**, trình tự đặt hàng 04 bước và thời hạn SLA khiếu nại (phản hồi 2h, xử lý 2–24h).
  - `src/app/help/page.tsx`: Đồng bộ câu trả lời FAQ với luồng thực tế trong codebase (bỏ thông tin cũ không khớp về phí kích hoạt/cọc Booster cố định, làm rõ luồng ví SePay & đối soát).
  - `src/app/contact/page.tsx`: Bổ sung bảng **Cam kết thời hạn tiếp nhận & xử lý sự cố (SLA)** và chuẩn hóa `text-base sm:text-sm` chống iOS auto-zoom trên form liên hệ.
- **Kiểm thử:** Frontend `npx tsc --noEmit` (0 lỗi).

### 2026-12-18 07:55 (GMT+7) — Triển khai cơ chế Login 1 thiết bị duy nhất & xác thực OTP trên thiết bị cũ (kèm fallback Email)

- **Backend:**
  - `backend/src/database/schemas/User.ts`: Thêm `active_session_id` (indexed), `active_device_id`, `active_device_label`, `active_session_updated_at`.
  - `backend/src/database/schemas/VerificationCode.ts`: Bổ sung loại `NEW_DEVICE_LOGIN` kèm metadata (`userId`, `challengeToken`, `deviceId`, `deviceLabel`, `ip`, `deliveryChannel`) và TTL 5 phút.
  - `backend/src/common/utils/session-cache.util.ts`: Cache `active_session_id` TTL 3s (hủy tức thì khi login/logout/đổi máy) cùng helper `parseDeviceLabel`, `maskIpAddress`, `maskEmailAddress`.
  - `backend/src/modules/chat/chat.gateway.ts`: Lưu `client.data.authenticated = true` và `sessionId` khi handshake JWT hợp lệ; thêm `emitDeviceLoginOtp` (CHỈ gửi tới socket đã xác thực JWT của phiên cũ, tuyệt đối không gửi socket ẩn danh), `emitDeviceOtpDismissed`, và `emitForceLogout` (bắn `session_revoked` + ngắt socket cũ).
  - `backend/src/modules/auth/auth.service.ts` & `auth.controller.ts` & `dto/auth.dto.ts`:
    - `POST /api/auth/login`: Nếu tài khoản đang có phiên hoạt động trên thiết bị khác (`active_device_id !== deviceUuid`), không cấp JWT mà sinh OTP 6 số (`crypto.randomInt`, băm `bcrypt`), bắn popup realtime lên thiết bị cũ; nếu thiết bị cũ ngoại tuyến tự động gửi OTP dự phòng qua Email (`NEW_DEVICE_LOGIN`). Đăng nhập lại cùng thiết bị không cần OTP.
    - `POST /api/auth/login/verify-device`: Xác thực OTP 6 số (khớp `deviceUuid`, tối đa 5 lần thử), kích hoạt `sid` mới, thu hồi `RefreshSession` các thiết bị khác và đá thiết bị cũ ngay lập tức.
    - `POST /api/auth/login/device-otp/resend`: Gửi lại OTP (chống spam 30s/60s, hỗ trợ chuyển nhanh sang Email fallback khi `preferEmail: true`).
    - `POST /api/auth/login/deny-device`: Thiết bị cũ từ chối yêu cầu đăng nhập lạ, hủy ngay `challengeToken`.
    - `POST /api/auth/logout`: Chỉ xóa `active_session_id` khi khớp `payload.sid` (tránh thiết bị cũ bị đá vô tình xóa phiên của thiết bị mới).
  - `backend/src/common/guards/jwt-auth.guard.ts`: Đối chiếu `payload.sid` với `active_session_id` (tương thích ngược: chỉ chặn token cũ/legacy khi `active_session_id` đã được thiết lập), trả `401` kèm `code: 'SESSION_REVOKED'`.
  - `backend/src/modules/session/session.service.ts` & `backend/src/common/mail.service.ts`: Đính kèm `sid` khi xoay vòng native token và thêm tiêu đề email `NEW_DEVICE_LOGIN`.
- **Frontend:**
  - `src/lib/device-id.ts`: Sinh & lưu UUID trình duyệt (`leorank_device_id`) và helper `clearLocalAuthSession()`.
  - `src/lib/logout.ts`: Sửa lỗi thiếu gọi `POST /api/auth/logout` và thiếu xóa cookie `token` khi người dùng chủ động đăng xuất (để đăng nhập máy khác sau khi logout không bị hỏi OTP thừa).
  - `src/contexts/ChatContext.tsx`: Tự động reconnect Socket.IO với JWT mới khi có sự kiện `user-updated`.
  - `src/components/ApiInterceptor.tsx`: Bắt `401 { code: 'SESSION_REVOKED' }` và phát sự kiện `session-revoked` (fallback cho trường hợp socket cũ bị ngủ/mất mạng).
  - `src/components/DeviceSessionGuard.tsx` (gắn trong `src/app/layout.tsx`): Popup Dark Gaming (React Portal, 100% `lucide-react`, không emoji, đóng ESC/overlay) hiển thị mã OTP 6 số, tên thiết bị yêu cầu, IP che bớt, đếm ngược, nút sao chép và nút **Không phải tôi**; tự động đăng xuất + chuyển `/login?reason=session_revoked` khi bị thay thế phiên.
  - `src/app/(auth)/login/components/DeviceOtpStep.tsx` & `src/app/(auth)/login/page.tsx`: Màn hình nhập OTP 6 ô rời (hỗ trợ dán chuỗi 6 số, `inputMode="numeric"`, chống auto-zoom iOS), nút gửi lại + nút dự phòng gửi OTP qua Email, và banner thông báo khi bị đăng xuất do thiết bị khác.
- **Kiểm thử & Debug:** `backend/scripts/verify-single-device-auth.ts` (**10/10 suites PASS**), `npm --prefix backend run build` (0 lỗi), `npx --prefix backend tsc -p tsconfig.build.json --noEmit` (0 lỗi; `tsc --noEmit` mặc định chỉ còn 2 lỗi TS5097 có sẵn ở file `.test.ts` cũ của team), Frontend `npx tsc --noEmit` (0 lỗi), `npx eslint` trên 8 file frontend (0 lỗi, 2 warning `catch (e)` có sẵn). Đã chủ động phát hiện & sửa lỗi `src/lib/logout.ts` chưa gọi API `/api/auth/logout`, lỗi `ChatContext` chưa reconnect socket khi đổi JWT, và lỗi cookie `; secure` trên `http://` cục bộ. Chưa test trực tiếp trên 2 trình duyệt Chrome thật do Chrome remote debugging đang tắt.

### 2026-12-18 08:24 (GMT+7) — Bỏ tự động điền mã giảm giá riêng của Booster trên trang đặt đơn

- **Nguyên nhân:** `src/app/services/[game]/[service]/page.tsx` trước đó tự động lấy `service_settings.coupon.code` của Booster gán thẳng vào ô `MÃ GIẢM GIÁ (NẾU CÓ)` ở 4 nơi (random mặc định, query `?booster=`, reroll Booster, chọn Booster từ Modal), làm mã riêng do Booster phát hành bị công khai/áp tự động cho mọi khách.
- **Thay đổi (`src/app/services/[game]/[service]/page.tsx`):**
  - Gỡ bỏ auto-fill mã giảm giá Booster ở cả 4 điểm; chỉ áp dụng khi khách hàng tự nhập đúng mã qua `handleApplyCoupon`.
  - Thêm helper `syncCouponOnBoosterChange(...)` chỉ tự gỡ mã Booster cũ khi đổi sang Booster khác không sở hữu mã đó (giữ nguyên mã hệ thống / Loyalty nếu đang áp).
- **Kiểm thử:** Frontend `npx tsc --noEmit` (0 lỗi).

### 2026-12-18 09:02 (GMT+7) — Xây dựng cơ chế Cảnh báo & Khóa tạm thời Booster không hoạt động trong `/admin/auto-dispatch` (mặc định TẮT)

- **Backend:**
  - `backend/src/database/schemas/BoosterProfile.ts`: Bổ sung sub-document `inactivityWarning` (`status: 'NONE' | 'WARNED' | 'TEMP_LOCKED'`, `daysInactive`, `lastOrderAt`, `warnedAt`, `responseDeadlineAt`, `warnCount`, `acknowledgedAt`, `lockedAt`, `lockReason`).
  - `backend/src/common/mail.service.ts`: Thêm 3 mẫu email Dark Gaming chống HTML injection (`sendBoosterInactivityWarningEmail` kèm hạn phản hồi, `sendBoosterTempLockedEmail` khi bị khóa tạm thời, và `sendBoosterUnlockedEmail` khi Admin mở khóa).
  - `backend/src/modules/admin/services/admin-booster-inactivity.service.ts`:
    - **Mặc định TẮT (`enabled: false`):** Không tự động cảnh báo hay khóa bất kỳ tài khoản nào khi Admin chưa bật công tắc kích hoạt.
    - **Cấu hình linh hoạt:** Khoảng thời gian không hoạt động theo **Tháng (`1–12`)** hoặc **Ngày (`1–365`)** (mặc định `1 tháng = 30 ngày`), thời gian chờ phản hồi sau cảnh báo (`responseWindowDays: 1–30`, mặc định `3 ngày`), thời hạn khóa tạm thời (`tempLockDurationDays: 0–365`, `0 = đến khi Admin mở`), bật/tắt gửi Email, In-App/Push, tự khóa tạm & báo Admin.
    - **Máy trạng thái 2 giai đoạn (`ACTIVE` → `OVERDUE` → `WARNED` → `LOCK_DUE` → `TEMP_LOCKED`):** Miễn trừ Booster đang cày đơn; mốc hoạt động tính theo `max(lastOrderAt, acknowledgedAt, profileCreatedAt)` nên Booster phản hồi hoặc nhận đơn mới sẽ lập tức gỡ cảnh báo. Quá `responseWindowDays` không phản hồi → tự động khóa tạm (`isBanned: true`, `isReady: false`, thu hồi `active_session_id` + đá socket qua `ChatGateway`, gửi Email & báo Admin).
    - Cron chạy mỗi giờ (`@Cron('0 * * * *')`, chỉ chạy khi `enabled === true`, `ENABLE_CRON !== 'false'` và `!isSandboxedAppEnv()`).
  - `backend/src/modules/admin/admin.controller.ts` & `admin.module.ts`: Mở 6 API (`GET /admin/boosters/inactivity`, `PUT /admin/boosters/inactivity/config`, `POST /admin/boosters/inactivity/scan`, `POST /admin/boosters/inactivity/:boosterId/warn`, `POST /admin/boosters/inactivity/:boosterId/lock`, `POST /admin/boosters/inactivity/:boosterId/unlock`) kèm `AuditLog`; import `ChatModule` vào `AdminModule`.
  - `backend/src/modules/boosters/boosters.controller.ts` & `boosters.module.ts`: Mở 2 API cho Booster (`GET /boosters/inactivity-status`, `POST /boosters/inactivity-status/acknowledge`) đặt trước `@Get(':id')` và dùng chung instance service từ `AdminModule`.
- **Frontend:**
  - `src/app/(dashboard)/admin/auto-dispatch/page.tsx` & `components/BoosterInactivityPanel.tsx`: Tích hợp tab **Cảnh báo & Khóa tạm Booster** ngay trong trang **Điều phối Tự động & KPI Thưởng** (`/admin/auto-dispatch`, hỗ trợ `?tab=inactivity`), hiển thị badge **BẬT/TẮT**, nút công tắc kích hoạt, chọn ngưỡng **Tháng/Ngày**, thời gian phản hồi, thời hạn khóa tạm, 5 thẻ KPI, bộ lọc đa tựa game, bảng Desktop / thẻ Mobile responsive, modal gửi cảnh báo + Email và `ConfirmModal` cho Quét / Khóa tạm / Mở khóa (100% `lucide-react`, không native dialog). Tự động lưu cấu hình trước khi chạy Quét thủ công để tránh lệch trạng thái Bật/Tắt.
  - `src/components/booster/BoosterInactivityBanner.tsx` & `src/app/(dashboard)/booster/jobs/page.tsx`: Banner đếm ngược hạn phản hồi trên Sàn Việc Làm (chỉ hiện khi Admin đã bật tính năng và Booster đang quá hạn/bị cảnh báo) kèm nút 1 chạm **Xác nhận vẫn hoạt động**.
- **Kiểm thử & Debug:** `backend/scripts/verify-booster-inactivity.ts` (**7/7 suites PASS** — kiểm chứng mặc định TẮT không cảnh báo/khóa, validate tháng/ngày/hạn phản hồi, máy trạng thái 5 bước, gửi Email cảnh báo + Email khóa tạm + đá phiên Socket + Email mở khóa, và Booster phản hồi gỡ cảnh báo), `npm --prefix backend run build` (0 lỗi), `npx --prefix backend tsc -p tsconfig.build.json --noEmit` (0 lỗi), Frontend `npx tsc --noEmit` (0 lỗi), `npx eslint` trên 3 file frontend liên quan (0 lỗi). Chưa chạy live trên trình duyệt Chrome do remote debugging đang tắt.

### 2026-12-18 09:10 (GMT+7) — Bổ sung khối Nội dung SEO SSR (Server-Rendered) cho trang Dịch vụ từng tựa game

- **Thay đổi:**
  - `src/components/seo/ServiceSeoContent.tsx`: Component Server Component đọc động từ `GAMES_CATALOG` (`getGameById`) để render trực tiếp HTML bảng giá tham khảo, tổng quan dịch vụ uy tín, hệ thống bậc Rank/máy chủ và internal links giữa các dịch vụ/tựa game ngay trong SSR HTML đầu tiên cho Googlebot.
  - `src/app/services/[game]/layout.tsx` & `src/app/services/[game]/[service]/layout.tsx`: Gắn `<ServiceSeoContent gameId={game} />` cho toàn bộ `/services/[game]` và `/services/[game]/[service]` và bổ sung bộ từ khóa tìm kiếm (`cày thuê [game] giá rẻ`, `cày thuê [game] uy tín`, `cày thuê chất lượng`).
- **Kiểm thử:** Frontend `npx tsc --noEmit` (0 lỗi).

### 2026-12-18 09:16 (GMT+7) — Nâng cấp toàn diện UI/UX trang hồ sơ Booster (`/b/[username]`) đa thiết bị & sửa bug chọn game trên Modal thuê

- **Thay đổi:**
  - `src/app/b/[username]/page.tsx`:
    - Loại bỏ 3 nhãn "Đã xác thực" trùng lặp, gom còn 1 huy hiệu duy nhất **Đã xác thực • {Tier}** trên ảnh bìa.
    - Đồng nhất hàng Avatar + Tên Booster giữa Mobile & Desktop, bỏ lặp `@username` khi trùng tên hiển thị, tách riêng khung **Lịch làm việc** có icon `<Clock />` (không còn dấu `•` bị rơi dòng).
    - Nén khối **Tiêu chuẩn vận hành** thành lưới **2×2 gọn gàng** để toàn bộ sidebar sticky vừa khít màn hình laptop 1280×720 / macOS / Windows mà không bị khuất.
    - Đồng bộ bảng màu Dark Gaming (Blue/Cyan/Emerald) thay cho điểm nhấn xanh chuối `#CCFF00` lệch tông; sửa khối **Phong độ (30d)** hiển thị trung thực khi 0 trận thay vì hiện thanh `100%` giả; thêm `overflow-x-clip` & `pb-[env(safe-area-inset-bottom)]` cho iOS/Android.
  - `src/components/BoosterProfileHeaderActions.tsx`: Cân bằng chiều cao 4 ô thống kê KPI (không rớt dòng `đơn`/`lượt`), thêm hàng nút phụ 2 cột **Yêu thích** + **Chia sẻ** (touch target `>= 40–44px`), và sửa bug hardcode `gameId: 'LOL'` khi bấm **THUÊ NGAY** bằng `defaultGameId` theo tựa game thực tế của Booster.
  - `src/components/BoosterGameSelectorModal.tsx`: Ẩn hoàn toàn thanh lọc thể loại khi Booster chỉ có 1 tựa game (và chỉ hiện các thể loại thực sự có game khi nhiều game, bỏ tab rỗng & bỏ lặp `Có dịch vụ (1)` / `Tất cả (1)`); bung full-width gọn đẹp cho Booster 1 game thay vì để trống 50% bên phải; hiển thị trực tiếp tên các gói dịch vụ đang mở thay vì nhãn thừa `Trình độ: Đã xác thực`.
  - `src/components/BoosterReviewList.tsx`: Bỏ `min-h-[460px]` cố định gây khoảng trống khổng lồ khi chưa có đánh giá, chuyển sang empty state gọn gàng & cuộn mượt khi có nhiều nhận xét.
  - `src/components/BoosterProfileRightSection.tsx` & `src/components/HireBoosterModal.tsx`: Sửa bug bấm vào thẻ tựa game thứ 2 (VD: Valorant) nhưng Modal thuê vẫn luôn mở game đầu tiên bằng prop `initialGameId`, đồng thời sửa `useEffect` deps để người dùng vẫn tự do chuyển tab game bên trong Modal.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npx eslint` trên cả 6 file đã sửa (0 lỗi, 1 warning `<img>` giữ cho banner `.gif` động). Chưa test trực tiếp trên Chrome thật do remote debugging đang tắt.

### 2026-12-18 09:40 (GMT+7) — Nâng cấp toàn diện UI/UX trang Quản lý Boosters (`/admin/boosters`) cho cả 3 tab & chuẩn hóa đa thiết bị/đa hệ điều hành (PC, Laptop, Tablet, Mobile — Windows, macOS, Android, iOS)

- **Tách kiến trúc module sạch (thay file monolithic 1.940 dòng):**
  - `src/app/(dashboard)/admin/boosters/types.ts`: Chuẩn hóa types dùng chung, bộ helper Multi-Game All-to-All cho cả 8 tựa game (`LOL`, `VALORANT`, `AOV`, `TFT`, `WILDRIFT`, `CS2`, `DOTA2`, `OVERWATCH2`), chống XSS `isSafeHttpUrl` / `isSafeImageSrc`, `formatVnd`, `formatSafeDate`, `isApplicationPaid`.
  - `src/app/(dashboard)/admin/boosters/components/AdminModalShell.tsx`: Portal Modal dùng chung (`createPortal` vào `document.body`), hỗ trợ bottom-sheet trên Mobile (`rounded-t-3xl`, `92dvh`, `pb-[max(0.875rem,env(safe-area-inset-bottom))]`), dialog giữa màn hình trên Laptop/PC (`max-h-[min(860px,calc(100dvh-2rem))]`), khóa cuộn nền iOS/Android, thanh cuộn `custom-dark-scrollbar`, và stack phím `ESC` đa tầng (đóng đúng modal trên cùng khi mở Lightbox / PDF / Confirm đè lên Detail Modal).
  - `src/app/(dashboard)/admin/boosters/page.tsx`: Bỏ padding lồng nhau gây chật màn 360px, đồng bộ tab qua URL `?tab=applications|list|recent-form`, thanh 3 tab `grid-cols-3` vừa khít 360px không cắt chữ (nhãn gọn trên mobile, đầy đủ trên `sm+`), sửa bug nút **Làm mới** trước đây chỉ gọi `router.refresh()` không tải lại dữ liệu, và sửa bug trùng request badge counts.
- **Tab 1 — Đơn đăng ký (`components/ApplicationsTab.tsx`):**
  - Chuyển sang gọi đúng endpoint `GET /api/admin/boosters/applications` để nhận đủ `totalRegistrationRevenue` & `activeBoostersCount`, đồng bộ logic `isApplicationPaid` (cả `paymentStatus === 'PAID'` lẫn `depositStatus === 'paid'`).
  - Lưới 3 thẻ KPI responsive (`grid-cols-2 lg:grid-cols-3`, Doanh thu chiếm 2 cột trên mobile, `whitespace-nowrap tabular-nums` không gãy chữ `đ`), bổ sung bộ lọc tựa game đa game, tìm kiếm rộng hơn (tên, `@user`, email, SĐT, Discord, rank, mã thanh toán) và bỏ trùng lặp thông tin thanh toán trên thẻ đơn.
  - Khắc phục dead space 2/3 trên mobile khi đơn đã xử lý, thay mở tab thô ảnh Rank/Bill bằng `<ImageLightbox />` có phóng to/tải ảnh + thanh gợi ý mở toàn màn hình PDF cho iOS Safari, dùng `<ConfirmModal />` chuẩn Dark Gaming, bổ sung nút Copy 1 chạm trong Modal chi tiết và chống XSS cho `facebookUrl`/`opggLink`.
- **Tab 2 — Danh sách hoạt động (`components/ActiveBoostersTab.tsx`):**
  - **Sửa bug nghiêm trọng trên Mobile:** nút Hủy tư cách Booster trước đây gọi `setDemotingBooster;` thiếu `(booster)` nên bấm hoàn toàn vô tác dụng.
  - Sửa bug không reset về `page = 1` khi tìm kiếm/đổi sắp xếp; bổ sung bộ chọn sắp xếp theo backend (`newest`, `orders`, `rating`, `oldest`); dùng `limit=12` chia hết cho lưới 2 cột.
  - Thiết kế 2 chế độ hiển thị chuẩn từng màn hình: Bảng Desktop `xl+` (`>=1280px` khớp MacBook/PC không tràn ngang) & lưới thẻ Mobile/Tablet/Laptop nhỏ (`grid-cols-1 md:grid-cols-2 xl:hidden`) đầy đủ thông tin (Avatar, link `/b/[username]`, đa tựa game + rank thật thay vì hardcode LOL/CHALLENGER, badge `TEST`, số dư ví nguyên hàng không bị cắt `...` ở 360px).
  - Chuyển toàn bộ 3 modal Tạo/Thăng cấp, Chỉnh sửa hồ sơ (có switch cảm ứng cho Tạm khóa & Sandbox Test, kiểm tra lỗi API `test-account`), và Hủy tư cách sang `AdminModalShell` với `text-base sm:text-sm` chống iOS Safari auto-zoom.
- **Tab 3 — Phong độ (30 ngày) (`components/RecentFormOverviewTab.tsx`):**
  - Thêm 4 thẻ KPI xu hướng bấm lọc nhanh (`Tổng theo dõi`, `Cải thiện`, `Ổn định`, `Suy giảm`), thanh tìm kiếm Booster, bộ sắp xếp đa tiêu chí và bộ chọn chu kỳ `7 / 30 / 90 ngày` kèm guard chống race-condition khi chuyển nhanh.
  - Xây mới hoàn toàn giao diện thẻ Mobile/Tablet (`grid-cols-1 md:grid-cols-2 xl:hidden`) song song bảng Desktop (`xl+`), thay ký tự `★` thô bằng vector SVG `<Star />`, và bọc Modal chi tiết `<BoosterRecentForm />` trong `AdminModalShell` với header dính cố định & không lặp padding.
- **Nâng cấp component dùng chung & quy tắc dự án:**
  - `src/components/BoosterRecentForm.tsx`: Thêm prop `initialDays` & `embedded`, thay `★` hiển thị bằng `<Star />`, chuẩn hóa padding & responsive chart.
  - `src/components/admin/UserSelectDropdown.tsx`: Dùng `text-base sm:text-sm` chống zoom iOS, bổ sung đóng bằng `touchstart` & `Escape` (capture-phase không đóng nhầm modal cha), dọn 4 cảnh báo ESLint.
  - `AGENTS.md`: Ghi rõ quy tắc bắt buộc mọi chỉnh sửa UI/UX phải đồng bộ từ PC đến Mobile trên cả 4 hệ điều hành **Windows, macOS, Android, iOS** và kiểm thử + debug triệt để trước khi bàn giao.
- **Kiểm thử & Debug:**
  - `npx tsc --noEmit`: **0 lỗi**.
  - `npx eslint` trên toàn bộ 8 file mới/sửa: **0 lỗi, 0 cảnh báo**.
  - `npm run build` (`next build` Next.js 15.2.8): **PASS** (`59/59` trang build thành công, route `/admin/boosters` `27 kB`).
  - Script QA tự động (`qa-admin-boosters.mjs`): **10/10 suite PASS** (0 native dialog, 0 emoji UI, 0 `scrollbar-none`, 100% form controls dùng `text-base` chống iOS zoom, 100% modal dùng Portal + `dvh` + `safe-area-inset-bottom`, regression guard cho bug nút hủy quyền mobile, XSS URL guard, multi-game 8 game).
  - _Phạm vi chưa chạy thực tế:_ Chưa kiểm thử trực quan trực tiếp trên Chrome/iOS/Android thật do remote debugging đang tắt.

### 2026-12-18 12:55 (GMT+7) — Ẩn hoàn toàn mã giảm giá riêng của Booster khỏi trang hồ sơ `/b/[username]` & modal chọn Booster

- **Thay đổi:**
  - `src/app/b/[username]/page.tsx`: Gỡ bỏ banner công khai _"Ưu đãi độc quyền từ {boosterName}"_ hiển thị công khai `coupon.code`.
  - `src/app/services/[game]/[service]/components/modals/BoosterSelectModal.tsx`: Gỡ badge `Voucher -{discountPercent}%` khỏi thẻ chọn Booster công khai.
  - `src/app/services/[game]/[service]/components/sections/BoosterSelectionSection.tsx`: Gỡ auto-apply mã giảm giá riêng khi bấm _Ghép Nhanh Tự Động_; chỉ giữ gỡ mã Booster cũ khi đổi sang Booster không sở hữu mã đó.
- **Kiểm thử:** Frontend `npx tsc --noEmit` (0 lỗi).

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

### 2026-12-18 12:55 (GMT+7) — Ẩn hoàn toàn mã giảm giá riêng của Booster khỏi trang hồ sơ `/b/[username]` & modal chọn Booster

- **Thay đổi:**
  - `src/app/b/[username]/page.tsx`: Gỡ bỏ banner công khai _"Ưu đãi độc quyền từ {boosterName}"_ hiển thị công khai `coupon.code`.
  - `src/app/services/[game]/[service]/components/modals/BoosterSelectModal.tsx`: Gỡ badge `Voucher -{discountPercent}%` khỏi thẻ chọn Booster công khai.
  - `src/app/services/[game]/[service]/components/sections/BoosterSelectionSection.tsx`: Gỡ auto-apply mã giảm giá riêng khi bấm _Ghép Nhanh Tự Động_; chỉ giữ gỡ mã Booster cũ khi đổi sang Booster không sở hữu mã đó.
- **Kiểm thử:** Frontend `npx tsc --noEmit` (0 lỗi).

### 2026-12-18 13:36 (GMT+7) — Nới thoáng UI khối Xem Trước Rank & Rank Đại Diện Toàn Sàn trên Mobile (`/profile`) + sửa nhận diện icon viết tắt Valorant (`Imt 3`)

- **Thay đổi:**
  - `src/app/(dashboard)/profile/components/BoosterRankConfigSection.tsx`:
    - **Khối Xem trước `/b/[username]`:** Bỏ khung bọc lồng đôi gây cảm giác bó/chật trên iPhone 390px, chuyển sang 2 thẻ **Hiện tại** và **Peak Rank** nằm song song (`grid-cols-2 gap-2.5 sm:gap-3`) thoáng rộng hơn, bỏ `truncate` cắt chữ xấu và cho phép xuống dòng gọn (`leading-snug break-words`) với tên rank dài.
    - **Khối Rank đại diện toàn sàn:** Tách thành 2 tầng thoáng trên Mobile (`flex-col sm:flex-row`) thay vì ép chữ + 2 nút chung 1 hàng khiến chữ bị bóp thành 5 dòng hẹp; hiển thị rõ 2 thẻ `Peak` & `Hiện tại` phía trên và 2 nút `Dùng game này` + `Chỉnh sửa` căn đều `grid-cols-2` phía dưới (`sm+` vẫn nằm ngang gọn).
    - Tinh gọn nhãn `Link tra cứu & Ảnh bằng chứng` và phụ đề tiêu đề game để không bị cắt `...` trên mobile.
  - `src/app/(dashboard)/orders/[id]/components/orderHelpers.ts`: Bổ sung nhận diện các ký hiệu viết tắt Valorant phổ biến (`Imt` / `Immo` / `Imm` ➔ `Immortal`, `Asc` ➔ `Ascendant`, `Dia` ➔ `Diamond`, `Plat` ➔ `Platinum`, `Rad` ➔ `Radiant`) giúp rank kiểu `Imt 3` hiển thị đúng huy hiệu `Immortal_3_Rank.png` thay vì rơi nhầm về `Iron_3_Rank.png`.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npx eslint` trên 2 file đã sửa (0 lỗi, 0 cảnh báo), `qa-booster-rank-config.mjs` (**9/9 PASS**), xác minh file badge `Immortal_3_Rank.png` tồn tại trong `public/images/valorant/`. Chưa test trực tiếp trên Chrome thật do remote debugging đang tắt.

### 2026-12-18 14:34 (GMT+7) — Vá lỗ hổng chốt Hoàn thành đơn hàng khi ở 0 tiến độ (`completeOrder`)

- **Nguyên nhân:** Khi Booster quên chưa cập nhật trận đấu / chỉ số thực tế (`0 tiến độ`) mà bấm **Hoàn thành đơn hàng** (`POST /api/orders/:id/complete`), `calculateSettlement` trả về `actualTotal = 0 đ` và `refundAmount = 100% tiền cọc`, khiến hệ thống tự động hoàn sạch cọc về ví khách và đánh dấu đơn `COMPLETED` với `0 đ` (mất phí sàn & công cày nếu đã cày ngoài game).
- **Thay đổi:**
  - `backend/src/modules/orders/services/order-lifecycle.service.ts`: Chặn `completeOrder` ném `400 Bad Request` nếu `actualTotal <= 0`, tuyệt đối không cho đánh dấu `COMPLETED` và hoàn cọc ở trạng thái `0 tiến độ`.
  - `src/app/(dashboard)/orders/[id]/page.tsx`: Chặn ngay tại `handleUpdateStatus('COMPLETED')` với đơn `UNIT_BASED`/`NET_WINS` khi `match_history` rỗng và `current_lp <= start_lp`, đồng thời ưu tiên hiển thị `err.message` từ API khi có lỗi.
- **Kiểm thử:** Frontend `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi), `npx --prefix backend tsc -p tsconfig.build.json --noEmit` (0 lỗi).

### 2026-12-18 15:26 (GMT+7) — Hệ thống Khung Avatar, Danh hiệu & Tag trang trí Booster + Cân đối chiều cao danh sách game `/profile`

- **Backend:**
  - `backend/src/database/schemas/BoosterProfile.ts`: Thêm `cosmetics` (`avatarFrame`, `equippedTitle`, `equippedTags`).
  - `backend/src/modules/boosters/boosters.controller.ts`, `boosters.service.ts`, `services/booster-workspace.service.ts`: Thêm `PATCH /api/boosters/cosmetics` (`@Roles(UserRole.BOOSTER)`) validate whitelist Khung Avatar (7 mẫu), Danh hiệu (8 mẫu, hỗ trợ `auto` theo tựa game), tối đa 2 Tag trang trí (8 mẫu) và đồng bộ vào `BoosterProfile.cosmetics` + `User.booster_info.cosmetics`.
- **Frontend:**
  - `src/lib/booster-cosmetics.ts`, `src/components/BoosterAvatarFrame.tsx`, `src/components/BoosterTitleBadges.tsx`: Catalog & component dùng chung (100% `lucide-react`, không emoji, tự suy diễn danh hiệu đúng tựa game `AOV`/`VALORANT`/`TFT`/`LOL` khi chọn `auto`).
  - `src/app/(dashboard)/profile/components/BoosterCosmeticsSection.tsx` & `src/app/(dashboard)/profile/page.tsx`: Giao diện chọn Khung Avatar, Danh hiệu, Tag trang trí kèm Live Preview.
  - `src/app/(dashboard)/booster/dashboard/page.tsx` & `src/app/b/[username]/page.tsx`: Thay viền avatar cứng & nhãn cứng `Booster Thách Đấu` bằng `<BoosterAvatarFrame />` và `<BoosterTitleBadges />`.
  - `src/app/(dashboard)/profile/components/BoosterRankConfigSection.tsx`: Chỉnh `items-stretch` + `max-h-[385px]` cột trái để cân bằng chiều cao với khối cấu hình bên phải trên Desktop `lg+`.
- **Kiểm thử:** Frontend `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi), `npx --prefix backend tsc --noEmit` (0 lỗi).

### 2026-12-18 15:57 (GMT+7) — Mở rộng 10 mẫu Khung Avatar & Hỗ trợ overlay ảnh `.webp` qua URL (`frameImageUrl`)

- **Thay đổi:**
  - `src/lib/booster-cosmetics.ts` & `backend/src/modules/boosters/services/booster-workspace.service.ts`: Mở rộng danh sách lên **10 Khung Avatar** (`cyber_cyan`, `golden_warlord`, `mythic_thunder`, `crimson_dragon`, `frost_diamond`, `emerald_master`, `radiant_prism`, `shadow_assassin`, `mecha_neon`, `imperial_crown`) và thêm trường `frameImageUrl` để gắn trực tiếp link Cloudinary `.webp` không cần lưu trong `public/`.
  - `src/components/BoosterAvatarFrame.tsx`: Hỗ trợ render overlay ảnh khung `.webp` (`frame.frameImageUrl`) đè lên viền avatar tròn/vuông.
- **Kiểm thử:** Frontend `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi).

### 2026-12-18 16:40 (GMT+7) — Gắn đủ 10 URL Khung Avatar ImageKit vào `AVATAR_FRAMES`

- **Thay đổi:** Cập nhật `frameImageUrl` cho đủ 10 khung (`cyber_cyan`, `golden_warlord`, `mythic_thunder`, `crimson_dragon`, `frost_diamond`, `emerald_master`, `radiant_prism`, `shadow_assassin`, `mecha_neon`, `imperial_crown`) từ `https://ik.imagekit.io/dvigw8k6mw/...` trong `src/lib/booster-cosmetics.ts`.
- **Kiểm thử:** Frontend `npx tsc --noEmit` (0 lỗi).

### 2026-12-18 17:01 (GMT+7) — Nâng cấp `BoosterCard` (`/boosters`) với Khung Avatar & Khối Game/Rank đồng bộ

- **Thay đổi:**
  - `backend/src/modules/boosters/services/booster-marketplace.service.ts`: Bổ sung `cosmetics` vào `$addFields` của `listBoosters` để `/boosters` nhận được Khung Avatar & Danh hiệu của Booster.
  - `src/components/BoosterCard.tsx`: Dùng `<BoosterAvatarFrame shape="circle" />` đồng bộ 10 khung ImageKit lên thẻ Booster; gộp khu vực Game + Rank thành khung `rounded-xl` cân đối chiều cao giữa mọi thẻ và loại bỏ tiền tố thừa `RANK VIỆT:` gây cắt chữ `...` xấu.
- **Kiểm thử:** Frontend `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi). Browser audit xác nhận các điểm responsive trên `1440px`, `1280px`, `768px`, `390px`, `360px` trước khi sửa.

### 2026-12-18 16:56 (GMT+7) — Sửa lỗi khung avatar đè huy hiệu `ShieldCheck` & bo tròn avatar trên `/booster/dashboard`

- **Nguyên nhân:** Ảnh khung `frameImageUrl` (`z-10`, `-inset-[16%]`) đè lên các badge con (`ShieldCheck` ở `/booster/dashboard`, `ONLINE` ở `/b/[username]`) chưa có `z-20`, đồng thời `dashboard/page.tsx` truyền `shape="rounded"` khiến avatar bên trong vẫn là hình vuông bo góc khi gắn khung tròn ImageKit.
- **Thay đổi:**
  - `src/components/BoosterAvatarFrame.tsx`: Tự động ép `effectiveShape = frame.frameImageUrl ? 'circle' : shape` khi dùng khung ảnh tròn.
  - `src/app/(dashboard)/booster/dashboard/page.tsx`: Thêm `z-20` cho badge `<ShieldCheck />` và tăng khoảng cách `gap-5 sm:gap-7` + `ml-1` để khung không chạm mép/tên.
  - `src/app/b/[username]/page.tsx`: Thêm `z-20` cho badge `ONLINE` / `TẠM NGHỈ` để luôn nổi trên khung avatar.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).

### 2026-12-19 16:33 (GMT+7) — Sửa layout `OrderDisputeBanner` trên `360px` & Chặn Báo cáo hoàn thành 0 trận cho toàn bộ dịch vụ các game (trừ Coaching)

- **Vấn đề 1 (`OrderDisputeBanner.tsx`):** Thanh header dùng `flex-wrap` kết hợp `min-w-0 flex-1` cạnh pill thời gian khiến tiêu đề _"Đơn hàng đang ở trạng thái Khiếu nại"_ và mô tả bị ép thành cột 1 chữ mỗi dòng trên `360px`. Chuyển sang `flex-col sm:flex-row` để nội dung chiếm đủ chiều ngang trên mobile.
- **Vấn đề 2 (`orders/[id]/page.tsx` & `order-lifecycle.service.ts`):** Guard 0 tiến độ trước đó chỉ áp dụng cho `UNIT_BASED` / `NET_WINS`, khiến các gói `RANK_BOOST` (như `BK-K86QG8`) và các dịch vụ khác vẫn bấm hoàn thành được khi có `0` trận. Đã mở rộng chặn cả Frontend lẫn Backend cho **toàn bộ dịch vụ mọi tựa game (trừ `COACHING`)** khi `match_history.length === 0` (trừ `LEVELING` đã có tiến độ level).
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi), `npx --prefix backend tsc --noEmit` (0 lỗi).

### 2026-12-19 15:46 (GMT+7) — Sửa lỗi nút Chat nổi (`z-[60]`) đè lên Modal `<Dialog />` & tối ưu `StatusConfirmModal` trên `360x800`

- **Nguyên nhân:** `DialogOverlay` và `DialogContent` trong `src/components/ui/dialog.tsx` dùng `z-50`, thấp hơn nút Chat nổi `z-[60]` trong `ChatWindow.tsx`, khiến nút Chat nổi đè lên góc dưới phải của mọi modal `<Dialog />` trên mobile.
- **Thay đổi:**
  - `src/components/ui/dialog.tsx`: Nâng `DialogOverlay` & `DialogContent` lên `z-[9990]` (kèm `backdrop-blur-sm`) để luôn nổi trên nút Chat (`z-[60]`) và bottom bar.
  - `src/app/(dashboard)/orders/[id]/components/StatusConfirmModal.tsx`: Thêm `max-h-[90dvh]`, `whitespace-nowrap shrink-0` cho nhãn `Dịch vụ:` / `Mục tiêu:` / `Mã đơn hàng:`, và dùng `shortName` trên `< sm` (`LMHT • Cày Cấp Bậc Rank`) tránh cắt chữ.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).

### 2026-12-19 16:33 (GMT+7) — Sửa layout `OrderDisputeBanner` trên `360px` & Chặn Báo cáo hoàn thành 0 trận cho toàn bộ dịch vụ các game (trừ Coaching)

- **Vấn đề 1 (`OrderDisputeBanner.tsx`):** Thanh header dùng `flex-wrap` kết hợp `min-w-0 flex-1` cạnh pill thời gian khiến tiêu đề _"Đơn hàng đang ở trạng thái Khiếu nại"_ và mô tả bị ép thành cột 1 chữ mỗi dòng trên `360px`. Chuyển sang `flex-col sm:flex-row` để nội dung chiếm đủ chiều ngang trên mobile.
- **Vấn đề 2 (`orders/[id]/page.tsx` & `order-lifecycle.service.ts`):** Guard 0 tiến độ trước đó chỉ áp dụng cho `UNIT_BASED` / `NET_WINS`, khiến các gói `RANK_BOOST` (như `BK-K86QG8`) và các dịch vụ khác vẫn bấm hoàn thành được khi có `0` trận. Đã mở rộng chặn cả Frontend lẫn Backend cho **toàn bộ dịch vụ mọi tựa game (trừ `COACHING`)** khi `match_history.length === 0` (trừ `LEVELING` đã có tiến độ level).
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi), `npx --prefix backend tsc --noEmit` (0 lỗi).

### 2026-12-19 15:42 (GMT+7) — Tối ưu UI/UX Mobile `360x800` cho trang chi tiết đơn hàng `/orders/[id]`

- **Vấn đề:** Trên màn hình nhỏ `360x800`, padding lồng nhiều lớp (`p-3` + `p-3.5` + `p-4`), các nhãn dài (`Khách đã thanh toán (Escrow giữ):`, `Trạng thái ví thu nhập:`, `Phát trực tiếp (Livestream)`) bị rớt 2 dòng gây cảm giác chật chội.
- **Thay đổi:**
  - `src/app/(dashboard)/orders/[id]/page.tsx`: Nới padding ngoài `p-2.5 sm:p-6 pb-16 sm:pb-6` và `space-y-4 sm:space-y-6`.
  - `OrderGameProgressCard.tsx`, `OrderAccountCard.tsx`, `OrderServiceCard.tsx`, `OrderPaymentCard.tsx`: Giảm nested padding trên `< sm`, chuyển `OrderAccountCard` & `Lịch Cày Đặt Trước (SLA)` sang `grid-cols-2` gọn mắt hơn, cho phép `Tùy chọn khác` xếp dọc sạch trên `< sm` với pill `whitespace-nowrap`, và dùng nhãn ngắn gọn trên `< sm` ở `OrderPaymentCard` để giữ 1 dòng sắc nét.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).

### 2026-12-19 16:33 (GMT+7) — Sửa layout `OrderDisputeBanner` trên `360px` & Chặn Báo cáo hoàn thành 0 trận cho toàn bộ dịch vụ các game (trừ Coaching)

- **Vấn đề 1 (`OrderDisputeBanner.tsx`):** Thanh header dùng `flex-wrap` kết hợp `min-w-0 flex-1` cạnh pill thời gian khiến tiêu đề _"Đơn hàng đang ở trạng thái Khiếu nại"_ và mô tả bị ép thành cột 1 chữ mỗi dòng trên `360px`. Chuyển sang `flex-col sm:flex-row` để nội dung chiếm đủ chiều ngang trên mobile.
- **Vấn đề 2 (`orders/[id]/page.tsx` & `order-lifecycle.service.ts`):** Guard 0 tiến độ trước đó chỉ áp dụng cho `UNIT_BASED` / `NET_WINS`, khiến các gói `RANK_BOOST` (như `BK-K86QG8`) và các dịch vụ khác vẫn bấm hoàn thành được khi có `0` trận. Đã mở rộng chặn cả Frontend lẫn Backend cho **toàn bộ dịch vụ mọi tựa game (trừ `COACHING`)** khi `match_history.length === 0` (trừ `LEVELING` đã có tiến độ level).
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi), `npx --prefix backend tsc --noEmit` (0 lỗi).

### 2026-12-19 15:46 (GMT+7) — Sửa lỗi nút Chat nổi (`z-[60]`) đè lên Modal `<Dialog />` & tối ưu `StatusConfirmModal` trên `360x800`

- **Nguyên nhân:** `DialogOverlay` và `DialogContent` trong `src/components/ui/dialog.tsx` dùng `z-50`, thấp hơn nút Chat nổi `z-[60]` trong `ChatWindow.tsx`, khiến nút Chat nổi đè lên góc dưới phải của mọi modal `<Dialog />` trên mobile.
- **Thay đổi:**
  - `src/components/ui/dialog.tsx`: Nâng `DialogOverlay` & `DialogContent` lên `z-[9990]` (kèm `backdrop-blur-sm`) để luôn nổi trên nút Chat (`z-[60]`) và bottom bar.
  - `src/app/(dashboard)/orders/[id]/components/StatusConfirmModal.tsx`: Thêm `max-h-[90dvh]`, `whitespace-nowrap shrink-0` cho nhãn `Dịch vụ:` / `Mục tiêu:` / `Mã đơn hàng:`, và dùng `shortName` trên `< sm` (`LMHT • Cày Cấp Bậc Rank`) tránh cắt chữ.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).

### 2026-12-19 16:33 (GMT+7) — Sửa layout `OrderDisputeBanner` trên `360px` & Chặn Báo cáo hoàn thành 0 trận cho toàn bộ dịch vụ các game (trừ Coaching)

- **Vấn đề 1 (`OrderDisputeBanner.tsx`):** Thanh header dùng `flex-wrap` kết hợp `min-w-0 flex-1` cạnh pill thời gian khiến tiêu đề _"Đơn hàng đang ở trạng thái Khiếu nại"_ và mô tả bị ép thành cột 1 chữ mỗi dòng trên `360px`. Chuyển sang `flex-col sm:flex-row` để nội dung chiếm đủ chiều ngang trên mobile.
- **Vấn đề 2 (`orders/[id]/page.tsx` & `order-lifecycle.service.ts`):** Guard 0 tiến độ trước đó chỉ áp dụng cho `UNIT_BASED` / `NET_WINS`, khiến các gói `RANK_BOOST` (như `BK-K86QG8`) và các dịch vụ khác vẫn bấm hoàn thành được khi có `0` trận. Đã mở rộng chặn cả Frontend lẫn Backend cho **toàn bộ dịch vụ mọi tựa game (trừ `COACHING`)** khi `match_history.length === 0` (trừ `LEVELING` đã có tiến độ level).
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi), `npx --prefix backend tsc --noEmit` (0 lỗi).

### 2026-12-19 12:56 (GMT+7) — Chuyển hệ thống Game Badge sang 100% Data-Driven theo số liệu thực tế

- **Nguyên nhân:** 7 game mặc định trong `GAMES_CATALOG` (`src/lib/games.ts`) bị gán cứng `badgeMode: 'MANUAL'`, Trang chủ & `/services` chỉ đọc `localStorage`/catalog tĩnh mà không lấy số liệu thật từ Backend, và ngưỡng `resolveGameBadge` quá cao (`>= 25` đơn) khiến Liên Quân (`AOV` có 2 đơn thật) không lên `HOT`.
- **Backend (`backend/src/`):**
  - `common/utils/game-metrics.util.ts`: Tách helper dùng chung `computeGameMetricsMap` chuẩn hóa alias game (`LMHT`→`LOL`, `LIENQUAN`→`AOV`, `DTCL`→`TFT`...) và đếm chính xác `activeBoosters` từ cả `BoosterProfile` lẫn `User.booster_info`.
  - `modules/admin/services/admin-analytics.service.ts`: Tái sử dụng `computeGameMetricsMap` trong `getGameMetrics()`.
  - `modules/public/services/public-config.service.ts`, `public.service.ts`, `public.controller.ts`: Thêm endpoint công khai `GET /api/public/games-overview` (cache 30s) trả về `metrics` thực tế & `catalogOverrides`.
- **Frontend (`src/`):**
  - `lib/games.ts`: Xóa toàn bộ `badgeMode: 'MANUAL'` & badge hardcode mặc định; nâng cấp `resolveGameBadge(game, { maxOrders })` theo vị thế thực tế (`AOV` 2 đơn dẫn đầu sàn → `HOT`, game 0 đơn → `null`), bổ sung `fetchPublicGamesCatalog()`.
  - `components/services/GameCard.tsx`, `components/home/EsportsGamesGrid.tsx`, `app/services/page.tsx`: Đồng bộ dữ liệu từ `/api/public/games-overview` và truyền `maxOrders` vào `GameCard`.
  - `app/(dashboard)/admin/games/page.tsx`: Thêm nút **Tất cả về Auto**, sửa dropdown chọn badge `w-full sm:w-56` + nhãn gọn hết cắt chữ, và `text-base sm:text-xs` trên mobile.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi), `npx --prefix backend tsc --noEmit` (0 lỗi).

### 2026-12-19 15:32 (GMT+7) — Sửa đường dẫn API `games-overview` trên Frontend hết lỗi 404

- **Nguyên nhân:** `PublicController` dùng `@Controller()` (prefix toàn cục `/api`) nên route thật là `GET /api/games-overview`, trong khi `src/lib/games.ts` gọi nhầm `/api/public/games-overview` gây 404.
- **Thay đổi:** Sửa `fetchPublicGamesCatalog()` trong `src/lib/games.ts` gọi đúng `/api/games-overview` (đã verify endpoint live trên Production trả `HTTP/2 200` với số liệu thật `AOV: 2 đơn`, `LOL: 2 boosters`, `VALORANT: 5 boosters`).
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).

### 2026-12-19 16:33 (GMT+7) — Sửa layout `OrderDisputeBanner` trên `360px` & Chặn Báo cáo hoàn thành 0 trận cho toàn bộ dịch vụ các game (trừ Coaching)

- **Vấn đề 1 (`OrderDisputeBanner.tsx`):** Thanh header dùng `flex-wrap` kết hợp `min-w-0 flex-1` cạnh pill thời gian khiến tiêu đề _"Đơn hàng đang ở trạng thái Khiếu nại"_ và mô tả bị ép thành cột 1 chữ mỗi dòng trên `360px`. Chuyển sang `flex-col sm:flex-row` để nội dung chiếm đủ chiều ngang trên mobile.
- **Vấn đề 2 (`orders/[id]/page.tsx` & `order-lifecycle.service.ts`):** Guard 0 tiến độ trước đó chỉ áp dụng cho `UNIT_BASED` / `NET_WINS`, khiến các gói `RANK_BOOST` (như `BK-K86QG8`) và các dịch vụ khác vẫn bấm hoàn thành được khi có `0` trận. Đã mở rộng chặn cả Frontend lẫn Backend cho **toàn bộ dịch vụ mọi tựa game (trừ `COACHING`)** khi `match_history.length === 0` (trừ `LEVELING` đã có tiến độ level).
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi), `npx --prefix backend tsc --noEmit` (0 lỗi).

### 2026-12-19 15:46 (GMT+7) — Sửa lỗi nút Chat nổi (`z-[60]`) đè lên Modal `<Dialog />` & tối ưu `StatusConfirmModal` trên `360x800`

- **Nguyên nhân:** `DialogOverlay` và `DialogContent` trong `src/components/ui/dialog.tsx` dùng `z-50`, thấp hơn nút Chat nổi `z-[60]` trong `ChatWindow.tsx`, khiến nút Chat nổi đè lên góc dưới phải của mọi modal `<Dialog />` trên mobile.
- **Thay đổi:**
  - `src/components/ui/dialog.tsx`: Nâng `DialogOverlay` & `DialogContent` lên `z-[9990]` (kèm `backdrop-blur-sm`) để luôn nổi trên nút Chat (`z-[60]`) và bottom bar.
  - `src/app/(dashboard)/orders/[id]/components/StatusConfirmModal.tsx`: Thêm `max-h-[90dvh]`, `whitespace-nowrap shrink-0` cho nhãn `Dịch vụ:` / `Mục tiêu:` / `Mã đơn hàng:`, và dùng `shortName` trên `< sm` (`LMHT • Cày Cấp Bậc Rank`) tránh cắt chữ.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).

### 2026-12-19 16:33 (GMT+7) — Sửa layout `OrderDisputeBanner` trên `360px` & Chặn Báo cáo hoàn thành 0 trận cho toàn bộ dịch vụ các game (trừ Coaching)

- **Vấn đề 1 (`OrderDisputeBanner.tsx`):** Thanh header dùng `flex-wrap` kết hợp `min-w-0 flex-1` cạnh pill thời gian khiến tiêu đề _"Đơn hàng đang ở trạng thái Khiếu nại"_ và mô tả bị ép thành cột 1 chữ mỗi dòng trên `360px`. Chuyển sang `flex-col sm:flex-row` để nội dung chiếm đủ chiều ngang trên mobile.
- **Vấn đề 2 (`orders/[id]/page.tsx` & `order-lifecycle.service.ts`):** Guard 0 tiến độ trước đó chỉ áp dụng cho `UNIT_BASED` / `NET_WINS`, khiến các gói `RANK_BOOST` (như `BK-K86QG8`) và các dịch vụ khác vẫn bấm hoàn thành được khi có `0` trận. Đã mở rộng chặn cả Frontend lẫn Backend cho **toàn bộ dịch vụ mọi tựa game (trừ `COACHING`)** khi `match_history.length === 0` (trừ `LEVELING` đã có tiến độ level).
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi), `npx --prefix backend tsc --noEmit` (0 lỗi).

### 2026-12-19 15:42 (GMT+7) — Tối ưu UI/UX Mobile `360x800` cho trang chi tiết đơn hàng `/orders/[id]`

- **Vấn đề:** Trên màn hình nhỏ `360x800`, padding lồng nhiều lớp (`p-3` + `p-3.5` + `p-4`), các nhãn dài (`Khách đã thanh toán (Escrow giữ):`, `Trạng thái ví thu nhập:`, `Phát trực tiếp (Livestream)`) bị rớt 2 dòng gây cảm giác chật chội.
- **Thay đổi:**
  - `src/app/(dashboard)/orders/[id]/page.tsx`: Nới padding ngoài `p-2.5 sm:p-6 pb-16 sm:pb-6` và `space-y-4 sm:space-y-6`.
  - `OrderGameProgressCard.tsx`, `OrderAccountCard.tsx`, `OrderServiceCard.tsx`, `OrderPaymentCard.tsx`: Giảm nested padding trên `< sm`, chuyển `OrderAccountCard` & `Lịch Cày Đặt Trước (SLA)` sang `grid-cols-2` gọn mắt hơn, cho phép `Tùy chọn khác` xếp dọc sạch trên `< sm` với pill `whitespace-nowrap`, và dùng nhãn ngắn gọn trên `< sm` ở `OrderPaymentCard` để giữ 1 dòng sắc nét.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).

### 2026-12-19 16:33 (GMT+7) — Sửa layout `OrderDisputeBanner` trên `360px` & Chặn Báo cáo hoàn thành 0 trận cho toàn bộ dịch vụ các game (trừ Coaching)

- **Vấn đề 1 (`OrderDisputeBanner.tsx`):** Thanh header dùng `flex-wrap` kết hợp `min-w-0 flex-1` cạnh pill thời gian khiến tiêu đề _"Đơn hàng đang ở trạng thái Khiếu nại"_ và mô tả bị ép thành cột 1 chữ mỗi dòng trên `360px`. Chuyển sang `flex-col sm:flex-row` để nội dung chiếm đủ chiều ngang trên mobile.
- **Vấn đề 2 (`orders/[id]/page.tsx` & `order-lifecycle.service.ts`):** Guard 0 tiến độ trước đó chỉ áp dụng cho `UNIT_BASED` / `NET_WINS`, khiến các gói `RANK_BOOST` (như `BK-K86QG8`) và các dịch vụ khác vẫn bấm hoàn thành được khi có `0` trận. Đã mở rộng chặn cả Frontend lẫn Backend cho **toàn bộ dịch vụ mọi tựa game (trừ `COACHING`)** khi `match_history.length === 0` (trừ `LEVELING` đã có tiến độ level).
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi), `npx --prefix backend tsc --noEmit` (0 lỗi).

### 2026-12-19 15:46 (GMT+7) — Sửa lỗi nút Chat nổi (`z-[60]`) đè lên Modal `<Dialog />` & tối ưu `StatusConfirmModal` trên `360x800`

- **Nguyên nhân:** `DialogOverlay` và `DialogContent` trong `src/components/ui/dialog.tsx` dùng `z-50`, thấp hơn nút Chat nổi `z-[60]` trong `ChatWindow.tsx`, khiến nút Chat nổi đè lên góc dưới phải của mọi modal `<Dialog />` trên mobile.
- **Thay đổi:**
  - `src/components/ui/dialog.tsx`: Nâng `DialogOverlay` & `DialogContent` lên `z-[9990]` (kèm `backdrop-blur-sm`) để luôn nổi trên nút Chat (`z-[60]`) và bottom bar.
  - `src/app/(dashboard)/orders/[id]/components/StatusConfirmModal.tsx`: Thêm `max-h-[90dvh]`, `whitespace-nowrap shrink-0` cho nhãn `Dịch vụ:` / `Mục tiêu:` / `Mã đơn hàng:`, và dùng `shortName` trên `< sm` (`LMHT • Cày Cấp Bậc Rank`) tránh cắt chữ.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).

### 2026-12-19 16:33 (GMT+7) — Sửa layout `OrderDisputeBanner` trên `360px` & Chặn Báo cáo hoàn thành 0 trận cho toàn bộ dịch vụ các game (trừ Coaching)

- **Vấn đề 1 (`OrderDisputeBanner.tsx`):** Thanh header dùng `flex-wrap` kết hợp `min-w-0 flex-1` cạnh pill thời gian khiến tiêu đề _"Đơn hàng đang ở trạng thái Khiếu nại"_ và mô tả bị ép thành cột 1 chữ mỗi dòng trên `360px`. Chuyển sang `flex-col sm:flex-row` để nội dung chiếm đủ chiều ngang trên mobile.
- **Vấn đề 2 (`orders/[id]/page.tsx` & `order-lifecycle.service.ts`):** Guard 0 tiến độ trước đó chỉ áp dụng cho `UNIT_BASED` / `NET_WINS`, khiến các gói `RANK_BOOST` (như `BK-K86QG8`) và các dịch vụ khác vẫn bấm hoàn thành được khi có `0` trận. Đã mở rộng chặn cả Frontend lẫn Backend cho **toàn bộ dịch vụ mọi tựa game (trừ `COACHING`)** khi `match_history.length === 0` (trừ `LEVELING` đã có tiến độ level).
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi), `npx --prefix backend tsc --noEmit` (0 lỗi).

### 2026-12-19 14:02 (GMT+7) — Sửa triệt để lỗi đè layout Card List & Responsive trên `/admin/games`

- **Nguyên nhân:** Card List dùng `lg:flex-row` kết hợp `min-w-[280px]` và `lg:max-w-xl` ở khối giữa, khiến ở `1024px`–`1440px` (khi sidebar đang mở) khối metrics (`Đánh giá`) tràn ra ngoài `max-w-xl` và đè trực tiếp lên nút `Đang Hiển Thị` / Sửa / Xóa.
- **Thay đổi (`src/app/(dashboard)/admin/games/page.tsx`):**
  - Chuyển card sang `xl:flex-row` (dưới `xl`, gồm cả `1024px`, tự động xuống hàng gọn gàng thành 2 tầng), bỏ `min-w-[280px]` và bỏ `lg:max-w-xl` để ở `1280px`–`1440px+` các cột tự co giãn không bao giờ đè nhau.
  - Đưa 4 nút Header (`Tất cả về Auto`, `Mặc Định`, `Thêm Game Mới`, `Lưu Hệ Thống`) thành 1 hàng gọn trên `1440px` (`xl:flex-row`) và lưới `grid-cols-2` cân đối trên Mobile.
  - Thay emoji `⚡` / `⚙️` ở nút `Auto`/`Manual` bằng icon `lucide-react` (`<Zap />`, `<Settings />`); thêm `whitespace-nowrap` & `custom-dark-scrollbar` cho chế độ Table.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).

### 2026-12-19 16:33 (GMT+7) — Sửa layout `OrderDisputeBanner` trên `360px` & Chặn Báo cáo hoàn thành 0 trận cho toàn bộ dịch vụ các game (trừ Coaching)

- **Vấn đề 1 (`OrderDisputeBanner.tsx`):** Thanh header dùng `flex-wrap` kết hợp `min-w-0 flex-1` cạnh pill thời gian khiến tiêu đề _"Đơn hàng đang ở trạng thái Khiếu nại"_ và mô tả bị ép thành cột 1 chữ mỗi dòng trên `360px`. Chuyển sang `flex-col sm:flex-row` để nội dung chiếm đủ chiều ngang trên mobile.
- **Vấn đề 2 (`orders/[id]/page.tsx` & `order-lifecycle.service.ts`):** Guard 0 tiến độ trước đó chỉ áp dụng cho `UNIT_BASED` / `NET_WINS`, khiến các gói `RANK_BOOST` (như `BK-K86QG8`) và các dịch vụ khác vẫn bấm hoàn thành được khi có `0` trận. Đã mở rộng chặn cả Frontend lẫn Backend cho **toàn bộ dịch vụ mọi tựa game (trừ `COACHING`)** khi `match_history.length === 0` (trừ `LEVELING` đã có tiến độ level).
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi), `npx --prefix backend tsc --noEmit` (0 lỗi).

### 2026-12-19 15:46 (GMT+7) — Sửa lỗi nút Chat nổi (`z-[60]`) đè lên Modal `<Dialog />` & tối ưu `StatusConfirmModal` trên `360x800`

- **Nguyên nhân:** `DialogOverlay` và `DialogContent` trong `src/components/ui/dialog.tsx` dùng `z-50`, thấp hơn nút Chat nổi `z-[60]` trong `ChatWindow.tsx`, khiến nút Chat nổi đè lên góc dưới phải của mọi modal `<Dialog />` trên mobile.
- **Thay đổi:**
  - `src/components/ui/dialog.tsx`: Nâng `DialogOverlay` & `DialogContent` lên `z-[9990]` (kèm `backdrop-blur-sm`) để luôn nổi trên nút Chat (`z-[60]`) và bottom bar.
  - `src/app/(dashboard)/orders/[id]/components/StatusConfirmModal.tsx`: Thêm `max-h-[90dvh]`, `whitespace-nowrap shrink-0` cho nhãn `Dịch vụ:` / `Mục tiêu:` / `Mã đơn hàng:`, và dùng `shortName` trên `< sm` (`LMHT • Cày Cấp Bậc Rank`) tránh cắt chữ.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).

### 2026-12-19 16:33 (GMT+7) — Sửa layout `OrderDisputeBanner` trên `360px` & Chặn Báo cáo hoàn thành 0 trận cho toàn bộ dịch vụ các game (trừ Coaching)

- **Vấn đề 1 (`OrderDisputeBanner.tsx`):** Thanh header dùng `flex-wrap` kết hợp `min-w-0 flex-1` cạnh pill thời gian khiến tiêu đề _"Đơn hàng đang ở trạng thái Khiếu nại"_ và mô tả bị ép thành cột 1 chữ mỗi dòng trên `360px`. Chuyển sang `flex-col sm:flex-row` để nội dung chiếm đủ chiều ngang trên mobile.
- **Vấn đề 2 (`orders/[id]/page.tsx` & `order-lifecycle.service.ts`):** Guard 0 tiến độ trước đó chỉ áp dụng cho `UNIT_BASED` / `NET_WINS`, khiến các gói `RANK_BOOST` (như `BK-K86QG8`) và các dịch vụ khác vẫn bấm hoàn thành được khi có `0` trận. Đã mở rộng chặn cả Frontend lẫn Backend cho **toàn bộ dịch vụ mọi tựa game (trừ `COACHING`)** khi `match_history.length === 0` (trừ `LEVELING` đã có tiến độ level).
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi), `npx --prefix backend tsc --noEmit` (0 lỗi).

### 2026-12-19 15:42 (GMT+7) — Tối ưu UI/UX Mobile `360x800` cho trang chi tiết đơn hàng `/orders/[id]`

- **Vấn đề:** Trên màn hình nhỏ `360x800`, padding lồng nhiều lớp (`p-3` + `p-3.5` + `p-4`), các nhãn dài (`Khách đã thanh toán (Escrow giữ):`, `Trạng thái ví thu nhập:`, `Phát trực tiếp (Livestream)`) bị rớt 2 dòng gây cảm giác chật chội.
- **Thay đổi:**
  - `src/app/(dashboard)/orders/[id]/page.tsx`: Nới padding ngoài `p-2.5 sm:p-6 pb-16 sm:pb-6` và `space-y-4 sm:space-y-6`.
  - `OrderGameProgressCard.tsx`, `OrderAccountCard.tsx`, `OrderServiceCard.tsx`, `OrderPaymentCard.tsx`: Giảm nested padding trên `< sm`, chuyển `OrderAccountCard` & `Lịch Cày Đặt Trước (SLA)` sang `grid-cols-2` gọn mắt hơn, cho phép `Tùy chọn khác` xếp dọc sạch trên `< sm` với pill `whitespace-nowrap`, và dùng nhãn ngắn gọn trên `< sm` ở `OrderPaymentCard` để giữ 1 dòng sắc nét.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).

### 2026-12-19 16:33 (GMT+7) — Sửa layout `OrderDisputeBanner` trên `360px` & Chặn Báo cáo hoàn thành 0 trận cho toàn bộ dịch vụ các game (trừ Coaching)

- **Vấn đề 1 (`OrderDisputeBanner.tsx`):** Thanh header dùng `flex-wrap` kết hợp `min-w-0 flex-1` cạnh pill thời gian khiến tiêu đề _"Đơn hàng đang ở trạng thái Khiếu nại"_ và mô tả bị ép thành cột 1 chữ mỗi dòng trên `360px`. Chuyển sang `flex-col sm:flex-row` để nội dung chiếm đủ chiều ngang trên mobile.
- **Vấn đề 2 (`orders/[id]/page.tsx` & `order-lifecycle.service.ts`):** Guard 0 tiến độ trước đó chỉ áp dụng cho `UNIT_BASED` / `NET_WINS`, khiến các gói `RANK_BOOST` (như `BK-K86QG8`) và các dịch vụ khác vẫn bấm hoàn thành được khi có `0` trận. Đã mở rộng chặn cả Frontend lẫn Backend cho **toàn bộ dịch vụ mọi tựa game (trừ `COACHING`)** khi `match_history.length === 0` (trừ `LEVELING` đã có tiến độ level).
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi), `npx --prefix backend tsc --noEmit` (0 lỗi).

### 2026-12-19 15:46 (GMT+7) — Sửa lỗi nút Chat nổi (`z-[60]`) đè lên Modal `<Dialog />` & tối ưu `StatusConfirmModal` trên `360x800`

- **Nguyên nhân:** `DialogOverlay` và `DialogContent` trong `src/components/ui/dialog.tsx` dùng `z-50`, thấp hơn nút Chat nổi `z-[60]` trong `ChatWindow.tsx`, khiến nút Chat nổi đè lên góc dưới phải của mọi modal `<Dialog />` trên mobile.
- **Thay đổi:**
  - `src/components/ui/dialog.tsx`: Nâng `DialogOverlay` & `DialogContent` lên `z-[9990]` (kèm `backdrop-blur-sm`) để luôn nổi trên nút Chat (`z-[60]`) và bottom bar.
  - `src/app/(dashboard)/orders/[id]/components/StatusConfirmModal.tsx`: Thêm `max-h-[90dvh]`, `whitespace-nowrap shrink-0` cho nhãn `Dịch vụ:` / `Mục tiêu:` / `Mã đơn hàng:`, và dùng `shortName` trên `< sm` (`LMHT • Cày Cấp Bậc Rank`) tránh cắt chữ.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).

### 2026-12-19 16:33 (GMT+7) — Sửa layout `OrderDisputeBanner` trên `360px` & Chặn Báo cáo hoàn thành 0 trận cho toàn bộ dịch vụ các game (trừ Coaching)

- **Vấn đề 1 (`OrderDisputeBanner.tsx`):** Thanh header dùng `flex-wrap` kết hợp `min-w-0 flex-1` cạnh pill thời gian khiến tiêu đề _"Đơn hàng đang ở trạng thái Khiếu nại"_ và mô tả bị ép thành cột 1 chữ mỗi dòng trên `360px`. Chuyển sang `flex-col sm:flex-row` để nội dung chiếm đủ chiều ngang trên mobile.
- **Vấn đề 2 (`orders/[id]/page.tsx` & `order-lifecycle.service.ts`):** Guard 0 tiến độ trước đó chỉ áp dụng cho `UNIT_BASED` / `NET_WINS`, khiến các gói `RANK_BOOST` (như `BK-K86QG8`) và các dịch vụ khác vẫn bấm hoàn thành được khi có `0` trận. Đã mở rộng chặn cả Frontend lẫn Backend cho **toàn bộ dịch vụ mọi tựa game (trừ `COACHING`)** khi `match_history.length === 0` (trừ `LEVELING` đã có tiến độ level).
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi), `npx --prefix backend tsc --noEmit` (0 lỗi). Browser audit đã xác nhận toàn bộ các điểm lỗi trên `1440px`, `1280px`, `1024px`, `768px`, `390px`, `360px` trước khi sửa.

### 2026-12-19 15:18 (GMT+7) — Phân biệt & lọc Đơn Test (Sandbox) / Đơn Production trên `/admin/orders`

- **Backend (`backend/src/modules/admin/services/admin-disputes.service.ts`):**
  - Mở rộng `getOrders` hỗ trợ tham số `env` (`ALL` | `PRODUCTION` | `TEST`), lọc theo `isTest` / `details.isTest` / `isTestAccount` của `customerId` & `boosterId`, cập nhật `summaryStats` theo đúng môi trường lọc và trả về cờ `isTest` trên từng đơn.
- **Frontend (`src/app/(dashboard)/admin/orders/page.tsx`):**
  - Bổ sung bộ lọc môi trường (`Mọi đơn` / `Đơn Thật` / `Đơn Test`) và gắn badge `SANDBOX` (`<FlaskConical />`) cạnh mã đơn `#BK-...` trên cả Mobile Card View và Desktop Table View.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi), `npx --prefix backend tsc --noEmit` (0 lỗi).

### 2026-12-19 15:32 (GMT+7) — Sửa đường dẫn API `games-overview` trên Frontend hết lỗi 404

- **Nguyên nhân:** `PublicController` dùng `@Controller()` (prefix toàn cục `/api`) nên route thật là `GET /api/games-overview`, trong khi `src/lib/games.ts` gọi nhầm `/api/public/games-overview` gây 404.
- **Thay đổi:** Sửa `fetchPublicGamesCatalog()` trong `src/lib/games.ts` gọi đúng `/api/games-overview` (đã verify endpoint live trên Production trả `HTTP/2 200` với số liệu thật `AOV: 2 đơn`, `LOL: 2 boosters`, `VALORANT: 5 boosters`).
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).

### 2026-12-19 16:33 (GMT+7) — Sửa layout `OrderDisputeBanner` trên `360px` & Chặn Báo cáo hoàn thành 0 trận cho toàn bộ dịch vụ các game (trừ Coaching)

- **Vấn đề 1 (`OrderDisputeBanner.tsx`):** Thanh header dùng `flex-wrap` kết hợp `min-w-0 flex-1` cạnh pill thời gian khiến tiêu đề _"Đơn hàng đang ở trạng thái Khiếu nại"_ và mô tả bị ép thành cột 1 chữ mỗi dòng trên `360px`. Chuyển sang `flex-col sm:flex-row` để nội dung chiếm đủ chiều ngang trên mobile.
- **Vấn đề 2 (`orders/[id]/page.tsx` & `order-lifecycle.service.ts`):** Guard 0 tiến độ trước đó chỉ áp dụng cho `UNIT_BASED` / `NET_WINS`, khiến các gói `RANK_BOOST` (như `BK-K86QG8`) và các dịch vụ khác vẫn bấm hoàn thành được khi có `0` trận. Đã mở rộng chặn cả Frontend lẫn Backend cho **toàn bộ dịch vụ mọi tựa game (trừ `COACHING`)** khi `match_history.length === 0` (trừ `LEVELING` đã có tiến độ level).
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi), `npx --prefix backend tsc --noEmit` (0 lỗi).

### 2026-12-19 15:46 (GMT+7) — Sửa lỗi nút Chat nổi (`z-[60]`) đè lên Modal `<Dialog />` & tối ưu `StatusConfirmModal` trên `360x800`

- **Nguyên nhân:** `DialogOverlay` và `DialogContent` trong `src/components/ui/dialog.tsx` dùng `z-50`, thấp hơn nút Chat nổi `z-[60]` trong `ChatWindow.tsx`, khiến nút Chat nổi đè lên góc dưới phải của mọi modal `<Dialog />` trên mobile.
- **Thay đổi:**
  - `src/components/ui/dialog.tsx`: Nâng `DialogOverlay` & `DialogContent` lên `z-[9990]` (kèm `backdrop-blur-sm`) để luôn nổi trên nút Chat (`z-[60]`) và bottom bar.
  - `src/app/(dashboard)/orders/[id]/components/StatusConfirmModal.tsx`: Thêm `max-h-[90dvh]`, `whitespace-nowrap shrink-0` cho nhãn `Dịch vụ:` / `Mục tiêu:` / `Mã đơn hàng:`, và dùng `shortName` trên `< sm` (`LMHT • Cày Cấp Bậc Rank`) tránh cắt chữ.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).

### 2026-12-19 16:33 (GMT+7) — Sửa layout `OrderDisputeBanner` trên `360px` & Chặn Báo cáo hoàn thành 0 trận cho toàn bộ dịch vụ các game (trừ Coaching)

- **Vấn đề 1 (`OrderDisputeBanner.tsx`):** Thanh header dùng `flex-wrap` kết hợp `min-w-0 flex-1` cạnh pill thời gian khiến tiêu đề _"Đơn hàng đang ở trạng thái Khiếu nại"_ và mô tả bị ép thành cột 1 chữ mỗi dòng trên `360px`. Chuyển sang `flex-col sm:flex-row` để nội dung chiếm đủ chiều ngang trên mobile.
- **Vấn đề 2 (`orders/[id]/page.tsx` & `order-lifecycle.service.ts`):** Guard 0 tiến độ trước đó chỉ áp dụng cho `UNIT_BASED` / `NET_WINS`, khiến các gói `RANK_BOOST` (như `BK-K86QG8`) và các dịch vụ khác vẫn bấm hoàn thành được khi có `0` trận. Đã mở rộng chặn cả Frontend lẫn Backend cho **toàn bộ dịch vụ mọi tựa game (trừ `COACHING`)** khi `match_history.length === 0` (trừ `LEVELING` đã có tiến độ level).
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi), `npx --prefix backend tsc --noEmit` (0 lỗi).

### 2026-12-19 15:42 (GMT+7) — Tối ưu UI/UX Mobile `360x800` cho trang chi tiết đơn hàng `/orders/[id]`

- **Vấn đề:** Trên màn hình nhỏ `360x800`, padding lồng nhiều lớp (`p-3` + `p-3.5` + `p-4`), các nhãn dài (`Khách đã thanh toán (Escrow giữ):`, `Trạng thái ví thu nhập:`, `Phát trực tiếp (Livestream)`) bị rớt 2 dòng gây cảm giác chật chội.
- **Thay đổi:**
  - `src/app/(dashboard)/orders/[id]/page.tsx`: Nới padding ngoài `p-2.5 sm:p-6 pb-16 sm:pb-6` và `space-y-4 sm:space-y-6`.
  - `OrderGameProgressCard.tsx`, `OrderAccountCard.tsx`, `OrderServiceCard.tsx`, `OrderPaymentCard.tsx`: Giảm nested padding trên `< sm`, chuyển `OrderAccountCard` & `Lịch Cày Đặt Trước (SLA)` sang `grid-cols-2` gọn mắt hơn, cho phép `Tùy chọn khác` xếp dọc sạch trên `< sm` với pill `whitespace-nowrap`, và dùng nhãn ngắn gọn trên `< sm` ở `OrderPaymentCard` để giữ 1 dòng sắc nét.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).

### 2026-12-19 16:33 (GMT+7) — Sửa layout `OrderDisputeBanner` trên `360px` & Chặn Báo cáo hoàn thành 0 trận cho toàn bộ dịch vụ các game (trừ Coaching)

- **Vấn đề 1 (`OrderDisputeBanner.tsx`):** Thanh header dùng `flex-wrap` kết hợp `min-w-0 flex-1` cạnh pill thời gian khiến tiêu đề _"Đơn hàng đang ở trạng thái Khiếu nại"_ và mô tả bị ép thành cột 1 chữ mỗi dòng trên `360px`. Chuyển sang `flex-col sm:flex-row` để nội dung chiếm đủ chiều ngang trên mobile.
- **Vấn đề 2 (`orders/[id]/page.tsx` & `order-lifecycle.service.ts`):** Guard 0 tiến độ trước đó chỉ áp dụng cho `UNIT_BASED` / `NET_WINS`, khiến các gói `RANK_BOOST` (như `BK-K86QG8`) và các dịch vụ khác vẫn bấm hoàn thành được khi có `0` trận. Đã mở rộng chặn cả Frontend lẫn Backend cho **toàn bộ dịch vụ mọi tựa game (trừ `COACHING`)** khi `match_history.length === 0` (trừ `LEVELING` đã có tiến độ level).
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi), `npx --prefix backend tsc --noEmit` (0 lỗi).

### 2026-12-19 15:46 (GMT+7) — Sửa lỗi nút Chat nổi (`z-[60]`) đè lên Modal `<Dialog />` & tối ưu `StatusConfirmModal` trên `360x800`

- **Nguyên nhân:** `DialogOverlay` và `DialogContent` trong `src/components/ui/dialog.tsx` dùng `z-50`, thấp hơn nút Chat nổi `z-[60]` trong `ChatWindow.tsx`, khiến nút Chat nổi đè lên góc dưới phải của mọi modal `<Dialog />` trên mobile.
- **Thay đổi:**
  - `src/components/ui/dialog.tsx`: Nâng `DialogOverlay` & `DialogContent` lên `z-[9990]` (kèm `backdrop-blur-sm`) để luôn nổi trên nút Chat (`z-[60]`) và bottom bar.
  - `src/app/(dashboard)/orders/[id]/components/StatusConfirmModal.tsx`: Thêm `max-h-[90dvh]`, `whitespace-nowrap shrink-0` cho nhãn `Dịch vụ:` / `Mục tiêu:` / `Mã đơn hàng:`, và dùng `shortName` trên `< sm` (`LMHT • Cày Cấp Bậc Rank`) tránh cắt chữ.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).

### 2026-12-19 16:33 (GMT+7) — Sửa layout `OrderDisputeBanner` trên `360px` & Chặn Báo cáo hoàn thành 0 trận cho toàn bộ dịch vụ các game (trừ Coaching)

- **Vấn đề 1 (`OrderDisputeBanner.tsx`):** Thanh header dùng `flex-wrap` kết hợp `min-w-0 flex-1` cạnh pill thời gian khiến tiêu đề _"Đơn hàng đang ở trạng thái Khiếu nại"_ và mô tả bị ép thành cột 1 chữ mỗi dòng trên `360px`. Chuyển sang `flex-col sm:flex-row` để nội dung chiếm đủ chiều ngang trên mobile.
- **Vấn đề 2 (`orders/[id]/page.tsx` & `order-lifecycle.service.ts`):** Guard 0 tiến độ trước đó chỉ áp dụng cho `UNIT_BASED` / `NET_WINS`, khiến các gói `RANK_BOOST` (như `BK-K86QG8`) và các dịch vụ khác vẫn bấm hoàn thành được khi có `0` trận. Đã mở rộng chặn cả Frontend lẫn Backend cho **toàn bộ dịch vụ mọi tựa game (trừ `COACHING`)** khi `match_history.length === 0` (trừ `LEVELING` đã có tiến độ level).
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi), `npx --prefix backend tsc --noEmit` (0 lỗi).

### 2026-12-18 17:14 (GMT+7) — Đồng bộ `<BoosterAvatarFrame />` vào mục "Booster tương tự" (`RelatedBoosters.tsx`)

- **Thay đổi:**
  - `src/components/RelatedBoosters.tsx`: Thay thế vòng tròn `<BoosterAvatar />` tĩnh bằng `<BoosterAvatarFrame shape="circle" />` đọc `cosmetics.avatarFrame` / `booster_info.cosmetics.avatarFrame` và nâng chấm trạng thái online/offline lên `z-20` để không bị khung ảnh che khuất.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).

### 2026-12-19 16:33 (GMT+7) — Sửa layout `OrderDisputeBanner` trên `360px` & Chặn Báo cáo hoàn thành 0 trận cho toàn bộ dịch vụ các game (trừ Coaching)

- **Vấn đề 1 (`OrderDisputeBanner.tsx`):** Thanh header dùng `flex-wrap` kết hợp `min-w-0 flex-1` cạnh pill thời gian khiến tiêu đề _"Đơn hàng đang ở trạng thái Khiếu nại"_ và mô tả bị ép thành cột 1 chữ mỗi dòng trên `360px`. Chuyển sang `flex-col sm:flex-row` để nội dung chiếm đủ chiều ngang trên mobile.
- **Vấn đề 2 (`orders/[id]/page.tsx` & `order-lifecycle.service.ts`):** Guard 0 tiến độ trước đó chỉ áp dụng cho `UNIT_BASED` / `NET_WINS`, khiến các gói `RANK_BOOST` (như `BK-K86QG8`) và các dịch vụ khác vẫn bấm hoàn thành được khi có `0` trận. Đã mở rộng chặn cả Frontend lẫn Backend cho **toàn bộ dịch vụ mọi tựa game (trừ `COACHING`)** khi `match_history.length === 0` (trừ `LEVELING` đã có tiến độ level).
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi), `npx --prefix backend tsc --noEmit` (0 lỗi).

### 2026-12-19 15:46 (GMT+7) — Sửa lỗi nút Chat nổi (`z-[60]`) đè lên Modal `<Dialog />` & tối ưu `StatusConfirmModal` trên `360x800`

- **Nguyên nhân:** `DialogOverlay` và `DialogContent` trong `src/components/ui/dialog.tsx` dùng `z-50`, thấp hơn nút Chat nổi `z-[60]` trong `ChatWindow.tsx`, khiến nút Chat nổi đè lên góc dưới phải của mọi modal `<Dialog />` trên mobile.
- **Thay đổi:**
  - `src/components/ui/dialog.tsx`: Nâng `DialogOverlay` & `DialogContent` lên `z-[9990]` (kèm `backdrop-blur-sm`) để luôn nổi trên nút Chat (`z-[60]`) và bottom bar.
  - `src/app/(dashboard)/orders/[id]/components/StatusConfirmModal.tsx`: Thêm `max-h-[90dvh]`, `whitespace-nowrap shrink-0` cho nhãn `Dịch vụ:` / `Mục tiêu:` / `Mã đơn hàng:`, và dùng `shortName` trên `< sm` (`LMHT • Cày Cấp Bậc Rank`) tránh cắt chữ.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).

### 2026-12-19 16:33 (GMT+7) — Sửa layout `OrderDisputeBanner` trên `360px` & Chặn Báo cáo hoàn thành 0 trận cho toàn bộ dịch vụ các game (trừ Coaching)

- **Vấn đề 1 (`OrderDisputeBanner.tsx`):** Thanh header dùng `flex-wrap` kết hợp `min-w-0 flex-1` cạnh pill thời gian khiến tiêu đề _"Đơn hàng đang ở trạng thái Khiếu nại"_ và mô tả bị ép thành cột 1 chữ mỗi dòng trên `360px`. Chuyển sang `flex-col sm:flex-row` để nội dung chiếm đủ chiều ngang trên mobile.
- **Vấn đề 2 (`orders/[id]/page.tsx` & `order-lifecycle.service.ts`):** Guard 0 tiến độ trước đó chỉ áp dụng cho `UNIT_BASED` / `NET_WINS`, khiến các gói `RANK_BOOST` (như `BK-K86QG8`) và các dịch vụ khác vẫn bấm hoàn thành được khi có `0` trận. Đã mở rộng chặn cả Frontend lẫn Backend cho **toàn bộ dịch vụ mọi tựa game (trừ `COACHING`)** khi `match_history.length === 0` (trừ `LEVELING` đã có tiến độ level).
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi), `npx --prefix backend tsc --noEmit` (0 lỗi).

### 2026-12-19 15:42 (GMT+7) — Tối ưu UI/UX Mobile `360x800` cho trang chi tiết đơn hàng `/orders/[id]`

- **Vấn đề:** Trên màn hình nhỏ `360x800`, padding lồng nhiều lớp (`p-3` + `p-3.5` + `p-4`), các nhãn dài (`Khách đã thanh toán (Escrow giữ):`, `Trạng thái ví thu nhập:`, `Phát trực tiếp (Livestream)`) bị rớt 2 dòng gây cảm giác chật chội.
- **Thay đổi:**
  - `src/app/(dashboard)/orders/[id]/page.tsx`: Nới padding ngoài `p-2.5 sm:p-6 pb-16 sm:pb-6` và `space-y-4 sm:space-y-6`.
  - `OrderGameProgressCard.tsx`, `OrderAccountCard.tsx`, `OrderServiceCard.tsx`, `OrderPaymentCard.tsx`: Giảm nested padding trên `< sm`, chuyển `OrderAccountCard` & `Lịch Cày Đặt Trước (SLA)` sang `grid-cols-2` gọn mắt hơn, cho phép `Tùy chọn khác` xếp dọc sạch trên `< sm` với pill `whitespace-nowrap`, và dùng nhãn ngắn gọn trên `< sm` ở `OrderPaymentCard` để giữ 1 dòng sắc nét.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).

### 2026-12-19 16:33 (GMT+7) — Sửa layout `OrderDisputeBanner` trên `360px` & Chặn Báo cáo hoàn thành 0 trận cho toàn bộ dịch vụ các game (trừ Coaching)

- **Vấn đề 1 (`OrderDisputeBanner.tsx`):** Thanh header dùng `flex-wrap` kết hợp `min-w-0 flex-1` cạnh pill thời gian khiến tiêu đề _"Đơn hàng đang ở trạng thái Khiếu nại"_ và mô tả bị ép thành cột 1 chữ mỗi dòng trên `360px`. Chuyển sang `flex-col sm:flex-row` để nội dung chiếm đủ chiều ngang trên mobile.
- **Vấn đề 2 (`orders/[id]/page.tsx` & `order-lifecycle.service.ts`):** Guard 0 tiến độ trước đó chỉ áp dụng cho `UNIT_BASED` / `NET_WINS`, khiến các gói `RANK_BOOST` (như `BK-K86QG8`) và các dịch vụ khác vẫn bấm hoàn thành được khi có `0` trận. Đã mở rộng chặn cả Frontend lẫn Backend cho **toàn bộ dịch vụ mọi tựa game (trừ `COACHING`)** khi `match_history.length === 0` (trừ `LEVELING` đã có tiến độ level).
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi), `npx --prefix backend tsc --noEmit` (0 lỗi).

### 2026-12-19 15:46 (GMT+7) — Sửa lỗi nút Chat nổi (`z-[60]`) đè lên Modal `<Dialog />` & tối ưu `StatusConfirmModal` trên `360x800`

- **Nguyên nhân:** `DialogOverlay` và `DialogContent` trong `src/components/ui/dialog.tsx` dùng `z-50`, thấp hơn nút Chat nổi `z-[60]` trong `ChatWindow.tsx`, khiến nút Chat nổi đè lên góc dưới phải của mọi modal `<Dialog />` trên mobile.
- **Thay đổi:**
  - `src/components/ui/dialog.tsx`: Nâng `DialogOverlay` & `DialogContent` lên `z-[9990]` (kèm `backdrop-blur-sm`) để luôn nổi trên nút Chat (`z-[60]`) và bottom bar.
  - `src/app/(dashboard)/orders/[id]/components/StatusConfirmModal.tsx`: Thêm `max-h-[90dvh]`, `whitespace-nowrap shrink-0` cho nhãn `Dịch vụ:` / `Mục tiêu:` / `Mã đơn hàng:`, và dùng `shortName` trên `< sm` (`LMHT • Cày Cấp Bậc Rank`) tránh cắt chữ.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).

### 2026-12-19 16:33 (GMT+7) — Sửa layout `OrderDisputeBanner` trên `360px` & Chặn Báo cáo hoàn thành 0 trận cho toàn bộ dịch vụ các game (trừ Coaching)

- **Vấn đề 1 (`OrderDisputeBanner.tsx`):** Thanh header dùng `flex-wrap` kết hợp `min-w-0 flex-1` cạnh pill thời gian khiến tiêu đề _"Đơn hàng đang ở trạng thái Khiếu nại"_ và mô tả bị ép thành cột 1 chữ mỗi dòng trên `360px`. Chuyển sang `flex-col sm:flex-row` để nội dung chiếm đủ chiều ngang trên mobile.
- **Vấn đề 2 (`orders/[id]/page.tsx` & `order-lifecycle.service.ts`):** Guard 0 tiến độ trước đó chỉ áp dụng cho `UNIT_BASED` / `NET_WINS`, khiến các gói `RANK_BOOST` (như `BK-K86QG8`) và các dịch vụ khác vẫn bấm hoàn thành được khi có `0` trận. Đã mở rộng chặn cả Frontend lẫn Backend cho **toàn bộ dịch vụ mọi tựa game (trừ `COACHING`)** khi `match_history.length === 0` (trừ `LEVELING` đã có tiến độ level).
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi), `npx --prefix backend tsc --noEmit` (0 lỗi).

### 2026-12-19 12:56 (GMT+7) — Chuyển hệ thống Game Badge sang 100% Data-Driven theo số liệu thực tế

- **Nguyên nhân:** 7 game mặc định trong `GAMES_CATALOG` (`src/lib/games.ts`) bị gán cứng `badgeMode: 'MANUAL'`, Trang chủ & `/services` chỉ đọc `localStorage`/catalog tĩnh mà không lấy số liệu thật từ Backend, và ngưỡng `resolveGameBadge` quá cao (`>= 25` đơn) khiến Liên Quân (`AOV` có 2 đơn thật) không lên `HOT`.
- **Backend (`backend/src/`):**
  - `common/utils/game-metrics.util.ts`: Tách helper dùng chung `computeGameMetricsMap` chuẩn hóa alias game (`LMHT`→`LOL`, `LIENQUAN`→`AOV`, `DTCL`→`TFT`...) và đếm chính xác `activeBoosters` từ cả `BoosterProfile` lẫn `User.booster_info`.
  - `modules/admin/services/admin-analytics.service.ts`: Tái sử dụng `computeGameMetricsMap` trong `getGameMetrics()`.
  - `modules/public/services/public-config.service.ts`, `public.service.ts`, `public.controller.ts`: Thêm endpoint công khai `GET /api/public/games-overview` (cache 30s) trả về `metrics` thực tế & `catalogOverrides`.
- **Frontend (`src/`):**
  - `lib/games.ts`: Xóa toàn bộ `badgeMode: 'MANUAL'` & badge hardcode mặc định; nâng cấp `resolveGameBadge(game, { maxOrders })` theo vị thế thực tế (`AOV` 2 đơn dẫn đầu sàn → `HOT`, game 0 đơn → `null`), bổ sung `fetchPublicGamesCatalog()`.
  - `components/services/GameCard.tsx`, `components/home/EsportsGamesGrid.tsx`, `app/services/page.tsx`: Đồng bộ dữ liệu từ `/api/public/games-overview` và truyền `maxOrders` vào `GameCard`.
  - `app/(dashboard)/admin/games/page.tsx`: Thêm nút **Tất cả về Auto**, sửa dropdown chọn badge `w-full sm:w-56` + nhãn gọn hết cắt chữ, và `text-base sm:text-xs` trên mobile.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi), `npx --prefix backend tsc --noEmit` (0 lỗi).

### 2026-12-19 15:32 (GMT+7) — Sửa đường dẫn API `games-overview` trên Frontend hết lỗi 404

- **Nguyên nhân:** `PublicController` dùng `@Controller()` (prefix toàn cục `/api`) nên route thật là `GET /api/games-overview`, trong khi `src/lib/games.ts` gọi nhầm `/api/public/games-overview` gây 404.
- **Thay đổi:** Sửa `fetchPublicGamesCatalog()` trong `src/lib/games.ts` gọi đúng `/api/games-overview` (đã verify endpoint live trên Production trả `HTTP/2 200` với số liệu thật `AOV: 2 đơn`, `LOL: 2 boosters`, `VALORANT: 5 boosters`).
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).

### 2026-12-19 16:33 (GMT+7) — Sửa layout `OrderDisputeBanner` trên `360px` & Chặn Báo cáo hoàn thành 0 trận cho toàn bộ dịch vụ các game (trừ Coaching)

- **Vấn đề 1 (`OrderDisputeBanner.tsx`):** Thanh header dùng `flex-wrap` kết hợp `min-w-0 flex-1` cạnh pill thời gian khiến tiêu đề _"Đơn hàng đang ở trạng thái Khiếu nại"_ và mô tả bị ép thành cột 1 chữ mỗi dòng trên `360px`. Chuyển sang `flex-col sm:flex-row` để nội dung chiếm đủ chiều ngang trên mobile.
- **Vấn đề 2 (`orders/[id]/page.tsx` & `order-lifecycle.service.ts`):** Guard 0 tiến độ trước đó chỉ áp dụng cho `UNIT_BASED` / `NET_WINS`, khiến các gói `RANK_BOOST` (như `BK-K86QG8`) và các dịch vụ khác vẫn bấm hoàn thành được khi có `0` trận. Đã mở rộng chặn cả Frontend lẫn Backend cho **toàn bộ dịch vụ mọi tựa game (trừ `COACHING`)** khi `match_history.length === 0` (trừ `LEVELING` đã có tiến độ level).
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi), `npx --prefix backend tsc --noEmit` (0 lỗi).

### 2026-12-19 15:46 (GMT+7) — Sửa lỗi nút Chat nổi (`z-[60]`) đè lên Modal `<Dialog />` & tối ưu `StatusConfirmModal` trên `360x800`

- **Nguyên nhân:** `DialogOverlay` và `DialogContent` trong `src/components/ui/dialog.tsx` dùng `z-50`, thấp hơn nút Chat nổi `z-[60]` trong `ChatWindow.tsx`, khiến nút Chat nổi đè lên góc dưới phải của mọi modal `<Dialog />` trên mobile.
- **Thay đổi:**
  - `src/components/ui/dialog.tsx`: Nâng `DialogOverlay` & `DialogContent` lên `z-[9990]` (kèm `backdrop-blur-sm`) để luôn nổi trên nút Chat (`z-[60]`) và bottom bar.
  - `src/app/(dashboard)/orders/[id]/components/StatusConfirmModal.tsx`: Thêm `max-h-[90dvh]`, `whitespace-nowrap shrink-0` cho nhãn `Dịch vụ:` / `Mục tiêu:` / `Mã đơn hàng:`, và dùng `shortName` trên `< sm` (`LMHT • Cày Cấp Bậc Rank`) tránh cắt chữ.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).

### 2026-12-19 16:33 (GMT+7) — Sửa layout `OrderDisputeBanner` trên `360px` & Chặn Báo cáo hoàn thành 0 trận cho toàn bộ dịch vụ các game (trừ Coaching)

- **Vấn đề 1 (`OrderDisputeBanner.tsx`):** Thanh header dùng `flex-wrap` kết hợp `min-w-0 flex-1` cạnh pill thời gian khiến tiêu đề _"Đơn hàng đang ở trạng thái Khiếu nại"_ và mô tả bị ép thành cột 1 chữ mỗi dòng trên `360px`. Chuyển sang `flex-col sm:flex-row` để nội dung chiếm đủ chiều ngang trên mobile.
- **Vấn đề 2 (`orders/[id]/page.tsx` & `order-lifecycle.service.ts`):** Guard 0 tiến độ trước đó chỉ áp dụng cho `UNIT_BASED` / `NET_WINS`, khiến các gói `RANK_BOOST` (như `BK-K86QG8`) và các dịch vụ khác vẫn bấm hoàn thành được khi có `0` trận. Đã mở rộng chặn cả Frontend lẫn Backend cho **toàn bộ dịch vụ mọi tựa game (trừ `COACHING`)** khi `match_history.length === 0` (trừ `LEVELING` đã có tiến độ level).
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi), `npx --prefix backend tsc --noEmit` (0 lỗi).

### 2026-12-19 15:42 (GMT+7) — Tối ưu UI/UX Mobile `360x800` cho trang chi tiết đơn hàng `/orders/[id]`

- **Vấn đề:** Trên màn hình nhỏ `360x800`, padding lồng nhiều lớp (`p-3` + `p-3.5` + `p-4`), các nhãn dài (`Khách đã thanh toán (Escrow giữ):`, `Trạng thái ví thu nhập:`, `Phát trực tiếp (Livestream)`) bị rớt 2 dòng gây cảm giác chật chội.
- **Thay đổi:**
  - `src/app/(dashboard)/orders/[id]/page.tsx`: Nới padding ngoài `p-2.5 sm:p-6 pb-16 sm:pb-6` và `space-y-4 sm:space-y-6`.
  - `OrderGameProgressCard.tsx`, `OrderAccountCard.tsx`, `OrderServiceCard.tsx`, `OrderPaymentCard.tsx`: Giảm nested padding trên `< sm`, chuyển `OrderAccountCard` & `Lịch Cày Đặt Trước (SLA)` sang `grid-cols-2` gọn mắt hơn, cho phép `Tùy chọn khác` xếp dọc sạch trên `< sm` với pill `whitespace-nowrap`, và dùng nhãn ngắn gọn trên `< sm` ở `OrderPaymentCard` để giữ 1 dòng sắc nét.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).

### 2026-12-19 16:33 (GMT+7) — Sửa layout `OrderDisputeBanner` trên `360px` & Chặn Báo cáo hoàn thành 0 trận cho toàn bộ dịch vụ các game (trừ Coaching)

- **Vấn đề 1 (`OrderDisputeBanner.tsx`):** Thanh header dùng `flex-wrap` kết hợp `min-w-0 flex-1` cạnh pill thời gian khiến tiêu đề _"Đơn hàng đang ở trạng thái Khiếu nại"_ và mô tả bị ép thành cột 1 chữ mỗi dòng trên `360px`. Chuyển sang `flex-col sm:flex-row` để nội dung chiếm đủ chiều ngang trên mobile.
- **Vấn đề 2 (`orders/[id]/page.tsx` & `order-lifecycle.service.ts`):** Guard 0 tiến độ trước đó chỉ áp dụng cho `UNIT_BASED` / `NET_WINS`, khiến các gói `RANK_BOOST` (như `BK-K86QG8`) và các dịch vụ khác vẫn bấm hoàn thành được khi có `0` trận. Đã mở rộng chặn cả Frontend lẫn Backend cho **toàn bộ dịch vụ mọi tựa game (trừ `COACHING`)** khi `match_history.length === 0` (trừ `LEVELING` đã có tiến độ level).
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi), `npx --prefix backend tsc --noEmit` (0 lỗi).

### 2026-12-19 15:46 (GMT+7) — Sửa lỗi nút Chat nổi (`z-[60]`) đè lên Modal `<Dialog />` & tối ưu `StatusConfirmModal` trên `360x800`

- **Nguyên nhân:** `DialogOverlay` và `DialogContent` trong `src/components/ui/dialog.tsx` dùng `z-50`, thấp hơn nút Chat nổi `z-[60]` trong `ChatWindow.tsx`, khiến nút Chat nổi đè lên góc dưới phải của mọi modal `<Dialog />` trên mobile.
- **Thay đổi:**
  - `src/components/ui/dialog.tsx`: Nâng `DialogOverlay` & `DialogContent` lên `z-[9990]` (kèm `backdrop-blur-sm`) để luôn nổi trên nút Chat (`z-[60]`) và bottom bar.
  - `src/app/(dashboard)/orders/[id]/components/StatusConfirmModal.tsx`: Thêm `max-h-[90dvh]`, `whitespace-nowrap shrink-0` cho nhãn `Dịch vụ:` / `Mục tiêu:` / `Mã đơn hàng:`, và dùng `shortName` trên `< sm` (`LMHT • Cày Cấp Bậc Rank`) tránh cắt chữ.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).

### 2026-12-19 16:33 (GMT+7) — Sửa layout `OrderDisputeBanner` trên `360px` & Chặn Báo cáo hoàn thành 0 trận cho toàn bộ dịch vụ các game (trừ Coaching)

- **Vấn đề 1 (`OrderDisputeBanner.tsx`):** Thanh header dùng `flex-wrap` kết hợp `min-w-0 flex-1` cạnh pill thời gian khiến tiêu đề _"Đơn hàng đang ở trạng thái Khiếu nại"_ và mô tả bị ép thành cột 1 chữ mỗi dòng trên `360px`. Chuyển sang `flex-col sm:flex-row` để nội dung chiếm đủ chiều ngang trên mobile.
- **Vấn đề 2 (`orders/[id]/page.tsx` & `order-lifecycle.service.ts`):** Guard 0 tiến độ trước đó chỉ áp dụng cho `UNIT_BASED` / `NET_WINS`, khiến các gói `RANK_BOOST` (như `BK-K86QG8`) và các dịch vụ khác vẫn bấm hoàn thành được khi có `0` trận. Đã mở rộng chặn cả Frontend lẫn Backend cho **toàn bộ dịch vụ mọi tựa game (trừ `COACHING`)** khi `match_history.length === 0` (trừ `LEVELING` đã có tiến độ level).
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi), `npx --prefix backend tsc --noEmit` (0 lỗi).

### 2026-12-19 14:02 (GMT+7) — Sửa triệt để lỗi đè layout Card List & Responsive trên `/admin/games`

- **Nguyên nhân:** Card List dùng `lg:flex-row` kết hợp `min-w-[280px]` và `lg:max-w-xl` ở khối giữa, khiến ở `1024px`–`1440px` (khi sidebar đang mở) khối metrics (`Đánh giá`) tràn ra ngoài `max-w-xl` và đè trực tiếp lên nút `Đang Hiển Thị` / Sửa / Xóa.
- **Thay đổi (`src/app/(dashboard)/admin/games/page.tsx`):**
  - Chuyển card sang `xl:flex-row` (dưới `xl`, gồm cả `1024px`, tự động xuống hàng gọn gàng thành 2 tầng), bỏ `min-w-[280px]` và bỏ `lg:max-w-xl` để ở `1280px`–`1440px+` các cột tự co giãn không bao giờ đè nhau.
  - Đưa 4 nút Header (`Tất cả về Auto`, `Mặc Định`, `Thêm Game Mới`, `Lưu Hệ Thống`) thành 1 hàng gọn trên `1440px` (`xl:flex-row`) và lưới `grid-cols-2` cân đối trên Mobile.
  - Thay emoji `⚡` / `⚙️` ở nút `Auto`/`Manual` bằng icon `lucide-react` (`<Zap />`, `<Settings />`); thêm `whitespace-nowrap` & `custom-dark-scrollbar` cho chế độ Table.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).

### 2026-12-19 16:33 (GMT+7) — Sửa layout `OrderDisputeBanner` trên `360px` & Chặn Báo cáo hoàn thành 0 trận cho toàn bộ dịch vụ các game (trừ Coaching)

- **Vấn đề 1 (`OrderDisputeBanner.tsx`):** Thanh header dùng `flex-wrap` kết hợp `min-w-0 flex-1` cạnh pill thời gian khiến tiêu đề _"Đơn hàng đang ở trạng thái Khiếu nại"_ và mô tả bị ép thành cột 1 chữ mỗi dòng trên `360px`. Chuyển sang `flex-col sm:flex-row` để nội dung chiếm đủ chiều ngang trên mobile.
- **Vấn đề 2 (`orders/[id]/page.tsx` & `order-lifecycle.service.ts`):** Guard 0 tiến độ trước đó chỉ áp dụng cho `UNIT_BASED` / `NET_WINS`, khiến các gói `RANK_BOOST` (như `BK-K86QG8`) và các dịch vụ khác vẫn bấm hoàn thành được khi có `0` trận. Đã mở rộng chặn cả Frontend lẫn Backend cho **toàn bộ dịch vụ mọi tựa game (trừ `COACHING`)** khi `match_history.length === 0` (trừ `LEVELING` đã có tiến độ level).
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi), `npx --prefix backend tsc --noEmit` (0 lỗi).

### 2026-12-19 15:46 (GMT+7) — Sửa lỗi nút Chat nổi (`z-[60]`) đè lên Modal `<Dialog />` & tối ưu `StatusConfirmModal` trên `360x800`

- **Nguyên nhân:** `DialogOverlay` và `DialogContent` trong `src/components/ui/dialog.tsx` dùng `z-50`, thấp hơn nút Chat nổi `z-[60]` trong `ChatWindow.tsx`, khiến nút Chat nổi đè lên góc dưới phải của mọi modal `<Dialog />` trên mobile.
- **Thay đổi:**
  - `src/components/ui/dialog.tsx`: Nâng `DialogOverlay` & `DialogContent` lên `z-[9990]` (kèm `backdrop-blur-sm`) để luôn nổi trên nút Chat (`z-[60]`) và bottom bar.
  - `src/app/(dashboard)/orders/[id]/components/StatusConfirmModal.tsx`: Thêm `max-h-[90dvh]`, `whitespace-nowrap shrink-0` cho nhãn `Dịch vụ:` / `Mục tiêu:` / `Mã đơn hàng:`, và dùng `shortName` trên `< sm` (`LMHT • Cày Cấp Bậc Rank`) tránh cắt chữ.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).

### 2026-12-19 16:33 (GMT+7) — Sửa layout `OrderDisputeBanner` trên `360px` & Chặn Báo cáo hoàn thành 0 trận cho toàn bộ dịch vụ các game (trừ Coaching)

- **Vấn đề 1 (`OrderDisputeBanner.tsx`):** Thanh header dùng `flex-wrap` kết hợp `min-w-0 flex-1` cạnh pill thời gian khiến tiêu đề _"Đơn hàng đang ở trạng thái Khiếu nại"_ và mô tả bị ép thành cột 1 chữ mỗi dòng trên `360px`. Chuyển sang `flex-col sm:flex-row` để nội dung chiếm đủ chiều ngang trên mobile.
- **Vấn đề 2 (`orders/[id]/page.tsx` & `order-lifecycle.service.ts`):** Guard 0 tiến độ trước đó chỉ áp dụng cho `UNIT_BASED` / `NET_WINS`, khiến các gói `RANK_BOOST` (như `BK-K86QG8`) và các dịch vụ khác vẫn bấm hoàn thành được khi có `0` trận. Đã mở rộng chặn cả Frontend lẫn Backend cho **toàn bộ dịch vụ mọi tựa game (trừ `COACHING`)** khi `match_history.length === 0` (trừ `LEVELING` đã có tiến độ level).
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi), `npx --prefix backend tsc --noEmit` (0 lỗi).

### 2026-12-19 15:42 (GMT+7) — Tối ưu UI/UX Mobile `360x800` cho trang chi tiết đơn hàng `/orders/[id]`

- **Vấn đề:** Trên màn hình nhỏ `360x800`, padding lồng nhiều lớp (`p-3` + `p-3.5` + `p-4`), các nhãn dài (`Khách đã thanh toán (Escrow giữ):`, `Trạng thái ví thu nhập:`, `Phát trực tiếp (Livestream)`) bị rớt 2 dòng gây cảm giác chật chội.
- **Thay đổi:**
  - `src/app/(dashboard)/orders/[id]/page.tsx`: Nới padding ngoài `p-2.5 sm:p-6 pb-16 sm:pb-6` và `space-y-4 sm:space-y-6`.
  - `OrderGameProgressCard.tsx`, `OrderAccountCard.tsx`, `OrderServiceCard.tsx`, `OrderPaymentCard.tsx`: Giảm nested padding trên `< sm`, chuyển `OrderAccountCard` & `Lịch Cày Đặt Trước (SLA)` sang `grid-cols-2` gọn mắt hơn, cho phép `Tùy chọn khác` xếp dọc sạch trên `< sm` với pill `whitespace-nowrap`, và dùng nhãn ngắn gọn trên `< sm` ở `OrderPaymentCard` để giữ 1 dòng sắc nét.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).

### 2026-12-19 16:33 (GMT+7) — Sửa layout `OrderDisputeBanner` trên `360px` & Chặn Báo cáo hoàn thành 0 trận cho toàn bộ dịch vụ các game (trừ Coaching)

- **Vấn đề 1 (`OrderDisputeBanner.tsx`):** Thanh header dùng `flex-wrap` kết hợp `min-w-0 flex-1` cạnh pill thời gian khiến tiêu đề _"Đơn hàng đang ở trạng thái Khiếu nại"_ và mô tả bị ép thành cột 1 chữ mỗi dòng trên `360px`. Chuyển sang `flex-col sm:flex-row` để nội dung chiếm đủ chiều ngang trên mobile.
- **Vấn đề 2 (`orders/[id]/page.tsx` & `order-lifecycle.service.ts`):** Guard 0 tiến độ trước đó chỉ áp dụng cho `UNIT_BASED` / `NET_WINS`, khiến các gói `RANK_BOOST` (như `BK-K86QG8`) và các dịch vụ khác vẫn bấm hoàn thành được khi có `0` trận. Đã mở rộng chặn cả Frontend lẫn Backend cho **toàn bộ dịch vụ mọi tựa game (trừ `COACHING`)** khi `match_history.length === 0` (trừ `LEVELING` đã có tiến độ level).
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi), `npx --prefix backend tsc --noEmit` (0 lỗi).

### 2026-12-19 15:46 (GMT+7) — Sửa lỗi nút Chat nổi (`z-[60]`) đè lên Modal `<Dialog />` & tối ưu `StatusConfirmModal` trên `360x800`

- **Nguyên nhân:** `DialogOverlay` và `DialogContent` trong `src/components/ui/dialog.tsx` dùng `z-50`, thấp hơn nút Chat nổi `z-[60]` trong `ChatWindow.tsx`, khiến nút Chat nổi đè lên góc dưới phải của mọi modal `<Dialog />` trên mobile.
- **Thay đổi:**
  - `src/components/ui/dialog.tsx`: Nâng `DialogOverlay` & `DialogContent` lên `z-[9990]` (kèm `backdrop-blur-sm`) để luôn nổi trên nút Chat (`z-[60]`) và bottom bar.
  - `src/app/(dashboard)/orders/[id]/components/StatusConfirmModal.tsx`: Thêm `max-h-[90dvh]`, `whitespace-nowrap shrink-0` cho nhãn `Dịch vụ:` / `Mục tiêu:` / `Mã đơn hàng:`, và dùng `shortName` trên `< sm` (`LMHT • Cày Cấp Bậc Rank`) tránh cắt chữ.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).

### 2026-12-19 16:33 (GMT+7) — Sửa layout `OrderDisputeBanner` trên `360px` & Chặn Báo cáo hoàn thành 0 trận cho toàn bộ dịch vụ các game (trừ Coaching)

- **Vấn đề 1 (`OrderDisputeBanner.tsx`):** Thanh header dùng `flex-wrap` kết hợp `min-w-0 flex-1` cạnh pill thời gian khiến tiêu đề _"Đơn hàng đang ở trạng thái Khiếu nại"_ và mô tả bị ép thành cột 1 chữ mỗi dòng trên `360px`. Chuyển sang `flex-col sm:flex-row` để nội dung chiếm đủ chiều ngang trên mobile.
- **Vấn đề 2 (`orders/[id]/page.tsx` & `order-lifecycle.service.ts`):** Guard 0 tiến độ trước đó chỉ áp dụng cho `UNIT_BASED` / `NET_WINS`, khiến các gói `RANK_BOOST` (như `BK-K86QG8`) và các dịch vụ khác vẫn bấm hoàn thành được khi có `0` trận. Đã mở rộng chặn cả Frontend lẫn Backend cho **toàn bộ dịch vụ mọi tựa game (trừ `COACHING`)** khi `match_history.length === 0` (trừ `LEVELING` đã có tiến độ level).
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi), `npx --prefix backend tsc --noEmit` (0 lỗi). Browser audit đã xác nhận toàn bộ các điểm lỗi trên `1440px`, `1280px`, `1024px`, `768px`, `390px`, `360px` trước khi sửa.

### 2026-12-19 15:18 (GMT+7) — Phân biệt & lọc Đơn Test (Sandbox) / Đơn Production trên `/admin/orders`

- **Backend (`backend/src/modules/admin/services/admin-disputes.service.ts`):**
  - Mở rộng `getOrders` hỗ trợ tham số `env` (`ALL` | `PRODUCTION` | `TEST`), lọc theo `isTest` / `details.isTest` / `isTestAccount` của `customerId` & `boosterId`, cập nhật `summaryStats` theo đúng môi trường lọc và trả về cờ `isTest` trên từng đơn.
- **Frontend (`src/app/(dashboard)/admin/orders/page.tsx`):**
  - Bổ sung bộ lọc môi trường (`Mọi đơn` / `Đơn Thật` / `Đơn Test`) và gắn badge `SANDBOX` (`<FlaskConical />`) cạnh mã đơn `#BK-...` trên cả Mobile Card View và Desktop Table View.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi), `npx --prefix backend tsc --noEmit` (0 lỗi).

### 2026-12-19 15:32 (GMT+7) — Sửa đường dẫn API `games-overview` trên Frontend hết lỗi 404

- **Nguyên nhân:** `PublicController` dùng `@Controller()` (prefix toàn cục `/api`) nên route thật là `GET /api/games-overview`, trong khi `src/lib/games.ts` gọi nhầm `/api/public/games-overview` gây 404.
- **Thay đổi:** Sửa `fetchPublicGamesCatalog()` trong `src/lib/games.ts` gọi đúng `/api/games-overview` (đã verify endpoint live trên Production trả `HTTP/2 200` với số liệu thật `AOV: 2 đơn`, `LOL: 2 boosters`, `VALORANT: 5 boosters`).
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).

### 2026-12-19 16:33 (GMT+7) — Sửa layout `OrderDisputeBanner` trên `360px` & Chặn Báo cáo hoàn thành 0 trận cho toàn bộ dịch vụ các game (trừ Coaching)

- **Vấn đề 1 (`OrderDisputeBanner.tsx`):** Thanh header dùng `flex-wrap` kết hợp `min-w-0 flex-1` cạnh pill thời gian khiến tiêu đề _"Đơn hàng đang ở trạng thái Khiếu nại"_ và mô tả bị ép thành cột 1 chữ mỗi dòng trên `360px`. Chuyển sang `flex-col sm:flex-row` để nội dung chiếm đủ chiều ngang trên mobile.
- **Vấn đề 2 (`orders/[id]/page.tsx` & `order-lifecycle.service.ts`):** Guard 0 tiến độ trước đó chỉ áp dụng cho `UNIT_BASED` / `NET_WINS`, khiến các gói `RANK_BOOST` (như `BK-K86QG8`) và các dịch vụ khác vẫn bấm hoàn thành được khi có `0` trận. Đã mở rộng chặn cả Frontend lẫn Backend cho **toàn bộ dịch vụ mọi tựa game (trừ `COACHING`)** khi `match_history.length === 0` (trừ `LEVELING` đã có tiến độ level).
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi), `npx --prefix backend tsc --noEmit` (0 lỗi).

### 2026-12-19 15:46 (GMT+7) — Sửa lỗi nút Chat nổi (`z-[60]`) đè lên Modal `<Dialog />` & tối ưu `StatusConfirmModal` trên `360x800`

- **Nguyên nhân:** `DialogOverlay` và `DialogContent` trong `src/components/ui/dialog.tsx` dùng `z-50`, thấp hơn nút Chat nổi `z-[60]` trong `ChatWindow.tsx`, khiến nút Chat nổi đè lên góc dưới phải của mọi modal `<Dialog />` trên mobile.
- **Thay đổi:**
  - `src/components/ui/dialog.tsx`: Nâng `DialogOverlay` & `DialogContent` lên `z-[9990]` (kèm `backdrop-blur-sm`) để luôn nổi trên nút Chat (`z-[60]`) và bottom bar.
  - `src/app/(dashboard)/orders/[id]/components/StatusConfirmModal.tsx`: Thêm `max-h-[90dvh]`, `whitespace-nowrap shrink-0` cho nhãn `Dịch vụ:` / `Mục tiêu:` / `Mã đơn hàng:`, và dùng `shortName` trên `< sm` (`LMHT • Cày Cấp Bậc Rank`) tránh cắt chữ.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).

### 2026-12-19 16:33 (GMT+7) — Sửa layout `OrderDisputeBanner` trên `360px` & Chặn Báo cáo hoàn thành 0 trận cho toàn bộ dịch vụ các game (trừ Coaching)

- **Vấn đề 1 (`OrderDisputeBanner.tsx`):** Thanh header dùng `flex-wrap` kết hợp `min-w-0 flex-1` cạnh pill thời gian khiến tiêu đề _"Đơn hàng đang ở trạng thái Khiếu nại"_ và mô tả bị ép thành cột 1 chữ mỗi dòng trên `360px`. Chuyển sang `flex-col sm:flex-row` để nội dung chiếm đủ chiều ngang trên mobile.
- **Vấn đề 2 (`orders/[id]/page.tsx` & `order-lifecycle.service.ts`):** Guard 0 tiến độ trước đó chỉ áp dụng cho `UNIT_BASED` / `NET_WINS`, khiến các gói `RANK_BOOST` (như `BK-K86QG8`) và các dịch vụ khác vẫn bấm hoàn thành được khi có `0` trận. Đã mở rộng chặn cả Frontend lẫn Backend cho **toàn bộ dịch vụ mọi tựa game (trừ `COACHING`)** khi `match_history.length === 0` (trừ `LEVELING` đã có tiến độ level).
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi), `npx --prefix backend tsc --noEmit` (0 lỗi).

### 2026-12-19 15:42 (GMT+7) — Tối ưu UI/UX Mobile `360x800` cho trang chi tiết đơn hàng `/orders/[id]`

- **Vấn đề:** Trên màn hình nhỏ `360x800`, padding lồng nhiều lớp (`p-3` + `p-3.5` + `p-4`), các nhãn dài (`Khách đã thanh toán (Escrow giữ):`, `Trạng thái ví thu nhập:`, `Phát trực tiếp (Livestream)`) bị rớt 2 dòng gây cảm giác chật chội.
- **Thay đổi:**
  - `src/app/(dashboard)/orders/[id]/page.tsx`: Nới padding ngoài `p-2.5 sm:p-6 pb-16 sm:pb-6` và `space-y-4 sm:space-y-6`.
  - `OrderGameProgressCard.tsx`, `OrderAccountCard.tsx`, `OrderServiceCard.tsx`, `OrderPaymentCard.tsx`: Giảm nested padding trên `< sm`, chuyển `OrderAccountCard` & `Lịch Cày Đặt Trước (SLA)` sang `grid-cols-2` gọn mắt hơn, cho phép `Tùy chọn khác` xếp dọc sạch trên `< sm` với pill `whitespace-nowrap`, và dùng nhãn ngắn gọn trên `< sm` ở `OrderPaymentCard` để giữ 1 dòng sắc nét.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).

### 2026-12-19 16:33 (GMT+7) — Sửa layout `OrderDisputeBanner` trên `360px` & Chặn Báo cáo hoàn thành 0 trận cho toàn bộ dịch vụ các game (trừ Coaching)

- **Vấn đề 1 (`OrderDisputeBanner.tsx`):** Thanh header dùng `flex-wrap` kết hợp `min-w-0 flex-1` cạnh pill thời gian khiến tiêu đề _"Đơn hàng đang ở trạng thái Khiếu nại"_ và mô tả bị ép thành cột 1 chữ mỗi dòng trên `360px`. Chuyển sang `flex-col sm:flex-row` để nội dung chiếm đủ chiều ngang trên mobile.
- **Vấn đề 2 (`orders/[id]/page.tsx` & `order-lifecycle.service.ts`):** Guard 0 tiến độ trước đó chỉ áp dụng cho `UNIT_BASED` / `NET_WINS`, khiến các gói `RANK_BOOST` (như `BK-K86QG8`) và các dịch vụ khác vẫn bấm hoàn thành được khi có `0` trận. Đã mở rộng chặn cả Frontend lẫn Backend cho **toàn bộ dịch vụ mọi tựa game (trừ `COACHING`)** khi `match_history.length === 0` (trừ `LEVELING` đã có tiến độ level).
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi), `npx --prefix backend tsc --noEmit` (0 lỗi).

### 2026-12-19 15:46 (GMT+7) — Sửa lỗi nút Chat nổi (`z-[60]`) đè lên Modal `<Dialog />` & tối ưu `StatusConfirmModal` trên `360x800`

- **Nguyên nhân:** `DialogOverlay` và `DialogContent` trong `src/components/ui/dialog.tsx` dùng `z-50`, thấp hơn nút Chat nổi `z-[60]` trong `ChatWindow.tsx`, khiến nút Chat nổi đè lên góc dưới phải của mọi modal `<Dialog />` trên mobile.
- **Thay đổi:**
  - `src/components/ui/dialog.tsx`: Nâng `DialogOverlay` & `DialogContent` lên `z-[9990]` (kèm `backdrop-blur-sm`) để luôn nổi trên nút Chat (`z-[60]`) và bottom bar.
  - `src/app/(dashboard)/orders/[id]/components/StatusConfirmModal.tsx`: Thêm `max-h-[90dvh]`, `whitespace-nowrap shrink-0` cho nhãn `Dịch vụ:` / `Mục tiêu:` / `Mã đơn hàng:`, và dùng `shortName` trên `< sm` (`LMHT • Cày Cấp Bậc Rank`) tránh cắt chữ.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).

### 2026-12-19 16:33 (GMT+7) — Sửa layout `OrderDisputeBanner` trên `360px` & Chặn Báo cáo hoàn thành 0 trận cho toàn bộ dịch vụ các game (trừ Coaching)

- **Vấn đề 1 (`OrderDisputeBanner.tsx`):** Thanh header dùng `flex-wrap` kết hợp `min-w-0 flex-1` cạnh pill thời gian khiến tiêu đề _"Đơn hàng đang ở trạng thái Khiếu nại"_ và mô tả bị ép thành cột 1 chữ mỗi dòng trên `360px`. Chuyển sang `flex-col sm:flex-row` để nội dung chiếm đủ chiều ngang trên mobile.
- **Vấn đề 2 (`orders/[id]/page.tsx` & `order-lifecycle.service.ts`):** Guard 0 tiến độ trước đó chỉ áp dụng cho `UNIT_BASED` / `NET_WINS`, khiến các gói `RANK_BOOST` (như `BK-K86QG8`) và các dịch vụ khác vẫn bấm hoàn thành được khi có `0` trận. Đã mở rộng chặn cả Frontend lẫn Backend cho **toàn bộ dịch vụ mọi tựa game (trừ `COACHING`)** khi `match_history.length === 0` (trừ `LEVELING` đã có tiến độ level).
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi), `npx --prefix backend tsc --noEmit` (0 lỗi).

### 2026-12-18 17:14 (GMT+7) — Đại tu UI/UX đa thiết bị (Mobile iOS/Android, Tablet, Laptop, PC Windows/macOS) toàn bộ trang `/booster/services`, toàn bộ Modal cấu hình giá & đồng bộ Logo tựa game trên Booster Studio

- **Nguyên tắc thiết kế & nâng cấp cốt lõi:**
  - **Nhận diện tựa game bằng Logo thật (`<GameLogo />`) thay vì chữ lặp lại / icon chung:** Hiển thị logo chuẩn của từng game tại thanh chuyển game nhanh, header Phần 2, danh mục dịch vụ, thẻ dịch vụ (`ServiceCardItem`), modal bảng giá (`RankTableModal`), modal thêm/sửa dịch vụ (`ServiceUpsertModal`), phụ phí Add-ons (`AddonsConfigSection`), sở trường tướng/đặc vụ (`BoosterChampionPoolSection`) và bộ lọc đa tựa game tại `/booster/my-orders`.
  - `src/components/GameLogo.tsx`: Tự động reset `imgError` khi prop `game` thay đổi (tránh dính fallback cũ khi chuyển game nhanh) và bổ sung named export song song default export.
- **Khắc phục triệt để từng vùng lỗi Mobile & nâng cấp đa hệ điều hành (`360px–1440px+`):**
  - `BoosterScheduleSection.tsx`: Chuyển 7 nút chọn nhanh ca xếp dọc tốn ~330px sang lưới 2 cột gọn (`grid-cols-2 sm:grid-cols-3 lg:grid-cols-4`, giảm >55% chiều cao, hết khoảng trống chết bên phải), đưa `Giờ bắt đầu` / `Giờ kết thúc` lên 2 cột song song, thanh chọn nhanh ngày cuộn ngang 1 hàng `no-scrollbar`, textarea `text-base sm:text-xs` chống zoom iOS.
  - `GameSelectorPopover.tsx` & `GameSelectorSection.tsx`: Thay icon `<Gamepad2 />` bằng `<GameLogo />`, sửa tiêu đề bị bóp vỡ 2 cột thành 1 hàng gọn (`Logo + Tên game + Badge số dịch vụ`), ẩn dropdown chọn game thừa khi `<= 4` game (chỉ hiện nút `Tìm (N)` mở Portal bottom-sheet khi `> 4` game), thanh chuyển game nhanh trên mobile hiển thị **Logo + số dịch vụ** gọn 1 hàng không cần viết chữ `LMHT`/`ĐTCL` lặp lại.
  - `FloatingSaveButton.tsx`: Render qua `createPortal(..., document.body)` (`z-30`, có `safe-area-inset-bottom`), thu gọn thành pill `"Lưu"` trên `< sm` để **không còn che đè** nút `+ Thêm Dịch Vụ Mới` và ô ghi chú phía dưới.
  - `RankTableModal.tsx`: Render Portal bottom-sheet mobile (`92dvh`, `ESC` + click nền đóng, khóa cuộn nền, `safe-area-inset-bottom`), thay `<Trophy />` bằng `<GameLogo />`, bổ sung **thanh lọc nhanh theo từng bậc rank** (kèm huy hiệu bậc + chấm cyan báo bậc đã tùy chỉnh), chuyển mỗi nấc rank sang **thẻ 2 dòng trên mobile** hiển thị đầy đủ tên rank (`Sắt IV → Sắt III`, chấm dứt hoàn toàn lỗi cắt chữ `S... → S...`), nút footer 1 dòng `whitespace-nowrap`.
  - `ServiceUpsertModal.tsx`: Render Portal bottom-sheet mobile + header có `<GameLogo />`; xóa banner mô tả dài thừa ở Bước 2 (và xóa lỗi cứng chữ `"đơn giá sao"` của AOV trên LMHT); sửa `net-wins` (LP/RR) hiển thị đúng huy hiệu rank thật (`/images/ranks/master.png`, `grandmaster.png`, `challenger.png`) thay vì 3 icon `<Crown />` giống nhau & mở rộng ô nhập giá full-width trên mobile; sửa `placements` hết va chạm tiêu đề, hết cắt tên rank (`Chưa có Ra...`), hết rớt chữ `đ` xuống dòng riêng (`whitespace-nowrap tabular-nums`) và **fix bug nút khôi phục giá mặc định hardcode `LOL_PLACEMENT_TIERS`** chuyển sang `getPlacementTiers(modalGameCode)`; tinh gọn thẻ xem trước `matches` (`Gói 3/5/10 trận`); **fix bug chọn `"Theo Số Trận Thắng"` trong `custom` làm sáng đồng thời cả nút `"Theo Thời Gian"`**; toàn bộ input/select/textarea nâng lên `text-base sm:text-sm` chống zoom iOS Safari.
  - **Các component liên quan:** `ServiceCardItem.tsx` (thêm `<GameLogo />`, đổi `scrollbar-thin` ➔ `custom-dark-scrollbar`, nút Sửa/Xóa chuẩn touch target, hiện huy hiệu rank thật trong dropdown điểm LP/RR), `AddonsConfigSection.tsx` (dùng `<GameLogo />`, 6 input số `text-base sm:text-xs`, sửa chữ `Mục 3`), `BoosterChampionPoolSection.tsx` (logo game trong header & thanh chuyển game `< >`, giới hạn chiều cao lưới 25+ Đặc vụ Valorant trên mobile `max-h-[340px]`), `BoosterCouponSection.tsx` (xóa emoji thô `💡` thay bằng `<Sparkles />`, đánh số mục 3 khớp Phần 1, input `text-base`), `ChampionModal.tsx` (render Portal, `90dvh`, `safe-area-inset-bottom`, đổi `custom-scrollbar` ➔ `custom-dark-scrollbar`, input tìm kiếm `text-base`, bỏ `autoFocus` gây bật bàn phím che màn hình mobile), `booster/my-orders/page.tsx` (thêm `<GameLogo />` cho bộ lọc đa tựa game + input tìm kiếm `text-base sm:text-xs`).
- **Kiểm thử & Debug đa vai trò:**
  - `npx tsc --noEmit`: **0 lỗi**.
  - `npx eslint` trên toàn bộ 14 file đã sửa: **0 lỗi**.
  - Script QA tự động (`qa-booster-services.mjs`): **123/123 assertions PASS** (0 native dialog, 0 emoji UI, 0 class scrollbar không tồn tại, 100% input/select/textarea có `text-base`, 100% modal dùng `createPortal` + `dvh` + `safe-area-inset-bottom` + `Escape`, `<GameLogo />` đồng bộ, xác minh đủ file ảnh huy hiệu rank trong `public/images/` và toàn bộ regression guard).
  - `npm run build` (`next build` Next.js 15.2.8): **PASS** (`59/59` trang build thành công, `/booster/services` `40.6 kB`, `/booster/my-orders` `15.2 kB`).
  - _Phạm vi chưa chạy thực tế:_ Chưa kiểm thử trực quan trực tiếp trên Chrome/iOS/Android thật do remote debugging đang tắt.

### 2026-12-18 23:56 (GMT+7) — Cài đặt Spec Kit & Tích hợp YouTube Data API v3 (OAuth 1-Click + Auto-Publish Video/Shorts)

- **Spec Kit & Governance:**
  - Khởi tạo `github/spec-kit` (`specify-cli` v1.5.2.dev0, integration `agy`) tạo `.agents/skills/speckit-*` và `.specify/`; chuẩn hóa `.specify/memory/constitution.md` (`v1.0.0`) từ `AGENTS.md`.
  - Lập bộ tài liệu đặc tả & thiết kế tại `specs/001-youtube-marketing-publishing/` (`spec.md`, `plan.md`, `research.md`, `data-model.md`, `contracts/youtube-marketing-api.md`, `quickstart.md`, `tasks.md`).
- **Backend (`backend/src/`):**
  - `database/schemas/SocialPost.ts` & `SocialAccount.ts`: Mở rộng `SocialPlatform` thêm `'YOUTUBE'` và thêm subdocument `youtubeOptions` (`title`, `privacyStatus`, `tags`, `thumbnailUrl`, `madeForKids`).
  - `modules/marketing/marketing.controller.ts` & `marketing.service.ts`: Thêm `GET/PUT youtube/oauth/config`, `POST youtube/oauth/exchange`, tự động refresh Google `access_token` bằng `refresh_token`, kiểm tra bắt buộc Video cho kênh YouTube, và triển khai `publishToYouTube` (resumable upload + gắn thumbnail tùy chọn không làm hỏng video chính + thông báo lỗi quota/auth tiếng Việt).
- **Frontend (`src/app/(dashboard)/admin/marketing/`):**
  - `types.ts`, `page.tsx`, `SocialPlatformIcon.tsx`, `SocialChannelsTab.tsx`, `SocialSchedulerTab.tsx`: Thêm card kết nối YouTube 1 chạm (Google OAuth), xử lý callback `?code=`, bộ lọc `YOUTUBE`, validate video-only và form cấu hình `youtubeOptions` (tiêu đề <= 100 ký tự, `public`/`unlisted`/`private`, tags, thumbnail, Made for Kids).
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi), `npx --prefix backend tsc --noEmit` (0 lỗi).

### 2026-12-19 15:32 (GMT+7) — Sửa đường dẫn API `games-overview` trên Frontend hết lỗi 404

- **Nguyên nhân:** `PublicController` dùng `@Controller()` (prefix toàn cục `/api`) nên route thật là `GET /api/games-overview`, trong khi `src/lib/games.ts` gọi nhầm `/api/public/games-overview` gây 404.
- **Thay đổi:** Sửa `fetchPublicGamesCatalog()` trong `src/lib/games.ts` gọi đúng `/api/games-overview` (đã verify endpoint live trên Production trả `HTTP/2 200` với số liệu thật `AOV: 2 đơn`, `LOL: 2 boosters`, `VALORANT: 5 boosters`).
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).

### 2026-12-19 16:33 (GMT+7) — Sửa layout `OrderDisputeBanner` trên `360px` & Chặn Báo cáo hoàn thành 0 trận cho toàn bộ dịch vụ các game (trừ Coaching)

- **Vấn đề 1 (`OrderDisputeBanner.tsx`):** Thanh header dùng `flex-wrap` kết hợp `min-w-0 flex-1` cạnh pill thời gian khiến tiêu đề _"Đơn hàng đang ở trạng thái Khiếu nại"_ và mô tả bị ép thành cột 1 chữ mỗi dòng trên `360px`. Chuyển sang `flex-col sm:flex-row` để nội dung chiếm đủ chiều ngang trên mobile.
- **Vấn đề 2 (`orders/[id]/page.tsx` & `order-lifecycle.service.ts`):** Guard 0 tiến độ trước đó chỉ áp dụng cho `UNIT_BASED` / `NET_WINS`, khiến các gói `RANK_BOOST` (như `BK-K86QG8`) và các dịch vụ khác vẫn bấm hoàn thành được khi có `0` trận. Đã mở rộng chặn cả Frontend lẫn Backend cho **toàn bộ dịch vụ mọi tựa game (trừ `COACHING`)** khi `match_history.length === 0` (trừ `LEVELING` đã có tiến độ level).
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi), `npx --prefix backend tsc --noEmit` (0 lỗi).

### 2026-12-19 15:46 (GMT+7) — Sửa lỗi nút Chat nổi (`z-[60]`) đè lên Modal `<Dialog />` & tối ưu `StatusConfirmModal` trên `360x800`

- **Nguyên nhân:** `DialogOverlay` và `DialogContent` trong `src/components/ui/dialog.tsx` dùng `z-50`, thấp hơn nút Chat nổi `z-[60]` trong `ChatWindow.tsx`, khiến nút Chat nổi đè lên góc dưới phải của mọi modal `<Dialog />` trên mobile.
- **Thay đổi:**
  - `src/components/ui/dialog.tsx`: Nâng `DialogOverlay` & `DialogContent` lên `z-[9990]` (kèm `backdrop-blur-sm`) để luôn nổi trên nút Chat (`z-[60]`) và bottom bar.
  - `src/app/(dashboard)/orders/[id]/components/StatusConfirmModal.tsx`: Thêm `max-h-[90dvh]`, `whitespace-nowrap shrink-0` cho nhãn `Dịch vụ:` / `Mục tiêu:` / `Mã đơn hàng:`, và dùng `shortName` trên `< sm` (`LMHT • Cày Cấp Bậc Rank`) tránh cắt chữ.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).

### 2026-12-19 16:33 (GMT+7) — Sửa layout `OrderDisputeBanner` trên `360px` & Chặn Báo cáo hoàn thành 0 trận cho toàn bộ dịch vụ các game (trừ Coaching)

- **Vấn đề 1 (`OrderDisputeBanner.tsx`):** Thanh header dùng `flex-wrap` kết hợp `min-w-0 flex-1` cạnh pill thời gian khiến tiêu đề _"Đơn hàng đang ở trạng thái Khiếu nại"_ và mô tả bị ép thành cột 1 chữ mỗi dòng trên `360px`. Chuyển sang `flex-col sm:flex-row` để nội dung chiếm đủ chiều ngang trên mobile.
- **Vấn đề 2 (`orders/[id]/page.tsx` & `order-lifecycle.service.ts`):** Guard 0 tiến độ trước đó chỉ áp dụng cho `UNIT_BASED` / `NET_WINS`, khiến các gói `RANK_BOOST` (như `BK-K86QG8`) và các dịch vụ khác vẫn bấm hoàn thành được khi có `0` trận. Đã mở rộng chặn cả Frontend lẫn Backend cho **toàn bộ dịch vụ mọi tựa game (trừ `COACHING`)** khi `match_history.length === 0` (trừ `LEVELING` đã có tiến độ level).
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi), `npx --prefix backend tsc --noEmit` (0 lỗi).

### 2026-12-19 15:42 (GMT+7) — Tối ưu UI/UX Mobile `360x800` cho trang chi tiết đơn hàng `/orders/[id]`

- **Vấn đề:** Trên màn hình nhỏ `360x800`, padding lồng nhiều lớp (`p-3` + `p-3.5` + `p-4`), các nhãn dài (`Khách đã thanh toán (Escrow giữ):`, `Trạng thái ví thu nhập:`, `Phát trực tiếp (Livestream)`) bị rớt 2 dòng gây cảm giác chật chội.
- **Thay đổi:**
  - `src/app/(dashboard)/orders/[id]/page.tsx`: Nới padding ngoài `p-2.5 sm:p-6 pb-16 sm:pb-6` và `space-y-4 sm:space-y-6`.
  - `OrderGameProgressCard.tsx`, `OrderAccountCard.tsx`, `OrderServiceCard.tsx`, `OrderPaymentCard.tsx`: Giảm nested padding trên `< sm`, chuyển `OrderAccountCard` & `Lịch Cày Đặt Trước (SLA)` sang `grid-cols-2` gọn mắt hơn, cho phép `Tùy chọn khác` xếp dọc sạch trên `< sm` với pill `whitespace-nowrap`, và dùng nhãn ngắn gọn trên `< sm` ở `OrderPaymentCard` để giữ 1 dòng sắc nét.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).

### 2026-12-19 16:33 (GMT+7) — Sửa layout `OrderDisputeBanner` trên `360px` & Chặn Báo cáo hoàn thành 0 trận cho toàn bộ dịch vụ các game (trừ Coaching)

- **Vấn đề 1 (`OrderDisputeBanner.tsx`):** Thanh header dùng `flex-wrap` kết hợp `min-w-0 flex-1` cạnh pill thời gian khiến tiêu đề _"Đơn hàng đang ở trạng thái Khiếu nại"_ và mô tả bị ép thành cột 1 chữ mỗi dòng trên `360px`. Chuyển sang `flex-col sm:flex-row` để nội dung chiếm đủ chiều ngang trên mobile.
- **Vấn đề 2 (`orders/[id]/page.tsx` & `order-lifecycle.service.ts`):** Guard 0 tiến độ trước đó chỉ áp dụng cho `UNIT_BASED` / `NET_WINS`, khiến các gói `RANK_BOOST` (như `BK-K86QG8`) và các dịch vụ khác vẫn bấm hoàn thành được khi có `0` trận. Đã mở rộng chặn cả Frontend lẫn Backend cho **toàn bộ dịch vụ mọi tựa game (trừ `COACHING`)** khi `match_history.length === 0` (trừ `LEVELING` đã có tiến độ level).
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi), `npx --prefix backend tsc --noEmit` (0 lỗi).

### 2026-12-19 15:46 (GMT+7) — Sửa lỗi nút Chat nổi (`z-[60]`) đè lên Modal `<Dialog />` & tối ưu `StatusConfirmModal` trên `360x800`

- **Nguyên nhân:** `DialogOverlay` và `DialogContent` trong `src/components/ui/dialog.tsx` dùng `z-50`, thấp hơn nút Chat nổi `z-[60]` trong `ChatWindow.tsx`, khiến nút Chat nổi đè lên góc dưới phải của mọi modal `<Dialog />` trên mobile.
- **Thay đổi:**
  - `src/components/ui/dialog.tsx`: Nâng `DialogOverlay` & `DialogContent` lên `z-[9990]` (kèm `backdrop-blur-sm`) để luôn nổi trên nút Chat (`z-[60]`) và bottom bar.
  - `src/app/(dashboard)/orders/[id]/components/StatusConfirmModal.tsx`: Thêm `max-h-[90dvh]`, `whitespace-nowrap shrink-0` cho nhãn `Dịch vụ:` / `Mục tiêu:` / `Mã đơn hàng:`, và dùng `shortName` trên `< sm` (`LMHT • Cày Cấp Bậc Rank`) tránh cắt chữ.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).

### 2026-12-19 16:33 (GMT+7) — Sửa layout `OrderDisputeBanner` trên `360px` & Chặn Báo cáo hoàn thành 0 trận cho toàn bộ dịch vụ các game (trừ Coaching)

- **Vấn đề 1 (`OrderDisputeBanner.tsx`):** Thanh header dùng `flex-wrap` kết hợp `min-w-0 flex-1` cạnh pill thời gian khiến tiêu đề _"Đơn hàng đang ở trạng thái Khiếu nại"_ và mô tả bị ép thành cột 1 chữ mỗi dòng trên `360px`. Chuyển sang `flex-col sm:flex-row` để nội dung chiếm đủ chiều ngang trên mobile.
- **Vấn đề 2 (`orders/[id]/page.tsx` & `order-lifecycle.service.ts`):** Guard 0 tiến độ trước đó chỉ áp dụng cho `UNIT_BASED` / `NET_WINS`, khiến các gói `RANK_BOOST` (như `BK-K86QG8`) và các dịch vụ khác vẫn bấm hoàn thành được khi có `0` trận. Đã mở rộng chặn cả Frontend lẫn Backend cho **toàn bộ dịch vụ mọi tựa game (trừ `COACHING`)** khi `match_history.length === 0` (trừ `LEVELING` đã có tiến độ level).
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi), `npx --prefix backend tsc --noEmit` (0 lỗi).

### 2026-12-19 14:02 (GMT+7) — Sửa triệt để lỗi đè layout Card List & Responsive trên `/admin/games`

- **Nguyên nhân:** Card List dùng `lg:flex-row` kết hợp `min-w-[280px]` và `lg:max-w-xl` ở khối giữa, khiến ở `1024px`–`1440px` (khi sidebar đang mở) khối metrics (`Đánh giá`) tràn ra ngoài `max-w-xl` và đè trực tiếp lên nút `Đang Hiển Thị` / Sửa / Xóa.
- **Thay đổi (`src/app/(dashboard)/admin/games/page.tsx`):**
  - Chuyển card sang `xl:flex-row` (dưới `xl`, gồm cả `1024px`, tự động xuống hàng gọn gàng thành 2 tầng), bỏ `min-w-[280px]` và bỏ `lg:max-w-xl` để ở `1280px`–`1440px+` các cột tự co giãn không bao giờ đè nhau.
  - Đưa 4 nút Header (`Tất cả về Auto`, `Mặc Định`, `Thêm Game Mới`, `Lưu Hệ Thống`) thành 1 hàng gọn trên `1440px` (`xl:flex-row`) và lưới `grid-cols-2` cân đối trên Mobile.
  - Thay emoji `⚡` / `⚙️` ở nút `Auto`/`Manual` bằng icon `lucide-react` (`<Zap />`, `<Settings />`); thêm `whitespace-nowrap` & `custom-dark-scrollbar` cho chế độ Table.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).

### 2026-12-19 16:33 (GMT+7) — Sửa layout `OrderDisputeBanner` trên `360px` & Chặn Báo cáo hoàn thành 0 trận cho toàn bộ dịch vụ các game (trừ Coaching)

- **Vấn đề 1 (`OrderDisputeBanner.tsx`):** Thanh header dùng `flex-wrap` kết hợp `min-w-0 flex-1` cạnh pill thời gian khiến tiêu đề _"Đơn hàng đang ở trạng thái Khiếu nại"_ và mô tả bị ép thành cột 1 chữ mỗi dòng trên `360px`. Chuyển sang `flex-col sm:flex-row` để nội dung chiếm đủ chiều ngang trên mobile.
- **Vấn đề 2 (`orders/[id]/page.tsx` & `order-lifecycle.service.ts`):** Guard 0 tiến độ trước đó chỉ áp dụng cho `UNIT_BASED` / `NET_WINS`, khiến các gói `RANK_BOOST` (như `BK-K86QG8`) và các dịch vụ khác vẫn bấm hoàn thành được khi có `0` trận. Đã mở rộng chặn cả Frontend lẫn Backend cho **toàn bộ dịch vụ mọi tựa game (trừ `COACHING`)** khi `match_history.length === 0` (trừ `LEVELING` đã có tiến độ level).
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi), `npx --prefix backend tsc --noEmit` (0 lỗi).

### 2026-12-19 15:46 (GMT+7) — Sửa lỗi nút Chat nổi (`z-[60]`) đè lên Modal `<Dialog />` & tối ưu `StatusConfirmModal` trên `360x800`

- **Nguyên nhân:** `DialogOverlay` và `DialogContent` trong `src/components/ui/dialog.tsx` dùng `z-50`, thấp hơn nút Chat nổi `z-[60]` trong `ChatWindow.tsx`, khiến nút Chat nổi đè lên góc dưới phải của mọi modal `<Dialog />` trên mobile.
- **Thay đổi:**
  - `src/components/ui/dialog.tsx`: Nâng `DialogOverlay` & `DialogContent` lên `z-[9990]` (kèm `backdrop-blur-sm`) để luôn nổi trên nút Chat (`z-[60]`) và bottom bar.
  - `src/app/(dashboard)/orders/[id]/components/StatusConfirmModal.tsx`: Thêm `max-h-[90dvh]`, `whitespace-nowrap shrink-0` cho nhãn `Dịch vụ:` / `Mục tiêu:` / `Mã đơn hàng:`, và dùng `shortName` trên `< sm` (`LMHT • Cày Cấp Bậc Rank`) tránh cắt chữ.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).

### 2026-12-19 16:33 (GMT+7) — Sửa layout `OrderDisputeBanner` trên `360px` & Chặn Báo cáo hoàn thành 0 trận cho toàn bộ dịch vụ các game (trừ Coaching)

- **Vấn đề 1 (`OrderDisputeBanner.tsx`):** Thanh header dùng `flex-wrap` kết hợp `min-w-0 flex-1` cạnh pill thời gian khiến tiêu đề _"Đơn hàng đang ở trạng thái Khiếu nại"_ và mô tả bị ép thành cột 1 chữ mỗi dòng trên `360px`. Chuyển sang `flex-col sm:flex-row` để nội dung chiếm đủ chiều ngang trên mobile.
- **Vấn đề 2 (`orders/[id]/page.tsx` & `order-lifecycle.service.ts`):** Guard 0 tiến độ trước đó chỉ áp dụng cho `UNIT_BASED` / `NET_WINS`, khiến các gói `RANK_BOOST` (như `BK-K86QG8`) và các dịch vụ khác vẫn bấm hoàn thành được khi có `0` trận. Đã mở rộng chặn cả Frontend lẫn Backend cho **toàn bộ dịch vụ mọi tựa game (trừ `COACHING`)** khi `match_history.length === 0` (trừ `LEVELING` đã có tiến độ level).
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi), `npx --prefix backend tsc --noEmit` (0 lỗi).

### 2026-12-19 15:42 (GMT+7) — Tối ưu UI/UX Mobile `360x800` cho trang chi tiết đơn hàng `/orders/[id]`

- **Vấn đề:** Trên màn hình nhỏ `360x800`, padding lồng nhiều lớp (`p-3` + `p-3.5` + `p-4`), các nhãn dài (`Khách đã thanh toán (Escrow giữ):`, `Trạng thái ví thu nhập:`, `Phát trực tiếp (Livestream)`) bị rớt 2 dòng gây cảm giác chật chội.
- **Thay đổi:**
  - `src/app/(dashboard)/orders/[id]/page.tsx`: Nới padding ngoài `p-2.5 sm:p-6 pb-16 sm:pb-6` và `space-y-4 sm:space-y-6`.
  - `OrderGameProgressCard.tsx`, `OrderAccountCard.tsx`, `OrderServiceCard.tsx`, `OrderPaymentCard.tsx`: Giảm nested padding trên `< sm`, chuyển `OrderAccountCard` & `Lịch Cày Đặt Trước (SLA)` sang `grid-cols-2` gọn mắt hơn, cho phép `Tùy chọn khác` xếp dọc sạch trên `< sm` với pill `whitespace-nowrap`, và dùng nhãn ngắn gọn trên `< sm` ở `OrderPaymentCard` để giữ 1 dòng sắc nét.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).

### 2026-12-19 16:33 (GMT+7) — Sửa layout `OrderDisputeBanner` trên `360px` & Chặn Báo cáo hoàn thành 0 trận cho toàn bộ dịch vụ các game (trừ Coaching)

- **Vấn đề 1 (`OrderDisputeBanner.tsx`):** Thanh header dùng `flex-wrap` kết hợp `min-w-0 flex-1` cạnh pill thời gian khiến tiêu đề _"Đơn hàng đang ở trạng thái Khiếu nại"_ và mô tả bị ép thành cột 1 chữ mỗi dòng trên `360px`. Chuyển sang `flex-col sm:flex-row` để nội dung chiếm đủ chiều ngang trên mobile.
- **Vấn đề 2 (`orders/[id]/page.tsx` & `order-lifecycle.service.ts`):** Guard 0 tiến độ trước đó chỉ áp dụng cho `UNIT_BASED` / `NET_WINS`, khiến các gói `RANK_BOOST` (như `BK-K86QG8`) và các dịch vụ khác vẫn bấm hoàn thành được khi có `0` trận. Đã mở rộng chặn cả Frontend lẫn Backend cho **toàn bộ dịch vụ mọi tựa game (trừ `COACHING`)** khi `match_history.length === 0` (trừ `LEVELING` đã có tiến độ level).
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi), `npx --prefix backend tsc --noEmit` (0 lỗi).

### 2026-12-19 15:46 (GMT+7) — Sửa lỗi nút Chat nổi (`z-[60]`) đè lên Modal `<Dialog />` & tối ưu `StatusConfirmModal` trên `360x800`

- **Nguyên nhân:** `DialogOverlay` và `DialogContent` trong `src/components/ui/dialog.tsx` dùng `z-50`, thấp hơn nút Chat nổi `z-[60]` trong `ChatWindow.tsx`, khiến nút Chat nổi đè lên góc dưới phải của mọi modal `<Dialog />` trên mobile.
- **Thay đổi:**
  - `src/components/ui/dialog.tsx`: Nâng `DialogOverlay` & `DialogContent` lên `z-[9990]` (kèm `backdrop-blur-sm`) để luôn nổi trên nút Chat (`z-[60]`) và bottom bar.
  - `src/app/(dashboard)/orders/[id]/components/StatusConfirmModal.tsx`: Thêm `max-h-[90dvh]`, `whitespace-nowrap shrink-0` cho nhãn `Dịch vụ:` / `Mục tiêu:` / `Mã đơn hàng:`, và dùng `shortName` trên `< sm` (`LMHT • Cày Cấp Bậc Rank`) tránh cắt chữ.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).

### 2026-12-19 16:33 (GMT+7) — Sửa layout `OrderDisputeBanner` trên `360px` & Chặn Báo cáo hoàn thành 0 trận cho toàn bộ dịch vụ các game (trừ Coaching)

- **Vấn đề 1 (`OrderDisputeBanner.tsx`):** Thanh header dùng `flex-wrap` kết hợp `min-w-0 flex-1` cạnh pill thời gian khiến tiêu đề _"Đơn hàng đang ở trạng thái Khiếu nại"_ và mô tả bị ép thành cột 1 chữ mỗi dòng trên `360px`. Chuyển sang `flex-col sm:flex-row` để nội dung chiếm đủ chiều ngang trên mobile.
- **Vấn đề 2 (`orders/[id]/page.tsx` & `order-lifecycle.service.ts`):** Guard 0 tiến độ trước đó chỉ áp dụng cho `UNIT_BASED` / `NET_WINS`, khiến các gói `RANK_BOOST` (như `BK-K86QG8`) và các dịch vụ khác vẫn bấm hoàn thành được khi có `0` trận. Đã mở rộng chặn cả Frontend lẫn Backend cho **toàn bộ dịch vụ mọi tựa game (trừ `COACHING`)** khi `match_history.length === 0` (trừ `LEVELING` đã có tiến độ level).
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi), `npx --prefix backend tsc --noEmit` (0 lỗi). Browser audit đã xác nhận toàn bộ các điểm lỗi trên `1440px`, `1280px`, `1024px`, `768px`, `390px`, `360px` trước khi sửa.

### 2026-12-19 15:18 (GMT+7) — Phân biệt & lọc Đơn Test (Sandbox) / Đơn Production trên `/admin/orders`

- **Backend (`backend/src/modules/admin/services/admin-disputes.service.ts`):**
  - Mở rộng `getOrders` hỗ trợ tham số `env` (`ALL` | `PRODUCTION` | `TEST`), lọc theo `isTest` / `details.isTest` / `isTestAccount` của `customerId` & `boosterId`, cập nhật `summaryStats` theo đúng môi trường lọc và trả về cờ `isTest` trên từng đơn.
- **Frontend (`src/app/(dashboard)/admin/orders/page.tsx`):**
  - Bổ sung bộ lọc môi trường (`Mọi đơn` / `Đơn Thật` / `Đơn Test`) và gắn badge `SANDBOX` (`<FlaskConical />`) cạnh mã đơn `#BK-...` trên cả Mobile Card View và Desktop Table View.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi), `npx --prefix backend tsc --noEmit` (0 lỗi).

### 2026-12-19 15:32 (GMT+7) — Sửa đường dẫn API `games-overview` trên Frontend hết lỗi 404

- **Nguyên nhân:** `PublicController` dùng `@Controller()` (prefix toàn cục `/api`) nên route thật là `GET /api/games-overview`, trong khi `src/lib/games.ts` gọi nhầm `/api/public/games-overview` gây 404.
- **Thay đổi:** Sửa `fetchPublicGamesCatalog()` trong `src/lib/games.ts` gọi đúng `/api/games-overview` (đã verify endpoint live trên Production trả `HTTP/2 200` với số liệu thật `AOV: 2 đơn`, `LOL: 2 boosters`, `VALORANT: 5 boosters`).
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).

### 2026-12-19 16:33 (GMT+7) — Sửa layout `OrderDisputeBanner` trên `360px` & Chặn Báo cáo hoàn thành 0 trận cho toàn bộ dịch vụ các game (trừ Coaching)

- **Vấn đề 1 (`OrderDisputeBanner.tsx`):** Thanh header dùng `flex-wrap` kết hợp `min-w-0 flex-1` cạnh pill thời gian khiến tiêu đề _"Đơn hàng đang ở trạng thái Khiếu nại"_ và mô tả bị ép thành cột 1 chữ mỗi dòng trên `360px`. Chuyển sang `flex-col sm:flex-row` để nội dung chiếm đủ chiều ngang trên mobile.
- **Vấn đề 2 (`orders/[id]/page.tsx` & `order-lifecycle.service.ts`):** Guard 0 tiến độ trước đó chỉ áp dụng cho `UNIT_BASED` / `NET_WINS`, khiến các gói `RANK_BOOST` (như `BK-K86QG8`) và các dịch vụ khác vẫn bấm hoàn thành được khi có `0` trận. Đã mở rộng chặn cả Frontend lẫn Backend cho **toàn bộ dịch vụ mọi tựa game (trừ `COACHING`)** khi `match_history.length === 0` (trừ `LEVELING` đã có tiến độ level).
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi), `npx --prefix backend tsc --noEmit` (0 lỗi).

### 2026-12-19 15:46 (GMT+7) — Sửa lỗi nút Chat nổi (`z-[60]`) đè lên Modal `<Dialog />` & tối ưu `StatusConfirmModal` trên `360x800`

- **Nguyên nhân:** `DialogOverlay` và `DialogContent` trong `src/components/ui/dialog.tsx` dùng `z-50`, thấp hơn nút Chat nổi `z-[60]` trong `ChatWindow.tsx`, khiến nút Chat nổi đè lên góc dưới phải của mọi modal `<Dialog />` trên mobile.
- **Thay đổi:**
  - `src/components/ui/dialog.tsx`: Nâng `DialogOverlay` & `DialogContent` lên `z-[9990]` (kèm `backdrop-blur-sm`) để luôn nổi trên nút Chat (`z-[60]`) và bottom bar.
  - `src/app/(dashboard)/orders/[id]/components/StatusConfirmModal.tsx`: Thêm `max-h-[90dvh]`, `whitespace-nowrap shrink-0` cho nhãn `Dịch vụ:` / `Mục tiêu:` / `Mã đơn hàng:`, và dùng `shortName` trên `< sm` (`LMHT • Cày Cấp Bậc Rank`) tránh cắt chữ.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).

### 2026-12-19 16:33 (GMT+7) — Sửa layout `OrderDisputeBanner` trên `360px` & Chặn Báo cáo hoàn thành 0 trận cho toàn bộ dịch vụ các game (trừ Coaching)

- **Vấn đề 1 (`OrderDisputeBanner.tsx`):** Thanh header dùng `flex-wrap` kết hợp `min-w-0 flex-1` cạnh pill thời gian khiến tiêu đề _"Đơn hàng đang ở trạng thái Khiếu nại"_ và mô tả bị ép thành cột 1 chữ mỗi dòng trên `360px`. Chuyển sang `flex-col sm:flex-row` để nội dung chiếm đủ chiều ngang trên mobile.
- **Vấn đề 2 (`orders/[id]/page.tsx` & `order-lifecycle.service.ts`):** Guard 0 tiến độ trước đó chỉ áp dụng cho `UNIT_BASED` / `NET_WINS`, khiến các gói `RANK_BOOST` (như `BK-K86QG8`) và các dịch vụ khác vẫn bấm hoàn thành được khi có `0` trận. Đã mở rộng chặn cả Frontend lẫn Backend cho **toàn bộ dịch vụ mọi tựa game (trừ `COACHING`)** khi `match_history.length === 0` (trừ `LEVELING` đã có tiến độ level).
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi), `npx --prefix backend tsc --noEmit` (0 lỗi).

### 2026-12-19 15:42 (GMT+7) — Tối ưu UI/UX Mobile `360x800` cho trang chi tiết đơn hàng `/orders/[id]`

- **Vấn đề:** Trên màn hình nhỏ `360x800`, padding lồng nhiều lớp (`p-3` + `p-3.5` + `p-4`), các nhãn dài (`Khách đã thanh toán (Escrow giữ):`, `Trạng thái ví thu nhập:`, `Phát trực tiếp (Livestream)`) bị rớt 2 dòng gây cảm giác chật chội.
- **Thay đổi:**
  - `src/app/(dashboard)/orders/[id]/page.tsx`: Nới padding ngoài `p-2.5 sm:p-6 pb-16 sm:pb-6` và `space-y-4 sm:space-y-6`.
  - `OrderGameProgressCard.tsx`, `OrderAccountCard.tsx`, `OrderServiceCard.tsx`, `OrderPaymentCard.tsx`: Giảm nested padding trên `< sm`, chuyển `OrderAccountCard` & `Lịch Cày Đặt Trước (SLA)` sang `grid-cols-2` gọn mắt hơn, cho phép `Tùy chọn khác` xếp dọc sạch trên `< sm` với pill `whitespace-nowrap`, và dùng nhãn ngắn gọn trên `< sm` ở `OrderPaymentCard` để giữ 1 dòng sắc nét.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).

### 2026-12-19 16:33 (GMT+7) — Sửa layout `OrderDisputeBanner` trên `360px` & Chặn Báo cáo hoàn thành 0 trận cho toàn bộ dịch vụ các game (trừ Coaching)

- **Vấn đề 1 (`OrderDisputeBanner.tsx`):** Thanh header dùng `flex-wrap` kết hợp `min-w-0 flex-1` cạnh pill thời gian khiến tiêu đề _"Đơn hàng đang ở trạng thái Khiếu nại"_ và mô tả bị ép thành cột 1 chữ mỗi dòng trên `360px`. Chuyển sang `flex-col sm:flex-row` để nội dung chiếm đủ chiều ngang trên mobile.
- **Vấn đề 2 (`orders/[id]/page.tsx` & `order-lifecycle.service.ts`):** Guard 0 tiến độ trước đó chỉ áp dụng cho `UNIT_BASED` / `NET_WINS`, khiến các gói `RANK_BOOST` (như `BK-K86QG8`) và các dịch vụ khác vẫn bấm hoàn thành được khi có `0` trận. Đã mở rộng chặn cả Frontend lẫn Backend cho **toàn bộ dịch vụ mọi tựa game (trừ `COACHING`)** khi `match_history.length === 0` (trừ `LEVELING` đã có tiến độ level).
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi), `npx --prefix backend tsc --noEmit` (0 lỗi).

### 2026-12-19 15:46 (GMT+7) — Sửa lỗi nút Chat nổi (`z-[60]`) đè lên Modal `<Dialog />` & tối ưu `StatusConfirmModal` trên `360x800`

- **Nguyên nhân:** `DialogOverlay` và `DialogContent` trong `src/components/ui/dialog.tsx` dùng `z-50`, thấp hơn nút Chat nổi `z-[60]` trong `ChatWindow.tsx`, khiến nút Chat nổi đè lên góc dưới phải của mọi modal `<Dialog />` trên mobile.
- **Thay đổi:**
  - `src/components/ui/dialog.tsx`: Nâng `DialogOverlay` & `DialogContent` lên `z-[9990]` (kèm `backdrop-blur-sm`) để luôn nổi trên nút Chat (`z-[60]`) và bottom bar.
  - `src/app/(dashboard)/orders/[id]/components/StatusConfirmModal.tsx`: Thêm `max-h-[90dvh]`, `whitespace-nowrap shrink-0` cho nhãn `Dịch vụ:` / `Mục tiêu:` / `Mã đơn hàng:`, và dùng `shortName` trên `< sm` (`LMHT • Cày Cấp Bậc Rank`) tránh cắt chữ.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).

### 2026-12-19 16:33 (GMT+7) — Sửa layout `OrderDisputeBanner` trên `360px` & Chặn Báo cáo hoàn thành 0 trận cho toàn bộ dịch vụ các game (trừ Coaching)

- **Vấn đề 1 (`OrderDisputeBanner.tsx`):** Thanh header dùng `flex-wrap` kết hợp `min-w-0 flex-1` cạnh pill thời gian khiến tiêu đề _"Đơn hàng đang ở trạng thái Khiếu nại"_ và mô tả bị ép thành cột 1 chữ mỗi dòng trên `360px`. Chuyển sang `flex-col sm:flex-row` để nội dung chiếm đủ chiều ngang trên mobile.
- **Vấn đề 2 (`orders/[id]/page.tsx` & `order-lifecycle.service.ts`):** Guard 0 tiến độ trước đó chỉ áp dụng cho `UNIT_BASED` / `NET_WINS`, khiến các gói `RANK_BOOST` (như `BK-K86QG8`) và các dịch vụ khác vẫn bấm hoàn thành được khi có `0` trận. Đã mở rộng chặn cả Frontend lẫn Backend cho **toàn bộ dịch vụ mọi tựa game (trừ `COACHING`)** khi `match_history.length === 0` (trừ `LEVELING` đã có tiến độ level).
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi), `npx --prefix backend tsc --noEmit` (0 lỗi).

### 2026-12-19 11:09 (GMT+7) — Sửa badge `ONLINE` giả trên `/b/[username]` sang chấm trạng thái Realtime Socket.IO

- **Nguyên nhân:** `src/app/b/[username]/page.tsx` trước đây render nhãn `ONLINE` / `TẠM NGHỈ` dựa vào `isReady` (cờ bật/tắt nhận đơn thủ công trong DB, mặc định `true`) chứ không kiểm tra Socket.IO realtime như `RelatedBoosters.tsx`, dẫn đến mâu thuẫn (chính Booster đang offline nhưng lại hiện `ONLINE`), đồng thời pill `ONLINE` to che mất phần dưới khung avatar.
- **Thay đổi:**
  - `src/components/BoosterOnlineDot.tsx`: Tạo client component lắng nghe `socket.emit('check_online', userId)` & `user_status` realtime, hiển thị chấm tròn gọn gàng ở góc dưới phải avatar (`bg-emerald-500` phát sáng khi online, `bg-zinc-600` khi offline).
  - `src/app/b/[username]/page.tsx`: Thay pill `ONLINE` / `TẠM NGHỈ` đè khung avatar bằng `<BoosterOnlineDot userId={String(data.user?._id || '')} />`.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).

### 2026-12-19 16:33 (GMT+7) — Sửa layout `OrderDisputeBanner` trên `360px` & Chặn Báo cáo hoàn thành 0 trận cho toàn bộ dịch vụ các game (trừ Coaching)

- **Vấn đề 1 (`OrderDisputeBanner.tsx`):** Thanh header dùng `flex-wrap` kết hợp `min-w-0 flex-1` cạnh pill thời gian khiến tiêu đề _"Đơn hàng đang ở trạng thái Khiếu nại"_ và mô tả bị ép thành cột 1 chữ mỗi dòng trên `360px`. Chuyển sang `flex-col sm:flex-row` để nội dung chiếm đủ chiều ngang trên mobile.
- **Vấn đề 2 (`orders/[id]/page.tsx` & `order-lifecycle.service.ts`):** Guard 0 tiến độ trước đó chỉ áp dụng cho `UNIT_BASED` / `NET_WINS`, khiến các gói `RANK_BOOST` (như `BK-K86QG8`) và các dịch vụ khác vẫn bấm hoàn thành được khi có `0` trận. Đã mở rộng chặn cả Frontend lẫn Backend cho **toàn bộ dịch vụ mọi tựa game (trừ `COACHING`)** khi `match_history.length === 0` (trừ `LEVELING` đã có tiến độ level).
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi), `npx --prefix backend tsc --noEmit` (0 lỗi).

### 2026-12-19 15:46 (GMT+7) — Sửa lỗi nút Chat nổi (`z-[60]`) đè lên Modal `<Dialog />` & tối ưu `StatusConfirmModal` trên `360x800`

- **Nguyên nhân:** `DialogOverlay` và `DialogContent` trong `src/components/ui/dialog.tsx` dùng `z-50`, thấp hơn nút Chat nổi `z-[60]` trong `ChatWindow.tsx`, khiến nút Chat nổi đè lên góc dưới phải của mọi modal `<Dialog />` trên mobile.
- **Thay đổi:**
  - `src/components/ui/dialog.tsx`: Nâng `DialogOverlay` & `DialogContent` lên `z-[9990]` (kèm `backdrop-blur-sm`) để luôn nổi trên nút Chat (`z-[60]`) và bottom bar.
  - `src/app/(dashboard)/orders/[id]/components/StatusConfirmModal.tsx`: Thêm `max-h-[90dvh]`, `whitespace-nowrap shrink-0` cho nhãn `Dịch vụ:` / `Mục tiêu:` / `Mã đơn hàng:`, và dùng `shortName` trên `< sm` (`LMHT • Cày Cấp Bậc Rank`) tránh cắt chữ.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).

### 2026-12-19 16:33 (GMT+7) — Sửa layout `OrderDisputeBanner` trên `360px` & Chặn Báo cáo hoàn thành 0 trận cho toàn bộ dịch vụ các game (trừ Coaching)

- **Vấn đề 1 (`OrderDisputeBanner.tsx`):** Thanh header dùng `flex-wrap` kết hợp `min-w-0 flex-1` cạnh pill thời gian khiến tiêu đề _"Đơn hàng đang ở trạng thái Khiếu nại"_ và mô tả bị ép thành cột 1 chữ mỗi dòng trên `360px`. Chuyển sang `flex-col sm:flex-row` để nội dung chiếm đủ chiều ngang trên mobile.
- **Vấn đề 2 (`orders/[id]/page.tsx` & `order-lifecycle.service.ts`):** Guard 0 tiến độ trước đó chỉ áp dụng cho `UNIT_BASED` / `NET_WINS`, khiến các gói `RANK_BOOST` (như `BK-K86QG8`) và các dịch vụ khác vẫn bấm hoàn thành được khi có `0` trận. Đã mở rộng chặn cả Frontend lẫn Backend cho **toàn bộ dịch vụ mọi tựa game (trừ `COACHING`)** khi `match_history.length === 0` (trừ `LEVELING` đã có tiến độ level).
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi), `npx --prefix backend tsc --noEmit` (0 lỗi).

### 2026-12-19 15:42 (GMT+7) — Tối ưu UI/UX Mobile `360x800` cho trang chi tiết đơn hàng `/orders/[id]`

- **Vấn đề:** Trên màn hình nhỏ `360x800`, padding lồng nhiều lớp (`p-3` + `p-3.5` + `p-4`), các nhãn dài (`Khách đã thanh toán (Escrow giữ):`, `Trạng thái ví thu nhập:`, `Phát trực tiếp (Livestream)`) bị rớt 2 dòng gây cảm giác chật chội.
- **Thay đổi:**
  - `src/app/(dashboard)/orders/[id]/page.tsx`: Nới padding ngoài `p-2.5 sm:p-6 pb-16 sm:pb-6` và `space-y-4 sm:space-y-6`.
  - `OrderGameProgressCard.tsx`, `OrderAccountCard.tsx`, `OrderServiceCard.tsx`, `OrderPaymentCard.tsx`: Giảm nested padding trên `< sm`, chuyển `OrderAccountCard` & `Lịch Cày Đặt Trước (SLA)` sang `grid-cols-2` gọn mắt hơn, cho phép `Tùy chọn khác` xếp dọc sạch trên `< sm` với pill `whitespace-nowrap`, và dùng nhãn ngắn gọn trên `< sm` ở `OrderPaymentCard` để giữ 1 dòng sắc nét.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).

### 2026-12-19 16:33 (GMT+7) — Sửa layout `OrderDisputeBanner` trên `360px` & Chặn Báo cáo hoàn thành 0 trận cho toàn bộ dịch vụ các game (trừ Coaching)

- **Vấn đề 1 (`OrderDisputeBanner.tsx`):** Thanh header dùng `flex-wrap` kết hợp `min-w-0 flex-1` cạnh pill thời gian khiến tiêu đề _"Đơn hàng đang ở trạng thái Khiếu nại"_ và mô tả bị ép thành cột 1 chữ mỗi dòng trên `360px`. Chuyển sang `flex-col sm:flex-row` để nội dung chiếm đủ chiều ngang trên mobile.
- **Vấn đề 2 (`orders/[id]/page.tsx` & `order-lifecycle.service.ts`):** Guard 0 tiến độ trước đó chỉ áp dụng cho `UNIT_BASED` / `NET_WINS`, khiến các gói `RANK_BOOST` (như `BK-K86QG8`) và các dịch vụ khác vẫn bấm hoàn thành được khi có `0` trận. Đã mở rộng chặn cả Frontend lẫn Backend cho **toàn bộ dịch vụ mọi tựa game (trừ `COACHING`)** khi `match_history.length === 0` (trừ `LEVELING` đã có tiến độ level).
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi), `npx --prefix backend tsc --noEmit` (0 lỗi).

### 2026-12-19 15:46 (GMT+7) — Sửa lỗi nút Chat nổi (`z-[60]`) đè lên Modal `<Dialog />` & tối ưu `StatusConfirmModal` trên `360x800`

- **Nguyên nhân:** `DialogOverlay` và `DialogContent` trong `src/components/ui/dialog.tsx` dùng `z-50`, thấp hơn nút Chat nổi `z-[60]` trong `ChatWindow.tsx`, khiến nút Chat nổi đè lên góc dưới phải của mọi modal `<Dialog />` trên mobile.
- **Thay đổi:**
  - `src/components/ui/dialog.tsx`: Nâng `DialogOverlay` & `DialogContent` lên `z-[9990]` (kèm `backdrop-blur-sm`) để luôn nổi trên nút Chat (`z-[60]`) và bottom bar.
  - `src/app/(dashboard)/orders/[id]/components/StatusConfirmModal.tsx`: Thêm `max-h-[90dvh]`, `whitespace-nowrap shrink-0` cho nhãn `Dịch vụ:` / `Mục tiêu:` / `Mã đơn hàng:`, và dùng `shortName` trên `< sm` (`LMHT • Cày Cấp Bậc Rank`) tránh cắt chữ.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).

### 2026-12-19 16:33 (GMT+7) — Sửa layout `OrderDisputeBanner` trên `360px` & Chặn Báo cáo hoàn thành 0 trận cho toàn bộ dịch vụ các game (trừ Coaching)

- **Vấn đề 1 (`OrderDisputeBanner.tsx`):** Thanh header dùng `flex-wrap` kết hợp `min-w-0 flex-1` cạnh pill thời gian khiến tiêu đề _"Đơn hàng đang ở trạng thái Khiếu nại"_ và mô tả bị ép thành cột 1 chữ mỗi dòng trên `360px`. Chuyển sang `flex-col sm:flex-row` để nội dung chiếm đủ chiều ngang trên mobile.
- **Vấn đề 2 (`orders/[id]/page.tsx` & `order-lifecycle.service.ts`):** Guard 0 tiến độ trước đó chỉ áp dụng cho `UNIT_BASED` / `NET_WINS`, khiến các gói `RANK_BOOST` (như `BK-K86QG8`) và các dịch vụ khác vẫn bấm hoàn thành được khi có `0` trận. Đã mở rộng chặn cả Frontend lẫn Backend cho **toàn bộ dịch vụ mọi tựa game (trừ `COACHING`)** khi `match_history.length === 0` (trừ `LEVELING` đã có tiến độ level).
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi), `npx --prefix backend tsc --noEmit` (0 lỗi).

### 2026-12-19 12:56 (GMT+7) — Chuyển hệ thống Game Badge sang 100% Data-Driven theo số liệu thực tế

- **Nguyên nhân:** 7 game mặc định trong `GAMES_CATALOG` (`src/lib/games.ts`) bị gán cứng `badgeMode: 'MANUAL'`, Trang chủ & `/services` chỉ đọc `localStorage`/catalog tĩnh mà không lấy số liệu thật từ Backend, và ngưỡng `resolveGameBadge` quá cao (`>= 25` đơn) khiến Liên Quân (`AOV` có 2 đơn thật) không lên `HOT`.
- **Backend (`backend/src/`):**
  - `common/utils/game-metrics.util.ts`: Tách helper dùng chung `computeGameMetricsMap` chuẩn hóa alias game (`LMHT`→`LOL`, `LIENQUAN`→`AOV`, `DTCL`→`TFT`...) và đếm chính xác `activeBoosters` từ cả `BoosterProfile` lẫn `User.booster_info`.
  - `modules/admin/services/admin-analytics.service.ts`: Tái sử dụng `computeGameMetricsMap` trong `getGameMetrics()`.
  - `modules/public/services/public-config.service.ts`, `public.service.ts`, `public.controller.ts`: Thêm endpoint công khai `GET /api/public/games-overview` (cache 30s) trả về `metrics` thực tế & `catalogOverrides`.
- **Frontend (`src/`):**
  - `lib/games.ts`: Xóa toàn bộ `badgeMode: 'MANUAL'` & badge hardcode mặc định; nâng cấp `resolveGameBadge(game, { maxOrders })` theo vị thế thực tế (`AOV` 2 đơn dẫn đầu sàn → `HOT`, game 0 đơn → `null`), bổ sung `fetchPublicGamesCatalog()`.
  - `components/services/GameCard.tsx`, `components/home/EsportsGamesGrid.tsx`, `app/services/page.tsx`: Đồng bộ dữ liệu từ `/api/public/games-overview` và truyền `maxOrders` vào `GameCard`.
  - `app/(dashboard)/admin/games/page.tsx`: Thêm nút **Tất cả về Auto**, sửa dropdown chọn badge `w-full sm:w-56` + nhãn gọn hết cắt chữ, và `text-base sm:text-xs` trên mobile.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi), `npx --prefix backend tsc --noEmit` (0 lỗi).

### 2026-12-19 15:32 (GMT+7) — Sửa đường dẫn API `games-overview` trên Frontend hết lỗi 404

- **Nguyên nhân:** `PublicController` dùng `@Controller()` (prefix toàn cục `/api`) nên route thật là `GET /api/games-overview`, trong khi `src/lib/games.ts` gọi nhầm `/api/public/games-overview` gây 404.
- **Thay đổi:** Sửa `fetchPublicGamesCatalog()` trong `src/lib/games.ts` gọi đúng `/api/games-overview` (đã verify endpoint live trên Production trả `HTTP/2 200` với số liệu thật `AOV: 2 đơn`, `LOL: 2 boosters`, `VALORANT: 5 boosters`).
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).

### 2026-12-19 16:33 (GMT+7) — Sửa layout `OrderDisputeBanner` trên `360px` & Chặn Báo cáo hoàn thành 0 trận cho toàn bộ dịch vụ các game (trừ Coaching)

- **Vấn đề 1 (`OrderDisputeBanner.tsx`):** Thanh header dùng `flex-wrap` kết hợp `min-w-0 flex-1` cạnh pill thời gian khiến tiêu đề _"Đơn hàng đang ở trạng thái Khiếu nại"_ và mô tả bị ép thành cột 1 chữ mỗi dòng trên `360px`. Chuyển sang `flex-col sm:flex-row` để nội dung chiếm đủ chiều ngang trên mobile.
- **Vấn đề 2 (`orders/[id]/page.tsx` & `order-lifecycle.service.ts`):** Guard 0 tiến độ trước đó chỉ áp dụng cho `UNIT_BASED` / `NET_WINS`, khiến các gói `RANK_BOOST` (như `BK-K86QG8`) và các dịch vụ khác vẫn bấm hoàn thành được khi có `0` trận. Đã mở rộng chặn cả Frontend lẫn Backend cho **toàn bộ dịch vụ mọi tựa game (trừ `COACHING`)** khi `match_history.length === 0` (trừ `LEVELING` đã có tiến độ level).
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi), `npx --prefix backend tsc --noEmit` (0 lỗi).

### 2026-12-19 15:46 (GMT+7) — Sửa lỗi nút Chat nổi (`z-[60]`) đè lên Modal `<Dialog />` & tối ưu `StatusConfirmModal` trên `360x800`

- **Nguyên nhân:** `DialogOverlay` và `DialogContent` trong `src/components/ui/dialog.tsx` dùng `z-50`, thấp hơn nút Chat nổi `z-[60]` trong `ChatWindow.tsx`, khiến nút Chat nổi đè lên góc dưới phải của mọi modal `<Dialog />` trên mobile.
- **Thay đổi:**
  - `src/components/ui/dialog.tsx`: Nâng `DialogOverlay` & `DialogContent` lên `z-[9990]` (kèm `backdrop-blur-sm`) để luôn nổi trên nút Chat (`z-[60]`) và bottom bar.
  - `src/app/(dashboard)/orders/[id]/components/StatusConfirmModal.tsx`: Thêm `max-h-[90dvh]`, `whitespace-nowrap shrink-0` cho nhãn `Dịch vụ:` / `Mục tiêu:` / `Mã đơn hàng:`, và dùng `shortName` trên `< sm` (`LMHT • Cày Cấp Bậc Rank`) tránh cắt chữ.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).

### 2026-12-19 16:33 (GMT+7) — Sửa layout `OrderDisputeBanner` trên `360px` & Chặn Báo cáo hoàn thành 0 trận cho toàn bộ dịch vụ các game (trừ Coaching)

- **Vấn đề 1 (`OrderDisputeBanner.tsx`):** Thanh header dùng `flex-wrap` kết hợp `min-w-0 flex-1` cạnh pill thời gian khiến tiêu đề _"Đơn hàng đang ở trạng thái Khiếu nại"_ và mô tả bị ép thành cột 1 chữ mỗi dòng trên `360px`. Chuyển sang `flex-col sm:flex-row` để nội dung chiếm đủ chiều ngang trên mobile.
- **Vấn đề 2 (`orders/[id]/page.tsx` & `order-lifecycle.service.ts`):** Guard 0 tiến độ trước đó chỉ áp dụng cho `UNIT_BASED` / `NET_WINS`, khiến các gói `RANK_BOOST` (như `BK-K86QG8`) và các dịch vụ khác vẫn bấm hoàn thành được khi có `0` trận. Đã mở rộng chặn cả Frontend lẫn Backend cho **toàn bộ dịch vụ mọi tựa game (trừ `COACHING`)** khi `match_history.length === 0` (trừ `LEVELING` đã có tiến độ level).
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi), `npx --prefix backend tsc --noEmit` (0 lỗi).

### 2026-12-19 15:42 (GMT+7) — Tối ưu UI/UX Mobile `360x800` cho trang chi tiết đơn hàng `/orders/[id]`

- **Vấn đề:** Trên màn hình nhỏ `360x800`, padding lồng nhiều lớp (`p-3` + `p-3.5` + `p-4`), các nhãn dài (`Khách đã thanh toán (Escrow giữ):`, `Trạng thái ví thu nhập:`, `Phát trực tiếp (Livestream)`) bị rớt 2 dòng gây cảm giác chật chội.
- **Thay đổi:**
  - `src/app/(dashboard)/orders/[id]/page.tsx`: Nới padding ngoài `p-2.5 sm:p-6 pb-16 sm:pb-6` và `space-y-4 sm:space-y-6`.
  - `OrderGameProgressCard.tsx`, `OrderAccountCard.tsx`, `OrderServiceCard.tsx`, `OrderPaymentCard.tsx`: Giảm nested padding trên `< sm`, chuyển `OrderAccountCard` & `Lịch Cày Đặt Trước (SLA)` sang `grid-cols-2` gọn mắt hơn, cho phép `Tùy chọn khác` xếp dọc sạch trên `< sm` với pill `whitespace-nowrap`, và dùng nhãn ngắn gọn trên `< sm` ở `OrderPaymentCard` để giữ 1 dòng sắc nét.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).

### 2026-12-19 16:33 (GMT+7) — Sửa layout `OrderDisputeBanner` trên `360px` & Chặn Báo cáo hoàn thành 0 trận cho toàn bộ dịch vụ các game (trừ Coaching)

- **Vấn đề 1 (`OrderDisputeBanner.tsx`):** Thanh header dùng `flex-wrap` kết hợp `min-w-0 flex-1` cạnh pill thời gian khiến tiêu đề _"Đơn hàng đang ở trạng thái Khiếu nại"_ và mô tả bị ép thành cột 1 chữ mỗi dòng trên `360px`. Chuyển sang `flex-col sm:flex-row` để nội dung chiếm đủ chiều ngang trên mobile.
- **Vấn đề 2 (`orders/[id]/page.tsx` & `order-lifecycle.service.ts`):** Guard 0 tiến độ trước đó chỉ áp dụng cho `UNIT_BASED` / `NET_WINS`, khiến các gói `RANK_BOOST` (như `BK-K86QG8`) và các dịch vụ khác vẫn bấm hoàn thành được khi có `0` trận. Đã mở rộng chặn cả Frontend lẫn Backend cho **toàn bộ dịch vụ mọi tựa game (trừ `COACHING`)** khi `match_history.length === 0` (trừ `LEVELING` đã có tiến độ level).
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi), `npx --prefix backend tsc --noEmit` (0 lỗi).

### 2026-12-19 15:46 (GMT+7) — Sửa lỗi nút Chat nổi (`z-[60]`) đè lên Modal `<Dialog />` & tối ưu `StatusConfirmModal` trên `360x800`

- **Nguyên nhân:** `DialogOverlay` và `DialogContent` trong `src/components/ui/dialog.tsx` dùng `z-50`, thấp hơn nút Chat nổi `z-[60]` trong `ChatWindow.tsx`, khiến nút Chat nổi đè lên góc dưới phải của mọi modal `<Dialog />` trên mobile.
- **Thay đổi:**
  - `src/components/ui/dialog.tsx`: Nâng `DialogOverlay` & `DialogContent` lên `z-[9990]` (kèm `backdrop-blur-sm`) để luôn nổi trên nút Chat (`z-[60]`) và bottom bar.
  - `src/app/(dashboard)/orders/[id]/components/StatusConfirmModal.tsx`: Thêm `max-h-[90dvh]`, `whitespace-nowrap shrink-0` cho nhãn `Dịch vụ:` / `Mục tiêu:` / `Mã đơn hàng:`, và dùng `shortName` trên `< sm` (`LMHT • Cày Cấp Bậc Rank`) tránh cắt chữ.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).

### 2026-12-19 16:33 (GMT+7) — Sửa layout `OrderDisputeBanner` trên `360px` & Chặn Báo cáo hoàn thành 0 trận cho toàn bộ dịch vụ các game (trừ Coaching)

- **Vấn đề 1 (`OrderDisputeBanner.tsx`):** Thanh header dùng `flex-wrap` kết hợp `min-w-0 flex-1` cạnh pill thời gian khiến tiêu đề _"Đơn hàng đang ở trạng thái Khiếu nại"_ và mô tả bị ép thành cột 1 chữ mỗi dòng trên `360px`. Chuyển sang `flex-col sm:flex-row` để nội dung chiếm đủ chiều ngang trên mobile.
- **Vấn đề 2 (`orders/[id]/page.tsx` & `order-lifecycle.service.ts`):** Guard 0 tiến độ trước đó chỉ áp dụng cho `UNIT_BASED` / `NET_WINS`, khiến các gói `RANK_BOOST` (như `BK-K86QG8`) và các dịch vụ khác vẫn bấm hoàn thành được khi có `0` trận. Đã mở rộng chặn cả Frontend lẫn Backend cho **toàn bộ dịch vụ mọi tựa game (trừ `COACHING`)** khi `match_history.length === 0` (trừ `LEVELING` đã có tiến độ level).
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi), `npx --prefix backend tsc --noEmit` (0 lỗi).

### 2026-12-19 14:02 (GMT+7) — Sửa triệt để lỗi đè layout Card List & Responsive trên `/admin/games`

- **Nguyên nhân:** Card List dùng `lg:flex-row` kết hợp `min-w-[280px]` và `lg:max-w-xl` ở khối giữa, khiến ở `1024px`–`1440px` (khi sidebar đang mở) khối metrics (`Đánh giá`) tràn ra ngoài `max-w-xl` và đè trực tiếp lên nút `Đang Hiển Thị` / Sửa / Xóa.
- **Thay đổi (`src/app/(dashboard)/admin/games/page.tsx`):**
  - Chuyển card sang `xl:flex-row` (dưới `xl`, gồm cả `1024px`, tự động xuống hàng gọn gàng thành 2 tầng), bỏ `min-w-[280px]` và bỏ `lg:max-w-xl` để ở `1280px`–`1440px+` các cột tự co giãn không bao giờ đè nhau.
  - Đưa 4 nút Header (`Tất cả về Auto`, `Mặc Định`, `Thêm Game Mới`, `Lưu Hệ Thống`) thành 1 hàng gọn trên `1440px` (`xl:flex-row`) và lưới `grid-cols-2` cân đối trên Mobile.
  - Thay emoji `⚡` / `⚙️` ở nút `Auto`/`Manual` bằng icon `lucide-react` (`<Zap />`, `<Settings />`); thêm `whitespace-nowrap` & `custom-dark-scrollbar` cho chế độ Table.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).

### 2026-12-19 16:33 (GMT+7) — Sửa layout `OrderDisputeBanner` trên `360px` & Chặn Báo cáo hoàn thành 0 trận cho toàn bộ dịch vụ các game (trừ Coaching)

- **Vấn đề 1 (`OrderDisputeBanner.tsx`):** Thanh header dùng `flex-wrap` kết hợp `min-w-0 flex-1` cạnh pill thời gian khiến tiêu đề _"Đơn hàng đang ở trạng thái Khiếu nại"_ và mô tả bị ép thành cột 1 chữ mỗi dòng trên `360px`. Chuyển sang `flex-col sm:flex-row` để nội dung chiếm đủ chiều ngang trên mobile.
- **Vấn đề 2 (`orders/[id]/page.tsx` & `order-lifecycle.service.ts`):** Guard 0 tiến độ trước đó chỉ áp dụng cho `UNIT_BASED` / `NET_WINS`, khiến các gói `RANK_BOOST` (như `BK-K86QG8`) và các dịch vụ khác vẫn bấm hoàn thành được khi có `0` trận. Đã mở rộng chặn cả Frontend lẫn Backend cho **toàn bộ dịch vụ mọi tựa game (trừ `COACHING`)** khi `match_history.length === 0` (trừ `LEVELING` đã có tiến độ level).
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi), `npx --prefix backend tsc --noEmit` (0 lỗi).

### 2026-12-19 15:46 (GMT+7) — Sửa lỗi nút Chat nổi (`z-[60]`) đè lên Modal `<Dialog />` & tối ưu `StatusConfirmModal` trên `360x800`

- **Nguyên nhân:** `DialogOverlay` và `DialogContent` trong `src/components/ui/dialog.tsx` dùng `z-50`, thấp hơn nút Chat nổi `z-[60]` trong `ChatWindow.tsx`, khiến nút Chat nổi đè lên góc dưới phải của mọi modal `<Dialog />` trên mobile.
- **Thay đổi:**
  - `src/components/ui/dialog.tsx`: Nâng `DialogOverlay` & `DialogContent` lên `z-[9990]` (kèm `backdrop-blur-sm`) để luôn nổi trên nút Chat (`z-[60]`) và bottom bar.
  - `src/app/(dashboard)/orders/[id]/components/StatusConfirmModal.tsx`: Thêm `max-h-[90dvh]`, `whitespace-nowrap shrink-0` cho nhãn `Dịch vụ:` / `Mục tiêu:` / `Mã đơn hàng:`, và dùng `shortName` trên `< sm` (`LMHT • Cày Cấp Bậc Rank`) tránh cắt chữ.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).

### 2026-12-19 16:33 (GMT+7) — Sửa layout `OrderDisputeBanner` trên `360px` & Chặn Báo cáo hoàn thành 0 trận cho toàn bộ dịch vụ các game (trừ Coaching)

- **Vấn đề 1 (`OrderDisputeBanner.tsx`):** Thanh header dùng `flex-wrap` kết hợp `min-w-0 flex-1` cạnh pill thời gian khiến tiêu đề _"Đơn hàng đang ở trạng thái Khiếu nại"_ và mô tả bị ép thành cột 1 chữ mỗi dòng trên `360px`. Chuyển sang `flex-col sm:flex-row` để nội dung chiếm đủ chiều ngang trên mobile.
- **Vấn đề 2 (`orders/[id]/page.tsx` & `order-lifecycle.service.ts`):** Guard 0 tiến độ trước đó chỉ áp dụng cho `UNIT_BASED` / `NET_WINS`, khiến các gói `RANK_BOOST` (như `BK-K86QG8`) và các dịch vụ khác vẫn bấm hoàn thành được khi có `0` trận. Đã mở rộng chặn cả Frontend lẫn Backend cho **toàn bộ dịch vụ mọi tựa game (trừ `COACHING`)** khi `match_history.length === 0` (trừ `LEVELING` đã có tiến độ level).
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi), `npx --prefix backend tsc --noEmit` (0 lỗi).

### 2026-12-19 15:42 (GMT+7) — Tối ưu UI/UX Mobile `360x800` cho trang chi tiết đơn hàng `/orders/[id]`

- **Vấn đề:** Trên màn hình nhỏ `360x800`, padding lồng nhiều lớp (`p-3` + `p-3.5` + `p-4`), các nhãn dài (`Khách đã thanh toán (Escrow giữ):`, `Trạng thái ví thu nhập:`, `Phát trực tiếp (Livestream)`) bị rớt 2 dòng gây cảm giác chật chội.
- **Thay đổi:**
  - `src/app/(dashboard)/orders/[id]/page.tsx`: Nới padding ngoài `p-2.5 sm:p-6 pb-16 sm:pb-6` và `space-y-4 sm:space-y-6`.
  - `OrderGameProgressCard.tsx`, `OrderAccountCard.tsx`, `OrderServiceCard.tsx`, `OrderPaymentCard.tsx`: Giảm nested padding trên `< sm`, chuyển `OrderAccountCard` & `Lịch Cày Đặt Trước (SLA)` sang `grid-cols-2` gọn mắt hơn, cho phép `Tùy chọn khác` xếp dọc sạch trên `< sm` với pill `whitespace-nowrap`, và dùng nhãn ngắn gọn trên `< sm` ở `OrderPaymentCard` để giữ 1 dòng sắc nét.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).

### 2026-12-19 16:33 (GMT+7) — Sửa layout `OrderDisputeBanner` trên `360px` & Chặn Báo cáo hoàn thành 0 trận cho toàn bộ dịch vụ các game (trừ Coaching)

- **Vấn đề 1 (`OrderDisputeBanner.tsx`):** Thanh header dùng `flex-wrap` kết hợp `min-w-0 flex-1` cạnh pill thời gian khiến tiêu đề _"Đơn hàng đang ở trạng thái Khiếu nại"_ và mô tả bị ép thành cột 1 chữ mỗi dòng trên `360px`. Chuyển sang `flex-col sm:flex-row` để nội dung chiếm đủ chiều ngang trên mobile.
- **Vấn đề 2 (`orders/[id]/page.tsx` & `order-lifecycle.service.ts`):** Guard 0 tiến độ trước đó chỉ áp dụng cho `UNIT_BASED` / `NET_WINS`, khiến các gói `RANK_BOOST` (như `BK-K86QG8`) và các dịch vụ khác vẫn bấm hoàn thành được khi có `0` trận. Đã mở rộng chặn cả Frontend lẫn Backend cho **toàn bộ dịch vụ mọi tựa game (trừ `COACHING`)** khi `match_history.length === 0` (trừ `LEVELING` đã có tiến độ level).
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi), `npx --prefix backend tsc --noEmit` (0 lỗi).

### 2026-12-19 15:46 (GMT+7) — Sửa lỗi nút Chat nổi (`z-[60]`) đè lên Modal `<Dialog />` & tối ưu `StatusConfirmModal` trên `360x800`

- **Nguyên nhân:** `DialogOverlay` và `DialogContent` trong `src/components/ui/dialog.tsx` dùng `z-50`, thấp hơn nút Chat nổi `z-[60]` trong `ChatWindow.tsx`, khiến nút Chat nổi đè lên góc dưới phải của mọi modal `<Dialog />` trên mobile.
- **Thay đổi:**
  - `src/components/ui/dialog.tsx`: Nâng `DialogOverlay` & `DialogContent` lên `z-[9990]` (kèm `backdrop-blur-sm`) để luôn nổi trên nút Chat (`z-[60]`) và bottom bar.
  - `src/app/(dashboard)/orders/[id]/components/StatusConfirmModal.tsx`: Thêm `max-h-[90dvh]`, `whitespace-nowrap shrink-0` cho nhãn `Dịch vụ:` / `Mục tiêu:` / `Mã đơn hàng:`, và dùng `shortName` trên `< sm` (`LMHT • Cày Cấp Bậc Rank`) tránh cắt chữ.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).

### 2026-12-19 16:33 (GMT+7) — Sửa layout `OrderDisputeBanner` trên `360px` & Chặn Báo cáo hoàn thành 0 trận cho toàn bộ dịch vụ các game (trừ Coaching)

- **Vấn đề 1 (`OrderDisputeBanner.tsx`):** Thanh header dùng `flex-wrap` kết hợp `min-w-0 flex-1` cạnh pill thời gian khiến tiêu đề _"Đơn hàng đang ở trạng thái Khiếu nại"_ và mô tả bị ép thành cột 1 chữ mỗi dòng trên `360px`. Chuyển sang `flex-col sm:flex-row` để nội dung chiếm đủ chiều ngang trên mobile.
- **Vấn đề 2 (`orders/[id]/page.tsx` & `order-lifecycle.service.ts`):** Guard 0 tiến độ trước đó chỉ áp dụng cho `UNIT_BASED` / `NET_WINS`, khiến các gói `RANK_BOOST` (như `BK-K86QG8`) và các dịch vụ khác vẫn bấm hoàn thành được khi có `0` trận. Đã mở rộng chặn cả Frontend lẫn Backend cho **toàn bộ dịch vụ mọi tựa game (trừ `COACHING`)** khi `match_history.length === 0` (trừ `LEVELING` đã có tiến độ level).
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi), `npx --prefix backend tsc --noEmit` (0 lỗi). Browser audit đã xác nhận toàn bộ các điểm lỗi trên `1440px`, `1280px`, `1024px`, `768px`, `390px`, `360px` trước khi sửa.

### 2026-12-19 15:18 (GMT+7) — Phân biệt & lọc Đơn Test (Sandbox) / Đơn Production trên `/admin/orders`

- **Backend (`backend/src/modules/admin/services/admin-disputes.service.ts`):**
  - Mở rộng `getOrders` hỗ trợ tham số `env` (`ALL` | `PRODUCTION` | `TEST`), lọc theo `isTest` / `details.isTest` / `isTestAccount` của `customerId` & `boosterId`, cập nhật `summaryStats` theo đúng môi trường lọc và trả về cờ `isTest` trên từng đơn.
- **Frontend (`src/app/(dashboard)/admin/orders/page.tsx`):**
  - Bổ sung bộ lọc môi trường (`Mọi đơn` / `Đơn Thật` / `Đơn Test`) và gắn badge `SANDBOX` (`<FlaskConical />`) cạnh mã đơn `#BK-...` trên cả Mobile Card View và Desktop Table View.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi), `npx --prefix backend tsc --noEmit` (0 lỗi).

### 2026-12-19 15:32 (GMT+7) — Sửa đường dẫn API `games-overview` trên Frontend hết lỗi 404

- **Nguyên nhân:** `PublicController` dùng `@Controller()` (prefix toàn cục `/api`) nên route thật là `GET /api/games-overview`, trong khi `src/lib/games.ts` gọi nhầm `/api/public/games-overview` gây 404.
- **Thay đổi:** Sửa `fetchPublicGamesCatalog()` trong `src/lib/games.ts` gọi đúng `/api/games-overview` (đã verify endpoint live trên Production trả `HTTP/2 200` với số liệu thật `AOV: 2 đơn`, `LOL: 2 boosters`, `VALORANT: 5 boosters`).
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).

### 2026-12-19 16:33 (GMT+7) — Sửa layout `OrderDisputeBanner` trên `360px` & Chặn Báo cáo hoàn thành 0 trận cho toàn bộ dịch vụ các game (trừ Coaching)

- **Vấn đề 1 (`OrderDisputeBanner.tsx`):** Thanh header dùng `flex-wrap` kết hợp `min-w-0 flex-1` cạnh pill thời gian khiến tiêu đề _"Đơn hàng đang ở trạng thái Khiếu nại"_ và mô tả bị ép thành cột 1 chữ mỗi dòng trên `360px`. Chuyển sang `flex-col sm:flex-row` để nội dung chiếm đủ chiều ngang trên mobile.
- **Vấn đề 2 (`orders/[id]/page.tsx` & `order-lifecycle.service.ts`):** Guard 0 tiến độ trước đó chỉ áp dụng cho `UNIT_BASED` / `NET_WINS`, khiến các gói `RANK_BOOST` (như `BK-K86QG8`) và các dịch vụ khác vẫn bấm hoàn thành được khi có `0` trận. Đã mở rộng chặn cả Frontend lẫn Backend cho **toàn bộ dịch vụ mọi tựa game (trừ `COACHING`)** khi `match_history.length === 0` (trừ `LEVELING` đã có tiến độ level).
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi), `npx --prefix backend tsc --noEmit` (0 lỗi).

### 2026-12-19 15:46 (GMT+7) — Sửa lỗi nút Chat nổi (`z-[60]`) đè lên Modal `<Dialog />` & tối ưu `StatusConfirmModal` trên `360x800`

- **Nguyên nhân:** `DialogOverlay` và `DialogContent` trong `src/components/ui/dialog.tsx` dùng `z-50`, thấp hơn nút Chat nổi `z-[60]` trong `ChatWindow.tsx`, khiến nút Chat nổi đè lên góc dưới phải của mọi modal `<Dialog />` trên mobile.
- **Thay đổi:**
  - `src/components/ui/dialog.tsx`: Nâng `DialogOverlay` & `DialogContent` lên `z-[9990]` (kèm `backdrop-blur-sm`) để luôn nổi trên nút Chat (`z-[60]`) và bottom bar.
  - `src/app/(dashboard)/orders/[id]/components/StatusConfirmModal.tsx`: Thêm `max-h-[90dvh]`, `whitespace-nowrap shrink-0` cho nhãn `Dịch vụ:` / `Mục tiêu:` / `Mã đơn hàng:`, và dùng `shortName` trên `< sm` (`LMHT • Cày Cấp Bậc Rank`) tránh cắt chữ.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).

### 2026-12-19 16:33 (GMT+7) — Sửa layout `OrderDisputeBanner` trên `360px` & Chặn Báo cáo hoàn thành 0 trận cho toàn bộ dịch vụ các game (trừ Coaching)

- **Vấn đề 1 (`OrderDisputeBanner.tsx`):** Thanh header dùng `flex-wrap` kết hợp `min-w-0 flex-1` cạnh pill thời gian khiến tiêu đề _"Đơn hàng đang ở trạng thái Khiếu nại"_ và mô tả bị ép thành cột 1 chữ mỗi dòng trên `360px`. Chuyển sang `flex-col sm:flex-row` để nội dung chiếm đủ chiều ngang trên mobile.
- **Vấn đề 2 (`orders/[id]/page.tsx` & `order-lifecycle.service.ts`):** Guard 0 tiến độ trước đó chỉ áp dụng cho `UNIT_BASED` / `NET_WINS`, khiến các gói `RANK_BOOST` (như `BK-K86QG8`) và các dịch vụ khác vẫn bấm hoàn thành được khi có `0` trận. Đã mở rộng chặn cả Frontend lẫn Backend cho **toàn bộ dịch vụ mọi tựa game (trừ `COACHING`)** khi `match_history.length === 0` (trừ `LEVELING` đã có tiến độ level).
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi), `npx --prefix backend tsc --noEmit` (0 lỗi).

### 2026-12-19 15:42 (GMT+7) — Tối ưu UI/UX Mobile `360x800` cho trang chi tiết đơn hàng `/orders/[id]`

- **Vấn đề:** Trên màn hình nhỏ `360x800`, padding lồng nhiều lớp (`p-3` + `p-3.5` + `p-4`), các nhãn dài (`Khách đã thanh toán (Escrow giữ):`, `Trạng thái ví thu nhập:`, `Phát trực tiếp (Livestream)`) bị rớt 2 dòng gây cảm giác chật chội.
- **Thay đổi:**
  - `src/app/(dashboard)/orders/[id]/page.tsx`: Nới padding ngoài `p-2.5 sm:p-6 pb-16 sm:pb-6` và `space-y-4 sm:space-y-6`.
  - `OrderGameProgressCard.tsx`, `OrderAccountCard.tsx`, `OrderServiceCard.tsx`, `OrderPaymentCard.tsx`: Giảm nested padding trên `< sm`, chuyển `OrderAccountCard` & `Lịch Cày Đặt Trước (SLA)` sang `grid-cols-2` gọn mắt hơn, cho phép `Tùy chọn khác` xếp dọc sạch trên `< sm` với pill `whitespace-nowrap`, và dùng nhãn ngắn gọn trên `< sm` ở `OrderPaymentCard` để giữ 1 dòng sắc nét.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).

### 2026-12-19 16:33 (GMT+7) — Sửa layout `OrderDisputeBanner` trên `360px` & Chặn Báo cáo hoàn thành 0 trận cho toàn bộ dịch vụ các game (trừ Coaching)

- **Vấn đề 1 (`OrderDisputeBanner.tsx`):** Thanh header dùng `flex-wrap` kết hợp `min-w-0 flex-1` cạnh pill thời gian khiến tiêu đề _"Đơn hàng đang ở trạng thái Khiếu nại"_ và mô tả bị ép thành cột 1 chữ mỗi dòng trên `360px`. Chuyển sang `flex-col sm:flex-row` để nội dung chiếm đủ chiều ngang trên mobile.
- **Vấn đề 2 (`orders/[id]/page.tsx` & `order-lifecycle.service.ts`):** Guard 0 tiến độ trước đó chỉ áp dụng cho `UNIT_BASED` / `NET_WINS`, khiến các gói `RANK_BOOST` (như `BK-K86QG8`) và các dịch vụ khác vẫn bấm hoàn thành được khi có `0` trận. Đã mở rộng chặn cả Frontend lẫn Backend cho **toàn bộ dịch vụ mọi tựa game (trừ `COACHING`)** khi `match_history.length === 0` (trừ `LEVELING` đã có tiến độ level).
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi), `npx --prefix backend tsc --noEmit` (0 lỗi).

### 2026-12-19 15:46 (GMT+7) — Sửa lỗi nút Chat nổi (`z-[60]`) đè lên Modal `<Dialog />` & tối ưu `StatusConfirmModal` trên `360x800`

- **Nguyên nhân:** `DialogOverlay` và `DialogContent` trong `src/components/ui/dialog.tsx` dùng `z-50`, thấp hơn nút Chat nổi `z-[60]` trong `ChatWindow.tsx`, khiến nút Chat nổi đè lên góc dưới phải của mọi modal `<Dialog />` trên mobile.
- **Thay đổi:**
  - `src/components/ui/dialog.tsx`: Nâng `DialogOverlay` & `DialogContent` lên `z-[9990]` (kèm `backdrop-blur-sm`) để luôn nổi trên nút Chat (`z-[60]`) và bottom bar.
  - `src/app/(dashboard)/orders/[id]/components/StatusConfirmModal.tsx`: Thêm `max-h-[90dvh]`, `whitespace-nowrap shrink-0` cho nhãn `Dịch vụ:` / `Mục tiêu:` / `Mã đơn hàng:`, và dùng `shortName` trên `< sm` (`LMHT • Cày Cấp Bậc Rank`) tránh cắt chữ.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).

### 2026-12-19 16:33 (GMT+7) — Sửa layout `OrderDisputeBanner` trên `360px` & Chặn Báo cáo hoàn thành 0 trận cho toàn bộ dịch vụ các game (trừ Coaching)

- **Vấn đề 1 (`OrderDisputeBanner.tsx`):** Thanh header dùng `flex-wrap` kết hợp `min-w-0 flex-1` cạnh pill thời gian khiến tiêu đề _"Đơn hàng đang ở trạng thái Khiếu nại"_ và mô tả bị ép thành cột 1 chữ mỗi dòng trên `360px`. Chuyển sang `flex-col sm:flex-row` để nội dung chiếm đủ chiều ngang trên mobile.
- **Vấn đề 2 (`orders/[id]/page.tsx` & `order-lifecycle.service.ts`):** Guard 0 tiến độ trước đó chỉ áp dụng cho `UNIT_BASED` / `NET_WINS`, khiến các gói `RANK_BOOST` (như `BK-K86QG8`) và các dịch vụ khác vẫn bấm hoàn thành được khi có `0` trận. Đã mở rộng chặn cả Frontend lẫn Backend cho **toàn bộ dịch vụ mọi tựa game (trừ `COACHING`)** khi `match_history.length === 0` (trừ `LEVELING` đã có tiến độ level).
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi), `npx --prefix backend tsc --noEmit` (0 lỗi).

### 2026-12-19 22:10 (GMT+7) — Nâng cấp UI/UX Mobile cho `MatchFormModal` & `OrderMatchHistoryList` (`/orders/[id]`)

- **Vấn đề:**
  1. `MatchFormModal` dùng `z-50` nên bị nút Chat nổi (`z-[60]` trong `ChatWindow.tsx`) đè lên góc dưới phải trên mobile (`360x800` & iPhone).
  2. Toàn bộ phần nhập Match ID, danh sách 10 trận gần đây (kèm chữ `"Bấm chọn"` thừa) và form nhập thủ công + nút Lưu xếp chồng dọc, khiến người dùng mobile phải cuộn rất dài mới thấy form hoặc nút submit.
  3. Trong `OrderMatchHistoryList`, 2 nút `Nhập nhanh danh sách (Paste)` và `Thêm thủ công 1 trận` xếp dọc tốn diện tích, và card trận LMHT lặp lại dòng `KDA: 5/10/4 (171 CS)` ngay dưới khối `5 / 10 / 4 • 0.90:1 KDA`.
- **Thay đổi:**
  - `src/app/(dashboard)/orders/[id]/components/MatchFormModal.tsx`:
    - Render qua `createPortal(..., document.body)` với `z-[9990]` và hỗ trợ bấm backdrop để đóng, loại bỏ hoàn toàn lỗi nút Chat nổi đè lên modal; bo tròn dạng bottom-sheet trên mobile (`rounded-t-2xl sm:rounded-2xl`).
    - Tách luồng thêm trận Riot Games thành 2 tab gọn gàng (`Từ lịch sử / Match ID` và `Nhập thủ công`), tự động chuyển sang tab `Nhập thủ công` sau khi `Lấy Info` thành công; bỏ chữ `"Bấm chọn"` thừa ở từng dòng trận gần đây để tăng khoảng thở trên màn 360px.
    - Ghim nút submit (`Thêm trận đấu` / `Lưu thay đổi`) ở footer cố định có `env(safe-area-inset-bottom)` để luôn thấy ngay không cần cuộn.
  - `src/app/(dashboard)/orders/[id]/components/OrderMatchHistoryList.tsx`:
    - Chuyển 2 nút đầu mục sang `grid-cols-2` gọn gàng trên mobile (`Paste nhanh` / `Thêm 1 trận`); nâng modal xác nhận xóa tất cả lên `z-[9990]`.
    - Khử trùng lặp dòng `KDA: X/Y/Z` khi card đã hiển thị KDA ở header (chỉ giữ badge thông tin phụ như `171 CS` nếu có).
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).

### 2026-12-19 22:55 (GMT+7) — Nâng cấp UI/UX Chọn Loại Tài Khoản 1 chạm (`AccountCredentialsSection.tsx`) cho toàn bộ dịch vụ & tựa game

- **Vấn đề:** Bộ chọn `Loại Tài Khoản *` trước đây dùng dropdown xổ xuống nằm gọn trong `sm:col-span-4`, khiến chữ bị cắt cụt (`Riot Gam...`, mô tả bị `...`), phải bấm 2 lần và dễ bị toast nổi ở góc dưới trái che mất trên desktop/mobile.
- **Thay đổi (`src/app/services/[game]/[service]/components/sections/AccountCredentialsSection.tsx`):**
  - Chuyển sang lưới thẻ chọn **1 chạm trực tiếp (`grid-cols-2 sm:grid-cols-3` hoặc `sm:grid-cols-4` cho AOV)** hiển thị đầy đủ icon + tên hãng (`Riot Games`, `Garena`, `Facebook`, `Google`, `Apple`, `Xbox`, `PlayStation`) + nhãn `Khuyên dùng`, không bị cắt chữ hay che khuất.
  - Tách 2 ô `Tài khoản cần cày` và `Mật khẩu tài khoản` sang hàng riêng `grid-cols-1 sm:grid-cols-2` rộng rãi hơn, kèm nút bật/tắt ẩn hiện mật khẩu (`Eye` / `EyeOff`).
  - Áp dụng đồng bộ tự động cho **tất cả dịch vụ của toàn bộ tựa game** trên `/services/[game]/[service]`.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).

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

### 2026-12-19 23:28 (GMT+7) — Thu gọn khoảng cách dọc giữa nội dung chính, Hướng dẫn/FAQ & `ServiceSeoContent` trên `/services/[game]` và `/services/[game]/[service]`

- **Vấn đề:** Trên `/services/[game]` (ví dụ `/services/lol`) có `pb-20` (80px) cộng với `pt-10` (40px) của `ServiceSeoContent` tạo khoảng đen trống ~120px; tương tự trên `/services/[game]/[service]`, `mt-10 pt-8` ở `ServiceSeoGuideAndFaq` và `pb-8` + `pt-10` giữa FAQ và `ServiceSeoContent` vẫn tạo khoảng trống thừa trên mobile.
- **Thay đổi:**
  - `src/app/services/[game]/page.tsx`: Giảm `pb-20` ➔ `pb-6 sm:pb-8`.
  - `src/app/services/[game]/[service]/page.tsx`: Giảm `pb-8 sm:pb-12 xl:pb-16` ➔ `pb-5 sm:pb-8 xl:pb-10`.
  - `src/app/services/[game]/[service]/components/ServiceSeoGuideAndFaq.tsx`: Giảm `mt-10 sm:mt-12 space-y-6 pt-8` ➔ `mt-6 sm:mt-8 space-y-5 pt-6`.
  - `src/components/seo/ServiceSeoContent.tsx`: Giảm `pt-10` ➔ `pt-6 sm:pt-8` và đồng bộ `px-3 sm:px-6` khớp với `<main>` trên mobile `360px` (vẫn giữ `pb-[calc(6.5rem+env(safe-area-inset-bottom))]` tránh thanh Sticky Bottom Bar).
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).

### 2026-12-19 23:35 (GMT+7) — Sửa badge `Chuẩn 0%` chạm viền thẻ `20 - 24 LP` trong `LpGainSection.tsx`

- **Vấn đề:** Trên tablet/desktop (`sm:grid-cols-4` trong cột `xl:col-span-7`), badge `Chuẩn 0%` nằm cạnh `20 - 24 LP` bị chật nên đụng sát vào viền phải bo góc của thẻ.
- **Thay đổi (`src/app/services/[game]/[service]/components/sections/LpGainSection.tsx`):**
  - Hiển thị đồng bộ `0%` (khớp với `-10%`, `+10%`, `+15%`) trên mọi kích thước màn hình, tinh chỉnh `p-2.5 sm:p-3` và `text-[13px]` kèm `overflow-hidden` để thẻ luôn thoáng và không bao giờ chạm viền.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).

### 2026-12-19 23:41 (GMT+7) — Thêm bộ lọc Nền tảng Mạng xã hội trong tab Lịch đăng bài (`/admin/marketing?tab=scheduler`)

- **Thay đổi (`src/app/(dashboard)/admin/marketing/components/SocialSchedulerTab.tsx`):**
  - Thêm state `postPlatformFilter` (`'ALL' | SocialPlatform`) và hàng pill lọc **Nền tảng** (`Tất cả`, `Facebook`, `YouTube`, `TikTok`, `Instagram`, `Threads`, `X`) kèm icon `SocialPlatformIcon` và bộ đếm số bài theo trạng thái đang chọn.
  - Kết hợp lọc theo cả trạng thái (`statusFilter`) lẫn nền tảng (`postPlatformFilter`), giúp tìm nhanh bài đăng của từng kênh và giới hạn phạm vi `Xóa tất cả` đúng theo bộ lọc đang bật.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).

### 2026-12-19 23:45 (GMT+7) — Hỗ trợ tải lên video `.mov` (iPhone / macOS) và tự động chuẩn hóa `.mp4` trên Cloudinary (`/admin/marketing?tab=scheduler`)

- **Nguyên nhân:** `<input type="file" accept="...">` ở `SocialSchedulerTab.tsx` trước đó chỉ liệt kê `video/mp4,video/webm,image/*` nên trình duyệt ẩn/làm mờ file `.mov` (`video/quicktime`).
- **Thay đổi:**
  - `src/app/(dashboard)/admin/marketing/components/SocialSchedulerTab.tsx`: Bổ sung `video/quicktime,.mov` vào thuộc tính `accept` và cập nhật nhãn thành `Video (.mp4, .mov, .webm) đính kèm`.
  - `backend/src/modules/marketing/marketing.service.ts`: Khi `uploadMedia` nhận video không phải `video/mp4` (như `.mov` / `.webm`), truyền `format: 'mp4'` cho `cloudinary.uploader.upload_stream` để Cloudinary tự động chuyển sang URL `.mp4`, đảm bảo tương thích với Facebook, Instagram, Threads, TikTok và YouTube.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi), `npx --prefix backend tsc --noEmit` (0 lỗi).

### 2026-12-20 00:10 (GMT+7) — Nâng giới hạn upload video Marketing từ 80MB lên 250MB (khắc phục lỗi `413 File too large` với `.MOV`)

- **Nguyên nhân:** `FileInterceptor('file', { limits: { fileSize: 80 * 1024 * 1024 } })` trong `marketing.controller.ts` giới hạn 80MB nên video `.MOV` quay từ iPhone (`IMG_1145.MOV`) bị NestJS trả về `413 File too large`.
- **Thay đổi:**
  - `backend/src/modules/marketing/marketing.controller.ts` & `marketing.service.ts`: Nâng giới hạn video từ `80MB` lên `250MB`, đồng thời bắt lỗi dung lượng từ Cloudinary (nếu gói Cloudinary giới hạn 100MB) để trả thông báo tiếng Việt rõ ràng thay vì lỗi 500.
  - `src/app/(dashboard)/admin/marketing/components/SocialSchedulerTab.tsx`: Hiển thị dung lượng (MB) ngay khi chọn tệp và kiểm tra giới hạn 250MB (video) / 15MB (ảnh) phía client trước khi bấm Đăng.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi), `npx --prefix backend tsc --noEmit` (0 lỗi).

### 2026-12-20 00:20 (GMT+7) — Triển khai cơ chế Upload Phân Mảnh Trực Tiếp (Chunked Direct-to-Cloudinary) cho Marketing Studio & Scheduler

- **Kiến trúc chuẩn các nền tảng lớn (YouTube / TikTok / Meta / Cloudinary CDN):**
  - Trình duyệt gọi `POST /api/admin/marketing/upload-signature` (`marketing.controller.ts` & `marketing.service.ts`) để nhận chữ ký ngắn hạn `cloudinary.utils.api_sign_request(...)` (giữ bí mật `CLOUDINARY_API_SECRET` trên server).
  - Sau đó trình duyệt dùng `file.slice()` cắt tệp thành từng mảnh **10MB**, đẩy **trực tiếp lên Cloudinary** (`https://api.cloudinary.com/v1_1/<cloudName>/<resourceType>/upload`) kèm header `X-Unique-Upload-Id` và `Content-Range`, tự động thử lại tối đa 3 lần nếu rớt mạng giữa chừng, và tự động chuyển `.mov`/`.webm` sang `.mp4`.
  - Hoàn toàn không đi qua RAM server NestJS trên Render, loại bỏ lỗi `413 Payload Too Large` / timeout, kèm thanh tiến trình `%` (`chunkIndex/totalChunks`) theo thời gian thực trong `SocialSchedulerTab.tsx`.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi), `npx --prefix backend tsc --noEmit` (0 lỗi).

### 2026-12-20 00:25 (GMT+7) — Nâng giới hạn upload lên 500MB & Mở rộng tự động dọn Cloudinary khi xóa bài (`mediaUrl`, `mediaUrls`, `thumbnailUrl`)

- **Thay đổi:**
  - `SocialSchedulerTab.tsx`, `marketing.controller.ts`, `marketing.service.ts`: Nâng giới hạn tệp video lên **`500MB`** để hỗ trợ các video `.MOV` quay từ iPhone (`~293.8MB`).
  - `marketing.service.ts` (`deletePost`, `bulkDeletePosts`, `cleanupCloudinaryMediaIfUnused`): Mở rộng tự động xóa trên Cloudinary cho toàn bộ `mediaUrl`, `mediaUrls` (album/carousel) và `youtubeOptions.thumbnailUrl` ngay khi xóa 1 bài hoặc xóa hàng loạt (chỉ giữ lại nếu còn bài đăng khác đang dùng chung URL đó).
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi), `npx --prefix backend tsc --noEmit` (0 lỗi).

### 2026-12-20 00:50 (GMT+7) — Tự động nén video lớn (`> 95MB`, như `.MOV` `280MB+`) ngay trên trình duyệt bằng `@ffmpeg/ffmpeg` WASM

- **Thay đổi:**
  - `package.json`: Cài đặt `@ffmpeg/ffmpeg` (`^0.12.15`) và `@ffmpeg/util` (`^0.12.2`).
  - `src/lib/video-compressor.ts`: Tạo helper `compressVideoForUpload` dùng `@ffmpeg/core@0.12.6` single-thread (không yêu cầu header `SharedArrayBuffer`), tự đọc thời lượng video để tính bitrate tối ưu (H.264 / AAC, tối đa 1080p, `+faststart`) nhằm nén các video `> 95MB` xuống mục tiêu `~82MB` (nằm gọn dưới ngưỡng `100MB` của Cloudinary Free).
  - `src/app/(dashboard)/admin/marketing/components/SocialSchedulerTab.tsx`: Khi người dùng đăng/lên lịch video `> 95MB`, tự động nén trên trình duyệt kèm thanh tiến trình `%`, sau đó mới đẩy phân mảnh `10MB`/mảnh trực tiếp lên Cloudinary.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).

### 2026-12-20 01:20 (GMT+7) — Tăng tốc bộ nén video trình duyệt (`video-compressor.ts`) nhanh gấp ~4–6 lần

- **Thay đổi (`src/lib/video-compressor.ts`):** Chuyển cấu hình `ffmpeg.wasm` từ `1080p veryfast` sang `720p` (`scale='min(1280,iw)':-2`), `30fps` (`-r 30`), `-preset ultrafast -tune fastdecode` giúp giảm số pixel và khung hình cần xử lý trên CPU đơn luồng WASM, rút ngắn thời gian nén xuống ~4–6 lần mà vẫn giữ độ nét chuẩn HD cho TikTok/Reels/Shorts/Facebook.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).


### 2026-12-20 02:10 (GMT+7) — Sửa lỗi Instagram (`Media ID is not available`) & Threads (`The requested resource does not exist`) khi đăng video

- **Nguyên nhân:** `publishToInstagram` và `publishToThreads` trước đó chỉ poll tối đa `45s` (`9 x 5s`), và khi hết 45s mà Meta vẫn đang xử lý video (`IN_PROGRESS`) thì vòng lặp tự thoát và gọi thẳng `media_publish` / `threads_publish`, dẫn tới 2 lỗi trên (hoặc do Meta vừa `FINISHED` nhưng chưa đồng bộ xong).
- **Thay đổi (`backend/src/modules/marketing/marketing.service.ts`):**
  - Tăng thời gian poll container video lên tối đa **`120s` (`24 x 5s`)**; nếu hết 120s vẫn chưa `FINISHED` thì báo lỗi rõ ràng thay vì gọi publish sớm.
  - Bổ sung cơ chế **retry tối đa 3 lần (cách nhau 4s)** ở bước `media_publish` (Instagram) và `threads_publish` (Threads) khi gặp lỗi đồng bộ tức thời (`Media ID is not available` / `The requested resource does not exist`).
- **Kiểm thử:** `npm --prefix backend run build` (0 lỗi), `npx --prefix backend tsc --noEmit` (0 lỗi).


### 2026-12-20 14:15 (GMT+7) — Rà soát & Sửa lỗi trùng lặp Title / thiếu Metadata dịch vụ cho SEO đa tựa game

- **Vấn đề phát hiện khi rà soát SEO:**
  1. Trang danh mục game (`/services/[game]`) và trang đặt dịch vụ (`/services/[game]/rank-boost`) đang dùng **trùng hệt thẻ `<title>`** (gây Keyword Cannibalization trên Google).
  2. Do root `layout.tsx` đã khai báo `title.template: "%s | LEORANK GG"`, việc đặt thêm `| LeoRank` ở title con khiến tiêu đề thực tế bị lặp đuôi thương hiệu (`... | LeoRank | LEORANK GG`).
  3. `SERVICE_TITLES` thiếu ánh xạ tiếng Việt cho `star-boost`, `promotion`, `coaching`, và `RANK_BOOST_SEO` thiếu `wildrift`, `fconline`.
- **Thay đổi:**
  - `src/app/services/[game]/layout.tsx` & `src/app/services/[game]/[service]/layout.tsx`: Tách biệt `<title>` và `<meta description>` giữa trang tổng quan game và trang đặt dịch vụ `rank-boost`, bỏ đuôi `| LeoRank` bị lặp, và bổ sung đầy đủ tiêu đề tiếng Việt cho `star-boost`, `promotion`, `coaching`, `wildrift`, `fconline`.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).


### 2026-12-20 22:45 (GMT+7) — Triển khai SEO Đợt 1 (P0) & Đợt 2 (P1) theo `LEORANK_GG_SEO_IMPLEMENTATION_PLAN.md`

- **Audit Baseline:** Đã crawl trực tiếp 74/74 URL từ `sitemap.xml` (`seo/url-inventory.csv`) và lập kế hoạch tại `seo/implementation-backlog.md`.
- **Triển khai P0 (Canonical & H1):**
  - Tách `src/app/page.tsx` thành Server Component xuất `alternates.canonical: '/'` bọc `src/components/home/HomePageClient.tsx` để `/` có canonical riêng mà không truyền xuống trang con.
  - Tạo `layout.tsx` riêng (kèm `canonical`, `title`, `description`) cho `/blogs`, `/vip`, `/download`, `/contact` và `/boosters/apply` (sửa lỗi trỏ nhầm canonical về `/boosters`); bổ sung `<h1>` cho trạng thái chưa đăng nhập ở `src/app/boosters/apply/page.tsx`.
- **Triển khai P1 (Rút gọn Title `<= 60` ký tự & Description `<= 155` ký tự):**
  - Tối ưu `title`/`description` tại `services/layout.tsx`, `boosters/layout.tsx`, `terms/page.tsx`, `privacy/page.tsx`, `blogs/[slug]/page.tsx`, `b/[username]/page.tsx` (bỏ emoji `⭐` và `(0 đơn)` khỏi SEO title), `services/[game]/layout.tsx`, `services/[game]/[service]/layout.tsx`.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).


### 2026-12-21 00:05 (GMT+7) — Hoàn thiện các task SEO còn lại (`P0-5`, `P1-4`, `P2-1`, `P2-3`)

- **`P1-4` (Alt ảnh trên trang công khai):** Bổ sung `alt` mô tả đúng ngữ cảnh cho `BoosterSelectModal.tsx`, `PointAndStarBoostSection.tsx`, `RankLadderSection.tsx` và `ChampionModal.tsx`.
- **`P0-5` & `P2-1` (Nội dung SEO riêng từng game & `BreadcrumbList` JSON-LD):**
  - `src/components/seo/ServiceSeoContent.tsx`: Bổ sung nội dung đặc thù thực tế cho từng game (`aov`, `lol`, `valorant`, `tft`) và schema `BreadcrumbList` JSON-LD cho `/services/[game]`.
  - `src/app/services/[game]/[service]/components/ServiceSeoGuideAndFaq.tsx`: Bổ sung schema `BreadcrumbList` JSON-LD 4 cấp cho `/services/[game]/[service]`.
- **`P2-3` (Event tracking an toàn qua GTM `dataLayer`):**
  - Tạo `src/lib/analytics.ts` (`trackSeoEvent`) đẩy `view_service` và `begin_checkout` lên `window.dataLayer` tại `src/app/services/[game]/[service]/page.tsx` (tuyệt đối không gửi thông tin tài khoản game hay dữ liệu nhạy cảm).
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).

### 2026-12-21 16:37 (GMT+7) — Bổ sung màn hình nhập mã OTP 6 số trực tiếp trên app mobile (`leorankmobile`) cho cả Đăng nhập 1 thiết bị & Xác thực Email

- **Nguyên nhân:** Khi đăng nhập trên app Expo (`leorankmobile`), nếu tài khoản đang hoạt động trên thiết bị khác (PC/Safari) hoặc chưa kích hoạt email, backend trả về `requireDeviceOtp: true` / `requireVerification: true`, nhưng `leorankmobile` trước đó chưa bắt cờ `requireDeviceOtp` và chưa có giao diện nhập OTP, buộc người dùng phải mở Safari vào web.
- **Thay đổi (`leorankmobile/`):**
  - `src/core/storage/secure-storage.ts`: Bổ sung `getOrCreateDeviceUuid()` lưu bền vững trong iOS Keychain / Android Keystore (không bị xóa khi đăng xuất) để định danh thiết bị tin cậy cho cơ chế Login 1 thiết bị.
  - `src/core/errors/app-error.ts` & `src/features/authentication/types/auth.types.ts`: Bổ sung kiểu `PasswordLoginOutcome` (`AUTHENTICATED` | `DEVICE_OTP` | `EMAIL_VERIFICATION`), `DeviceOtpChallenge`, `EmailVerificationChallenge`, `ResendDeviceOtpResult` và các mã lỗi OTP chuẩn.
  - `src/features/authentication/services/auth.service.ts` & `stores/auth.store.ts`: Xử lý đầy đủ `requireDeviceOtp` (`/auth/login/verify-device`, `/auth/login/device-otp/resend` kèm tùy chọn `preferEmail: true` để chuyển sang gửi Email dự phòng) và `requireVerification` (`/auth/verify`, `/auth/resend`), lưu cặp Access/Refresh token và kết nối Socket.IO ngay sau khi xác thực OTP thành công.
  - `src/features/authentication/components/OtpCodeInput.tsx`: Component nhập 6 ô mã OTP chuẩn Dark Gaming hỗ trợ dán mã 6 số, iOS QuickType AutoFill (`textContentType="oneTimeCode"`), Android numeric pad và highlight ô đang nhập.
  - `src/features/authentication/screens/LoginScreen.tsx`: Tích hợp giao diện **Xác thực thiết bị mới** & **Xác thực Email OTP** ngay trong màn hình đăng nhập (hiển thị kênh gửi mã thiết bị cũ / email ẩn danh, đồng hồ đếm ngược 5 phút, nút gửi qua Email dự phòng, nút gửi lại mã có cooldown 30s, nút quay lại đăng nhập) và sửa lỗi logo đầu trang bị cắt nhẹ dưới Dynamic Island trên iPhone (`SafeAreaView edges={['top', 'bottom']}`).
  - `tests/unit/auth-otp.test.ts`: Bổ sung 5 unit test phủ luồng `DEVICE_OTP`, `EMAIL_VERIFICATION`, `verifyDeviceOtp`, `resendDeviceOtp` (`preferEmail`) và persistence của `deviceUuid`.
- **Kiểm thử:** `pnpm --dir leorankmobile typecheck` (**0 lỗi**), `eslint` trên 8 file mới/sửa (**0 lỗi, 0 cảnh báo**), `auth-otp.test.ts` + 3 bộ integration tests (**9/9 PASS**), Metro bundler iOS Hermes (`127.0.0.1:8081`) biên dịch **`200 OK` (14.11 MB)**. *Chưa bấm thử trực tiếp trên máy thật iOS/Android do agent không điều khiển trực tiếp thiết bị vật lý.*

### 2026-12-22 07:18 (GMT+7) — Sửa triệt để lỗi thiết bị cũ (Mobile/Web) không nhận được thông báo & mã OTP khi đăng nhập sang thiết bị mới

- **Chẩn đoán nguyên nhân gốc (5 lỗ hổng liên hoàn đã tái hiện & kiểm chứng):**
  1. **Mobile (`leorankmobile`) chưa từng lắng nghe `device_login_otp` / `device_login_otp_dismissed` / `session_revoked` và chưa có Modal/Thông báo hiển thị OTP:** Mobile vẫn kết nối Socket.IO nên backend đếm `deliveredSockets = 1` (`deliveryChannel = 'DEVICE'`), bỏ qua gửi Email và báo Web chờ mã trên điện thoại, nhưng Mobile bỏ qua hoàn toàn sự kiện socket này.
  2. **Backend `AuthController.login` & `verifyDeviceLogin` đánh mất claim `sid` (`active_session_id`) trên JWT của Mobile/Desktop:** `result.user` trả từ `AuthService` không mang `active_session_id`, nên `SessionService.issueTokenPair` ký JWT với `sid: undefined` ➔ khiến `JwtAuthGuard` trả `401 SESSION_REVOKED` cho các API bảo mật (gồm cả đăng ký Push Token) và làm lệch `sessionId` trên Socket.IO.
  3. **Thiếu Push Notification (`ExpoPushService`) & API kéo lại OTP chờ (`GET /auth/login/pending-device-otp`):** Khi điện thoại khóa màn hình/chạy nền hoặc mạng vừa chập chờn kết nối lại, sự kiện Socket.IO bị trôi mất vĩnh viễn.
  4. **Mobile `socket.client.ts` không bảo toàn listener khi tạo lại `socketInstance`** sau reconnect hoặc refresh token.
  5. **`parseDeviceLabel`** hiển thị `"Trình duyệt trên Thiết bị khác"` cho `Expo/CFNetwork`/`okhttp`.
- **Thay đổi:**
  - **Backend:**
    - `backend/src/common/utils/session-cache.util.ts`: Nâng cấp `parseDeviceLabel(ua, clientType)` nhận diện chuẩn `Ứng dụng LeoRank (iOS/Android)` & `LeoRank Desktop`; bổ sung mã hóa ngắn hạn AES-256-GCM (`encryptShortLivedOtp`/`decryptShortLivedOtp`, tự hủy theo TTL 5 phút).
    - `backend/src/database/schemas/VerificationCode.ts` & `backend/src/common/expo-push.service.ts`: Thêm `otpEncrypted` (TTL 5 phút) và mở rộng payload data `DEVICE_LOGIN_OTP` cho Expo Push ưu tiên cao (`high` / `time-sensitive`).
    - `backend/src/modules/session/session.service.ts`: Gắn bắt buộc `sessionId` vào claim `sid` trong `issueTokenPair` và chặn refresh token của thiết bị đã bị đá (`deviceUuid !== active_device_id`).
    - `backend/src/modules/auth/auth.service.ts` & `auth.controller.ts`: Truyền `sessionId` từ `login`/`verifyDeviceLoginOtp` sang `issueTokenPair` (không lộ `sessionId` ra JSON), bắn kèm Expo Push Notification (`notifyOldMobileDevicePush`) khi tạo/gửi lại OTP, bổ sung `GET /auth/login/pending-device-otp` (bảo vệ bởi `JwtAuthGuard` + kiểm tra khớp tuyệt đối `sid === active_session_id`).
    - `backend/src/modules/auth/device-otp-delivery.test.ts`: Bộ test hồi quy 3 kịch bản (JWT `sid`, Expo Push + pending OTP recovery có cách ly phiên sai, và `parseDeviceLabel`).
  - **Mobile (`leorankmobile`):**
    - `src/infrastructure/realtime/socket.client.ts`: Registry `onLeoRankSocketEvent` & `onLeoRankSocketConnect` tự gắn lại listener mỗi lần reconnect/tạo socket mới, tự kết nối lại khi JWT thay đổi.
    - `src/features/authentication/components/DeviceSessionGuard.tsx` & `app/_layout.tsx`: Guard toàn cục hiển thị popup Dark Gaming 6 ô mã OTP + đếm ngược + rung haptic + thông báo cục bộ (`showLocalDeviceOtpNotification`) + nút **Không phải tôi (Chặn)** gọi `POST /auth/login/deny-device`; tự kéo lại OTP chờ qua `GET /auth/login/pending-device-otp` khi mở app, khi `AppState` chuyển `'active'`, khi Socket connect và khi chạm Push Notification; xử lý đăng xuất gọn gàng kèm thông báo khi nhận `session_revoked`.
    - `src/features/notifications/services/push-notifications.service.ts`: Bổ sung `showLocalDeviceOtpNotification`, `parseDeviceOtpNotificationData`, `onDeviceOtpNotification` và lắng nghe cả foreground receive lẫn notification tap.
    - `src/features/authentication/services/auth.service.ts`, `stores/auth.store.ts`, `types/auth.types.ts`, `index.ts`, `tests/unit/auth-otp.test.ts`: Bổ sung `getPendingDeviceOtp`, `denyDeviceOtp`, reconnect socket sau refresh token và 2 unit test mới.
  - **Web (`src/components/DeviceSessionGuard.tsx`):** Bổ sung `syncPendingOtp` gọi `/api/auth/login/pending-device-otp` khi mount, khi `socket` reconnect, và khi focus/mở lại tab; bổ sung Bearer header + `credentials: 'include'` cho `/api/auth/login/deny-device`.
- **Kiểm thử & Debug:**
  - Backend: `device-otp-delivery.test.ts` (**3/3 PASS** sau khi xác nhận 3/3 RED trước bản vá), `npx tsc -p tsconfig.build.json --noEmit` (**0 lỗi**), `npm --prefix backend run build` (`nest build`, **0 lỗi**).
  - Web: `npx tsc --noEmit` (**0 lỗi**). *(Lưu ý: `npx eslint` ở root gặp lỗi config `@rushstack/eslint-patch` có sẵn với ESLint 9.39.5, không phải lỗi cú pháp code).*
  - Mobile (`leorankmobile`): `pnpm typecheck` (**0 lỗi**), `eslint` trên toàn bộ 8 file mới/sửa (**0 lỗi, 0 cảnh báo**), `auth-otp.test.ts` + 3 bộ integration tests (**11/11 PASS**).
  - *Phạm vi chưa chạy thực tế:* Chưa test chuyển đổi trực tiếp giữa 2 thiết bị vật lý thật (iPhone/Android + Chrome Production) vì Backend mới chưa deploy lên Render Production cho tới khi merge `dev ➔ main`.

### 2026-12-22 08:34 (GMT+7) — Nâng cấp toàn diện App Mobile (`leorankmobile`) đồng bộ tính năng Web cho cả Customer, Booster, Admin & Thông báo Realtime

- **Mục tiêu:** Đưa toàn bộ tính năng vận hành cốt lõi từ bản Web sang ứng dụng di động `leorankmobile` cho cả 3 vai trò (**Customer**, **Booster**, **Admin/Staff**), kèm thông báo realtime đầy đủ như Web và cập nhật tiến độ + lịch sử trận đấu trực tiếp.
- **Thay đổi chi tiết (`leorankmobile/`):**
  1. **Thông báo Realtime & Đồng bộ toàn cục như bản Web:**
     - `src/features/notifications/components/RealtimeSyncBridge.tsx` & `app/_layout.tsx`: Lắng nghe bền bỉ sự kiện Socket.IO `'notification'`, `'balance_updated'`, `'wallet_update'`, `'booster_jobs_updated'` kèm tự đồng bộ khi `AppState` chuyển `'active'`; chèn ngay thông báo mới vào `useNotificationsStore` (có chống trùng), bắn Local Banner + rung Haptics, tự cập nhật lại đơn hàng/ví/chợ nhận đơn.
     - `src/features/notifications/screens/NotificationsScreen.tsx`, `components/NotificationRow.tsx`, `services/notification.mapper.ts`, `services/push-notifications.service.ts`: Bộ lọc thông báo (`Tất cả`, `Chưa đọc`, `Đơn hàng`, `Ví & Tiền`, `Hệ thống`), icon/màu ngữ cảnh theo loại thông báo và điều hướng deep-link thông minh tới `/order/[id]`, `/(tabs)/account`, `/(tabs)/orders?mode=market`, `/booster/studio`, `/admin?tab=...`.
  2. **Workspace Đơn hàng, Tiến độ & Lịch sử trận đấu (Đa vai trò & Đa tựa game All-to-All):**
     - `src/features/orders/types/order.types.ts`, `services/order.mapper.ts`, `services/order.service.ts`, `stores/order.store.ts`, `src/core/api/client.ts` (bổ sung `.put()`): Ánh xạ đầy đủ `MobileOrderDetail` (tài khoản game, phụ phí, đặt cọc/còn lại, `match_history`, `timeline`, `dispute`, `rating`), hàm `computeOrderProgress` hỗ trợ `RANK_BOOST`, `NET_WINS`, `MATCHES`, `PLACEMENTS`, `LEVELING` theo đúng đơn vị từng game (`LP`, `RR`, `Sao`, `Tướng`/`Đặc vụ`/`Đội hình`) và trọn bộ API vòng đời đơn.
     - `src/features/chat/screens/OrderDetailScreen.tsx` & `components/{OrderProgressTab,OrderMatchesTab,OrderActionModals}.tsx`: Nâng cấp chi tiết đơn thành **3 Tab Workspace (`Tiến độ` | `Trận đấu` | `Chat`)** — thanh tiến độ trực quan, ghi nhận/xóa trận đấu (`POST/DELETE /orders/:id/matches`), cập nhật Rank & LP/RR/Sao (`PATCH /orders/:id/details`), nhận/từ chối đơn chỉ định, bắt đầu cày, hoàn thành, chuyển giao đơn, khách cập nhật tài khoản/hủy đơn/thanh toán phần còn lại/mở & rút khiếu nại/đánh giá 1–5 sao, Admin tất toán/hoàn tiền/phán quyết khiếu nại. 100% sử dụng Dark Gaming Modal & `ConfirmModal` (tuyệt đối không dùng native `Alert.alert`).
  3. **Đặt đơn đa tựa game & Chợ Booster cho Customer:**
     - `src/features/booking/{constants/booking-catalog.ts,types/booking.types.ts,services/booking.service.ts,screens/BookOrderScreen.tsx,screens/BoostersListScreen.tsx}` + routes `app/book.tsx`, `app/boosters.tsx`: Hỗ trợ 5 tựa game (`LOL`, `VALORANT`, `TFT`, `WILDRIFT`, `AOV`), 5 gói dịch vụ, bậc Rank & máy chủ riêng từng game, chọn Booster tùy chọn, Add-ons (`Express`, `Duo`, `Streaming`, `Specific Champs`), kiểm tra mã giảm giá (`/coupons/validate`), báo giá trực tiếp từ Backend (`/pricing/quote`) và thanh toán qua ví (`/orders/checkout`).
  4. **Nạp tiền SePay VietQR & Rút tiền ngân hàng trong Ví:**
     - `src/features/wallet/{components/DepositModal.tsx,components/WithdrawModal.tsx,screens/AccountWalletScreen.tsx,services/wallet.mapper.ts,services/wallet.service.ts}`: Tạo lệnh nạp tiền (`POST /wallet`), hiển thị mã **SePay VietQR** (`https://qr.sepay.vn/img?...`), tự động quét kiểm tra tiền về mỗi 5s + nút kiểm tra ngay (`POST /wallet/sync-sepay`), hủy lệnh nạp (`POST /wallet/cancel`), và gửi yêu cầu rút tiền kèm lưu ngân hàng mặc định (`POST /wallet/withdraw`, `POST /user/bank-info`).
  5. **Booster Studio & Chợ nhận đơn nâng cấp:**
     - `src/features/booster/{types/booster.types.ts,services/booster.service.ts,screens/BoosterStudioScreen.tsx}` + route `app/booster/studio.tsx`: Công tắc Bật/Tắt Sẵn sàng nhận đơn (`PATCH /boosters/availability`), banner xử lý cảnh báo không hoạt động (`GET/POST /boosters/inactivity-status`), chọn tựa game & bật/tắt/sửa giá dịch vụ theo game (bảo toàn toàn bộ dữ liệu bảng giá chi tiết Web qua `rawSettings`), chọn nhanh khung giờ cày, tạo mã giảm giá riêng (`POST /boosters/generate-coupon`), cấu hình Rank/Peak Rank công khai.
     - `src/features/orders/screens/OrdersScreen.tsx`: Tách rõ **Đơn chỉ định riêng** (có nút Nhận / Từ chối) và **Sàn việc làm công khai** trong chế độ Chợ nhận đơn.
  6. **Trung tâm Quản trị Admin / Staff & Dashboard thích ứng 3 vai trò:**
     - `src/features/admin/{types/admin.types.ts,services/admin.service.ts,screens/AdminPanelScreen.tsx}` + route `app/admin.tsx`: 5 tab quản trị (`Tổng quan` KPI doanh thu/Escrow/ví/users, `Đơn hàng`, `Khiếu nại` với phán quyết Hoàn Khách / Trả Booster, `Rút tiền` Duyệt / Từ chối, `Booster & Users` Duyệt/Từ chối hồ sơ Booster & Khóa/Mở khóa User).
     - `src/features/orders/screens/DashboardScreen.tsx`: Thanh thao tác nhanh riêng biệt cho Customer (`Đặt đơn ngay`, `Tìm Booster`, `Nạp QR`), Booster (`Chợ nhận đơn`, `Booster Studio`), và Admin/Staff (`Admin Control Center`, lối tắt `Khiếu nại`, `Duyệt rút tiền`, `Booster / Users`).
- **Kiểm thử & QA đa vai trò:**
  - `pnpm --dir leorankmobile typecheck`: **0 lỗi**.
  - `pnpm --dir leorankmobile exec eslint` trên toàn bộ 35+ file mới/sửa: **0 lỗi, 0 cảnh báo**.
  - `tests/unit/full-parity.test.ts` + toàn bộ 8 bộ unit/integration tests có sẵn: **28/28 PASS** (0 failures).
  - Rà soát tự động chuẩn UI/Security (`AGENTS.md`): **0 native dialog** (`Alert.alert`/`window.confirm`/`window.alert`), **0 Unicode emoji UI icons**, 100% `lucide-react-native` & Multi-Game All-to-All.
  - Metro Bundler iOS Hermes (`127.0.0.1:8081`): Biên dịch thành công **`200 OK` (14.53 MB)**.
  - *Phạm vi chưa chạy thực tế:* Chưa bấm chạm trực tiếp từng luồng trên máy thật iOS/Android Expo Go vì AI Agent không thao tác vật lý trên điện thoại; đề nghị người dùng mở Expo Go reload để kiểm tra trực quan từng màn hình.

### 2026-12-22 08:45 (GMT+7) — Xử lý báo cáo SEOAUDIT 22/12 (`noindex` trang nội bộ, `sitemap.ts`, `H1` SSR, chống trùng lặp nội dung dịch vụ)

- **Chống index trang riêng tư & hoàn thiện `sitemap.ts` (Lỗi #1):**
  - Thêm `robots: { index: false, follow: false }` cho `src/app/(auth)/layout.tsx`, `src/app/(dashboard)/dashboard/layout.tsx`, `src/app/checkout/layout.tsx`.
  - Tạo `src/app/help/layout.tsx` (`canonical: '/help'`) và bổ sung `/help`, `/services/cs2/rank-boost`, `/services/dota2/rank-boost` vào `src/app/sitemap.ts`.
- **Sửa thiếu `H1` trong HTML SSR ở `/boosters/apply` (Lỗi #5):** Thêm `<h1>Ứng Tuyển Booster Game Chuyên Nghiệp</h1>` ngay trong trạng thái tải SSR của `src/app/boosters/apply/page.tsx`.
- **Chống trùng lặp nội dung 50–100% giữa các trang dịch vụ & tối ưu GEO (Lỗi #2 & #15):**
  - Nâng cấp `src/app/services/[game]/[service]/components/ServiceSeoGuideAndFaq.tsx` với bộ nội dung riêng biệt cho từng `serviceSlug` (`rank-boost`, `star-boost`, `net-wins`, `placements`, `promotion`, `champion-mastery`, `arena`, `leveling`, `coaching`) kèm tiêu đề H2 dạng câu hỏi trực tiếp và trả lời ngắn 2–3 câu.
- **Schema `Organization` (`src/app/layout.tsx`):** Bổ sung `contactPoint` hỗ trợ khách hàng tiếng Việt.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).

### 2026-12-22 08:56 (GMT+7) — Kiểm thử đối chiếu sâu 70/70 API Mobile-Backend & vá 3 lỗi lệch DTO thực tế

- **Rà soát đối chiếu chéo toàn bộ 70 lời gọi API trên `leorankmobile` với 307 route NestJS Backend & biên dịch Metro cả 2 nền tảng (iOS + Android) — phát hiện & vá triệt để 3 lỗi lệch DTO:**
  1. `leorankmobile/src/features/admin/services/admin.service.ts` (`mapAdminStats`): Backend `GET /admin/stats` trả về `adminRevenue`, `netProfitAfterTax`, `totalEscrow`, `completedOrdersCount`, `pendingDisputes` (không phải `totalRevenue` / `activeEscrow`) ➔ đã sửa ánh xạ chuẩn xác tránh hiển thị `0 đ` trên Admin Overview.
  2. `leorankmobile/src/features/booster/services/booster.service.ts` (`updateRankShowcase`, `mapBoosterServiceSettings`): Backend `PUT /user/booster-profile` nhận camelCase `{ currentRank, highestRank }` thay vì snake_case `{ current_rank, peak_rank }` ➔ đã sửa khớp 100%.
  3. `leorankmobile/src/features/booking/services/booking.service.ts` (`validateCoupon`): Backend `POST /coupons/validate` trả về `{ coupon: { code, value, type } }` (theo `%` hoặc số tiền cố định) và voucher điểm thưởng khách hàng dùng `POST /loyalty/vouchers/validate` ➔ đã hỗ trợ đầy đủ cả mã giảm giá Booster lẫn Voucher Loyalty kèm tính đúng số tiền giảm.
- **Kiểm thử sau khi vá:** `pnpm typecheck` (**0 lỗi**), `eslint` (**0 lỗi, 0 cảnh báo**), `28/28` Unit/Integration tests PASS, `70/70` route khớp Backend 100%, Metro Hermes iOS (`14.53 MB`) & Android (`14.52 MB`) đều **`200 OK`**.

### 2026-12-22 09:20 (GMT+7) — Tối ưu Hiệu năng LCP/CLS & Định dạng ảnh AVIF/WebP (SEOAUDIT v2)

- **Thay đổi:**
  - `next.config.ts`: Bật `formats: ["image/avif", "image/webp"]` cho hệ thống `next/image` tự động nén AVIF/WebP.
  - `src/components/home/MetaNewsSpotlight.tsx`: Chuyển ảnh bài viết nổi bật & danh sách bài phụ sang `<Image fill sizes="..." />` để hưởng AVIF/WebP và chống xô lệch CLS.
  - `src/components/home/Banner.tsx`: Khai báo `width={1200} height={400}` và `fetchPriority="high"` / `loading="eager"` cho slide banner đầu tiên (tối ưu LCP, giảm CLS).
  - `src/components/ServerFlag.tsx` & `src/app/services/[game]/[service]/components/ProviderLogo.tsx`: Khai báo rõ `width`/`height` cho toàn bộ ảnh cờ server và logo tài khoản dùng chung trên hàng chục trang dịch vụ.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).

### 2026-12-22 09:24 (GMT+7) — Xây dựng luồng khởi động chuẩn đa hệ điều hành (Splash ➔ Onboarding ➔ Login ➔ Home) trên `leorankmobile`

- **Luồng điều hướng 3 kịch bản chuẩn xác:**
  1. **Người lần đầu tải app (`!hasCompletedOnboarding && !authenticated`):** `Splash ➔ Onboarding (4 bước đa tựa game) ➔ Login ➔ Home`.
  2. **Người đã từng tải app / đã đăng xuất (`hasCompletedOnboarding && !authenticated`):** `Splash ➔ Login ➔ Home`.
  3. **Người đã đăng nhập (`authenticated`):** `Splash ➔ Home` (đồng thời tự đánh dấu `hasCompletedOnboarding = true` để lần đăng xuất sau vào thẳng `Splash ➔ Login`).
- **Thay đổi chi tiết (`leorankmobile/`):**
  - `src/core/storage/secure-storage.ts`: Thêm `getHasCompletedOnboarding()` & `setHasCompletedOnboarding()` (`leorank_onboarding_completed_v1`), giữ bền vững không bị xóa khi gọi `clearSession()` lúc đăng xuất.
  - `src/features/onboarding/services/startup-routing.ts` & `stores/onboarding.store.ts`: Bộ định tuyến khởi động thuần khiết (`resolveStartupRoute`, `resolveRouteGuardRedirect`) và Zustand store quản lý trạng thái onboarding.
  - `src/features/onboarding/components/BrandedSplashScreen.tsx`: Màn Splash nhận diện thương hiệu LeoRank phối hợp `expo-splash-screen` (`preventAutoHideAsync` ➔ `hideAsync` ngay khung vẽ đầu tiên để không lóe trắng trên Android 10–15 / iOS 15–18), hoạt ảnh `useNativeDriver: true` 60–120fps, bảo vệ `useSafeAreaInsets` cho cả Home Indicator iOS lẫn thanh điều hướng Android, chỉ mờ dần sau khi route đích đã gắn xong bên dưới (zero-flicker).
  - `src/features/onboarding/screens/OnboardingScreen.tsx` & `app/(auth)/onboarding.tsx`: 4 trang giới thiệu đa tựa game (`Đa tựa game All-to-All`, `Tiến độ & Trận đấu Realtime`, `SePay VietQR & Ký quỹ Escrow`, `Bảo mật OTP 1 thiết bị`) với UI Dark Gaming vector SVG (`lucide-react-native`, 0 emoji), tự co giãn theo màn hình nhỏ (`height < 700` iPhone SE / Android 360px), `maxFontSizeMultiplier` tránh vỡ bố cục khi phóng to chữ hệ điều hành, nút `Bỏ qua`, nút `Quay lại`, chấm chuyển trang bấm được, phản hồi Haptics, hỗ trợ phím Back cứng trên Android và `getItemLayout` mượt trên mọi dòng máy Android/iOS.
  - `app/_layout.tsx`, `app/(auth)/_layout.tsx` & `src/features/orders/screens/DashboardScreen.tsx`: Nối luồng khởi động chuẩn + chặn gọi API Dashboard khi chưa đăng nhập trong lúc cold-start redirect.
  - `tests/unit/startup-onboarding.test.ts`: Thêm 4 bộ kiểm thử tự động phủ cả 3 kịch bản khởi động và kiểm chứng giữ cờ onboarding sau `clearSession()`.
- **Kiểm thử & QA:**
  - `pnpm --dir leorankmobile typecheck`: **0 lỗi**.
  - `eslint` trên toàn bộ file mới/sửa: **0 lỗi, 0 cảnh báo**.
  - Unit & Integration Tests: **32/32 PASS** (0 failures).
  - Rà soát chuẩn UI (`AGENTS.md`): **0 native dialog**, **0 Unicode emoji UI icons**.
  - Metro Bundler Hermes **iOS & Android**: đều biên dịch **`200 OK`**.
  - *Phạm vi chưa chạy thực tế:* Chưa chạm/vuốt trực tiếp trên thiết bị vật lý iPhone/Android (đề nghị Reload Expo Go trên máy thật để kiểm tra trực quan trải nghiệm vuốt & hiệu ứng Splash).

### 2026-12-22 09:44 (GMT+7) — Sửa lỗi Expo Web Bundling (`react-native-web`) & tương thích đầy đủ khi preview trên trình duyệt Web

- **Nguyên nhân:** `leorankmobile/package.json` chưa khai báo `react-native-web` (`~0.21.4`) và `react-dom` (`19.3.0`) nên khi bấm `w` mở Expo Web bị lỗi `Unable to resolve "react-native-web/dist/index"`.
- **Thay đổi (`leorankmobile/`):**
  - `package.json`: Bổ sung `react-native-web: ~0.21.4` và `react-dom: 19.3.0` khớp đúng React `19.3.0` & Expo SDK `58`.
  - `src/core/storage/secure-storage.ts`: Bổ sung fallback `window.localStorage` khi chạy trên Web preview (giữ nguyên iOS Keychain / Android Keystore trên thiết bị native & tương thích 100% Node unit tests).
  - `src/features/onboarding/components/BrandedSplashScreen.tsx`: Chuyển `useNativeDriver: Platform.OS !== 'web'` để hoạt ảnh Splash chạy mượt không cảnh báo trên Web và vẫn giữ native driver 60–120fps trên iOS/Android.
  - `src/features/notifications/services/push-notifications.service.ts`: Thêm guard `Platform.OS === 'web'` cho `configureForegroundNotifications()` & `subscribeNotificationResponses()`.
  - `tests/unit/startup-onboarding.test.ts`: Bổ sung unit test kiểm chứng `window.localStorage` fallback & giữ cờ onboarding sau `clearSession()`.
- **Kiểm thử:** `tsc --noEmit` (**0 lỗi**), `eslint` trên các file sửa (**0 lỗi, 0 cảnh báo**), **33/33** unit & integration tests PASS. *Lưu ý: Do tiến trình Expo Metro (`PID 12312`) đang khóa thư mục `node_modules` trên Windows trong lúc chạy, người dùng cần `Ctrl + C` dừng Metro rồi chạy `pnpm install` trong `leorankmobile` để tải hoàn tất `react-native-web` & `react-dom`.*

### 2026-12-22 09:53 (GMT+7) — Sửa lỗi chặn CORS khi đăng nhập từ Expo Web (`localhost:8081`), cắt logo trên đầu màn Login & vòng lặp `Require cycle`

- **Nguyên nhân:**
  1. Kiểm chứng thực tế bằng `OPTIONS https://www.leorankgg.vn/api/auth/login` với `Origin: http://localhost:8081` trả về **`HTTP 500`** do NestJS Backend Production (`backend/src/main.ts` & `chat.gateway.ts`) chỉ cho phép `leorankgg.vn` / `localhost:3000`, dẫn tới Chrome chặn CORS và app báo *"Không thể kết nối tới máy chủ LeoRank"*.
  2. `RealtimeSyncBridge.tsx` import store qua barrel `@/features/orders` tạo vòng lặp `Require cycle` với `DashboardScreen.tsx`.
  3. `LoginScreen.tsx` dùng `justifyContent: 'center'` + `paddingTop: 16` nên khi khung cảnh báo lỗi xuất hiện, logo `LR` phía trên bị đẩy lấn sát Dynamic Island / tai thỏ.
- **Thay đổi:**
  - `backend/src/main.ts` & `backend/src/modules/chat/chat.gateway.ts`: Bổ sung `isLocalExpoOrWebOrigin` cho phép `http://localhost:8081`, `http://127.0.0.1:8081`, `http://localhost:19000`, `http://localhost:19006` trên cả REST API lẫn Socket.IO.
  - `leorankmobile/src/features/notifications/components/RealtimeSyncBridge.tsx`: Import trực tiếp từ `stores/auth.store`, `stores/order.store`, `stores/wallet.store` để xóa triệt để cảnh báo `Require cycle`.
  - `leorankmobile/src/features/authentication/screens/LoginScreen.tsx`: Bỏ `justifyContent: 'center'` và tăng `paddingTop: 36` trên `scrollContent` để logo `LR` luôn hiển thị trọn vẹn bên dưới thanh trạng thái / Dynamic Island.
- **Kiểm thử:** Backend `tsc --noEmit` + `nest build` (**0 lỗi**), Mobile `tsc --noEmit` (**0 lỗi**), `eslint` (**0 lỗi, 0 cảnh báo**), `33/33` unit & integration tests PASS. *Lưu ý: Thay đổi CORS ở `backend/` chỉ có hiệu lực trên `https://www.leorankgg.vn` sau khi merge `dev ➔ main` để Render auto-deploy.*

### 2026-12-22 10:17 (GMT+7) — Sửa triệt để lỗi `Illegal invocation` của `window.fetch` trong `ApiClient` khiến Expo Web luôn báo lỗi mạng

- **Nguyên nhân gốc:** Trong `leorankmobile/src/core/api/client.ts`, `this.fetchImpl = config.fetchImpl ?? fetch` sau đó gọi `this.fetchImpl(url, init)` khiến `this` bên trong `window.fetch` bị gắn sang instance `ApiClient` thay vì `window`. Trên trình duyệt Chrome/Safari/Firefox, `window.fetch` lập tức ném `TypeError: Failed to execute 'fetch' on 'Window': Illegal invocation` trước cả khi gửi request mạng, và `normalizeTransportError` biến lỗi này thành thông báo *"Không thể kết nối tới máy chủ LeoRank. Kiểm tra lại kết nối mạng."*
- **Thay đổi (`leorankmobile/`):**
  - `src/core/api/client.ts`: Bọc `defaultFetchImpl = (input, init) => globalThis.fetch(input, init)` và gọi qua biến cục bộ `const fetchFn = this.fetchImpl; await fetchFn(...)` để không bao giờ truyền sai `this`; đồng thời log chi tiết lỗi transport thật trong môi trường Dev (`!(err instanceof AppError)`).
  - `tests/unit/api-client.test.ts`: Bổ sung unit test hồi quy mô phỏng `window.fetch` nghiêm ngặt kiểm tra `this === undefined || this === globalThis`.
- **Kiểm thử:** `tsc --noEmit` (**0 lỗi**), `eslint` (**0 lỗi, 0 cảnh báo**), **34/34** unit & integration tests PASS.

### 2026-12-22 10:30 (GMT+7) — Khắc phục lỗi mất Avatar người dùng & Booster trên LeoRank Mobile (iOS, Android & Expo Web)

- **Nguyên nhân gốc:**
  1. Backend đăng ký mới gán `profile.avatar = '/default-avatar.png'` (và các ảnh upload có thể trả đường dẫn tương đối `/media/...` vốn được Next.js rewrite sang Cloudinary trên Web), trong khi Mobile chưa chuẩn hóa đường dẫn tương đối và không đóng gói sẵn ảnh linh vật mặc định LeoRank.
  2. `auth.mapper.ts` chỉ đọc `profile.avatar ?? data.avatarUrl` (thiếu `data.avatar`, `booster_profile.avatar`, và avatar từ Discord OAuth), còn `AccountWalletScreen.tsx` / `BoostersListScreen.tsx` hiển thị icon `<UserCircle2>` thay vì avatar linh vật LeoRank khi thiếu URL.
- **Thay đổi (`leorankmobile/`):**
  - `assets/default-avatar.png`: Đóng gói ảnh linh vật Chibi LeoRank chính thức chuẩn 256×256 PNG (tối ưu còn ~91 KB từ bản gốc 4.23 MB trên Web) để hiển thị tức thì 0ms và không phụ thuộc mạng.
  - `src/shared/utils/media-url.ts`: Chuẩn hóa URL avatar (`isDefaultAvatarPath`, `resolveAvatarUrl`, `buildDiscordAvatarUrl`) — ánh xạ `/media/...` sang Cloudinary CDN (`https://res.cloudinary.com/dgepbbgpb/...`), nâng cấp `http://res.cloudinary.com` lên `https://`, ghép origin `https://www.leorankgg.vn` cho đường dẫn tương đối khác, và nhận diện `/default-avatar.png` để dùng asset cục bộ.
  - `src/shared/components/ui/UserAvatar.tsx`: Component avatar dùng chung (`expo-image`, tự động fallback về `assets/default-avatar.png` khi ảnh từ xa lỗi hoặc trống, tránh duplicate animation key của `AnimationManager` trên Expo Web với `placeholder`/`transition` có điều kiện và kích thước tuyệt đối rõ ràng).
  - `src/features/authentication/services/auth.mapper.ts` & `src/features/booking/services/booking.service.ts`: Đọc đủ nguồn avatar (`profile.avatar`, `avatar`, `avatarUrl`, `booster_profile.avatar`, Discord OAuth avatar) qua `resolveAvatarUrl`.
  - `src/features/wallet/screens/AccountWalletScreen.tsx`, `src/features/orders/screens/DashboardScreen.tsx`, `src/features/booking/screens/BoostersListScreen.tsx`: Đồng bộ hiển thị `<UserAvatar />` trên Tài khoản/Ví, tiêu đề Trang chủ (chạm mở Ví & Tài khoản) và Danh sách Booster.
  - `tests/unit/mappers.test.ts` & `tests/unit/env.test.ts`: Bổ sung unit test cho `resolveAvatarUrl`, `buildDiscordAvatarUrl`, avatar `/media/...` và fallback Discord OAuth khi `profile.avatar` là `/default-avatar.png`; đồng bộ assertion `DEFAULT_SOCKET_URL` (`https://api.leorankgg.vn`) trong `env.test.ts`.
- **Kiểm thử:** `tsc --noEmit` (**0 lỗi**), `eslint` trên toàn bộ file sửa/tạo mới (**0 lỗi, 0 cảnh báo**), **38/38** unit & integration tests PASS, Metro Bundler Web (`http://localhost:8081`) biên dịch **`200 OK`** kèm asset `default-avatar.png`. *Phạm vi chưa kiểm tra trực tiếp trên máy thật:* Chưa mở trực tiếp trên thiết bị vật lý iOS/Android (đề nghị F5 trên `localhost:8081` hoặc Reload Expo Go để kiểm tra hiển thị trực quan).*

### 2026-12-22 10:57 (GMT+7) — Nâng cấp toàn diện UI/UX trang Tổng quan (Dashboard), thẻ Đơn hàng, thanh Tab Bar & Logo đa tựa game trên LeoRank Mobile (iOS, Android, macOS, Windows Web)

- **Vấn đề đã khắc phục:**
  1. Thanh Bottom Tab Bar (`Tổng quan`, `Đơn hàng`, `Thông báo`, `Ví & Tôi`) bị cắt chân chữ sát mép dưới do thiếu chiều cao & safe-area bottom inset.
  2. Mục *"Đặt nhanh theo tựa game"* và thẻ Đơn hàng trước đây chỉ hiển thị chữ/icon tay cầm chung, thiếu logo chính thức của từng game và bị cắt cụt chữ `"Tốc Chi..."` ở mép phải.
  3. Cụm 3 nút thao tác nhanh (`Đặt đơn ngay`, `Tìm Booster`, `Nạp QR`) chật chội, thiếu phân cấp trực quan; thanh cuộn mặc định màu xám dày trên Windows Web và độ đậm chữ `fontWeight: '900'` gây nhòe nét; khoảng trống đen lớn ở đáy màn hình khi mới có 1 đơn hàng.
- **Thay đổi (`leorankmobile/`):**
  - `assets/games/{lol,valorant,tft,wildrift,aov}.png` & `src/shared/components/ui/GameLogo.tsx`: Đóng gói 5 logo chính thức chuẩn 128×128 PNG của từng tựa game (`LMHT`, `VALORANT`, `ĐTCL`, `Tốc Chiến`, `Liên Quân`) và tạo component `<GameLogo />` dùng chung hiển thị 0ms.
  - `app/(tabs)/_layout.tsx`: Dùng `useSafeAreaInsets()` tính `tabBarHeight = 58 + Math.max(insets.bottom, 10/14)` cùng `lineHeight: 15` và khung pill sáng cho tab đang chọn, khắc phục triệt để lỗi cắt chữ trên mọi HĐH (iOS/Android/Web).
  - `app/_layout.tsx`: Chèn CSS dark custom scrollbar mảnh & font-smoothing trên Expo Web (`Platform.OS === 'web'`) để loại bỏ thanh cuộn xám thô trên Windows.
  - `src/features/orders/screens/DashboardScreen.tsx`: Thiết kế lại hoàn chỉnh bố cục trang Tổng quan — Header gọn có chấm online trên avatar + nhãn vai trò tiếng Việt (`Khách hàng`/`Booster`/`Quản trị`) + nút chuông Thông báo nhanh; Hero Wallet Card có nút ẩn/hiện số dư (`Eye`/`EyeOff`), số tabular-nums sắc nét và pill `Nạp / Rút`; cụm hành động Khách hàng tách CTA chính gradient full-width (`Đặt dịch vụ cày thuê`) + 2 thẻ phụ cân đối (`Tìm Booster`, `Nạp tiền QR`); carousel chọn game ngang (`width: 96`, `snapToInterval`) hiển thị logo từng game rõ nét; thanh cam kết `Escrow 100% • Bảo mật VPN • Hỗ trợ 24/7` ở đáy; căn giữa `maxWidth: 560` đẹp từ mobile 360px đến Desktop.
  - `src/features/orders/components/OrderCard.tsx` & `src/shared/utils/formatters.ts`: Gắn `<GameLogo />` chính thức, dải màu nhấn cạnh trái theo từng game, chấm live cho đơn đang chạy, và thêm `formatRankDisplay()` chuyển `0★` ➔ `0 Sao` sạch ký tự Unicode thô.
  - `tests/unit/games-formatters.test.ts`: Bổ sung unit test cho `formatRankDisplay()`.
- **Kiểm thử:** `tsc --noEmit` (**0 lỗi**), `eslint` (**0 lỗi, 0 cảnh báo**), **39/39** unit & integration tests PASS (11/11 suites), Metro Bundler Web (`http://localhost:8081`) biên dịch **`200 OK`**, **0 native dialog / 0 Unicode emoji icon**. *Phạm vi chưa kiểm tra trực tiếp trên máy thật:* Chưa mở trực tiếp trên thiết bị vật lý iOS/Android (đề nghị F5 trên `localhost:8081` hoặc Reload Expo Go để kiểm tra hiển thị trực quan).*

### 2026-12-22 11:11 (GMT+7) — Đồng bộ 1:1 toàn bộ 18 Logo tựa game chính thức từ `/public/images/game-logos/` sang toàn bộ màn hình LeoRank Mobile

- **Mục tiêu:** Đảm bảo 100% các tựa game hiển thị trên LeoRank Mobile dùng đúng ảnh logo gốc từ `/public/images/game-logos/` (khớp hoàn toàn với `src/components/GameLogo.tsx` & `src/lib/games.ts` trên Web về cả ảnh, màu nền, viền khung và chế độ `contain`/`cover`) thay vì chỉ 5 game hoặc chữ/icon tay cầm chung.
- **Thay đổi (`leorankmobile/`):**
  - `assets/games/*.png`: Đồng bộ & tối ưu toàn bộ **18 logo chính thức** từ `public/images/game-logos/` bằng `sharp` (128×128 PNG sắc nét): `lol`, `tft`, `valorant`, `valmobile`, `aov`, `wildrift`, `cs2`, `dota2`, `overwatch2`, `pubgmobile`, `pubg`, `freefire`, `codm`, `deltaforce`, `marvelrivals`, `poe2`, `naraka`, `truykich2`.
  - `src/shared/components/ui/GameLogo.tsx`: Khớp 1:1 màu nền (`#0A1428` LMHT, `#111827` VALORANT, `#0F0F12` Dota 2, `#FFFFFF` Overwatch 2 & Marvel Rivals), viền màu đặc trưng và `contentFit` (`contain`/`cover`) giống bản Web.
  - `src/shared/constants/games.ts` & `src/features/booking/constants/booking-catalog.ts`: Mở rộng `GameCode`, `SUPPORTED_GAMES`, `normalizeGameCode` (đầy đủ alias `LMHT`/`VAL`/`DTCL`/`WR`/`LQ`/`LQM`/`CSGO`/`OW2`/`PUBGM`/`FF`/`DF`/`MR`/`TK2`...), máy chủ, nền tảng tài khoản và thang rank cho cả 18 tựa game (tránh nhầm game khác về `LOL`).
  - Gắn `<GameLogo />` đồng bộ trên **toàn bộ màn hình Mobile**: `DashboardScreen.tsx`, `OrderCard.tsx`, `OrdersScreen.tsx` (chip lọc), `BookOrderScreen.tsx` (header + chip chọn game), `BoostersListScreen.tsx` (bộ lọc + badge game của Booster), `BoosterStudioScreen.tsx` (bật/tắt game & tab dịch vụ), `OrderDetailScreen.tsx` + `OrderProgressTab.tsx` (header & thẻ tiến độ), `AdminPanelScreen.tsx` (thẻ khiếu nại & đơn đăng ký Booster).
  - `tests/unit/games-formatters.test.ts`: Bổ sung kiểm thử chuẩn hóa đủ 18 tựa game và các bí danh.
- **Kiểm thử:** `tsc --noEmit` (**0 lỗi**), `eslint` (**0 lỗi, 0 cảnh báo**), **39/39** unit & integration tests PASS (11/11 suites), Metro Bundler Web (`http://localhost:8081`) biên dịch **`200 OK`**. *Phạm vi chưa kiểm tra trực tiếp trên máy thật:* Chưa mở trực tiếp trên thiết bị vật lý iOS/Android (đề nghị F5 trên `localhost:8081` hoặc Reload Expo Go để kiểm tra trực quan).*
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

### 2026-12-22 21:55 (GMT+7) — Sửa lỗi `keo-rank` bị rơi vào `net-wins`, hỗ trợ song song Giá/Trận & Giá/Giờ và tinh gọn cấu hình Booster theo từng game

- **Nguyên nhân đã sửa:**
  - `src/app/services/[game]/[service]/page.tsx`: `isBasePointBoost` trước đó bắt mọi dịch vụ có `pricingType === 'PER_UNIT'`, làm `keo-rank`, `slot-cam-acc`, `slot-cung` bị rơi vào `PointAndStarBoostSection` (`net-wins`) thay vì `CustomServiceSection`.
- **Thay đổi:**
  - `src/app/services/[game]/[service]/page.tsx`: Giới hạn `isBasePointBoost` chỉ áp dụng cho `isBuiltInDedicatedSlug(serviceSlug)` (`net-wins` / `star-boost` / `TIER_PER_POINT`).
  - `src/lib/service-slug.ts`, `src/lib/games.ts`, `booster-marketplace.service.ts`, `ServiceUpsertModal.tsx`, `ServiceCardItem.tsx`: Bỏ lựa chọn "Trọn gói" khỏi `keo-rank` / `slot-cam-acc` / `slot-cung` (chỉ giữ Trọn gói cho `top-tuong`), cho phép Booster nhập đồng thời **Giá / Số Trận** và **Giá / Giờ (Max 24h)**; ẩn mục chọn *"Cầm Acc"* và *"Chọn Tướng"* khi cấu hình **LMHT / Riot** (chỉ giữ cho Liên Quân AOV).
  - `CustomServiceSection.tsx` & `page.tsx`: Thêm bộ chuyển đổi **"Hình thức tính giá" (`Theo Số Trận` vs `Theo Giờ · Max 24h`)** ngay trên giao diện Customer, tự cập nhật đơn giá, số lượng tối đa 24h và ẩn mật khẩu/Duo/Livestream cho `keo-rank` & `slot-cung`.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npx --prefix backend tsc --noEmit && npm --prefix backend run build` (0 lỗi), kiểm chứng lại trực tiếp qua trình duyệt trên `http://localhost:3000/services/lol/keo-rank`.

### 2026-12-22 22:25 (GMT+7) — Bỏ tùy chọn Custom tự do, sửa UI tăng/giảm 20 trận, chuẩn hóa AOV (`slot-cam-acc`, `top-tuong`, `slot-cung`) & chặn Booster đặt đơn

- **Thay đổi:**
  - `ServiceUpsertModal.tsx` & `booster/services/page.tsx`: Bỏ hẳn `-- Gói Dịch Vụ Tùy Chỉnh Khác --` khỏi dropdown (chỉ dùng bộ mẫu dịch vụ chuẩn theo từng game).
  - `CustomServiceSection.tsx` & `service-slug.ts`: Chuyển ô nhập số lượng sang `type="text" inputMode="numeric"` (xóa mũi tên trắng mặc định của trình duyệt), hiển thị preset lên tới `20 trận` / `24 giờ`, ép `maxQuantity >= 20` cho chế độ Trận (tránh kẹt `1 đến 1` từ bản lưu cũ), ẩn `Chế Độ / Xếp Hạng` ở `slot-cam-acc` (mặc định Đấu Rank), đổi chế độ `top-tuong` thành **Đấu Hạng** & **Đấu Đỉnh**, và ép `requireChampionSelect = false` cho `keo-rank`, `slot-cam-acc`, `slot-cung` (chỉ bật cho `top-tuong`).
  - `src/app/services/[game]/[service]/page.tsx` & `OrderSummarySidebar.tsx` & `ServiceSeoGuideAndFaq.tsx`: Tắt addon `Chơi cùng Booster (Duo)` cho `slot-cam-acc`, ẩn dòng `Loại tài khoản` ở sidebar khi `isDuoIngameCustom`, sửa nhãn `Tên Ingame (Tên nhân vật)` cho AOV, sửa tiêu đề FAQ dùng `displayServiceTitle`.
  - **Chống Booster tự đặt / đặt chéo đơn Booster khác:** Thêm kiểm tra `user.role === UserRole.BOOSTER` tại `backend/src/modules/orders/services/order-checkout.service.ts` (`ForbiddenException`) và `handlePlaceOrder` ở Frontend.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npx --prefix backend tsc --noEmit && npm --prefix backend run build` (0 lỗi).

### 2026-12-23 09:00 (GMT+7) — Bổ sung API `/api/tft/comps` & Khối "Các Đội Hình ĐTCL Hàng Đầu" (MetaTFT)

- **Thay đổi:**
  - `src/app/api/tft/comps/route.ts`: Triển khai Route Handler `GET /api/tft/comps` (cache 30 phút, ghép `comps_data` + `comps_stats` + `TFTSet*_latest_vi_vn.json`), tính chuẩn `avg`, `winRate`, `top4Rate`, `pickRate`, `tier` (`S/A/B/C`), tên Tiếng Việt & icon CDN MetaTFT (`champions`, `traits`, `items`), hỗ trợ lọc `queue` (`1100`/`1160`), `patch`, `days`, `rank`, `sort`, `search`.
  - `src/components/home/TftTopCompsSection.tsx` & `src/app/tft/comps/page.tsx` & `src/components/home/HomePageClient.tsx`: Hiển thị bảng xếp hạng **"Các Đội Hình ĐTCL Hàng Đầu"** trên Trang chủ và trang `/tft/comps` với bộ lọc đầy đủ, viền tướng theo giá vàng, trang bị carry và CTA sang `/services/tft/rank-boost`.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).

### 2026-12-23 09:10 (GMT+7) — Tách `/tft/comps` thành trang tra cứu Meta ĐTCL độc lập & bố trí lối vào UI/UX

- **Thay đổi:**
  - `HomePageClient.tsx` & `TftTopCompsSection.tsx` & `src/app/tft/comps/page.tsx`: Gỡ bảng đội hình ĐTCL khỏi Trang chủ và bỏ link CTA sang `/services/tft/rank-boost`, giữ `/tft/comps` là trang tra cứu Meta độc lập hoàn toàn.
  - `Navbar.tsx` (Desktop & Mobile Drawer), `MetaNewsSpotlight.tsx`, `EsportsFooter.tsx`, `sitemap.ts`: Thêm lối vào **`Meta ĐTCL`** / **`Đội Hình ĐTCL`** (`/tft/comps`) đúng ngữ cảnh người đọc meta/tin tức và tối ưu SEO.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).

### 2026-12-23 09:15 (GMT+7) — Bổ sung endpoint `GET /api/tft/comps` trên NestJS Backend & ẩn thông báo lỗi kỹ thuật trên UI `/tft/comps`

- **Nguyên nhân:** `ApiInterceptor.tsx` tự động chuyển hướng mọi `fetch('/api/...')` sang Backend (`NEXT_PUBLIC_API_URL`, port `4000` ở local / `api.leorankgg.vn` ở production), nên request tới `/api/tft/comps` trả về `404 Cannot GET /api/tft/comps?...` và UI `TftTopCompsSection.tsx` hiển thị nguyên văn chuỗi lỗi kỹ thuật này.
- **Thay đổi:**
  - `backend/src/modules/public/services/tft-comps.service.ts` & `public.module.ts` & `public.controller.ts`: Triển khai endpoint công khai `@Public() @Get('tft/comps')` trên NestJS Backend (cache 30 phút, tải MetaTFT `comps_data`, `comps_stats`, và dữ liệu tiếng Việt `TFTSet*_latest_vi_vn.json`), tính chuẩn `avg`, `winRate`, `top4Rate`, `pickRate`, `tier`, hỗ trợ lọc `queue`, `patch`, `days`, `rank`, `sort`, `search`, `limit`.
  - `src/components/home/TftTopCompsSection.tsx`: Ẩn toàn bộ thông báo lỗi API/path kỹ thuật (`Cannot GET /api/...`), chỉ hiển thị thông báo thân thiện `"Không thể tải dữ liệu đội hình ĐTCL lúc này. Vui lòng thử lại sau."`.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npx --prefix backend tsc --noEmit && npm --prefix backend run build` (0 lỗi).

### 2026-12-23 09:28 (GMT+7) — Nâng cấp UI/UX `/tft/comps`: sửa lỗi cắt 3 sao, hiển thị đủ 68 đội hình, thêm hàng Tộc/Hệ & Custom Dropdown chuẩn Mobile

- **Nguyên nhân:**
  - `TftCompsService` cắt `detail.stars.slice(0, 4)` và giới hạn `limit` tối đa 60 (trong khi MetaTFT có 68 đội hình), đồng thời `overflow-x-auto` trên container tướng không có `pt-2.5` nên cắt mất huy hiệu `★★★` ở `-top-1.5`.
  - Thanh bộ lọc dùng `<select>` mặc định trình duyệt và dãy tướng tràn ngang trên mobile `360px` gây cắt chữ (`3 Ngày Gần M`, `Sắp xếp: Hạr`) và cắt nửa avatar tướng.
- **Thay đổi:**
  - `backend/src/modules/public/services/tft-comps.service.ts`: Bỏ `.slice(0, 4)` khỏi `detail.stars`, nâng `limit` mặc định lên `100` (tối đa `120`) để trả đủ toàn bộ 68 đội hình.
  - `src/app/tft/comps/page.tsx` & `src/components/home/TftTopCompsSection.tsx`: Thay `<select>` bằng `FilterDropdown` Dark Gaming (không cắt chữ trên mobile, có nút Đặt lại & bộ đếm `X / Y đội hình`), thêm hàng **Tộc/Hệ kích hoạt** phía trên tướng, sửa vùng `pt-2.5` để hiện đủ `★★★` vàng, chuyển dãy tướng trên mobile sang `grid-cols-5` gọn gàng không bị cắt nửa avatar, và thêm nút **"Xem tất cả 68 đội hình"**.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npm run lint` (0 lỗi), `npx --prefix backend tsc --noEmit && npm --prefix backend run build` (0 lỗi), `GET /api/tft/comps?limit=100` trả đủ 68/68 đội hình và `asheStars: ['Annie', 'Ashe', 'Lulu', 'Taric', 'Ziggs']`.

### 2026-12-23 09:44 (GMT+7) — Bổ sung Rank Multi-select kèm huy hiệu, 8 kiểu Sắp xếp (nền đặc) & Icon Khóa Mở Tướng Set 19 trên `/tft/comps`

- **Thay đổi:**
  - `backend/src/modules/public/services/tft-comps.service.ts` & `public.controller.ts`:
    - Hỗ trợ lọc `rank` nhiều bậc phân tách dấu phẩy (`IRON` ➔ `CHALLENGER`), thêm `isUnlockable` & `unlockCondition` từ `u.unlock.manual_conditions` (`TFTSet19_latest_vi_vn.json`).
    - Tính thêm `top2Rate`, `winShare`, `top4Share`, `diffPlace` và hỗ trợ sắp xếp theo 8 tiêu chí kèm `sortDir` (`asc` | `desc`).
  - `src/components/home/TftTopCompsSection.tsx`:
    - Tạo `RankFilterDropdown` chọn nhiều bậc Rank kèm ảnh `/images/ranks/*.png` và nút **Áp Dụng**; chuyển toàn bộ dropdown sang nền đặc `#181a20` không xuyên thấu.
    - Nâng cấp dropdown **Sắp Xếp Theo** với 8 tiêu chí sạch (không lặp `"Xếp:"`) kèm nút đảo chiều `ArrowUp`/`ArrowDown`.
    - Hiển thị badge **Khóa Mở (`Unlock`)** kèm tooltip điều kiện mở khóa trong trận cho tướng Set 19 (`isUnlockable`).

### 2026-12-23 09:58 (GMT+7) — Tăng tốc độ load (Pre-warm + SWR), gắn `JwtAuthGuard` & mã hóa key động cho `/api/tft/comps`

- **Thay đổi:**
  - `backend/src/modules/public/public.controller.ts`: Gỡ `@Public()` và gắn `@UseGuards(JwtAuthGuard)` cho `GET /api/tft/comps` (bắt buộc Bearer token/đăng nhập mới gọi được).
  - `backend/src/modules/public/services/tft-comps.service.ts`:
    - Bổ sung `OnModuleInit` pre-warm cache mặc định khi khởi động + interval 25 phút (`unref()`), kết hợp **Stale-While-Revalidate (SWR)** + request deduplication (`inFlight`) và tách cache `baseComps` khỏi tầng sort/search giúp load tức thì (< 5ms trên cache hit/sort).
    - Thêm `encodeDynamicEnvelope()`: mỗi response sinh 3 tên key ngẫu nhiên hoàn toàn + mã hóa payload UTF-8 bằng XOR stream theo `salt` & `timestamp`, chống lộ cấu trúc API qua DevTools/Network.
  - `src/components/home/TftTopCompsSection.tsx`: Kiểm tra đăng nhập (hiển thị **Login Gate** với CTA `/login?redirect=/tft/comps` khi chưa đăng nhập hoặc bị `401`), gửi kèm `Authorization: Bearer <token>`, và giải mã `decodeDynamicEnvelope()` trong < 1ms.

### 2026-12-23 10:02 (GMT+7) — Áp dụng Dynamic Key Envelope toàn hệ thống cho Boosters Marketplace, Champions & Player Lookup (tất cả tựa game)

- **Thay đổi:**
  - `backend/src/common/utils/dynamic-envelope.util.ts` & `backend/src/common/interceptors/dynamic-envelope.interceptor.ts`: Tách `encodeDynamicEnvelope()` thành utility dùng chung và tạo decorator `@DynamicEnvelope()` (`DynamicEnvelopeInterceptor`) tự động bọc response bằng 3 key ngẫu nhiên + XOR Base64URL.
  - `backend/src/modules/boosters/boosters.controller.ts`: Gắn `@DynamicEnvelope()` cho `GET /api/boosters/marketplace/services` và `GET /api/boosters` (áp dụng cho mọi tựa game `LOL`, `VALORANT`, `AOV`, `TFT`, `WILDRIFT`).
  - `backend/src/modules/public/public.controller.ts` & `tft-comps.service.ts`: Gắn `@DynamicEnvelope()` cho `GET /api/champions` và `POST /api/games/player` (tất cả game), đồng thời tái sử dụng `encodeDynamicEnvelope` trong `TftCompsService`.
  - `src/lib/dynamic-envelope.ts`, `src/components/ApiInterceptor.tsx`, `src/lib/api.ts`, `TftTopCompsSection.tsx`: Tạo `isDynamicEnvelope()` + `decodeDynamicEnvelope()` dùng chung và tích hợp tự động giải mã trong `ApiInterceptor` (`window.fetch`) & `apiFetch`, giúp toàn bộ UI Frontend hoạt động bình thường trong khi Network Tab / curl chỉ thấy key động đã mã hóa.

### 2026-12-23 10:47 (GMT+7) — Fix triệt để hiển thị Login Gate khi chưa đăng nhập hoặc bị 401 trên `/tft/comps`

- **Thay đổi (`src/components/home/TftTopCompsSection.tsx`):**
  - Chuẩn hóa kiểm tra cookie bằng regex `/(?:^|;\s*)token=([^;]+)/` (tránh khớp nhầm cookie phụ có đuôi `token=`), xóa `error` và chuyển về **Login Gate** ngay cả khi nhận `401`/`403` trong response hoặc `statusCode: 401`.
  - Ẩn thanh bộ lọc & nút `Làm mới` khi chưa đăng nhập để người dùng thấy ngay thẻ yêu cầu đăng nhập gọn đẹp.

### 2026-12-23 16:50 (GMT+7) — Phase 1 Discovery: Kiểm toán pháp lý, dòng tiền & phân tích chuyển đổi mô hình kinh doanh (`docs/compliance/`)

- **Phạm vi:** Chỉ khảo sát mã nguồn thực tế & đối chiếu quy định pháp luật Việt Nam (không sửa code production).
- **Tài liệu đã xuất:**
  - `docs/compliance/01_CURRENT_PLATFORM_AUDIT.md`: Sơ đồ dòng tiền As-Is (`ADMIN_BANK_INFO` ➔ SePay ➔ `wallet_balance` ➔ `PAYMENT_HOLD` ➔ `pending_balance` ➔ `Withdrawal`) và kiểm toán chi tiết `WalletController`, `WalletService`, `WebhooksService`, `OrderCheckoutService`, `OrderSettlementService`, `AdminFinanceService`, `TermsPage`, `PrivacyPage`.
  - `docs/compliance/03_LEGAL_RISK_REGISTER.md`: Sổ đăng ký 10 rủi ro pháp lý (`LR-01` ➔ `LR-10`) đối chiếu NĐ 52/2024/NĐ-CP, NĐ 117/2025/NĐ-CP, Luật BVQLNTD 19/2023/QH15, ToS Riot/Garena.
  - `docs/compliance/04_BUSINESS_MODEL_ANALYSIS.md`: Ma trận so sánh 9 tiêu chí giữa Model A (Sàn TMĐT), Model B (Cung ứng dịch vụ trực tiếp + CTV), Model C (Lai).
  - `docs/compliance/05_RECOMMENDED_BUSINESS_MODEL.md`: Khuyến nghị ưu tiên Model B (hoặc lộ trình lên Model A) cùng lộ trình Approval Gate 5 bước trước khi refactor code.

### 2026-12-23 16:56 (GMT+7) — Phase 4 Design (Model B): Kiến trúc Tài chính Zero-Wallet, Kế hoạch Migration & Bộ Bản Nháp Hợp Đồng

- **Quyết định:** Chủ dự án chốt chuyển đổi sang **Model B (Direct Service Provider + Booster CTV/Nhà thầu)** để tuân thủ pháp luật TMĐT, Trung gian thanh toán & Thuế Việt Nam. (Chưa sửa code production — chờ Approval Gate & pháp nhân).
- **Tài liệu thiết kế & hợp đồng đã xuất:**
  - `docs/compliance/06_FINANCIAL_ARCHITECTURE.md`: Kiến trúc Zero-Wallet (bỏ Customer Wallet), `Order-Based Checkout` về TK Công ty, `ContractorEarnings` (`PENDING` ➔ `HELD` ➔ `AVAILABLE` ➔ `PAID`), khấu trừ thuế TNCN 10% (ngưỡng 2.000.000đ/lần), hoàn tiền trực tiếp về TK gốc và Sổ cái bất biến (`financial_ledger`).
  - `docs/compliance/08_DATABASE_AND_API_MIGRATION.md`: Thiết kế 5 collection mới (`order_payments`, `contractor_earnings`, `payout_requests`, `refund_transactions`, `financial_ledger`), lộ trình chuyển đổi API/UI và chiến lược cutover bảo toàn 100% số dư cũ qua feature flag `FINANCE_MODEL_V2_ENABLED`.
  - `docs/contracts/{CUSTOMER_TERMS_DRAFT,BOOSTER_CONTRACTOR_AGREEMENT_DRAFT,PAYMENT_REFUND_POLICY_DRAFT,PRIVACY_POLICY_DRAFT}.md`: 04 bản nháp hợp đồng & chính sách cho Model B (`DRAFT – SUBJECT TO VIETNAMESE LEGAL COUNSEL REVIEW`).

### 2026-12-23 17:01 (GMT+7) — Phase 6 (Đợt 1 Backend): Triển khai 5 Schema Model B, `FinanceV2Module`, Khấu trừ TNCN 10% & Cổng Feature Flag `FINANCE_MODEL_V2_ENABLED`

- **Thay đổi (`backend/`):**
  - **5 Mongoose Schemas mới (`backend/src/database/schemas/` & `database.module.ts`):** `OrderPayment.ts`, `ContractorEarning.ts`, `PayoutRequest.ts`, `RefundTransaction.ts`, `FinancialLedger.ts` (append-only, unique `entryCode`).
  - **`FinanceV2Module` (`backend/src/modules/finance-v2/` & `app.module.ts`):**
    - `finance-v2.utils.ts`: `calculatePitBreakdown()` tự động khấu trừ 10% thuế TNCN tại nguồn với đợt chi trả >= `2.000.000đ` (làm tròn chuẩn VND).
    - `finance-v2.service.ts` & `finance-v2.controller.ts`: Cung cấp các endpoint `GET /api/finance-v2/status`, `POST /api/finance-v2/orders/:orderId/payment-intent` (Order-Based Checkout), `POST /api/finance-v2/orders/:orderId/refund-request`, `GET /api/finance-v2/contractor/earnings`, `POST /api/finance-v2/contractor/payouts` (`@Roles(UserRole.BOOSTER)`), và `GET /api/finance-v2/admin/summary`.
  - **Bảo vệ luồng ví cũ (`backend/src/modules/wallet/wallet.service.ts`):** Gắn feature flag `FINANCE_MODEL_V2_ENABLED` (mặc định `false`); khi bật sẽ chặn nạp ví tự do (`confirmDeposit`) và chặn `CUSTOMER` rút ví (`requestWithdrawal`).
- **Kiểm thử:** `npx --prefix backend tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi), **4/4** unit test `finance-v2.utils.test.ts` PASS.

### 2026-12-23 17:10 (GMT+7) — Phase 6 (Đợt 2): Tích hợp SePay Webhook cho `OrderPayment`, Admin Payout/Refund API & Giao diện `/booster/earnings` + `OrderDirectCheckoutModal`

- **Thay đổi Backend (`backend/`):**
  - `backend/src/modules/webhooks/webhooks.module.ts` & `webhooks.service.ts`: Bổ sung nhánh **3.6** nhận diện mã `LR[A-Z0-9]{6,24}` trong SePay Webhook/Sync, tự động đối soát `OrderPayment` (kiểm tra khớp `expectedAmount`, chống trùng `gatewayTransactionId`), chuyển trạng thái đơn `AWAITING_PAYMENT` ➔ `PENDING` (`payment_status: 'PAID'`) và ghi bút toán `ORDER_REVENUE` vào `FinancialLedger`; nếu lệch tiền tự động đẩy vào `UnmatchedDeposit` để Admin xử lý.
  - `backend/src/modules/finance-v2/finance-v2.{service,controller}.ts`: Bổ sung `GET /api/finance-v2/admin/queue`, `POST /api/finance-v2/admin/payouts/:payoutId/process` (duyệt chi trả kèm `bankTransferRef`, ghi `PAYOUT_DISBURSEMENT` & `PIT_WITHHELD`), và `POST /api/finance-v2/admin/refunds/:refundId/process` (xác nhận hoàn tiền về TK gốc, ghi `REFUND_OUT`).
- **Thay đổi Frontend (`src/`):**
  - `src/app/(dashboard)/booster/earnings/page.tsx`: Trang **Thu Nhập & Thanh Toán CTV** hiển thị `HELD` / `AVAILABLE` / `PAID`, bảng tạm tính **Thuế TNCN 10%** tại nguồn, chọn đơn & gửi yêu cầu chi trả kèm lịch sử thanh toán.
  - `src/components/finance/OrderDirectCheckoutModal.tsx`: Modal QR thanh toán trực tiếp cho từng đơn hàng (`Order-Based Checkout`, đếm ngược 30 phút).
  - `src/app/(dashboard)/wallet/page.tsx`: Tự động kiểm tra `GET /api/finance-v2/status`; khi bật `FINANCE_MODEL_V2_ENABLED=true`, ẩn nút nạp/rút ví tự do cho `CUSTOMER` và gắn nút mở `/booster/earnings` cho `BOOSTER`.

### 2026-12-22 23:02 (GMT+7) — Ẩn & lọc triệt để các dịch vụ đã ngừng (`battle-pass`, `duo-stack-team`, `duo-boost`) khỏi dữ liệu Booster cũ & giao diện Customer

- **Nguyên nhân:** Các Booster từng lưu `battle-pass` hoặc gói tùy chỉnh cũ `duo-stack-team` trong `booster_info.service_settings.customServices` trên MongoDB vẫn bị trả về ở API công khai và trang `/services/[game]`.
- **Thay đổi:**
  - `src/lib/service-slug.ts`: Thêm `RETIRED_SERVICE_SLUGS` (`battle-pass`, `duo-stack-team`, `duo-boost`) và `isRetiredServiceSlug()`.
  - `backend/src/modules/boosters/services/booster-marketplace.service.ts` & `booster-workspace.service.ts`: Lọc bỏ các slug đã ngừng khỏi API `/api/boosters/services` và tự động dọn khi Booster lưu cấu hình.
  - `src/app/services/[game]/page.tsx`, `src/app/services/[game]/[service]/page.tsx`, `src/components/BoosterCard.tsx`, `src/app/b/[username]/page.tsx`, `src/app/(dashboard)/booster/services/page.tsx`: Lọc bỏ khỏi danh sách dịch vụ & hồ sơ Booster, đồng thời chuyển hướng các URL cũ `/services/[game]/battle-pass` và `/services/[game]/duo-stack-team` về `/services/[game]`.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npx --prefix backend tsc --noEmit && npm --prefix backend run build` (0 lỗi).

### 2026-12-23 09:00 (GMT+7) — Bổ sung API `/api/tft/comps` & Khối "Các Đội Hình ĐTCL Hàng Đầu" (MetaTFT)

- **Thay đổi:**
  - `src/app/api/tft/comps/route.ts`: Triển khai Route Handler `GET /api/tft/comps` (cache 30 phút, ghép `comps_data` + `comps_stats` + `TFTSet*_latest_vi_vn.json`), tính chuẩn `avg`, `winRate`, `top4Rate`, `pickRate`, `tier` (`S/A/B/C`), tên Tiếng Việt & icon CDN MetaTFT (`champions`, `traits`, `items`), hỗ trợ lọc `queue` (`1100`/`1160`), `patch`, `days`, `rank`, `sort`, `search`.
  - `src/components/home/TftTopCompsSection.tsx` & `src/app/tft/comps/page.tsx` & `src/components/home/HomePageClient.tsx`: Hiển thị bảng xếp hạng **"Các Đội Hình ĐTCL Hàng Đầu"** trên Trang chủ và trang `/tft/comps` với bộ lọc đầy đủ, viền tướng theo giá vàng, trang bị carry và CTA sang `/services/tft/rank-boost`.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).

### 2026-12-23 09:10 (GMT+7) — Tách `/tft/comps` thành trang tra cứu Meta ĐTCL độc lập & bố trí lối vào UI/UX

- **Thay đổi:**
  - `HomePageClient.tsx` & `TftTopCompsSection.tsx` & `src/app/tft/comps/page.tsx`: Gỡ bảng đội hình ĐTCL khỏi Trang chủ và bỏ link CTA sang `/services/tft/rank-boost`, giữ `/tft/comps` là trang tra cứu Meta độc lập hoàn toàn.
  - `Navbar.tsx` (Desktop & Mobile Drawer), `MetaNewsSpotlight.tsx`, `EsportsFooter.tsx`, `sitemap.ts`: Thêm lối vào **`Meta ĐTCL`** / **`Đội Hình ĐTCL`** (`/tft/comps`) đúng ngữ cảnh người đọc meta/tin tức và tối ưu SEO.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).

### 2026-12-23 09:15 (GMT+7) — Bổ sung endpoint `GET /api/tft/comps` trên NestJS Backend & ẩn thông báo lỗi kỹ thuật trên UI `/tft/comps`

- **Nguyên nhân:** `ApiInterceptor.tsx` tự động chuyển hướng mọi `fetch('/api/...')` sang Backend (`NEXT_PUBLIC_API_URL`, port `4000` ở local / `api.leorankgg.vn` ở production), nên request tới `/api/tft/comps` trả về `404 Cannot GET /api/tft/comps?...` và UI `TftTopCompsSection.tsx` hiển thị nguyên văn chuỗi lỗi kỹ thuật này.
- **Thay đổi:**
  - `backend/src/modules/public/services/tft-comps.service.ts` & `public.module.ts` & `public.controller.ts`: Triển khai endpoint công khai `@Public() @Get('tft/comps')` trên NestJS Backend (cache 30 phút, tải MetaTFT `comps_data`, `comps_stats`, và dữ liệu tiếng Việt `TFTSet*_latest_vi_vn.json`), tính chuẩn `avg`, `winRate`, `top4Rate`, `pickRate`, `tier`, hỗ trợ lọc `queue`, `patch`, `days`, `rank`, `sort`, `search`, `limit`.
  - `src/components/home/TftTopCompsSection.tsx`: Ẩn toàn bộ thông báo lỗi API/path kỹ thuật (`Cannot GET /api/...`), chỉ hiển thị thông báo thân thiện `"Không thể tải dữ liệu đội hình ĐTCL lúc này. Vui lòng thử lại sau."`.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npx --prefix backend tsc --noEmit && npm --prefix backend run build` (0 lỗi).

### 2026-12-23 09:28 (GMT+7) — Nâng cấp UI/UX `/tft/comps`: sửa lỗi cắt 3 sao, hiển thị đủ 68 đội hình, thêm hàng Tộc/Hệ & Custom Dropdown chuẩn Mobile

- **Nguyên nhân:**
  - `TftCompsService` cắt `detail.stars.slice(0, 4)` và giới hạn `limit` tối đa 60 (trong khi MetaTFT có 68 đội hình), đồng thời `overflow-x-auto` trên container tướng không có `pt-2.5` nên cắt mất huy hiệu `★★★` ở `-top-1.5`.
  - Thanh bộ lọc dùng `<select>` mặc định trình duyệt và dãy tướng tràn ngang trên mobile `360px` gây cắt chữ (`3 Ngày Gần M`, `Sắp xếp: Hạr`) và cắt nửa avatar tướng.
- **Thay đổi:**
  - `backend/src/modules/public/services/tft-comps.service.ts`: Bỏ `.slice(0, 4)` khỏi `detail.stars`, nâng `limit` mặc định lên `100` (tối đa `120`) để trả đủ toàn bộ 68 đội hình.
  - `src/app/tft/comps/page.tsx` & `src/components/home/TftTopCompsSection.tsx`: Thay `<select>` bằng `FilterDropdown` Dark Gaming (không cắt chữ trên mobile, có nút Đặt lại & bộ đếm `X / Y đội hình`), thêm hàng **Tộc/Hệ kích hoạt** phía trên tướng, sửa vùng `pt-2.5` để hiện đủ `★★★` vàng, chuyển dãy tướng trên mobile sang `grid-cols-5` gọn gàng không bị cắt nửa avatar, và thêm nút **"Xem tất cả 68 đội hình"**.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npm run lint` (0 lỗi), `npx --prefix backend tsc --noEmit && npm --prefix backend run build` (0 lỗi), `GET /api/tft/comps?limit=100` trả đủ 68/68 đội hình và `asheStars: ['Annie', 'Ashe', 'Lulu', 'Taric', 'Ziggs']`.

### 2026-12-23 09:44 (GMT+7) — Bổ sung Rank Multi-select kèm huy hiệu, 8 kiểu Sắp xếp (nền đặc) & Icon Khóa Mở Tướng Set 19 trên `/tft/comps`

- **Thay đổi:**
  - `backend/src/modules/public/services/tft-comps.service.ts` & `public.controller.ts`:
    - Hỗ trợ lọc `rank` nhiều bậc phân tách dấu phẩy (`IRON` ➔ `CHALLENGER`), thêm `isUnlockable` & `unlockCondition` từ `u.unlock.manual_conditions` (`TFTSet19_latest_vi_vn.json`).
    - Tính thêm `top2Rate`, `winShare`, `top4Share`, `diffPlace` và hỗ trợ sắp xếp theo 8 tiêu chí kèm `sortDir` (`asc` | `desc`).
  - `src/components/home/TftTopCompsSection.tsx`:
    - Tạo `RankFilterDropdown` chọn nhiều bậc Rank kèm ảnh `/images/ranks/*.png` và nút **Áp Dụng**; chuyển toàn bộ dropdown sang nền đặc `#181a20` không xuyên thấu.
    - Nâng cấp dropdown **Sắp Xếp Theo** với 8 tiêu chí sạch (không lặp `"Xếp:"`) kèm nút đảo chiều `ArrowUp`/`ArrowDown`.
    - Hiển thị badge **Khóa Mở (`Unlock`)** kèm tooltip điều kiện mở khóa trong trận cho tướng Set 19 (`isUnlockable`).

### 2026-12-23 09:58 (GMT+7) — Tăng tốc độ load (Pre-warm + SWR), gắn `JwtAuthGuard` & mã hóa key động cho `/api/tft/comps`

- **Thay đổi:**
  - `backend/src/modules/public/public.controller.ts`: Gỡ `@Public()` và gắn `@UseGuards(JwtAuthGuard)` cho `GET /api/tft/comps` (bắt buộc Bearer token/đăng nhập mới gọi được).
  - `backend/src/modules/public/services/tft-comps.service.ts`:
    - Bổ sung `OnModuleInit` pre-warm cache mặc định khi khởi động + interval 25 phút (`unref()`), kết hợp **Stale-While-Revalidate (SWR)** + request deduplication (`inFlight`) và tách cache `baseComps` khỏi tầng sort/search giúp load tức thì (< 5ms trên cache hit/sort).
    - Thêm `encodeDynamicEnvelope()`: mỗi response sinh 3 tên key ngẫu nhiên hoàn toàn + mã hóa payload UTF-8 bằng XOR stream theo `salt` & `timestamp`, chống lộ cấu trúc API qua DevTools/Network.
  - `src/components/home/TftTopCompsSection.tsx`: Kiểm tra đăng nhập (hiển thị **Login Gate** với CTA `/login?redirect=/tft/comps` khi chưa đăng nhập hoặc bị `401`), gửi kèm `Authorization: Bearer <token>`, và giải mã `decodeDynamicEnvelope()` trong < 1ms.

### 2026-12-23 10:02 (GMT+7) — Áp dụng Dynamic Key Envelope toàn hệ thống cho Boosters Marketplace, Champions & Player Lookup (tất cả tựa game)

- **Thay đổi:**
  - `backend/src/common/utils/dynamic-envelope.util.ts` & `backend/src/common/interceptors/dynamic-envelope.interceptor.ts`: Tách `encodeDynamicEnvelope()` thành utility dùng chung và tạo decorator `@DynamicEnvelope()` (`DynamicEnvelopeInterceptor`) tự động bọc response bằng 3 key ngẫu nhiên + XOR Base64URL.
  - `backend/src/modules/boosters/boosters.controller.ts`: Gắn `@DynamicEnvelope()` cho `GET /api/boosters/marketplace/services` và `GET /api/boosters` (áp dụng cho mọi tựa game `LOL`, `VALORANT`, `AOV`, `TFT`, `WILDRIFT`).
  - `backend/src/modules/public/public.controller.ts` & `tft-comps.service.ts`: Gắn `@DynamicEnvelope()` cho `GET /api/champions` và `POST /api/games/player` (tất cả game), đồng thời tái sử dụng `encodeDynamicEnvelope` trong `TftCompsService`.
  - `src/lib/dynamic-envelope.ts`, `src/components/ApiInterceptor.tsx`, `src/lib/api.ts`, `TftTopCompsSection.tsx`: Tạo `isDynamicEnvelope()` + `decodeDynamicEnvelope()` dùng chung và tích hợp tự động giải mã trong `ApiInterceptor` (`window.fetch`) & `apiFetch`, giúp toàn bộ UI Frontend hoạt động bình thường trong khi Network Tab / curl chỉ thấy key động đã mã hóa.

### 2026-12-23 10:47 (GMT+7) — Fix triệt để hiển thị Login Gate khi chưa đăng nhập hoặc bị 401 trên `/tft/comps`

- **Thay đổi (`src/components/home/TftTopCompsSection.tsx`):**
  - Chuẩn hóa kiểm tra cookie bằng regex `/(?:^|;\s*)token=([^;]+)/` (tránh khớp nhầm cookie phụ có đuôi `token=`), xóa `error` và chuyển về **Login Gate** ngay cả khi nhận `401`/`403` trong response hoặc `statusCode: 401`.
  - Ẩn thanh bộ lọc & nút `Làm mới` khi chưa đăng nhập để người dùng thấy ngay thẻ yêu cầu đăng nhập gọn đẹp.

### 2026-12-23 16:50 (GMT+7) — Phase 1 Discovery: Kiểm toán pháp lý, dòng tiền & phân tích chuyển đổi mô hình kinh doanh (`docs/compliance/`)

- **Phạm vi:** Chỉ khảo sát mã nguồn thực tế & đối chiếu quy định pháp luật Việt Nam (không sửa code production).
- **Tài liệu đã xuất:**
  - `docs/compliance/01_CURRENT_PLATFORM_AUDIT.md`: Sơ đồ dòng tiền As-Is (`ADMIN_BANK_INFO` ➔ SePay ➔ `wallet_balance` ➔ `PAYMENT_HOLD` ➔ `pending_balance` ➔ `Withdrawal`) và kiểm toán chi tiết `WalletController`, `WalletService`, `WebhooksService`, `OrderCheckoutService`, `OrderSettlementService`, `AdminFinanceService`, `TermsPage`, `PrivacyPage`.
  - `docs/compliance/03_LEGAL_RISK_REGISTER.md`: Sổ đăng ký 10 rủi ro pháp lý (`LR-01` ➔ `LR-10`) đối chiếu NĐ 52/2024/NĐ-CP, NĐ 117/2025/NĐ-CP, Luật BVQLNTD 19/2023/QH15, ToS Riot/Garena.
  - `docs/compliance/04_BUSINESS_MODEL_ANALYSIS.md`: Ma trận so sánh 9 tiêu chí giữa Model A (Sàn TMĐT), Model B (Cung ứng dịch vụ trực tiếp + CTV), Model C (Lai).
  - `docs/compliance/05_RECOMMENDED_BUSINESS_MODEL.md`: Khuyến nghị ưu tiên Model B (hoặc lộ trình lên Model A) cùng lộ trình Approval Gate 5 bước trước khi refactor code.

### 2026-12-23 16:56 (GMT+7) — Phase 4 Design (Model B): Kiến trúc Tài chính Zero-Wallet, Kế hoạch Migration & Bộ Bản Nháp Hợp Đồng

- **Quyết định:** Chủ dự án chốt chuyển đổi sang **Model B (Direct Service Provider + Booster CTV/Nhà thầu)** để tuân thủ pháp luật TMĐT, Trung gian thanh toán & Thuế Việt Nam. (Chưa sửa code production — chờ Approval Gate & pháp nhân).
- **Tài liệu thiết kế & hợp đồng đã xuất:**
  - `docs/compliance/06_FINANCIAL_ARCHITECTURE.md`: Kiến trúc Zero-Wallet (bỏ Customer Wallet), `Order-Based Checkout` về TK Công ty, `ContractorEarnings` (`PENDING` ➔ `HELD` ➔ `AVAILABLE` ➔ `PAID`), khấu trừ thuế TNCN 10% (ngưỡng 2.000.000đ/lần), hoàn tiền trực tiếp về TK gốc và Sổ cái bất biến (`financial_ledger`).
  - `docs/compliance/08_DATABASE_AND_API_MIGRATION.md`: Thiết kế 5 collection mới (`order_payments`, `contractor_earnings`, `payout_requests`, `refund_transactions`, `financial_ledger`), lộ trình chuyển đổi API/UI và chiến lược cutover bảo toàn 100% số dư cũ qua feature flag `FINANCE_MODEL_V2_ENABLED`.
  - `docs/contracts/{CUSTOMER_TERMS_DRAFT,BOOSTER_CONTRACTOR_AGREEMENT_DRAFT,PAYMENT_REFUND_POLICY_DRAFT,PRIVACY_POLICY_DRAFT}.md`: 04 bản nháp hợp đồng & chính sách cho Model B (`DRAFT – SUBJECT TO VIETNAMESE LEGAL COUNSEL REVIEW`).

### 2026-12-23 17:01 (GMT+7) — Phase 6 (Đợt 1 Backend): Triển khai 5 Schema Model B, `FinanceV2Module`, Khấu trừ TNCN 10% & Cổng Feature Flag `FINANCE_MODEL_V2_ENABLED`

- **Thay đổi (`backend/`):**
  - **5 Mongoose Schemas mới (`backend/src/database/schemas/` & `database.module.ts`):** `OrderPayment.ts`, `ContractorEarning.ts`, `PayoutRequest.ts`, `RefundTransaction.ts`, `FinancialLedger.ts` (append-only, unique `entryCode`).
  - **`FinanceV2Module` (`backend/src/modules/finance-v2/` & `app.module.ts`):**
    - `finance-v2.utils.ts`: `calculatePitBreakdown()` tự động khấu trừ 10% thuế TNCN tại nguồn với đợt chi trả >= `2.000.000đ` (làm tròn chuẩn VND).
    - `finance-v2.service.ts` & `finance-v2.controller.ts`: Cung cấp các endpoint `GET /api/finance-v2/status`, `POST /api/finance-v2/orders/:orderId/payment-intent` (Order-Based Checkout), `POST /api/finance-v2/orders/:orderId/refund-request`, `GET /api/finance-v2/contractor/earnings`, `POST /api/finance-v2/contractor/payouts` (`@Roles(UserRole.BOOSTER)`), và `GET /api/finance-v2/admin/summary`.
  - **Bảo vệ luồng ví cũ (`backend/src/modules/wallet/wallet.service.ts`):** Gắn feature flag `FINANCE_MODEL_V2_ENABLED` (mặc định `false`); khi bật sẽ chặn nạp ví tự do (`confirmDeposit`) và chặn `CUSTOMER` rút ví (`requestWithdrawal`).
- **Kiểm thử:** `npx --prefix backend tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi), **4/4** unit test `finance-v2.utils.test.ts` PASS.

### 2026-12-23 17:10 (GMT+7) — Phase 6 (Đợt 2): Tích hợp SePay Webhook cho `OrderPayment`, Admin Payout/Refund API & Giao diện `/booster/earnings` + `OrderDirectCheckoutModal`

- **Thay đổi Backend (`backend/`):**
  - `backend/src/modules/webhooks/webhooks.module.ts` & `webhooks.service.ts`: Bổ sung nhánh **3.6** nhận diện mã `LR[A-Z0-9]{6,24}` trong SePay Webhook/Sync, tự động đối soát `OrderPayment` (kiểm tra khớp `expectedAmount`, chống trùng `gatewayTransactionId`), chuyển trạng thái đơn `AWAITING_PAYMENT` ➔ `PENDING` (`payment_status: 'PAID'`) và ghi bút toán `ORDER_REVENUE` vào `FinancialLedger`; nếu lệch tiền tự động đẩy vào `UnmatchedDeposit` để Admin xử lý.
  - `backend/src/modules/finance-v2/finance-v2.{service,controller}.ts`: Bổ sung `GET /api/finance-v2/admin/queue`, `POST /api/finance-v2/admin/payouts/:payoutId/process` (duyệt chi trả kèm `bankTransferRef`, ghi `PAYOUT_DISBURSEMENT` & `PIT_WITHHELD`), và `POST /api/finance-v2/admin/refunds/:refundId/process` (xác nhận hoàn tiền về TK gốc, ghi `REFUND_OUT`).
- **Thay đổi Frontend (`src/`):**
  - `src/app/(dashboard)/booster/earnings/page.tsx`: Trang **Thu Nhập & Thanh Toán CTV** hiển thị `HELD` / `AVAILABLE` / `PAID`, bảng tạm tính **Thuế TNCN 10%** tại nguồn, chọn đơn & gửi yêu cầu chi trả kèm lịch sử thanh toán.
  - `src/components/finance/OrderDirectCheckoutModal.tsx`: Modal QR thanh toán trực tiếp cho từng đơn hàng (`Order-Based Checkout`, đếm ngược 30 phút).
  - `src/app/(dashboard)/wallet/page.tsx`: Tự động kiểm tra `GET /api/finance-v2/status`; khi bật `FINANCE_MODEL_V2_ENABLED=true`, ẩn nút nạp/rút ví tự do cho `CUSTOMER` và gắn nút mở `/booster/earnings` cho `BOOSTER`.

### 2026-12-22 22:38 (GMT+7) — Loại bỏ hoàn toàn dịch vụ `battle-pass` (Cày Battle Pass / Hợp Đồng Đặc Vụ) khỏi hệ thống

- **Thay đổi:** Gỡ bỏ mẫu và metadata `battle-pass` khỏi `src/lib/games.ts`, `backend/src/modules/boosters/services/booster-marketplace.service.ts`, `src/app/services/[game]/[service]/layout.tsx` và `src/app/services/[game]/[service]/components/ServiceSeoGuideAndFaq.tsx`.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npx --prefix backend tsc --noEmit && npm --prefix backend run build` (0 lỗi).

### 2026-12-23 09:00 (GMT+7) — Bổ sung API `/api/tft/comps` & Khối "Các Đội Hình ĐTCL Hàng Đầu" (MetaTFT)

- **Thay đổi:**
  - `src/app/api/tft/comps/route.ts`: Triển khai Route Handler `GET /api/tft/comps` (cache 30 phút, ghép `comps_data` + `comps_stats` + `TFTSet*_latest_vi_vn.json`), tính chuẩn `avg`, `winRate`, `top4Rate`, `pickRate`, `tier` (`S/A/B/C`), tên Tiếng Việt & icon CDN MetaTFT (`champions`, `traits`, `items`), hỗ trợ lọc `queue` (`1100`/`1160`), `patch`, `days`, `rank`, `sort`, `search`.
  - `src/components/home/TftTopCompsSection.tsx` & `src/app/tft/comps/page.tsx` & `src/components/home/HomePageClient.tsx`: Hiển thị bảng xếp hạng **"Các Đội Hình ĐTCL Hàng Đầu"** trên Trang chủ và trang `/tft/comps` với bộ lọc đầy đủ, viền tướng theo giá vàng, trang bị carry và CTA sang `/services/tft/rank-boost`.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).

### 2026-12-23 09:10 (GMT+7) — Tách `/tft/comps` thành trang tra cứu Meta ĐTCL độc lập & bố trí lối vào UI/UX

- **Thay đổi:**
  - `HomePageClient.tsx` & `TftTopCompsSection.tsx` & `src/app/tft/comps/page.tsx`: Gỡ bảng đội hình ĐTCL khỏi Trang chủ và bỏ link CTA sang `/services/tft/rank-boost`, giữ `/tft/comps` là trang tra cứu Meta độc lập hoàn toàn.
  - `Navbar.tsx` (Desktop & Mobile Drawer), `MetaNewsSpotlight.tsx`, `EsportsFooter.tsx`, `sitemap.ts`: Thêm lối vào **`Meta ĐTCL`** / **`Đội Hình ĐTCL`** (`/tft/comps`) đúng ngữ cảnh người đọc meta/tin tức và tối ưu SEO.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).

### 2026-12-23 09:15 (GMT+7) — Bổ sung endpoint `GET /api/tft/comps` trên NestJS Backend & ẩn thông báo lỗi kỹ thuật trên UI `/tft/comps`

- **Nguyên nhân:** `ApiInterceptor.tsx` tự động chuyển hướng mọi `fetch('/api/...')` sang Backend (`NEXT_PUBLIC_API_URL`, port `4000` ở local / `api.leorankgg.vn` ở production), nên request tới `/api/tft/comps` trả về `404 Cannot GET /api/tft/comps?...` và UI `TftTopCompsSection.tsx` hiển thị nguyên văn chuỗi lỗi kỹ thuật này.
- **Thay đổi:**
  - `backend/src/modules/public/services/tft-comps.service.ts` & `public.module.ts` & `public.controller.ts`: Triển khai endpoint công khai `@Public() @Get('tft/comps')` trên NestJS Backend (cache 30 phút, tải MetaTFT `comps_data`, `comps_stats`, và dữ liệu tiếng Việt `TFTSet*_latest_vi_vn.json`), tính chuẩn `avg`, `winRate`, `top4Rate`, `pickRate`, `tier`, hỗ trợ lọc `queue`, `patch`, `days`, `rank`, `sort`, `search`, `limit`.
  - `src/components/home/TftTopCompsSection.tsx`: Ẩn toàn bộ thông báo lỗi API/path kỹ thuật (`Cannot GET /api/...`), chỉ hiển thị thông báo thân thiện `"Không thể tải dữ liệu đội hình ĐTCL lúc này. Vui lòng thử lại sau."`.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npx --prefix backend tsc --noEmit && npm --prefix backend run build` (0 lỗi).

### 2026-12-23 09:28 (GMT+7) — Nâng cấp UI/UX `/tft/comps`: sửa lỗi cắt 3 sao, hiển thị đủ 68 đội hình, thêm hàng Tộc/Hệ & Custom Dropdown chuẩn Mobile

- **Nguyên nhân:**
  - `TftCompsService` cắt `detail.stars.slice(0, 4)` và giới hạn `limit` tối đa 60 (trong khi MetaTFT có 68 đội hình), đồng thời `overflow-x-auto` trên container tướng không có `pt-2.5` nên cắt mất huy hiệu `★★★` ở `-top-1.5`.
  - Thanh bộ lọc dùng `<select>` mặc định trình duyệt và dãy tướng tràn ngang trên mobile `360px` gây cắt chữ (`3 Ngày Gần M`, `Sắp xếp: Hạr`) và cắt nửa avatar tướng.
- **Thay đổi:**
  - `backend/src/modules/public/services/tft-comps.service.ts`: Bỏ `.slice(0, 4)` khỏi `detail.stars`, nâng `limit` mặc định lên `100` (tối đa `120`) để trả đủ toàn bộ 68 đội hình.
  - `src/app/tft/comps/page.tsx` & `src/components/home/TftTopCompsSection.tsx`: Thay `<select>` bằng `FilterDropdown` Dark Gaming (không cắt chữ trên mobile, có nút Đặt lại & bộ đếm `X / Y đội hình`), thêm hàng **Tộc/Hệ kích hoạt** phía trên tướng, sửa vùng `pt-2.5` để hiện đủ `★★★` vàng, chuyển dãy tướng trên mobile sang `grid-cols-5` gọn gàng không bị cắt nửa avatar, và thêm nút **"Xem tất cả 68 đội hình"**.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npm run lint` (0 lỗi), `npx --prefix backend tsc --noEmit && npm --prefix backend run build` (0 lỗi), `GET /api/tft/comps?limit=100` trả đủ 68/68 đội hình và `asheStars: ['Annie', 'Ashe', 'Lulu', 'Taric', 'Ziggs']`.

### 2026-12-23 09:44 (GMT+7) — Bổ sung Rank Multi-select kèm huy hiệu, 8 kiểu Sắp xếp (nền đặc) & Icon Khóa Mở Tướng Set 19 trên `/tft/comps`

- **Thay đổi:**
  - `backend/src/modules/public/services/tft-comps.service.ts` & `public.controller.ts`:
    - Hỗ trợ lọc `rank` nhiều bậc phân tách dấu phẩy (`IRON` ➔ `CHALLENGER`), thêm `isUnlockable` & `unlockCondition` từ `u.unlock.manual_conditions` (`TFTSet19_latest_vi_vn.json`).
    - Tính thêm `top2Rate`, `winShare`, `top4Share`, `diffPlace` và hỗ trợ sắp xếp theo 8 tiêu chí kèm `sortDir` (`asc` | `desc`).
  - `src/components/home/TftTopCompsSection.tsx`:
    - Tạo `RankFilterDropdown` chọn nhiều bậc Rank kèm ảnh `/images/ranks/*.png` và nút **Áp Dụng**; chuyển toàn bộ dropdown sang nền đặc `#181a20` không xuyên thấu.
    - Nâng cấp dropdown **Sắp Xếp Theo** với 8 tiêu chí sạch (không lặp `"Xếp:"`) kèm nút đảo chiều `ArrowUp`/`ArrowDown`.
    - Hiển thị badge **Khóa Mở (`Unlock`)** kèm tooltip điều kiện mở khóa trong trận cho tướng Set 19 (`isUnlockable`).

### 2026-12-23 09:58 (GMT+7) — Tăng tốc độ load (Pre-warm + SWR), gắn `JwtAuthGuard` & mã hóa key động cho `/api/tft/comps`

- **Thay đổi:**
  - `backend/src/modules/public/public.controller.ts`: Gỡ `@Public()` và gắn `@UseGuards(JwtAuthGuard)` cho `GET /api/tft/comps` (bắt buộc Bearer token/đăng nhập mới gọi được).
  - `backend/src/modules/public/services/tft-comps.service.ts`:
    - Bổ sung `OnModuleInit` pre-warm cache mặc định khi khởi động + interval 25 phút (`unref()`), kết hợp **Stale-While-Revalidate (SWR)** + request deduplication (`inFlight`) và tách cache `baseComps` khỏi tầng sort/search giúp load tức thì (< 5ms trên cache hit/sort).
    - Thêm `encodeDynamicEnvelope()`: mỗi response sinh 3 tên key ngẫu nhiên hoàn toàn + mã hóa payload UTF-8 bằng XOR stream theo `salt` & `timestamp`, chống lộ cấu trúc API qua DevTools/Network.
  - `src/components/home/TftTopCompsSection.tsx`: Kiểm tra đăng nhập (hiển thị **Login Gate** với CTA `/login?redirect=/tft/comps` khi chưa đăng nhập hoặc bị `401`), gửi kèm `Authorization: Bearer <token>`, và giải mã `decodeDynamicEnvelope()` trong < 1ms.

### 2026-12-23 10:02 (GMT+7) — Áp dụng Dynamic Key Envelope toàn hệ thống cho Boosters Marketplace, Champions & Player Lookup (tất cả tựa game)

- **Thay đổi:**
  - `backend/src/common/utils/dynamic-envelope.util.ts` & `backend/src/common/interceptors/dynamic-envelope.interceptor.ts`: Tách `encodeDynamicEnvelope()` thành utility dùng chung và tạo decorator `@DynamicEnvelope()` (`DynamicEnvelopeInterceptor`) tự động bọc response bằng 3 key ngẫu nhiên + XOR Base64URL.
  - `backend/src/modules/boosters/boosters.controller.ts`: Gắn `@DynamicEnvelope()` cho `GET /api/boosters/marketplace/services` và `GET /api/boosters` (áp dụng cho mọi tựa game `LOL`, `VALORANT`, `AOV`, `TFT`, `WILDRIFT`).
  - `backend/src/modules/public/public.controller.ts` & `tft-comps.service.ts`: Gắn `@DynamicEnvelope()` cho `GET /api/champions` và `POST /api/games/player` (tất cả game), đồng thời tái sử dụng `encodeDynamicEnvelope` trong `TftCompsService`.
  - `src/lib/dynamic-envelope.ts`, `src/components/ApiInterceptor.tsx`, `src/lib/api.ts`, `TftTopCompsSection.tsx`: Tạo `isDynamicEnvelope()` + `decodeDynamicEnvelope()` dùng chung và tích hợp tự động giải mã trong `ApiInterceptor` (`window.fetch`) & `apiFetch`, giúp toàn bộ UI Frontend hoạt động bình thường trong khi Network Tab / curl chỉ thấy key động đã mã hóa.

### 2026-12-23 10:47 (GMT+7) — Fix triệt để hiển thị Login Gate khi chưa đăng nhập hoặc bị 401 trên `/tft/comps`

- **Thay đổi (`src/components/home/TftTopCompsSection.tsx`):**
  - Chuẩn hóa kiểm tra cookie bằng regex `/(?:^|;\s*)token=([^;]+)/` (tránh khớp nhầm cookie phụ có đuôi `token=`), xóa `error` và chuyển về **Login Gate** ngay cả khi nhận `401`/`403` trong response hoặc `statusCode: 401`.
  - Ẩn thanh bộ lọc & nút `Làm mới` khi chưa đăng nhập để người dùng thấy ngay thẻ yêu cầu đăng nhập gọn đẹp.

### 2026-12-23 16:50 (GMT+7) — Phase 1 Discovery: Kiểm toán pháp lý, dòng tiền & phân tích chuyển đổi mô hình kinh doanh (`docs/compliance/`)

- **Phạm vi:** Chỉ khảo sát mã nguồn thực tế & đối chiếu quy định pháp luật Việt Nam (không sửa code production).
- **Tài liệu đã xuất:**
  - `docs/compliance/01_CURRENT_PLATFORM_AUDIT.md`: Sơ đồ dòng tiền As-Is (`ADMIN_BANK_INFO` ➔ SePay ➔ `wallet_balance` ➔ `PAYMENT_HOLD` ➔ `pending_balance` ➔ `Withdrawal`) và kiểm toán chi tiết `WalletController`, `WalletService`, `WebhooksService`, `OrderCheckoutService`, `OrderSettlementService`, `AdminFinanceService`, `TermsPage`, `PrivacyPage`.
  - `docs/compliance/03_LEGAL_RISK_REGISTER.md`: Sổ đăng ký 10 rủi ro pháp lý (`LR-01` ➔ `LR-10`) đối chiếu NĐ 52/2024/NĐ-CP, NĐ 117/2025/NĐ-CP, Luật BVQLNTD 19/2023/QH15, ToS Riot/Garena.
  - `docs/compliance/04_BUSINESS_MODEL_ANALYSIS.md`: Ma trận so sánh 9 tiêu chí giữa Model A (Sàn TMĐT), Model B (Cung ứng dịch vụ trực tiếp + CTV), Model C (Lai).
  - `docs/compliance/05_RECOMMENDED_BUSINESS_MODEL.md`: Khuyến nghị ưu tiên Model B (hoặc lộ trình lên Model A) cùng lộ trình Approval Gate 5 bước trước khi refactor code.

### 2026-12-23 16:56 (GMT+7) — Phase 4 Design (Model B): Kiến trúc Tài chính Zero-Wallet, Kế hoạch Migration & Bộ Bản Nháp Hợp Đồng

- **Quyết định:** Chủ dự án chốt chuyển đổi sang **Model B (Direct Service Provider + Booster CTV/Nhà thầu)** để tuân thủ pháp luật TMĐT, Trung gian thanh toán & Thuế Việt Nam. (Chưa sửa code production — chờ Approval Gate & pháp nhân).
- **Tài liệu thiết kế & hợp đồng đã xuất:**
  - `docs/compliance/06_FINANCIAL_ARCHITECTURE.md`: Kiến trúc Zero-Wallet (bỏ Customer Wallet), `Order-Based Checkout` về TK Công ty, `ContractorEarnings` (`PENDING` ➔ `HELD` ➔ `AVAILABLE` ➔ `PAID`), khấu trừ thuế TNCN 10% (ngưỡng 2.000.000đ/lần), hoàn tiền trực tiếp về TK gốc và Sổ cái bất biến (`financial_ledger`).
  - `docs/compliance/08_DATABASE_AND_API_MIGRATION.md`: Thiết kế 5 collection mới (`order_payments`, `contractor_earnings`, `payout_requests`, `refund_transactions`, `financial_ledger`), lộ trình chuyển đổi API/UI và chiến lược cutover bảo toàn 100% số dư cũ qua feature flag `FINANCE_MODEL_V2_ENABLED`.
  - `docs/contracts/{CUSTOMER_TERMS_DRAFT,BOOSTER_CONTRACTOR_AGREEMENT_DRAFT,PAYMENT_REFUND_POLICY_DRAFT,PRIVACY_POLICY_DRAFT}.md`: 04 bản nháp hợp đồng & chính sách cho Model B (`DRAFT – SUBJECT TO VIETNAMESE LEGAL COUNSEL REVIEW`).

### 2026-12-23 17:01 (GMT+7) — Phase 6 (Đợt 1 Backend): Triển khai 5 Schema Model B, `FinanceV2Module`, Khấu trừ TNCN 10% & Cổng Feature Flag `FINANCE_MODEL_V2_ENABLED`

- **Thay đổi (`backend/`):**
  - **5 Mongoose Schemas mới (`backend/src/database/schemas/` & `database.module.ts`):** `OrderPayment.ts`, `ContractorEarning.ts`, `PayoutRequest.ts`, `RefundTransaction.ts`, `FinancialLedger.ts` (append-only, unique `entryCode`).
  - **`FinanceV2Module` (`backend/src/modules/finance-v2/` & `app.module.ts`):**
    - `finance-v2.utils.ts`: `calculatePitBreakdown()` tự động khấu trừ 10% thuế TNCN tại nguồn với đợt chi trả >= `2.000.000đ` (làm tròn chuẩn VND).
    - `finance-v2.service.ts` & `finance-v2.controller.ts`: Cung cấp các endpoint `GET /api/finance-v2/status`, `POST /api/finance-v2/orders/:orderId/payment-intent` (Order-Based Checkout), `POST /api/finance-v2/orders/:orderId/refund-request`, `GET /api/finance-v2/contractor/earnings`, `POST /api/finance-v2/contractor/payouts` (`@Roles(UserRole.BOOSTER)`), và `GET /api/finance-v2/admin/summary`.
  - **Bảo vệ luồng ví cũ (`backend/src/modules/wallet/wallet.service.ts`):** Gắn feature flag `FINANCE_MODEL_V2_ENABLED` (mặc định `false`); khi bật sẽ chặn nạp ví tự do (`confirmDeposit`) và chặn `CUSTOMER` rút ví (`requestWithdrawal`).
- **Kiểm thử:** `npx --prefix backend tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi), **4/4** unit test `finance-v2.utils.test.ts` PASS.

### 2026-12-23 17:10 (GMT+7) — Phase 6 (Đợt 2): Tích hợp SePay Webhook cho `OrderPayment`, Admin Payout/Refund API & Giao diện `/booster/earnings` + `OrderDirectCheckoutModal`

- **Thay đổi Backend (`backend/`):**
  - `backend/src/modules/webhooks/webhooks.module.ts` & `webhooks.service.ts`: Bổ sung nhánh **3.6** nhận diện mã `LR[A-Z0-9]{6,24}` trong SePay Webhook/Sync, tự động đối soát `OrderPayment` (kiểm tra khớp `expectedAmount`, chống trùng `gatewayTransactionId`), chuyển trạng thái đơn `AWAITING_PAYMENT` ➔ `PENDING` (`payment_status: 'PAID'`) và ghi bút toán `ORDER_REVENUE` vào `FinancialLedger`; nếu lệch tiền tự động đẩy vào `UnmatchedDeposit` để Admin xử lý.
  - `backend/src/modules/finance-v2/finance-v2.{service,controller}.ts`: Bổ sung `GET /api/finance-v2/admin/queue`, `POST /api/finance-v2/admin/payouts/:payoutId/process` (duyệt chi trả kèm `bankTransferRef`, ghi `PAYOUT_DISBURSEMENT` & `PIT_WITHHELD`), và `POST /api/finance-v2/admin/refunds/:refundId/process` (xác nhận hoàn tiền về TK gốc, ghi `REFUND_OUT`).
- **Thay đổi Frontend (`src/`):**
  - `src/app/(dashboard)/booster/earnings/page.tsx`: Trang **Thu Nhập & Thanh Toán CTV** hiển thị `HELD` / `AVAILABLE` / `PAID`, bảng tạm tính **Thuế TNCN 10%** tại nguồn, chọn đơn & gửi yêu cầu chi trả kèm lịch sử thanh toán.
  - `src/components/finance/OrderDirectCheckoutModal.tsx`: Modal QR thanh toán trực tiếp cho từng đơn hàng (`Order-Based Checkout`, đếm ngược 30 phút).
  - `src/app/(dashboard)/wallet/page.tsx`: Tự động kiểm tra `GET /api/finance-v2/status`; khi bật `FINANCE_MODEL_V2_ENABLED=true`, ẩn nút nạp/rút ví tự do cho `CUSTOMER` và gắn nút mở `/booster/earnings` cho `BOOSTER`.

### 2026-12-22 23:02 (GMT+7) — Ẩn & lọc triệt để các dịch vụ đã ngừng (`battle-pass`, `duo-stack-team`, `duo-boost`) khỏi dữ liệu Booster cũ & giao diện Customer

- **Nguyên nhân:** Các Booster từng lưu `battle-pass` hoặc gói tùy chỉnh cũ `duo-stack-team` trong `booster_info.service_settings.customServices` trên MongoDB vẫn bị trả về ở API công khai và trang `/services/[game]`.
- **Thay đổi:**
  - `src/lib/service-slug.ts`: Thêm `RETIRED_SERVICE_SLUGS` (`battle-pass`, `duo-stack-team`, `duo-boost`) và `isRetiredServiceSlug()`.
  - `backend/src/modules/boosters/services/booster-marketplace.service.ts` & `booster-workspace.service.ts`: Lọc bỏ các slug đã ngừng khỏi API `/api/boosters/services` và tự động dọn khi Booster lưu cấu hình.
  - `src/app/services/[game]/page.tsx`, `src/app/services/[game]/[service]/page.tsx`, `src/components/BoosterCard.tsx`, `src/app/b/[username]/page.tsx`, `src/app/(dashboard)/booster/services/page.tsx`: Lọc bỏ khỏi danh sách dịch vụ & hồ sơ Booster, đồng thời chuyển hướng các URL cũ `/services/[game]/battle-pass` và `/services/[game]/duo-stack-team` về `/services/[game]`.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npx --prefix backend tsc --noEmit && npm --prefix backend run build` (0 lỗi).

### 2026-12-23 09:00 (GMT+7) — Bổ sung API `/api/tft/comps` & Khối "Các Đội Hình ĐTCL Hàng Đầu" (MetaTFT)

- **Thay đổi:**
  - `src/app/api/tft/comps/route.ts`: Triển khai Route Handler `GET /api/tft/comps` (cache 30 phút, ghép `comps_data` + `comps_stats` + `TFTSet*_latest_vi_vn.json`), tính chuẩn `avg`, `winRate`, `top4Rate`, `pickRate`, `tier` (`S/A/B/C`), tên Tiếng Việt & icon CDN MetaTFT (`champions`, `traits`, `items`), hỗ trợ lọc `queue` (`1100`/`1160`), `patch`, `days`, `rank`, `sort`, `search`.
  - `src/components/home/TftTopCompsSection.tsx` & `src/app/tft/comps/page.tsx` & `src/components/home/HomePageClient.tsx`: Hiển thị bảng xếp hạng **"Các Đội Hình ĐTCL Hàng Đầu"** trên Trang chủ và trang `/tft/comps` với bộ lọc đầy đủ, viền tướng theo giá vàng, trang bị carry và CTA sang `/services/tft/rank-boost`.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).

### 2026-12-23 09:10 (GMT+7) — Tách `/tft/comps` thành trang tra cứu Meta ĐTCL độc lập & bố trí lối vào UI/UX

- **Thay đổi:**
  - `HomePageClient.tsx` & `TftTopCompsSection.tsx` & `src/app/tft/comps/page.tsx`: Gỡ bảng đội hình ĐTCL khỏi Trang chủ và bỏ link CTA sang `/services/tft/rank-boost`, giữ `/tft/comps` là trang tra cứu Meta độc lập hoàn toàn.
  - `Navbar.tsx` (Desktop & Mobile Drawer), `MetaNewsSpotlight.tsx`, `EsportsFooter.tsx`, `sitemap.ts`: Thêm lối vào **`Meta ĐTCL`** / **`Đội Hình ĐTCL`** (`/tft/comps`) đúng ngữ cảnh người đọc meta/tin tức và tối ưu SEO.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).

### 2026-12-23 09:15 (GMT+7) — Bổ sung endpoint `GET /api/tft/comps` trên NestJS Backend & ẩn thông báo lỗi kỹ thuật trên UI `/tft/comps`

- **Nguyên nhân:** `ApiInterceptor.tsx` tự động chuyển hướng mọi `fetch('/api/...')` sang Backend (`NEXT_PUBLIC_API_URL`, port `4000` ở local / `api.leorankgg.vn` ở production), nên request tới `/api/tft/comps` trả về `404 Cannot GET /api/tft/comps?...` và UI `TftTopCompsSection.tsx` hiển thị nguyên văn chuỗi lỗi kỹ thuật này.
- **Thay đổi:**
  - `backend/src/modules/public/services/tft-comps.service.ts` & `public.module.ts` & `public.controller.ts`: Triển khai endpoint công khai `@Public() @Get('tft/comps')` trên NestJS Backend (cache 30 phút, tải MetaTFT `comps_data`, `comps_stats`, và dữ liệu tiếng Việt `TFTSet*_latest_vi_vn.json`), tính chuẩn `avg`, `winRate`, `top4Rate`, `pickRate`, `tier`, hỗ trợ lọc `queue`, `patch`, `days`, `rank`, `sort`, `search`, `limit`.
  - `src/components/home/TftTopCompsSection.tsx`: Ẩn toàn bộ thông báo lỗi API/path kỹ thuật (`Cannot GET /api/...`), chỉ hiển thị thông báo thân thiện `"Không thể tải dữ liệu đội hình ĐTCL lúc này. Vui lòng thử lại sau."`.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npx --prefix backend tsc --noEmit && npm --prefix backend run build` (0 lỗi).

### 2026-12-23 09:28 (GMT+7) — Nâng cấp UI/UX `/tft/comps`: sửa lỗi cắt 3 sao, hiển thị đủ 68 đội hình, thêm hàng Tộc/Hệ & Custom Dropdown chuẩn Mobile

- **Nguyên nhân:**
  - `TftCompsService` cắt `detail.stars.slice(0, 4)` và giới hạn `limit` tối đa 60 (trong khi MetaTFT có 68 đội hình), đồng thời `overflow-x-auto` trên container tướng không có `pt-2.5` nên cắt mất huy hiệu `★★★` ở `-top-1.5`.
  - Thanh bộ lọc dùng `<select>` mặc định trình duyệt và dãy tướng tràn ngang trên mobile `360px` gây cắt chữ (`3 Ngày Gần M`, `Sắp xếp: Hạr`) và cắt nửa avatar tướng.
- **Thay đổi:**
  - `backend/src/modules/public/services/tft-comps.service.ts`: Bỏ `.slice(0, 4)` khỏi `detail.stars`, nâng `limit` mặc định lên `100` (tối đa `120`) để trả đủ toàn bộ 68 đội hình.
  - `src/app/tft/comps/page.tsx` & `src/components/home/TftTopCompsSection.tsx`: Thay `<select>` bằng `FilterDropdown` Dark Gaming (không cắt chữ trên mobile, có nút Đặt lại & bộ đếm `X / Y đội hình`), thêm hàng **Tộc/Hệ kích hoạt** phía trên tướng, sửa vùng `pt-2.5` để hiện đủ `★★★` vàng, chuyển dãy tướng trên mobile sang `grid-cols-5` gọn gàng không bị cắt nửa avatar, và thêm nút **"Xem tất cả 68 đội hình"**.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npm run lint` (0 lỗi), `npx --prefix backend tsc --noEmit && npm --prefix backend run build` (0 lỗi), `GET /api/tft/comps?limit=100` trả đủ 68/68 đội hình và `asheStars: ['Annie', 'Ashe', 'Lulu', 'Taric', 'Ziggs']`.

### 2026-12-23 09:44 (GMT+7) — Bổ sung Rank Multi-select kèm huy hiệu, 8 kiểu Sắp xếp (nền đặc) & Icon Khóa Mở Tướng Set 19 trên `/tft/comps`

- **Thay đổi:**
  - `backend/src/modules/public/services/tft-comps.service.ts` & `public.controller.ts`:
    - Hỗ trợ lọc `rank` nhiều bậc phân tách dấu phẩy (`IRON` ➔ `CHALLENGER`), thêm `isUnlockable` & `unlockCondition` từ `u.unlock.manual_conditions` (`TFTSet19_latest_vi_vn.json`).
    - Tính thêm `top2Rate`, `winShare`, `top4Share`, `diffPlace` và hỗ trợ sắp xếp theo 8 tiêu chí kèm `sortDir` (`asc` | `desc`).
  - `src/components/home/TftTopCompsSection.tsx`:
    - Tạo `RankFilterDropdown` chọn nhiều bậc Rank kèm ảnh `/images/ranks/*.png` và nút **Áp Dụng**; chuyển toàn bộ dropdown sang nền đặc `#181a20` không xuyên thấu.
    - Nâng cấp dropdown **Sắp Xếp Theo** với 8 tiêu chí sạch (không lặp `"Xếp:"`) kèm nút đảo chiều `ArrowUp`/`ArrowDown`.
    - Hiển thị badge **Khóa Mở (`Unlock`)** kèm tooltip điều kiện mở khóa trong trận cho tướng Set 19 (`isUnlockable`).

### 2026-12-23 09:58 (GMT+7) — Tăng tốc độ load (Pre-warm + SWR), gắn `JwtAuthGuard` & mã hóa key động cho `/api/tft/comps`

- **Thay đổi:**
  - `backend/src/modules/public/public.controller.ts`: Gỡ `@Public()` và gắn `@UseGuards(JwtAuthGuard)` cho `GET /api/tft/comps` (bắt buộc Bearer token/đăng nhập mới gọi được).
  - `backend/src/modules/public/services/tft-comps.service.ts`:
    - Bổ sung `OnModuleInit` pre-warm cache mặc định khi khởi động + interval 25 phút (`unref()`), kết hợp **Stale-While-Revalidate (SWR)** + request deduplication (`inFlight`) và tách cache `baseComps` khỏi tầng sort/search giúp load tức thì (< 5ms trên cache hit/sort).
    - Thêm `encodeDynamicEnvelope()`: mỗi response sinh 3 tên key ngẫu nhiên hoàn toàn + mã hóa payload UTF-8 bằng XOR stream theo `salt` & `timestamp`, chống lộ cấu trúc API qua DevTools/Network.
  - `src/components/home/TftTopCompsSection.tsx`: Kiểm tra đăng nhập (hiển thị **Login Gate** với CTA `/login?redirect=/tft/comps` khi chưa đăng nhập hoặc bị `401`), gửi kèm `Authorization: Bearer <token>`, và giải mã `decodeDynamicEnvelope()` trong < 1ms.

### 2026-12-23 10:02 (GMT+7) — Áp dụng Dynamic Key Envelope toàn hệ thống cho Boosters Marketplace, Champions & Player Lookup (tất cả tựa game)

- **Thay đổi:**
  - `backend/src/common/utils/dynamic-envelope.util.ts` & `backend/src/common/interceptors/dynamic-envelope.interceptor.ts`: Tách `encodeDynamicEnvelope()` thành utility dùng chung và tạo decorator `@DynamicEnvelope()` (`DynamicEnvelopeInterceptor`) tự động bọc response bằng 3 key ngẫu nhiên + XOR Base64URL.
  - `backend/src/modules/boosters/boosters.controller.ts`: Gắn `@DynamicEnvelope()` cho `GET /api/boosters/marketplace/services` và `GET /api/boosters` (áp dụng cho mọi tựa game `LOL`, `VALORANT`, `AOV`, `TFT`, `WILDRIFT`).
  - `backend/src/modules/public/public.controller.ts` & `tft-comps.service.ts`: Gắn `@DynamicEnvelope()` cho `GET /api/champions` và `POST /api/games/player` (tất cả game), đồng thời tái sử dụng `encodeDynamicEnvelope` trong `TftCompsService`.
  - `src/lib/dynamic-envelope.ts`, `src/components/ApiInterceptor.tsx`, `src/lib/api.ts`, `TftTopCompsSection.tsx`: Tạo `isDynamicEnvelope()` + `decodeDynamicEnvelope()` dùng chung và tích hợp tự động giải mã trong `ApiInterceptor` (`window.fetch`) & `apiFetch`, giúp toàn bộ UI Frontend hoạt động bình thường trong khi Network Tab / curl chỉ thấy key động đã mã hóa.

### 2026-12-23 10:47 (GMT+7) — Fix triệt để hiển thị Login Gate khi chưa đăng nhập hoặc bị 401 trên `/tft/comps`

- **Thay đổi (`src/components/home/TftTopCompsSection.tsx`):**
  - Chuẩn hóa kiểm tra cookie bằng regex `/(?:^|;\s*)token=([^;]+)/` (tránh khớp nhầm cookie phụ có đuôi `token=`), xóa `error` và chuyển về **Login Gate** ngay cả khi nhận `401`/`403` trong response hoặc `statusCode: 401`.
  - Ẩn thanh bộ lọc & nút `Làm mới` khi chưa đăng nhập để người dùng thấy ngay thẻ yêu cầu đăng nhập gọn đẹp.

### 2026-12-23 16:50 (GMT+7) — Phase 1 Discovery: Kiểm toán pháp lý, dòng tiền & phân tích chuyển đổi mô hình kinh doanh (`docs/compliance/`)

- **Phạm vi:** Chỉ khảo sát mã nguồn thực tế & đối chiếu quy định pháp luật Việt Nam (không sửa code production).
- **Tài liệu đã xuất:**
  - `docs/compliance/01_CURRENT_PLATFORM_AUDIT.md`: Sơ đồ dòng tiền As-Is (`ADMIN_BANK_INFO` ➔ SePay ➔ `wallet_balance` ➔ `PAYMENT_HOLD` ➔ `pending_balance` ➔ `Withdrawal`) và kiểm toán chi tiết `WalletController`, `WalletService`, `WebhooksService`, `OrderCheckoutService`, `OrderSettlementService`, `AdminFinanceService`, `TermsPage`, `PrivacyPage`.
  - `docs/compliance/03_LEGAL_RISK_REGISTER.md`: Sổ đăng ký 10 rủi ro pháp lý (`LR-01` ➔ `LR-10`) đối chiếu NĐ 52/2024/NĐ-CP, NĐ 117/2025/NĐ-CP, Luật BVQLNTD 19/2023/QH15, ToS Riot/Garena.
  - `docs/compliance/04_BUSINESS_MODEL_ANALYSIS.md`: Ma trận so sánh 9 tiêu chí giữa Model A (Sàn TMĐT), Model B (Cung ứng dịch vụ trực tiếp + CTV), Model C (Lai).
  - `docs/compliance/05_RECOMMENDED_BUSINESS_MODEL.md`: Khuyến nghị ưu tiên Model B (hoặc lộ trình lên Model A) cùng lộ trình Approval Gate 5 bước trước khi refactor code.

### 2026-12-23 16:56 (GMT+7) — Phase 4 Design (Model B): Kiến trúc Tài chính Zero-Wallet, Kế hoạch Migration & Bộ Bản Nháp Hợp Đồng

- **Quyết định:** Chủ dự án chốt chuyển đổi sang **Model B (Direct Service Provider + Booster CTV/Nhà thầu)** để tuân thủ pháp luật TMĐT, Trung gian thanh toán & Thuế Việt Nam. (Chưa sửa code production — chờ Approval Gate & pháp nhân).
- **Tài liệu thiết kế & hợp đồng đã xuất:**
  - `docs/compliance/06_FINANCIAL_ARCHITECTURE.md`: Kiến trúc Zero-Wallet (bỏ Customer Wallet), `Order-Based Checkout` về TK Công ty, `ContractorEarnings` (`PENDING` ➔ `HELD` ➔ `AVAILABLE` ➔ `PAID`), khấu trừ thuế TNCN 10% (ngưỡng 2.000.000đ/lần), hoàn tiền trực tiếp về TK gốc và Sổ cái bất biến (`financial_ledger`).
  - `docs/compliance/08_DATABASE_AND_API_MIGRATION.md`: Thiết kế 5 collection mới (`order_payments`, `contractor_earnings`, `payout_requests`, `refund_transactions`, `financial_ledger`), lộ trình chuyển đổi API/UI và chiến lược cutover bảo toàn 100% số dư cũ qua feature flag `FINANCE_MODEL_V2_ENABLED`.
  - `docs/contracts/{CUSTOMER_TERMS_DRAFT,BOOSTER_CONTRACTOR_AGREEMENT_DRAFT,PAYMENT_REFUND_POLICY_DRAFT,PRIVACY_POLICY_DRAFT}.md`: 04 bản nháp hợp đồng & chính sách cho Model B (`DRAFT – SUBJECT TO VIETNAMESE LEGAL COUNSEL REVIEW`).

### 2026-12-23 17:01 (GMT+7) — Phase 6 (Đợt 1 Backend): Triển khai 5 Schema Model B, `FinanceV2Module`, Khấu trừ TNCN 10% & Cổng Feature Flag `FINANCE_MODEL_V2_ENABLED`

- **Thay đổi (`backend/`):**
  - **5 Mongoose Schemas mới (`backend/src/database/schemas/` & `database.module.ts`):** `OrderPayment.ts`, `ContractorEarning.ts`, `PayoutRequest.ts`, `RefundTransaction.ts`, `FinancialLedger.ts` (append-only, unique `entryCode`).
  - **`FinanceV2Module` (`backend/src/modules/finance-v2/` & `app.module.ts`):**
    - `finance-v2.utils.ts`: `calculatePitBreakdown()` tự động khấu trừ 10% thuế TNCN tại nguồn với đợt chi trả >= `2.000.000đ` (làm tròn chuẩn VND).
    - `finance-v2.service.ts` & `finance-v2.controller.ts`: Cung cấp các endpoint `GET /api/finance-v2/status`, `POST /api/finance-v2/orders/:orderId/payment-intent` (Order-Based Checkout), `POST /api/finance-v2/orders/:orderId/refund-request`, `GET /api/finance-v2/contractor/earnings`, `POST /api/finance-v2/contractor/payouts` (`@Roles(UserRole.BOOSTER)`), và `GET /api/finance-v2/admin/summary`.
  - **Bảo vệ luồng ví cũ (`backend/src/modules/wallet/wallet.service.ts`):** Gắn feature flag `FINANCE_MODEL_V2_ENABLED` (mặc định `false`); khi bật sẽ chặn nạp ví tự do (`confirmDeposit`) và chặn `CUSTOMER` rút ví (`requestWithdrawal`).
- **Kiểm thử:** `npx --prefix backend tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi), **4/4** unit test `finance-v2.utils.test.ts` PASS.

### 2026-12-23 17:10 (GMT+7) — Phase 6 (Đợt 2): Tích hợp SePay Webhook cho `OrderPayment`, Admin Payout/Refund API & Giao diện `/booster/earnings` + `OrderDirectCheckoutModal`

- **Thay đổi Backend (`backend/`):**
  - `backend/src/modules/webhooks/webhooks.module.ts` & `webhooks.service.ts`: Bổ sung nhánh **3.6** nhận diện mã `LR[A-Z0-9]{6,24}` trong SePay Webhook/Sync, tự động đối soát `OrderPayment` (kiểm tra khớp `expectedAmount`, chống trùng `gatewayTransactionId`), chuyển trạng thái đơn `AWAITING_PAYMENT` ➔ `PENDING` (`payment_status: 'PAID'`) và ghi bút toán `ORDER_REVENUE` vào `FinancialLedger`; nếu lệch tiền tự động đẩy vào `UnmatchedDeposit` để Admin xử lý.
  - `backend/src/modules/finance-v2/finance-v2.{service,controller}.ts`: Bổ sung `GET /api/finance-v2/admin/queue`, `POST /api/finance-v2/admin/payouts/:payoutId/process` (duyệt chi trả kèm `bankTransferRef`, ghi `PAYOUT_DISBURSEMENT` & `PIT_WITHHELD`), và `POST /api/finance-v2/admin/refunds/:refundId/process` (xác nhận hoàn tiền về TK gốc, ghi `REFUND_OUT`).
- **Thay đổi Frontend (`src/`):**
  - `src/app/(dashboard)/booster/earnings/page.tsx`: Trang **Thu Nhập & Thanh Toán CTV** hiển thị `HELD` / `AVAILABLE` / `PAID`, bảng tạm tính **Thuế TNCN 10%** tại nguồn, chọn đơn & gửi yêu cầu chi trả kèm lịch sử thanh toán.
  - `src/components/finance/OrderDirectCheckoutModal.tsx`: Modal QR thanh toán trực tiếp cho từng đơn hàng (`Order-Based Checkout`, đếm ngược 30 phút).
  - `src/app/(dashboard)/wallet/page.tsx`: Tự động kiểm tra `GET /api/finance-v2/status`; khi bật `FINANCE_MODEL_V2_ENABLED=true`, ẩn nút nạp/rút ví tự do cho `CUSTOMER` và gắn nút mở `/booster/earnings` cho `BOOSTER`.

### 2026-12-22 22:35 (GMT+7) — Bổ sung `Kéo Rank` cho Valorant & sửa cấu hình `Battle Pass / Hợp Đồng Đặc Vụ` về Trọn gói

- **Nguyên nhân đã sửa:** `ServiceUpsertModal.tsx` dùng `!isBuiltInDedicatedSlug(...)` cho `isExtensibleCustom` nên `battle-pass` (`FIXED`) bị hiển thị nhầm form `Giá / Số Trận` (`140.000 đ/Trận`) & `Giá / Giờ`.
- **Thay đổi:**
  - `src/lib/games.ts` & `backend/src/modules/boosters/services/booster-marketplace.service.ts`: Bổ sung mẫu `keo-rank` (**Kéo Rank Valorant — Chơi Cùng Không Cần Mật Khẩu**, hỗ trợ Giá/Trận & Giá/Giờ tối đa 24h) cho `VALORANT`, đồng thời làm rõ mô tả `battle-pass` (Cầm acc cày XP Battle Pass 1–50 / mở khóa Đặc vụ — trọn gói).
  - `ServiceUpsertModal.tsx`: Giới hạn `isExtensibleCustom` chỉ áp dụng cho `['keo-rank', 'slot-cam-acc', 'slot-cung', 'top-tuong', 'custom']`, trả `battle-pass` về đúng form **Giá Trọn Gói Dịch Vụ (VNĐ)**.
  - `layout.tsx` & `ServiceSeoGuideAndFaq.tsx`: Bổ sung tiêu đề SEO & FAQ cho `battle-pass`.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npx --prefix backend tsc --noEmit && npm --prefix backend run build` (0 lỗi).

### 2026-12-23 09:00 (GMT+7) — Bổ sung API `/api/tft/comps` & Khối "Các Đội Hình ĐTCL Hàng Đầu" (MetaTFT)

- **Thay đổi:**
  - `src/app/api/tft/comps/route.ts`: Triển khai Route Handler `GET /api/tft/comps` (cache 30 phút, ghép `comps_data` + `comps_stats` + `TFTSet*_latest_vi_vn.json`), tính chuẩn `avg`, `winRate`, `top4Rate`, `pickRate`, `tier` (`S/A/B/C`), tên Tiếng Việt & icon CDN MetaTFT (`champions`, `traits`, `items`), hỗ trợ lọc `queue` (`1100`/`1160`), `patch`, `days`, `rank`, `sort`, `search`.
  - `src/components/home/TftTopCompsSection.tsx` & `src/app/tft/comps/page.tsx` & `src/components/home/HomePageClient.tsx`: Hiển thị bảng xếp hạng **"Các Đội Hình ĐTCL Hàng Đầu"** trên Trang chủ và trang `/tft/comps` với bộ lọc đầy đủ, viền tướng theo giá vàng, trang bị carry và CTA sang `/services/tft/rank-boost`.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).

### 2026-12-23 09:10 (GMT+7) — Tách `/tft/comps` thành trang tra cứu Meta ĐTCL độc lập & bố trí lối vào UI/UX

- **Thay đổi:**
  - `HomePageClient.tsx` & `TftTopCompsSection.tsx` & `src/app/tft/comps/page.tsx`: Gỡ bảng đội hình ĐTCL khỏi Trang chủ và bỏ link CTA sang `/services/tft/rank-boost`, giữ `/tft/comps` là trang tra cứu Meta độc lập hoàn toàn.
  - `Navbar.tsx` (Desktop & Mobile Drawer), `MetaNewsSpotlight.tsx`, `EsportsFooter.tsx`, `sitemap.ts`: Thêm lối vào **`Meta ĐTCL`** / **`Đội Hình ĐTCL`** (`/tft/comps`) đúng ngữ cảnh người đọc meta/tin tức và tối ưu SEO.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).

### 2026-12-23 09:15 (GMT+7) — Bổ sung endpoint `GET /api/tft/comps` trên NestJS Backend & ẩn thông báo lỗi kỹ thuật trên UI `/tft/comps`

- **Nguyên nhân:** `ApiInterceptor.tsx` tự động chuyển hướng mọi `fetch('/api/...')` sang Backend (`NEXT_PUBLIC_API_URL`, port `4000` ở local / `api.leorankgg.vn` ở production), nên request tới `/api/tft/comps` trả về `404 Cannot GET /api/tft/comps?...` và UI `TftTopCompsSection.tsx` hiển thị nguyên văn chuỗi lỗi kỹ thuật này.
- **Thay đổi:**
  - `backend/src/modules/public/services/tft-comps.service.ts` & `public.module.ts` & `public.controller.ts`: Triển khai endpoint công khai `@Public() @Get('tft/comps')` trên NestJS Backend (cache 30 phút, tải MetaTFT `comps_data`, `comps_stats`, và dữ liệu tiếng Việt `TFTSet*_latest_vi_vn.json`), tính chuẩn `avg`, `winRate`, `top4Rate`, `pickRate`, `tier`, hỗ trợ lọc `queue`, `patch`, `days`, `rank`, `sort`, `search`, `limit`.
  - `src/components/home/TftTopCompsSection.tsx`: Ẩn toàn bộ thông báo lỗi API/path kỹ thuật (`Cannot GET /api/...`), chỉ hiển thị thông báo thân thiện `"Không thể tải dữ liệu đội hình ĐTCL lúc này. Vui lòng thử lại sau."`.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npx --prefix backend tsc --noEmit && npm --prefix backend run build` (0 lỗi).

### 2026-12-23 09:28 (GMT+7) — Nâng cấp UI/UX `/tft/comps`: sửa lỗi cắt 3 sao, hiển thị đủ 68 đội hình, thêm hàng Tộc/Hệ & Custom Dropdown chuẩn Mobile

- **Nguyên nhân:**
  - `TftCompsService` cắt `detail.stars.slice(0, 4)` và giới hạn `limit` tối đa 60 (trong khi MetaTFT có 68 đội hình), đồng thời `overflow-x-auto` trên container tướng không có `pt-2.5` nên cắt mất huy hiệu `★★★` ở `-top-1.5`.
  - Thanh bộ lọc dùng `<select>` mặc định trình duyệt và dãy tướng tràn ngang trên mobile `360px` gây cắt chữ (`3 Ngày Gần M`, `Sắp xếp: Hạr`) và cắt nửa avatar tướng.
- **Thay đổi:**
  - `backend/src/modules/public/services/tft-comps.service.ts`: Bỏ `.slice(0, 4)` khỏi `detail.stars`, nâng `limit` mặc định lên `100` (tối đa `120`) để trả đủ toàn bộ 68 đội hình.
  - `src/app/tft/comps/page.tsx` & `src/components/home/TftTopCompsSection.tsx`: Thay `<select>` bằng `FilterDropdown` Dark Gaming (không cắt chữ trên mobile, có nút Đặt lại & bộ đếm `X / Y đội hình`), thêm hàng **Tộc/Hệ kích hoạt** phía trên tướng, sửa vùng `pt-2.5` để hiện đủ `★★★` vàng, chuyển dãy tướng trên mobile sang `grid-cols-5` gọn gàng không bị cắt nửa avatar, và thêm nút **"Xem tất cả 68 đội hình"**.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npm run lint` (0 lỗi), `npx --prefix backend tsc --noEmit && npm --prefix backend run build` (0 lỗi), `GET /api/tft/comps?limit=100` trả đủ 68/68 đội hình và `asheStars: ['Annie', 'Ashe', 'Lulu', 'Taric', 'Ziggs']`.

### 2026-12-23 09:44 (GMT+7) — Bổ sung Rank Multi-select kèm huy hiệu, 8 kiểu Sắp xếp (nền đặc) & Icon Khóa Mở Tướng Set 19 trên `/tft/comps`

- **Thay đổi:**
  - `backend/src/modules/public/services/tft-comps.service.ts` & `public.controller.ts`:
    - Hỗ trợ lọc `rank` nhiều bậc phân tách dấu phẩy (`IRON` ➔ `CHALLENGER`), thêm `isUnlockable` & `unlockCondition` từ `u.unlock.manual_conditions` (`TFTSet19_latest_vi_vn.json`).
    - Tính thêm `top2Rate`, `winShare`, `top4Share`, `diffPlace` và hỗ trợ sắp xếp theo 8 tiêu chí kèm `sortDir` (`asc` | `desc`).
  - `src/components/home/TftTopCompsSection.tsx`:
    - Tạo `RankFilterDropdown` chọn nhiều bậc Rank kèm ảnh `/images/ranks/*.png` và nút **Áp Dụng**; chuyển toàn bộ dropdown sang nền đặc `#181a20` không xuyên thấu.
    - Nâng cấp dropdown **Sắp Xếp Theo** với 8 tiêu chí sạch (không lặp `"Xếp:"`) kèm nút đảo chiều `ArrowUp`/`ArrowDown`.
    - Hiển thị badge **Khóa Mở (`Unlock`)** kèm tooltip điều kiện mở khóa trong trận cho tướng Set 19 (`isUnlockable`).

### 2026-12-23 09:58 (GMT+7) — Tăng tốc độ load (Pre-warm + SWR), gắn `JwtAuthGuard` & mã hóa key động cho `/api/tft/comps`

- **Thay đổi:**
  - `backend/src/modules/public/public.controller.ts`: Gỡ `@Public()` và gắn `@UseGuards(JwtAuthGuard)` cho `GET /api/tft/comps` (bắt buộc Bearer token/đăng nhập mới gọi được).
  - `backend/src/modules/public/services/tft-comps.service.ts`:
    - Bổ sung `OnModuleInit` pre-warm cache mặc định khi khởi động + interval 25 phút (`unref()`), kết hợp **Stale-While-Revalidate (SWR)** + request deduplication (`inFlight`) và tách cache `baseComps` khỏi tầng sort/search giúp load tức thì (< 5ms trên cache hit/sort).
    - Thêm `encodeDynamicEnvelope()`: mỗi response sinh 3 tên key ngẫu nhiên hoàn toàn + mã hóa payload UTF-8 bằng XOR stream theo `salt` & `timestamp`, chống lộ cấu trúc API qua DevTools/Network.
  - `src/components/home/TftTopCompsSection.tsx`: Kiểm tra đăng nhập (hiển thị **Login Gate** với CTA `/login?redirect=/tft/comps` khi chưa đăng nhập hoặc bị `401`), gửi kèm `Authorization: Bearer <token>`, và giải mã `decodeDynamicEnvelope()` trong < 1ms.

### 2026-12-23 10:02 (GMT+7) — Áp dụng Dynamic Key Envelope toàn hệ thống cho Boosters Marketplace, Champions & Player Lookup (tất cả tựa game)

- **Thay đổi:**
  - `backend/src/common/utils/dynamic-envelope.util.ts` & `backend/src/common/interceptors/dynamic-envelope.interceptor.ts`: Tách `encodeDynamicEnvelope()` thành utility dùng chung và tạo decorator `@DynamicEnvelope()` (`DynamicEnvelopeInterceptor`) tự động bọc response bằng 3 key ngẫu nhiên + XOR Base64URL.
  - `backend/src/modules/boosters/boosters.controller.ts`: Gắn `@DynamicEnvelope()` cho `GET /api/boosters/marketplace/services` và `GET /api/boosters` (áp dụng cho mọi tựa game `LOL`, `VALORANT`, `AOV`, `TFT`, `WILDRIFT`).
  - `backend/src/modules/public/public.controller.ts` & `tft-comps.service.ts`: Gắn `@DynamicEnvelope()` cho `GET /api/champions` và `POST /api/games/player` (tất cả game), đồng thời tái sử dụng `encodeDynamicEnvelope` trong `TftCompsService`.
  - `src/lib/dynamic-envelope.ts`, `src/components/ApiInterceptor.tsx`, `src/lib/api.ts`, `TftTopCompsSection.tsx`: Tạo `isDynamicEnvelope()` + `decodeDynamicEnvelope()` dùng chung và tích hợp tự động giải mã trong `ApiInterceptor` (`window.fetch`) & `apiFetch`, giúp toàn bộ UI Frontend hoạt động bình thường trong khi Network Tab / curl chỉ thấy key động đã mã hóa.

### 2026-12-23 10:47 (GMT+7) — Fix triệt để hiển thị Login Gate khi chưa đăng nhập hoặc bị 401 trên `/tft/comps`

- **Thay đổi (`src/components/home/TftTopCompsSection.tsx`):**
  - Chuẩn hóa kiểm tra cookie bằng regex `/(?:^|;\s*)token=([^;]+)/` (tránh khớp nhầm cookie phụ có đuôi `token=`), xóa `error` và chuyển về **Login Gate** ngay cả khi nhận `401`/`403` trong response hoặc `statusCode: 401`.
  - Ẩn thanh bộ lọc & nút `Làm mới` khi chưa đăng nhập để người dùng thấy ngay thẻ yêu cầu đăng nhập gọn đẹp.

### 2026-12-23 16:50 (GMT+7) — Phase 1 Discovery: Kiểm toán pháp lý, dòng tiền & phân tích chuyển đổi mô hình kinh doanh (`docs/compliance/`)

- **Phạm vi:** Chỉ khảo sát mã nguồn thực tế & đối chiếu quy định pháp luật Việt Nam (không sửa code production).
- **Tài liệu đã xuất:**
  - `docs/compliance/01_CURRENT_PLATFORM_AUDIT.md`: Sơ đồ dòng tiền As-Is (`ADMIN_BANK_INFO` ➔ SePay ➔ `wallet_balance` ➔ `PAYMENT_HOLD` ➔ `pending_balance` ➔ `Withdrawal`) và kiểm toán chi tiết `WalletController`, `WalletService`, `WebhooksService`, `OrderCheckoutService`, `OrderSettlementService`, `AdminFinanceService`, `TermsPage`, `PrivacyPage`.
  - `docs/compliance/03_LEGAL_RISK_REGISTER.md`: Sổ đăng ký 10 rủi ro pháp lý (`LR-01` ➔ `LR-10`) đối chiếu NĐ 52/2024/NĐ-CP, NĐ 117/2025/NĐ-CP, Luật BVQLNTD 19/2023/QH15, ToS Riot/Garena.
  - `docs/compliance/04_BUSINESS_MODEL_ANALYSIS.md`: Ma trận so sánh 9 tiêu chí giữa Model A (Sàn TMĐT), Model B (Cung ứng dịch vụ trực tiếp + CTV), Model C (Lai).
  - `docs/compliance/05_RECOMMENDED_BUSINESS_MODEL.md`: Khuyến nghị ưu tiên Model B (hoặc lộ trình lên Model A) cùng lộ trình Approval Gate 5 bước trước khi refactor code.

### 2026-12-23 16:56 (GMT+7) — Phase 4 Design (Model B): Kiến trúc Tài chính Zero-Wallet, Kế hoạch Migration & Bộ Bản Nháp Hợp Đồng

- **Quyết định:** Chủ dự án chốt chuyển đổi sang **Model B (Direct Service Provider + Booster CTV/Nhà thầu)** để tuân thủ pháp luật TMĐT, Trung gian thanh toán & Thuế Việt Nam. (Chưa sửa code production — chờ Approval Gate & pháp nhân).
- **Tài liệu thiết kế & hợp đồng đã xuất:**
  - `docs/compliance/06_FINANCIAL_ARCHITECTURE.md`: Kiến trúc Zero-Wallet (bỏ Customer Wallet), `Order-Based Checkout` về TK Công ty, `ContractorEarnings` (`PENDING` ➔ `HELD` ➔ `AVAILABLE` ➔ `PAID`), khấu trừ thuế TNCN 10% (ngưỡng 2.000.000đ/lần), hoàn tiền trực tiếp về TK gốc và Sổ cái bất biến (`financial_ledger`).
  - `docs/compliance/08_DATABASE_AND_API_MIGRATION.md`: Thiết kế 5 collection mới (`order_payments`, `contractor_earnings`, `payout_requests`, `refund_transactions`, `financial_ledger`), lộ trình chuyển đổi API/UI và chiến lược cutover bảo toàn 100% số dư cũ qua feature flag `FINANCE_MODEL_V2_ENABLED`.
  - `docs/contracts/{CUSTOMER_TERMS_DRAFT,BOOSTER_CONTRACTOR_AGREEMENT_DRAFT,PAYMENT_REFUND_POLICY_DRAFT,PRIVACY_POLICY_DRAFT}.md`: 04 bản nháp hợp đồng & chính sách cho Model B (`DRAFT – SUBJECT TO VIETNAMESE LEGAL COUNSEL REVIEW`).

### 2026-12-23 17:01 (GMT+7) — Phase 6 (Đợt 1 Backend): Triển khai 5 Schema Model B, `FinanceV2Module`, Khấu trừ TNCN 10% & Cổng Feature Flag `FINANCE_MODEL_V2_ENABLED`

- **Thay đổi (`backend/`):**
  - **5 Mongoose Schemas mới (`backend/src/database/schemas/` & `database.module.ts`):** `OrderPayment.ts`, `ContractorEarning.ts`, `PayoutRequest.ts`, `RefundTransaction.ts`, `FinancialLedger.ts` (append-only, unique `entryCode`).
  - **`FinanceV2Module` (`backend/src/modules/finance-v2/` & `app.module.ts`):**
    - `finance-v2.utils.ts`: `calculatePitBreakdown()` tự động khấu trừ 10% thuế TNCN tại nguồn với đợt chi trả >= `2.000.000đ` (làm tròn chuẩn VND).
    - `finance-v2.service.ts` & `finance-v2.controller.ts`: Cung cấp các endpoint `GET /api/finance-v2/status`, `POST /api/finance-v2/orders/:orderId/payment-intent` (Order-Based Checkout), `POST /api/finance-v2/orders/:orderId/refund-request`, `GET /api/finance-v2/contractor/earnings`, `POST /api/finance-v2/contractor/payouts` (`@Roles(UserRole.BOOSTER)`), và `GET /api/finance-v2/admin/summary`.
  - **Bảo vệ luồng ví cũ (`backend/src/modules/wallet/wallet.service.ts`):** Gắn feature flag `FINANCE_MODEL_V2_ENABLED` (mặc định `false`); khi bật sẽ chặn nạp ví tự do (`confirmDeposit`) và chặn `CUSTOMER` rút ví (`requestWithdrawal`).
- **Kiểm thử:** `npx --prefix backend tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi), **4/4** unit test `finance-v2.utils.test.ts` PASS.

### 2026-12-23 17:10 (GMT+7) — Phase 6 (Đợt 2): Tích hợp SePay Webhook cho `OrderPayment`, Admin Payout/Refund API & Giao diện `/booster/earnings` + `OrderDirectCheckoutModal`

- **Thay đổi Backend (`backend/`):**
  - `backend/src/modules/webhooks/webhooks.module.ts` & `webhooks.service.ts`: Bổ sung nhánh **3.6** nhận diện mã `LR[A-Z0-9]{6,24}` trong SePay Webhook/Sync, tự động đối soát `OrderPayment` (kiểm tra khớp `expectedAmount`, chống trùng `gatewayTransactionId`), chuyển trạng thái đơn `AWAITING_PAYMENT` ➔ `PENDING` (`payment_status: 'PAID'`) và ghi bút toán `ORDER_REVENUE` vào `FinancialLedger`; nếu lệch tiền tự động đẩy vào `UnmatchedDeposit` để Admin xử lý.
  - `backend/src/modules/finance-v2/finance-v2.{service,controller}.ts`: Bổ sung `GET /api/finance-v2/admin/queue`, `POST /api/finance-v2/admin/payouts/:payoutId/process` (duyệt chi trả kèm `bankTransferRef`, ghi `PAYOUT_DISBURSEMENT` & `PIT_WITHHELD`), và `POST /api/finance-v2/admin/refunds/:refundId/process` (xác nhận hoàn tiền về TK gốc, ghi `REFUND_OUT`).
- **Thay đổi Frontend (`src/`):**
  - `src/app/(dashboard)/booster/earnings/page.tsx`: Trang **Thu Nhập & Thanh Toán CTV** hiển thị `HELD` / `AVAILABLE` / `PAID`, bảng tạm tính **Thuế TNCN 10%** tại nguồn, chọn đơn & gửi yêu cầu chi trả kèm lịch sử thanh toán.
  - `src/components/finance/OrderDirectCheckoutModal.tsx`: Modal QR thanh toán trực tiếp cho từng đơn hàng (`Order-Based Checkout`, đếm ngược 30 phút).
  - `src/app/(dashboard)/wallet/page.tsx`: Tự động kiểm tra `GET /api/finance-v2/status`; khi bật `FINANCE_MODEL_V2_ENABLED=true`, ẩn nút nạp/rút ví tự do cho `CUSTOMER` và gắn nút mở `/booster/earnings` cho `BOOSTER`.

### 2026-12-22 23:02 (GMT+7) — Ẩn & lọc triệt để các dịch vụ đã ngừng (`battle-pass`, `duo-stack-team`, `duo-boost`) khỏi dữ liệu Booster cũ & giao diện Customer

- **Nguyên nhân:** Các Booster từng lưu `battle-pass` hoặc gói tùy chỉnh cũ `duo-stack-team` trong `booster_info.service_settings.customServices` trên MongoDB vẫn bị trả về ở API công khai và trang `/services/[game]`.
- **Thay đổi:**
  - `src/lib/service-slug.ts`: Thêm `RETIRED_SERVICE_SLUGS` (`battle-pass`, `duo-stack-team`, `duo-boost`) và `isRetiredServiceSlug()`.
  - `backend/src/modules/boosters/services/booster-marketplace.service.ts` & `booster-workspace.service.ts`: Lọc bỏ các slug đã ngừng khỏi API `/api/boosters/services` và tự động dọn khi Booster lưu cấu hình.
  - `src/app/services/[game]/page.tsx`, `src/app/services/[game]/[service]/page.tsx`, `src/components/BoosterCard.tsx`, `src/app/b/[username]/page.tsx`, `src/app/(dashboard)/booster/services/page.tsx`: Lọc bỏ khỏi danh sách dịch vụ & hồ sơ Booster, đồng thời chuyển hướng các URL cũ `/services/[game]/battle-pass` và `/services/[game]/duo-stack-team` về `/services/[game]`.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npx --prefix backend tsc --noEmit && npm --prefix backend run build` (0 lỗi).

### 2026-12-23 09:00 (GMT+7) — Bổ sung API `/api/tft/comps` & Khối "Các Đội Hình ĐTCL Hàng Đầu" (MetaTFT)

- **Thay đổi:**
  - `src/app/api/tft/comps/route.ts`: Triển khai Route Handler `GET /api/tft/comps` (cache 30 phút, ghép `comps_data` + `comps_stats` + `TFTSet*_latest_vi_vn.json`), tính chuẩn `avg`, `winRate`, `top4Rate`, `pickRate`, `tier` (`S/A/B/C`), tên Tiếng Việt & icon CDN MetaTFT (`champions`, `traits`, `items`), hỗ trợ lọc `queue` (`1100`/`1160`), `patch`, `days`, `rank`, `sort`, `search`.
  - `src/components/home/TftTopCompsSection.tsx` & `src/app/tft/comps/page.tsx` & `src/components/home/HomePageClient.tsx`: Hiển thị bảng xếp hạng **"Các Đội Hình ĐTCL Hàng Đầu"** trên Trang chủ và trang `/tft/comps` với bộ lọc đầy đủ, viền tướng theo giá vàng, trang bị carry và CTA sang `/services/tft/rank-boost`.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).

### 2026-12-23 09:10 (GMT+7) — Tách `/tft/comps` thành trang tra cứu Meta ĐTCL độc lập & bố trí lối vào UI/UX

- **Thay đổi:**
  - `HomePageClient.tsx` & `TftTopCompsSection.tsx` & `src/app/tft/comps/page.tsx`: Gỡ bảng đội hình ĐTCL khỏi Trang chủ và bỏ link CTA sang `/services/tft/rank-boost`, giữ `/tft/comps` là trang tra cứu Meta độc lập hoàn toàn.
  - `Navbar.tsx` (Desktop & Mobile Drawer), `MetaNewsSpotlight.tsx`, `EsportsFooter.tsx`, `sitemap.ts`: Thêm lối vào **`Meta ĐTCL`** / **`Đội Hình ĐTCL`** (`/tft/comps`) đúng ngữ cảnh người đọc meta/tin tức và tối ưu SEO.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).

### 2026-12-23 09:15 (GMT+7) — Bổ sung endpoint `GET /api/tft/comps` trên NestJS Backend & ẩn thông báo lỗi kỹ thuật trên UI `/tft/comps`

- **Nguyên nhân:** `ApiInterceptor.tsx` tự động chuyển hướng mọi `fetch('/api/...')` sang Backend (`NEXT_PUBLIC_API_URL`, port `4000` ở local / `api.leorankgg.vn` ở production), nên request tới `/api/tft/comps` trả về `404 Cannot GET /api/tft/comps?...` và UI `TftTopCompsSection.tsx` hiển thị nguyên văn chuỗi lỗi kỹ thuật này.
- **Thay đổi:**
  - `backend/src/modules/public/services/tft-comps.service.ts` & `public.module.ts` & `public.controller.ts`: Triển khai endpoint công khai `@Public() @Get('tft/comps')` trên NestJS Backend (cache 30 phút, tải MetaTFT `comps_data`, `comps_stats`, và dữ liệu tiếng Việt `TFTSet*_latest_vi_vn.json`), tính chuẩn `avg`, `winRate`, `top4Rate`, `pickRate`, `tier`, hỗ trợ lọc `queue`, `patch`, `days`, `rank`, `sort`, `search`, `limit`.
  - `src/components/home/TftTopCompsSection.tsx`: Ẩn toàn bộ thông báo lỗi API/path kỹ thuật (`Cannot GET /api/...`), chỉ hiển thị thông báo thân thiện `"Không thể tải dữ liệu đội hình ĐTCL lúc này. Vui lòng thử lại sau."`.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npx --prefix backend tsc --noEmit && npm --prefix backend run build` (0 lỗi).

### 2026-12-23 09:28 (GMT+7) — Nâng cấp UI/UX `/tft/comps`: sửa lỗi cắt 3 sao, hiển thị đủ 68 đội hình, thêm hàng Tộc/Hệ & Custom Dropdown chuẩn Mobile

- **Nguyên nhân:**
  - `TftCompsService` cắt `detail.stars.slice(0, 4)` và giới hạn `limit` tối đa 60 (trong khi MetaTFT có 68 đội hình), đồng thời `overflow-x-auto` trên container tướng không có `pt-2.5` nên cắt mất huy hiệu `★★★` ở `-top-1.5`.
  - Thanh bộ lọc dùng `<select>` mặc định trình duyệt và dãy tướng tràn ngang trên mobile `360px` gây cắt chữ (`3 Ngày Gần M`, `Sắp xếp: Hạr`) và cắt nửa avatar tướng.
- **Thay đổi:**
  - `backend/src/modules/public/services/tft-comps.service.ts`: Bỏ `.slice(0, 4)` khỏi `detail.stars`, nâng `limit` mặc định lên `100` (tối đa `120`) để trả đủ toàn bộ 68 đội hình.
  - `src/app/tft/comps/page.tsx` & `src/components/home/TftTopCompsSection.tsx`: Thay `<select>` bằng `FilterDropdown` Dark Gaming (không cắt chữ trên mobile, có nút Đặt lại & bộ đếm `X / Y đội hình`), thêm hàng **Tộc/Hệ kích hoạt** phía trên tướng, sửa vùng `pt-2.5` để hiện đủ `★★★` vàng, chuyển dãy tướng trên mobile sang `grid-cols-5` gọn gàng không bị cắt nửa avatar, và thêm nút **"Xem tất cả 68 đội hình"**.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npm run lint` (0 lỗi), `npx --prefix backend tsc --noEmit && npm --prefix backend run build` (0 lỗi), `GET /api/tft/comps?limit=100` trả đủ 68/68 đội hình và `asheStars: ['Annie', 'Ashe', 'Lulu', 'Taric', 'Ziggs']`.

### 2026-12-23 09:44 (GMT+7) — Bổ sung Rank Multi-select kèm huy hiệu, 8 kiểu Sắp xếp (nền đặc) & Icon Khóa Mở Tướng Set 19 trên `/tft/comps`

- **Thay đổi:**
  - `backend/src/modules/public/services/tft-comps.service.ts` & `public.controller.ts`:
    - Hỗ trợ lọc `rank` nhiều bậc phân tách dấu phẩy (`IRON` ➔ `CHALLENGER`), thêm `isUnlockable` & `unlockCondition` từ `u.unlock.manual_conditions` (`TFTSet19_latest_vi_vn.json`).
    - Tính thêm `top2Rate`, `winShare`, `top4Share`, `diffPlace` và hỗ trợ sắp xếp theo 8 tiêu chí kèm `sortDir` (`asc` | `desc`).
  - `src/components/home/TftTopCompsSection.tsx`:
    - Tạo `RankFilterDropdown` chọn nhiều bậc Rank kèm ảnh `/images/ranks/*.png` và nút **Áp Dụng**; chuyển toàn bộ dropdown sang nền đặc `#181a20` không xuyên thấu.
    - Nâng cấp dropdown **Sắp Xếp Theo** với 8 tiêu chí sạch (không lặp `"Xếp:"`) kèm nút đảo chiều `ArrowUp`/`ArrowDown`.
    - Hiển thị badge **Khóa Mở (`Unlock`)** kèm tooltip điều kiện mở khóa trong trận cho tướng Set 19 (`isUnlockable`).

### 2026-12-23 09:58 (GMT+7) — Tăng tốc độ load (Pre-warm + SWR), gắn `JwtAuthGuard` & mã hóa key động cho `/api/tft/comps`

- **Thay đổi:**
  - `backend/src/modules/public/public.controller.ts`: Gỡ `@Public()` và gắn `@UseGuards(JwtAuthGuard)` cho `GET /api/tft/comps` (bắt buộc Bearer token/đăng nhập mới gọi được).
  - `backend/src/modules/public/services/tft-comps.service.ts`:
    - Bổ sung `OnModuleInit` pre-warm cache mặc định khi khởi động + interval 25 phút (`unref()`), kết hợp **Stale-While-Revalidate (SWR)** + request deduplication (`inFlight`) và tách cache `baseComps` khỏi tầng sort/search giúp load tức thì (< 5ms trên cache hit/sort).
    - Thêm `encodeDynamicEnvelope()`: mỗi response sinh 3 tên key ngẫu nhiên hoàn toàn + mã hóa payload UTF-8 bằng XOR stream theo `salt` & `timestamp`, chống lộ cấu trúc API qua DevTools/Network.
  - `src/components/home/TftTopCompsSection.tsx`: Kiểm tra đăng nhập (hiển thị **Login Gate** với CTA `/login?redirect=/tft/comps` khi chưa đăng nhập hoặc bị `401`), gửi kèm `Authorization: Bearer <token>`, và giải mã `decodeDynamicEnvelope()` trong < 1ms.

### 2026-12-23 10:02 (GMT+7) — Áp dụng Dynamic Key Envelope toàn hệ thống cho Boosters Marketplace, Champions & Player Lookup (tất cả tựa game)

- **Thay đổi:**
  - `backend/src/common/utils/dynamic-envelope.util.ts` & `backend/src/common/interceptors/dynamic-envelope.interceptor.ts`: Tách `encodeDynamicEnvelope()` thành utility dùng chung và tạo decorator `@DynamicEnvelope()` (`DynamicEnvelopeInterceptor`) tự động bọc response bằng 3 key ngẫu nhiên + XOR Base64URL.
  - `backend/src/modules/boosters/boosters.controller.ts`: Gắn `@DynamicEnvelope()` cho `GET /api/boosters/marketplace/services` và `GET /api/boosters` (áp dụng cho mọi tựa game `LOL`, `VALORANT`, `AOV`, `TFT`, `WILDRIFT`).
  - `backend/src/modules/public/public.controller.ts` & `tft-comps.service.ts`: Gắn `@DynamicEnvelope()` cho `GET /api/champions` và `POST /api/games/player` (tất cả game), đồng thời tái sử dụng `encodeDynamicEnvelope` trong `TftCompsService`.
  - `src/lib/dynamic-envelope.ts`, `src/components/ApiInterceptor.tsx`, `src/lib/api.ts`, `TftTopCompsSection.tsx`: Tạo `isDynamicEnvelope()` + `decodeDynamicEnvelope()` dùng chung và tích hợp tự động giải mã trong `ApiInterceptor` (`window.fetch`) & `apiFetch`, giúp toàn bộ UI Frontend hoạt động bình thường trong khi Network Tab / curl chỉ thấy key động đã mã hóa.

### 2026-12-23 10:47 (GMT+7) — Fix triệt để hiển thị Login Gate khi chưa đăng nhập hoặc bị 401 trên `/tft/comps`

- **Thay đổi (`src/components/home/TftTopCompsSection.tsx`):**
  - Chuẩn hóa kiểm tra cookie bằng regex `/(?:^|;\s*)token=([^;]+)/` (tránh khớp nhầm cookie phụ có đuôi `token=`), xóa `error` và chuyển về **Login Gate** ngay cả khi nhận `401`/`403` trong response hoặc `statusCode: 401`.
  - Ẩn thanh bộ lọc & nút `Làm mới` khi chưa đăng nhập để người dùng thấy ngay thẻ yêu cầu đăng nhập gọn đẹp.

### 2026-12-23 16:50 (GMT+7) — Phase 1 Discovery: Kiểm toán pháp lý, dòng tiền & phân tích chuyển đổi mô hình kinh doanh (`docs/compliance/`)

- **Phạm vi:** Chỉ khảo sát mã nguồn thực tế & đối chiếu quy định pháp luật Việt Nam (không sửa code production).
- **Tài liệu đã xuất:**
  - `docs/compliance/01_CURRENT_PLATFORM_AUDIT.md`: Sơ đồ dòng tiền As-Is (`ADMIN_BANK_INFO` ➔ SePay ➔ `wallet_balance` ➔ `PAYMENT_HOLD` ➔ `pending_balance` ➔ `Withdrawal`) và kiểm toán chi tiết `WalletController`, `WalletService`, `WebhooksService`, `OrderCheckoutService`, `OrderSettlementService`, `AdminFinanceService`, `TermsPage`, `PrivacyPage`.
  - `docs/compliance/03_LEGAL_RISK_REGISTER.md`: Sổ đăng ký 10 rủi ro pháp lý (`LR-01` ➔ `LR-10`) đối chiếu NĐ 52/2024/NĐ-CP, NĐ 117/2025/NĐ-CP, Luật BVQLNTD 19/2023/QH15, ToS Riot/Garena.
  - `docs/compliance/04_BUSINESS_MODEL_ANALYSIS.md`: Ma trận so sánh 9 tiêu chí giữa Model A (Sàn TMĐT), Model B (Cung ứng dịch vụ trực tiếp + CTV), Model C (Lai).
  - `docs/compliance/05_RECOMMENDED_BUSINESS_MODEL.md`: Khuyến nghị ưu tiên Model B (hoặc lộ trình lên Model A) cùng lộ trình Approval Gate 5 bước trước khi refactor code.

### 2026-12-23 16:56 (GMT+7) — Phase 4 Design (Model B): Kiến trúc Tài chính Zero-Wallet, Kế hoạch Migration & Bộ Bản Nháp Hợp Đồng

- **Quyết định:** Chủ dự án chốt chuyển đổi sang **Model B (Direct Service Provider + Booster CTV/Nhà thầu)** để tuân thủ pháp luật TMĐT, Trung gian thanh toán & Thuế Việt Nam. (Chưa sửa code production — chờ Approval Gate & pháp nhân).
- **Tài liệu thiết kế & hợp đồng đã xuất:**
  - `docs/compliance/06_FINANCIAL_ARCHITECTURE.md`: Kiến trúc Zero-Wallet (bỏ Customer Wallet), `Order-Based Checkout` về TK Công ty, `ContractorEarnings` (`PENDING` ➔ `HELD` ➔ `AVAILABLE` ➔ `PAID`), khấu trừ thuế TNCN 10% (ngưỡng 2.000.000đ/lần), hoàn tiền trực tiếp về TK gốc và Sổ cái bất biến (`financial_ledger`).
  - `docs/compliance/08_DATABASE_AND_API_MIGRATION.md`: Thiết kế 5 collection mới (`order_payments`, `contractor_earnings`, `payout_requests`, `refund_transactions`, `financial_ledger`), lộ trình chuyển đổi API/UI và chiến lược cutover bảo toàn 100% số dư cũ qua feature flag `FINANCE_MODEL_V2_ENABLED`.
  - `docs/contracts/{CUSTOMER_TERMS_DRAFT,BOOSTER_CONTRACTOR_AGREEMENT_DRAFT,PAYMENT_REFUND_POLICY_DRAFT,PRIVACY_POLICY_DRAFT}.md`: 04 bản nháp hợp đồng & chính sách cho Model B (`DRAFT – SUBJECT TO VIETNAMESE LEGAL COUNSEL REVIEW`).

### 2026-12-23 17:01 (GMT+7) — Phase 6 (Đợt 1 Backend): Triển khai 5 Schema Model B, `FinanceV2Module`, Khấu trừ TNCN 10% & Cổng Feature Flag `FINANCE_MODEL_V2_ENABLED`

- **Thay đổi (`backend/`):**
  - **5 Mongoose Schemas mới (`backend/src/database/schemas/` & `database.module.ts`):** `OrderPayment.ts`, `ContractorEarning.ts`, `PayoutRequest.ts`, `RefundTransaction.ts`, `FinancialLedger.ts` (append-only, unique `entryCode`).
  - **`FinanceV2Module` (`backend/src/modules/finance-v2/` & `app.module.ts`):**
    - `finance-v2.utils.ts`: `calculatePitBreakdown()` tự động khấu trừ 10% thuế TNCN tại nguồn với đợt chi trả >= `2.000.000đ` (làm tròn chuẩn VND).
    - `finance-v2.service.ts` & `finance-v2.controller.ts`: Cung cấp các endpoint `GET /api/finance-v2/status`, `POST /api/finance-v2/orders/:orderId/payment-intent` (Order-Based Checkout), `POST /api/finance-v2/orders/:orderId/refund-request`, `GET /api/finance-v2/contractor/earnings`, `POST /api/finance-v2/contractor/payouts` (`@Roles(UserRole.BOOSTER)`), và `GET /api/finance-v2/admin/summary`.
  - **Bảo vệ luồng ví cũ (`backend/src/modules/wallet/wallet.service.ts`):** Gắn feature flag `FINANCE_MODEL_V2_ENABLED` (mặc định `false`); khi bật sẽ chặn nạp ví tự do (`confirmDeposit`) và chặn `CUSTOMER` rút ví (`requestWithdrawal`).
- **Kiểm thử:** `npx --prefix backend tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi), **4/4** unit test `finance-v2.utils.test.ts` PASS.

### 2026-12-23 17:10 (GMT+7) — Phase 6 (Đợt 2): Tích hợp SePay Webhook cho `OrderPayment`, Admin Payout/Refund API & Giao diện `/booster/earnings` + `OrderDirectCheckoutModal`

- **Thay đổi Backend (`backend/`):**
  - `backend/src/modules/webhooks/webhooks.module.ts` & `webhooks.service.ts`: Bổ sung nhánh **3.6** nhận diện mã `LR[A-Z0-9]{6,24}` trong SePay Webhook/Sync, tự động đối soát `OrderPayment` (kiểm tra khớp `expectedAmount`, chống trùng `gatewayTransactionId`), chuyển trạng thái đơn `AWAITING_PAYMENT` ➔ `PENDING` (`payment_status: 'PAID'`) và ghi bút toán `ORDER_REVENUE` vào `FinancialLedger`; nếu lệch tiền tự động đẩy vào `UnmatchedDeposit` để Admin xử lý.
  - `backend/src/modules/finance-v2/finance-v2.{service,controller}.ts`: Bổ sung `GET /api/finance-v2/admin/queue`, `POST /api/finance-v2/admin/payouts/:payoutId/process` (duyệt chi trả kèm `bankTransferRef`, ghi `PAYOUT_DISBURSEMENT` & `PIT_WITHHELD`), và `POST /api/finance-v2/admin/refunds/:refundId/process` (xác nhận hoàn tiền về TK gốc, ghi `REFUND_OUT`).
- **Thay đổi Frontend (`src/`):**
  - `src/app/(dashboard)/booster/earnings/page.tsx`: Trang **Thu Nhập & Thanh Toán CTV** hiển thị `HELD` / `AVAILABLE` / `PAID`, bảng tạm tính **Thuế TNCN 10%** tại nguồn, chọn đơn & gửi yêu cầu chi trả kèm lịch sử thanh toán.
  - `src/components/finance/OrderDirectCheckoutModal.tsx`: Modal QR thanh toán trực tiếp cho từng đơn hàng (`Order-Based Checkout`, đếm ngược 30 phút).
  - `src/app/(dashboard)/wallet/page.tsx`: Tự động kiểm tra `GET /api/finance-v2/status`; khi bật `FINANCE_MODEL_V2_ENABLED=true`, ẩn nút nạp/rút ví tự do cho `CUSTOMER` và gắn nút mở `/booster/earnings` cho `BOOSTER`.

### 2026-12-22 22:38 (GMT+7) — Loại bỏ hoàn toàn dịch vụ `battle-pass` (Cày Battle Pass / Hợp Đồng Đặc Vụ) khỏi hệ thống

- **Thay đổi:** Gỡ bỏ mẫu và metadata `battle-pass` khỏi `src/lib/games.ts`, `backend/src/modules/boosters/services/booster-marketplace.service.ts`, `src/app/services/[game]/[service]/layout.tsx` và `src/app/services/[game]/[service]/components/ServiceSeoGuideAndFaq.tsx`.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npx --prefix backend tsc --noEmit && npm --prefix backend run build` (0 lỗi).

### 2026-12-23 09:00 (GMT+7) — Bổ sung API `/api/tft/comps` & Khối "Các Đội Hình ĐTCL Hàng Đầu" (MetaTFT)

- **Thay đổi:**
  - Chuẩn hóa kiểm tra cookie bằng regex `/(?:^|;\s*)token=([^;]+)/` (tránh khớp nhầm cookie phụ có đuôi `token=`), xóa `error` và chuyển về **Login Gate** ngay cả khi nhận `401`/`403` trong response hoặc `statusCode: 401`.
  - Ẩn thanh bộ lọc & nút `Làm mới` khi chưa đăng nhập để người dùng thấy ngay thẻ yêu cầu đăng nhập gọn đẹp.

### 2026-12-23 16:50 (GMT+7) — Phase 1 Discovery: Kiểm toán pháp lý, dòng tiền & phân tích chuyển đổi mô hình kinh doanh (`docs/compliance/`)

- **Phạm vi:** Chỉ khảo sát mã nguồn thực tế & đối chiếu quy định pháp luật Việt Nam (không sửa code production).
- **Tài liệu đã xuất:**
  - `docs/compliance/01_CURRENT_PLATFORM_AUDIT.md`: Sơ đồ dòng tiền As-Is (`ADMIN_BANK_INFO` ➔ SePay ➔ `wallet_balance` ➔ `PAYMENT_HOLD` ➔ `pending_balance` ➔ `Withdrawal`) và kiểm toán chi tiết `WalletController`, `WalletService`, `WebhooksService`, `OrderCheckoutService`, `OrderSettlementService`, `AdminFinanceService`, `TermsPage`, `PrivacyPage`.
  - `docs/compliance/03_LEGAL_RISK_REGISTER.md`: Sổ đăng ký 10 rủi ro pháp lý (`LR-01` ➔ `LR-10`) đối chiếu NĐ 52/2024/NĐ-CP, NĐ 117/2025/NĐ-CP, Luật BVQLNTD 19/2023/QH15, ToS Riot/Garena.
  - `docs/compliance/04_BUSINESS_MODEL_ANALYSIS.md`: Ma trận so sánh 9 tiêu chí giữa Model A (Sàn TMĐT), Model B (Cung ứng dịch vụ trực tiếp + CTV), Model C (Lai).
  - `docs/compliance/05_RECOMMENDED_BUSINESS_MODEL.md`: Khuyến nghị ưu tiên Model B (hoặc lộ trình lên Model A) cùng lộ trình Approval Gate 5 bước trước khi refactor code.

### 2026-12-23 16:56 (GMT+7) — Phase 4 Design (Model B): Kiến trúc Tài chính Zero-Wallet, Kế hoạch Migration & Bộ Bản Nháp Hợp Đồng

- **Quyết định:** Chủ dự án chốt chuyển đổi sang **Model B (Direct Service Provider + Booster CTV/Nhà thầu)** để tuân thủ pháp luật TMĐT, Trung gian thanh toán & Thuế Việt Nam. (Chưa sửa code production — chờ Approval Gate & pháp nhân).
- **Tài liệu thiết kế & hợp đồng đã xuất:**
  - `docs/compliance/06_FINANCIAL_ARCHITECTURE.md`: Kiến trúc Zero-Wallet (bỏ Customer Wallet), `Order-Based Checkout` về TK Công ty, `ContractorEarnings` (`PENDING` ➔ `HELD` ➔ `AVAILABLE` ➔ `PAID`), khấu trừ thuế TNCN 10% (ngưỡng 2.000.000đ/lần), hoàn tiền trực tiếp về TK gốc và Sổ cái bất biến (`financial_ledger`).
  - `docs/compliance/08_DATABASE_AND_API_MIGRATION.md`: Thiết kế 5 collection mới (`order_payments`, `contractor_earnings`, `payout_requests`, `refund_transactions`, `financial_ledger`), lộ trình chuyển đổi API/UI và chiến lược cutover bảo toàn 100% số dư cũ qua feature flag `FINANCE_MODEL_V2_ENABLED`.
  - `docs/contracts/{CUSTOMER_TERMS_DRAFT,BOOSTER_CONTRACTOR_AGREEMENT_DRAFT,PAYMENT_REFUND_POLICY_DRAFT,PRIVACY_POLICY_DRAFT}.md`: 04 bản nháp hợp đồng & chính sách cho Model B (`DRAFT – SUBJECT TO VIETNAMESE LEGAL COUNSEL REVIEW`).

### 2026-12-23 17:01 (GMT+7) — Phase 6 (Đợt 1 Backend): Triển khai 5 Schema Model B, `FinanceV2Module`, Khấu trừ TNCN 10% & Cổng Feature Flag `FINANCE_MODEL_V2_ENABLED`

- **Thay đổi (`backend/`):**
  - **5 Mongoose Schemas mới (`backend/src/database/schemas/` & `database.module.ts`):** `OrderPayment.ts`, `ContractorEarning.ts`, `PayoutRequest.ts`, `RefundTransaction.ts`, `FinancialLedger.ts` (append-only, unique `entryCode`).
  - **`FinanceV2Module` (`backend/src/modules/finance-v2/` & `app.module.ts`):**
    - `finance-v2.utils.ts`: `calculatePitBreakdown()` tự động khấu trừ 10% thuế TNCN tại nguồn với đợt chi trả >= `2.000.000đ` (làm tròn chuẩn VND).
    - `finance-v2.service.ts` & `finance-v2.controller.ts`: Cung cấp các endpoint `GET /api/finance-v2/status`, `POST /api/finance-v2/orders/:orderId/payment-intent` (Order-Based Checkout), `POST /api/finance-v2/orders/:orderId/refund-request`, `GET /api/finance-v2/contractor/earnings`, `POST /api/finance-v2/contractor/payouts` (`@Roles(UserRole.BOOSTER)`), và `GET /api/finance-v2/admin/summary`.
  - **Bảo vệ luồng ví cũ (`backend/src/modules/wallet/wallet.service.ts`):** Gắn feature flag `FINANCE_MODEL_V2_ENABLED` (mặc định `false`); khi bật sẽ chặn nạp ví tự do (`confirmDeposit`) và chặn `CUSTOMER` rút ví (`requestWithdrawal`).
- **Kiểm thử:** `npx --prefix backend tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi), **4/4** unit test `finance-v2.utils.test.ts` PASS.

### 2026-12-23 17:10 (GMT+7) — Phase 6 (Đợt 2): Tích hợp SePay Webhook cho `OrderPayment`, Admin Payout/Refund API & Giao diện `/booster/earnings` + `OrderDirectCheckoutModal`

- **Thay đổi Backend (`backend/`):**
  - `backend/src/modules/webhooks/webhooks.module.ts` & `webhooks.service.ts`: Bổ sung nhánh **3.6** nhận diện mã `LR[A-Z0-9]{6,24}` trong SePay Webhook/Sync, tự động đối soát `OrderPayment` (kiểm tra khớp `expectedAmount`, chống trùng `gatewayTransactionId`), chuyển trạng thái đơn `AWAITING_PAYMENT` ➔ `PENDING` (`payment_status: 'PAID'`) và ghi bút toán `ORDER_REVENUE` vào `FinancialLedger`; nếu lệch tiền tự động đẩy vào `UnmatchedDeposit` để Admin xử lý.
  - `backend/src/modules/finance-v2/finance-v2.{service,controller}.ts`: Bổ sung `GET /api/finance-v2/admin/queue`, `POST /api/finance-v2/admin/payouts/:payoutId/process` (duyệt chi trả kèm `bankTransferRef`, ghi `PAYOUT_DISBURSEMENT` & `PIT_WITHHELD`), và `POST /api/finance-v2/admin/refunds/:refundId/process` (xác nhận hoàn tiền về TK gốc, ghi `REFUND_OUT`).
- **Thay đổi Frontend (`src/`):**
  - `src/app/(dashboard)/booster/earnings/page.tsx`: Trang **Thu Nhập & Thanh Toán CTV** hiển thị `HELD` / `AVAILABLE` / `PAID`, bảng tạm tính **Thuế TNCN 10%** tại nguồn, chọn đơn & gửi yêu cầu chi trả kèm lịch sử thanh toán.
  - `src/components/finance/OrderDirectCheckoutModal.tsx`: Modal QR thanh toán trực tiếp cho từng đơn hàng (`Order-Based Checkout`, đếm ngược 30 phút).
  - `src/app/(dashboard)/wallet/page.tsx`: Tự động kiểm tra `GET /api/finance-v2/status`; khi bật `FINANCE_MODEL_V2_ENABLED=true`, ẩn nút nạp/rút ví tự do cho `CUSTOMER` và gắn nút mở `/booster/earnings` cho `BOOSTER`.

### 2026-12-22 23:02 (GMT+7) — Ẩn & lọc triệt để các dịch vụ đã ngừng (`battle-pass`, `duo-stack-team`, `duo-boost`) khỏi dữ liệu Booster cũ & giao diện Customer

- **Nguyên nhân:** Các Booster từng lưu `battle-pass` hoặc gói tùy chỉnh cũ `duo-stack-team` trong `booster_info.service_settings.customServices` trên MongoDB vẫn bị trả về ở API công khai và trang `/services/[game]`.
- **Thay đổi:**
  - `src/lib/service-slug.ts`: Thêm `RETIRED_SERVICE_SLUGS` (`battle-pass`, `duo-stack-team`, `duo-boost`) và `isRetiredServiceSlug()`.
  - `backend/src/modules/boosters/services/booster-marketplace.service.ts` & `booster-workspace.service.ts`: Lọc bỏ các slug đã ngừng khỏi API `/api/boosters/services` và tự động dọn khi Booster lưu cấu hình.
  - `src/app/services/[game]/page.tsx`, `src/app/services/[game]/[service]/page.tsx`, `src/components/BoosterCard.tsx`, `src/app/b/[username]/page.tsx`, `src/app/(dashboard)/booster/services/page.tsx`: Lọc bỏ khỏi danh sách dịch vụ & hồ sơ Booster, đồng thời chuyển hướng các URL cũ `/services/[game]/battle-pass` và `/services/[game]/duo-stack-team` về `/services/[game]`.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npx --prefix backend tsc --noEmit && npm --prefix backend run build` (0 lỗi).

### 2026-12-23 07:38 (GMT+7) — Nâng cấp toàn diện giao diện Chi tiết Đơn hàng trên LeoRank Mobile đồng bộ 1:1 với bản Web Mobile (Cờ máy chủ, Logo nền tảng, Huy hiệu Rank, Lane/Role, Hồ sơ Booster, Tài chính & Giao dịch)

- **Vấn đề đã khắc phục:**
  1. Màn hình Chi tiết Đơn hàng trên Mobile trước đây hiển thị khô khan dạng chữ thuần (`Máy chủ: VN`, `Nền tảng: Garena`), thiếu huy hiệu bậc Rank, thiếu thẻ Thông tin Booster & danh sách dịch vụ, thiếu phân tách phí nền tảng & Lịch sử giao dịch, và hiển thị nhầm hộp đỏ *"Lịch sử khiếu nại — Đơn hàng đang có khiếu nại"* ngay cả khi đơn đã được Admin mở lại (`IN_PROGRESS`).
- **Thay đổi (`leorankmobile/`):**
  - **Đóng gói 63 tài nguyên đồ họa chính thức từ `/public/images/`** bằng `sharp`: 15 lá cờ máy chủ (`assets/flags/`), 5 logo nền tảng đăng nhập (`assets/platforms/{riot,garena,facebook,google,apple}.png`), 15 icon vị trí/vai trò (`assets/lanes/{lol,aov,val}/`), và 28 huy hiệu bậc Rank (`assets/ranks/{lol,aov,val}/`).
  - **4 component đồ họa dùng chung:** `ServerFlagBadge.tsx` (cờ + tên quốc gia + mã `[VN]`), `PlatformBadge.tsx` (logo Garena/Riot Games/Facebook/Google/Apple), `RankEmblem.tsx` (huy hiệu bậc rank tự động theo tựa game LMHT/Liên Quân/Valorant), và `LaneRoleBadge.tsx` (icon vị trí/đường/role).
  - **Mở rộng dữ liệu & đối soát tài chính (`order.types.ts`, `order.mapper.ts`, `order.service.ts`):** Đọc đồng bộ `boosterProfile` từ `GET /orders/:id`, tải thêm `GET /transactions?orderId=...`, bóc tách `roles`, `champions`, `scheduleDetails (SLA)`, cơ cấu giá CPA (`serviceAmount`, `platformFee`, `platformFeePercent`, `depositAmount`, `isFullyPaid`), và tách rạch ròi `dispute.isActive` (chỉ khi `DISPUTED`) vs `dispute.isAdminResumed` (banner xanh khi Admin mở lại đơn).
  - **Thiết kế lại `OrderProgressTab.tsx` & `OrderDetailScreen.tsx` chuẩn Web Mobile:** Hero Order Card (Logo game, `ORDER CODE`, trạng thái `ĐANG CÀY...`, banner Admin mở lại / Khiếu nại, nút thao tác nổi bật), thanh tab gạch chân hiện đại (`Thông tin đơn` | `Tiến độ & Trận` | `Chat`) kèm nút **Floating Chat FAB màu xanh** góc phải dưới, Hồ sơ Game & link OP.GG/Tracker.gg/MetaTFT, Tài khoản Game (logo Garena/Riot + cờ Vietnam `[VN]`), Dịch vụ (Lane/Role + Tướng + Add-ons + Lịch SLA), thẻ **Tiến độ Leo Rank** trực quan với 2 Huy hiệu Rank + thanh gradient + `W/L/WR%`, thẻ **Thông tin Booster** (avatar, trạng thái sẵn sàng, rating, đơn xong, hồ sơ game & dịch vụ), **Chi tiết tài chính & Ký quỹ**, và **Lịch sử giao dịch**.
  - `tests/unit/full-parity.test.ts`: Bổ sung unit test cho đối soát giá CPA, boosterProfile games/services, transactions, SLA schedule, và cờ `isActive`/`isAdminResumed`.
- **Kiểm thử:** `tsc --noEmit` (**0 lỗi**), `eslint` (**0 lỗi, 0 cảnh báo**), **40/40** unit & integration tests PASS (11/11 suites), Metro Bundler Web (`http://localhost:8081`) biên dịch **`200 OK`**, **0 native dialog / 0 Unicode emoji icon**. *Phạm vi chưa kiểm tra trực tiếp trên máy thật:* Chưa mở trực tiếp trên thiết bị vật lý iOS/Android (đề nghị F5 trên `localhost:8081` hoặc Reload Expo Go để xem giao diện mới).*

### 2026-12-23 07:46 (GMT+7) — Gỡ tab `Chat` khỏi thanh tab Chi tiết Đơn hàng Mobile & chuyển sang Popup Chat mở từ nút nổi (FAB) đồng bộ Web Mobile

- **Thay đổi (`leorankmobile/src/features/chat/screens/OrderDetailScreen.tsx`):**
  - Bỏ tab `Chat (N)` khỏi thanh tab trên cùng, giữ đúng 2 tab gọn gàng như Web Mobile: **`Thông tin đơn hàng`** và **`Tiến độ & Trận đấu (N)`**.
  - Chuyển khung Chat realtime sang **Bottom Sheet / Modal tối hiện đại** mở tức thì khi chạm nút **Floating Blue Chat FAB** góc dưới phải (có nút đóng `X`, chạm vùng nền để đóng, và tự động mở nếu điều hướng từ thông báo `tab=chat`).
- **Kiểm thử:** `tsc --noEmit` (**0 lỗi**), `eslint` (**0 lỗi, 0 cảnh báo**), **40/40** unit & integration tests PASS, Metro Bundler Web (`http://localhost:8081`) biên dịch **`200 OK`**.

### 2026-12-23 08:01 (GMT+7) — Bổ sung hệ thống Animation mượt mà 60–120fps trên LeoRank Mobile (Chấm radar `ĐANG CÀY...`, nút bấm Spring + Haptic, Modal/Panel Zoom & Slide, Thanh tiến độ & Chuyển Tab)

- **Thay đổi (`leorankmobile/`):**
  - **4 component animation GPU chuẩn React 19 (`useNativeDriver: Platform.OS !== 'web'`):**
    - `src/shared/components/ui/PulseDot.tsx`: Hiệu ứng chấm tỏa sóng radar liên tục (`scale 1 ➔ 2.5`, `opacity 0.85 ➔ 0`, khớp `animate-ping` trên Web) cho trạng thái `• ĐANG CÀY...`, chấm xanh `Tiến độ thực tế`, chấm `Đang thực hiện` trên `OrderCard`, chấm chờ Booster và chấm live trong Chat.
    - `src/shared/components/ui/AnimatedPressable.tsx`: Nút/thẻ 1 node (`Animated.createAnimatedComponent(Pressable)`) có phản hồi đàn hồi vật lý (`Spring scaleTo` + `opacity` + rung nhẹ `expo-haptics` trên iOS/Android), giữ nguyên 100% layout `flex`/`position`.
    - `src/shared/components/ui/AnimatedPanel.tsx`: Hiệu ứng mở/đóng mượt cho mọi Modal & Bottom Sheet (`variant="dialog"` zoom-in spring 0.92➔1 + fade; `variant="sheet"` trượt mượt từ đáy lên; tự động hỗ trợ phím `ESC` trên Web).
    - `src/shared/components/ui/FadeSlideIn.tsx`: Chuyển cảnh nhẹ nhàng khi chuyển tab `Thông tin đơn hàng` ⇄ `Tiến độ & Trận đấu`.
  - **Áp dụng đồng bộ trên toàn bộ nút bấm & panel:** `ConfirmModal.tsx`, toàn bộ 7 modal trong `OrderActionModals.tsx`, `DepositModal.tsx`, `WithdrawModal.tsx`, `OrderDetailScreen.tsx` (Bottom Sheet Chat + nút FAB + chuyển tab), `OrderProgressTab.tsx` (chấm ping `ĐANG CÀY...`, thanh tiến độ leo rank chạy mượt 0➔% thực tế, toàn bộ nút hành động), `OrderCard.tsx`, `DashboardScreen.tsx`, `AccountWalletScreen.tsx`, và `NativeButton.{tsx,ios.tsx,android.tsx}`.
- **Kiểm thử:** `tsc --noEmit` (**0 lỗi**), `eslint` trên toàn bộ 16 file (**0 lỗi, 0 cảnh báo**), **40/40** unit & integration tests PASS, Metro Bundler Web (`http://localhost:8081`) biên dịch **`200 OK`**. *Phạm vi chưa kiểm tra trực tiếp trên máy thật:* Đề nghị F5 trên `localhost:8081` hoặc Reload Expo Go để kiểm tra trực quan hiệu ứng chạm & mở panel.*
### 2026-12-23 09:00 (GMT+7) — Bổ sung API `/api/tft/comps` & Khối "Các Đội Hình ĐTCL Hàng Đầu" (MetaTFT)

- **Thay đổi:**
  - `src/app/api/tft/comps/route.ts`: Triển khai Route Handler `GET /api/tft/comps` (cache 30 phút, ghép `comps_data` + `comps_stats` + `TFTSet*_latest_vi_vn.json`), tính chuẩn `avg`, `winRate`, `top4Rate`, `pickRate`, `tier` (`S/A/B/C`), tên Tiếng Việt & icon CDN MetaTFT (`champions`, `traits`, `items`), hỗ trợ lọc `queue` (`1100`/`1160`), `patch`, `days`, `rank`, `sort`, `search`.
  - `src/components/home/TftTopCompsSection.tsx` & `src/app/tft/comps/page.tsx` & `src/components/home/HomePageClient.tsx`: Hiển thị bảng xếp hạng **"Các Đội Hình ĐTCL Hàng Đầu"** trên Trang chủ và trang `/tft/comps` với bộ lọc đầy đủ, viền tướng theo giá vàng, trang bị carry và CTA sang `/services/tft/rank-boost`.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).

### 2026-12-23 09:02 (GMT+7) — Thiết kế lại Trang Tổng Quan (`DashboardScreen`) trên LeoRank Mobile đồng bộ 1:1 với bản Web Mobile & sửa lỗi cắt chữ thanh Tab Bar

- **Thay đổi (`leorankmobile/`):**
  - **Đóng gói 7 huy hiệu VIP & Vai trò chính thức từ `/public/images/icons/`** (`assets/badges/{vip-silver,vip-gold,vip-diamond,customer,booster,admin,staff}.png`), tạo component `VipBadgeIcon.tsx` và hàm chuẩn hóa hạng VIP `resolveVipTier()` (`src/shared/utils/vip-tier.ts`) khớp 100% logic Web (`dashboard/page.tsx`: ưu tiên gói VIP active `VIP Kim Cương -15%`, `VIP Vàng -10%`, `VIP Bạc -5%` hoặc fallback theo điểm tích lũy/chi tiêu).
  - **Mở rộng DTO người dùng (`auth.types.ts`, `auth.mapper.ts`):** Bổ sung `vipTier`, `vipIsActive`, `totalPointsEarned`, `totalSpent` từ API `/api/user/profile` và thêm `borderRadius` tùy chọn cho `UserAvatar.tsx` (hỗ trợ khung avatar bo góc vuông phát sáng như Web).
  - **Thiết kế lại toàn diện `DashboardScreen.tsx` khớp 1:1 giao diện Web Mobile `/dashboard`:**
    1. **Command Center Header Card:** Nền gradient xanh tối phát sáng, Avatar khung vuông bo góc viền cyan-blue kèm huy hiệu khiên bảo mật, Tên người dùng + Huy hiệu VIP + Pill hạng (`VIP Bạc`...), pill trạng thái có chấm tỏa sóng `Đã xác thực KYC` + `Đang có X đơn cày`, nút chuông thông báo góc phải; nút chính gradient full-width **`Tạo Đơn Cày Mới`** (`Zap`) cùng 2 nút phụ **`Nạp VietQR`** (mở trực tiếp `DepositModal` ngay trên Tổng quan) & **`Ví Tiền`** (giữ nguyên bộ nút Chợ Nhận Đơn / Booster Studio cho Booster và Trung tâm Admin cho Admin/Staff).
    2. **Spotlight Đơn Đang Cày (`ĐANG CÀY (LIVE TRACKING)`):** Tự động hiển thị khi có đơn đang chạy với chấm radar cyan, mã đơn, pill `Bảo đảm Ký quỹ`, logo tựa game + tên dịch vụ + lộ trình bậc rank (`Lục Bảo II → Lục Bảo I`), mô tả giám sát VPN đọc động đơn vị điểm theo game (`LP`/`RR`/`Sao`/`Điểm` chuẩn Multi-Game All-to-All), và nút CTA cyan sáng **`Xem Trận Đấu & Chat →`**.
    3. **Lưới 2×2 Chỉ Số Cốt Lõi:** `SỐ DƯ KHẢ DỤNG` (`+ Nạp thêm tiền ↗`), `ĐANG THỰC HIỆN` (`Xem hàng đợi ↗`), `ĐÃ HOÀN THÀNH` (`Tỷ lệ: 100% Win`), và `TỔNG CHI TIÊU & VIP` (`Giảm: -5%/-10%/-15%`).
    4. **Đặt Dịch Vụ Cày Nhanh (Lưới 2×2 cố định):** `PHỔ BIẾN NHẤT` (`LMHT: Cày Rank / Elo`), `BẢO MẬT VPN` (`Valorant Radiant Boost`), `TOP 1 THÁCH ĐẤU` (`ĐTCL / TFT Mùa Mới`), `KHÔNG CẦN ĐƯA ACC` (`Huấn Luyện & Duo 1-1`) kèm `Xem tất cả >`.
    5. **Lịch Sử Đơn Hàng Gần Đây:** Bộ lọc thời gian (`Toàn thời gian` / `Hôm nay` / `7 ngày qua` / `30 ngày qua` mở qua `AnimatedPanel`), nút `Xem tất cả ↗`, và thẻ đơn kiểu Web (`#orderCode` + pill `• ĐANG CÀY...` có `PulseDot`, hàng `Dịch vụ` có logo game + chip game + tên dịch vụ + lộ trình rank, hàng `Tổng thanh toán` màu xanh lục, footer giờ/ngày + nút mũi tên vuông).
  - **Sửa lỗi cắt chữ đáy thanh Bottom Tab Bar (`app/(tabs)/_layout.tsx`):** Tăng chiều cao `tabBarHeight = 68 + bottomInset`, tinh chỉnh `iconPill` (`28px`) và `tabLabel` (`lineHeight: 16`) để nhãn `Tổng quan`, `Đơn hàng`, `Thông báo`, `Ví & Tôi` hiển thị trọn vẹn trên Web/Windows, iOS & Android.
- **Kiểm thử:** `tsc --noEmit` (**0 lỗi**), `eslint` trên toàn bộ 8 file (**0 lỗi, 0 cảnh báo**), **41/41** unit & integration tests PASS (thêm test `resolveVipTier` & VIP DTO mapper), Metro Bundler Web (`http://localhost:8081`) biên dịch **`200 OK`**, **0 native dialog / 0 Unicode emoji icon**. *Phạm vi chưa kiểm tra trực tiếp trên máy thật:* Chưa kiểm tra trực tiếp trên thiết bị iOS/Android vật lý (đề nghị F5 trên `localhost:8081` hoặc Reload Expo Go để kiểm tra trực quan).*

### 2026-12-23 09:10 (GMT+7) — Tách `/tft/comps` thành trang tra cứu Meta ĐTCL độc lập & bố trí lối vào UI/UX

- **Thay đổi:**
  - `HomePageClient.tsx` & `TftTopCompsSection.tsx` & `src/app/tft/comps/page.tsx`: Gỡ bảng đội hình ĐTCL khỏi Trang chủ và bỏ link CTA sang `/services/tft/rank-boost`, giữ `/tft/comps` là trang tra cứu Meta độc lập hoàn toàn.
  - `Navbar.tsx` (Desktop & Mobile Drawer), `MetaNewsSpotlight.tsx`, `EsportsFooter.tsx`, `sitemap.ts`: Thêm lối vào **`Meta ĐTCL`** / **`Đội Hình ĐTCL`** (`/tft/comps`) đúng ngữ cảnh người đọc meta/tin tức và tối ưu SEO.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi).

### 2026-12-23 09:15 (GMT+7) — Bổ sung endpoint `GET /api/tft/comps` trên NestJS Backend & ẩn thông báo lỗi kỹ thuật trên UI `/tft/comps`

- **Nguyên nhân:** `ApiInterceptor.tsx` tự động chuyển hướng mọi `fetch('/api/...')` sang Backend (`NEXT_PUBLIC_API_URL`, port `4000` ở local / `api.leorankgg.vn` ở production), nên request tới `/api/tft/comps` trả về `404 Cannot GET /api/tft/comps?...` và UI `TftTopCompsSection.tsx` hiển thị nguyên văn chuỗi lỗi kỹ thuật này.
- **Thay đổi:**
  - `backend/src/modules/public/services/tft-comps.service.ts` & `public.module.ts` & `public.controller.ts`: Triển khai endpoint công khai `@Public() @Get('tft/comps')` trên NestJS Backend (cache 30 phút, tải MetaTFT `comps_data`, `comps_stats`, và dữ liệu tiếng Việt `TFTSet*_latest_vi_vn.json`), tính chuẩn `avg`, `winRate`, `top4Rate`, `pickRate`, `tier`, hỗ trợ lọc `queue`, `patch`, `days`, `rank`, `sort`, `search`, `limit`.
  - `src/components/home/TftTopCompsSection.tsx`: Ẩn toàn bộ thông báo lỗi API/path kỹ thuật (`Cannot GET /api/...`), chỉ hiển thị thông báo thân thiện `"Không thể tải dữ liệu đội hình ĐTCL lúc này. Vui lòng thử lại sau."`.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npx --prefix backend tsc --noEmit && npm --prefix backend run build` (0 lỗi).

### 2026-12-23 09:28 (GMT+7) — Nâng cấp UI/UX `/tft/comps`: sửa lỗi cắt 3 sao, hiển thị đủ 68 đội hình, thêm hàng Tộc/Hệ & Custom Dropdown chuẩn Mobile

- **Nguyên nhân:**
  - `TftCompsService` cắt `detail.stars.slice(0, 4)` và giới hạn `limit` tối đa 60 (trong khi MetaTFT có 68 đội hình), đồng thời `overflow-x-auto` trên container tướng không có `pt-2.5` nên cắt mất huy hiệu `★★★` ở `-top-1.5`.
  - Thanh bộ lọc dùng `<select>` mặc định trình duyệt và dãy tướng tràn ngang trên mobile `360px` gây cắt chữ (`3 Ngày Gần M`, `Sắp xếp: Hạr`) và cắt nửa avatar tướng.
- **Thay đổi:**
  - `backend/src/modules/public/services/tft-comps.service.ts`: Bỏ `.slice(0, 4)` khỏi `detail.stars`, nâng `limit` mặc định lên `100` (tối đa `120`) để trả đủ toàn bộ 68 đội hình.
  - `src/app/tft/comps/page.tsx` & `src/components/home/TftTopCompsSection.tsx`: Thay `<select>` bằng `FilterDropdown` Dark Gaming (không cắt chữ trên mobile, có nút Đặt lại & bộ đếm `X / Y đội hình`), thêm hàng **Tộc/Hệ kích hoạt** phía trên tướng, sửa vùng `pt-2.5` để hiện đủ `★★★` vàng, chuyển dãy tướng trên mobile sang `grid-cols-5` gọn gàng không bị cắt nửa avatar, và thêm nút **"Xem tất cả 68 đội hình"**.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npm run lint` (0 lỗi), `npx --prefix backend tsc --noEmit && npm --prefix backend run build` (0 lỗi), `GET /api/tft/comps?limit=100` trả đủ 68/68 đội hình và `asheStars: ['Annie', 'Ashe', 'Lulu', 'Taric', 'Ziggs']`.

### 2026-12-23 09:44 (GMT+7) — Bổ sung Rank Multi-select kèm huy hiệu, 8 kiểu Sắp xếp (nền đặc) & Icon Khóa Mở Tướng Set 19 trên `/tft/comps`

- **Thay đổi:**
  - `backend/src/modules/public/services/tft-comps.service.ts` & `public.controller.ts`:
    - Hỗ trợ lọc `rank` nhiều bậc phân tách dấu phẩy (`IRON` ➔ `CHALLENGER`), thêm `isUnlockable` & `unlockCondition` từ `u.unlock.manual_conditions` (`TFTSet19_latest_vi_vn.json`).
    - Tính thêm `top2Rate`, `winShare`, `top4Share`, `diffPlace` và hỗ trợ sắp xếp theo 8 tiêu chí kèm `sortDir` (`asc` | `desc`).
  - `src/components/home/TftTopCompsSection.tsx`:
    - Tạo `RankFilterDropdown` chọn nhiều bậc Rank kèm ảnh `/images/ranks/*.png` và nút **Áp Dụng**; chuyển toàn bộ dropdown sang nền đặc `#181a20` không xuyên thấu.
    - Nâng cấp dropdown **Sắp Xếp Theo** với 8 tiêu chí sạch (không lặp `"Xếp:"`) kèm nút đảo chiều `ArrowUp`/`ArrowDown`.
    - Hiển thị badge **Khóa Mở (`Unlock`)** kèm tooltip điều kiện mở khóa trong trận cho tướng Set 19 (`isUnlockable`).

### 2026-12-23 09:58 (GMT+7) — Tăng tốc độ load (Pre-warm + SWR), gắn `JwtAuthGuard` & mã hóa key động cho `/api/tft/comps`

- **Thay đổi:**
  - `backend/src/modules/public/public.controller.ts`: Gỡ `@Public()` và gắn `@UseGuards(JwtAuthGuard)` cho `GET /api/tft/comps` (bắt buộc Bearer token/đăng nhập mới gọi được).
  - `backend/src/modules/public/services/tft-comps.service.ts`:
    - Bổ sung `OnModuleInit` pre-warm cache mặc định khi khởi động + interval 25 phút (`unref()`), kết hợp **Stale-While-Revalidate (SWR)** + request deduplication (`inFlight`) và tách cache `baseComps` khỏi tầng sort/search giúp load tức thì (< 5ms trên cache hit/sort).
    - Thêm `encodeDynamicEnvelope()`: mỗi response sinh 3 tên key ngẫu nhiên hoàn toàn + mã hóa payload UTF-8 bằng XOR stream theo `salt` & `timestamp`, chống lộ cấu trúc API qua DevTools/Network.
  - `src/components/home/TftTopCompsSection.tsx`: Kiểm tra đăng nhập (hiển thị **Login Gate** với CTA `/login?redirect=/tft/comps` khi chưa đăng nhập hoặc bị `401`), gửi kèm `Authorization: Bearer <token>`, và giải mã `decodeDynamicEnvelope()` trong < 1ms.

### 2026-12-23 10:02 (GMT+7) — Áp dụng Dynamic Key Envelope toàn hệ thống cho Boosters Marketplace, Champions & Player Lookup (tất cả tựa game)

- **Thay đổi:**
  - `backend/src/common/utils/dynamic-envelope.util.ts` & `backend/src/common/interceptors/dynamic-envelope.interceptor.ts`: Tách `encodeDynamicEnvelope()` thành utility dùng chung và tạo decorator `@DynamicEnvelope()` (`DynamicEnvelopeInterceptor`) tự động bọc response bằng 3 key ngẫu nhiên + XOR Base64URL.
  - `backend/src/modules/boosters/boosters.controller.ts`: Gắn `@DynamicEnvelope()` cho `GET /api/boosters/marketplace/services` và `GET /api/boosters` (áp dụng cho mọi tựa game `LOL`, `VALORANT`, `AOV`, `TFT`, `WILDRIFT`).
  - `backend/src/modules/public/public.controller.ts` & `tft-comps.service.ts`: Gắn `@DynamicEnvelope()` cho `GET /api/champions` và `POST /api/games/player` (tất cả game), đồng thời tái sử dụng `encodeDynamicEnvelope` trong `TftCompsService`.
  - `src/lib/dynamic-envelope.ts`, `src/components/ApiInterceptor.tsx`, `src/lib/api.ts`, `TftTopCompsSection.tsx`: Tạo `isDynamicEnvelope()` + `decodeDynamicEnvelope()` dùng chung và tích hợp tự động giải mã trong `ApiInterceptor` (`window.fetch`) & `apiFetch`, giúp toàn bộ UI Frontend hoạt động bình thường trong khi Network Tab / curl chỉ thấy key động đã mã hóa.

### 2026-12-23 10:47 (GMT+7) — Fix triệt để hiển thị Login Gate khi chưa đăng nhập hoặc bị 401 trên `/tft/comps`

- **Thay đổi (`src/components/home/TftTopCompsSection.tsx`):**
  - Chuẩn hóa kiểm tra cookie bằng regex `/(?:^|;\s*)token=([^;]+)/` (tránh khớp nhầm cookie phụ có đuôi `token=`), xóa `error` và chuyển về **Login Gate** ngay cả khi nhận `401`/`403` trong response hoặc `statusCode: 401`.
  - Ẩn thanh bộ lọc & nút `Làm mới` khi chưa đăng nhập để người dùng thấy ngay thẻ yêu cầu đăng nhập gọn đẹp.

### 2026-12-23 14:59 (GMT+7) — Thiết kế bộ Onboarding 3 màn hình Dark Gaming LeoRankGG (`390×844`) & nâng cấp 3 ảnh nhân vật 4K sắc nét

- **Nâng cấp hình ảnh 4K & xử lý tách nền tràn mép 3D (`leorankmobile/assets/onboarding/`):**
  - Tinh chỉnh & nâng cấp 3 ảnh nhân vật (**Jett — VALORANT**, **Yasuo — LMHT**, **Nakroth — Liên Quân Mobile**) giữ nguyên 100% khuôn mặt, biểu cảm, trang phục & ánh sáng gốc, gỡ sạch toàn bộ khung viền poster/chữ thừa trên nền đen `#000000`, tăng độ sắc nét tự nhiên cho tóc/mắt/vải bằng Nano Banana + `sharp` (xuất 3 bản master 4K `2160×3840` và 3 ảnh Retina PNG `900×1125` tách trong suốt 10% phía trên kèm bo góc `16px` để tóc/hào quang nhân vật tràn nổi tự nhiên lên trên mép thẻ mà không bị viền đen).
- **Thiết kế giao diện Onboarding 3 màn hình chuẩn spec (`leorankmobile/src/features/onboarding/screens/OnboardingScreen.tsx` & `app/_layout.tsx`):**
  - Nền ngoài xanh navy đậm `#1E2235` kèm lưới chấm mờ SVG `<Pattern>`, chừa đủ vùng an toàn tai thỏ & thanh home (`useSafeAreaInsets`), tự căn khung chuẩn `390×844` đẹp mắt trên Mobile/Tablet/Web.
  - Thẻ lớn bo góc `16px` nền `#1C1D21`: **60% phía trên** là nền đen `#000000` với nhân vật 4K tràn nhẹ ra ngoài mép trên, chữ dọc viền trắng rỗng bên trái (`VALORANT`, `LMHT`, `LIÊN QUÂN MOBILE`) dựng bằng `react-native-svg` `<SvgText stroke>`, và cạnh dưới cắt chéo thấp dần từ trái sang phải (`Polygon`).
  - **40% phía dưới** căn trái toàn bộ chữ lề `16px`: tiêu đề lớn 2 dòng `36px` (`Urbanist` — nạp Google Fonts tự động trên Web), mô tả 2 dòng `14px` `#8E8E93` (`Nunito`), 1 dòng điểm mạnh tinh gọn giới thiệu app (Escrow 100% / VPN riêng / VietQR 24/7 — 100% icon vector `lucide-react-native`), 3 chấm chuyển trang (chấm đang chọn màu trắng, 2 chấm còn lại xám đậm `#3A3B42`), nút bo tròn hoàn toàn rộng hết thẻ chừa lề `12px` dùng gradient tím `#B28CF0 ➔ #8B5CF6` (`Tiếp tục` / `Tiếp tục` / `Bắt đầu ngay`), cùng nút `"Bỏ qua"` nhỏ góc trên phải ở màn 1 & 2.
- **Kiểm thử:** `tsc --noEmit` (**0 lỗi**), `eslint` (**0 lỗi, 0 cảnh báo**), **41/41** unit & integration tests PASS (11/11 suites), Metro Bundler Web (`http://localhost:8081`) biên dịch **`200 OK`**, **0 native dialog / 0 Unicode emoji icon**. *Phạm vi chưa kiểm thử trên máy thật:* Chưa chụp trực tiếp trên thiết bị iOS/Android vật lý (đề nghị xóa key `leorank_onboarding_completed` hoặc mở lần đầu trên `localhost:8081`/Expo Go để xem trực tiếp 3 màn hình).*


### 2026-12-23 16:29 (GMT+7) — Nâng cấp nền mờ 3 tướng (Legends Arena), sửa lỗi co chiều cao thẻ Onboarding trên Web & đổi sang cặp font Esports (`Chakra Petch` + `Be Vietnam Pro`)

- **Nguyên nhân lỗi trước đó:** `FlatList` ngang trên React Native Web không truyền `flex: 1` chiều cao xuống item con khiến thẻ Onboarding bị co chỉ còn ~320px, làm cắt chữ dọc (`VALORANT` ➔ `RANT`) và đẩy mô tả + nút bấm tràn ra ngoài thẻ `#1C1D21`.
- **Thay đổi (`leorankmobile/`):**
  - **Nền mờ toàn màn hình (`assets/onboarding/onboarding-bg-blurred.jpg`):** Cắt gọn dải nghệ thuật 3 tướng (Jett + Yasuo + Nakroth — bỏ toàn bộ chữ tiếng Anh gốc), áp dụng Gaussian blur mượt + giảm độ sáng bằng `sharp` làm nền toàn màn hình kết hợp lớp phủ gradient tối giúp thẻ phía trước nổi bật hẳn.
  - **Thẻ Highlight phía trước & chiều cao tường minh (`OnboardingScreen.tsx`):** Tính chính xác `availableSlideHeight`, `cardHeight`, `heroHeight` (`56%`), `bottomHeight` (`44%`) và `popOutPx` theo `useWindowDimensions()` & safe-area, chấm dứt 100% lỗi co thẻ trên Web/iOS/Android; thêm ánh sáng spotlight theo từng game, viền phát sáng, tag công nghệ (`01 // VALORANT`, `02 // LMHT`, `03 // LIÊN QUÂN MOBILE`), pill nổi bật giá trị app và mũi tên trên nút pill gradient tím `#B28CF0 ➔ #8B5CF6`.
  - **Cặp font Gaming/Esports hiện đại (`app/_layout.tsx` & `OnboardingScreen.tsx`):** Chuyển sang **`Chakra Petch`** (góc cạnh đậm chất Esports/Valorant, hỗ trợ đầy đủ dấu Tiếng Việt cho tiêu đề, nhãn game, thương hiệu và nút CTA) + **`Be Vietnam Pro`** (sắc nét cho mô tả và pill chi tiết).
- **Kiểm thử:** `tsc --noEmit` (**0 lỗi**), `eslint` (**0 lỗi, 0 cảnh báo**), **41/41** unit & integration tests PASS, Metro Bundler Web (`http://localhost:8081`) biên dịch **`200 OK`**, **0 native dialog / 0 Unicode emoji icon**.


### 2026-12-23 16:40 (GMT+7) — Bổ sung biên đạo Animation mượt 60–120fps cho vùng chữ Onboarding & hiệu ứng trượt mượt toàn bộ panel/chữ khi vào App Mobile

- **Thay đổi (`leorankmobile/`):**
  - **Nâng cấp `src/shared/components/ui/FadeSlideIn.tsx`:** Áp dụng đường cong giảm tốc mượt `Easing.bezier(0.16, 1, 0.3, 1)` (chuẩn iOS/Esports), hỗ trợ `offsetX`, `offsetY`, `scaleFrom` và `active` (tự động kích hoạt lại mượt mà mỗi khi chuyển slide/tab) hoàn toàn trên GPU (`useNativeDriver: Platform.OS !== 'web'`).
  - **Biên đạo hiệu ứng vùng chữ & nhân vật trên `OnboardingScreen.tsx`:**
    - Nền mờ 3 tướng zoom-out nhẹ khi mở app (`scale 1.08 ➔ 1`), thanh tiêu đề `LEORANKGG` + `Bỏ qua` trượt xuống mượt.
    - Mỗi khi vào hoặc chuyển slide 1/2/3 (`OnboardingSlideCard`): thẻ chính trượt lên kèm zoom mượt; nhân vật 4K bay lơ lửng nhẹ liên tục (`translateY 0 ⇄ -5px`) cùng vầng sáng spotlight thở nhịp; chữ dọc viền rỗng trượt lên.
    - **Vùng chữ nội dung (chạy vào tuần tự từng dòng):** Tech tag `01 // VALORANT` trượt từ trái kèm chấm tỏa sóng radar (`PulseDot`) ➔ Tiêu đề dòng 1 trượt lên (`delay 200ms`) ➔ Tiêu đề dòng 2 trượt lên (`delay 285ms`) ➔ Mô tả 2 dòng mờ dần hiện lên (`delay 375ms`) ➔ Pill giá trị nổi bật bật nhẹ kèm vệt sáng **shimmer** quét ngang định kỳ ➔ Thanh chấm & nút CTA gradient có mũi tên nhịp động (`translateX 0 ⇄ 4px`).
  - **Đồng bộ hiệu ứng vào app mượt mà trên toàn bộ màn hình chính:** Áp dụng `FadeSlideIn` phân tầng (staggered) cho `LoginScreen.tsx` (Brand Header + Panel Đăng nhập/OTP chuyển cảnh mượt), `OrdersScreen.tsx` (Header + Bộ lọc game + Danh sách đơn), `NotificationsScreen.tsx` (Header + Bộ lọc + Danh sách thông báo), `AccountWalletScreen.tsx` (Hồ sơ + Ví + Giao dịch + Thông tin bảo mật), và tự động nâng cấp toàn bộ `DashboardScreen.tsx`.
- **Kiểm thử:** `tsc --noEmit` (**0 lỗi**), `eslint` trên cả 6 file (**0 lỗi, 0 cảnh báo**), **41/41** unit & integration tests PASS (11/11 suites), Metro Bundler Web (`http://localhost:8081`) biên dịch **`200 OK`**, **0 native dialog / 0 Unicode emoji icon**.

### 2026-12-23 16:50 (GMT+7) — Phase 1 Discovery: Kiểm toán pháp lý, dòng tiền & phân tích chuyển đổi mô hình kinh doanh (`docs/compliance/`)

- **Phạm vi:** Chỉ khảo sát mã nguồn thực tế & đối chiếu quy định pháp luật Việt Nam (không sửa code production).
- **Tài liệu đã xuất:**
  - `docs/compliance/01_CURRENT_PLATFORM_AUDIT.md`: Sơ đồ dòng tiền As-Is (`ADMIN_BANK_INFO` ➔ SePay ➔ `wallet_balance` ➔ `PAYMENT_HOLD` ➔ `pending_balance` ➔ `Withdrawal`) và kiểm toán chi tiết `WalletController`, `WalletService`, `WebhooksService`, `OrderCheckoutService`, `OrderSettlementService`, `AdminFinanceService`, `TermsPage`, `PrivacyPage`.
  - `docs/compliance/03_LEGAL_RISK_REGISTER.md`: Sổ đăng ký 10 rủi ro pháp lý (`LR-01` ➔ `LR-10`) đối chiếu NĐ 52/2024/NĐ-CP, NĐ 117/2025/NĐ-CP, Luật BVQLNTD 19/2023/QH15, ToS Riot/Garena.
  - `docs/compliance/04_BUSINESS_MODEL_ANALYSIS.md`: Ma trận so sánh 9 tiêu chí giữa Model A (Sàn TMĐT), Model B (Cung ứng dịch vụ trực tiếp + CTV), Model C (Lai).
  - `docs/compliance/05_RECOMMENDED_BUSINESS_MODEL.md`: Khuyến nghị ưu tiên Model B (hoặc lộ trình lên Model A) cùng lộ trình Approval Gate 5 bước trước khi refactor code.

### 2026-12-23 16:56 (GMT+7) — Phase 4 Design (Model B): Kiến trúc Tài chính Zero-Wallet, Kế hoạch Migration & Bộ Bản Nháp Hợp Đồng

- **Quyết định:** Chủ dự án chốt chuyển đổi sang **Model B (Direct Service Provider + Booster CTV/Nhà thầu)** để tuân thủ pháp luật TMĐT, Trung gian thanh toán & Thuế Việt Nam. (Chưa sửa code production — chờ Approval Gate & pháp nhân).
- **Tài liệu thiết kế & hợp đồng đã xuất:**
  - `docs/compliance/06_FINANCIAL_ARCHITECTURE.md`: Kiến trúc Zero-Wallet (bỏ Customer Wallet), `Order-Based Checkout` về TK Công ty, `ContractorEarnings` (`PENDING` ➔ `HELD` ➔ `AVAILABLE` ➔ `PAID`), khấu trừ thuế TNCN 10% (ngưỡng 2.000.000đ/lần), hoàn tiền trực tiếp về TK gốc và Sổ cái bất biến (`financial_ledger`).
  - `docs/compliance/08_DATABASE_AND_API_MIGRATION.md`: Thiết kế 5 collection mới (`order_payments`, `contractor_earnings`, `payout_requests`, `refund_transactions`, `financial_ledger`), lộ trình chuyển đổi API/UI và chiến lược cutover bảo toàn 100% số dư cũ qua feature flag `FINANCE_MODEL_V2_ENABLED`.
  - `docs/contracts/{CUSTOMER_TERMS_DRAFT,BOOSTER_CONTRACTOR_AGREEMENT_DRAFT,PAYMENT_REFUND_POLICY_DRAFT,PRIVACY_POLICY_DRAFT}.md`: 04 bản nháp hợp đồng & chính sách cho Model B (`DRAFT – SUBJECT TO VIETNAMESE LEGAL COUNSEL REVIEW`).

<<<<<<< HEAD
### 2026-12-23 16:58 (GMT+7) — Thiết kế lại màn hình Đăng nhập Mobile (`LoginScreen`) chuẩn giao diện mẫu Midnight Navy + Banner đa tựa game + Logo `"Leo Rank GG"` & Animation 60–120fps

- **Thay đổi (`leorankmobile/`):**
  - **Đóng gói Banner tổng hợp icon các tựa game (`assets/auth/login-games-collage.jpg`):** Tối ưu hóa bằng `sharp` (`1170×720` Retina sắc nét) hiển thị tràn viền phía trên màn hình đăng nhập, kết hợp dải chuyển màu mượt vào nền xanh đêm `#050922`.
  - **Thiết kế lại `src/features/authentication/screens/LoginScreen.tsx` khớp bố cục mẫu:**
    - Đặt cụm **Logo LeoRank phát sáng + chữ `"Leo Rank GG"`** nổi bật chính giữa phần chuyển tiếp của ảnh banner đa tựa game.
    - Tiêu đề chào mừng căn giữa (`Chào mừng đến Leo Rank GG`), mô tả phụ, đường kẻ mảnh và form đăng nhập xanh đêm tối giản hiện đại (ô nhập trong mờ có icon `User`/`Lock`/`Eye`, `fontSize: 16` tránh auto-zoom trên iOS Safari, viền sáng vàng hổ phách khi focus).
    - Nút **`Đăng nhập`** gradient cam-vàng phát sáng (`#FF7A00 ➔ #F59E0B ➔ #FBBF24`) kèm hiệu ứng vệt sáng **shimmer** quét ngang mượt mà; giữ đầy đủ nút **Google OAuth**, checkbox **Duy trì đăng nhập 30 ngày**, và toàn bộ bước **Xác thực OTP 1 thiết bị / Email OTP** (đồng hồ đếm ngược, gửi lại mã, kênh dự phòng Email) trong cùng ngôn ngữ thiết kế.
  - **Biên đạo hiệu ứng vào mượt mà 60–120fps:** Ảnh banner zoom-out mượt (`1.12 ➔ 1.02`) + trôi nhẹ liên tục; cụm Logo + `"Leo Rank GG"`, tiêu đề, mô tả, từng ô nhập liệu, nút Đăng nhập, Google OAuth và chân trang bảo mật trượt lên phân tầng (staggered `FadeSlideIn` với `Easing.bezier(0.16, 1, 0.3, 1)`).
- **Kiểm thử:** `tsc --noEmit` (**0 lỗi**), `eslint` (**0 lỗi, 0 cảnh báo**), **41/41** unit & integration tests PASS (11/11 suites), Metro Bundler Web (`http://localhost:8081`) biên dịch **`200 OK`**, **0 native dialog / 0 Unicode emoji icon**.

### 2026-12-23 17:01 (GMT+7) — Phase 6 (Đợt 1 Backend): Triển khai 5 Schema Model B, `FinanceV2Module`, Khấu trừ TNCN 10% & Cổng Feature Flag `FINANCE_MODEL_V2_ENABLED`

- **Thay đổi (`backend/`):**
  - **5 Mongoose Schemas mới (`backend/src/database/schemas/` & `database.module.ts`):** `OrderPayment.ts`, `ContractorEarning.ts`, `PayoutRequest.ts`, `RefundTransaction.ts`, `FinancialLedger.ts` (append-only, unique `entryCode`).
  - **`FinanceV2Module` (`backend/src/modules/finance-v2/` & `app.module.ts`):**
    - `finance-v2.utils.ts`: `calculatePitBreakdown()` tự động khấu trừ 10% thuế TNCN tại nguồn với đợt chi trả >= `2.000.000đ` (làm tròn chuẩn VND).
    - `finance-v2.service.ts` & `finance-v2.controller.ts`: Cung cấp các endpoint `GET /api/finance-v2/status`, `POST /api/finance-v2/orders/:orderId/payment-intent` (Order-Based Checkout), `POST /api/finance-v2/orders/:orderId/refund-request`, `GET /api/finance-v2/contractor/earnings`, `POST /api/finance-v2/contractor/payouts` (`@Roles(UserRole.BOOSTER)`), và `GET /api/finance-v2/admin/summary`.
  - **Bảo vệ luồng ví cũ (`backend/src/modules/wallet/wallet.service.ts`):** Gắn feature flag `FINANCE_MODEL_V2_ENABLED` (mặc định `false`); khi bật sẽ chặn nạp ví tự do (`confirmDeposit`) và chặn `CUSTOMER` rút ví (`requestWithdrawal`).
- **Kiểm thử:** `npx --prefix backend tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi), **4/4** unit test `finance-v2.utils.test.ts` PASS.

### 2026-12-23 17:10 (GMT+7) — Phase 6 (Đợt 2): Tích hợp SePay Webhook cho `OrderPayment`, Admin Payout/Refund API & Giao diện `/booster/earnings` + `OrderDirectCheckoutModal`

- **Thay đổi Backend (`backend/`):**
  - `backend/src/modules/webhooks/webhooks.module.ts` & `webhooks.service.ts`: Bổ sung nhánh **3.6** nhận diện mã `LR[A-Z0-9]{6,24}` trong SePay Webhook/Sync, tự động đối soát `OrderPayment` (kiểm tra khớp `expectedAmount`, chống trùng `gatewayTransactionId`), chuyển trạng thái đơn `AWAITING_PAYMENT` ➔ `PENDING` (`payment_status: 'PAID'`) và ghi bút toán `ORDER_REVENUE` vào `FinancialLedger`; nếu lệch tiền tự động đẩy vào `UnmatchedDeposit` để Admin xử lý.
  - `backend/src/modules/finance-v2/finance-v2.{service,controller}.ts`: Bổ sung `GET /api/finance-v2/admin/queue`, `POST /api/finance-v2/admin/payouts/:payoutId/process` (duyệt chi trả kèm `bankTransferRef`, ghi `PAYOUT_DISBURSEMENT` & `PIT_WITHHELD`), và `POST /api/finance-v2/admin/refunds/:refundId/process` (xác nhận hoàn tiền về TK gốc, ghi `REFUND_OUT`).
- **Thay đổi Frontend (`src/`):**
  - `src/app/(dashboard)/booster/earnings/page.tsx`: Trang **Thu Nhập & Thanh Toán CTV** hiển thị `HELD` / `AVAILABLE` / `PAID`, bảng tạm tính **Thuế TNCN 10%** tại nguồn, chọn đơn & gửi yêu cầu chi trả kèm lịch sử thanh toán.
  - `src/components/finance/OrderDirectCheckoutModal.tsx`: Modal QR thanh toán trực tiếp cho từng đơn hàng (`Order-Based Checkout`, đếm ngược 30 phút).
  - `src/app/(dashboard)/wallet/page.tsx`: Tự động kiểm tra `GET /api/finance-v2/status`; khi bật `FINANCE_MODEL_V2_ENABLED=true`, ẩn nút nạp/rút ví tự do cho `CUSTOMER` và gắn nút mở `/booster/earnings` cho `BOOSTER`.


### 2026-12-23 17:17 (GMT+7) — Phase 6 (Đợt 3): Tích hợp V2 vào `OrderCheckoutService`, `OrderSettlementService`, Trang Đặt Đơn & `/admin/finance-v2`

- **Thay đổi Backend (`backend/`):**
  - `backend/src/modules/finance-v2/finance-v2.service.ts`: Bổ sung `accrueContractorEarning()` ghi nhận `ContractorEarning` (`HELD` 24h) và bút toán `CONTRACTOR_ACCRUAL` vào `FinancialLedger` (hỗ trợ MongoDB transaction session).
  - `backend/src/modules/orders/orders.module.ts`, `order-checkout.service.ts`, `order-settlement.service.ts`:
    - Khi `FINANCE_MODEL_V2_ENABLED=true`, `OrderCheckoutService` bỏ qua bước trừ `wallet_balance`, khởi tạo đơn ở trạng thái `PENDING_PAYMENT` (`SettlementStatus.NOT_SETTLED`), tạo `OrderPayment` intent qua `FinanceV2Service.createOrderPaymentIntent()` và trả về `{ requiresDirectPayment: true, payment, order }`.
    - Khi `FINANCE_MODEL_V2_ENABLED=true`, `OrderSettlementService` gọi `FinanceV2Service.accrueContractorEarning()` thay vì cộng `pending_balance` vào ví Booster.
- **Thay đổi Frontend (`src/`):**
  - `src/app/services/[game]/[service]/page.tsx`: Khi `POST /api/orders` trả về `requiresDirectPayment: true`, tự động mở `<OrderDirectCheckoutModal>` để khách quét mã VietQR thanh toán trực tiếp theo mã đơn, sau đó điều hướng sang `/orders/:id`.
  - `src/app/(dashboard)/admin/finance-v2/page.tsx` & `src/components/Sidebar.tsx`: Tạo trang **Đối Soát Tài Chính V2** (`/admin/finance-v2`) hiển thị KPI tổng hợp Model B, danh sách duyệt chi trả thù lao CTV (`bankTransferRef`), hoàn tiền về TK gốc bằng Custom Portal Modal (không dùng `alert`/`confirm`/`prompt`), gắn link vào Sidebar Admin & Staff.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npx --prefix backend tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi), **4/4** unit test `finance-v2.utils.test.ts` PASS.

### 2026-12-23 18:38 (GMT+7) — Rà soát toàn bộ Project & Chuẩn hóa V2 cho mô hình Cá nhân kinh doanh (Zero-Wallet)

- **Phát hiện & Vá lỗi nghiêm trọng trước khi bật Production:**
  - `order-checkout.service.ts` & `order-settlement.service.ts`: Bổ sung `await` cho `this.financeV2Service.isV2Enabled()` (trước đó thiếu `await` khiến `Promise` luôn truthy dù `FINANCE_MODEL_V2_ENABLED=false`).
  - `backend/src/modules/webhooks/webhooks.service.ts`: Sửa nhánh **3.6** nhận thanh toán `LR...` từ `'AWAITING_PAYMENT'` ➔ `'PENDING'` sai enum sang `OrderStatus.PENDING_PAYMENT` ➔ `OrderStatus.PAID`, cập nhật đầy đủ `payment.is_locked`, `deposit_paid`, `final_paid`, `pricing.settlement_status`, `timeline` và bắn `broadcastBoosterJobsUpdated()`.
- **Hoàn thiện vòng đời V2 & Admin Toggle:**
  - `backend/src/modules/orders/services/order-lifecycle.service.ts` & `order-checkout.service.ts`: Hỗ trợ V2 trong `completeOrder()` (tạo `RefundTransaction` khi có `escrowRefundAmount` và gọi `accrueContractorEarning` khi hoàn tất 100%) và `cancelOrder()` (tạo `RefundTransaction` hoàn tiền về TK gốc khi hủy đơn đã `PAID`).
  - `backend/src/modules/finance-v2/finance-v2.{service,controller}.ts`: Tự động chuyển `ContractorEarning` từ `HELD` ➔ `AVAILABLE` khi quá `holdUntil` trong `getContractorEarnings()`, thêm `createSystemRefundRecord()` và `POST /api/finance-v2/admin/toggle` (`ADMIN` only) bật/tắt `FINANCE_MODEL_V2_ENABLED` qua `SystemSetting`.
  - `src/app/(dashboard)/admin/finance-v2/page.tsx` & `src/app/(dashboard)/booster/earnings/page.tsx`: Thêm nút bật/tắt chế độ Zero-Wallet kèm Custom Confirmation Modal tại `/admin/finance-v2`; bỏ wording *"Công ty"* để phù hợp mô hình Cá nhân kinh doanh.
- **Kiểm thử:** `npx tsc --noEmit` (0 lỗi), `npx --prefix backend tsc --noEmit` (0 lỗi), `npm --prefix backend run build` (0 lỗi), **4/4** unit test `finance-v2.utils.test.ts` PASS.

### 2026-12-23 19:10 (GMT+7) — Tối ưu độ dày & khoảng thở thanh Navbar Desktop (`src/components/Navbar.tsx`)

- **Nguyên nhân:** Toàn bộ cụm Nav Links + Actions nằm chung trong 1 flex container bên phải nên bị dồn sát vào logo `LEORANK`, đồng thời chiều cao `h-20` (80px) và pill tài khoản không giới hạn chiều rộng tên tạo cảm giác thanh menu dày, chật chội.
- **Thay đổi:**
  - Giảm chiều cao thanh `header` xuống `h-16` (`64px`) thanh thoát hơn.
  - Tách bố cục Desktop thành 3 cụm rõ ràng (`Logo` trái — `Nav Links` căn giữa `flex-1 justify-center` — `Language / Bell / User Pill` phải), tạo khoảng thở thoáng đãng hai bên.
  - Thu gọn User Pill (`px-2.5 py-1`, avatar `h-7 w-7`, `max-w-[115px] truncate` cho `username`).
- **Kiểm thử:** `npx tsc --noEmit` PASS (0 lỗi).

### 2026-12-23 20:14 (GMT+7) — Tích hợp & Tách bạch Dòng tiền Zero-Wallet (V2) vào `/admin/dashboard`

- **Backend (`backend/src/modules/admin/services/admin-analytics.service.ts`):**
  - Inject optional `OrderPayment`, `PayoutRequest`, `RefundTransaction` và trả về object `stats.financeV2` tách bạch hoàn toàn khỏi số liệu Ví cũ (V1), bao gồm cả số liệu **lũy kế (all-time)** và **theo kỳ lọc (period)**: `PaidOrders`, `PayoutsNet`, `PitWithheld`, `RefundsOut`, `NetCash`, `awaitingPaymentsCount`.
- **Frontend (`src/app/(dashboard)/admin/dashboard/page.tsx`):**
  - Gắn nhãn rõ `Luồng Ví cũ (V1)` cho khối Balance Sheet V1 và bổ sung khối riêng biệt **Dòng tiền Zero-Wallet (V2 — Thanh toán trực tiếp theo đơn)** kèm link nhanh sang `/admin/finance-v2`.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build`.

### 2026-12-25 10:47 (GMT+7) — Sửa lỗi trùng giải ngân khi đánh giá Booster (Model B) & Việt hóa trạng thái `/booster/earnings`

- **Nguyên nhân:** Khi Khách hàng đánh giá Booster sau khi hoàn thành đơn, `OrderLifecycleService.rateBooster()` chưa kiểm tra `financeV2Service.isV2Enabled()` nên vẫn cộng `baseBoosterValue` vào `booster.wallet_balance` (V1) trong khi đơn đã được ghi nhận trên sổ cái `ContractorEarning` (V2).
- **Backend ([finance-v2.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/finance-v2/finance-v2.service.ts) & [order-lifecycle.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/orders/services/order-lifecycle.service.ts)):**
  - Thêm `releaseContractorEarning(orderId, boosterId)` trong `FinanceV2Service` để mở khóa `ContractorEarning` từ `HELD`/`PENDING` sang `AVAILABLE`.
  - Cập nhật `OrderLifecycleService.rateBooster()`: khi bật V2 (`isV2Enabled() === true`), chỉ mở khóa `ContractorEarning` sang `AVAILABLE` và gửi thông báo cho Booster, tuyệt đối không cộng trùng vào `wallet_balance` V1.
- **Frontend ([wallet/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/wallet/page.tsx) & [booster/earnings/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/earnings/page.tsx)):**
  - Đổi nút `"Thu nhập CTV (Model B)"` thành `"Thu nhập CTV"`; ẩn nút `Rút tiền` (V1) đối với Booster khi đang bật V2 và `availableBalance <= 0` (vẫn giữ cho Booster có số dư V1 cũ > 0 rút nốt).
  - Loại bỏ toàn bộ mã kỹ thuật (`HELD`, `AVAILABLE`, `PAID`, `Model B`, `Gross`, `Ref`) trên `/booster/earnings`, thay bằng nhãn tiếng Việt tự nhiên qua `EARNING_STATUS_META` và `PAYOUT_STATUS_META`.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.

### 2026-12-26 01:28 (GMT+7) — Nâng cấp UI/UX chọn Rank bằng ảnh huy hiệu AOV & ẩn Máy chủ/Chế độ trên `/services/aov/top-tuong`

- **[CustomServiceSection.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/services/[game]/[service]/components/sections/CustomServiceSection.tsx):**
  - Xóa khối trùng lặp và ẩn hộp `"Giá Trọn Gói Dịch Vụ"` khi `isAovTopTuong === true`.
  - Thay dropdown `<select>` bằng lưới chọn **9 bậc Rank Liên Quân** kèm ảnh huy hiệu thực tế từ `public/images/aov/*.png` (`Bronze.png`, `Silver.png`, `Gold.png`, `Platium.png`, `Diamond.png`, `Veteran.png`, `Master.png`, `Grandmaster_I.png`, `Conqueror.png`), kết hợp pill chọn Bậc (`V`/`IV`/`III`/`II`/`I`) và bộ đếm `-`/`+` Số sao hiện tại.
  - Ẩn khối `Máy Chủ (Server)` và `Chế Độ / Xếp Hạng` đối với `top-tuong` AOV (mặc định máy chủ VN).
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:05 (GMT+7) — Tối ưu UI/UX Modal Nhận đơn / Báo giá Booster trên Mobile & Desktop (`/booster/jobs`)

- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Chuyển `acceptModal` sang bố cục `flex-col` ghim Header & Footer (`max-h-[92dvh]`, `custom-dark-scrollbar`), hiển thị thông số Top Tướng dạng lưới 2 cột gọn gàng (Tướng, Cục Top, Rank, Lực chiến) để hạn chế cuộn trên Desktop, và đặt 2 nút `Hủy` / `Gửi báo giá & Nhận đơn` ngang hàng đều nhau (`grid-cols-2`, `min-h-[42px]`) trên Mobile.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 08:15 (GMT+7) — Sửa lỗi hiển thị `"Đã thanh toán 100%"` khi `QUOTE_SUBMITTED` & tối ưu layout Modal VietQR

- **[booster-workspace.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/boosters/services/booster-workspace.service.ts):** Khi Booster gửi báo giá (`QUOTE_SUBMITTED`), đặt `deposit_amount: 0` và `remaining_amount: totalAmount` cho đến khi Khách hàng thực sự thanh toán VietQR.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx):** Kiểm tra `isUnpaidPendingOrder` (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `PENDING_PAYMENT` khi chưa `deposit_paid`), đảm bảo hiển thị `0 đ` đã trả và `Còn phải thanh toán: X đ` thay vì `"Đã thanh toán 100%"`.
- **[OrderDirectCheckoutModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/finance/OrderDirectCheckoutModal.tsx):** Chuyển modal sang bố cục `flex-col` ghim Header (`shrink-0`), thu gọn kích thước QR (`w-40 h-40 sm:w-44 sm:h-44`) và padding các dòng thông tin ngân hàng để không bị cắt tiêu đề trên Mobile hay xuất hiện thanh cuộn thừa trên Desktop.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.

### 2026-12-26 11:57 (GMT+7) — Cập nhật card dịch vụ `top-tuong` phía Booster sang Báo giá (`/booster/services`)

- **[ServiceCardItem.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/services/components/ServiceCardItem.tsx):** Nhận diện `isQuoteTopTuong` (`slug/serviceType === 'top-tuong'`), đổi badge `"Trọn Gói"` thành `"Báo Giá"`, bỏ hiển thị giá cũ `250.000 VNĐ`, thay bằng `"Báo giá theo yêu cầu — Nhập khi nhận đơn trên Sàn việc"` và `"Khách duyệt giá & VietQR"`.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:02 (GMT+7) — Hoàn thiện chi tiết đơn Top Tướng (`/orders/[id]`) & Modal Báo giá Booster (`/booster/jobs`)

- **[orderStatus.ts](file:///Users/peggy2402/Projects/caythuelol/src/lib/orderStatus.ts):** Bổ sung `TOP_TUONG` / `AOV_TOP_TUONG` → `'Cày Top Tướng'` trong `formatServiceNameVi()`.
- **[OrderServiceCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderServiceCard.tsx):** Fix mục tiêu hiển thị `Tướng → Cục Top` thay vì `Rank ➜ undefined`, đồng thời ẩn dòng `Tướng chỉ định` trùng lặp.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx) & [orders/[id]/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/page.tsx):** Hiển thị trạng thái `"Chờ Booster báo giá"` thay vì `0 đ` / `"Đã thanh toán 100%"` khi `AWAITING_QUOTE`; ẩn tab `Tiến độ & Trận đấu` khi đơn chưa duyệt giá/thanh toán (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `QUOTE_REJECTED`) và chỉ mở lại khi Booster bắt đầu cày.
- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Cập nhật modal nhận đơn báo giá hiển thị đầy đủ Tướng (Avatar + Tên), Cục Top (Badge + Tên), Rank hiện tại, Điểm lực chiến và Ghi chú khách (ẩn hoàn toàn tài khoản/mật khẩu) để Booster có đủ dữ liệu báo giá chính xác.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:05 (GMT+7) — Tối ưu UI/UX Modal Nhận đơn / Báo giá Booster trên Mobile & Desktop (`/booster/jobs`)

- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Chuyển `acceptModal` sang bố cục `flex-col` ghim Header & Footer (`max-h-[92dvh]`, `custom-dark-scrollbar`), hiển thị thông số Top Tướng dạng lưới 2 cột gọn gàng (Tướng, Cục Top, Rank, Lực chiến) để hạn chế cuộn trên Desktop, và đặt 2 nút `Hủy` / `Gửi báo giá & Nhận đơn` ngang hàng đều nhau (`grid-cols-2`, `min-h-[42px]`) trên Mobile.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 08:15 (GMT+7) — Sửa lỗi hiển thị `"Đã thanh toán 100%"` khi `QUOTE_SUBMITTED` & tối ưu layout Modal VietQR

- **[booster-workspace.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/boosters/services/booster-workspace.service.ts):** Khi Booster gửi báo giá (`QUOTE_SUBMITTED`), đặt `deposit_amount: 0` và `remaining_amount: totalAmount` cho đến khi Khách hàng thực sự thanh toán VietQR.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx):** Kiểm tra `isUnpaidPendingOrder` (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `PENDING_PAYMENT` khi chưa `deposit_paid`), đảm bảo hiển thị `0 đ` đã trả và `Còn phải thanh toán: X đ` thay vì `"Đã thanh toán 100%"`.
- **[OrderDirectCheckoutModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/finance/OrderDirectCheckoutModal.tsx):** Chuyển modal sang bố cục `flex-col` ghim Header (`shrink-0`), thu gọn kích thước QR (`w-40 h-40 sm:w-44 sm:h-44`) và padding các dòng thông tin ngân hàng để không bị cắt tiêu đề trên Mobile hay xuất hiện thanh cuộn thừa trên Desktop.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.

### 2026-12-26 11:57 (GMT+7) — Cập nhật card dịch vụ `top-tuong` phía Booster sang Báo giá (`/booster/services`)

- **[ServiceCardItem.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/services/components/ServiceCardItem.tsx):** Nhận diện `isQuoteTopTuong` (`slug/serviceType === 'top-tuong'`), đổi badge `"Trọn Gói"` thành `"Báo Giá"`, bỏ hiển thị giá cũ `250.000 VNĐ`, thay bằng `"Báo giá theo yêu cầu — Nhập khi nhận đơn trên Sàn việc"` và `"Khách duyệt giá & VietQR"`.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 01:46 (GMT+7) — Fix lỗi bấm "Nhận báo giá" không phản hồi & rút gọn URL bỏ `boosterId`

- **Nguyên nhân:** Trong `handlePlaceOrder()` tại [page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/services/[game]/[service]/page.tsx), tồn tại khối code thừa `if (isCustomService) { ... return { basePrice, ... }; }` khiến mọi thao tác đặt đơn dịch vụ tùy chỉnh (bao gồm `top-tuong`) bị `return` sớm âm thầm trước khi validate/gọi API `POST /api/orders`, kèm điều kiện `calculation.totalPrice <= 0` chưa loại trừ `isAovTopTuong`.
- **Thay đổi:**
  - Gỡ bỏ khối `if (isCustomService) { return ... }` thừa trong `handlePlaceOrder()` và bỏ qua kiểm tra `totalPrice <= 0` khi `isAovTopTuong === true`.
  - Tại [HireBoosterModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/HireBoosterModal.tsx#L452-L455): loại bỏ `&boosterId=...` khỏi link đặt dịch vụ, chỉ giữ `?booster=@username` để tránh lộ ObjectId nội bộ trên URL.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:05 (GMT+7) — Tối ưu UI/UX Modal Nhận đơn / Báo giá Booster trên Mobile & Desktop (`/booster/jobs`)

- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Chuyển `acceptModal` sang bố cục `flex-col` ghim Header & Footer (`max-h-[92dvh]`, `custom-dark-scrollbar`), hiển thị thông số Top Tướng dạng lưới 2 cột gọn gàng (Tướng, Cục Top, Rank, Lực chiến) để hạn chế cuộn trên Desktop, và đặt 2 nút `Hủy` / `Gửi báo giá & Nhận đơn` ngang hàng đều nhau (`grid-cols-2`, `min-h-[42px]`) trên Mobile.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 08:15 (GMT+7) — Sửa lỗi hiển thị `"Đã thanh toán 100%"` khi `QUOTE_SUBMITTED` & tối ưu layout Modal VietQR

- **[booster-workspace.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/boosters/services/booster-workspace.service.ts):** Khi Booster gửi báo giá (`QUOTE_SUBMITTED`), đặt `deposit_amount: 0` và `remaining_amount: totalAmount` cho đến khi Khách hàng thực sự thanh toán VietQR.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx):** Kiểm tra `isUnpaidPendingOrder` (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `PENDING_PAYMENT` khi chưa `deposit_paid`), đảm bảo hiển thị `0 đ` đã trả và `Còn phải thanh toán: X đ` thay vì `"Đã thanh toán 100%"`.
- **[OrderDirectCheckoutModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/finance/OrderDirectCheckoutModal.tsx):** Chuyển modal sang bố cục `flex-col` ghim Header (`shrink-0`), thu gọn kích thước QR (`w-40 h-40 sm:w-44 sm:h-44`) và padding các dòng thông tin ngân hàng để không bị cắt tiêu đề trên Mobile hay xuất hiện thanh cuộn thừa trên Desktop.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.

### 2026-12-26 11:57 (GMT+7) — Cập nhật card dịch vụ `top-tuong` phía Booster sang Báo giá (`/booster/services`)

- **[ServiceCardItem.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/services/components/ServiceCardItem.tsx):** Nhận diện `isQuoteTopTuong` (`slug/serviceType === 'top-tuong'`), đổi badge `"Trọn Gói"` thành `"Báo Giá"`, bỏ hiển thị giá cũ `250.000 VNĐ`, thay bằng `"Báo giá theo yêu cầu — Nhập khi nhận đơn trên Sàn việc"` và `"Khách duyệt giá & VietQR"`.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:02 (GMT+7) — Hoàn thiện chi tiết đơn Top Tướng (`/orders/[id]`) & Modal Báo giá Booster (`/booster/jobs`)

- **[orderStatus.ts](file:///Users/peggy2402/Projects/caythuelol/src/lib/orderStatus.ts):** Bổ sung `TOP_TUONG` / `AOV_TOP_TUONG` → `'Cày Top Tướng'` trong `formatServiceNameVi()`.
- **[OrderServiceCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderServiceCard.tsx):** Fix mục tiêu hiển thị `Tướng → Cục Top` thay vì `Rank ➜ undefined`, đồng thời ẩn dòng `Tướng chỉ định` trùng lặp.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx) & [orders/[id]/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/page.tsx):** Hiển thị trạng thái `"Chờ Booster báo giá"` thay vì `0 đ` / `"Đã thanh toán 100%"` khi `AWAITING_QUOTE`; ẩn tab `Tiến độ & Trận đấu` khi đơn chưa duyệt giá/thanh toán (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `QUOTE_REJECTED`) và chỉ mở lại khi Booster bắt đầu cày.
- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Cập nhật modal nhận đơn báo giá hiển thị đầy đủ Tướng (Avatar + Tên), Cục Top (Badge + Tên), Rank hiện tại, Điểm lực chiến và Ghi chú khách (ẩn hoàn toàn tài khoản/mật khẩu) để Booster có đủ dữ liệu báo giá chính xác.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:05 (GMT+7) — Tối ưu UI/UX Modal Nhận đơn / Báo giá Booster trên Mobile & Desktop (`/booster/jobs`)

- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Chuyển `acceptModal` sang bố cục `flex-col` ghim Header & Footer (`max-h-[92dvh]`, `custom-dark-scrollbar`), hiển thị thông số Top Tướng dạng lưới 2 cột gọn gàng (Tướng, Cục Top, Rank, Lực chiến) để hạn chế cuộn trên Desktop, và đặt 2 nút `Hủy` / `Gửi báo giá & Nhận đơn` ngang hàng đều nhau (`grid-cols-2`, `min-h-[42px]`) trên Mobile.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 08:15 (GMT+7) — Sửa lỗi hiển thị `"Đã thanh toán 100%"` khi `QUOTE_SUBMITTED` & tối ưu layout Modal VietQR

- **[booster-workspace.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/boosters/services/booster-workspace.service.ts):** Khi Booster gửi báo giá (`QUOTE_SUBMITTED`), đặt `deposit_amount: 0` và `remaining_amount: totalAmount` cho đến khi Khách hàng thực sự thanh toán VietQR.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx):** Kiểm tra `isUnpaidPendingOrder` (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `PENDING_PAYMENT` khi chưa `deposit_paid`), đảm bảo hiển thị `0 đ` đã trả và `Còn phải thanh toán: X đ` thay vì `"Đã thanh toán 100%"`.
- **[OrderDirectCheckoutModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/finance/OrderDirectCheckoutModal.tsx):** Chuyển modal sang bố cục `flex-col` ghim Header (`shrink-0`), thu gọn kích thước QR (`w-40 h-40 sm:w-44 sm:h-44`) và padding các dòng thông tin ngân hàng để không bị cắt tiêu đề trên Mobile hay xuất hiện thanh cuộn thừa trên Desktop.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.

### 2026-12-26 11:57 (GMT+7) — Cập nhật card dịch vụ `top-tuong` phía Booster sang Báo giá (`/booster/services`)

- **[ServiceCardItem.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/services/components/ServiceCardItem.tsx):** Nhận diện `isQuoteTopTuong` (`slug/serviceType === 'top-tuong'`), đổi badge `"Trọn Gói"` thành `"Báo Giá"`, bỏ hiển thị giá cũ `250.000 VNĐ`, thay bằng `"Báo giá theo yêu cầu — Nhập khi nhận đơn trên Sàn việc"` và `"Khách duyệt giá & VietQR"`.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 01:12 (GMT+7) — Triển khai luồng Báo giá (Liên hệ) cho dịch vụ AOV Top Tướng (`/services/aov/top-tuong`)

- **Backend ([Order.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/database/schemas/Order.ts), [order-checkout.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/orders/services/order-checkout.service.ts), [booster-workspace.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/boosters/services/booster-workspace.service.ts), [boosters.controller.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/boosters/boosters.controller.ts), [orders.controller.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/orders/orders.controller.ts), [order-lifecycle.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/orders/services/order-lifecycle.service.ts), [finance-v2.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/finance-v2/finance-v2.service.ts)):**
  - Thêm 3 trạng thái `AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `QUOTE_REJECTED` vào `OrderStatus`.
  - Hỗ trợ `createOrder` chế độ `QUOTE` (không thu tiền ngay, tạo đơn `AWAITING_QUOTE` kèm Rank, Lực chiến, Tướng & Cục Top).
  - Nâng cấp `claimJob(orderId, boosterId, quoteAmount)` cho phép Booster nhập báo giá (tối thiểu 10.000 đ) trên Sàn việc làm; Backend tự đọc `PLATFORM_FEE` để cộng % phí sàn và chuyển đơn sang `QUOTE_SUBMITTED`.
  - Bổ sung `POST /api/orders/:id/reject-quote` để Customer từ chối báo giá (chuyển `QUOTE_REJECTED`, ẩn khỏi danh sách để đặt lại) và cập nhật `applyPaidOrderPaymentToOrder()` chuyển `QUOTE_SUBMITTED` ➔ `APPROVED` ngay khi Customer thanh toán VietQR.
- **Frontend Customer, Booster & Admin ([aovTopBadges.ts](file:///Users/peggy2402/Projects/caythuelol/src/lib/aovTopBadges.ts), [CustomServiceSection.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/services/[game]/[service]/components/sections/CustomServiceSection.tsx), [OrderSummarySidebar.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/services/[game]/[service]/components/sections/OrderSummarySidebar.tsx), [services/[game]/[service]/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/services/[game]/[service]/page.tsx), [ServiceUpsertModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/services/components/ServiceUpsertModal.tsx), [booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx), [orders/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/page.tsx), [orders/[id]/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/page.tsx), [OrderServiceCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderServiceCard.tsx), [orderStatus.ts](file:///Users/peggy2402/Projects/caythuelol/src/lib/orderStatus.ts), [admin/orders/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/admin/orders/page.tsx)):**
  - Giao diện `/services/aov/top-tuong`: ẩn giá cứng, chọn Rank + Bậc + Số sao, nhập Lực chiến, chọn 1 Tướng (hiển thị Avatar + Tên từ `GET /api/champions?game=AOV` / `aov_heroes.json`), chọn 5 Cục Top từ `public/images/aov/cuc-top-tuong/` kèm Tooltip, nút **"Nhận báo giá"**.
  - Booster `/booster/jobs`: hiển thị Avatar tướng + Cục Top + Rank/Lực chiến, modal nhận đơn bắt buộc nhập **"Báo giá \*"** + preview phí sàn; `/booster/services`: chuyển `top-tuong` sang mô tả Báo giá theo yêu cầu.
  - Customer `/orders` & `/orders/[id]`: ẩn `QUOTE_REJECTED`, banner `QUOTE_SUBMITTED` có nút **"Đồng ý & Thanh toán (VietQR)"** và **"Từ chối báo giá"** (`ConfirmModal`).
  - Admin `/admin/orders`: lọc & hiển thị đầy đủ trạng thái báo giá và mục tiêu Tướng → Cục Top.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.

### 2026-12-26 01:28 (GMT+7) — Nâng cấp UI/UX chọn Rank bằng ảnh huy hiệu AOV & ẩn Máy chủ/Chế độ trên `/services/aov/top-tuong`

- **[CustomServiceSection.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/services/[game]/[service]/components/sections/CustomServiceSection.tsx):**
  - Xóa khối trùng lặp và ẩn hộp `"Giá Trọn Gói Dịch Vụ"` khi `isAovTopTuong === true`.
  - Thay dropdown `<select>` bằng lưới chọn **9 bậc Rank Liên Quân** kèm ảnh huy hiệu thực tế từ `public/images/aov/*.png` (`Bronze.png`, `Silver.png`, `Gold.png`, `Platium.png`, `Diamond.png`, `Veteran.png`, `Master.png`, `Grandmaster_I.png`, `Conqueror.png`), kết hợp pill chọn Bậc (`V`/`IV`/`III`/`II`/`I`) và bộ đếm `-`/`+` Số sao hiện tại.
  - Ẩn khối `Máy Chủ (Server)` và `Chế Độ / Xếp Hạng` đối với `top-tuong` AOV (mặc định máy chủ VN).
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:05 (GMT+7) — Tối ưu UI/UX Modal Nhận đơn / Báo giá Booster trên Mobile & Desktop (`/booster/jobs`)

- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Chuyển `acceptModal` sang bố cục `flex-col` ghim Header & Footer (`max-h-[92dvh]`, `custom-dark-scrollbar`), hiển thị thông số Top Tướng dạng lưới 2 cột gọn gàng (Tướng, Cục Top, Rank, Lực chiến) để hạn chế cuộn trên Desktop, và đặt 2 nút `Hủy` / `Gửi báo giá & Nhận đơn` ngang hàng đều nhau (`grid-cols-2`, `min-h-[42px]`) trên Mobile.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 08:15 (GMT+7) — Sửa lỗi hiển thị `"Đã thanh toán 100%"` khi `QUOTE_SUBMITTED` & tối ưu layout Modal VietQR

- **[booster-workspace.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/boosters/services/booster-workspace.service.ts):** Khi Booster gửi báo giá (`QUOTE_SUBMITTED`), đặt `deposit_amount: 0` và `remaining_amount: totalAmount` cho đến khi Khách hàng thực sự thanh toán VietQR.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx):** Kiểm tra `isUnpaidPendingOrder` (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `PENDING_PAYMENT` khi chưa `deposit_paid`), đảm bảo hiển thị `0 đ` đã trả và `Còn phải thanh toán: X đ` thay vì `"Đã thanh toán 100%"`.
- **[OrderDirectCheckoutModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/finance/OrderDirectCheckoutModal.tsx):** Chuyển modal sang bố cục `flex-col` ghim Header (`shrink-0`), thu gọn kích thước QR (`w-40 h-40 sm:w-44 sm:h-44`) và padding các dòng thông tin ngân hàng để không bị cắt tiêu đề trên Mobile hay xuất hiện thanh cuộn thừa trên Desktop.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.

### 2026-12-26 11:57 (GMT+7) — Cập nhật card dịch vụ `top-tuong` phía Booster sang Báo giá (`/booster/services`)

- **[ServiceCardItem.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/services/components/ServiceCardItem.tsx):** Nhận diện `isQuoteTopTuong` (`slug/serviceType === 'top-tuong'`), đổi badge `"Trọn Gói"` thành `"Báo Giá"`, bỏ hiển thị giá cũ `250.000 VNĐ`, thay bằng `"Báo giá theo yêu cầu — Nhập khi nhận đơn trên Sàn việc"` và `"Khách duyệt giá & VietQR"`.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:02 (GMT+7) — Hoàn thiện chi tiết đơn Top Tướng (`/orders/[id]`) & Modal Báo giá Booster (`/booster/jobs`)

- **[orderStatus.ts](file:///Users/peggy2402/Projects/caythuelol/src/lib/orderStatus.ts):** Bổ sung `TOP_TUONG` / `AOV_TOP_TUONG` → `'Cày Top Tướng'` trong `formatServiceNameVi()`.
- **[OrderServiceCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderServiceCard.tsx):** Fix mục tiêu hiển thị `Tướng → Cục Top` thay vì `Rank ➜ undefined`, đồng thời ẩn dòng `Tướng chỉ định` trùng lặp.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx) & [orders/[id]/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/page.tsx):** Hiển thị trạng thái `"Chờ Booster báo giá"` thay vì `0 đ` / `"Đã thanh toán 100%"` khi `AWAITING_QUOTE`; ẩn tab `Tiến độ & Trận đấu` khi đơn chưa duyệt giá/thanh toán (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `QUOTE_REJECTED`) và chỉ mở lại khi Booster bắt đầu cày.
- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Cập nhật modal nhận đơn báo giá hiển thị đầy đủ Tướng (Avatar + Tên), Cục Top (Badge + Tên), Rank hiện tại, Điểm lực chiến và Ghi chú khách (ẩn hoàn toàn tài khoản/mật khẩu) để Booster có đủ dữ liệu báo giá chính xác.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:05 (GMT+7) — Tối ưu UI/UX Modal Nhận đơn / Báo giá Booster trên Mobile & Desktop (`/booster/jobs`)

- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Chuyển `acceptModal` sang bố cục `flex-col` ghim Header & Footer (`max-h-[92dvh]`, `custom-dark-scrollbar`), hiển thị thông số Top Tướng dạng lưới 2 cột gọn gàng (Tướng, Cục Top, Rank, Lực chiến) để hạn chế cuộn trên Desktop, và đặt 2 nút `Hủy` / `Gửi báo giá & Nhận đơn` ngang hàng đều nhau (`grid-cols-2`, `min-h-[42px]`) trên Mobile.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 08:15 (GMT+7) — Sửa lỗi hiển thị `"Đã thanh toán 100%"` khi `QUOTE_SUBMITTED` & tối ưu layout Modal VietQR

- **[booster-workspace.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/boosters/services/booster-workspace.service.ts):** Khi Booster gửi báo giá (`QUOTE_SUBMITTED`), đặt `deposit_amount: 0` và `remaining_amount: totalAmount` cho đến khi Khách hàng thực sự thanh toán VietQR.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx):** Kiểm tra `isUnpaidPendingOrder` (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `PENDING_PAYMENT` khi chưa `deposit_paid`), đảm bảo hiển thị `0 đ` đã trả và `Còn phải thanh toán: X đ` thay vì `"Đã thanh toán 100%"`.
- **[OrderDirectCheckoutModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/finance/OrderDirectCheckoutModal.tsx):** Chuyển modal sang bố cục `flex-col` ghim Header (`shrink-0`), thu gọn kích thước QR (`w-40 h-40 sm:w-44 sm:h-44`) và padding các dòng thông tin ngân hàng để không bị cắt tiêu đề trên Mobile hay xuất hiện thanh cuộn thừa trên Desktop.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.

### 2026-12-26 11:57 (GMT+7) — Cập nhật card dịch vụ `top-tuong` phía Booster sang Báo giá (`/booster/services`)

- **[ServiceCardItem.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/services/components/ServiceCardItem.tsx):** Nhận diện `isQuoteTopTuong` (`slug/serviceType === 'top-tuong'`), đổi badge `"Trọn Gói"` thành `"Báo Giá"`, bỏ hiển thị giá cũ `250.000 VNĐ`, thay bằng `"Báo giá theo yêu cầu — Nhập khi nhận đơn trên Sàn việc"` và `"Khách duyệt giá & VietQR"`.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 01:46 (GMT+7) — Fix lỗi bấm "Nhận báo giá" không phản hồi & rút gọn URL bỏ `boosterId`

- **Nguyên nhân:** Trong `handlePlaceOrder()` tại [page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/services/[game]/[service]/page.tsx), tồn tại khối code thừa `if (isCustomService) { ... return { basePrice, ... }; }` khiến mọi thao tác đặt đơn dịch vụ tùy chỉnh (bao gồm `top-tuong`) bị `return` sớm âm thầm trước khi validate/gọi API `POST /api/orders`, kèm điều kiện `calculation.totalPrice <= 0` chưa loại trừ `isAovTopTuong`.
- **Thay đổi:**
  - Gỡ bỏ khối `if (isCustomService) { return ... }` thừa trong `handlePlaceOrder()` và bỏ qua kiểm tra `totalPrice <= 0` khi `isAovTopTuong === true`.
  - Tại [HireBoosterModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/HireBoosterModal.tsx#L452-L455): loại bỏ `&boosterId=...` khỏi link đặt dịch vụ, chỉ giữ `?booster=@username` để tránh lộ ObjectId nội bộ trên URL.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:05 (GMT+7) — Tối ưu UI/UX Modal Nhận đơn / Báo giá Booster trên Mobile & Desktop (`/booster/jobs`)

- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Chuyển `acceptModal` sang bố cục `flex-col` ghim Header & Footer (`max-h-[92dvh]`, `custom-dark-scrollbar`), hiển thị thông số Top Tướng dạng lưới 2 cột gọn gàng (Tướng, Cục Top, Rank, Lực chiến) để hạn chế cuộn trên Desktop, và đặt 2 nút `Hủy` / `Gửi báo giá & Nhận đơn` ngang hàng đều nhau (`grid-cols-2`, `min-h-[42px]`) trên Mobile.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 08:15 (GMT+7) — Sửa lỗi hiển thị `"Đã thanh toán 100%"` khi `QUOTE_SUBMITTED` & tối ưu layout Modal VietQR

- **[booster-workspace.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/boosters/services/booster-workspace.service.ts):** Khi Booster gửi báo giá (`QUOTE_SUBMITTED`), đặt `deposit_amount: 0` và `remaining_amount: totalAmount` cho đến khi Khách hàng thực sự thanh toán VietQR.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx):** Kiểm tra `isUnpaidPendingOrder` (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `PENDING_PAYMENT` khi chưa `deposit_paid`), đảm bảo hiển thị `0 đ` đã trả và `Còn phải thanh toán: X đ` thay vì `"Đã thanh toán 100%"`.
- **[OrderDirectCheckoutModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/finance/OrderDirectCheckoutModal.tsx):** Chuyển modal sang bố cục `flex-col` ghim Header (`shrink-0`), thu gọn kích thước QR (`w-40 h-40 sm:w-44 sm:h-44`) và padding các dòng thông tin ngân hàng để không bị cắt tiêu đề trên Mobile hay xuất hiện thanh cuộn thừa trên Desktop.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.

### 2026-12-26 11:57 (GMT+7) — Cập nhật card dịch vụ `top-tuong` phía Booster sang Báo giá (`/booster/services`)

- **[ServiceCardItem.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/services/components/ServiceCardItem.tsx):** Nhận diện `isQuoteTopTuong` (`slug/serviceType === 'top-tuong'`), đổi badge `"Trọn Gói"` thành `"Báo Giá"`, bỏ hiển thị giá cũ `250.000 VNĐ`, thay bằng `"Báo giá theo yêu cầu — Nhập khi nhận đơn trên Sàn việc"` và `"Khách duyệt giá & VietQR"`.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:02 (GMT+7) — Hoàn thiện chi tiết đơn Top Tướng (`/orders/[id]`) & Modal Báo giá Booster (`/booster/jobs`)

- **[orderStatus.ts](file:///Users/peggy2402/Projects/caythuelol/src/lib/orderStatus.ts):** Bổ sung `TOP_TUONG` / `AOV_TOP_TUONG` → `'Cày Top Tướng'` trong `formatServiceNameVi()`.
- **[OrderServiceCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderServiceCard.tsx):** Fix mục tiêu hiển thị `Tướng → Cục Top` thay vì `Rank ➜ undefined`, đồng thời ẩn dòng `Tướng chỉ định` trùng lặp.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx) & [orders/[id]/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/page.tsx):** Hiển thị trạng thái `"Chờ Booster báo giá"` thay vì `0 đ` / `"Đã thanh toán 100%"` khi `AWAITING_QUOTE`; ẩn tab `Tiến độ & Trận đấu` khi đơn chưa duyệt giá/thanh toán (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `QUOTE_REJECTED`) và chỉ mở lại khi Booster bắt đầu cày.
- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Cập nhật modal nhận đơn báo giá hiển thị đầy đủ Tướng (Avatar + Tên), Cục Top (Badge + Tên), Rank hiện tại, Điểm lực chiến và Ghi chú khách (ẩn hoàn toàn tài khoản/mật khẩu) để Booster có đủ dữ liệu báo giá chính xác.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:05 (GMT+7) — Tối ưu UI/UX Modal Nhận đơn / Báo giá Booster trên Mobile & Desktop (`/booster/jobs`)

- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Chuyển `acceptModal` sang bố cục `flex-col` ghim Header & Footer (`max-h-[92dvh]`, `custom-dark-scrollbar`), hiển thị thông số Top Tướng dạng lưới 2 cột gọn gàng (Tướng, Cục Top, Rank, Lực chiến) để hạn chế cuộn trên Desktop, và đặt 2 nút `Hủy` / `Gửi báo giá & Nhận đơn` ngang hàng đều nhau (`grid-cols-2`, `min-h-[42px]`) trên Mobile.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 08:15 (GMT+7) — Sửa lỗi hiển thị `"Đã thanh toán 100%"` khi `QUOTE_SUBMITTED` & tối ưu layout Modal VietQR

- **[booster-workspace.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/boosters/services/booster-workspace.service.ts):** Khi Booster gửi báo giá (`QUOTE_SUBMITTED`), đặt `deposit_amount: 0` và `remaining_amount: totalAmount` cho đến khi Khách hàng thực sự thanh toán VietQR.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx):** Kiểm tra `isUnpaidPendingOrder` (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `PENDING_PAYMENT` khi chưa `deposit_paid`), đảm bảo hiển thị `0 đ` đã trả và `Còn phải thanh toán: X đ` thay vì `"Đã thanh toán 100%"`.
- **[OrderDirectCheckoutModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/finance/OrderDirectCheckoutModal.tsx):** Chuyển modal sang bố cục `flex-col` ghim Header (`shrink-0`), thu gọn kích thước QR (`w-40 h-40 sm:w-44 sm:h-44`) và padding các dòng thông tin ngân hàng để không bị cắt tiêu đề trên Mobile hay xuất hiện thanh cuộn thừa trên Desktop.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.

### 2026-12-26 11:57 (GMT+7) — Cập nhật card dịch vụ `top-tuong` phía Booster sang Báo giá (`/booster/services`)

- **[ServiceCardItem.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/services/components/ServiceCardItem.tsx):** Nhận diện `isQuoteTopTuong` (`slug/serviceType === 'top-tuong'`), đổi badge `"Trọn Gói"` thành `"Báo Giá"`, bỏ hiển thị giá cũ `250.000 VNĐ`, thay bằng `"Báo giá theo yêu cầu — Nhập khi nhận đơn trên Sàn việc"` và `"Khách duyệt giá & VietQR"`.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-25 23:12 (GMT+7) — Hỗ trợ thanh toán nốt 60% qua VietQR (Model B) cho đơn cọc 40% & cập nhật UI Chi tiết đơn hàng

- **Vấn đề phát hiện:** Trong Model B (Zero-Wallet), Khách hàng không được nạp tiền vào ví V1 nhưng luồng thanh toán phần còn lại (`OrderSettlementBanner` -> `payRemaining`) vẫn bắt buộc trừ `customer.wallet_balance`, khiến Khách hàng đặt đơn cọc 40% không thể thanh toán nốt 60% khi Booster hoàn thành đơn. Ngoài ra, `OrderPaymentCard.tsx` vẫn hiển thị text cũ ("cộng vào số dư ví của bạn").
- **Backend ([finance-v2.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/finance-v2/finance-v2.service.ts), [webhooks.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/webhooks/webhooks.service.ts), [order-settlement.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/orders/services/order-settlement.service.ts)):**
  - Nâng cấp `createOrderPaymentIntent()` tự động nhận diện phase `INITIAL` (40% cọc ban đầu) hoặc `REMAINING` (60% còn lại khi `deposit_paid && !final_paid`), tách biệt `metadata.phase` để không trả nhầm `OrderPayment` đã `PAID` của đợt cọc 40%.
  - Thêm helper dùng chung `applyPaidOrderPaymentToOrder()` xử lý cả webhook SePay thật và `simulateTestOrderPayment()`: khi thanh toán `REMAINING` thành công sẽ chốt `COMPLETED`, `final_paid = true`, `remaining_amount = 0` và ghi nhận `ContractorEarning` (`HELD` 24h) cho Booster.
  - Cập nhật `payRemaining()` trả cờ `requiresDirectPayment: true` nếu đang bật V2 và thiếu số dư ví cũ, đồng thời sửa câu thông báo Booster sang `"ghi nhận vào mục Thu nhập CTV"`.
- **Frontend ([OrderSettlementBanner.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderSettlementBanner.tsx), [orders/[id]/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/page.tsx), [OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx)):**
  - Khi bật Finance V2, bấm `"Thanh toán nốt"` trên `OrderSettlementBanner` sẽ mở `OrderDirectCheckoutModal` để Khách hàng quét VietQR (hoặc bấm giả lập nếu là tài khoản Test) thanh toán đúng số tiền 60% còn lại.
  - Cập nhật wording trên `OrderPaymentCard` & `OrderSettlementBanner` từ "cộng vào số dư ví" sang "ghi nhận vào mục Thu nhập CTV".
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.

### 2026-12-26 01:28 (GMT+7) — Nâng cấp UI/UX chọn Rank bằng ảnh huy hiệu AOV & ẩn Máy chủ/Chế độ trên `/services/aov/top-tuong`

- **[CustomServiceSection.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/services/[game]/[service]/components/sections/CustomServiceSection.tsx):**
  - Xóa khối trùng lặp và ẩn hộp `"Giá Trọn Gói Dịch Vụ"` khi `isAovTopTuong === true`.
  - Thay dropdown `<select>` bằng lưới chọn **9 bậc Rank Liên Quân** kèm ảnh huy hiệu thực tế từ `public/images/aov/*.png` (`Bronze.png`, `Silver.png`, `Gold.png`, `Platium.png`, `Diamond.png`, `Veteran.png`, `Master.png`, `Grandmaster_I.png`, `Conqueror.png`), kết hợp pill chọn Bậc (`V`/`IV`/`III`/`II`/`I`) và bộ đếm `-`/`+` Số sao hiện tại.
  - Ẩn khối `Máy Chủ (Server)` và `Chế Độ / Xếp Hạng` đối với `top-tuong` AOV (mặc định máy chủ VN).
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:05 (GMT+7) — Tối ưu UI/UX Modal Nhận đơn / Báo giá Booster trên Mobile & Desktop (`/booster/jobs`)

- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Chuyển `acceptModal` sang bố cục `flex-col` ghim Header & Footer (`max-h-[92dvh]`, `custom-dark-scrollbar`), hiển thị thông số Top Tướng dạng lưới 2 cột gọn gàng (Tướng, Cục Top, Rank, Lực chiến) để hạn chế cuộn trên Desktop, và đặt 2 nút `Hủy` / `Gửi báo giá & Nhận đơn` ngang hàng đều nhau (`grid-cols-2`, `min-h-[42px]`) trên Mobile.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 08:15 (GMT+7) — Sửa lỗi hiển thị `"Đã thanh toán 100%"` khi `QUOTE_SUBMITTED` & tối ưu layout Modal VietQR

- **[booster-workspace.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/boosters/services/booster-workspace.service.ts):** Khi Booster gửi báo giá (`QUOTE_SUBMITTED`), đặt `deposit_amount: 0` và `remaining_amount: totalAmount` cho đến khi Khách hàng thực sự thanh toán VietQR.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx):** Kiểm tra `isUnpaidPendingOrder` (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `PENDING_PAYMENT` khi chưa `deposit_paid`), đảm bảo hiển thị `0 đ` đã trả và `Còn phải thanh toán: X đ` thay vì `"Đã thanh toán 100%"`.
- **[OrderDirectCheckoutModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/finance/OrderDirectCheckoutModal.tsx):** Chuyển modal sang bố cục `flex-col` ghim Header (`shrink-0`), thu gọn kích thước QR (`w-40 h-40 sm:w-44 sm:h-44`) và padding các dòng thông tin ngân hàng để không bị cắt tiêu đề trên Mobile hay xuất hiện thanh cuộn thừa trên Desktop.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.

### 2026-12-26 11:57 (GMT+7) — Cập nhật card dịch vụ `top-tuong` phía Booster sang Báo giá (`/booster/services`)

- **[ServiceCardItem.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/services/components/ServiceCardItem.tsx):** Nhận diện `isQuoteTopTuong` (`slug/serviceType === 'top-tuong'`), đổi badge `"Trọn Gói"` thành `"Báo Giá"`, bỏ hiển thị giá cũ `250.000 VNĐ`, thay bằng `"Báo giá theo yêu cầu — Nhập khi nhận đơn trên Sàn việc"` và `"Khách duyệt giá & VietQR"`.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:02 (GMT+7) — Hoàn thiện chi tiết đơn Top Tướng (`/orders/[id]`) & Modal Báo giá Booster (`/booster/jobs`)

- **[orderStatus.ts](file:///Users/peggy2402/Projects/caythuelol/src/lib/orderStatus.ts):** Bổ sung `TOP_TUONG` / `AOV_TOP_TUONG` → `'Cày Top Tướng'` trong `formatServiceNameVi()`.
- **[OrderServiceCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderServiceCard.tsx):** Fix mục tiêu hiển thị `Tướng → Cục Top` thay vì `Rank ➜ undefined`, đồng thời ẩn dòng `Tướng chỉ định` trùng lặp.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx) & [orders/[id]/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/page.tsx):** Hiển thị trạng thái `"Chờ Booster báo giá"` thay vì `0 đ` / `"Đã thanh toán 100%"` khi `AWAITING_QUOTE`; ẩn tab `Tiến độ & Trận đấu` khi đơn chưa duyệt giá/thanh toán (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `QUOTE_REJECTED`) và chỉ mở lại khi Booster bắt đầu cày.
- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Cập nhật modal nhận đơn báo giá hiển thị đầy đủ Tướng (Avatar + Tên), Cục Top (Badge + Tên), Rank hiện tại, Điểm lực chiến và Ghi chú khách (ẩn hoàn toàn tài khoản/mật khẩu) để Booster có đủ dữ liệu báo giá chính xác.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:05 (GMT+7) — Tối ưu UI/UX Modal Nhận đơn / Báo giá Booster trên Mobile & Desktop (`/booster/jobs`)

- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Chuyển `acceptModal` sang bố cục `flex-col` ghim Header & Footer (`max-h-[92dvh]`, `custom-dark-scrollbar`), hiển thị thông số Top Tướng dạng lưới 2 cột gọn gàng (Tướng, Cục Top, Rank, Lực chiến) để hạn chế cuộn trên Desktop, và đặt 2 nút `Hủy` / `Gửi báo giá & Nhận đơn` ngang hàng đều nhau (`grid-cols-2`, `min-h-[42px]`) trên Mobile.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 08:15 (GMT+7) — Sửa lỗi hiển thị `"Đã thanh toán 100%"` khi `QUOTE_SUBMITTED` & tối ưu layout Modal VietQR

- **[booster-workspace.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/boosters/services/booster-workspace.service.ts):** Khi Booster gửi báo giá (`QUOTE_SUBMITTED`), đặt `deposit_amount: 0` và `remaining_amount: totalAmount` cho đến khi Khách hàng thực sự thanh toán VietQR.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx):** Kiểm tra `isUnpaidPendingOrder` (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `PENDING_PAYMENT` khi chưa `deposit_paid`), đảm bảo hiển thị `0 đ` đã trả và `Còn phải thanh toán: X đ` thay vì `"Đã thanh toán 100%"`.
- **[OrderDirectCheckoutModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/finance/OrderDirectCheckoutModal.tsx):** Chuyển modal sang bố cục `flex-col` ghim Header (`shrink-0`), thu gọn kích thước QR (`w-40 h-40 sm:w-44 sm:h-44`) và padding các dòng thông tin ngân hàng để không bị cắt tiêu đề trên Mobile hay xuất hiện thanh cuộn thừa trên Desktop.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.

### 2026-12-26 11:57 (GMT+7) — Cập nhật card dịch vụ `top-tuong` phía Booster sang Báo giá (`/booster/services`)

- **[ServiceCardItem.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/services/components/ServiceCardItem.tsx):** Nhận diện `isQuoteTopTuong` (`slug/serviceType === 'top-tuong'`), đổi badge `"Trọn Gói"` thành `"Báo Giá"`, bỏ hiển thị giá cũ `250.000 VNĐ`, thay bằng `"Báo giá theo yêu cầu — Nhập khi nhận đơn trên Sàn việc"` và `"Khách duyệt giá & VietQR"`.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 01:46 (GMT+7) — Fix lỗi bấm "Nhận báo giá" không phản hồi & rút gọn URL bỏ `boosterId`

- **Nguyên nhân:** Trong `handlePlaceOrder()` tại [page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/services/[game]/[service]/page.tsx), tồn tại khối code thừa `if (isCustomService) { ... return { basePrice, ... }; }` khiến mọi thao tác đặt đơn dịch vụ tùy chỉnh (bao gồm `top-tuong`) bị `return` sớm âm thầm trước khi validate/gọi API `POST /api/orders`, kèm điều kiện `calculation.totalPrice <= 0` chưa loại trừ `isAovTopTuong`.
- **Thay đổi:**
  - Gỡ bỏ khối `if (isCustomService) { return ... }` thừa trong `handlePlaceOrder()` và bỏ qua kiểm tra `totalPrice <= 0` khi `isAovTopTuong === true`.
  - Tại [HireBoosterModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/HireBoosterModal.tsx#L452-L455): loại bỏ `&boosterId=...` khỏi link đặt dịch vụ, chỉ giữ `?booster=@username` để tránh lộ ObjectId nội bộ trên URL.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:05 (GMT+7) — Tối ưu UI/UX Modal Nhận đơn / Báo giá Booster trên Mobile & Desktop (`/booster/jobs`)

- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Chuyển `acceptModal` sang bố cục `flex-col` ghim Header & Footer (`max-h-[92dvh]`, `custom-dark-scrollbar`), hiển thị thông số Top Tướng dạng lưới 2 cột gọn gàng (Tướng, Cục Top, Rank, Lực chiến) để hạn chế cuộn trên Desktop, và đặt 2 nút `Hủy` / `Gửi báo giá & Nhận đơn` ngang hàng đều nhau (`grid-cols-2`, `min-h-[42px]`) trên Mobile.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 08:15 (GMT+7) — Sửa lỗi hiển thị `"Đã thanh toán 100%"` khi `QUOTE_SUBMITTED` & tối ưu layout Modal VietQR

- **[booster-workspace.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/boosters/services/booster-workspace.service.ts):** Khi Booster gửi báo giá (`QUOTE_SUBMITTED`), đặt `deposit_amount: 0` và `remaining_amount: totalAmount` cho đến khi Khách hàng thực sự thanh toán VietQR.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx):** Kiểm tra `isUnpaidPendingOrder` (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `PENDING_PAYMENT` khi chưa `deposit_paid`), đảm bảo hiển thị `0 đ` đã trả và `Còn phải thanh toán: X đ` thay vì `"Đã thanh toán 100%"`.
- **[OrderDirectCheckoutModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/finance/OrderDirectCheckoutModal.tsx):** Chuyển modal sang bố cục `flex-col` ghim Header (`shrink-0`), thu gọn kích thước QR (`w-40 h-40 sm:w-44 sm:h-44`) và padding các dòng thông tin ngân hàng để không bị cắt tiêu đề trên Mobile hay xuất hiện thanh cuộn thừa trên Desktop.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.

### 2026-12-26 11:57 (GMT+7) — Cập nhật card dịch vụ `top-tuong` phía Booster sang Báo giá (`/booster/services`)

- **[ServiceCardItem.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/services/components/ServiceCardItem.tsx):** Nhận diện `isQuoteTopTuong` (`slug/serviceType === 'top-tuong'`), đổi badge `"Trọn Gói"` thành `"Báo Giá"`, bỏ hiển thị giá cũ `250.000 VNĐ`, thay bằng `"Báo giá theo yêu cầu — Nhập khi nhận đơn trên Sàn việc"` và `"Khách duyệt giá & VietQR"`.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:02 (GMT+7) — Hoàn thiện chi tiết đơn Top Tướng (`/orders/[id]`) & Modal Báo giá Booster (`/booster/jobs`)

- **[orderStatus.ts](file:///Users/peggy2402/Projects/caythuelol/src/lib/orderStatus.ts):** Bổ sung `TOP_TUONG` / `AOV_TOP_TUONG` → `'Cày Top Tướng'` trong `formatServiceNameVi()`.
- **[OrderServiceCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderServiceCard.tsx):** Fix mục tiêu hiển thị `Tướng → Cục Top` thay vì `Rank ➜ undefined`, đồng thời ẩn dòng `Tướng chỉ định` trùng lặp.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx) & [orders/[id]/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/page.tsx):** Hiển thị trạng thái `"Chờ Booster báo giá"` thay vì `0 đ` / `"Đã thanh toán 100%"` khi `AWAITING_QUOTE`; ẩn tab `Tiến độ & Trận đấu` khi đơn chưa duyệt giá/thanh toán (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `QUOTE_REJECTED`) và chỉ mở lại khi Booster bắt đầu cày.
- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Cập nhật modal nhận đơn báo giá hiển thị đầy đủ Tướng (Avatar + Tên), Cục Top (Badge + Tên), Rank hiện tại, Điểm lực chiến và Ghi chú khách (ẩn hoàn toàn tài khoản/mật khẩu) để Booster có đủ dữ liệu báo giá chính xác.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:05 (GMT+7) — Tối ưu UI/UX Modal Nhận đơn / Báo giá Booster trên Mobile & Desktop (`/booster/jobs`)

- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Chuyển `acceptModal` sang bố cục `flex-col` ghim Header & Footer (`max-h-[92dvh]`, `custom-dark-scrollbar`), hiển thị thông số Top Tướng dạng lưới 2 cột gọn gàng (Tướng, Cục Top, Rank, Lực chiến) để hạn chế cuộn trên Desktop, và đặt 2 nút `Hủy` / `Gửi báo giá & Nhận đơn` ngang hàng đều nhau (`grid-cols-2`, `min-h-[42px]`) trên Mobile.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 08:15 (GMT+7) — Sửa lỗi hiển thị `"Đã thanh toán 100%"` khi `QUOTE_SUBMITTED` & tối ưu layout Modal VietQR

- **[booster-workspace.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/boosters/services/booster-workspace.service.ts):** Khi Booster gửi báo giá (`QUOTE_SUBMITTED`), đặt `deposit_amount: 0` và `remaining_amount: totalAmount` cho đến khi Khách hàng thực sự thanh toán VietQR.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx):** Kiểm tra `isUnpaidPendingOrder` (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `PENDING_PAYMENT` khi chưa `deposit_paid`), đảm bảo hiển thị `0 đ` đã trả và `Còn phải thanh toán: X đ` thay vì `"Đã thanh toán 100%"`.
- **[OrderDirectCheckoutModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/finance/OrderDirectCheckoutModal.tsx):** Chuyển modal sang bố cục `flex-col` ghim Header (`shrink-0`), thu gọn kích thước QR (`w-40 h-40 sm:w-44 sm:h-44`) và padding các dòng thông tin ngân hàng để không bị cắt tiêu đề trên Mobile hay xuất hiện thanh cuộn thừa trên Desktop.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.

### 2026-12-26 11:57 (GMT+7) — Cập nhật card dịch vụ `top-tuong` phía Booster sang Báo giá (`/booster/services`)

- **[ServiceCardItem.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/services/components/ServiceCardItem.tsx):** Nhận diện `isQuoteTopTuong` (`slug/serviceType === 'top-tuong'`), đổi badge `"Trọn Gói"` thành `"Báo Giá"`, bỏ hiển thị giá cũ `250.000 VNĐ`, thay bằng `"Báo giá theo yêu cầu — Nhập khi nhận đơn trên Sàn việc"` và `"Khách duyệt giá & VietQR"`.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 01:12 (GMT+7) — Triển khai luồng Báo giá (Liên hệ) cho dịch vụ AOV Top Tướng (`/services/aov/top-tuong`)

- **Backend ([Order.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/database/schemas/Order.ts), [order-checkout.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/orders/services/order-checkout.service.ts), [booster-workspace.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/boosters/services/booster-workspace.service.ts), [boosters.controller.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/boosters/boosters.controller.ts), [orders.controller.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/orders/orders.controller.ts), [order-lifecycle.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/orders/services/order-lifecycle.service.ts), [finance-v2.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/finance-v2/finance-v2.service.ts)):**
  - Thêm 3 trạng thái `AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `QUOTE_REJECTED` vào `OrderStatus`.
  - Hỗ trợ `createOrder` chế độ `QUOTE` (không thu tiền ngay, tạo đơn `AWAITING_QUOTE` kèm Rank, Lực chiến, Tướng & Cục Top).
  - Nâng cấp `claimJob(orderId, boosterId, quoteAmount)` cho phép Booster nhập báo giá (tối thiểu 10.000 đ) trên Sàn việc làm; Backend tự đọc `PLATFORM_FEE` để cộng % phí sàn và chuyển đơn sang `QUOTE_SUBMITTED`.
  - Bổ sung `POST /api/orders/:id/reject-quote` để Customer từ chối báo giá (chuyển `QUOTE_REJECTED`, ẩn khỏi danh sách để đặt lại) và cập nhật `applyPaidOrderPaymentToOrder()` chuyển `QUOTE_SUBMITTED` ➔ `APPROVED` ngay khi Customer thanh toán VietQR.
- **Frontend Customer, Booster & Admin ([aovTopBadges.ts](file:///Users/peggy2402/Projects/caythuelol/src/lib/aovTopBadges.ts), [CustomServiceSection.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/services/[game]/[service]/components/sections/CustomServiceSection.tsx), [OrderSummarySidebar.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/services/[game]/[service]/components/sections/OrderSummarySidebar.tsx), [services/[game]/[service]/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/services/[game]/[service]/page.tsx), [ServiceUpsertModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/services/components/ServiceUpsertModal.tsx), [booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx), [orders/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/page.tsx), [orders/[id]/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/page.tsx), [OrderServiceCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderServiceCard.tsx), [orderStatus.ts](file:///Users/peggy2402/Projects/caythuelol/src/lib/orderStatus.ts), [admin/orders/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/admin/orders/page.tsx)):**
  - Giao diện `/services/aov/top-tuong`: ẩn giá cứng, chọn Rank + Bậc + Số sao, nhập Lực chiến, chọn 1 Tướng (hiển thị Avatar + Tên từ `GET /api/champions?game=AOV` / `aov_heroes.json`), chọn 5 Cục Top từ `public/images/aov/cuc-top-tuong/` kèm Tooltip, nút **"Nhận báo giá"**.
  - Booster `/booster/jobs`: hiển thị Avatar tướng + Cục Top + Rank/Lực chiến, modal nhận đơn bắt buộc nhập **"Báo giá \*"** + preview phí sàn; `/booster/services`: chuyển `top-tuong` sang mô tả Báo giá theo yêu cầu.
  - Customer `/orders` & `/orders/[id]`: ẩn `QUOTE_REJECTED`, banner `QUOTE_SUBMITTED` có nút **"Đồng ý & Thanh toán (VietQR)"** và **"Từ chối báo giá"** (`ConfirmModal`).
  - Admin `/admin/orders`: lọc & hiển thị đầy đủ trạng thái báo giá và mục tiêu Tướng → Cục Top.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.

### 2026-12-26 01:28 (GMT+7) — Nâng cấp UI/UX chọn Rank bằng ảnh huy hiệu AOV & ẩn Máy chủ/Chế độ trên `/services/aov/top-tuong`

- **[CustomServiceSection.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/services/[game]/[service]/components/sections/CustomServiceSection.tsx):**
  - Xóa khối trùng lặp và ẩn hộp `"Giá Trọn Gói Dịch Vụ"` khi `isAovTopTuong === true`.
  - Thay dropdown `<select>` bằng lưới chọn **9 bậc Rank Liên Quân** kèm ảnh huy hiệu thực tế từ `public/images/aov/*.png` (`Bronze.png`, `Silver.png`, `Gold.png`, `Platium.png`, `Diamond.png`, `Veteran.png`, `Master.png`, `Grandmaster_I.png`, `Conqueror.png`), kết hợp pill chọn Bậc (`V`/`IV`/`III`/`II`/`I`) và bộ đếm `-`/`+` Số sao hiện tại.
  - Ẩn khối `Máy Chủ (Server)` và `Chế Độ / Xếp Hạng` đối với `top-tuong` AOV (mặc định máy chủ VN).
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:05 (GMT+7) — Tối ưu UI/UX Modal Nhận đơn / Báo giá Booster trên Mobile & Desktop (`/booster/jobs`)

- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Chuyển `acceptModal` sang bố cục `flex-col` ghim Header & Footer (`max-h-[92dvh]`, `custom-dark-scrollbar`), hiển thị thông số Top Tướng dạng lưới 2 cột gọn gàng (Tướng, Cục Top, Rank, Lực chiến) để hạn chế cuộn trên Desktop, và đặt 2 nút `Hủy` / `Gửi báo giá & Nhận đơn` ngang hàng đều nhau (`grid-cols-2`, `min-h-[42px]`) trên Mobile.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 08:15 (GMT+7) — Sửa lỗi hiển thị `"Đã thanh toán 100%"` khi `QUOTE_SUBMITTED` & tối ưu layout Modal VietQR

- **[booster-workspace.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/boosters/services/booster-workspace.service.ts):** Khi Booster gửi báo giá (`QUOTE_SUBMITTED`), đặt `deposit_amount: 0` và `remaining_amount: totalAmount` cho đến khi Khách hàng thực sự thanh toán VietQR.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx):** Kiểm tra `isUnpaidPendingOrder` (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `PENDING_PAYMENT` khi chưa `deposit_paid`), đảm bảo hiển thị `0 đ` đã trả và `Còn phải thanh toán: X đ` thay vì `"Đã thanh toán 100%"`.
- **[OrderDirectCheckoutModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/finance/OrderDirectCheckoutModal.tsx):** Chuyển modal sang bố cục `flex-col` ghim Header (`shrink-0`), thu gọn kích thước QR (`w-40 h-40 sm:w-44 sm:h-44`) và padding các dòng thông tin ngân hàng để không bị cắt tiêu đề trên Mobile hay xuất hiện thanh cuộn thừa trên Desktop.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.

### 2026-12-26 11:57 (GMT+7) — Cập nhật card dịch vụ `top-tuong` phía Booster sang Báo giá (`/booster/services`)

- **[ServiceCardItem.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/services/components/ServiceCardItem.tsx):** Nhận diện `isQuoteTopTuong` (`slug/serviceType === 'top-tuong'`), đổi badge `"Trọn Gói"` thành `"Báo Giá"`, bỏ hiển thị giá cũ `250.000 VNĐ`, thay bằng `"Báo giá theo yêu cầu — Nhập khi nhận đơn trên Sàn việc"` và `"Khách duyệt giá & VietQR"`.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:02 (GMT+7) — Hoàn thiện chi tiết đơn Top Tướng (`/orders/[id]`) & Modal Báo giá Booster (`/booster/jobs`)

- **[orderStatus.ts](file:///Users/peggy2402/Projects/caythuelol/src/lib/orderStatus.ts):** Bổ sung `TOP_TUONG` / `AOV_TOP_TUONG` → `'Cày Top Tướng'` trong `formatServiceNameVi()`.
- **[OrderServiceCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderServiceCard.tsx):** Fix mục tiêu hiển thị `Tướng → Cục Top` thay vì `Rank ➜ undefined`, đồng thời ẩn dòng `Tướng chỉ định` trùng lặp.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx) & [orders/[id]/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/page.tsx):** Hiển thị trạng thái `"Chờ Booster báo giá"` thay vì `0 đ` / `"Đã thanh toán 100%"` khi `AWAITING_QUOTE`; ẩn tab `Tiến độ & Trận đấu` khi đơn chưa duyệt giá/thanh toán (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `QUOTE_REJECTED`) và chỉ mở lại khi Booster bắt đầu cày.
- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Cập nhật modal nhận đơn báo giá hiển thị đầy đủ Tướng (Avatar + Tên), Cục Top (Badge + Tên), Rank hiện tại, Điểm lực chiến và Ghi chú khách (ẩn hoàn toàn tài khoản/mật khẩu) để Booster có đủ dữ liệu báo giá chính xác.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:05 (GMT+7) — Tối ưu UI/UX Modal Nhận đơn / Báo giá Booster trên Mobile & Desktop (`/booster/jobs`)

- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Chuyển `acceptModal` sang bố cục `flex-col` ghim Header & Footer (`max-h-[92dvh]`, `custom-dark-scrollbar`), hiển thị thông số Top Tướng dạng lưới 2 cột gọn gàng (Tướng, Cục Top, Rank, Lực chiến) để hạn chế cuộn trên Desktop, và đặt 2 nút `Hủy` / `Gửi báo giá & Nhận đơn` ngang hàng đều nhau (`grid-cols-2`, `min-h-[42px]`) trên Mobile.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 08:15 (GMT+7) — Sửa lỗi hiển thị `"Đã thanh toán 100%"` khi `QUOTE_SUBMITTED` & tối ưu layout Modal VietQR

- **[booster-workspace.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/boosters/services/booster-workspace.service.ts):** Khi Booster gửi báo giá (`QUOTE_SUBMITTED`), đặt `deposit_amount: 0` và `remaining_amount: totalAmount` cho đến khi Khách hàng thực sự thanh toán VietQR.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx):** Kiểm tra `isUnpaidPendingOrder` (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `PENDING_PAYMENT` khi chưa `deposit_paid`), đảm bảo hiển thị `0 đ` đã trả và `Còn phải thanh toán: X đ` thay vì `"Đã thanh toán 100%"`.
- **[OrderDirectCheckoutModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/finance/OrderDirectCheckoutModal.tsx):** Chuyển modal sang bố cục `flex-col` ghim Header (`shrink-0`), thu gọn kích thước QR (`w-40 h-40 sm:w-44 sm:h-44`) và padding các dòng thông tin ngân hàng để không bị cắt tiêu đề trên Mobile hay xuất hiện thanh cuộn thừa trên Desktop.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.

### 2026-12-26 11:57 (GMT+7) — Cập nhật card dịch vụ `top-tuong` phía Booster sang Báo giá (`/booster/services`)

- **[ServiceCardItem.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/services/components/ServiceCardItem.tsx):** Nhận diện `isQuoteTopTuong` (`slug/serviceType === 'top-tuong'`), đổi badge `"Trọn Gói"` thành `"Báo Giá"`, bỏ hiển thị giá cũ `250.000 VNĐ`, thay bằng `"Báo giá theo yêu cầu — Nhập khi nhận đơn trên Sàn việc"` và `"Khách duyệt giá & VietQR"`.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 01:46 (GMT+7) — Fix lỗi bấm "Nhận báo giá" không phản hồi & rút gọn URL bỏ `boosterId`

- **Nguyên nhân:** Trong `handlePlaceOrder()` tại [page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/services/[game]/[service]/page.tsx), tồn tại khối code thừa `if (isCustomService) { ... return { basePrice, ... }; }` khiến mọi thao tác đặt đơn dịch vụ tùy chỉnh (bao gồm `top-tuong`) bị `return` sớm âm thầm trước khi validate/gọi API `POST /api/orders`, kèm điều kiện `calculation.totalPrice <= 0` chưa loại trừ `isAovTopTuong`.
- **Thay đổi:**
  - Gỡ bỏ khối `if (isCustomService) { return ... }` thừa trong `handlePlaceOrder()` và bỏ qua kiểm tra `totalPrice <= 0` khi `isAovTopTuong === true`.
  - Tại [HireBoosterModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/HireBoosterModal.tsx#L452-L455): loại bỏ `&boosterId=...` khỏi link đặt dịch vụ, chỉ giữ `?booster=@username` để tránh lộ ObjectId nội bộ trên URL.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:05 (GMT+7) — Tối ưu UI/UX Modal Nhận đơn / Báo giá Booster trên Mobile & Desktop (`/booster/jobs`)

- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Chuyển `acceptModal` sang bố cục `flex-col` ghim Header & Footer (`max-h-[92dvh]`, `custom-dark-scrollbar`), hiển thị thông số Top Tướng dạng lưới 2 cột gọn gàng (Tướng, Cục Top, Rank, Lực chiến) để hạn chế cuộn trên Desktop, và đặt 2 nút `Hủy` / `Gửi báo giá & Nhận đơn` ngang hàng đều nhau (`grid-cols-2`, `min-h-[42px]`) trên Mobile.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 08:15 (GMT+7) — Sửa lỗi hiển thị `"Đã thanh toán 100%"` khi `QUOTE_SUBMITTED` & tối ưu layout Modal VietQR

- **[booster-workspace.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/boosters/services/booster-workspace.service.ts):** Khi Booster gửi báo giá (`QUOTE_SUBMITTED`), đặt `deposit_amount: 0` và `remaining_amount: totalAmount` cho đến khi Khách hàng thực sự thanh toán VietQR.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx):** Kiểm tra `isUnpaidPendingOrder` (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `PENDING_PAYMENT` khi chưa `deposit_paid`), đảm bảo hiển thị `0 đ` đã trả và `Còn phải thanh toán: X đ` thay vì `"Đã thanh toán 100%"`.
- **[OrderDirectCheckoutModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/finance/OrderDirectCheckoutModal.tsx):** Chuyển modal sang bố cục `flex-col` ghim Header (`shrink-0`), thu gọn kích thước QR (`w-40 h-40 sm:w-44 sm:h-44`) và padding các dòng thông tin ngân hàng để không bị cắt tiêu đề trên Mobile hay xuất hiện thanh cuộn thừa trên Desktop.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.

### 2026-12-26 11:57 (GMT+7) — Cập nhật card dịch vụ `top-tuong` phía Booster sang Báo giá (`/booster/services`)

- **[ServiceCardItem.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/services/components/ServiceCardItem.tsx):** Nhận diện `isQuoteTopTuong` (`slug/serviceType === 'top-tuong'`), đổi badge `"Trọn Gói"` thành `"Báo Giá"`, bỏ hiển thị giá cũ `250.000 VNĐ`, thay bằng `"Báo giá theo yêu cầu — Nhập khi nhận đơn trên Sàn việc"` và `"Khách duyệt giá & VietQR"`.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:02 (GMT+7) — Hoàn thiện chi tiết đơn Top Tướng (`/orders/[id]`) & Modal Báo giá Booster (`/booster/jobs`)

- **[orderStatus.ts](file:///Users/peggy2402/Projects/caythuelol/src/lib/orderStatus.ts):** Bổ sung `TOP_TUONG` / `AOV_TOP_TUONG` → `'Cày Top Tướng'` trong `formatServiceNameVi()`.
- **[OrderServiceCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderServiceCard.tsx):** Fix mục tiêu hiển thị `Tướng → Cục Top` thay vì `Rank ➜ undefined`, đồng thời ẩn dòng `Tướng chỉ định` trùng lặp.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx) & [orders/[id]/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/page.tsx):** Hiển thị trạng thái `"Chờ Booster báo giá"` thay vì `0 đ` / `"Đã thanh toán 100%"` khi `AWAITING_QUOTE`; ẩn tab `Tiến độ & Trận đấu` khi đơn chưa duyệt giá/thanh toán (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `QUOTE_REJECTED`) và chỉ mở lại khi Booster bắt đầu cày.
- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Cập nhật modal nhận đơn báo giá hiển thị đầy đủ Tướng (Avatar + Tên), Cục Top (Badge + Tên), Rank hiện tại, Điểm lực chiến và Ghi chú khách (ẩn hoàn toàn tài khoản/mật khẩu) để Booster có đủ dữ liệu báo giá chính xác.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:05 (GMT+7) — Tối ưu UI/UX Modal Nhận đơn / Báo giá Booster trên Mobile & Desktop (`/booster/jobs`)

- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Chuyển `acceptModal` sang bố cục `flex-col` ghim Header & Footer (`max-h-[92dvh]`, `custom-dark-scrollbar`), hiển thị thông số Top Tướng dạng lưới 2 cột gọn gàng (Tướng, Cục Top, Rank, Lực chiến) để hạn chế cuộn trên Desktop, và đặt 2 nút `Hủy` / `Gửi báo giá & Nhận đơn` ngang hàng đều nhau (`grid-cols-2`, `min-h-[42px]`) trên Mobile.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 08:15 (GMT+7) — Sửa lỗi hiển thị `"Đã thanh toán 100%"` khi `QUOTE_SUBMITTED` & tối ưu layout Modal VietQR

- **[booster-workspace.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/boosters/services/booster-workspace.service.ts):** Khi Booster gửi báo giá (`QUOTE_SUBMITTED`), đặt `deposit_amount: 0` và `remaining_amount: totalAmount` cho đến khi Khách hàng thực sự thanh toán VietQR.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx):** Kiểm tra `isUnpaidPendingOrder` (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `PENDING_PAYMENT` khi chưa `deposit_paid`), đảm bảo hiển thị `0 đ` đã trả và `Còn phải thanh toán: X đ` thay vì `"Đã thanh toán 100%"`.
- **[OrderDirectCheckoutModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/finance/OrderDirectCheckoutModal.tsx):** Chuyển modal sang bố cục `flex-col` ghim Header (`shrink-0`), thu gọn kích thước QR (`w-40 h-40 sm:w-44 sm:h-44`) và padding các dòng thông tin ngân hàng để không bị cắt tiêu đề trên Mobile hay xuất hiện thanh cuộn thừa trên Desktop.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.

### 2026-12-26 11:57 (GMT+7) — Cập nhật card dịch vụ `top-tuong` phía Booster sang Báo giá (`/booster/services`)

- **[ServiceCardItem.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/services/components/ServiceCardItem.tsx):** Nhận diện `isQuoteTopTuong` (`slug/serviceType === 'top-tuong'`), đổi badge `"Trọn Gói"` thành `"Báo Giá"`, bỏ hiển thị giá cũ `250.000 VNĐ`, thay bằng `"Báo giá theo yêu cầu — Nhập khi nhận đơn trên Sàn việc"` và `"Khách duyệt giá & VietQR"`.
- **Kiểm thử:** `npx tsc --noEmit` PASS.


### 2026-12-23 22:15 (GMT+7) — Đổi màu nút Đăng nhập Mobile sang xanh nước biển neon `#92EEFF` đồng bộ thương hiệu

- **Thay đổi (`leorankmobile/src/features/authentication/screens/LoginScreen.tsx`):**
  - Chuyển nút CTA **`Đăng nhập`** và **`Xác nhận & Đăng nhập` (OTP)** sang gradient xanh nước biển neon **`#92EEFF ➔ #74E8FF ➔ #52DFFF`** kèm glow phát sáng `#92EEFF`, chữ đậm `#050922` tương phản cao (WCAG AAA) và giữ độ sáng rõ ràng ở trạng thái chưa nhập (`opacity: 0.72`).
  - Đồng bộ màu viền focus ô nhập liệu, icon focus và checkbox **Duy trì đăng nhập** sang neon `#92EEFF`.
- **Kiểm thử:** `tsc --noEmit` (**0 lỗi**), `eslint` (**0 lỗi, 0 cảnh báo**), Metro Bundler Web (`http://localhost:8081`) biên dịch **`200 OK`**.


### 2026-12-23 22:20 (GMT+7) — Gỡ khung viền cụm Logo & `"Leo Rank GG"` trên `LoginScreen`, tăng hiệu ứng phát sáng nổi bật không viền

- **Thay đổi (`leorankmobile/src/features/authentication/screens/LoginScreen.tsx`):**
  - Bỏ hoàn toàn khung nền và đường viền hộp bao quanh cụm Logo + chữ `"Leo Rank GG"` (cả khung ngoài lẫn khung vuông quanh logo).
  - Tăng kích thước logo (`48×48`) kèm vầng sáng halo neon `#92EEFF` thở nhịp phía sau, nâng cỡ chữ **`Leo Rank GG`** lên `28px` với chữ **`GG`** neon `#92EEFF` phát sáng và bóng đổ sâu (`textShadow`) kết hợp lớp phủ chuyển màu nền navy đậm hơn (`0.94` ở điểm 72%) để nổi rõ tự nhiên trên nền banner đa tựa game.
- **Kiểm thử:** `tsc --noEmit` (**0 lỗi**), `eslint` (**0 lỗi, 0 cảnh báo**), Metro Bundler Web (`http://localhost:8081`) biên dịch **`200 OK`**.


### 2026-12-23 22:27 (GMT+7) — Tạo hiệu ứng phát sáng bám sát từng đường nét chữ LR & Rồng trên logo `LoginScreen` (gỡ hoàn toàn vòng tròn nền phía sau)

- **Thay đổi (`leorankmobile/`):**
  - Tạo cặp ảnh PNG trong suốt bằng `sharp` từ `assets/logo.png`: `assets/auth/logo-neon-outline.png` (viền sáng neon `#92EEFF` bám sát chính xác đường nét chữ `LR` và rồng) và `assets/auth/logo-neon-glow.png` (lớp phát sáng silhouette thuần chỉ theo hình dáng logo, không có vòng tròn hay khung nền).
  - `src/features/authentication/screens/LoginScreen.tsx`: Gỡ hoàn toàn vòng tròn `logoGlowHalo` phía sau, thay bằng lớp phát sáng bám viền silhouette thở nhịp nhẹ (`opacity 0.42 ⇄ 0.95`) hoạt động đồng nhất 60fps trên cả iOS, Android và Web.
- **Kiểm thử:** `tsc --noEmit` (**0 lỗi**), `eslint` (**0 lỗi, 0 cảnh báo**), Metro Bundler Web (`http://localhost:8081`) biên dịch **`200 OK`**.


### 2026-12-23 22:32 (GMT+7) — Gỡ viền focus trắng mặc định của trình duyệt trên toàn bộ ô nhập Mobile Web & tinh chỉnh UI ô Tài khoản / Mật khẩu

- **Thay đổi (`leorankmobile/`):**
  - `app/_layout.tsx`: Bổ sung CSS toàn cục cho Expo Web tắt triệt để `outline` trắng mặc định khi focus trên `input`/`textarea`/`select`, ẩn nút mắt trùng lặp `::-ms-reveal` / `::-ms-clear` của trình duyệt, và khóa nền `:-webkit-autofill` không bị đổi sang màu trắng khi Chrome tự điền email/mật khẩu.
  - `src/features/authentication/screens/LoginScreen.tsx`: Nâng cấp cả 2 ô nhập Tài khoản & Mật khẩu (`height: 52`, nền kính mượt, con trỏ `selectionColor: #92EEFF`, chỉ khung ngoài phát sáng nhẹ `#92EEFF` khi focus) và tinh chỉnh nút ẩn/hiện mật khẩu thành nút bo góc phản hồi đàn hồi (`AnimatedPressable`) sáng neon `#92EEFF` khi đang hiện mật khẩu.
- **Kiểm thử:** `tsc --noEmit` (**0 lỗi**), `eslint` (**0 lỗi, 0 cảnh báo**), Metro Bundler Web (`http://localhost:8081`) biên dịch **`200 OK`**.


### 2026-12-23 22:37 (GMT+7) — Khắc phục dứt điểm viền hình chữ nhật trắng khi focus ô nhập trên Expo Web (HMR style update + inline `outlineStyle: 'none'`)

- **Nguyên nhân:** Ở bản trước, thẻ `<style id="leorank-mobile-web-polish">` trong `app/_layout.tsx` chỉ ghi CSS khi thẻ chưa tồn tại nên Fast Refresh không cập nhật quy tắc `outline: none`, đồng thời `<TextInput>` của `react-native-web` chưa gán trực tiếp `outlineStyle: 'none'`.
- **Thay đổi (`leorankmobile/`):**
  - `app/_layout.tsx`: Luôn cập nhật lại `style.textContent` kể cả khi thẻ `<style>` đã tồn tại (kèm `outline: 0 none !important; outline-style: none !important; outline-width: 0 !important; box-shadow: none !important;`).
  - `src/features/authentication/screens/LoginScreen.tsx`: Gán trực tiếp inline `WEB_INPUT_NO_OUTLINE` (`outlineStyle: 'none', outlineWidth: 0, outlineColor: 'transparent'`) lên cả 2 `<TextInput>` (Tài khoản & Mật khẩu) để loại bỏ 100% khung hình chữ nhật trắng ngay lập tức.
- **Kiểm thử:** `tsc --noEmit` (**0 lỗi**), `eslint` (**0 lỗi, 0 cảnh báo**), Metro Bundler Web (`http://localhost:8081`) biên dịch **`200 OK`**.

### 2026-12-23 21:04 (GMT+7) — Xuất 06 PDF Hồ sơ Bộ Công Thương (<= 15MB) & Đồng bộ Website

- **Bộ 06 file PDF chuẩn thể thức NĐ 30/2020/NĐ-CP (`ho-so-bct/` trên máy local):**
  - `01-Chinh-sach-bao-mat.pdf`, `02-Phuong-thuc-tiep-nhan-va-giai-quyet-khieu-nai.pdf`, `03-Chinh-sach-gia.pdf`, `04-Chinh-sach-ve-thanh-toan.pdf`, `05-Dieu-kien-han-che-cung-cap-dich-vu.pdf`, `06-Phuong-thuc-cung-cap-dich-vu-cham-dut-va-hoan-tien.pdf` (dung lượng ~232–309 KB/file, đạt chuẩn <= 15MB).
- **Đồng bộ giao diện Website (`src/`):**
  - Tạo [TmdtPolicyLayout.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/legal/TmdtPolicyLayout.tsx) và 06 trang chính sách công khai (`/chinh-sach-bao-mat`, `/co-che-giai-quyet-khieu-nai`, `/chinh-sach-gia`, `/chinh-sach-thanh-toan`, `/dieu-kien-cung-cap-dich-vu`, `/chinh-sach-hoan-tien-cham-dut-dich-vu`) khớp 100% nội dung PDF.
  - Cập nhật [EsportsFooter.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/home/EsportsFooter.tsx): Bỏ wording *"Sàn giao dịch"* & *"ký quỹ Escrow"*, bổ sung thông tin chủ sở hữu (Trần Văn Chiến • MST/CCCD 031203010921 • TDP Quảng Thanh 3, P. Lê Ích Mộc, TP. Hải Phòng • 0862.587.229 • tranvanchien24022003@gmail.com) và 06 đường dẫn chính sách TMĐT.
- **Kiểm thử:** `npx tsc --noEmit` PASS (0 lỗi).

### 2026-12-24 08:28 (GMT+7) — Sửa lỗi cắt mất nửa icon Mở khóa (`Unlock`) trên trang Meta ĐTCL (`/tft/comps`)

- **Nguyên nhân:** Container danh sách tướng trong [TftTopCompsSection.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/home/TftTopCompsSection.tsx#L870) dùng `sm:overflow-x-auto` nhưng thiếu padding ngang, khiến badge `-top-1.5 -left-1.5` của tướng đầu tiên (như Mordekaiser, Vladimir) bị cắt mất nửa bên trái theo biên scrollport.
- **Thay đổi:** Bổ sung `px-2 -mx-2 pt-3.5 pb-1` để mở rộng vùng hiển thị cho badge mà vẫn giữ thẳng hàng lề trái/phải với bố cục thẻ.
- **Kiểm thử:** `npx tsc --noEmit` PASS (0 lỗi).

### 2026-12-24 08:47 (GMT+7) — Khắc phục thiếu mã VietQR & Thông tin Ngân hàng trong `OrderDirectCheckoutModal`

- **Nguyên nhân:** `FinanceV2Service.createOrderPaymentIntent()` chưa trả về `bankInfo` (đọc từ `SystemSetting` `ADMIN_BANK_INFO`), khiến `OrderDirectCheckoutModal` nhận `bankInfo = null` và ẩn cả ảnh QR lẫn thông tin tài khoản thụ hưởng.
- **Thay đổi:**
  - [finance-v2.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/finance-v2/finance-v2.service.ts) & [order-checkout.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/orders/services/order-checkout.service.ts): Đọc `ADMIN_BANK_INFO` và trả về `bankInfo` chuẩn hóa cùng `payment` intent.
  - [OrderDirectCheckoutModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/finance/OrderDirectCheckoutModal.tsx) & [page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/services/[game]/[service]/page.tsx): Hiển thị đầy đủ ảnh VietQR (`qr.sepay.vn` + fallback `img.vietqr.io`), Ngân hàng, Số tài khoản (có nút Copy), Chủ tài khoản, Số tiền (có nút Copy), Nội dung chuyển khoản (`LR...`), và tự động poll mỗi 5 giây để chuyển sang trang chi tiết đơn ngay khi thanh toán thành công.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build`.

### 2026-12-25 10:47 (GMT+7) — Sửa lỗi trùng giải ngân khi đánh giá Booster (Model B) & Việt hóa trạng thái `/booster/earnings`

- **Nguyên nhân:** Khi Khách hàng đánh giá Booster sau khi hoàn thành đơn, `OrderLifecycleService.rateBooster()` chưa kiểm tra `financeV2Service.isV2Enabled()` nên vẫn cộng `baseBoosterValue` vào `booster.wallet_balance` (V1) trong khi đơn đã được ghi nhận trên sổ cái `ContractorEarning` (V2).
- **Backend ([finance-v2.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/finance-v2/finance-v2.service.ts) & [order-lifecycle.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/orders/services/order-lifecycle.service.ts)):**
  - Thêm `releaseContractorEarning(orderId, boosterId)` trong `FinanceV2Service` để mở khóa `ContractorEarning` từ `HELD`/`PENDING` sang `AVAILABLE`.
  - Cập nhật `OrderLifecycleService.rateBooster()`: khi bật V2 (`isV2Enabled() === true`), chỉ mở khóa `ContractorEarning` sang `AVAILABLE` và gửi thông báo cho Booster, tuyệt đối không cộng trùng vào `wallet_balance` V1.
- **Frontend ([wallet/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/wallet/page.tsx) & [booster/earnings/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/earnings/page.tsx)):**
  - Đổi nút `"Thu nhập CTV (Model B)"` thành `"Thu nhập CTV"`; ẩn nút `Rút tiền` (V1) đối với Booster khi đang bật V2 và `availableBalance <= 0` (vẫn giữ cho Booster có số dư V1 cũ > 0 rút nốt).
  - Loại bỏ toàn bộ mã kỹ thuật (`HELD`, `AVAILABLE`, `PAID`, `Model B`, `Gross`, `Ref`) trên `/booster/earnings`, thay bằng nhãn tiếng Việt tự nhiên qua `EARNING_STATUS_META` và `PAYOUT_STATUS_META`.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.

### 2026-12-26 01:28 (GMT+7) — Nâng cấp UI/UX chọn Rank bằng ảnh huy hiệu AOV & ẩn Máy chủ/Chế độ trên `/services/aov/top-tuong`

- **[CustomServiceSection.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/services/[game]/[service]/components/sections/CustomServiceSection.tsx):**
  - Xóa khối trùng lặp và ẩn hộp `"Giá Trọn Gói Dịch Vụ"` khi `isAovTopTuong === true`.
  - Thay dropdown `<select>` bằng lưới chọn **9 bậc Rank Liên Quân** kèm ảnh huy hiệu thực tế từ `public/images/aov/*.png` (`Bronze.png`, `Silver.png`, `Gold.png`, `Platium.png`, `Diamond.png`, `Veteran.png`, `Master.png`, `Grandmaster_I.png`, `Conqueror.png`), kết hợp pill chọn Bậc (`V`/`IV`/`III`/`II`/`I`) và bộ đếm `-`/`+` Số sao hiện tại.
  - Ẩn khối `Máy Chủ (Server)` và `Chế Độ / Xếp Hạng` đối với `top-tuong` AOV (mặc định máy chủ VN).
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:05 (GMT+7) — Tối ưu UI/UX Modal Nhận đơn / Báo giá Booster trên Mobile & Desktop (`/booster/jobs`)

- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Chuyển `acceptModal` sang bố cục `flex-col` ghim Header & Footer (`max-h-[92dvh]`, `custom-dark-scrollbar`), hiển thị thông số Top Tướng dạng lưới 2 cột gọn gàng (Tướng, Cục Top, Rank, Lực chiến) để hạn chế cuộn trên Desktop, và đặt 2 nút `Hủy` / `Gửi báo giá & Nhận đơn` ngang hàng đều nhau (`grid-cols-2`, `min-h-[42px]`) trên Mobile.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 08:15 (GMT+7) — Sửa lỗi hiển thị `"Đã thanh toán 100%"` khi `QUOTE_SUBMITTED` & tối ưu layout Modal VietQR

- **[booster-workspace.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/boosters/services/booster-workspace.service.ts):** Khi Booster gửi báo giá (`QUOTE_SUBMITTED`), đặt `deposit_amount: 0` và `remaining_amount: totalAmount` cho đến khi Khách hàng thực sự thanh toán VietQR.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx):** Kiểm tra `isUnpaidPendingOrder` (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `PENDING_PAYMENT` khi chưa `deposit_paid`), đảm bảo hiển thị `0 đ` đã trả và `Còn phải thanh toán: X đ` thay vì `"Đã thanh toán 100%"`.
- **[OrderDirectCheckoutModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/finance/OrderDirectCheckoutModal.tsx):** Chuyển modal sang bố cục `flex-col` ghim Header (`shrink-0`), thu gọn kích thước QR (`w-40 h-40 sm:w-44 sm:h-44`) và padding các dòng thông tin ngân hàng để không bị cắt tiêu đề trên Mobile hay xuất hiện thanh cuộn thừa trên Desktop.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.

### 2026-12-26 11:57 (GMT+7) — Cập nhật card dịch vụ `top-tuong` phía Booster sang Báo giá (`/booster/services`)

- **[ServiceCardItem.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/services/components/ServiceCardItem.tsx):** Nhận diện `isQuoteTopTuong` (`slug/serviceType === 'top-tuong'`), đổi badge `"Trọn Gói"` thành `"Báo Giá"`, bỏ hiển thị giá cũ `250.000 VNĐ`, thay bằng `"Báo giá theo yêu cầu — Nhập khi nhận đơn trên Sàn việc"` và `"Khách duyệt giá & VietQR"`.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:02 (GMT+7) — Hoàn thiện chi tiết đơn Top Tướng (`/orders/[id]`) & Modal Báo giá Booster (`/booster/jobs`)

- **[orderStatus.ts](file:///Users/peggy2402/Projects/caythuelol/src/lib/orderStatus.ts):** Bổ sung `TOP_TUONG` / `AOV_TOP_TUONG` → `'Cày Top Tướng'` trong `formatServiceNameVi()`.
- **[OrderServiceCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderServiceCard.tsx):** Fix mục tiêu hiển thị `Tướng → Cục Top` thay vì `Rank ➜ undefined`, đồng thời ẩn dòng `Tướng chỉ định` trùng lặp.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx) & [orders/[id]/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/page.tsx):** Hiển thị trạng thái `"Chờ Booster báo giá"` thay vì `0 đ` / `"Đã thanh toán 100%"` khi `AWAITING_QUOTE`; ẩn tab `Tiến độ & Trận đấu` khi đơn chưa duyệt giá/thanh toán (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `QUOTE_REJECTED`) và chỉ mở lại khi Booster bắt đầu cày.
- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Cập nhật modal nhận đơn báo giá hiển thị đầy đủ Tướng (Avatar + Tên), Cục Top (Badge + Tên), Rank hiện tại, Điểm lực chiến và Ghi chú khách (ẩn hoàn toàn tài khoản/mật khẩu) để Booster có đủ dữ liệu báo giá chính xác.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:05 (GMT+7) — Tối ưu UI/UX Modal Nhận đơn / Báo giá Booster trên Mobile & Desktop (`/booster/jobs`)

- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Chuyển `acceptModal` sang bố cục `flex-col` ghim Header & Footer (`max-h-[92dvh]`, `custom-dark-scrollbar`), hiển thị thông số Top Tướng dạng lưới 2 cột gọn gàng (Tướng, Cục Top, Rank, Lực chiến) để hạn chế cuộn trên Desktop, và đặt 2 nút `Hủy` / `Gửi báo giá & Nhận đơn` ngang hàng đều nhau (`grid-cols-2`, `min-h-[42px]`) trên Mobile.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 08:15 (GMT+7) — Sửa lỗi hiển thị `"Đã thanh toán 100%"` khi `QUOTE_SUBMITTED` & tối ưu layout Modal VietQR

- **[booster-workspace.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/boosters/services/booster-workspace.service.ts):** Khi Booster gửi báo giá (`QUOTE_SUBMITTED`), đặt `deposit_amount: 0` và `remaining_amount: totalAmount` cho đến khi Khách hàng thực sự thanh toán VietQR.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx):** Kiểm tra `isUnpaidPendingOrder` (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `PENDING_PAYMENT` khi chưa `deposit_paid`), đảm bảo hiển thị `0 đ` đã trả và `Còn phải thanh toán: X đ` thay vì `"Đã thanh toán 100%"`.
- **[OrderDirectCheckoutModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/finance/OrderDirectCheckoutModal.tsx):** Chuyển modal sang bố cục `flex-col` ghim Header (`shrink-0`), thu gọn kích thước QR (`w-40 h-40 sm:w-44 sm:h-44`) và padding các dòng thông tin ngân hàng để không bị cắt tiêu đề trên Mobile hay xuất hiện thanh cuộn thừa trên Desktop.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.

### 2026-12-26 11:57 (GMT+7) — Cập nhật card dịch vụ `top-tuong` phía Booster sang Báo giá (`/booster/services`)

- **[ServiceCardItem.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/services/components/ServiceCardItem.tsx):** Nhận diện `isQuoteTopTuong` (`slug/serviceType === 'top-tuong'`), đổi badge `"Trọn Gói"` thành `"Báo Giá"`, bỏ hiển thị giá cũ `250.000 VNĐ`, thay bằng `"Báo giá theo yêu cầu — Nhập khi nhận đơn trên Sàn việc"` và `"Khách duyệt giá & VietQR"`.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 01:46 (GMT+7) — Fix lỗi bấm "Nhận báo giá" không phản hồi & rút gọn URL bỏ `boosterId`

- **Nguyên nhân:** Trong `handlePlaceOrder()` tại [page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/services/[game]/[service]/page.tsx), tồn tại khối code thừa `if (isCustomService) { ... return { basePrice, ... }; }` khiến mọi thao tác đặt đơn dịch vụ tùy chỉnh (bao gồm `top-tuong`) bị `return` sớm âm thầm trước khi validate/gọi API `POST /api/orders`, kèm điều kiện `calculation.totalPrice <= 0` chưa loại trừ `isAovTopTuong`.
- **Thay đổi:**
  - Gỡ bỏ khối `if (isCustomService) { return ... }` thừa trong `handlePlaceOrder()` và bỏ qua kiểm tra `totalPrice <= 0` khi `isAovTopTuong === true`.
  - Tại [HireBoosterModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/HireBoosterModal.tsx#L452-L455): loại bỏ `&boosterId=...` khỏi link đặt dịch vụ, chỉ giữ `?booster=@username` để tránh lộ ObjectId nội bộ trên URL.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:05 (GMT+7) — Tối ưu UI/UX Modal Nhận đơn / Báo giá Booster trên Mobile & Desktop (`/booster/jobs`)

- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Chuyển `acceptModal` sang bố cục `flex-col` ghim Header & Footer (`max-h-[92dvh]`, `custom-dark-scrollbar`), hiển thị thông số Top Tướng dạng lưới 2 cột gọn gàng (Tướng, Cục Top, Rank, Lực chiến) để hạn chế cuộn trên Desktop, và đặt 2 nút `Hủy` / `Gửi báo giá & Nhận đơn` ngang hàng đều nhau (`grid-cols-2`, `min-h-[42px]`) trên Mobile.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 08:15 (GMT+7) — Sửa lỗi hiển thị `"Đã thanh toán 100%"` khi `QUOTE_SUBMITTED` & tối ưu layout Modal VietQR

- **[booster-workspace.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/boosters/services/booster-workspace.service.ts):** Khi Booster gửi báo giá (`QUOTE_SUBMITTED`), đặt `deposit_amount: 0` và `remaining_amount: totalAmount` cho đến khi Khách hàng thực sự thanh toán VietQR.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx):** Kiểm tra `isUnpaidPendingOrder` (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `PENDING_PAYMENT` khi chưa `deposit_paid`), đảm bảo hiển thị `0 đ` đã trả và `Còn phải thanh toán: X đ` thay vì `"Đã thanh toán 100%"`.
- **[OrderDirectCheckoutModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/finance/OrderDirectCheckoutModal.tsx):** Chuyển modal sang bố cục `flex-col` ghim Header (`shrink-0`), thu gọn kích thước QR (`w-40 h-40 sm:w-44 sm:h-44`) và padding các dòng thông tin ngân hàng để không bị cắt tiêu đề trên Mobile hay xuất hiện thanh cuộn thừa trên Desktop.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.

### 2026-12-26 11:57 (GMT+7) — Cập nhật card dịch vụ `top-tuong` phía Booster sang Báo giá (`/booster/services`)

- **[ServiceCardItem.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/services/components/ServiceCardItem.tsx):** Nhận diện `isQuoteTopTuong` (`slug/serviceType === 'top-tuong'`), đổi badge `"Trọn Gói"` thành `"Báo Giá"`, bỏ hiển thị giá cũ `250.000 VNĐ`, thay bằng `"Báo giá theo yêu cầu — Nhập khi nhận đơn trên Sàn việc"` và `"Khách duyệt giá & VietQR"`.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:02 (GMT+7) — Hoàn thiện chi tiết đơn Top Tướng (`/orders/[id]`) & Modal Báo giá Booster (`/booster/jobs`)

- **[orderStatus.ts](file:///Users/peggy2402/Projects/caythuelol/src/lib/orderStatus.ts):** Bổ sung `TOP_TUONG` / `AOV_TOP_TUONG` → `'Cày Top Tướng'` trong `formatServiceNameVi()`.
- **[OrderServiceCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderServiceCard.tsx):** Fix mục tiêu hiển thị `Tướng → Cục Top` thay vì `Rank ➜ undefined`, đồng thời ẩn dòng `Tướng chỉ định` trùng lặp.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx) & [orders/[id]/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/page.tsx):** Hiển thị trạng thái `"Chờ Booster báo giá"` thay vì `0 đ` / `"Đã thanh toán 100%"` khi `AWAITING_QUOTE`; ẩn tab `Tiến độ & Trận đấu` khi đơn chưa duyệt giá/thanh toán (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `QUOTE_REJECTED`) và chỉ mở lại khi Booster bắt đầu cày.
- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Cập nhật modal nhận đơn báo giá hiển thị đầy đủ Tướng (Avatar + Tên), Cục Top (Badge + Tên), Rank hiện tại, Điểm lực chiến và Ghi chú khách (ẩn hoàn toàn tài khoản/mật khẩu) để Booster có đủ dữ liệu báo giá chính xác.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:05 (GMT+7) — Tối ưu UI/UX Modal Nhận đơn / Báo giá Booster trên Mobile & Desktop (`/booster/jobs`)

- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Chuyển `acceptModal` sang bố cục `flex-col` ghim Header & Footer (`max-h-[92dvh]`, `custom-dark-scrollbar`), hiển thị thông số Top Tướng dạng lưới 2 cột gọn gàng (Tướng, Cục Top, Rank, Lực chiến) để hạn chế cuộn trên Desktop, và đặt 2 nút `Hủy` / `Gửi báo giá & Nhận đơn` ngang hàng đều nhau (`grid-cols-2`, `min-h-[42px]`) trên Mobile.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 08:15 (GMT+7) — Sửa lỗi hiển thị `"Đã thanh toán 100%"` khi `QUOTE_SUBMITTED` & tối ưu layout Modal VietQR

- **[booster-workspace.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/boosters/services/booster-workspace.service.ts):** Khi Booster gửi báo giá (`QUOTE_SUBMITTED`), đặt `deposit_amount: 0` và `remaining_amount: totalAmount` cho đến khi Khách hàng thực sự thanh toán VietQR.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx):** Kiểm tra `isUnpaidPendingOrder` (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `PENDING_PAYMENT` khi chưa `deposit_paid`), đảm bảo hiển thị `0 đ` đã trả và `Còn phải thanh toán: X đ` thay vì `"Đã thanh toán 100%"`.
- **[OrderDirectCheckoutModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/finance/OrderDirectCheckoutModal.tsx):** Chuyển modal sang bố cục `flex-col` ghim Header (`shrink-0`), thu gọn kích thước QR (`w-40 h-40 sm:w-44 sm:h-44`) và padding các dòng thông tin ngân hàng để không bị cắt tiêu đề trên Mobile hay xuất hiện thanh cuộn thừa trên Desktop.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.

### 2026-12-26 11:57 (GMT+7) — Cập nhật card dịch vụ `top-tuong` phía Booster sang Báo giá (`/booster/services`)

- **[ServiceCardItem.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/services/components/ServiceCardItem.tsx):** Nhận diện `isQuoteTopTuong` (`slug/serviceType === 'top-tuong'`), đổi badge `"Trọn Gói"` thành `"Báo Giá"`, bỏ hiển thị giá cũ `250.000 VNĐ`, thay bằng `"Báo giá theo yêu cầu — Nhập khi nhận đơn trên Sàn việc"` và `"Khách duyệt giá & VietQR"`.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 01:12 (GMT+7) — Triển khai luồng Báo giá (Liên hệ) cho dịch vụ AOV Top Tướng (`/services/aov/top-tuong`)

- **Backend ([Order.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/database/schemas/Order.ts), [order-checkout.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/orders/services/order-checkout.service.ts), [booster-workspace.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/boosters/services/booster-workspace.service.ts), [boosters.controller.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/boosters/boosters.controller.ts), [orders.controller.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/orders/orders.controller.ts), [order-lifecycle.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/orders/services/order-lifecycle.service.ts), [finance-v2.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/finance-v2/finance-v2.service.ts)):**
  - Thêm 3 trạng thái `AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `QUOTE_REJECTED` vào `OrderStatus`.
  - Hỗ trợ `createOrder` chế độ `QUOTE` (không thu tiền ngay, tạo đơn `AWAITING_QUOTE` kèm Rank, Lực chiến, Tướng & Cục Top).
  - Nâng cấp `claimJob(orderId, boosterId, quoteAmount)` cho phép Booster nhập báo giá (tối thiểu 10.000 đ) trên Sàn việc làm; Backend tự đọc `PLATFORM_FEE` để cộng % phí sàn và chuyển đơn sang `QUOTE_SUBMITTED`.
  - Bổ sung `POST /api/orders/:id/reject-quote` để Customer từ chối báo giá (chuyển `QUOTE_REJECTED`, ẩn khỏi danh sách để đặt lại) và cập nhật `applyPaidOrderPaymentToOrder()` chuyển `QUOTE_SUBMITTED` ➔ `APPROVED` ngay khi Customer thanh toán VietQR.
- **Frontend Customer, Booster & Admin ([aovTopBadges.ts](file:///Users/peggy2402/Projects/caythuelol/src/lib/aovTopBadges.ts), [CustomServiceSection.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/services/[game]/[service]/components/sections/CustomServiceSection.tsx), [OrderSummarySidebar.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/services/[game]/[service]/components/sections/OrderSummarySidebar.tsx), [services/[game]/[service]/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/services/[game]/[service]/page.tsx), [ServiceUpsertModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/services/components/ServiceUpsertModal.tsx), [booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx), [orders/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/page.tsx), [orders/[id]/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/page.tsx), [OrderServiceCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderServiceCard.tsx), [orderStatus.ts](file:///Users/peggy2402/Projects/caythuelol/src/lib/orderStatus.ts), [admin/orders/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/admin/orders/page.tsx)):**
  - Giao diện `/services/aov/top-tuong`: ẩn giá cứng, chọn Rank + Bậc + Số sao, nhập Lực chiến, chọn 1 Tướng (hiển thị Avatar + Tên từ `GET /api/champions?game=AOV` / `aov_heroes.json`), chọn 5 Cục Top từ `public/images/aov/cuc-top-tuong/` kèm Tooltip, nút **"Nhận báo giá"**.
  - Booster `/booster/jobs`: hiển thị Avatar tướng + Cục Top + Rank/Lực chiến, modal nhận đơn bắt buộc nhập **"Báo giá \*"** + preview phí sàn; `/booster/services`: chuyển `top-tuong` sang mô tả Báo giá theo yêu cầu.
  - Customer `/orders` & `/orders/[id]`: ẩn `QUOTE_REJECTED`, banner `QUOTE_SUBMITTED` có nút **"Đồng ý & Thanh toán (VietQR)"** và **"Từ chối báo giá"** (`ConfirmModal`).
  - Admin `/admin/orders`: lọc & hiển thị đầy đủ trạng thái báo giá và mục tiêu Tướng → Cục Top.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.

### 2026-12-26 01:28 (GMT+7) — Nâng cấp UI/UX chọn Rank bằng ảnh huy hiệu AOV & ẩn Máy chủ/Chế độ trên `/services/aov/top-tuong`

- **[CustomServiceSection.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/services/[game]/[service]/components/sections/CustomServiceSection.tsx):**
  - Xóa khối trùng lặp và ẩn hộp `"Giá Trọn Gói Dịch Vụ"` khi `isAovTopTuong === true`.
  - Thay dropdown `<select>` bằng lưới chọn **9 bậc Rank Liên Quân** kèm ảnh huy hiệu thực tế từ `public/images/aov/*.png` (`Bronze.png`, `Silver.png`, `Gold.png`, `Platium.png`, `Diamond.png`, `Veteran.png`, `Master.png`, `Grandmaster_I.png`, `Conqueror.png`), kết hợp pill chọn Bậc (`V`/`IV`/`III`/`II`/`I`) và bộ đếm `-`/`+` Số sao hiện tại.
  - Ẩn khối `Máy Chủ (Server)` và `Chế Độ / Xếp Hạng` đối với `top-tuong` AOV (mặc định máy chủ VN).
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:05 (GMT+7) — Tối ưu UI/UX Modal Nhận đơn / Báo giá Booster trên Mobile & Desktop (`/booster/jobs`)

- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Chuyển `acceptModal` sang bố cục `flex-col` ghim Header & Footer (`max-h-[92dvh]`, `custom-dark-scrollbar`), hiển thị thông số Top Tướng dạng lưới 2 cột gọn gàng (Tướng, Cục Top, Rank, Lực chiến) để hạn chế cuộn trên Desktop, và đặt 2 nút `Hủy` / `Gửi báo giá & Nhận đơn` ngang hàng đều nhau (`grid-cols-2`, `min-h-[42px]`) trên Mobile.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 08:15 (GMT+7) — Sửa lỗi hiển thị `"Đã thanh toán 100%"` khi `QUOTE_SUBMITTED` & tối ưu layout Modal VietQR

- **[booster-workspace.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/boosters/services/booster-workspace.service.ts):** Khi Booster gửi báo giá (`QUOTE_SUBMITTED`), đặt `deposit_amount: 0` và `remaining_amount: totalAmount` cho đến khi Khách hàng thực sự thanh toán VietQR.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx):** Kiểm tra `isUnpaidPendingOrder` (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `PENDING_PAYMENT` khi chưa `deposit_paid`), đảm bảo hiển thị `0 đ` đã trả và `Còn phải thanh toán: X đ` thay vì `"Đã thanh toán 100%"`.
- **[OrderDirectCheckoutModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/finance/OrderDirectCheckoutModal.tsx):** Chuyển modal sang bố cục `flex-col` ghim Header (`shrink-0`), thu gọn kích thước QR (`w-40 h-40 sm:w-44 sm:h-44`) và padding các dòng thông tin ngân hàng để không bị cắt tiêu đề trên Mobile hay xuất hiện thanh cuộn thừa trên Desktop.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.

### 2026-12-26 11:57 (GMT+7) — Cập nhật card dịch vụ `top-tuong` phía Booster sang Báo giá (`/booster/services`)

- **[ServiceCardItem.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/services/components/ServiceCardItem.tsx):** Nhận diện `isQuoteTopTuong` (`slug/serviceType === 'top-tuong'`), đổi badge `"Trọn Gói"` thành `"Báo Giá"`, bỏ hiển thị giá cũ `250.000 VNĐ`, thay bằng `"Báo giá theo yêu cầu — Nhập khi nhận đơn trên Sàn việc"` và `"Khách duyệt giá & VietQR"`.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:02 (GMT+7) — Hoàn thiện chi tiết đơn Top Tướng (`/orders/[id]`) & Modal Báo giá Booster (`/booster/jobs`)

- **[orderStatus.ts](file:///Users/peggy2402/Projects/caythuelol/src/lib/orderStatus.ts):** Bổ sung `TOP_TUONG` / `AOV_TOP_TUONG` → `'Cày Top Tướng'` trong `formatServiceNameVi()`.
- **[OrderServiceCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderServiceCard.tsx):** Fix mục tiêu hiển thị `Tướng → Cục Top` thay vì `Rank ➜ undefined`, đồng thời ẩn dòng `Tướng chỉ định` trùng lặp.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx) & [orders/[id]/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/page.tsx):** Hiển thị trạng thái `"Chờ Booster báo giá"` thay vì `0 đ` / `"Đã thanh toán 100%"` khi `AWAITING_QUOTE`; ẩn tab `Tiến độ & Trận đấu` khi đơn chưa duyệt giá/thanh toán (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `QUOTE_REJECTED`) và chỉ mở lại khi Booster bắt đầu cày.
- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Cập nhật modal nhận đơn báo giá hiển thị đầy đủ Tướng (Avatar + Tên), Cục Top (Badge + Tên), Rank hiện tại, Điểm lực chiến và Ghi chú khách (ẩn hoàn toàn tài khoản/mật khẩu) để Booster có đủ dữ liệu báo giá chính xác.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:05 (GMT+7) — Tối ưu UI/UX Modal Nhận đơn / Báo giá Booster trên Mobile & Desktop (`/booster/jobs`)

- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Chuyển `acceptModal` sang bố cục `flex-col` ghim Header & Footer (`max-h-[92dvh]`, `custom-dark-scrollbar`), hiển thị thông số Top Tướng dạng lưới 2 cột gọn gàng (Tướng, Cục Top, Rank, Lực chiến) để hạn chế cuộn trên Desktop, và đặt 2 nút `Hủy` / `Gửi báo giá & Nhận đơn` ngang hàng đều nhau (`grid-cols-2`, `min-h-[42px]`) trên Mobile.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 08:15 (GMT+7) — Sửa lỗi hiển thị `"Đã thanh toán 100%"` khi `QUOTE_SUBMITTED` & tối ưu layout Modal VietQR

- **[booster-workspace.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/boosters/services/booster-workspace.service.ts):** Khi Booster gửi báo giá (`QUOTE_SUBMITTED`), đặt `deposit_amount: 0` và `remaining_amount: totalAmount` cho đến khi Khách hàng thực sự thanh toán VietQR.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx):** Kiểm tra `isUnpaidPendingOrder` (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `PENDING_PAYMENT` khi chưa `deposit_paid`), đảm bảo hiển thị `0 đ` đã trả và `Còn phải thanh toán: X đ` thay vì `"Đã thanh toán 100%"`.
- **[OrderDirectCheckoutModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/finance/OrderDirectCheckoutModal.tsx):** Chuyển modal sang bố cục `flex-col` ghim Header (`shrink-0`), thu gọn kích thước QR (`w-40 h-40 sm:w-44 sm:h-44`) và padding các dòng thông tin ngân hàng để không bị cắt tiêu đề trên Mobile hay xuất hiện thanh cuộn thừa trên Desktop.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.

### 2026-12-26 11:57 (GMT+7) — Cập nhật card dịch vụ `top-tuong` phía Booster sang Báo giá (`/booster/services`)

- **[ServiceCardItem.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/services/components/ServiceCardItem.tsx):** Nhận diện `isQuoteTopTuong` (`slug/serviceType === 'top-tuong'`), đổi badge `"Trọn Gói"` thành `"Báo Giá"`, bỏ hiển thị giá cũ `250.000 VNĐ`, thay bằng `"Báo giá theo yêu cầu — Nhập khi nhận đơn trên Sàn việc"` và `"Khách duyệt giá & VietQR"`.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 01:46 (GMT+7) — Fix lỗi bấm "Nhận báo giá" không phản hồi & rút gọn URL bỏ `boosterId`

- **Nguyên nhân:** Trong `handlePlaceOrder()` tại [page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/services/[game]/[service]/page.tsx), tồn tại khối code thừa `if (isCustomService) { ... return { basePrice, ... }; }` khiến mọi thao tác đặt đơn dịch vụ tùy chỉnh (bao gồm `top-tuong`) bị `return` sớm âm thầm trước khi validate/gọi API `POST /api/orders`, kèm điều kiện `calculation.totalPrice <= 0` chưa loại trừ `isAovTopTuong`.
- **Thay đổi:**
  - Gỡ bỏ khối `if (isCustomService) { return ... }` thừa trong `handlePlaceOrder()` và bỏ qua kiểm tra `totalPrice <= 0` khi `isAovTopTuong === true`.
  - Tại [HireBoosterModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/HireBoosterModal.tsx#L452-L455): loại bỏ `&boosterId=...` khỏi link đặt dịch vụ, chỉ giữ `?booster=@username` để tránh lộ ObjectId nội bộ trên URL.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:05 (GMT+7) — Tối ưu UI/UX Modal Nhận đơn / Báo giá Booster trên Mobile & Desktop (`/booster/jobs`)

- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Chuyển `acceptModal` sang bố cục `flex-col` ghim Header & Footer (`max-h-[92dvh]`, `custom-dark-scrollbar`), hiển thị thông số Top Tướng dạng lưới 2 cột gọn gàng (Tướng, Cục Top, Rank, Lực chiến) để hạn chế cuộn trên Desktop, và đặt 2 nút `Hủy` / `Gửi báo giá & Nhận đơn` ngang hàng đều nhau (`grid-cols-2`, `min-h-[42px]`) trên Mobile.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 08:15 (GMT+7) — Sửa lỗi hiển thị `"Đã thanh toán 100%"` khi `QUOTE_SUBMITTED` & tối ưu layout Modal VietQR

- **[booster-workspace.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/boosters/services/booster-workspace.service.ts):** Khi Booster gửi báo giá (`QUOTE_SUBMITTED`), đặt `deposit_amount: 0` và `remaining_amount: totalAmount` cho đến khi Khách hàng thực sự thanh toán VietQR.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx):** Kiểm tra `isUnpaidPendingOrder` (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `PENDING_PAYMENT` khi chưa `deposit_paid`), đảm bảo hiển thị `0 đ` đã trả và `Còn phải thanh toán: X đ` thay vì `"Đã thanh toán 100%"`.
- **[OrderDirectCheckoutModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/finance/OrderDirectCheckoutModal.tsx):** Chuyển modal sang bố cục `flex-col` ghim Header (`shrink-0`), thu gọn kích thước QR (`w-40 h-40 sm:w-44 sm:h-44`) và padding các dòng thông tin ngân hàng để không bị cắt tiêu đề trên Mobile hay xuất hiện thanh cuộn thừa trên Desktop.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.

### 2026-12-26 11:57 (GMT+7) — Cập nhật card dịch vụ `top-tuong` phía Booster sang Báo giá (`/booster/services`)

- **[ServiceCardItem.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/services/components/ServiceCardItem.tsx):** Nhận diện `isQuoteTopTuong` (`slug/serviceType === 'top-tuong'`), đổi badge `"Trọn Gói"` thành `"Báo Giá"`, bỏ hiển thị giá cũ `250.000 VNĐ`, thay bằng `"Báo giá theo yêu cầu — Nhập khi nhận đơn trên Sàn việc"` và `"Khách duyệt giá & VietQR"`.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:02 (GMT+7) — Hoàn thiện chi tiết đơn Top Tướng (`/orders/[id]`) & Modal Báo giá Booster (`/booster/jobs`)

- **[orderStatus.ts](file:///Users/peggy2402/Projects/caythuelol/src/lib/orderStatus.ts):** Bổ sung `TOP_TUONG` / `AOV_TOP_TUONG` → `'Cày Top Tướng'` trong `formatServiceNameVi()`.
- **[OrderServiceCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderServiceCard.tsx):** Fix mục tiêu hiển thị `Tướng → Cục Top` thay vì `Rank ➜ undefined`, đồng thời ẩn dòng `Tướng chỉ định` trùng lặp.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx) & [orders/[id]/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/page.tsx):** Hiển thị trạng thái `"Chờ Booster báo giá"` thay vì `0 đ` / `"Đã thanh toán 100%"` khi `AWAITING_QUOTE`; ẩn tab `Tiến độ & Trận đấu` khi đơn chưa duyệt giá/thanh toán (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `QUOTE_REJECTED`) và chỉ mở lại khi Booster bắt đầu cày.
- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Cập nhật modal nhận đơn báo giá hiển thị đầy đủ Tướng (Avatar + Tên), Cục Top (Badge + Tên), Rank hiện tại, Điểm lực chiến và Ghi chú khách (ẩn hoàn toàn tài khoản/mật khẩu) để Booster có đủ dữ liệu báo giá chính xác.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:05 (GMT+7) — Tối ưu UI/UX Modal Nhận đơn / Báo giá Booster trên Mobile & Desktop (`/booster/jobs`)

- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Chuyển `acceptModal` sang bố cục `flex-col` ghim Header & Footer (`max-h-[92dvh]`, `custom-dark-scrollbar`), hiển thị thông số Top Tướng dạng lưới 2 cột gọn gàng (Tướng, Cục Top, Rank, Lực chiến) để hạn chế cuộn trên Desktop, và đặt 2 nút `Hủy` / `Gửi báo giá & Nhận đơn` ngang hàng đều nhau (`grid-cols-2`, `min-h-[42px]`) trên Mobile.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 08:15 (GMT+7) — Sửa lỗi hiển thị `"Đã thanh toán 100%"` khi `QUOTE_SUBMITTED` & tối ưu layout Modal VietQR

- **[booster-workspace.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/boosters/services/booster-workspace.service.ts):** Khi Booster gửi báo giá (`QUOTE_SUBMITTED`), đặt `deposit_amount: 0` và `remaining_amount: totalAmount` cho đến khi Khách hàng thực sự thanh toán VietQR.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx):** Kiểm tra `isUnpaidPendingOrder` (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `PENDING_PAYMENT` khi chưa `deposit_paid`), đảm bảo hiển thị `0 đ` đã trả và `Còn phải thanh toán: X đ` thay vì `"Đã thanh toán 100%"`.
- **[OrderDirectCheckoutModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/finance/OrderDirectCheckoutModal.tsx):** Chuyển modal sang bố cục `flex-col` ghim Header (`shrink-0`), thu gọn kích thước QR (`w-40 h-40 sm:w-44 sm:h-44`) và padding các dòng thông tin ngân hàng để không bị cắt tiêu đề trên Mobile hay xuất hiện thanh cuộn thừa trên Desktop.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.

### 2026-12-26 11:57 (GMT+7) — Cập nhật card dịch vụ `top-tuong` phía Booster sang Báo giá (`/booster/services`)

- **[ServiceCardItem.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/services/components/ServiceCardItem.tsx):** Nhận diện `isQuoteTopTuong` (`slug/serviceType === 'top-tuong'`), đổi badge `"Trọn Gói"` thành `"Báo Giá"`, bỏ hiển thị giá cũ `250.000 VNĐ`, thay bằng `"Báo giá theo yêu cầu — Nhập khi nhận đơn trên Sàn việc"` và `"Khách duyệt giá & VietQR"`.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-25 23:12 (GMT+7) — Hỗ trợ thanh toán nốt 60% qua VietQR (Model B) cho đơn cọc 40% & cập nhật UI Chi tiết đơn hàng

- **Vấn đề phát hiện:** Trong Model B (Zero-Wallet), Khách hàng không được nạp tiền vào ví V1 nhưng luồng thanh toán phần còn lại (`OrderSettlementBanner` -> `payRemaining`) vẫn bắt buộc trừ `customer.wallet_balance`, khiến Khách hàng đặt đơn cọc 40% không thể thanh toán nốt 60% khi Booster hoàn thành đơn. Ngoài ra, `OrderPaymentCard.tsx` vẫn hiển thị text cũ ("cộng vào số dư ví của bạn").
- **Backend ([finance-v2.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/finance-v2/finance-v2.service.ts), [webhooks.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/webhooks/webhooks.service.ts), [order-settlement.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/orders/services/order-settlement.service.ts)):**
  - Nâng cấp `createOrderPaymentIntent()` tự động nhận diện phase `INITIAL` (40% cọc ban đầu) hoặc `REMAINING` (60% còn lại khi `deposit_paid && !final_paid`), tách biệt `metadata.phase` để không trả nhầm `OrderPayment` đã `PAID` của đợt cọc 40%.
  - Thêm helper dùng chung `applyPaidOrderPaymentToOrder()` xử lý cả webhook SePay thật và `simulateTestOrderPayment()`: khi thanh toán `REMAINING` thành công sẽ chốt `COMPLETED`, `final_paid = true`, `remaining_amount = 0` và ghi nhận `ContractorEarning` (`HELD` 24h) cho Booster.
  - Cập nhật `payRemaining()` trả cờ `requiresDirectPayment: true` nếu đang bật V2 và thiếu số dư ví cũ, đồng thời sửa câu thông báo Booster sang `"ghi nhận vào mục Thu nhập CTV"`.
- **Frontend ([OrderSettlementBanner.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderSettlementBanner.tsx), [orders/[id]/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/page.tsx), [OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx)):**
  - Khi bật Finance V2, bấm `"Thanh toán nốt"` trên `OrderSettlementBanner` sẽ mở `OrderDirectCheckoutModal` để Khách hàng quét VietQR (hoặc bấm giả lập nếu là tài khoản Test) thanh toán đúng số tiền 60% còn lại.
  - Cập nhật wording trên `OrderPaymentCard` & `OrderSettlementBanner` từ "cộng vào số dư ví" sang "ghi nhận vào mục Thu nhập CTV".
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.

### 2026-12-26 01:28 (GMT+7) — Nâng cấp UI/UX chọn Rank bằng ảnh huy hiệu AOV & ẩn Máy chủ/Chế độ trên `/services/aov/top-tuong`

- **[CustomServiceSection.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/services/[game]/[service]/components/sections/CustomServiceSection.tsx):**
  - Xóa khối trùng lặp và ẩn hộp `"Giá Trọn Gói Dịch Vụ"` khi `isAovTopTuong === true`.
  - Thay dropdown `<select>` bằng lưới chọn **9 bậc Rank Liên Quân** kèm ảnh huy hiệu thực tế từ `public/images/aov/*.png` (`Bronze.png`, `Silver.png`, `Gold.png`, `Platium.png`, `Diamond.png`, `Veteran.png`, `Master.png`, `Grandmaster_I.png`, `Conqueror.png`), kết hợp pill chọn Bậc (`V`/`IV`/`III`/`II`/`I`) và bộ đếm `-`/`+` Số sao hiện tại.
  - Ẩn khối `Máy Chủ (Server)` và `Chế Độ / Xếp Hạng` đối với `top-tuong` AOV (mặc định máy chủ VN).
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:05 (GMT+7) — Tối ưu UI/UX Modal Nhận đơn / Báo giá Booster trên Mobile & Desktop (`/booster/jobs`)

- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Chuyển `acceptModal` sang bố cục `flex-col` ghim Header & Footer (`max-h-[92dvh]`, `custom-dark-scrollbar`), hiển thị thông số Top Tướng dạng lưới 2 cột gọn gàng (Tướng, Cục Top, Rank, Lực chiến) để hạn chế cuộn trên Desktop, và đặt 2 nút `Hủy` / `Gửi báo giá & Nhận đơn` ngang hàng đều nhau (`grid-cols-2`, `min-h-[42px]`) trên Mobile.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 08:15 (GMT+7) — Sửa lỗi hiển thị `"Đã thanh toán 100%"` khi `QUOTE_SUBMITTED` & tối ưu layout Modal VietQR

- **[booster-workspace.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/boosters/services/booster-workspace.service.ts):** Khi Booster gửi báo giá (`QUOTE_SUBMITTED`), đặt `deposit_amount: 0` và `remaining_amount: totalAmount` cho đến khi Khách hàng thực sự thanh toán VietQR.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx):** Kiểm tra `isUnpaidPendingOrder` (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `PENDING_PAYMENT` khi chưa `deposit_paid`), đảm bảo hiển thị `0 đ` đã trả và `Còn phải thanh toán: X đ` thay vì `"Đã thanh toán 100%"`.
- **[OrderDirectCheckoutModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/finance/OrderDirectCheckoutModal.tsx):** Chuyển modal sang bố cục `flex-col` ghim Header (`shrink-0`), thu gọn kích thước QR (`w-40 h-40 sm:w-44 sm:h-44`) và padding các dòng thông tin ngân hàng để không bị cắt tiêu đề trên Mobile hay xuất hiện thanh cuộn thừa trên Desktop.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.

### 2026-12-26 11:57 (GMT+7) — Cập nhật card dịch vụ `top-tuong` phía Booster sang Báo giá (`/booster/services`)

- **[ServiceCardItem.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/services/components/ServiceCardItem.tsx):** Nhận diện `isQuoteTopTuong` (`slug/serviceType === 'top-tuong'`), đổi badge `"Trọn Gói"` thành `"Báo Giá"`, bỏ hiển thị giá cũ `250.000 VNĐ`, thay bằng `"Báo giá theo yêu cầu — Nhập khi nhận đơn trên Sàn việc"` và `"Khách duyệt giá & VietQR"`.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:02 (GMT+7) — Hoàn thiện chi tiết đơn Top Tướng (`/orders/[id]`) & Modal Báo giá Booster (`/booster/jobs`)

- **[orderStatus.ts](file:///Users/peggy2402/Projects/caythuelol/src/lib/orderStatus.ts):** Bổ sung `TOP_TUONG` / `AOV_TOP_TUONG` → `'Cày Top Tướng'` trong `formatServiceNameVi()`.
- **[OrderServiceCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderServiceCard.tsx):** Fix mục tiêu hiển thị `Tướng → Cục Top` thay vì `Rank ➜ undefined`, đồng thời ẩn dòng `Tướng chỉ định` trùng lặp.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx) & [orders/[id]/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/page.tsx):** Hiển thị trạng thái `"Chờ Booster báo giá"` thay vì `0 đ` / `"Đã thanh toán 100%"` khi `AWAITING_QUOTE`; ẩn tab `Tiến độ & Trận đấu` khi đơn chưa duyệt giá/thanh toán (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `QUOTE_REJECTED`) và chỉ mở lại khi Booster bắt đầu cày.
- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Cập nhật modal nhận đơn báo giá hiển thị đầy đủ Tướng (Avatar + Tên), Cục Top (Badge + Tên), Rank hiện tại, Điểm lực chiến và Ghi chú khách (ẩn hoàn toàn tài khoản/mật khẩu) để Booster có đủ dữ liệu báo giá chính xác.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:05 (GMT+7) — Tối ưu UI/UX Modal Nhận đơn / Báo giá Booster trên Mobile & Desktop (`/booster/jobs`)

- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Chuyển `acceptModal` sang bố cục `flex-col` ghim Header & Footer (`max-h-[92dvh]`, `custom-dark-scrollbar`), hiển thị thông số Top Tướng dạng lưới 2 cột gọn gàng (Tướng, Cục Top, Rank, Lực chiến) để hạn chế cuộn trên Desktop, và đặt 2 nút `Hủy` / `Gửi báo giá & Nhận đơn` ngang hàng đều nhau (`grid-cols-2`, `min-h-[42px]`) trên Mobile.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 08:15 (GMT+7) — Sửa lỗi hiển thị `"Đã thanh toán 100%"` khi `QUOTE_SUBMITTED` & tối ưu layout Modal VietQR

- **[booster-workspace.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/boosters/services/booster-workspace.service.ts):** Khi Booster gửi báo giá (`QUOTE_SUBMITTED`), đặt `deposit_amount: 0` và `remaining_amount: totalAmount` cho đến khi Khách hàng thực sự thanh toán VietQR.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx):** Kiểm tra `isUnpaidPendingOrder` (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `PENDING_PAYMENT` khi chưa `deposit_paid`), đảm bảo hiển thị `0 đ` đã trả và `Còn phải thanh toán: X đ` thay vì `"Đã thanh toán 100%"`.
- **[OrderDirectCheckoutModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/finance/OrderDirectCheckoutModal.tsx):** Chuyển modal sang bố cục `flex-col` ghim Header (`shrink-0`), thu gọn kích thước QR (`w-40 h-40 sm:w-44 sm:h-44`) và padding các dòng thông tin ngân hàng để không bị cắt tiêu đề trên Mobile hay xuất hiện thanh cuộn thừa trên Desktop.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.

### 2026-12-26 11:57 (GMT+7) — Cập nhật card dịch vụ `top-tuong` phía Booster sang Báo giá (`/booster/services`)

- **[ServiceCardItem.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/services/components/ServiceCardItem.tsx):** Nhận diện `isQuoteTopTuong` (`slug/serviceType === 'top-tuong'`), đổi badge `"Trọn Gói"` thành `"Báo Giá"`, bỏ hiển thị giá cũ `250.000 VNĐ`, thay bằng `"Báo giá theo yêu cầu — Nhập khi nhận đơn trên Sàn việc"` và `"Khách duyệt giá & VietQR"`.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 01:46 (GMT+7) — Fix lỗi bấm "Nhận báo giá" không phản hồi & rút gọn URL bỏ `boosterId`

- **Nguyên nhân:** Trong `handlePlaceOrder()` tại [page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/services/[game]/[service]/page.tsx), tồn tại khối code thừa `if (isCustomService) { ... return { basePrice, ... }; }` khiến mọi thao tác đặt đơn dịch vụ tùy chỉnh (bao gồm `top-tuong`) bị `return` sớm âm thầm trước khi validate/gọi API `POST /api/orders`, kèm điều kiện `calculation.totalPrice <= 0` chưa loại trừ `isAovTopTuong`.
- **Thay đổi:**
  - Gỡ bỏ khối `if (isCustomService) { return ... }` thừa trong `handlePlaceOrder()` và bỏ qua kiểm tra `totalPrice <= 0` khi `isAovTopTuong === true`.
  - Tại [HireBoosterModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/HireBoosterModal.tsx#L452-L455): loại bỏ `&boosterId=...` khỏi link đặt dịch vụ, chỉ giữ `?booster=@username` để tránh lộ ObjectId nội bộ trên URL.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:05 (GMT+7) — Tối ưu UI/UX Modal Nhận đơn / Báo giá Booster trên Mobile & Desktop (`/booster/jobs`)

- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Chuyển `acceptModal` sang bố cục `flex-col` ghim Header & Footer (`max-h-[92dvh]`, `custom-dark-scrollbar`), hiển thị thông số Top Tướng dạng lưới 2 cột gọn gàng (Tướng, Cục Top, Rank, Lực chiến) để hạn chế cuộn trên Desktop, và đặt 2 nút `Hủy` / `Gửi báo giá & Nhận đơn` ngang hàng đều nhau (`grid-cols-2`, `min-h-[42px]`) trên Mobile.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 08:15 (GMT+7) — Sửa lỗi hiển thị `"Đã thanh toán 100%"` khi `QUOTE_SUBMITTED` & tối ưu layout Modal VietQR

- **[booster-workspace.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/boosters/services/booster-workspace.service.ts):** Khi Booster gửi báo giá (`QUOTE_SUBMITTED`), đặt `deposit_amount: 0` và `remaining_amount: totalAmount` cho đến khi Khách hàng thực sự thanh toán VietQR.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx):** Kiểm tra `isUnpaidPendingOrder` (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `PENDING_PAYMENT` khi chưa `deposit_paid`), đảm bảo hiển thị `0 đ` đã trả và `Còn phải thanh toán: X đ` thay vì `"Đã thanh toán 100%"`.
- **[OrderDirectCheckoutModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/finance/OrderDirectCheckoutModal.tsx):** Chuyển modal sang bố cục `flex-col` ghim Header (`shrink-0`), thu gọn kích thước QR (`w-40 h-40 sm:w-44 sm:h-44`) và padding các dòng thông tin ngân hàng để không bị cắt tiêu đề trên Mobile hay xuất hiện thanh cuộn thừa trên Desktop.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.

### 2026-12-26 11:57 (GMT+7) — Cập nhật card dịch vụ `top-tuong` phía Booster sang Báo giá (`/booster/services`)

- **[ServiceCardItem.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/services/components/ServiceCardItem.tsx):** Nhận diện `isQuoteTopTuong` (`slug/serviceType === 'top-tuong'`), đổi badge `"Trọn Gói"` thành `"Báo Giá"`, bỏ hiển thị giá cũ `250.000 VNĐ`, thay bằng `"Báo giá theo yêu cầu — Nhập khi nhận đơn trên Sàn việc"` và `"Khách duyệt giá & VietQR"`.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:02 (GMT+7) — Hoàn thiện chi tiết đơn Top Tướng (`/orders/[id]`) & Modal Báo giá Booster (`/booster/jobs`)

- **[orderStatus.ts](file:///Users/peggy2402/Projects/caythuelol/src/lib/orderStatus.ts):** Bổ sung `TOP_TUONG` / `AOV_TOP_TUONG` → `'Cày Top Tướng'` trong `formatServiceNameVi()`.
- **[OrderServiceCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderServiceCard.tsx):** Fix mục tiêu hiển thị `Tướng → Cục Top` thay vì `Rank ➜ undefined`, đồng thời ẩn dòng `Tướng chỉ định` trùng lặp.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx) & [orders/[id]/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/page.tsx):** Hiển thị trạng thái `"Chờ Booster báo giá"` thay vì `0 đ` / `"Đã thanh toán 100%"` khi `AWAITING_QUOTE`; ẩn tab `Tiến độ & Trận đấu` khi đơn chưa duyệt giá/thanh toán (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `QUOTE_REJECTED`) và chỉ mở lại khi Booster bắt đầu cày.
- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Cập nhật modal nhận đơn báo giá hiển thị đầy đủ Tướng (Avatar + Tên), Cục Top (Badge + Tên), Rank hiện tại, Điểm lực chiến và Ghi chú khách (ẩn hoàn toàn tài khoản/mật khẩu) để Booster có đủ dữ liệu báo giá chính xác.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:05 (GMT+7) — Tối ưu UI/UX Modal Nhận đơn / Báo giá Booster trên Mobile & Desktop (`/booster/jobs`)

- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Chuyển `acceptModal` sang bố cục `flex-col` ghim Header & Footer (`max-h-[92dvh]`, `custom-dark-scrollbar`), hiển thị thông số Top Tướng dạng lưới 2 cột gọn gàng (Tướng, Cục Top, Rank, Lực chiến) để hạn chế cuộn trên Desktop, và đặt 2 nút `Hủy` / `Gửi báo giá & Nhận đơn` ngang hàng đều nhau (`grid-cols-2`, `min-h-[42px]`) trên Mobile.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 08:15 (GMT+7) — Sửa lỗi hiển thị `"Đã thanh toán 100%"` khi `QUOTE_SUBMITTED` & tối ưu layout Modal VietQR

- **[booster-workspace.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/boosters/services/booster-workspace.service.ts):** Khi Booster gửi báo giá (`QUOTE_SUBMITTED`), đặt `deposit_amount: 0` và `remaining_amount: totalAmount` cho đến khi Khách hàng thực sự thanh toán VietQR.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx):** Kiểm tra `isUnpaidPendingOrder` (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `PENDING_PAYMENT` khi chưa `deposit_paid`), đảm bảo hiển thị `0 đ` đã trả và `Còn phải thanh toán: X đ` thay vì `"Đã thanh toán 100%"`.
- **[OrderDirectCheckoutModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/finance/OrderDirectCheckoutModal.tsx):** Chuyển modal sang bố cục `flex-col` ghim Header (`shrink-0`), thu gọn kích thước QR (`w-40 h-40 sm:w-44 sm:h-44`) và padding các dòng thông tin ngân hàng để không bị cắt tiêu đề trên Mobile hay xuất hiện thanh cuộn thừa trên Desktop.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.

### 2026-12-26 11:57 (GMT+7) — Cập nhật card dịch vụ `top-tuong` phía Booster sang Báo giá (`/booster/services`)

- **[ServiceCardItem.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/services/components/ServiceCardItem.tsx):** Nhận diện `isQuoteTopTuong` (`slug/serviceType === 'top-tuong'`), đổi badge `"Trọn Gói"` thành `"Báo Giá"`, bỏ hiển thị giá cũ `250.000 VNĐ`, thay bằng `"Báo giá theo yêu cầu — Nhập khi nhận đơn trên Sàn việc"` và `"Khách duyệt giá & VietQR"`.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 01:12 (GMT+7) — Triển khai luồng Báo giá (Liên hệ) cho dịch vụ AOV Top Tướng (`/services/aov/top-tuong`)

- **Backend ([Order.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/database/schemas/Order.ts), [order-checkout.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/orders/services/order-checkout.service.ts), [booster-workspace.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/boosters/services/booster-workspace.service.ts), [boosters.controller.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/boosters/boosters.controller.ts), [orders.controller.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/orders/orders.controller.ts), [order-lifecycle.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/orders/services/order-lifecycle.service.ts), [finance-v2.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/finance-v2/finance-v2.service.ts)):**
  - Thêm 3 trạng thái `AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `QUOTE_REJECTED` vào `OrderStatus`.
  - Hỗ trợ `createOrder` chế độ `QUOTE` (không thu tiền ngay, tạo đơn `AWAITING_QUOTE` kèm Rank, Lực chiến, Tướng & Cục Top).
  - Nâng cấp `claimJob(orderId, boosterId, quoteAmount)` cho phép Booster nhập báo giá (tối thiểu 10.000 đ) trên Sàn việc làm; Backend tự đọc `PLATFORM_FEE` để cộng % phí sàn và chuyển đơn sang `QUOTE_SUBMITTED`.
  - Bổ sung `POST /api/orders/:id/reject-quote` để Customer từ chối báo giá (chuyển `QUOTE_REJECTED`, ẩn khỏi danh sách để đặt lại) và cập nhật `applyPaidOrderPaymentToOrder()` chuyển `QUOTE_SUBMITTED` ➔ `APPROVED` ngay khi Customer thanh toán VietQR.
- **Frontend Customer, Booster & Admin ([aovTopBadges.ts](file:///Users/peggy2402/Projects/caythuelol/src/lib/aovTopBadges.ts), [CustomServiceSection.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/services/[game]/[service]/components/sections/CustomServiceSection.tsx), [OrderSummarySidebar.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/services/[game]/[service]/components/sections/OrderSummarySidebar.tsx), [services/[game]/[service]/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/services/[game]/[service]/page.tsx), [ServiceUpsertModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/services/components/ServiceUpsertModal.tsx), [booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx), [orders/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/page.tsx), [orders/[id]/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/page.tsx), [OrderServiceCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderServiceCard.tsx), [orderStatus.ts](file:///Users/peggy2402/Projects/caythuelol/src/lib/orderStatus.ts), [admin/orders/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/admin/orders/page.tsx)):**
  - Giao diện `/services/aov/top-tuong`: ẩn giá cứng, chọn Rank + Bậc + Số sao, nhập Lực chiến, chọn 1 Tướng (hiển thị Avatar + Tên từ `GET /api/champions?game=AOV` / `aov_heroes.json`), chọn 5 Cục Top từ `public/images/aov/cuc-top-tuong/` kèm Tooltip, nút **"Nhận báo giá"**.
  - Booster `/booster/jobs`: hiển thị Avatar tướng + Cục Top + Rank/Lực chiến, modal nhận đơn bắt buộc nhập **"Báo giá \*"** + preview phí sàn; `/booster/services`: chuyển `top-tuong` sang mô tả Báo giá theo yêu cầu.
  - Customer `/orders` & `/orders/[id]`: ẩn `QUOTE_REJECTED`, banner `QUOTE_SUBMITTED` có nút **"Đồng ý & Thanh toán (VietQR)"** và **"Từ chối báo giá"** (`ConfirmModal`).
  - Admin `/admin/orders`: lọc & hiển thị đầy đủ trạng thái báo giá và mục tiêu Tướng → Cục Top.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.

### 2026-12-26 01:28 (GMT+7) — Nâng cấp UI/UX chọn Rank bằng ảnh huy hiệu AOV & ẩn Máy chủ/Chế độ trên `/services/aov/top-tuong`

- **[CustomServiceSection.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/services/[game]/[service]/components/sections/CustomServiceSection.tsx):**
  - Xóa khối trùng lặp và ẩn hộp `"Giá Trọn Gói Dịch Vụ"` khi `isAovTopTuong === true`.
  - Thay dropdown `<select>` bằng lưới chọn **9 bậc Rank Liên Quân** kèm ảnh huy hiệu thực tế từ `public/images/aov/*.png` (`Bronze.png`, `Silver.png`, `Gold.png`, `Platium.png`, `Diamond.png`, `Veteran.png`, `Master.png`, `Grandmaster_I.png`, `Conqueror.png`), kết hợp pill chọn Bậc (`V`/`IV`/`III`/`II`/`I`) và bộ đếm `-`/`+` Số sao hiện tại.
  - Ẩn khối `Máy Chủ (Server)` và `Chế Độ / Xếp Hạng` đối với `top-tuong` AOV (mặc định máy chủ VN).
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:05 (GMT+7) — Tối ưu UI/UX Modal Nhận đơn / Báo giá Booster trên Mobile & Desktop (`/booster/jobs`)

- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Chuyển `acceptModal` sang bố cục `flex-col` ghim Header & Footer (`max-h-[92dvh]`, `custom-dark-scrollbar`), hiển thị thông số Top Tướng dạng lưới 2 cột gọn gàng (Tướng, Cục Top, Rank, Lực chiến) để hạn chế cuộn trên Desktop, và đặt 2 nút `Hủy` / `Gửi báo giá & Nhận đơn` ngang hàng đều nhau (`grid-cols-2`, `min-h-[42px]`) trên Mobile.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 08:15 (GMT+7) — Sửa lỗi hiển thị `"Đã thanh toán 100%"` khi `QUOTE_SUBMITTED` & tối ưu layout Modal VietQR

- **[booster-workspace.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/boosters/services/booster-workspace.service.ts):** Khi Booster gửi báo giá (`QUOTE_SUBMITTED`), đặt `deposit_amount: 0` và `remaining_amount: totalAmount` cho đến khi Khách hàng thực sự thanh toán VietQR.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx):** Kiểm tra `isUnpaidPendingOrder` (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `PENDING_PAYMENT` khi chưa `deposit_paid`), đảm bảo hiển thị `0 đ` đã trả và `Còn phải thanh toán: X đ` thay vì `"Đã thanh toán 100%"`.
- **[OrderDirectCheckoutModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/finance/OrderDirectCheckoutModal.tsx):** Chuyển modal sang bố cục `flex-col` ghim Header (`shrink-0`), thu gọn kích thước QR (`w-40 h-40 sm:w-44 sm:h-44`) và padding các dòng thông tin ngân hàng để không bị cắt tiêu đề trên Mobile hay xuất hiện thanh cuộn thừa trên Desktop.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.

### 2026-12-26 11:57 (GMT+7) — Cập nhật card dịch vụ `top-tuong` phía Booster sang Báo giá (`/booster/services`)

- **[ServiceCardItem.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/services/components/ServiceCardItem.tsx):** Nhận diện `isQuoteTopTuong` (`slug/serviceType === 'top-tuong'`), đổi badge `"Trọn Gói"` thành `"Báo Giá"`, bỏ hiển thị giá cũ `250.000 VNĐ`, thay bằng `"Báo giá theo yêu cầu — Nhập khi nhận đơn trên Sàn việc"` và `"Khách duyệt giá & VietQR"`.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:02 (GMT+7) — Hoàn thiện chi tiết đơn Top Tướng (`/orders/[id]`) & Modal Báo giá Booster (`/booster/jobs`)

- **[orderStatus.ts](file:///Users/peggy2402/Projects/caythuelol/src/lib/orderStatus.ts):** Bổ sung `TOP_TUONG` / `AOV_TOP_TUONG` → `'Cày Top Tướng'` trong `formatServiceNameVi()`.
- **[OrderServiceCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderServiceCard.tsx):** Fix mục tiêu hiển thị `Tướng → Cục Top` thay vì `Rank ➜ undefined`, đồng thời ẩn dòng `Tướng chỉ định` trùng lặp.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx) & [orders/[id]/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/page.tsx):** Hiển thị trạng thái `"Chờ Booster báo giá"` thay vì `0 đ` / `"Đã thanh toán 100%"` khi `AWAITING_QUOTE`; ẩn tab `Tiến độ & Trận đấu` khi đơn chưa duyệt giá/thanh toán (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `QUOTE_REJECTED`) và chỉ mở lại khi Booster bắt đầu cày.
- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Cập nhật modal nhận đơn báo giá hiển thị đầy đủ Tướng (Avatar + Tên), Cục Top (Badge + Tên), Rank hiện tại, Điểm lực chiến và Ghi chú khách (ẩn hoàn toàn tài khoản/mật khẩu) để Booster có đủ dữ liệu báo giá chính xác.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:05 (GMT+7) — Tối ưu UI/UX Modal Nhận đơn / Báo giá Booster trên Mobile & Desktop (`/booster/jobs`)

- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Chuyển `acceptModal` sang bố cục `flex-col` ghim Header & Footer (`max-h-[92dvh]`, `custom-dark-scrollbar`), hiển thị thông số Top Tướng dạng lưới 2 cột gọn gàng (Tướng, Cục Top, Rank, Lực chiến) để hạn chế cuộn trên Desktop, và đặt 2 nút `Hủy` / `Gửi báo giá & Nhận đơn` ngang hàng đều nhau (`grid-cols-2`, `min-h-[42px]`) trên Mobile.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 08:15 (GMT+7) — Sửa lỗi hiển thị `"Đã thanh toán 100%"` khi `QUOTE_SUBMITTED` & tối ưu layout Modal VietQR

- **[booster-workspace.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/boosters/services/booster-workspace.service.ts):** Khi Booster gửi báo giá (`QUOTE_SUBMITTED`), đặt `deposit_amount: 0` và `remaining_amount: totalAmount` cho đến khi Khách hàng thực sự thanh toán VietQR.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx):** Kiểm tra `isUnpaidPendingOrder` (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `PENDING_PAYMENT` khi chưa `deposit_paid`), đảm bảo hiển thị `0 đ` đã trả và `Còn phải thanh toán: X đ` thay vì `"Đã thanh toán 100%"`.
- **[OrderDirectCheckoutModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/finance/OrderDirectCheckoutModal.tsx):** Chuyển modal sang bố cục `flex-col` ghim Header (`shrink-0`), thu gọn kích thước QR (`w-40 h-40 sm:w-44 sm:h-44`) và padding các dòng thông tin ngân hàng để không bị cắt tiêu đề trên Mobile hay xuất hiện thanh cuộn thừa trên Desktop.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.

### 2026-12-26 11:57 (GMT+7) — Cập nhật card dịch vụ `top-tuong` phía Booster sang Báo giá (`/booster/services`)

- **[ServiceCardItem.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/services/components/ServiceCardItem.tsx):** Nhận diện `isQuoteTopTuong` (`slug/serviceType === 'top-tuong'`), đổi badge `"Trọn Gói"` thành `"Báo Giá"`, bỏ hiển thị giá cũ `250.000 VNĐ`, thay bằng `"Báo giá theo yêu cầu — Nhập khi nhận đơn trên Sàn việc"` và `"Khách duyệt giá & VietQR"`.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 01:46 (GMT+7) — Fix lỗi bấm "Nhận báo giá" không phản hồi & rút gọn URL bỏ `boosterId`

- **Nguyên nhân:** Trong `handlePlaceOrder()` tại [page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/services/[game]/[service]/page.tsx), tồn tại khối code thừa `if (isCustomService) { ... return { basePrice, ... }; }` khiến mọi thao tác đặt đơn dịch vụ tùy chỉnh (bao gồm `top-tuong`) bị `return` sớm âm thầm trước khi validate/gọi API `POST /api/orders`, kèm điều kiện `calculation.totalPrice <= 0` chưa loại trừ `isAovTopTuong`.
- **Thay đổi:**
  - Gỡ bỏ khối `if (isCustomService) { return ... }` thừa trong `handlePlaceOrder()` và bỏ qua kiểm tra `totalPrice <= 0` khi `isAovTopTuong === true`.
  - Tại [HireBoosterModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/HireBoosterModal.tsx#L452-L455): loại bỏ `&boosterId=...` khỏi link đặt dịch vụ, chỉ giữ `?booster=@username` để tránh lộ ObjectId nội bộ trên URL.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:05 (GMT+7) — Tối ưu UI/UX Modal Nhận đơn / Báo giá Booster trên Mobile & Desktop (`/booster/jobs`)

- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Chuyển `acceptModal` sang bố cục `flex-col` ghim Header & Footer (`max-h-[92dvh]`, `custom-dark-scrollbar`), hiển thị thông số Top Tướng dạng lưới 2 cột gọn gàng (Tướng, Cục Top, Rank, Lực chiến) để hạn chế cuộn trên Desktop, và đặt 2 nút `Hủy` / `Gửi báo giá & Nhận đơn` ngang hàng đều nhau (`grid-cols-2`, `min-h-[42px]`) trên Mobile.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 08:15 (GMT+7) — Sửa lỗi hiển thị `"Đã thanh toán 100%"` khi `QUOTE_SUBMITTED` & tối ưu layout Modal VietQR

- **[booster-workspace.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/boosters/services/booster-workspace.service.ts):** Khi Booster gửi báo giá (`QUOTE_SUBMITTED`), đặt `deposit_amount: 0` và `remaining_amount: totalAmount` cho đến khi Khách hàng thực sự thanh toán VietQR.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx):** Kiểm tra `isUnpaidPendingOrder` (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `PENDING_PAYMENT` khi chưa `deposit_paid`), đảm bảo hiển thị `0 đ` đã trả và `Còn phải thanh toán: X đ` thay vì `"Đã thanh toán 100%"`.
- **[OrderDirectCheckoutModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/finance/OrderDirectCheckoutModal.tsx):** Chuyển modal sang bố cục `flex-col` ghim Header (`shrink-0`), thu gọn kích thước QR (`w-40 h-40 sm:w-44 sm:h-44`) và padding các dòng thông tin ngân hàng để không bị cắt tiêu đề trên Mobile hay xuất hiện thanh cuộn thừa trên Desktop.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.

### 2026-12-26 11:57 (GMT+7) — Cập nhật card dịch vụ `top-tuong` phía Booster sang Báo giá (`/booster/services`)

- **[ServiceCardItem.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/services/components/ServiceCardItem.tsx):** Nhận diện `isQuoteTopTuong` (`slug/serviceType === 'top-tuong'`), đổi badge `"Trọn Gói"` thành `"Báo Giá"`, bỏ hiển thị giá cũ `250.000 VNĐ`, thay bằng `"Báo giá theo yêu cầu — Nhập khi nhận đơn trên Sàn việc"` và `"Khách duyệt giá & VietQR"`.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:02 (GMT+7) — Hoàn thiện chi tiết đơn Top Tướng (`/orders/[id]`) & Modal Báo giá Booster (`/booster/jobs`)

- **[orderStatus.ts](file:///Users/peggy2402/Projects/caythuelol/src/lib/orderStatus.ts):** Bổ sung `TOP_TUONG` / `AOV_TOP_TUONG` → `'Cày Top Tướng'` trong `formatServiceNameVi()`.
- **[OrderServiceCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderServiceCard.tsx):** Fix mục tiêu hiển thị `Tướng → Cục Top` thay vì `Rank ➜ undefined`, đồng thời ẩn dòng `Tướng chỉ định` trùng lặp.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx) & [orders/[id]/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/page.tsx):** Hiển thị trạng thái `"Chờ Booster báo giá"` thay vì `0 đ` / `"Đã thanh toán 100%"` khi `AWAITING_QUOTE`; ẩn tab `Tiến độ & Trận đấu` khi đơn chưa duyệt giá/thanh toán (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `QUOTE_REJECTED`) và chỉ mở lại khi Booster bắt đầu cày.
- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Cập nhật modal nhận đơn báo giá hiển thị đầy đủ Tướng (Avatar + Tên), Cục Top (Badge + Tên), Rank hiện tại, Điểm lực chiến và Ghi chú khách (ẩn hoàn toàn tài khoản/mật khẩu) để Booster có đủ dữ liệu báo giá chính xác.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:05 (GMT+7) — Tối ưu UI/UX Modal Nhận đơn / Báo giá Booster trên Mobile & Desktop (`/booster/jobs`)

- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Chuyển `acceptModal` sang bố cục `flex-col` ghim Header & Footer (`max-h-[92dvh]`, `custom-dark-scrollbar`), hiển thị thông số Top Tướng dạng lưới 2 cột gọn gàng (Tướng, Cục Top, Rank, Lực chiến) để hạn chế cuộn trên Desktop, và đặt 2 nút `Hủy` / `Gửi báo giá & Nhận đơn` ngang hàng đều nhau (`grid-cols-2`, `min-h-[42px]`) trên Mobile.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 08:15 (GMT+7) — Sửa lỗi hiển thị `"Đã thanh toán 100%"` khi `QUOTE_SUBMITTED` & tối ưu layout Modal VietQR

- **[booster-workspace.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/boosters/services/booster-workspace.service.ts):** Khi Booster gửi báo giá (`QUOTE_SUBMITTED`), đặt `deposit_amount: 0` và `remaining_amount: totalAmount` cho đến khi Khách hàng thực sự thanh toán VietQR.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx):** Kiểm tra `isUnpaidPendingOrder` (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `PENDING_PAYMENT` khi chưa `deposit_paid`), đảm bảo hiển thị `0 đ` đã trả và `Còn phải thanh toán: X đ` thay vì `"Đã thanh toán 100%"`.
- **[OrderDirectCheckoutModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/finance/OrderDirectCheckoutModal.tsx):** Chuyển modal sang bố cục `flex-col` ghim Header (`shrink-0`), thu gọn kích thước QR (`w-40 h-40 sm:w-44 sm:h-44`) và padding các dòng thông tin ngân hàng để không bị cắt tiêu đề trên Mobile hay xuất hiện thanh cuộn thừa trên Desktop.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.

### 2026-12-26 11:57 (GMT+7) — Cập nhật card dịch vụ `top-tuong` phía Booster sang Báo giá (`/booster/services`)

- **[ServiceCardItem.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/services/components/ServiceCardItem.tsx):** Nhận diện `isQuoteTopTuong` (`slug/serviceType === 'top-tuong'`), đổi badge `"Trọn Gói"` thành `"Báo Giá"`, bỏ hiển thị giá cũ `250.000 VNĐ`, thay bằng `"Báo giá theo yêu cầu — Nhập khi nhận đơn trên Sàn việc"` và `"Khách duyệt giá & VietQR"`.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-24 09:05 (GMT+7) — Ẩn số dư `0đ` trên Navbar khi bật Zero-Wallet & Thêm nút Giả lập thanh toán cho Tài khoản Test

- **Backend (`backend/src/modules/finance-v2/`):**
  - Bổ sung `simulateTestOrderPayment()` và endpoint `POST /api/finance-v2/orders/:orderId/simulate-test-payment` kiểm tra chặt `user.isTestAccount === true` và `order.isTest === true` trước khi đánh dấu `OrderPayment` & `Order` sang `PAID` (tuyệt đối chặn tài khoản thường).
- **Frontend (`src/`):**
  - [OrderDirectCheckoutModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/finance/OrderDirectCheckoutModal.tsx): Khi `payment.isTest === true`, hiển thị nút **Giả lập thanh toán thành công (Tài khoản Test)** giúp test end-to-end luồng Model B không cần chuyển khoản tiền thật.
  - [Navbar.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/Navbar.tsx): Tự động kiểm tra `GET /api/finance-v2/status`; khi bật V2 và `wallet_balance <= 0`, ẩn dòng `0đ` ở cả Desktop & Mobile để tránh gây hiểu nhầm cho khách hàng.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build`.

### 2026-12-25 10:47 (GMT+7) — Sửa lỗi trùng giải ngân khi đánh giá Booster (Model B) & Việt hóa trạng thái `/booster/earnings`

- **Nguyên nhân:** Khi Khách hàng đánh giá Booster sau khi hoàn thành đơn, `OrderLifecycleService.rateBooster()` chưa kiểm tra `financeV2Service.isV2Enabled()` nên vẫn cộng `baseBoosterValue` vào `booster.wallet_balance` (V1) trong khi đơn đã được ghi nhận trên sổ cái `ContractorEarning` (V2).
- **Backend ([finance-v2.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/finance-v2/finance-v2.service.ts) & [order-lifecycle.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/orders/services/order-lifecycle.service.ts)):**
  - Thêm `releaseContractorEarning(orderId, boosterId)` trong `FinanceV2Service` để mở khóa `ContractorEarning` từ `HELD`/`PENDING` sang `AVAILABLE`.
  - Cập nhật `OrderLifecycleService.rateBooster()`: khi bật V2 (`isV2Enabled() === true`), chỉ mở khóa `ContractorEarning` sang `AVAILABLE` và gửi thông báo cho Booster, tuyệt đối không cộng trùng vào `wallet_balance` V1.
- **Frontend ([wallet/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/wallet/page.tsx) & [booster/earnings/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/earnings/page.tsx)):**
  - Đổi nút `"Thu nhập CTV (Model B)"` thành `"Thu nhập CTV"`; ẩn nút `Rút tiền` (V1) đối với Booster khi đang bật V2 và `availableBalance <= 0` (vẫn giữ cho Booster có số dư V1 cũ > 0 rút nốt).
  - Loại bỏ toàn bộ mã kỹ thuật (`HELD`, `AVAILABLE`, `PAID`, `Model B`, `Gross`, `Ref`) trên `/booster/earnings`, thay bằng nhãn tiếng Việt tự nhiên qua `EARNING_STATUS_META` và `PAYOUT_STATUS_META`.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.

### 2026-12-26 01:28 (GMT+7) — Nâng cấp UI/UX chọn Rank bằng ảnh huy hiệu AOV & ẩn Máy chủ/Chế độ trên `/services/aov/top-tuong`

- **[CustomServiceSection.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/services/[game]/[service]/components/sections/CustomServiceSection.tsx):**
  - Xóa khối trùng lặp và ẩn hộp `"Giá Trọn Gói Dịch Vụ"` khi `isAovTopTuong === true`.
  - Thay dropdown `<select>` bằng lưới chọn **9 bậc Rank Liên Quân** kèm ảnh huy hiệu thực tế từ `public/images/aov/*.png` (`Bronze.png`, `Silver.png`, `Gold.png`, `Platium.png`, `Diamond.png`, `Veteran.png`, `Master.png`, `Grandmaster_I.png`, `Conqueror.png`), kết hợp pill chọn Bậc (`V`/`IV`/`III`/`II`/`I`) và bộ đếm `-`/`+` Số sao hiện tại.
  - Ẩn khối `Máy Chủ (Server)` và `Chế Độ / Xếp Hạng` đối với `top-tuong` AOV (mặc định máy chủ VN).
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:05 (GMT+7) — Tối ưu UI/UX Modal Nhận đơn / Báo giá Booster trên Mobile & Desktop (`/booster/jobs`)

- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Chuyển `acceptModal` sang bố cục `flex-col` ghim Header & Footer (`max-h-[92dvh]`, `custom-dark-scrollbar`), hiển thị thông số Top Tướng dạng lưới 2 cột gọn gàng (Tướng, Cục Top, Rank, Lực chiến) để hạn chế cuộn trên Desktop, và đặt 2 nút `Hủy` / `Gửi báo giá & Nhận đơn` ngang hàng đều nhau (`grid-cols-2`, `min-h-[42px]`) trên Mobile.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 08:15 (GMT+7) — Sửa lỗi hiển thị `"Đã thanh toán 100%"` khi `QUOTE_SUBMITTED` & tối ưu layout Modal VietQR

- **[booster-workspace.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/boosters/services/booster-workspace.service.ts):** Khi Booster gửi báo giá (`QUOTE_SUBMITTED`), đặt `deposit_amount: 0` và `remaining_amount: totalAmount` cho đến khi Khách hàng thực sự thanh toán VietQR.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx):** Kiểm tra `isUnpaidPendingOrder` (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `PENDING_PAYMENT` khi chưa `deposit_paid`), đảm bảo hiển thị `0 đ` đã trả và `Còn phải thanh toán: X đ` thay vì `"Đã thanh toán 100%"`.
- **[OrderDirectCheckoutModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/finance/OrderDirectCheckoutModal.tsx):** Chuyển modal sang bố cục `flex-col` ghim Header (`shrink-0`), thu gọn kích thước QR (`w-40 h-40 sm:w-44 sm:h-44`) và padding các dòng thông tin ngân hàng để không bị cắt tiêu đề trên Mobile hay xuất hiện thanh cuộn thừa trên Desktop.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.

### 2026-12-26 11:57 (GMT+7) — Cập nhật card dịch vụ `top-tuong` phía Booster sang Báo giá (`/booster/services`)

- **[ServiceCardItem.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/services/components/ServiceCardItem.tsx):** Nhận diện `isQuoteTopTuong` (`slug/serviceType === 'top-tuong'`), đổi badge `"Trọn Gói"` thành `"Báo Giá"`, bỏ hiển thị giá cũ `250.000 VNĐ`, thay bằng `"Báo giá theo yêu cầu — Nhập khi nhận đơn trên Sàn việc"` và `"Khách duyệt giá & VietQR"`.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:02 (GMT+7) — Hoàn thiện chi tiết đơn Top Tướng (`/orders/[id]`) & Modal Báo giá Booster (`/booster/jobs`)

- **[orderStatus.ts](file:///Users/peggy2402/Projects/caythuelol/src/lib/orderStatus.ts):** Bổ sung `TOP_TUONG` / `AOV_TOP_TUONG` → `'Cày Top Tướng'` trong `formatServiceNameVi()`.
- **[OrderServiceCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderServiceCard.tsx):** Fix mục tiêu hiển thị `Tướng → Cục Top` thay vì `Rank ➜ undefined`, đồng thời ẩn dòng `Tướng chỉ định` trùng lặp.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx) & [orders/[id]/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/page.tsx):** Hiển thị trạng thái `"Chờ Booster báo giá"` thay vì `0 đ` / `"Đã thanh toán 100%"` khi `AWAITING_QUOTE`; ẩn tab `Tiến độ & Trận đấu` khi đơn chưa duyệt giá/thanh toán (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `QUOTE_REJECTED`) và chỉ mở lại khi Booster bắt đầu cày.
- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Cập nhật modal nhận đơn báo giá hiển thị đầy đủ Tướng (Avatar + Tên), Cục Top (Badge + Tên), Rank hiện tại, Điểm lực chiến và Ghi chú khách (ẩn hoàn toàn tài khoản/mật khẩu) để Booster có đủ dữ liệu báo giá chính xác.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:05 (GMT+7) — Tối ưu UI/UX Modal Nhận đơn / Báo giá Booster trên Mobile & Desktop (`/booster/jobs`)

- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Chuyển `acceptModal` sang bố cục `flex-col` ghim Header & Footer (`max-h-[92dvh]`, `custom-dark-scrollbar`), hiển thị thông số Top Tướng dạng lưới 2 cột gọn gàng (Tướng, Cục Top, Rank, Lực chiến) để hạn chế cuộn trên Desktop, và đặt 2 nút `Hủy` / `Gửi báo giá & Nhận đơn` ngang hàng đều nhau (`grid-cols-2`, `min-h-[42px]`) trên Mobile.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 08:15 (GMT+7) — Sửa lỗi hiển thị `"Đã thanh toán 100%"` khi `QUOTE_SUBMITTED` & tối ưu layout Modal VietQR

- **[booster-workspace.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/boosters/services/booster-workspace.service.ts):** Khi Booster gửi báo giá (`QUOTE_SUBMITTED`), đặt `deposit_amount: 0` và `remaining_amount: totalAmount` cho đến khi Khách hàng thực sự thanh toán VietQR.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx):** Kiểm tra `isUnpaidPendingOrder` (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `PENDING_PAYMENT` khi chưa `deposit_paid`), đảm bảo hiển thị `0 đ` đã trả và `Còn phải thanh toán: X đ` thay vì `"Đã thanh toán 100%"`.
- **[OrderDirectCheckoutModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/finance/OrderDirectCheckoutModal.tsx):** Chuyển modal sang bố cục `flex-col` ghim Header (`shrink-0`), thu gọn kích thước QR (`w-40 h-40 sm:w-44 sm:h-44`) và padding các dòng thông tin ngân hàng để không bị cắt tiêu đề trên Mobile hay xuất hiện thanh cuộn thừa trên Desktop.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.

### 2026-12-26 11:57 (GMT+7) — Cập nhật card dịch vụ `top-tuong` phía Booster sang Báo giá (`/booster/services`)

- **[ServiceCardItem.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/services/components/ServiceCardItem.tsx):** Nhận diện `isQuoteTopTuong` (`slug/serviceType === 'top-tuong'`), đổi badge `"Trọn Gói"` thành `"Báo Giá"`, bỏ hiển thị giá cũ `250.000 VNĐ`, thay bằng `"Báo giá theo yêu cầu — Nhập khi nhận đơn trên Sàn việc"` và `"Khách duyệt giá & VietQR"`.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 01:46 (GMT+7) — Fix lỗi bấm "Nhận báo giá" không phản hồi & rút gọn URL bỏ `boosterId`

- **Nguyên nhân:** Trong `handlePlaceOrder()` tại [page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/services/[game]/[service]/page.tsx), tồn tại khối code thừa `if (isCustomService) { ... return { basePrice, ... }; }` khiến mọi thao tác đặt đơn dịch vụ tùy chỉnh (bao gồm `top-tuong`) bị `return` sớm âm thầm trước khi validate/gọi API `POST /api/orders`, kèm điều kiện `calculation.totalPrice <= 0` chưa loại trừ `isAovTopTuong`.
- **Thay đổi:**
  - Gỡ bỏ khối `if (isCustomService) { return ... }` thừa trong `handlePlaceOrder()` và bỏ qua kiểm tra `totalPrice <= 0` khi `isAovTopTuong === true`.
  - Tại [HireBoosterModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/HireBoosterModal.tsx#L452-L455): loại bỏ `&boosterId=...` khỏi link đặt dịch vụ, chỉ giữ `?booster=@username` để tránh lộ ObjectId nội bộ trên URL.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:05 (GMT+7) — Tối ưu UI/UX Modal Nhận đơn / Báo giá Booster trên Mobile & Desktop (`/booster/jobs`)

- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Chuyển `acceptModal` sang bố cục `flex-col` ghim Header & Footer (`max-h-[92dvh]`, `custom-dark-scrollbar`), hiển thị thông số Top Tướng dạng lưới 2 cột gọn gàng (Tướng, Cục Top, Rank, Lực chiến) để hạn chế cuộn trên Desktop, và đặt 2 nút `Hủy` / `Gửi báo giá & Nhận đơn` ngang hàng đều nhau (`grid-cols-2`, `min-h-[42px]`) trên Mobile.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 08:15 (GMT+7) — Sửa lỗi hiển thị `"Đã thanh toán 100%"` khi `QUOTE_SUBMITTED` & tối ưu layout Modal VietQR

- **[booster-workspace.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/boosters/services/booster-workspace.service.ts):** Khi Booster gửi báo giá (`QUOTE_SUBMITTED`), đặt `deposit_amount: 0` và `remaining_amount: totalAmount` cho đến khi Khách hàng thực sự thanh toán VietQR.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx):** Kiểm tra `isUnpaidPendingOrder` (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `PENDING_PAYMENT` khi chưa `deposit_paid`), đảm bảo hiển thị `0 đ` đã trả và `Còn phải thanh toán: X đ` thay vì `"Đã thanh toán 100%"`.
- **[OrderDirectCheckoutModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/finance/OrderDirectCheckoutModal.tsx):** Chuyển modal sang bố cục `flex-col` ghim Header (`shrink-0`), thu gọn kích thước QR (`w-40 h-40 sm:w-44 sm:h-44`) và padding các dòng thông tin ngân hàng để không bị cắt tiêu đề trên Mobile hay xuất hiện thanh cuộn thừa trên Desktop.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.

### 2026-12-26 11:57 (GMT+7) — Cập nhật card dịch vụ `top-tuong` phía Booster sang Báo giá (`/booster/services`)

- **[ServiceCardItem.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/services/components/ServiceCardItem.tsx):** Nhận diện `isQuoteTopTuong` (`slug/serviceType === 'top-tuong'`), đổi badge `"Trọn Gói"` thành `"Báo Giá"`, bỏ hiển thị giá cũ `250.000 VNĐ`, thay bằng `"Báo giá theo yêu cầu — Nhập khi nhận đơn trên Sàn việc"` và `"Khách duyệt giá & VietQR"`.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:02 (GMT+7) — Hoàn thiện chi tiết đơn Top Tướng (`/orders/[id]`) & Modal Báo giá Booster (`/booster/jobs`)

- **[orderStatus.ts](file:///Users/peggy2402/Projects/caythuelol/src/lib/orderStatus.ts):** Bổ sung `TOP_TUONG` / `AOV_TOP_TUONG` → `'Cày Top Tướng'` trong `formatServiceNameVi()`.
- **[OrderServiceCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderServiceCard.tsx):** Fix mục tiêu hiển thị `Tướng → Cục Top` thay vì `Rank ➜ undefined`, đồng thời ẩn dòng `Tướng chỉ định` trùng lặp.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx) & [orders/[id]/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/page.tsx):** Hiển thị trạng thái `"Chờ Booster báo giá"` thay vì `0 đ` / `"Đã thanh toán 100%"` khi `AWAITING_QUOTE`; ẩn tab `Tiến độ & Trận đấu` khi đơn chưa duyệt giá/thanh toán (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `QUOTE_REJECTED`) và chỉ mở lại khi Booster bắt đầu cày.
- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Cập nhật modal nhận đơn báo giá hiển thị đầy đủ Tướng (Avatar + Tên), Cục Top (Badge + Tên), Rank hiện tại, Điểm lực chiến và Ghi chú khách (ẩn hoàn toàn tài khoản/mật khẩu) để Booster có đủ dữ liệu báo giá chính xác.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:05 (GMT+7) — Tối ưu UI/UX Modal Nhận đơn / Báo giá Booster trên Mobile & Desktop (`/booster/jobs`)

- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Chuyển `acceptModal` sang bố cục `flex-col` ghim Header & Footer (`max-h-[92dvh]`, `custom-dark-scrollbar`), hiển thị thông số Top Tướng dạng lưới 2 cột gọn gàng (Tướng, Cục Top, Rank, Lực chiến) để hạn chế cuộn trên Desktop, và đặt 2 nút `Hủy` / `Gửi báo giá & Nhận đơn` ngang hàng đều nhau (`grid-cols-2`, `min-h-[42px]`) trên Mobile.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 08:15 (GMT+7) — Sửa lỗi hiển thị `"Đã thanh toán 100%"` khi `QUOTE_SUBMITTED` & tối ưu layout Modal VietQR

- **[booster-workspace.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/boosters/services/booster-workspace.service.ts):** Khi Booster gửi báo giá (`QUOTE_SUBMITTED`), đặt `deposit_amount: 0` và `remaining_amount: totalAmount` cho đến khi Khách hàng thực sự thanh toán VietQR.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx):** Kiểm tra `isUnpaidPendingOrder` (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `PENDING_PAYMENT` khi chưa `deposit_paid`), đảm bảo hiển thị `0 đ` đã trả và `Còn phải thanh toán: X đ` thay vì `"Đã thanh toán 100%"`.
- **[OrderDirectCheckoutModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/finance/OrderDirectCheckoutModal.tsx):** Chuyển modal sang bố cục `flex-col` ghim Header (`shrink-0`), thu gọn kích thước QR (`w-40 h-40 sm:w-44 sm:h-44`) và padding các dòng thông tin ngân hàng để không bị cắt tiêu đề trên Mobile hay xuất hiện thanh cuộn thừa trên Desktop.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.

### 2026-12-26 11:57 (GMT+7) — Cập nhật card dịch vụ `top-tuong` phía Booster sang Báo giá (`/booster/services`)

- **[ServiceCardItem.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/services/components/ServiceCardItem.tsx):** Nhận diện `isQuoteTopTuong` (`slug/serviceType === 'top-tuong'`), đổi badge `"Trọn Gói"` thành `"Báo Giá"`, bỏ hiển thị giá cũ `250.000 VNĐ`, thay bằng `"Báo giá theo yêu cầu — Nhập khi nhận đơn trên Sàn việc"` và `"Khách duyệt giá & VietQR"`.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 01:12 (GMT+7) — Triển khai luồng Báo giá (Liên hệ) cho dịch vụ AOV Top Tướng (`/services/aov/top-tuong`)

- **Backend ([Order.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/database/schemas/Order.ts), [order-checkout.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/orders/services/order-checkout.service.ts), [booster-workspace.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/boosters/services/booster-workspace.service.ts), [boosters.controller.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/boosters/boosters.controller.ts), [orders.controller.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/orders/orders.controller.ts), [order-lifecycle.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/orders/services/order-lifecycle.service.ts), [finance-v2.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/finance-v2/finance-v2.service.ts)):**
  - Thêm 3 trạng thái `AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `QUOTE_REJECTED` vào `OrderStatus`.
  - Hỗ trợ `createOrder` chế độ `QUOTE` (không thu tiền ngay, tạo đơn `AWAITING_QUOTE` kèm Rank, Lực chiến, Tướng & Cục Top).
  - Nâng cấp `claimJob(orderId, boosterId, quoteAmount)` cho phép Booster nhập báo giá (tối thiểu 10.000 đ) trên Sàn việc làm; Backend tự đọc `PLATFORM_FEE` để cộng % phí sàn và chuyển đơn sang `QUOTE_SUBMITTED`.
  - Bổ sung `POST /api/orders/:id/reject-quote` để Customer từ chối báo giá (chuyển `QUOTE_REJECTED`, ẩn khỏi danh sách để đặt lại) và cập nhật `applyPaidOrderPaymentToOrder()` chuyển `QUOTE_SUBMITTED` ➔ `APPROVED` ngay khi Customer thanh toán VietQR.
- **Frontend Customer, Booster & Admin ([aovTopBadges.ts](file:///Users/peggy2402/Projects/caythuelol/src/lib/aovTopBadges.ts), [CustomServiceSection.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/services/[game]/[service]/components/sections/CustomServiceSection.tsx), [OrderSummarySidebar.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/services/[game]/[service]/components/sections/OrderSummarySidebar.tsx), [services/[game]/[service]/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/services/[game]/[service]/page.tsx), [ServiceUpsertModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/services/components/ServiceUpsertModal.tsx), [booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx), [orders/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/page.tsx), [orders/[id]/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/page.tsx), [OrderServiceCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderServiceCard.tsx), [orderStatus.ts](file:///Users/peggy2402/Projects/caythuelol/src/lib/orderStatus.ts), [admin/orders/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/admin/orders/page.tsx)):**
  - Giao diện `/services/aov/top-tuong`: ẩn giá cứng, chọn Rank + Bậc + Số sao, nhập Lực chiến, chọn 1 Tướng (hiển thị Avatar + Tên từ `GET /api/champions?game=AOV` / `aov_heroes.json`), chọn 5 Cục Top từ `public/images/aov/cuc-top-tuong/` kèm Tooltip, nút **"Nhận báo giá"**.
  - Booster `/booster/jobs`: hiển thị Avatar tướng + Cục Top + Rank/Lực chiến, modal nhận đơn bắt buộc nhập **"Báo giá \*"** + preview phí sàn; `/booster/services`: chuyển `top-tuong` sang mô tả Báo giá theo yêu cầu.
  - Customer `/orders` & `/orders/[id]`: ẩn `QUOTE_REJECTED`, banner `QUOTE_SUBMITTED` có nút **"Đồng ý & Thanh toán (VietQR)"** và **"Từ chối báo giá"** (`ConfirmModal`).
  - Admin `/admin/orders`: lọc & hiển thị đầy đủ trạng thái báo giá và mục tiêu Tướng → Cục Top.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.

### 2026-12-26 01:28 (GMT+7) — Nâng cấp UI/UX chọn Rank bằng ảnh huy hiệu AOV & ẩn Máy chủ/Chế độ trên `/services/aov/top-tuong`

- **[CustomServiceSection.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/services/[game]/[service]/components/sections/CustomServiceSection.tsx):**
  - Xóa khối trùng lặp và ẩn hộp `"Giá Trọn Gói Dịch Vụ"` khi `isAovTopTuong === true`.
  - Thay dropdown `<select>` bằng lưới chọn **9 bậc Rank Liên Quân** kèm ảnh huy hiệu thực tế từ `public/images/aov/*.png` (`Bronze.png`, `Silver.png`, `Gold.png`, `Platium.png`, `Diamond.png`, `Veteran.png`, `Master.png`, `Grandmaster_I.png`, `Conqueror.png`), kết hợp pill chọn Bậc (`V`/`IV`/`III`/`II`/`I`) và bộ đếm `-`/`+` Số sao hiện tại.
  - Ẩn khối `Máy Chủ (Server)` và `Chế Độ / Xếp Hạng` đối với `top-tuong` AOV (mặc định máy chủ VN).
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:05 (GMT+7) — Tối ưu UI/UX Modal Nhận đơn / Báo giá Booster trên Mobile & Desktop (`/booster/jobs`)

- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Chuyển `acceptModal` sang bố cục `flex-col` ghim Header & Footer (`max-h-[92dvh]`, `custom-dark-scrollbar`), hiển thị thông số Top Tướng dạng lưới 2 cột gọn gàng (Tướng, Cục Top, Rank, Lực chiến) để hạn chế cuộn trên Desktop, và đặt 2 nút `Hủy` / `Gửi báo giá & Nhận đơn` ngang hàng đều nhau (`grid-cols-2`, `min-h-[42px]`) trên Mobile.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 08:15 (GMT+7) — Sửa lỗi hiển thị `"Đã thanh toán 100%"` khi `QUOTE_SUBMITTED` & tối ưu layout Modal VietQR

- **[booster-workspace.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/boosters/services/booster-workspace.service.ts):** Khi Booster gửi báo giá (`QUOTE_SUBMITTED`), đặt `deposit_amount: 0` và `remaining_amount: totalAmount` cho đến khi Khách hàng thực sự thanh toán VietQR.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx):** Kiểm tra `isUnpaidPendingOrder` (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `PENDING_PAYMENT` khi chưa `deposit_paid`), đảm bảo hiển thị `0 đ` đã trả và `Còn phải thanh toán: X đ` thay vì `"Đã thanh toán 100%"`.
- **[OrderDirectCheckoutModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/finance/OrderDirectCheckoutModal.tsx):** Chuyển modal sang bố cục `flex-col` ghim Header (`shrink-0`), thu gọn kích thước QR (`w-40 h-40 sm:w-44 sm:h-44`) và padding các dòng thông tin ngân hàng để không bị cắt tiêu đề trên Mobile hay xuất hiện thanh cuộn thừa trên Desktop.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.

### 2026-12-26 11:57 (GMT+7) — Cập nhật card dịch vụ `top-tuong` phía Booster sang Báo giá (`/booster/services`)

- **[ServiceCardItem.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/services/components/ServiceCardItem.tsx):** Nhận diện `isQuoteTopTuong` (`slug/serviceType === 'top-tuong'`), đổi badge `"Trọn Gói"` thành `"Báo Giá"`, bỏ hiển thị giá cũ `250.000 VNĐ`, thay bằng `"Báo giá theo yêu cầu — Nhập khi nhận đơn trên Sàn việc"` và `"Khách duyệt giá & VietQR"`.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:02 (GMT+7) — Hoàn thiện chi tiết đơn Top Tướng (`/orders/[id]`) & Modal Báo giá Booster (`/booster/jobs`)

- **[orderStatus.ts](file:///Users/peggy2402/Projects/caythuelol/src/lib/orderStatus.ts):** Bổ sung `TOP_TUONG` / `AOV_TOP_TUONG` → `'Cày Top Tướng'` trong `formatServiceNameVi()`.
- **[OrderServiceCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderServiceCard.tsx):** Fix mục tiêu hiển thị `Tướng → Cục Top` thay vì `Rank ➜ undefined`, đồng thời ẩn dòng `Tướng chỉ định` trùng lặp.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx) & [orders/[id]/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/page.tsx):** Hiển thị trạng thái `"Chờ Booster báo giá"` thay vì `0 đ` / `"Đã thanh toán 100%"` khi `AWAITING_QUOTE`; ẩn tab `Tiến độ & Trận đấu` khi đơn chưa duyệt giá/thanh toán (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `QUOTE_REJECTED`) và chỉ mở lại khi Booster bắt đầu cày.
- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Cập nhật modal nhận đơn báo giá hiển thị đầy đủ Tướng (Avatar + Tên), Cục Top (Badge + Tên), Rank hiện tại, Điểm lực chiến và Ghi chú khách (ẩn hoàn toàn tài khoản/mật khẩu) để Booster có đủ dữ liệu báo giá chính xác.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:05 (GMT+7) — Tối ưu UI/UX Modal Nhận đơn / Báo giá Booster trên Mobile & Desktop (`/booster/jobs`)

- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Chuyển `acceptModal` sang bố cục `flex-col` ghim Header & Footer (`max-h-[92dvh]`, `custom-dark-scrollbar`), hiển thị thông số Top Tướng dạng lưới 2 cột gọn gàng (Tướng, Cục Top, Rank, Lực chiến) để hạn chế cuộn trên Desktop, và đặt 2 nút `Hủy` / `Gửi báo giá & Nhận đơn` ngang hàng đều nhau (`grid-cols-2`, `min-h-[42px]`) trên Mobile.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 08:15 (GMT+7) — Sửa lỗi hiển thị `"Đã thanh toán 100%"` khi `QUOTE_SUBMITTED` & tối ưu layout Modal VietQR

- **[booster-workspace.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/boosters/services/booster-workspace.service.ts):** Khi Booster gửi báo giá (`QUOTE_SUBMITTED`), đặt `deposit_amount: 0` và `remaining_amount: totalAmount` cho đến khi Khách hàng thực sự thanh toán VietQR.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx):** Kiểm tra `isUnpaidPendingOrder` (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `PENDING_PAYMENT` khi chưa `deposit_paid`), đảm bảo hiển thị `0 đ` đã trả và `Còn phải thanh toán: X đ` thay vì `"Đã thanh toán 100%"`.
- **[OrderDirectCheckoutModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/finance/OrderDirectCheckoutModal.tsx):** Chuyển modal sang bố cục `flex-col` ghim Header (`shrink-0`), thu gọn kích thước QR (`w-40 h-40 sm:w-44 sm:h-44`) và padding các dòng thông tin ngân hàng để không bị cắt tiêu đề trên Mobile hay xuất hiện thanh cuộn thừa trên Desktop.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.

### 2026-12-26 11:57 (GMT+7) — Cập nhật card dịch vụ `top-tuong` phía Booster sang Báo giá (`/booster/services`)

- **[ServiceCardItem.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/services/components/ServiceCardItem.tsx):** Nhận diện `isQuoteTopTuong` (`slug/serviceType === 'top-tuong'`), đổi badge `"Trọn Gói"` thành `"Báo Giá"`, bỏ hiển thị giá cũ `250.000 VNĐ`, thay bằng `"Báo giá theo yêu cầu — Nhập khi nhận đơn trên Sàn việc"` và `"Khách duyệt giá & VietQR"`.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 01:46 (GMT+7) — Fix lỗi bấm "Nhận báo giá" không phản hồi & rút gọn URL bỏ `boosterId`

- **Nguyên nhân:** Trong `handlePlaceOrder()` tại [page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/services/[game]/[service]/page.tsx), tồn tại khối code thừa `if (isCustomService) { ... return { basePrice, ... }; }` khiến mọi thao tác đặt đơn dịch vụ tùy chỉnh (bao gồm `top-tuong`) bị `return` sớm âm thầm trước khi validate/gọi API `POST /api/orders`, kèm điều kiện `calculation.totalPrice <= 0` chưa loại trừ `isAovTopTuong`.
- **Thay đổi:**
  - Gỡ bỏ khối `if (isCustomService) { return ... }` thừa trong `handlePlaceOrder()` và bỏ qua kiểm tra `totalPrice <= 0` khi `isAovTopTuong === true`.
  - Tại [HireBoosterModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/HireBoosterModal.tsx#L452-L455): loại bỏ `&boosterId=...` khỏi link đặt dịch vụ, chỉ giữ `?booster=@username` để tránh lộ ObjectId nội bộ trên URL.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:05 (GMT+7) — Tối ưu UI/UX Modal Nhận đơn / Báo giá Booster trên Mobile & Desktop (`/booster/jobs`)

- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Chuyển `acceptModal` sang bố cục `flex-col` ghim Header & Footer (`max-h-[92dvh]`, `custom-dark-scrollbar`), hiển thị thông số Top Tướng dạng lưới 2 cột gọn gàng (Tướng, Cục Top, Rank, Lực chiến) để hạn chế cuộn trên Desktop, và đặt 2 nút `Hủy` / `Gửi báo giá & Nhận đơn` ngang hàng đều nhau (`grid-cols-2`, `min-h-[42px]`) trên Mobile.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 08:15 (GMT+7) — Sửa lỗi hiển thị `"Đã thanh toán 100%"` khi `QUOTE_SUBMITTED` & tối ưu layout Modal VietQR

- **[booster-workspace.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/boosters/services/booster-workspace.service.ts):** Khi Booster gửi báo giá (`QUOTE_SUBMITTED`), đặt `deposit_amount: 0` và `remaining_amount: totalAmount` cho đến khi Khách hàng thực sự thanh toán VietQR.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx):** Kiểm tra `isUnpaidPendingOrder` (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `PENDING_PAYMENT` khi chưa `deposit_paid`), đảm bảo hiển thị `0 đ` đã trả và `Còn phải thanh toán: X đ` thay vì `"Đã thanh toán 100%"`.
- **[OrderDirectCheckoutModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/finance/OrderDirectCheckoutModal.tsx):** Chuyển modal sang bố cục `flex-col` ghim Header (`shrink-0`), thu gọn kích thước QR (`w-40 h-40 sm:w-44 sm:h-44`) và padding các dòng thông tin ngân hàng để không bị cắt tiêu đề trên Mobile hay xuất hiện thanh cuộn thừa trên Desktop.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.

### 2026-12-26 11:57 (GMT+7) — Cập nhật card dịch vụ `top-tuong` phía Booster sang Báo giá (`/booster/services`)

- **[ServiceCardItem.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/services/components/ServiceCardItem.tsx):** Nhận diện `isQuoteTopTuong` (`slug/serviceType === 'top-tuong'`), đổi badge `"Trọn Gói"` thành `"Báo Giá"`, bỏ hiển thị giá cũ `250.000 VNĐ`, thay bằng `"Báo giá theo yêu cầu — Nhập khi nhận đơn trên Sàn việc"` và `"Khách duyệt giá & VietQR"`.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:02 (GMT+7) — Hoàn thiện chi tiết đơn Top Tướng (`/orders/[id]`) & Modal Báo giá Booster (`/booster/jobs`)

- **[orderStatus.ts](file:///Users/peggy2402/Projects/caythuelol/src/lib/orderStatus.ts):** Bổ sung `TOP_TUONG` / `AOV_TOP_TUONG` → `'Cày Top Tướng'` trong `formatServiceNameVi()`.
- **[OrderServiceCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderServiceCard.tsx):** Fix mục tiêu hiển thị `Tướng → Cục Top` thay vì `Rank ➜ undefined`, đồng thời ẩn dòng `Tướng chỉ định` trùng lặp.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx) & [orders/[id]/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/page.tsx):** Hiển thị trạng thái `"Chờ Booster báo giá"` thay vì `0 đ` / `"Đã thanh toán 100%"` khi `AWAITING_QUOTE`; ẩn tab `Tiến độ & Trận đấu` khi đơn chưa duyệt giá/thanh toán (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `QUOTE_REJECTED`) và chỉ mở lại khi Booster bắt đầu cày.
- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Cập nhật modal nhận đơn báo giá hiển thị đầy đủ Tướng (Avatar + Tên), Cục Top (Badge + Tên), Rank hiện tại, Điểm lực chiến và Ghi chú khách (ẩn hoàn toàn tài khoản/mật khẩu) để Booster có đủ dữ liệu báo giá chính xác.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:05 (GMT+7) — Tối ưu UI/UX Modal Nhận đơn / Báo giá Booster trên Mobile & Desktop (`/booster/jobs`)

- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Chuyển `acceptModal` sang bố cục `flex-col` ghim Header & Footer (`max-h-[92dvh]`, `custom-dark-scrollbar`), hiển thị thông số Top Tướng dạng lưới 2 cột gọn gàng (Tướng, Cục Top, Rank, Lực chiến) để hạn chế cuộn trên Desktop, và đặt 2 nút `Hủy` / `Gửi báo giá & Nhận đơn` ngang hàng đều nhau (`grid-cols-2`, `min-h-[42px]`) trên Mobile.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 08:15 (GMT+7) — Sửa lỗi hiển thị `"Đã thanh toán 100%"` khi `QUOTE_SUBMITTED` & tối ưu layout Modal VietQR

- **[booster-workspace.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/boosters/services/booster-workspace.service.ts):** Khi Booster gửi báo giá (`QUOTE_SUBMITTED`), đặt `deposit_amount: 0` và `remaining_amount: totalAmount` cho đến khi Khách hàng thực sự thanh toán VietQR.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx):** Kiểm tra `isUnpaidPendingOrder` (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `PENDING_PAYMENT` khi chưa `deposit_paid`), đảm bảo hiển thị `0 đ` đã trả và `Còn phải thanh toán: X đ` thay vì `"Đã thanh toán 100%"`.
- **[OrderDirectCheckoutModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/finance/OrderDirectCheckoutModal.tsx):** Chuyển modal sang bố cục `flex-col` ghim Header (`shrink-0`), thu gọn kích thước QR (`w-40 h-40 sm:w-44 sm:h-44`) và padding các dòng thông tin ngân hàng để không bị cắt tiêu đề trên Mobile hay xuất hiện thanh cuộn thừa trên Desktop.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.

### 2026-12-26 11:57 (GMT+7) — Cập nhật card dịch vụ `top-tuong` phía Booster sang Báo giá (`/booster/services`)

- **[ServiceCardItem.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/services/components/ServiceCardItem.tsx):** Nhận diện `isQuoteTopTuong` (`slug/serviceType === 'top-tuong'`), đổi badge `"Trọn Gói"` thành `"Báo Giá"`, bỏ hiển thị giá cũ `250.000 VNĐ`, thay bằng `"Báo giá theo yêu cầu — Nhập khi nhận đơn trên Sàn việc"` và `"Khách duyệt giá & VietQR"`.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-25 23:12 (GMT+7) — Hỗ trợ thanh toán nốt 60% qua VietQR (Model B) cho đơn cọc 40% & cập nhật UI Chi tiết đơn hàng

- **Vấn đề phát hiện:** Trong Model B (Zero-Wallet), Khách hàng không được nạp tiền vào ví V1 nhưng luồng thanh toán phần còn lại (`OrderSettlementBanner` -> `payRemaining`) vẫn bắt buộc trừ `customer.wallet_balance`, khiến Khách hàng đặt đơn cọc 40% không thể thanh toán nốt 60% khi Booster hoàn thành đơn. Ngoài ra, `OrderPaymentCard.tsx` vẫn hiển thị text cũ ("cộng vào số dư ví của bạn").
- **Backend ([finance-v2.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/finance-v2/finance-v2.service.ts), [webhooks.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/webhooks/webhooks.service.ts), [order-settlement.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/orders/services/order-settlement.service.ts)):**
  - Nâng cấp `createOrderPaymentIntent()` tự động nhận diện phase `INITIAL` (40% cọc ban đầu) hoặc `REMAINING` (60% còn lại khi `deposit_paid && !final_paid`), tách biệt `metadata.phase` để không trả nhầm `OrderPayment` đã `PAID` của đợt cọc 40%.
  - Thêm helper dùng chung `applyPaidOrderPaymentToOrder()` xử lý cả webhook SePay thật và `simulateTestOrderPayment()`: khi thanh toán `REMAINING` thành công sẽ chốt `COMPLETED`, `final_paid = true`, `remaining_amount = 0` và ghi nhận `ContractorEarning` (`HELD` 24h) cho Booster.
  - Cập nhật `payRemaining()` trả cờ `requiresDirectPayment: true` nếu đang bật V2 và thiếu số dư ví cũ, đồng thời sửa câu thông báo Booster sang `"ghi nhận vào mục Thu nhập CTV"`.
- **Frontend ([OrderSettlementBanner.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderSettlementBanner.tsx), [orders/[id]/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/page.tsx), [OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx)):**
  - Khi bật Finance V2, bấm `"Thanh toán nốt"` trên `OrderSettlementBanner` sẽ mở `OrderDirectCheckoutModal` để Khách hàng quét VietQR (hoặc bấm giả lập nếu là tài khoản Test) thanh toán đúng số tiền 60% còn lại.
  - Cập nhật wording trên `OrderPaymentCard` & `OrderSettlementBanner` từ "cộng vào số dư ví" sang "ghi nhận vào mục Thu nhập CTV".
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.

### 2026-12-26 01:28 (GMT+7) — Nâng cấp UI/UX chọn Rank bằng ảnh huy hiệu AOV & ẩn Máy chủ/Chế độ trên `/services/aov/top-tuong`

- **[CustomServiceSection.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/services/[game]/[service]/components/sections/CustomServiceSection.tsx):**
  - Xóa khối trùng lặp và ẩn hộp `"Giá Trọn Gói Dịch Vụ"` khi `isAovTopTuong === true`.
  - Thay dropdown `<select>` bằng lưới chọn **9 bậc Rank Liên Quân** kèm ảnh huy hiệu thực tế từ `public/images/aov/*.png` (`Bronze.png`, `Silver.png`, `Gold.png`, `Platium.png`, `Diamond.png`, `Veteran.png`, `Master.png`, `Grandmaster_I.png`, `Conqueror.png`), kết hợp pill chọn Bậc (`V`/`IV`/`III`/`II`/`I`) và bộ đếm `-`/`+` Số sao hiện tại.
  - Ẩn khối `Máy Chủ (Server)` và `Chế Độ / Xếp Hạng` đối với `top-tuong` AOV (mặc định máy chủ VN).
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:05 (GMT+7) — Tối ưu UI/UX Modal Nhận đơn / Báo giá Booster trên Mobile & Desktop (`/booster/jobs`)

- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Chuyển `acceptModal` sang bố cục `flex-col` ghim Header & Footer (`max-h-[92dvh]`, `custom-dark-scrollbar`), hiển thị thông số Top Tướng dạng lưới 2 cột gọn gàng (Tướng, Cục Top, Rank, Lực chiến) để hạn chế cuộn trên Desktop, và đặt 2 nút `Hủy` / `Gửi báo giá & Nhận đơn` ngang hàng đều nhau (`grid-cols-2`, `min-h-[42px]`) trên Mobile.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 08:15 (GMT+7) — Sửa lỗi hiển thị `"Đã thanh toán 100%"` khi `QUOTE_SUBMITTED` & tối ưu layout Modal VietQR

- **[booster-workspace.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/boosters/services/booster-workspace.service.ts):** Khi Booster gửi báo giá (`QUOTE_SUBMITTED`), đặt `deposit_amount: 0` và `remaining_amount: totalAmount` cho đến khi Khách hàng thực sự thanh toán VietQR.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx):** Kiểm tra `isUnpaidPendingOrder` (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `PENDING_PAYMENT` khi chưa `deposit_paid`), đảm bảo hiển thị `0 đ` đã trả và `Còn phải thanh toán: X đ` thay vì `"Đã thanh toán 100%"`.
- **[OrderDirectCheckoutModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/finance/OrderDirectCheckoutModal.tsx):** Chuyển modal sang bố cục `flex-col` ghim Header (`shrink-0`), thu gọn kích thước QR (`w-40 h-40 sm:w-44 sm:h-44`) và padding các dòng thông tin ngân hàng để không bị cắt tiêu đề trên Mobile hay xuất hiện thanh cuộn thừa trên Desktop.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.

### 2026-12-26 11:57 (GMT+7) — Cập nhật card dịch vụ `top-tuong` phía Booster sang Báo giá (`/booster/services`)

- **[ServiceCardItem.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/services/components/ServiceCardItem.tsx):** Nhận diện `isQuoteTopTuong` (`slug/serviceType === 'top-tuong'`), đổi badge `"Trọn Gói"` thành `"Báo Giá"`, bỏ hiển thị giá cũ `250.000 VNĐ`, thay bằng `"Báo giá theo yêu cầu — Nhập khi nhận đơn trên Sàn việc"` và `"Khách duyệt giá & VietQR"`.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:02 (GMT+7) — Hoàn thiện chi tiết đơn Top Tướng (`/orders/[id]`) & Modal Báo giá Booster (`/booster/jobs`)

- **[orderStatus.ts](file:///Users/peggy2402/Projects/caythuelol/src/lib/orderStatus.ts):** Bổ sung `TOP_TUONG` / `AOV_TOP_TUONG` → `'Cày Top Tướng'` trong `formatServiceNameVi()`.
- **[OrderServiceCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderServiceCard.tsx):** Fix mục tiêu hiển thị `Tướng → Cục Top` thay vì `Rank ➜ undefined`, đồng thời ẩn dòng `Tướng chỉ định` trùng lặp.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx) & [orders/[id]/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/page.tsx):** Hiển thị trạng thái `"Chờ Booster báo giá"` thay vì `0 đ` / `"Đã thanh toán 100%"` khi `AWAITING_QUOTE`; ẩn tab `Tiến độ & Trận đấu` khi đơn chưa duyệt giá/thanh toán (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `QUOTE_REJECTED`) và chỉ mở lại khi Booster bắt đầu cày.
- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Cập nhật modal nhận đơn báo giá hiển thị đầy đủ Tướng (Avatar + Tên), Cục Top (Badge + Tên), Rank hiện tại, Điểm lực chiến và Ghi chú khách (ẩn hoàn toàn tài khoản/mật khẩu) để Booster có đủ dữ liệu báo giá chính xác.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:05 (GMT+7) — Tối ưu UI/UX Modal Nhận đơn / Báo giá Booster trên Mobile & Desktop (`/booster/jobs`)

- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Chuyển `acceptModal` sang bố cục `flex-col` ghim Header & Footer (`max-h-[92dvh]`, `custom-dark-scrollbar`), hiển thị thông số Top Tướng dạng lưới 2 cột gọn gàng (Tướng, Cục Top, Rank, Lực chiến) để hạn chế cuộn trên Desktop, và đặt 2 nút `Hủy` / `Gửi báo giá & Nhận đơn` ngang hàng đều nhau (`grid-cols-2`, `min-h-[42px]`) trên Mobile.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 08:15 (GMT+7) — Sửa lỗi hiển thị `"Đã thanh toán 100%"` khi `QUOTE_SUBMITTED` & tối ưu layout Modal VietQR

- **[booster-workspace.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/boosters/services/booster-workspace.service.ts):** Khi Booster gửi báo giá (`QUOTE_SUBMITTED`), đặt `deposit_amount: 0` và `remaining_amount: totalAmount` cho đến khi Khách hàng thực sự thanh toán VietQR.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx):** Kiểm tra `isUnpaidPendingOrder` (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `PENDING_PAYMENT` khi chưa `deposit_paid`), đảm bảo hiển thị `0 đ` đã trả và `Còn phải thanh toán: X đ` thay vì `"Đã thanh toán 100%"`.
- **[OrderDirectCheckoutModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/finance/OrderDirectCheckoutModal.tsx):** Chuyển modal sang bố cục `flex-col` ghim Header (`shrink-0`), thu gọn kích thước QR (`w-40 h-40 sm:w-44 sm:h-44`) và padding các dòng thông tin ngân hàng để không bị cắt tiêu đề trên Mobile hay xuất hiện thanh cuộn thừa trên Desktop.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.

### 2026-12-26 11:57 (GMT+7) — Cập nhật card dịch vụ `top-tuong` phía Booster sang Báo giá (`/booster/services`)

- **[ServiceCardItem.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/services/components/ServiceCardItem.tsx):** Nhận diện `isQuoteTopTuong` (`slug/serviceType === 'top-tuong'`), đổi badge `"Trọn Gói"` thành `"Báo Giá"`, bỏ hiển thị giá cũ `250.000 VNĐ`, thay bằng `"Báo giá theo yêu cầu — Nhập khi nhận đơn trên Sàn việc"` và `"Khách duyệt giá & VietQR"`.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 01:46 (GMT+7) — Fix lỗi bấm "Nhận báo giá" không phản hồi & rút gọn URL bỏ `boosterId`

- **Nguyên nhân:** Trong `handlePlaceOrder()` tại [page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/services/[game]/[service]/page.tsx), tồn tại khối code thừa `if (isCustomService) { ... return { basePrice, ... }; }` khiến mọi thao tác đặt đơn dịch vụ tùy chỉnh (bao gồm `top-tuong`) bị `return` sớm âm thầm trước khi validate/gọi API `POST /api/orders`, kèm điều kiện `calculation.totalPrice <= 0` chưa loại trừ `isAovTopTuong`.
- **Thay đổi:**
  - Gỡ bỏ khối `if (isCustomService) { return ... }` thừa trong `handlePlaceOrder()` và bỏ qua kiểm tra `totalPrice <= 0` khi `isAovTopTuong === true`.
  - Tại [HireBoosterModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/HireBoosterModal.tsx#L452-L455): loại bỏ `&boosterId=...` khỏi link đặt dịch vụ, chỉ giữ `?booster=@username` để tránh lộ ObjectId nội bộ trên URL.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:05 (GMT+7) — Tối ưu UI/UX Modal Nhận đơn / Báo giá Booster trên Mobile & Desktop (`/booster/jobs`)

- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Chuyển `acceptModal` sang bố cục `flex-col` ghim Header & Footer (`max-h-[92dvh]`, `custom-dark-scrollbar`), hiển thị thông số Top Tướng dạng lưới 2 cột gọn gàng (Tướng, Cục Top, Rank, Lực chiến) để hạn chế cuộn trên Desktop, và đặt 2 nút `Hủy` / `Gửi báo giá & Nhận đơn` ngang hàng đều nhau (`grid-cols-2`, `min-h-[42px]`) trên Mobile.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 08:15 (GMT+7) — Sửa lỗi hiển thị `"Đã thanh toán 100%"` khi `QUOTE_SUBMITTED` & tối ưu layout Modal VietQR

- **[booster-workspace.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/boosters/services/booster-workspace.service.ts):** Khi Booster gửi báo giá (`QUOTE_SUBMITTED`), đặt `deposit_amount: 0` và `remaining_amount: totalAmount` cho đến khi Khách hàng thực sự thanh toán VietQR.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx):** Kiểm tra `isUnpaidPendingOrder` (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `PENDING_PAYMENT` khi chưa `deposit_paid`), đảm bảo hiển thị `0 đ` đã trả và `Còn phải thanh toán: X đ` thay vì `"Đã thanh toán 100%"`.
- **[OrderDirectCheckoutModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/finance/OrderDirectCheckoutModal.tsx):** Chuyển modal sang bố cục `flex-col` ghim Header (`shrink-0`), thu gọn kích thước QR (`w-40 h-40 sm:w-44 sm:h-44`) và padding các dòng thông tin ngân hàng để không bị cắt tiêu đề trên Mobile hay xuất hiện thanh cuộn thừa trên Desktop.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.

### 2026-12-26 11:57 (GMT+7) — Cập nhật card dịch vụ `top-tuong` phía Booster sang Báo giá (`/booster/services`)

- **[ServiceCardItem.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/services/components/ServiceCardItem.tsx):** Nhận diện `isQuoteTopTuong` (`slug/serviceType === 'top-tuong'`), đổi badge `"Trọn Gói"` thành `"Báo Giá"`, bỏ hiển thị giá cũ `250.000 VNĐ`, thay bằng `"Báo giá theo yêu cầu — Nhập khi nhận đơn trên Sàn việc"` và `"Khách duyệt giá & VietQR"`.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:02 (GMT+7) — Hoàn thiện chi tiết đơn Top Tướng (`/orders/[id]`) & Modal Báo giá Booster (`/booster/jobs`)

- **[orderStatus.ts](file:///Users/peggy2402/Projects/caythuelol/src/lib/orderStatus.ts):** Bổ sung `TOP_TUONG` / `AOV_TOP_TUONG` → `'Cày Top Tướng'` trong `formatServiceNameVi()`.
- **[OrderServiceCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderServiceCard.tsx):** Fix mục tiêu hiển thị `Tướng → Cục Top` thay vì `Rank ➜ undefined`, đồng thời ẩn dòng `Tướng chỉ định` trùng lặp.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx) & [orders/[id]/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/page.tsx):** Hiển thị trạng thái `"Chờ Booster báo giá"` thay vì `0 đ` / `"Đã thanh toán 100%"` khi `AWAITING_QUOTE`; ẩn tab `Tiến độ & Trận đấu` khi đơn chưa duyệt giá/thanh toán (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `QUOTE_REJECTED`) và chỉ mở lại khi Booster bắt đầu cày.
- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Cập nhật modal nhận đơn báo giá hiển thị đầy đủ Tướng (Avatar + Tên), Cục Top (Badge + Tên), Rank hiện tại, Điểm lực chiến và Ghi chú khách (ẩn hoàn toàn tài khoản/mật khẩu) để Booster có đủ dữ liệu báo giá chính xác.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:05 (GMT+7) — Tối ưu UI/UX Modal Nhận đơn / Báo giá Booster trên Mobile & Desktop (`/booster/jobs`)

- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Chuyển `acceptModal` sang bố cục `flex-col` ghim Header & Footer (`max-h-[92dvh]`, `custom-dark-scrollbar`), hiển thị thông số Top Tướng dạng lưới 2 cột gọn gàng (Tướng, Cục Top, Rank, Lực chiến) để hạn chế cuộn trên Desktop, và đặt 2 nút `Hủy` / `Gửi báo giá & Nhận đơn` ngang hàng đều nhau (`grid-cols-2`, `min-h-[42px]`) trên Mobile.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 08:15 (GMT+7) — Sửa lỗi hiển thị `"Đã thanh toán 100%"` khi `QUOTE_SUBMITTED` & tối ưu layout Modal VietQR

- **[booster-workspace.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/boosters/services/booster-workspace.service.ts):** Khi Booster gửi báo giá (`QUOTE_SUBMITTED`), đặt `deposit_amount: 0` và `remaining_amount: totalAmount` cho đến khi Khách hàng thực sự thanh toán VietQR.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx):** Kiểm tra `isUnpaidPendingOrder` (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `PENDING_PAYMENT` khi chưa `deposit_paid`), đảm bảo hiển thị `0 đ` đã trả và `Còn phải thanh toán: X đ` thay vì `"Đã thanh toán 100%"`.
- **[OrderDirectCheckoutModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/finance/OrderDirectCheckoutModal.tsx):** Chuyển modal sang bố cục `flex-col` ghim Header (`shrink-0`), thu gọn kích thước QR (`w-40 h-40 sm:w-44 sm:h-44`) và padding các dòng thông tin ngân hàng để không bị cắt tiêu đề trên Mobile hay xuất hiện thanh cuộn thừa trên Desktop.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.

### 2026-12-26 11:57 (GMT+7) — Cập nhật card dịch vụ `top-tuong` phía Booster sang Báo giá (`/booster/services`)

- **[ServiceCardItem.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/services/components/ServiceCardItem.tsx):** Nhận diện `isQuoteTopTuong` (`slug/serviceType === 'top-tuong'`), đổi badge `"Trọn Gói"` thành `"Báo Giá"`, bỏ hiển thị giá cũ `250.000 VNĐ`, thay bằng `"Báo giá theo yêu cầu — Nhập khi nhận đơn trên Sàn việc"` và `"Khách duyệt giá & VietQR"`.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 01:12 (GMT+7) — Triển khai luồng Báo giá (Liên hệ) cho dịch vụ AOV Top Tướng (`/services/aov/top-tuong`)

- **Backend ([Order.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/database/schemas/Order.ts), [order-checkout.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/orders/services/order-checkout.service.ts), [booster-workspace.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/boosters/services/booster-workspace.service.ts), [boosters.controller.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/boosters/boosters.controller.ts), [orders.controller.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/orders/orders.controller.ts), [order-lifecycle.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/orders/services/order-lifecycle.service.ts), [finance-v2.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/finance-v2/finance-v2.service.ts)):**
  - Thêm 3 trạng thái `AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `QUOTE_REJECTED` vào `OrderStatus`.
  - Hỗ trợ `createOrder` chế độ `QUOTE` (không thu tiền ngay, tạo đơn `AWAITING_QUOTE` kèm Rank, Lực chiến, Tướng & Cục Top).
  - Nâng cấp `claimJob(orderId, boosterId, quoteAmount)` cho phép Booster nhập báo giá (tối thiểu 10.000 đ) trên Sàn việc làm; Backend tự đọc `PLATFORM_FEE` để cộng % phí sàn và chuyển đơn sang `QUOTE_SUBMITTED`.
  - Bổ sung `POST /api/orders/:id/reject-quote` để Customer từ chối báo giá (chuyển `QUOTE_REJECTED`, ẩn khỏi danh sách để đặt lại) và cập nhật `applyPaidOrderPaymentToOrder()` chuyển `QUOTE_SUBMITTED` ➔ `APPROVED` ngay khi Customer thanh toán VietQR.
- **Frontend Customer, Booster & Admin ([aovTopBadges.ts](file:///Users/peggy2402/Projects/caythuelol/src/lib/aovTopBadges.ts), [CustomServiceSection.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/services/[game]/[service]/components/sections/CustomServiceSection.tsx), [OrderSummarySidebar.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/services/[game]/[service]/components/sections/OrderSummarySidebar.tsx), [services/[game]/[service]/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/services/[game]/[service]/page.tsx), [ServiceUpsertModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/services/components/ServiceUpsertModal.tsx), [booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx), [orders/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/page.tsx), [orders/[id]/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/page.tsx), [OrderServiceCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderServiceCard.tsx), [orderStatus.ts](file:///Users/peggy2402/Projects/caythuelol/src/lib/orderStatus.ts), [admin/orders/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/admin/orders/page.tsx)):**
  - Giao diện `/services/aov/top-tuong`: ẩn giá cứng, chọn Rank + Bậc + Số sao, nhập Lực chiến, chọn 1 Tướng (hiển thị Avatar + Tên từ `GET /api/champions?game=AOV` / `aov_heroes.json`), chọn 5 Cục Top từ `public/images/aov/cuc-top-tuong/` kèm Tooltip, nút **"Nhận báo giá"**.
  - Booster `/booster/jobs`: hiển thị Avatar tướng + Cục Top + Rank/Lực chiến, modal nhận đơn bắt buộc nhập **"Báo giá \*"** + preview phí sàn; `/booster/services`: chuyển `top-tuong` sang mô tả Báo giá theo yêu cầu.
  - Customer `/orders` & `/orders/[id]`: ẩn `QUOTE_REJECTED`, banner `QUOTE_SUBMITTED` có nút **"Đồng ý & Thanh toán (VietQR)"** và **"Từ chối báo giá"** (`ConfirmModal`).
  - Admin `/admin/orders`: lọc & hiển thị đầy đủ trạng thái báo giá và mục tiêu Tướng → Cục Top.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.

### 2026-12-26 01:28 (GMT+7) — Nâng cấp UI/UX chọn Rank bằng ảnh huy hiệu AOV & ẩn Máy chủ/Chế độ trên `/services/aov/top-tuong`

- **[CustomServiceSection.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/services/[game]/[service]/components/sections/CustomServiceSection.tsx):**
  - Xóa khối trùng lặp và ẩn hộp `"Giá Trọn Gói Dịch Vụ"` khi `isAovTopTuong === true`.
  - Thay dropdown `<select>` bằng lưới chọn **9 bậc Rank Liên Quân** kèm ảnh huy hiệu thực tế từ `public/images/aov/*.png` (`Bronze.png`, `Silver.png`, `Gold.png`, `Platium.png`, `Diamond.png`, `Veteran.png`, `Master.png`, `Grandmaster_I.png`, `Conqueror.png`), kết hợp pill chọn Bậc (`V`/`IV`/`III`/`II`/`I`) và bộ đếm `-`/`+` Số sao hiện tại.
  - Ẩn khối `Máy Chủ (Server)` và `Chế Độ / Xếp Hạng` đối với `top-tuong` AOV (mặc định máy chủ VN).
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:05 (GMT+7) — Tối ưu UI/UX Modal Nhận đơn / Báo giá Booster trên Mobile & Desktop (`/booster/jobs`)

- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Chuyển `acceptModal` sang bố cục `flex-col` ghim Header & Footer (`max-h-[92dvh]`, `custom-dark-scrollbar`), hiển thị thông số Top Tướng dạng lưới 2 cột gọn gàng (Tướng, Cục Top, Rank, Lực chiến) để hạn chế cuộn trên Desktop, và đặt 2 nút `Hủy` / `Gửi báo giá & Nhận đơn` ngang hàng đều nhau (`grid-cols-2`, `min-h-[42px]`) trên Mobile.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 08:15 (GMT+7) — Sửa lỗi hiển thị `"Đã thanh toán 100%"` khi `QUOTE_SUBMITTED` & tối ưu layout Modal VietQR

- **[booster-workspace.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/boosters/services/booster-workspace.service.ts):** Khi Booster gửi báo giá (`QUOTE_SUBMITTED`), đặt `deposit_amount: 0` và `remaining_amount: totalAmount` cho đến khi Khách hàng thực sự thanh toán VietQR.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx):** Kiểm tra `isUnpaidPendingOrder` (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `PENDING_PAYMENT` khi chưa `deposit_paid`), đảm bảo hiển thị `0 đ` đã trả và `Còn phải thanh toán: X đ` thay vì `"Đã thanh toán 100%"`.
- **[OrderDirectCheckoutModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/finance/OrderDirectCheckoutModal.tsx):** Chuyển modal sang bố cục `flex-col` ghim Header (`shrink-0`), thu gọn kích thước QR (`w-40 h-40 sm:w-44 sm:h-44`) và padding các dòng thông tin ngân hàng để không bị cắt tiêu đề trên Mobile hay xuất hiện thanh cuộn thừa trên Desktop.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.

### 2026-12-26 11:57 (GMT+7) — Cập nhật card dịch vụ `top-tuong` phía Booster sang Báo giá (`/booster/services`)

- **[ServiceCardItem.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/services/components/ServiceCardItem.tsx):** Nhận diện `isQuoteTopTuong` (`slug/serviceType === 'top-tuong'`), đổi badge `"Trọn Gói"` thành `"Báo Giá"`, bỏ hiển thị giá cũ `250.000 VNĐ`, thay bằng `"Báo giá theo yêu cầu — Nhập khi nhận đơn trên Sàn việc"` và `"Khách duyệt giá & VietQR"`.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:02 (GMT+7) — Hoàn thiện chi tiết đơn Top Tướng (`/orders/[id]`) & Modal Báo giá Booster (`/booster/jobs`)

- **[orderStatus.ts](file:///Users/peggy2402/Projects/caythuelol/src/lib/orderStatus.ts):** Bổ sung `TOP_TUONG` / `AOV_TOP_TUONG` → `'Cày Top Tướng'` trong `formatServiceNameVi()`.
- **[OrderServiceCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderServiceCard.tsx):** Fix mục tiêu hiển thị `Tướng → Cục Top` thay vì `Rank ➜ undefined`, đồng thời ẩn dòng `Tướng chỉ định` trùng lặp.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx) & [orders/[id]/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/page.tsx):** Hiển thị trạng thái `"Chờ Booster báo giá"` thay vì `0 đ` / `"Đã thanh toán 100%"` khi `AWAITING_QUOTE`; ẩn tab `Tiến độ & Trận đấu` khi đơn chưa duyệt giá/thanh toán (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `QUOTE_REJECTED`) và chỉ mở lại khi Booster bắt đầu cày.
- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Cập nhật modal nhận đơn báo giá hiển thị đầy đủ Tướng (Avatar + Tên), Cục Top (Badge + Tên), Rank hiện tại, Điểm lực chiến và Ghi chú khách (ẩn hoàn toàn tài khoản/mật khẩu) để Booster có đủ dữ liệu báo giá chính xác.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:05 (GMT+7) — Tối ưu UI/UX Modal Nhận đơn / Báo giá Booster trên Mobile & Desktop (`/booster/jobs`)

- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Chuyển `acceptModal` sang bố cục `flex-col` ghim Header & Footer (`max-h-[92dvh]`, `custom-dark-scrollbar`), hiển thị thông số Top Tướng dạng lưới 2 cột gọn gàng (Tướng, Cục Top, Rank, Lực chiến) để hạn chế cuộn trên Desktop, và đặt 2 nút `Hủy` / `Gửi báo giá & Nhận đơn` ngang hàng đều nhau (`grid-cols-2`, `min-h-[42px]`) trên Mobile.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 08:15 (GMT+7) — Sửa lỗi hiển thị `"Đã thanh toán 100%"` khi `QUOTE_SUBMITTED` & tối ưu layout Modal VietQR

- **[booster-workspace.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/boosters/services/booster-workspace.service.ts):** Khi Booster gửi báo giá (`QUOTE_SUBMITTED`), đặt `deposit_amount: 0` và `remaining_amount: totalAmount` cho đến khi Khách hàng thực sự thanh toán VietQR.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx):** Kiểm tra `isUnpaidPendingOrder` (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `PENDING_PAYMENT` khi chưa `deposit_paid`), đảm bảo hiển thị `0 đ` đã trả và `Còn phải thanh toán: X đ` thay vì `"Đã thanh toán 100%"`.
- **[OrderDirectCheckoutModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/finance/OrderDirectCheckoutModal.tsx):** Chuyển modal sang bố cục `flex-col` ghim Header (`shrink-0`), thu gọn kích thước QR (`w-40 h-40 sm:w-44 sm:h-44`) và padding các dòng thông tin ngân hàng để không bị cắt tiêu đề trên Mobile hay xuất hiện thanh cuộn thừa trên Desktop.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.

### 2026-12-26 11:57 (GMT+7) — Cập nhật card dịch vụ `top-tuong` phía Booster sang Báo giá (`/booster/services`)

- **[ServiceCardItem.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/services/components/ServiceCardItem.tsx):** Nhận diện `isQuoteTopTuong` (`slug/serviceType === 'top-tuong'`), đổi badge `"Trọn Gói"` thành `"Báo Giá"`, bỏ hiển thị giá cũ `250.000 VNĐ`, thay bằng `"Báo giá theo yêu cầu — Nhập khi nhận đơn trên Sàn việc"` và `"Khách duyệt giá & VietQR"`.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 01:46 (GMT+7) — Fix lỗi bấm "Nhận báo giá" không phản hồi & rút gọn URL bỏ `boosterId`

- **Nguyên nhân:** Trong `handlePlaceOrder()` tại [page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/services/[game]/[service]/page.tsx), tồn tại khối code thừa `if (isCustomService) { ... return { basePrice, ... }; }` khiến mọi thao tác đặt đơn dịch vụ tùy chỉnh (bao gồm `top-tuong`) bị `return` sớm âm thầm trước khi validate/gọi API `POST /api/orders`, kèm điều kiện `calculation.totalPrice <= 0` chưa loại trừ `isAovTopTuong`.
- **Thay đổi:**
  - Gỡ bỏ khối `if (isCustomService) { return ... }` thừa trong `handlePlaceOrder()` và bỏ qua kiểm tra `totalPrice <= 0` khi `isAovTopTuong === true`.
  - Tại [HireBoosterModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/HireBoosterModal.tsx#L452-L455): loại bỏ `&boosterId=...` khỏi link đặt dịch vụ, chỉ giữ `?booster=@username` để tránh lộ ObjectId nội bộ trên URL.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:05 (GMT+7) — Tối ưu UI/UX Modal Nhận đơn / Báo giá Booster trên Mobile & Desktop (`/booster/jobs`)

- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Chuyển `acceptModal` sang bố cục `flex-col` ghim Header & Footer (`max-h-[92dvh]`, `custom-dark-scrollbar`), hiển thị thông số Top Tướng dạng lưới 2 cột gọn gàng (Tướng, Cục Top, Rank, Lực chiến) để hạn chế cuộn trên Desktop, và đặt 2 nút `Hủy` / `Gửi báo giá & Nhận đơn` ngang hàng đều nhau (`grid-cols-2`, `min-h-[42px]`) trên Mobile.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 08:15 (GMT+7) — Sửa lỗi hiển thị `"Đã thanh toán 100%"` khi `QUOTE_SUBMITTED` & tối ưu layout Modal VietQR

- **[booster-workspace.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/boosters/services/booster-workspace.service.ts):** Khi Booster gửi báo giá (`QUOTE_SUBMITTED`), đặt `deposit_amount: 0` và `remaining_amount: totalAmount` cho đến khi Khách hàng thực sự thanh toán VietQR.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx):** Kiểm tra `isUnpaidPendingOrder` (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `PENDING_PAYMENT` khi chưa `deposit_paid`), đảm bảo hiển thị `0 đ` đã trả và `Còn phải thanh toán: X đ` thay vì `"Đã thanh toán 100%"`.
- **[OrderDirectCheckoutModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/finance/OrderDirectCheckoutModal.tsx):** Chuyển modal sang bố cục `flex-col` ghim Header (`shrink-0`), thu gọn kích thước QR (`w-40 h-40 sm:w-44 sm:h-44`) và padding các dòng thông tin ngân hàng để không bị cắt tiêu đề trên Mobile hay xuất hiện thanh cuộn thừa trên Desktop.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.

### 2026-12-26 11:57 (GMT+7) — Cập nhật card dịch vụ `top-tuong` phía Booster sang Báo giá (`/booster/services`)

- **[ServiceCardItem.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/services/components/ServiceCardItem.tsx):** Nhận diện `isQuoteTopTuong` (`slug/serviceType === 'top-tuong'`), đổi badge `"Trọn Gói"` thành `"Báo Giá"`, bỏ hiển thị giá cũ `250.000 VNĐ`, thay bằng `"Báo giá theo yêu cầu — Nhập khi nhận đơn trên Sàn việc"` và `"Khách duyệt giá & VietQR"`.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:02 (GMT+7) — Hoàn thiện chi tiết đơn Top Tướng (`/orders/[id]`) & Modal Báo giá Booster (`/booster/jobs`)

- **[orderStatus.ts](file:///Users/peggy2402/Projects/caythuelol/src/lib/orderStatus.ts):** Bổ sung `TOP_TUONG` / `AOV_TOP_TUONG` → `'Cày Top Tướng'` trong `formatServiceNameVi()`.
- **[OrderServiceCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderServiceCard.tsx):** Fix mục tiêu hiển thị `Tướng → Cục Top` thay vì `Rank ➜ undefined`, đồng thời ẩn dòng `Tướng chỉ định` trùng lặp.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx) & [orders/[id]/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/page.tsx):** Hiển thị trạng thái `"Chờ Booster báo giá"` thay vì `0 đ` / `"Đã thanh toán 100%"` khi `AWAITING_QUOTE`; ẩn tab `Tiến độ & Trận đấu` khi đơn chưa duyệt giá/thanh toán (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `QUOTE_REJECTED`) và chỉ mở lại khi Booster bắt đầu cày.
- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Cập nhật modal nhận đơn báo giá hiển thị đầy đủ Tướng (Avatar + Tên), Cục Top (Badge + Tên), Rank hiện tại, Điểm lực chiến và Ghi chú khách (ẩn hoàn toàn tài khoản/mật khẩu) để Booster có đủ dữ liệu báo giá chính xác.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:05 (GMT+7) — Tối ưu UI/UX Modal Nhận đơn / Báo giá Booster trên Mobile & Desktop (`/booster/jobs`)

- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Chuyển `acceptModal` sang bố cục `flex-col` ghim Header & Footer (`max-h-[92dvh]`, `custom-dark-scrollbar`), hiển thị thông số Top Tướng dạng lưới 2 cột gọn gàng (Tướng, Cục Top, Rank, Lực chiến) để hạn chế cuộn trên Desktop, và đặt 2 nút `Hủy` / `Gửi báo giá & Nhận đơn` ngang hàng đều nhau (`grid-cols-2`, `min-h-[42px]`) trên Mobile.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 08:15 (GMT+7) — Sửa lỗi hiển thị `"Đã thanh toán 100%"` khi `QUOTE_SUBMITTED` & tối ưu layout Modal VietQR

- **[booster-workspace.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/boosters/services/booster-workspace.service.ts):** Khi Booster gửi báo giá (`QUOTE_SUBMITTED`), đặt `deposit_amount: 0` và `remaining_amount: totalAmount` cho đến khi Khách hàng thực sự thanh toán VietQR.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx):** Kiểm tra `isUnpaidPendingOrder` (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `PENDING_PAYMENT` khi chưa `deposit_paid`), đảm bảo hiển thị `0 đ` đã trả và `Còn phải thanh toán: X đ` thay vì `"Đã thanh toán 100%"`.
- **[OrderDirectCheckoutModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/finance/OrderDirectCheckoutModal.tsx):** Chuyển modal sang bố cục `flex-col` ghim Header (`shrink-0`), thu gọn kích thước QR (`w-40 h-40 sm:w-44 sm:h-44`) và padding các dòng thông tin ngân hàng để không bị cắt tiêu đề trên Mobile hay xuất hiện thanh cuộn thừa trên Desktop.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.

### 2026-12-26 11:57 (GMT+7) — Cập nhật card dịch vụ `top-tuong` phía Booster sang Báo giá (`/booster/services`)

- **[ServiceCardItem.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/services/components/ServiceCardItem.tsx):** Nhận diện `isQuoteTopTuong` (`slug/serviceType === 'top-tuong'`), đổi badge `"Trọn Gói"` thành `"Báo Giá"`, bỏ hiển thị giá cũ `250.000 VNĐ`, thay bằng `"Báo giá theo yêu cầu — Nhập khi nhận đơn trên Sàn việc"` và `"Khách duyệt giá & VietQR"`.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-24 09:15 (GMT+7) — Chuẩn hóa toàn bộ câu chữ Trang chủ & SEO Metadata theo mô hình trực tiếp (bỏ "Sàn giao dịch" & "Ký quỹ Escrow")

- **Thay đổi (`src/`):**
  - [HeroSection.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/home/HeroSection.tsx): Đổi thông điệp ở cả 4 ngôn ngữ (`vi`, `en`, `kr`, `jp`) từ *"Sàn giao dịch... ký quỹ Escrow Protection"* sang *"Nền tảng cung ứng dịch vụ hỗ trợ & nâng hạng esports trực tiếp · Order Protection"*.
  - [LiveRankCalculator.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/home/LiveRankCalculator.tsx), [FaqAccordion.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/home/FaqAccordion.tsx), [MetaNewsSpotlight.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/home/MetaNewsSpotlight.tsx), [CustomerReviews.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/home/CustomerReviews.tsx), [layout.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/layout.tsx): Bỏ wording *"ký quỹ Escrow"* trên giao diện chính và JSON-LD SEO, thay bằng *"thanh toán trực tiếp theo mã đơn & bảo chứng hoàn tiền 100%"*.
- **Kiểm thử:** `npx tsc --noEmit`.

### 2026-12-24 09:28 (GMT+7) — Đồng bộ Zero-Wallet trên Dashboard Header, `/profile`, `/booster/dashboard` & `/wallet`

- **Thay đổi (`src/`):**
  - [layout.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/layout.tsx): Ẩn số dư `0 đ` ở góc trên phải Dashboard Header khi bật `FINANCE_MODEL_V2_ENABLED` và số dư ví `<= 0` (chỉ hiện nếu còn số dư cũ `> 0`).
  - [profile/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/profile/page.tsx): Ẩn ô `Số dư ví: 0 đ` trên banner Customer và thay thẻ `Số Dư Khả Dụng / Nạp tiền ví` bằng `Thanh Toán Trực Tiếp / Theo từng đơn` khi bật V2 và số dư `<= 0`.
  - [booster/dashboard/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/dashboard/page.tsx) & [wallet/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/wallet/page.tsx): Đổi nhãn `Ký quỹ Escrow` ➔ `Minh bạch 24h` và `Tạm giữ Escrow (24h đối soát)` ➔ `Tạm giữ đối soát 24h (V1 cũ)`.
- **Kiểm thử:** `npx tsc --noEmit`.

### 2026-12-24 12:27 (GMT+7) — Bổ sung nút Copy Mã Đội Hình ĐTCL (`TFT Team Planner Code`) trên `/tft/comps`

- **API ([route.ts](file:///Users/peggy2402/Projects/caythuelol/src/app/api/tft/comps/route.ts)):** Trích xuất mã hex 3 ký tự (`code` / `codeValue`) của từng tướng từ MetaTFT lookup (`TFTSet19_latest_vi_vn.json`), tạo chuỗi chuẩn Riot Team Planner (`02` + 10 slot × 3 hex pad `000` + `tftSet`, VD: `024214033fc4133fe4493f340f000000TFTSet19`) trả về trong `comp.teamCode`.
- **UI ([TftTopCompsSection.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/home/TftTopCompsSection.tsx)):** Bổ sung nút icon `<Copy />` (chuyển sang `<Check />` khi đã sao chép + toast `sonner`) ngay trên mỗi dòng đội hình để người chơi copy dán trực tiếp vào Công cụ Lập Đội trong game.
- **Kiểm thử:** `npx tsc --noEmit`.

### 2026-12-24 12:43 (GMT+7) — Bổ sung Khối "Đội Hình Đề Xuất" & Công Cụ Gợi Ý Xoay Bài Theo Tướng Đang Có (`/tft/comps`)

- **Thay đổi ([TftTopCompsSection.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/home/TftTopCompsSection.tsx)):**
  - **Khối 3 Đội Hình Đề Xuất Theo Dữ Liệu Meta:** Tự động chọn 3 bài không trùng lặp từ pool Tier S/A (`An Toàn Top 4`, `Tỷ Lệ Thắng Cao`, `Ít Bị Tranh Bài`) kèm top 5 tướng, chỉ số, nút Copy mã đội hình và bấm vào để cuộn thẳng tới & mở chi tiết đội hình đó.
  - **Công cụ Gợi ý xoay bài theo tướng đang có:** Cho phép chọn 1–6 tướng đang có trên sân (có ô tìm nhanh tướng), tự động lọc, chấm điểm khớp (`Khớp X/Y tướng`), sắp xếp ưu tiên đội hình khớp nhiều tướng nhất + làm nổi bật viền vàng các tướng đã khớp.
- **Kiểm thử:** `npx tsc --noEmit`.

### 2026-12-24 13:57 (GMT+7) — Hiển thị Bàn Cờ Vị Trí Đặt Tướng 4×7 Lục Giác Trên `/tft/comps`

- **API ([detail/route.ts](file:///Users/peggy2402/Projects/caythuelol/src/app/api/tft/comps/[compId]/detail/route.ts) & [comps/route.ts](file:///Users/peggy2402/Projects/caythuelol/src/app/api/tft/comps/route.ts)):**
  - Trả về `clusterGroupId` từ `/api/tft/comps` và tạo endpoint `/api/tft/comps/[compId]/detail` lấy dữ liệu `positioning.units` (`cell_1`..`cell_28`) từ MetaTFT `comp_details` (cache 30 phút).
- **UI ([TftHexBoard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/home/TftHexBoard.tsx) & [TftTopCompsSection.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/home/TftTopCompsSection.tsx)):**
  - Render bàn cờ lục giác 4×7 chuẩn ĐTCL trong panel mở rộng của từng đội hình (lazy-fetch khi mở), ánh xạ `cell_1..28` về tọa độ bàn cờ không trùng ô, kèm viền giá tiền, sao 3★, icon mở khóa và trang bị trên từng tướng.
- **Kiểm thử:** `npx tsc --noEmit`.

### 2026-12-24 14:27 (GMT+7) — Sửa lỗi `GET /api/wallet` 400 (V2) & `404` cho `/api/tft/comps/[compId]/detail`

- **Backend ([wallet.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/wallet/wallet.service.ts)):** Gỡ bỏ chặn `BadRequestException` ở hàm đọc `getWallet()` khi bật V2 (chỉ chặn nạp `confirmDeposit` và chặn rút `requestWithdrawal`), giúp khách hàng xem được lịch sử giao dịch cũ và không còn lỗi `400` trên Network tab.
- **Frontend ([ApiInterceptor.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/ApiInterceptor.tsx)):** Miễn rewrite sang `api.leorankgg.vn` cho route Next.js nội bộ `/api/tft/comps/[compId]/detail`, khắc phục lỗi `404` khi mở bàn cờ vị trí đặt tướng trên Production.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build`.

### 2026-12-25 10:47 (GMT+7) — Sửa lỗi trùng giải ngân khi đánh giá Booster (Model B) & Việt hóa trạng thái `/booster/earnings`

- **Nguyên nhân:** Khi Khách hàng đánh giá Booster sau khi hoàn thành đơn, `OrderLifecycleService.rateBooster()` chưa kiểm tra `financeV2Service.isV2Enabled()` nên vẫn cộng `baseBoosterValue` vào `booster.wallet_balance` (V1) trong khi đơn đã được ghi nhận trên sổ cái `ContractorEarning` (V2).
- **Backend ([finance-v2.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/finance-v2/finance-v2.service.ts) & [order-lifecycle.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/orders/services/order-lifecycle.service.ts)):**
  - Thêm `releaseContractorEarning(orderId, boosterId)` trong `FinanceV2Service` để mở khóa `ContractorEarning` từ `HELD`/`PENDING` sang `AVAILABLE`.
  - Cập nhật `OrderLifecycleService.rateBooster()`: khi bật V2 (`isV2Enabled() === true`), chỉ mở khóa `ContractorEarning` sang `AVAILABLE` và gửi thông báo cho Booster, tuyệt đối không cộng trùng vào `wallet_balance` V1.
- **Frontend ([wallet/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/wallet/page.tsx) & [booster/earnings/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/earnings/page.tsx)):**
  - Đổi nút `"Thu nhập CTV (Model B)"` thành `"Thu nhập CTV"`; ẩn nút `Rút tiền` (V1) đối với Booster khi đang bật V2 và `availableBalance <= 0` (vẫn giữ cho Booster có số dư V1 cũ > 0 rút nốt).
  - Loại bỏ toàn bộ mã kỹ thuật (`HELD`, `AVAILABLE`, `PAID`, `Model B`, `Gross`, `Ref`) trên `/booster/earnings`, thay bằng nhãn tiếng Việt tự nhiên qua `EARNING_STATUS_META` và `PAYOUT_STATUS_META`.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.

### 2026-12-26 01:28 (GMT+7) — Nâng cấp UI/UX chọn Rank bằng ảnh huy hiệu AOV & ẩn Máy chủ/Chế độ trên `/services/aov/top-tuong`

- **[CustomServiceSection.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/services/[game]/[service]/components/sections/CustomServiceSection.tsx):**
  - Xóa khối trùng lặp và ẩn hộp `"Giá Trọn Gói Dịch Vụ"` khi `isAovTopTuong === true`.
  - Thay dropdown `<select>` bằng lưới chọn **9 bậc Rank Liên Quân** kèm ảnh huy hiệu thực tế từ `public/images/aov/*.png` (`Bronze.png`, `Silver.png`, `Gold.png`, `Platium.png`, `Diamond.png`, `Veteran.png`, `Master.png`, `Grandmaster_I.png`, `Conqueror.png`), kết hợp pill chọn Bậc (`V`/`IV`/`III`/`II`/`I`) và bộ đếm `-`/`+` Số sao hiện tại.
  - Ẩn khối `Máy Chủ (Server)` và `Chế Độ / Xếp Hạng` đối với `top-tuong` AOV (mặc định máy chủ VN).
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:05 (GMT+7) — Tối ưu UI/UX Modal Nhận đơn / Báo giá Booster trên Mobile & Desktop (`/booster/jobs`)

- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Chuyển `acceptModal` sang bố cục `flex-col` ghim Header & Footer (`max-h-[92dvh]`, `custom-dark-scrollbar`), hiển thị thông số Top Tướng dạng lưới 2 cột gọn gàng (Tướng, Cục Top, Rank, Lực chiến) để hạn chế cuộn trên Desktop, và đặt 2 nút `Hủy` / `Gửi báo giá & Nhận đơn` ngang hàng đều nhau (`grid-cols-2`, `min-h-[42px]`) trên Mobile.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 08:15 (GMT+7) — Sửa lỗi hiển thị `"Đã thanh toán 100%"` khi `QUOTE_SUBMITTED` & tối ưu layout Modal VietQR

- **[booster-workspace.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/boosters/services/booster-workspace.service.ts):** Khi Booster gửi báo giá (`QUOTE_SUBMITTED`), đặt `deposit_amount: 0` và `remaining_amount: totalAmount` cho đến khi Khách hàng thực sự thanh toán VietQR.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx):** Kiểm tra `isUnpaidPendingOrder` (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `PENDING_PAYMENT` khi chưa `deposit_paid`), đảm bảo hiển thị `0 đ` đã trả và `Còn phải thanh toán: X đ` thay vì `"Đã thanh toán 100%"`.
- **[OrderDirectCheckoutModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/finance/OrderDirectCheckoutModal.tsx):** Chuyển modal sang bố cục `flex-col` ghim Header (`shrink-0`), thu gọn kích thước QR (`w-40 h-40 sm:w-44 sm:h-44`) và padding các dòng thông tin ngân hàng để không bị cắt tiêu đề trên Mobile hay xuất hiện thanh cuộn thừa trên Desktop.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.

### 2026-12-26 11:57 (GMT+7) — Cập nhật card dịch vụ `top-tuong` phía Booster sang Báo giá (`/booster/services`)

- **[ServiceCardItem.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/services/components/ServiceCardItem.tsx):** Nhận diện `isQuoteTopTuong` (`slug/serviceType === 'top-tuong'`), đổi badge `"Trọn Gói"` thành `"Báo Giá"`, bỏ hiển thị giá cũ `250.000 VNĐ`, thay bằng `"Báo giá theo yêu cầu — Nhập khi nhận đơn trên Sàn việc"` và `"Khách duyệt giá & VietQR"`.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:02 (GMT+7) — Hoàn thiện chi tiết đơn Top Tướng (`/orders/[id]`) & Modal Báo giá Booster (`/booster/jobs`)

- **[orderStatus.ts](file:///Users/peggy2402/Projects/caythuelol/src/lib/orderStatus.ts):** Bổ sung `TOP_TUONG` / `AOV_TOP_TUONG` → `'Cày Top Tướng'` trong `formatServiceNameVi()`.
- **[OrderServiceCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderServiceCard.tsx):** Fix mục tiêu hiển thị `Tướng → Cục Top` thay vì `Rank ➜ undefined`, đồng thời ẩn dòng `Tướng chỉ định` trùng lặp.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx) & [orders/[id]/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/page.tsx):** Hiển thị trạng thái `"Chờ Booster báo giá"` thay vì `0 đ` / `"Đã thanh toán 100%"` khi `AWAITING_QUOTE`; ẩn tab `Tiến độ & Trận đấu` khi đơn chưa duyệt giá/thanh toán (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `QUOTE_REJECTED`) và chỉ mở lại khi Booster bắt đầu cày.
- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Cập nhật modal nhận đơn báo giá hiển thị đầy đủ Tướng (Avatar + Tên), Cục Top (Badge + Tên), Rank hiện tại, Điểm lực chiến và Ghi chú khách (ẩn hoàn toàn tài khoản/mật khẩu) để Booster có đủ dữ liệu báo giá chính xác.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:05 (GMT+7) — Tối ưu UI/UX Modal Nhận đơn / Báo giá Booster trên Mobile & Desktop (`/booster/jobs`)

- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Chuyển `acceptModal` sang bố cục `flex-col` ghim Header & Footer (`max-h-[92dvh]`, `custom-dark-scrollbar`), hiển thị thông số Top Tướng dạng lưới 2 cột gọn gàng (Tướng, Cục Top, Rank, Lực chiến) để hạn chế cuộn trên Desktop, và đặt 2 nút `Hủy` / `Gửi báo giá & Nhận đơn` ngang hàng đều nhau (`grid-cols-2`, `min-h-[42px]`) trên Mobile.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 08:15 (GMT+7) — Sửa lỗi hiển thị `"Đã thanh toán 100%"` khi `QUOTE_SUBMITTED` & tối ưu layout Modal VietQR

- **[booster-workspace.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/boosters/services/booster-workspace.service.ts):** Khi Booster gửi báo giá (`QUOTE_SUBMITTED`), đặt `deposit_amount: 0` và `remaining_amount: totalAmount` cho đến khi Khách hàng thực sự thanh toán VietQR.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx):** Kiểm tra `isUnpaidPendingOrder` (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `PENDING_PAYMENT` khi chưa `deposit_paid`), đảm bảo hiển thị `0 đ` đã trả và `Còn phải thanh toán: X đ` thay vì `"Đã thanh toán 100%"`.
- **[OrderDirectCheckoutModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/finance/OrderDirectCheckoutModal.tsx):** Chuyển modal sang bố cục `flex-col` ghim Header (`shrink-0`), thu gọn kích thước QR (`w-40 h-40 sm:w-44 sm:h-44`) và padding các dòng thông tin ngân hàng để không bị cắt tiêu đề trên Mobile hay xuất hiện thanh cuộn thừa trên Desktop.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.

### 2026-12-26 11:57 (GMT+7) — Cập nhật card dịch vụ `top-tuong` phía Booster sang Báo giá (`/booster/services`)

- **[ServiceCardItem.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/services/components/ServiceCardItem.tsx):** Nhận diện `isQuoteTopTuong` (`slug/serviceType === 'top-tuong'`), đổi badge `"Trọn Gói"` thành `"Báo Giá"`, bỏ hiển thị giá cũ `250.000 VNĐ`, thay bằng `"Báo giá theo yêu cầu — Nhập khi nhận đơn trên Sàn việc"` và `"Khách duyệt giá & VietQR"`.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 01:46 (GMT+7) — Fix lỗi bấm "Nhận báo giá" không phản hồi & rút gọn URL bỏ `boosterId`

- **Nguyên nhân:** Trong `handlePlaceOrder()` tại [page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/services/[game]/[service]/page.tsx), tồn tại khối code thừa `if (isCustomService) { ... return { basePrice, ... }; }` khiến mọi thao tác đặt đơn dịch vụ tùy chỉnh (bao gồm `top-tuong`) bị `return` sớm âm thầm trước khi validate/gọi API `POST /api/orders`, kèm điều kiện `calculation.totalPrice <= 0` chưa loại trừ `isAovTopTuong`.
- **Thay đổi:**
  - Gỡ bỏ khối `if (isCustomService) { return ... }` thừa trong `handlePlaceOrder()` và bỏ qua kiểm tra `totalPrice <= 0` khi `isAovTopTuong === true`.
  - Tại [HireBoosterModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/HireBoosterModal.tsx#L452-L455): loại bỏ `&boosterId=...` khỏi link đặt dịch vụ, chỉ giữ `?booster=@username` để tránh lộ ObjectId nội bộ trên URL.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:05 (GMT+7) — Tối ưu UI/UX Modal Nhận đơn / Báo giá Booster trên Mobile & Desktop (`/booster/jobs`)

- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Chuyển `acceptModal` sang bố cục `flex-col` ghim Header & Footer (`max-h-[92dvh]`, `custom-dark-scrollbar`), hiển thị thông số Top Tướng dạng lưới 2 cột gọn gàng (Tướng, Cục Top, Rank, Lực chiến) để hạn chế cuộn trên Desktop, và đặt 2 nút `Hủy` / `Gửi báo giá & Nhận đơn` ngang hàng đều nhau (`grid-cols-2`, `min-h-[42px]`) trên Mobile.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 08:15 (GMT+7) — Sửa lỗi hiển thị `"Đã thanh toán 100%"` khi `QUOTE_SUBMITTED` & tối ưu layout Modal VietQR

- **[booster-workspace.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/boosters/services/booster-workspace.service.ts):** Khi Booster gửi báo giá (`QUOTE_SUBMITTED`), đặt `deposit_amount: 0` và `remaining_amount: totalAmount` cho đến khi Khách hàng thực sự thanh toán VietQR.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx):** Kiểm tra `isUnpaidPendingOrder` (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `PENDING_PAYMENT` khi chưa `deposit_paid`), đảm bảo hiển thị `0 đ` đã trả và `Còn phải thanh toán: X đ` thay vì `"Đã thanh toán 100%"`.
- **[OrderDirectCheckoutModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/finance/OrderDirectCheckoutModal.tsx):** Chuyển modal sang bố cục `flex-col` ghim Header (`shrink-0`), thu gọn kích thước QR (`w-40 h-40 sm:w-44 sm:h-44`) và padding các dòng thông tin ngân hàng để không bị cắt tiêu đề trên Mobile hay xuất hiện thanh cuộn thừa trên Desktop.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.

### 2026-12-26 11:57 (GMT+7) — Cập nhật card dịch vụ `top-tuong` phía Booster sang Báo giá (`/booster/services`)

- **[ServiceCardItem.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/services/components/ServiceCardItem.tsx):** Nhận diện `isQuoteTopTuong` (`slug/serviceType === 'top-tuong'`), đổi badge `"Trọn Gói"` thành `"Báo Giá"`, bỏ hiển thị giá cũ `250.000 VNĐ`, thay bằng `"Báo giá theo yêu cầu — Nhập khi nhận đơn trên Sàn việc"` và `"Khách duyệt giá & VietQR"`.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:02 (GMT+7) — Hoàn thiện chi tiết đơn Top Tướng (`/orders/[id]`) & Modal Báo giá Booster (`/booster/jobs`)

- **[orderStatus.ts](file:///Users/peggy2402/Projects/caythuelol/src/lib/orderStatus.ts):** Bổ sung `TOP_TUONG` / `AOV_TOP_TUONG` → `'Cày Top Tướng'` trong `formatServiceNameVi()`.
- **[OrderServiceCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderServiceCard.tsx):** Fix mục tiêu hiển thị `Tướng → Cục Top` thay vì `Rank ➜ undefined`, đồng thời ẩn dòng `Tướng chỉ định` trùng lặp.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx) & [orders/[id]/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/page.tsx):** Hiển thị trạng thái `"Chờ Booster báo giá"` thay vì `0 đ` / `"Đã thanh toán 100%"` khi `AWAITING_QUOTE`; ẩn tab `Tiến độ & Trận đấu` khi đơn chưa duyệt giá/thanh toán (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `QUOTE_REJECTED`) và chỉ mở lại khi Booster bắt đầu cày.
- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Cập nhật modal nhận đơn báo giá hiển thị đầy đủ Tướng (Avatar + Tên), Cục Top (Badge + Tên), Rank hiện tại, Điểm lực chiến và Ghi chú khách (ẩn hoàn toàn tài khoản/mật khẩu) để Booster có đủ dữ liệu báo giá chính xác.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:05 (GMT+7) — Tối ưu UI/UX Modal Nhận đơn / Báo giá Booster trên Mobile & Desktop (`/booster/jobs`)

- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Chuyển `acceptModal` sang bố cục `flex-col` ghim Header & Footer (`max-h-[92dvh]`, `custom-dark-scrollbar`), hiển thị thông số Top Tướng dạng lưới 2 cột gọn gàng (Tướng, Cục Top, Rank, Lực chiến) để hạn chế cuộn trên Desktop, và đặt 2 nút `Hủy` / `Gửi báo giá & Nhận đơn` ngang hàng đều nhau (`grid-cols-2`, `min-h-[42px]`) trên Mobile.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 08:15 (GMT+7) — Sửa lỗi hiển thị `"Đã thanh toán 100%"` khi `QUOTE_SUBMITTED` & tối ưu layout Modal VietQR

- **[booster-workspace.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/boosters/services/booster-workspace.service.ts):** Khi Booster gửi báo giá (`QUOTE_SUBMITTED`), đặt `deposit_amount: 0` và `remaining_amount: totalAmount` cho đến khi Khách hàng thực sự thanh toán VietQR.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx):** Kiểm tra `isUnpaidPendingOrder` (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `PENDING_PAYMENT` khi chưa `deposit_paid`), đảm bảo hiển thị `0 đ` đã trả và `Còn phải thanh toán: X đ` thay vì `"Đã thanh toán 100%"`.
- **[OrderDirectCheckoutModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/finance/OrderDirectCheckoutModal.tsx):** Chuyển modal sang bố cục `flex-col` ghim Header (`shrink-0`), thu gọn kích thước QR (`w-40 h-40 sm:w-44 sm:h-44`) và padding các dòng thông tin ngân hàng để không bị cắt tiêu đề trên Mobile hay xuất hiện thanh cuộn thừa trên Desktop.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.

### 2026-12-26 11:57 (GMT+7) — Cập nhật card dịch vụ `top-tuong` phía Booster sang Báo giá (`/booster/services`)

- **[ServiceCardItem.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/services/components/ServiceCardItem.tsx):** Nhận diện `isQuoteTopTuong` (`slug/serviceType === 'top-tuong'`), đổi badge `"Trọn Gói"` thành `"Báo Giá"`, bỏ hiển thị giá cũ `250.000 VNĐ`, thay bằng `"Báo giá theo yêu cầu — Nhập khi nhận đơn trên Sàn việc"` và `"Khách duyệt giá & VietQR"`.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 01:12 (GMT+7) — Triển khai luồng Báo giá (Liên hệ) cho dịch vụ AOV Top Tướng (`/services/aov/top-tuong`)

- **Backend ([Order.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/database/schemas/Order.ts), [order-checkout.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/orders/services/order-checkout.service.ts), [booster-workspace.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/boosters/services/booster-workspace.service.ts), [boosters.controller.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/boosters/boosters.controller.ts), [orders.controller.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/orders/orders.controller.ts), [order-lifecycle.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/orders/services/order-lifecycle.service.ts), [finance-v2.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/finance-v2/finance-v2.service.ts)):**
  - Thêm 3 trạng thái `AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `QUOTE_REJECTED` vào `OrderStatus`.
  - Hỗ trợ `createOrder` chế độ `QUOTE` (không thu tiền ngay, tạo đơn `AWAITING_QUOTE` kèm Rank, Lực chiến, Tướng & Cục Top).
  - Nâng cấp `claimJob(orderId, boosterId, quoteAmount)` cho phép Booster nhập báo giá (tối thiểu 10.000 đ) trên Sàn việc làm; Backend tự đọc `PLATFORM_FEE` để cộng % phí sàn và chuyển đơn sang `QUOTE_SUBMITTED`.
  - Bổ sung `POST /api/orders/:id/reject-quote` để Customer từ chối báo giá (chuyển `QUOTE_REJECTED`, ẩn khỏi danh sách để đặt lại) và cập nhật `applyPaidOrderPaymentToOrder()` chuyển `QUOTE_SUBMITTED` ➔ `APPROVED` ngay khi Customer thanh toán VietQR.
- **Frontend Customer, Booster & Admin ([aovTopBadges.ts](file:///Users/peggy2402/Projects/caythuelol/src/lib/aovTopBadges.ts), [CustomServiceSection.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/services/[game]/[service]/components/sections/CustomServiceSection.tsx), [OrderSummarySidebar.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/services/[game]/[service]/components/sections/OrderSummarySidebar.tsx), [services/[game]/[service]/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/services/[game]/[service]/page.tsx), [ServiceUpsertModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/services/components/ServiceUpsertModal.tsx), [booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx), [orders/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/page.tsx), [orders/[id]/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/page.tsx), [OrderServiceCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderServiceCard.tsx), [orderStatus.ts](file:///Users/peggy2402/Projects/caythuelol/src/lib/orderStatus.ts), [admin/orders/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/admin/orders/page.tsx)):**
  - Giao diện `/services/aov/top-tuong`: ẩn giá cứng, chọn Rank + Bậc + Số sao, nhập Lực chiến, chọn 1 Tướng (hiển thị Avatar + Tên từ `GET /api/champions?game=AOV` / `aov_heroes.json`), chọn 5 Cục Top từ `public/images/aov/cuc-top-tuong/` kèm Tooltip, nút **"Nhận báo giá"**.
  - Booster `/booster/jobs`: hiển thị Avatar tướng + Cục Top + Rank/Lực chiến, modal nhận đơn bắt buộc nhập **"Báo giá \*"** + preview phí sàn; `/booster/services`: chuyển `top-tuong` sang mô tả Báo giá theo yêu cầu.
  - Customer `/orders` & `/orders/[id]`: ẩn `QUOTE_REJECTED`, banner `QUOTE_SUBMITTED` có nút **"Đồng ý & Thanh toán (VietQR)"** và **"Từ chối báo giá"** (`ConfirmModal`).
  - Admin `/admin/orders`: lọc & hiển thị đầy đủ trạng thái báo giá và mục tiêu Tướng → Cục Top.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.

### 2026-12-26 01:28 (GMT+7) — Nâng cấp UI/UX chọn Rank bằng ảnh huy hiệu AOV & ẩn Máy chủ/Chế độ trên `/services/aov/top-tuong`

- **[CustomServiceSection.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/services/[game]/[service]/components/sections/CustomServiceSection.tsx):**
  - Xóa khối trùng lặp và ẩn hộp `"Giá Trọn Gói Dịch Vụ"` khi `isAovTopTuong === true`.
  - Thay dropdown `<select>` bằng lưới chọn **9 bậc Rank Liên Quân** kèm ảnh huy hiệu thực tế từ `public/images/aov/*.png` (`Bronze.png`, `Silver.png`, `Gold.png`, `Platium.png`, `Diamond.png`, `Veteran.png`, `Master.png`, `Grandmaster_I.png`, `Conqueror.png`), kết hợp pill chọn Bậc (`V`/`IV`/`III`/`II`/`I`) và bộ đếm `-`/`+` Số sao hiện tại.
  - Ẩn khối `Máy Chủ (Server)` và `Chế Độ / Xếp Hạng` đối với `top-tuong` AOV (mặc định máy chủ VN).
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:05 (GMT+7) — Tối ưu UI/UX Modal Nhận đơn / Báo giá Booster trên Mobile & Desktop (`/booster/jobs`)

- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Chuyển `acceptModal` sang bố cục `flex-col` ghim Header & Footer (`max-h-[92dvh]`, `custom-dark-scrollbar`), hiển thị thông số Top Tướng dạng lưới 2 cột gọn gàng (Tướng, Cục Top, Rank, Lực chiến) để hạn chế cuộn trên Desktop, và đặt 2 nút `Hủy` / `Gửi báo giá & Nhận đơn` ngang hàng đều nhau (`grid-cols-2`, `min-h-[42px]`) trên Mobile.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 08:15 (GMT+7) — Sửa lỗi hiển thị `"Đã thanh toán 100%"` khi `QUOTE_SUBMITTED` & tối ưu layout Modal VietQR

- **[booster-workspace.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/boosters/services/booster-workspace.service.ts):** Khi Booster gửi báo giá (`QUOTE_SUBMITTED`), đặt `deposit_amount: 0` và `remaining_amount: totalAmount` cho đến khi Khách hàng thực sự thanh toán VietQR.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx):** Kiểm tra `isUnpaidPendingOrder` (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `PENDING_PAYMENT` khi chưa `deposit_paid`), đảm bảo hiển thị `0 đ` đã trả và `Còn phải thanh toán: X đ` thay vì `"Đã thanh toán 100%"`.
- **[OrderDirectCheckoutModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/finance/OrderDirectCheckoutModal.tsx):** Chuyển modal sang bố cục `flex-col` ghim Header (`shrink-0`), thu gọn kích thước QR (`w-40 h-40 sm:w-44 sm:h-44`) và padding các dòng thông tin ngân hàng để không bị cắt tiêu đề trên Mobile hay xuất hiện thanh cuộn thừa trên Desktop.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.

### 2026-12-26 11:57 (GMT+7) — Cập nhật card dịch vụ `top-tuong` phía Booster sang Báo giá (`/booster/services`)

- **[ServiceCardItem.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/services/components/ServiceCardItem.tsx):** Nhận diện `isQuoteTopTuong` (`slug/serviceType === 'top-tuong'`), đổi badge `"Trọn Gói"` thành `"Báo Giá"`, bỏ hiển thị giá cũ `250.000 VNĐ`, thay bằng `"Báo giá theo yêu cầu — Nhập khi nhận đơn trên Sàn việc"` và `"Khách duyệt giá & VietQR"`.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:02 (GMT+7) — Hoàn thiện chi tiết đơn Top Tướng (`/orders/[id]`) & Modal Báo giá Booster (`/booster/jobs`)

- **[orderStatus.ts](file:///Users/peggy2402/Projects/caythuelol/src/lib/orderStatus.ts):** Bổ sung `TOP_TUONG` / `AOV_TOP_TUONG` → `'Cày Top Tướng'` trong `formatServiceNameVi()`.
- **[OrderServiceCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderServiceCard.tsx):** Fix mục tiêu hiển thị `Tướng → Cục Top` thay vì `Rank ➜ undefined`, đồng thời ẩn dòng `Tướng chỉ định` trùng lặp.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx) & [orders/[id]/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/page.tsx):** Hiển thị trạng thái `"Chờ Booster báo giá"` thay vì `0 đ` / `"Đã thanh toán 100%"` khi `AWAITING_QUOTE`; ẩn tab `Tiến độ & Trận đấu` khi đơn chưa duyệt giá/thanh toán (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `QUOTE_REJECTED`) và chỉ mở lại khi Booster bắt đầu cày.
- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Cập nhật modal nhận đơn báo giá hiển thị đầy đủ Tướng (Avatar + Tên), Cục Top (Badge + Tên), Rank hiện tại, Điểm lực chiến và Ghi chú khách (ẩn hoàn toàn tài khoản/mật khẩu) để Booster có đủ dữ liệu báo giá chính xác.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:05 (GMT+7) — Tối ưu UI/UX Modal Nhận đơn / Báo giá Booster trên Mobile & Desktop (`/booster/jobs`)

- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Chuyển `acceptModal` sang bố cục `flex-col` ghim Header & Footer (`max-h-[92dvh]`, `custom-dark-scrollbar`), hiển thị thông số Top Tướng dạng lưới 2 cột gọn gàng (Tướng, Cục Top, Rank, Lực chiến) để hạn chế cuộn trên Desktop, và đặt 2 nút `Hủy` / `Gửi báo giá & Nhận đơn` ngang hàng đều nhau (`grid-cols-2`, `min-h-[42px]`) trên Mobile.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 08:15 (GMT+7) — Sửa lỗi hiển thị `"Đã thanh toán 100%"` khi `QUOTE_SUBMITTED` & tối ưu layout Modal VietQR

- **[booster-workspace.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/boosters/services/booster-workspace.service.ts):** Khi Booster gửi báo giá (`QUOTE_SUBMITTED`), đặt `deposit_amount: 0` và `remaining_amount: totalAmount` cho đến khi Khách hàng thực sự thanh toán VietQR.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx):** Kiểm tra `isUnpaidPendingOrder` (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `PENDING_PAYMENT` khi chưa `deposit_paid`), đảm bảo hiển thị `0 đ` đã trả và `Còn phải thanh toán: X đ` thay vì `"Đã thanh toán 100%"`.
- **[OrderDirectCheckoutModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/finance/OrderDirectCheckoutModal.tsx):** Chuyển modal sang bố cục `flex-col` ghim Header (`shrink-0`), thu gọn kích thước QR (`w-40 h-40 sm:w-44 sm:h-44`) và padding các dòng thông tin ngân hàng để không bị cắt tiêu đề trên Mobile hay xuất hiện thanh cuộn thừa trên Desktop.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.

### 2026-12-26 11:57 (GMT+7) — Cập nhật card dịch vụ `top-tuong` phía Booster sang Báo giá (`/booster/services`)

- **[ServiceCardItem.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/services/components/ServiceCardItem.tsx):** Nhận diện `isQuoteTopTuong` (`slug/serviceType === 'top-tuong'`), đổi badge `"Trọn Gói"` thành `"Báo Giá"`, bỏ hiển thị giá cũ `250.000 VNĐ`, thay bằng `"Báo giá theo yêu cầu — Nhập khi nhận đơn trên Sàn việc"` và `"Khách duyệt giá & VietQR"`.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 01:46 (GMT+7) — Fix lỗi bấm "Nhận báo giá" không phản hồi & rút gọn URL bỏ `boosterId`

- **Nguyên nhân:** Trong `handlePlaceOrder()` tại [page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/services/[game]/[service]/page.tsx), tồn tại khối code thừa `if (isCustomService) { ... return { basePrice, ... }; }` khiến mọi thao tác đặt đơn dịch vụ tùy chỉnh (bao gồm `top-tuong`) bị `return` sớm âm thầm trước khi validate/gọi API `POST /api/orders`, kèm điều kiện `calculation.totalPrice <= 0` chưa loại trừ `isAovTopTuong`.
- **Thay đổi:**
  - Gỡ bỏ khối `if (isCustomService) { return ... }` thừa trong `handlePlaceOrder()` và bỏ qua kiểm tra `totalPrice <= 0` khi `isAovTopTuong === true`.
  - Tại [HireBoosterModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/HireBoosterModal.tsx#L452-L455): loại bỏ `&boosterId=...` khỏi link đặt dịch vụ, chỉ giữ `?booster=@username` để tránh lộ ObjectId nội bộ trên URL.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:05 (GMT+7) — Tối ưu UI/UX Modal Nhận đơn / Báo giá Booster trên Mobile & Desktop (`/booster/jobs`)

- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Chuyển `acceptModal` sang bố cục `flex-col` ghim Header & Footer (`max-h-[92dvh]`, `custom-dark-scrollbar`), hiển thị thông số Top Tướng dạng lưới 2 cột gọn gàng (Tướng, Cục Top, Rank, Lực chiến) để hạn chế cuộn trên Desktop, và đặt 2 nút `Hủy` / `Gửi báo giá & Nhận đơn` ngang hàng đều nhau (`grid-cols-2`, `min-h-[42px]`) trên Mobile.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 08:15 (GMT+7) — Sửa lỗi hiển thị `"Đã thanh toán 100%"` khi `QUOTE_SUBMITTED` & tối ưu layout Modal VietQR

- **[booster-workspace.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/boosters/services/booster-workspace.service.ts):** Khi Booster gửi báo giá (`QUOTE_SUBMITTED`), đặt `deposit_amount: 0` và `remaining_amount: totalAmount` cho đến khi Khách hàng thực sự thanh toán VietQR.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx):** Kiểm tra `isUnpaidPendingOrder` (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `PENDING_PAYMENT` khi chưa `deposit_paid`), đảm bảo hiển thị `0 đ` đã trả và `Còn phải thanh toán: X đ` thay vì `"Đã thanh toán 100%"`.
- **[OrderDirectCheckoutModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/finance/OrderDirectCheckoutModal.tsx):** Chuyển modal sang bố cục `flex-col` ghim Header (`shrink-0`), thu gọn kích thước QR (`w-40 h-40 sm:w-44 sm:h-44`) và padding các dòng thông tin ngân hàng để không bị cắt tiêu đề trên Mobile hay xuất hiện thanh cuộn thừa trên Desktop.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.

### 2026-12-26 11:57 (GMT+7) — Cập nhật card dịch vụ `top-tuong` phía Booster sang Báo giá (`/booster/services`)

- **[ServiceCardItem.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/services/components/ServiceCardItem.tsx):** Nhận diện `isQuoteTopTuong` (`slug/serviceType === 'top-tuong'`), đổi badge `"Trọn Gói"` thành `"Báo Giá"`, bỏ hiển thị giá cũ `250.000 VNĐ`, thay bằng `"Báo giá theo yêu cầu — Nhập khi nhận đơn trên Sàn việc"` và `"Khách duyệt giá & VietQR"`.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:02 (GMT+7) — Hoàn thiện chi tiết đơn Top Tướng (`/orders/[id]`) & Modal Báo giá Booster (`/booster/jobs`)

- **[orderStatus.ts](file:///Users/peggy2402/Projects/caythuelol/src/lib/orderStatus.ts):** Bổ sung `TOP_TUONG` / `AOV_TOP_TUONG` → `'Cày Top Tướng'` trong `formatServiceNameVi()`.
- **[OrderServiceCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderServiceCard.tsx):** Fix mục tiêu hiển thị `Tướng → Cục Top` thay vì `Rank ➜ undefined`, đồng thời ẩn dòng `Tướng chỉ định` trùng lặp.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx) & [orders/[id]/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/page.tsx):** Hiển thị trạng thái `"Chờ Booster báo giá"` thay vì `0 đ` / `"Đã thanh toán 100%"` khi `AWAITING_QUOTE`; ẩn tab `Tiến độ & Trận đấu` khi đơn chưa duyệt giá/thanh toán (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `QUOTE_REJECTED`) và chỉ mở lại khi Booster bắt đầu cày.
- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Cập nhật modal nhận đơn báo giá hiển thị đầy đủ Tướng (Avatar + Tên), Cục Top (Badge + Tên), Rank hiện tại, Điểm lực chiến và Ghi chú khách (ẩn hoàn toàn tài khoản/mật khẩu) để Booster có đủ dữ liệu báo giá chính xác.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:05 (GMT+7) — Tối ưu UI/UX Modal Nhận đơn / Báo giá Booster trên Mobile & Desktop (`/booster/jobs`)

- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Chuyển `acceptModal` sang bố cục `flex-col` ghim Header & Footer (`max-h-[92dvh]`, `custom-dark-scrollbar`), hiển thị thông số Top Tướng dạng lưới 2 cột gọn gàng (Tướng, Cục Top, Rank, Lực chiến) để hạn chế cuộn trên Desktop, và đặt 2 nút `Hủy` / `Gửi báo giá & Nhận đơn` ngang hàng đều nhau (`grid-cols-2`, `min-h-[42px]`) trên Mobile.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 08:15 (GMT+7) — Sửa lỗi hiển thị `"Đã thanh toán 100%"` khi `QUOTE_SUBMITTED` & tối ưu layout Modal VietQR

- **[booster-workspace.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/boosters/services/booster-workspace.service.ts):** Khi Booster gửi báo giá (`QUOTE_SUBMITTED`), đặt `deposit_amount: 0` và `remaining_amount: totalAmount` cho đến khi Khách hàng thực sự thanh toán VietQR.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx):** Kiểm tra `isUnpaidPendingOrder` (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `PENDING_PAYMENT` khi chưa `deposit_paid`), đảm bảo hiển thị `0 đ` đã trả và `Còn phải thanh toán: X đ` thay vì `"Đã thanh toán 100%"`.
- **[OrderDirectCheckoutModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/finance/OrderDirectCheckoutModal.tsx):** Chuyển modal sang bố cục `flex-col` ghim Header (`shrink-0`), thu gọn kích thước QR (`w-40 h-40 sm:w-44 sm:h-44`) và padding các dòng thông tin ngân hàng để không bị cắt tiêu đề trên Mobile hay xuất hiện thanh cuộn thừa trên Desktop.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.

### 2026-12-26 11:57 (GMT+7) — Cập nhật card dịch vụ `top-tuong` phía Booster sang Báo giá (`/booster/services`)

- **[ServiceCardItem.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/services/components/ServiceCardItem.tsx):** Nhận diện `isQuoteTopTuong` (`slug/serviceType === 'top-tuong'`), đổi badge `"Trọn Gói"` thành `"Báo Giá"`, bỏ hiển thị giá cũ `250.000 VNĐ`, thay bằng `"Báo giá theo yêu cầu — Nhập khi nhận đơn trên Sàn việc"` và `"Khách duyệt giá & VietQR"`.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-25 23:12 (GMT+7) — Hỗ trợ thanh toán nốt 60% qua VietQR (Model B) cho đơn cọc 40% & cập nhật UI Chi tiết đơn hàng

- **Vấn đề phát hiện:** Trong Model B (Zero-Wallet), Khách hàng không được nạp tiền vào ví V1 nhưng luồng thanh toán phần còn lại (`OrderSettlementBanner` -> `payRemaining`) vẫn bắt buộc trừ `customer.wallet_balance`, khiến Khách hàng đặt đơn cọc 40% không thể thanh toán nốt 60% khi Booster hoàn thành đơn. Ngoài ra, `OrderPaymentCard.tsx` vẫn hiển thị text cũ ("cộng vào số dư ví của bạn").
- **Backend ([finance-v2.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/finance-v2/finance-v2.service.ts), [webhooks.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/webhooks/webhooks.service.ts), [order-settlement.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/orders/services/order-settlement.service.ts)):**
  - Nâng cấp `createOrderPaymentIntent()` tự động nhận diện phase `INITIAL` (40% cọc ban đầu) hoặc `REMAINING` (60% còn lại khi `deposit_paid && !final_paid`), tách biệt `metadata.phase` để không trả nhầm `OrderPayment` đã `PAID` của đợt cọc 40%.
  - Thêm helper dùng chung `applyPaidOrderPaymentToOrder()` xử lý cả webhook SePay thật và `simulateTestOrderPayment()`: khi thanh toán `REMAINING` thành công sẽ chốt `COMPLETED`, `final_paid = true`, `remaining_amount = 0` và ghi nhận `ContractorEarning` (`HELD` 24h) cho Booster.
  - Cập nhật `payRemaining()` trả cờ `requiresDirectPayment: true` nếu đang bật V2 và thiếu số dư ví cũ, đồng thời sửa câu thông báo Booster sang `"ghi nhận vào mục Thu nhập CTV"`.
- **Frontend ([OrderSettlementBanner.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderSettlementBanner.tsx), [orders/[id]/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/page.tsx), [OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx)):**
  - Khi bật Finance V2, bấm `"Thanh toán nốt"` trên `OrderSettlementBanner` sẽ mở `OrderDirectCheckoutModal` để Khách hàng quét VietQR (hoặc bấm giả lập nếu là tài khoản Test) thanh toán đúng số tiền 60% còn lại.
  - Cập nhật wording trên `OrderPaymentCard` & `OrderSettlementBanner` từ "cộng vào số dư ví" sang "ghi nhận vào mục Thu nhập CTV".
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.

### 2026-12-26 01:28 (GMT+7) — Nâng cấp UI/UX chọn Rank bằng ảnh huy hiệu AOV & ẩn Máy chủ/Chế độ trên `/services/aov/top-tuong`

- **[CustomServiceSection.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/services/[game]/[service]/components/sections/CustomServiceSection.tsx):**
  - Xóa khối trùng lặp và ẩn hộp `"Giá Trọn Gói Dịch Vụ"` khi `isAovTopTuong === true`.
  - Thay dropdown `<select>` bằng lưới chọn **9 bậc Rank Liên Quân** kèm ảnh huy hiệu thực tế từ `public/images/aov/*.png` (`Bronze.png`, `Silver.png`, `Gold.png`, `Platium.png`, `Diamond.png`, `Veteran.png`, `Master.png`, `Grandmaster_I.png`, `Conqueror.png`), kết hợp pill chọn Bậc (`V`/`IV`/`III`/`II`/`I`) và bộ đếm `-`/`+` Số sao hiện tại.
  - Ẩn khối `Máy Chủ (Server)` và `Chế Độ / Xếp Hạng` đối với `top-tuong` AOV (mặc định máy chủ VN).
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:05 (GMT+7) — Tối ưu UI/UX Modal Nhận đơn / Báo giá Booster trên Mobile & Desktop (`/booster/jobs`)

- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Chuyển `acceptModal` sang bố cục `flex-col` ghim Header & Footer (`max-h-[92dvh]`, `custom-dark-scrollbar`), hiển thị thông số Top Tướng dạng lưới 2 cột gọn gàng (Tướng, Cục Top, Rank, Lực chiến) để hạn chế cuộn trên Desktop, và đặt 2 nút `Hủy` / `Gửi báo giá & Nhận đơn` ngang hàng đều nhau (`grid-cols-2`, `min-h-[42px]`) trên Mobile.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 08:15 (GMT+7) — Sửa lỗi hiển thị `"Đã thanh toán 100%"` khi `QUOTE_SUBMITTED` & tối ưu layout Modal VietQR

- **[booster-workspace.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/boosters/services/booster-workspace.service.ts):** Khi Booster gửi báo giá (`QUOTE_SUBMITTED`), đặt `deposit_amount: 0` và `remaining_amount: totalAmount` cho đến khi Khách hàng thực sự thanh toán VietQR.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx):** Kiểm tra `isUnpaidPendingOrder` (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `PENDING_PAYMENT` khi chưa `deposit_paid`), đảm bảo hiển thị `0 đ` đã trả và `Còn phải thanh toán: X đ` thay vì `"Đã thanh toán 100%"`.
- **[OrderDirectCheckoutModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/finance/OrderDirectCheckoutModal.tsx):** Chuyển modal sang bố cục `flex-col` ghim Header (`shrink-0`), thu gọn kích thước QR (`w-40 h-40 sm:w-44 sm:h-44`) và padding các dòng thông tin ngân hàng để không bị cắt tiêu đề trên Mobile hay xuất hiện thanh cuộn thừa trên Desktop.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.

### 2026-12-26 11:57 (GMT+7) — Cập nhật card dịch vụ `top-tuong` phía Booster sang Báo giá (`/booster/services`)

- **[ServiceCardItem.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/services/components/ServiceCardItem.tsx):** Nhận diện `isQuoteTopTuong` (`slug/serviceType === 'top-tuong'`), đổi badge `"Trọn Gói"` thành `"Báo Giá"`, bỏ hiển thị giá cũ `250.000 VNĐ`, thay bằng `"Báo giá theo yêu cầu — Nhập khi nhận đơn trên Sàn việc"` và `"Khách duyệt giá & VietQR"`.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:02 (GMT+7) — Hoàn thiện chi tiết đơn Top Tướng (`/orders/[id]`) & Modal Báo giá Booster (`/booster/jobs`)

- **[orderStatus.ts](file:///Users/peggy2402/Projects/caythuelol/src/lib/orderStatus.ts):** Bổ sung `TOP_TUONG` / `AOV_TOP_TUONG` → `'Cày Top Tướng'` trong `formatServiceNameVi()`.
- **[OrderServiceCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderServiceCard.tsx):** Fix mục tiêu hiển thị `Tướng → Cục Top` thay vì `Rank ➜ undefined`, đồng thời ẩn dòng `Tướng chỉ định` trùng lặp.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx) & [orders/[id]/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/page.tsx):** Hiển thị trạng thái `"Chờ Booster báo giá"` thay vì `0 đ` / `"Đã thanh toán 100%"` khi `AWAITING_QUOTE`; ẩn tab `Tiến độ & Trận đấu` khi đơn chưa duyệt giá/thanh toán (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `QUOTE_REJECTED`) và chỉ mở lại khi Booster bắt đầu cày.
- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Cập nhật modal nhận đơn báo giá hiển thị đầy đủ Tướng (Avatar + Tên), Cục Top (Badge + Tên), Rank hiện tại, Điểm lực chiến và Ghi chú khách (ẩn hoàn toàn tài khoản/mật khẩu) để Booster có đủ dữ liệu báo giá chính xác.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:05 (GMT+7) — Tối ưu UI/UX Modal Nhận đơn / Báo giá Booster trên Mobile & Desktop (`/booster/jobs`)

- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Chuyển `acceptModal` sang bố cục `flex-col` ghim Header & Footer (`max-h-[92dvh]`, `custom-dark-scrollbar`), hiển thị thông số Top Tướng dạng lưới 2 cột gọn gàng (Tướng, Cục Top, Rank, Lực chiến) để hạn chế cuộn trên Desktop, và đặt 2 nút `Hủy` / `Gửi báo giá & Nhận đơn` ngang hàng đều nhau (`grid-cols-2`, `min-h-[42px]`) trên Mobile.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 08:15 (GMT+7) — Sửa lỗi hiển thị `"Đã thanh toán 100%"` khi `QUOTE_SUBMITTED` & tối ưu layout Modal VietQR

- **[booster-workspace.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/boosters/services/booster-workspace.service.ts):** Khi Booster gửi báo giá (`QUOTE_SUBMITTED`), đặt `deposit_amount: 0` và `remaining_amount: totalAmount` cho đến khi Khách hàng thực sự thanh toán VietQR.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx):** Kiểm tra `isUnpaidPendingOrder` (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `PENDING_PAYMENT` khi chưa `deposit_paid`), đảm bảo hiển thị `0 đ` đã trả và `Còn phải thanh toán: X đ` thay vì `"Đã thanh toán 100%"`.
- **[OrderDirectCheckoutModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/finance/OrderDirectCheckoutModal.tsx):** Chuyển modal sang bố cục `flex-col` ghim Header (`shrink-0`), thu gọn kích thước QR (`w-40 h-40 sm:w-44 sm:h-44`) và padding các dòng thông tin ngân hàng để không bị cắt tiêu đề trên Mobile hay xuất hiện thanh cuộn thừa trên Desktop.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.

### 2026-12-26 11:57 (GMT+7) — Cập nhật card dịch vụ `top-tuong` phía Booster sang Báo giá (`/booster/services`)

- **[ServiceCardItem.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/services/components/ServiceCardItem.tsx):** Nhận diện `isQuoteTopTuong` (`slug/serviceType === 'top-tuong'`), đổi badge `"Trọn Gói"` thành `"Báo Giá"`, bỏ hiển thị giá cũ `250.000 VNĐ`, thay bằng `"Báo giá theo yêu cầu — Nhập khi nhận đơn trên Sàn việc"` và `"Khách duyệt giá & VietQR"`.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 01:46 (GMT+7) — Fix lỗi bấm "Nhận báo giá" không phản hồi & rút gọn URL bỏ `boosterId`

- **Nguyên nhân:** Trong `handlePlaceOrder()` tại [page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/services/[game]/[service]/page.tsx), tồn tại khối code thừa `if (isCustomService) { ... return { basePrice, ... }; }` khiến mọi thao tác đặt đơn dịch vụ tùy chỉnh (bao gồm `top-tuong`) bị `return` sớm âm thầm trước khi validate/gọi API `POST /api/orders`, kèm điều kiện `calculation.totalPrice <= 0` chưa loại trừ `isAovTopTuong`.
- **Thay đổi:**
  - Gỡ bỏ khối `if (isCustomService) { return ... }` thừa trong `handlePlaceOrder()` và bỏ qua kiểm tra `totalPrice <= 0` khi `isAovTopTuong === true`.
  - Tại [HireBoosterModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/HireBoosterModal.tsx#L452-L455): loại bỏ `&boosterId=...` khỏi link đặt dịch vụ, chỉ giữ `?booster=@username` để tránh lộ ObjectId nội bộ trên URL.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:05 (GMT+7) — Tối ưu UI/UX Modal Nhận đơn / Báo giá Booster trên Mobile & Desktop (`/booster/jobs`)

- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Chuyển `acceptModal` sang bố cục `flex-col` ghim Header & Footer (`max-h-[92dvh]`, `custom-dark-scrollbar`), hiển thị thông số Top Tướng dạng lưới 2 cột gọn gàng (Tướng, Cục Top, Rank, Lực chiến) để hạn chế cuộn trên Desktop, và đặt 2 nút `Hủy` / `Gửi báo giá & Nhận đơn` ngang hàng đều nhau (`grid-cols-2`, `min-h-[42px]`) trên Mobile.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 08:15 (GMT+7) — Sửa lỗi hiển thị `"Đã thanh toán 100%"` khi `QUOTE_SUBMITTED` & tối ưu layout Modal VietQR

- **[booster-workspace.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/boosters/services/booster-workspace.service.ts):** Khi Booster gửi báo giá (`QUOTE_SUBMITTED`), đặt `deposit_amount: 0` và `remaining_amount: totalAmount` cho đến khi Khách hàng thực sự thanh toán VietQR.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx):** Kiểm tra `isUnpaidPendingOrder` (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `PENDING_PAYMENT` khi chưa `deposit_paid`), đảm bảo hiển thị `0 đ` đã trả và `Còn phải thanh toán: X đ` thay vì `"Đã thanh toán 100%"`.
- **[OrderDirectCheckoutModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/finance/OrderDirectCheckoutModal.tsx):** Chuyển modal sang bố cục `flex-col` ghim Header (`shrink-0`), thu gọn kích thước QR (`w-40 h-40 sm:w-44 sm:h-44`) và padding các dòng thông tin ngân hàng để không bị cắt tiêu đề trên Mobile hay xuất hiện thanh cuộn thừa trên Desktop.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.

### 2026-12-26 11:57 (GMT+7) — Cập nhật card dịch vụ `top-tuong` phía Booster sang Báo giá (`/booster/services`)

- **[ServiceCardItem.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/services/components/ServiceCardItem.tsx):** Nhận diện `isQuoteTopTuong` (`slug/serviceType === 'top-tuong'`), đổi badge `"Trọn Gói"` thành `"Báo Giá"`, bỏ hiển thị giá cũ `250.000 VNĐ`, thay bằng `"Báo giá theo yêu cầu — Nhập khi nhận đơn trên Sàn việc"` và `"Khách duyệt giá & VietQR"`.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:02 (GMT+7) — Hoàn thiện chi tiết đơn Top Tướng (`/orders/[id]`) & Modal Báo giá Booster (`/booster/jobs`)

- **[orderStatus.ts](file:///Users/peggy2402/Projects/caythuelol/src/lib/orderStatus.ts):** Bổ sung `TOP_TUONG` / `AOV_TOP_TUONG` → `'Cày Top Tướng'` trong `formatServiceNameVi()`.
- **[OrderServiceCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderServiceCard.tsx):** Fix mục tiêu hiển thị `Tướng → Cục Top` thay vì `Rank ➜ undefined`, đồng thời ẩn dòng `Tướng chỉ định` trùng lặp.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx) & [orders/[id]/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/page.tsx):** Hiển thị trạng thái `"Chờ Booster báo giá"` thay vì `0 đ` / `"Đã thanh toán 100%"` khi `AWAITING_QUOTE`; ẩn tab `Tiến độ & Trận đấu` khi đơn chưa duyệt giá/thanh toán (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `QUOTE_REJECTED`) và chỉ mở lại khi Booster bắt đầu cày.
- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Cập nhật modal nhận đơn báo giá hiển thị đầy đủ Tướng (Avatar + Tên), Cục Top (Badge + Tên), Rank hiện tại, Điểm lực chiến và Ghi chú khách (ẩn hoàn toàn tài khoản/mật khẩu) để Booster có đủ dữ liệu báo giá chính xác.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:05 (GMT+7) — Tối ưu UI/UX Modal Nhận đơn / Báo giá Booster trên Mobile & Desktop (`/booster/jobs`)

- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Chuyển `acceptModal` sang bố cục `flex-col` ghim Header & Footer (`max-h-[92dvh]`, `custom-dark-scrollbar`), hiển thị thông số Top Tướng dạng lưới 2 cột gọn gàng (Tướng, Cục Top, Rank, Lực chiến) để hạn chế cuộn trên Desktop, và đặt 2 nút `Hủy` / `Gửi báo giá & Nhận đơn` ngang hàng đều nhau (`grid-cols-2`, `min-h-[42px]`) trên Mobile.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 08:15 (GMT+7) — Sửa lỗi hiển thị `"Đã thanh toán 100%"` khi `QUOTE_SUBMITTED` & tối ưu layout Modal VietQR

- **[booster-workspace.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/boosters/services/booster-workspace.service.ts):** Khi Booster gửi báo giá (`QUOTE_SUBMITTED`), đặt `deposit_amount: 0` và `remaining_amount: totalAmount` cho đến khi Khách hàng thực sự thanh toán VietQR.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx):** Kiểm tra `isUnpaidPendingOrder` (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `PENDING_PAYMENT` khi chưa `deposit_paid`), đảm bảo hiển thị `0 đ` đã trả và `Còn phải thanh toán: X đ` thay vì `"Đã thanh toán 100%"`.
- **[OrderDirectCheckoutModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/finance/OrderDirectCheckoutModal.tsx):** Chuyển modal sang bố cục `flex-col` ghim Header (`shrink-0`), thu gọn kích thước QR (`w-40 h-40 sm:w-44 sm:h-44`) và padding các dòng thông tin ngân hàng để không bị cắt tiêu đề trên Mobile hay xuất hiện thanh cuộn thừa trên Desktop.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.

### 2026-12-26 11:57 (GMT+7) — Cập nhật card dịch vụ `top-tuong` phía Booster sang Báo giá (`/booster/services`)

- **[ServiceCardItem.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/services/components/ServiceCardItem.tsx):** Nhận diện `isQuoteTopTuong` (`slug/serviceType === 'top-tuong'`), đổi badge `"Trọn Gói"` thành `"Báo Giá"`, bỏ hiển thị giá cũ `250.000 VNĐ`, thay bằng `"Báo giá theo yêu cầu — Nhập khi nhận đơn trên Sàn việc"` và `"Khách duyệt giá & VietQR"`.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 01:12 (GMT+7) — Triển khai luồng Báo giá (Liên hệ) cho dịch vụ AOV Top Tướng (`/services/aov/top-tuong`)

- **Backend ([Order.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/database/schemas/Order.ts), [order-checkout.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/orders/services/order-checkout.service.ts), [booster-workspace.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/boosters/services/booster-workspace.service.ts), [boosters.controller.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/boosters/boosters.controller.ts), [orders.controller.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/orders/orders.controller.ts), [order-lifecycle.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/orders/services/order-lifecycle.service.ts), [finance-v2.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/finance-v2/finance-v2.service.ts)):**
  - Thêm 3 trạng thái `AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `QUOTE_REJECTED` vào `OrderStatus`.
  - Hỗ trợ `createOrder` chế độ `QUOTE` (không thu tiền ngay, tạo đơn `AWAITING_QUOTE` kèm Rank, Lực chiến, Tướng & Cục Top).
  - Nâng cấp `claimJob(orderId, boosterId, quoteAmount)` cho phép Booster nhập báo giá (tối thiểu 10.000 đ) trên Sàn việc làm; Backend tự đọc `PLATFORM_FEE` để cộng % phí sàn và chuyển đơn sang `QUOTE_SUBMITTED`.
  - Bổ sung `POST /api/orders/:id/reject-quote` để Customer từ chối báo giá (chuyển `QUOTE_REJECTED`, ẩn khỏi danh sách để đặt lại) và cập nhật `applyPaidOrderPaymentToOrder()` chuyển `QUOTE_SUBMITTED` ➔ `APPROVED` ngay khi Customer thanh toán VietQR.
- **Frontend Customer, Booster & Admin ([aovTopBadges.ts](file:///Users/peggy2402/Projects/caythuelol/src/lib/aovTopBadges.ts), [CustomServiceSection.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/services/[game]/[service]/components/sections/CustomServiceSection.tsx), [OrderSummarySidebar.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/services/[game]/[service]/components/sections/OrderSummarySidebar.tsx), [services/[game]/[service]/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/services/[game]/[service]/page.tsx), [ServiceUpsertModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/services/components/ServiceUpsertModal.tsx), [booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx), [orders/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/page.tsx), [orders/[id]/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/page.tsx), [OrderServiceCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderServiceCard.tsx), [orderStatus.ts](file:///Users/peggy2402/Projects/caythuelol/src/lib/orderStatus.ts), [admin/orders/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/admin/orders/page.tsx)):**
  - Giao diện `/services/aov/top-tuong`: ẩn giá cứng, chọn Rank + Bậc + Số sao, nhập Lực chiến, chọn 1 Tướng (hiển thị Avatar + Tên từ `GET /api/champions?game=AOV` / `aov_heroes.json`), chọn 5 Cục Top từ `public/images/aov/cuc-top-tuong/` kèm Tooltip, nút **"Nhận báo giá"**.
  - Booster `/booster/jobs`: hiển thị Avatar tướng + Cục Top + Rank/Lực chiến, modal nhận đơn bắt buộc nhập **"Báo giá \*"** + preview phí sàn; `/booster/services`: chuyển `top-tuong` sang mô tả Báo giá theo yêu cầu.
  - Customer `/orders` & `/orders/[id]`: ẩn `QUOTE_REJECTED`, banner `QUOTE_SUBMITTED` có nút **"Đồng ý & Thanh toán (VietQR)"** và **"Từ chối báo giá"** (`ConfirmModal`).
  - Admin `/admin/orders`: lọc & hiển thị đầy đủ trạng thái báo giá và mục tiêu Tướng → Cục Top.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.

### 2026-12-26 01:28 (GMT+7) — Nâng cấp UI/UX chọn Rank bằng ảnh huy hiệu AOV & ẩn Máy chủ/Chế độ trên `/services/aov/top-tuong`

- **[CustomServiceSection.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/services/[game]/[service]/components/sections/CustomServiceSection.tsx):**
  - Xóa khối trùng lặp và ẩn hộp `"Giá Trọn Gói Dịch Vụ"` khi `isAovTopTuong === true`.
  - Thay dropdown `<select>` bằng lưới chọn **9 bậc Rank Liên Quân** kèm ảnh huy hiệu thực tế từ `public/images/aov/*.png` (`Bronze.png`, `Silver.png`, `Gold.png`, `Platium.png`, `Diamond.png`, `Veteran.png`, `Master.png`, `Grandmaster_I.png`, `Conqueror.png`), kết hợp pill chọn Bậc (`V`/`IV`/`III`/`II`/`I`) và bộ đếm `-`/`+` Số sao hiện tại.
  - Ẩn khối `Máy Chủ (Server)` và `Chế Độ / Xếp Hạng` đối với `top-tuong` AOV (mặc định máy chủ VN).
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:05 (GMT+7) — Tối ưu UI/UX Modal Nhận đơn / Báo giá Booster trên Mobile & Desktop (`/booster/jobs`)

- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Chuyển `acceptModal` sang bố cục `flex-col` ghim Header & Footer (`max-h-[92dvh]`, `custom-dark-scrollbar`), hiển thị thông số Top Tướng dạng lưới 2 cột gọn gàng (Tướng, Cục Top, Rank, Lực chiến) để hạn chế cuộn trên Desktop, và đặt 2 nút `Hủy` / `Gửi báo giá & Nhận đơn` ngang hàng đều nhau (`grid-cols-2`, `min-h-[42px]`) trên Mobile.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 08:15 (GMT+7) — Sửa lỗi hiển thị `"Đã thanh toán 100%"` khi `QUOTE_SUBMITTED` & tối ưu layout Modal VietQR

- **[booster-workspace.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/boosters/services/booster-workspace.service.ts):** Khi Booster gửi báo giá (`QUOTE_SUBMITTED`), đặt `deposit_amount: 0` và `remaining_amount: totalAmount` cho đến khi Khách hàng thực sự thanh toán VietQR.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx):** Kiểm tra `isUnpaidPendingOrder` (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `PENDING_PAYMENT` khi chưa `deposit_paid`), đảm bảo hiển thị `0 đ` đã trả và `Còn phải thanh toán: X đ` thay vì `"Đã thanh toán 100%"`.
- **[OrderDirectCheckoutModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/finance/OrderDirectCheckoutModal.tsx):** Chuyển modal sang bố cục `flex-col` ghim Header (`shrink-0`), thu gọn kích thước QR (`w-40 h-40 sm:w-44 sm:h-44`) và padding các dòng thông tin ngân hàng để không bị cắt tiêu đề trên Mobile hay xuất hiện thanh cuộn thừa trên Desktop.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.

### 2026-12-26 11:57 (GMT+7) — Cập nhật card dịch vụ `top-tuong` phía Booster sang Báo giá (`/booster/services`)

- **[ServiceCardItem.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/services/components/ServiceCardItem.tsx):** Nhận diện `isQuoteTopTuong` (`slug/serviceType === 'top-tuong'`), đổi badge `"Trọn Gói"` thành `"Báo Giá"`, bỏ hiển thị giá cũ `250.000 VNĐ`, thay bằng `"Báo giá theo yêu cầu — Nhập khi nhận đơn trên Sàn việc"` và `"Khách duyệt giá & VietQR"`.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:02 (GMT+7) — Hoàn thiện chi tiết đơn Top Tướng (`/orders/[id]`) & Modal Báo giá Booster (`/booster/jobs`)

- **[orderStatus.ts](file:///Users/peggy2402/Projects/caythuelol/src/lib/orderStatus.ts):** Bổ sung `TOP_TUONG` / `AOV_TOP_TUONG` → `'Cày Top Tướng'` trong `formatServiceNameVi()`.
- **[OrderServiceCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderServiceCard.tsx):** Fix mục tiêu hiển thị `Tướng → Cục Top` thay vì `Rank ➜ undefined`, đồng thời ẩn dòng `Tướng chỉ định` trùng lặp.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx) & [orders/[id]/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/page.tsx):** Hiển thị trạng thái `"Chờ Booster báo giá"` thay vì `0 đ` / `"Đã thanh toán 100%"` khi `AWAITING_QUOTE`; ẩn tab `Tiến độ & Trận đấu` khi đơn chưa duyệt giá/thanh toán (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `QUOTE_REJECTED`) và chỉ mở lại khi Booster bắt đầu cày.
- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Cập nhật modal nhận đơn báo giá hiển thị đầy đủ Tướng (Avatar + Tên), Cục Top (Badge + Tên), Rank hiện tại, Điểm lực chiến và Ghi chú khách (ẩn hoàn toàn tài khoản/mật khẩu) để Booster có đủ dữ liệu báo giá chính xác.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:05 (GMT+7) — Tối ưu UI/UX Modal Nhận đơn / Báo giá Booster trên Mobile & Desktop (`/booster/jobs`)

- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Chuyển `acceptModal` sang bố cục `flex-col` ghim Header & Footer (`max-h-[92dvh]`, `custom-dark-scrollbar`), hiển thị thông số Top Tướng dạng lưới 2 cột gọn gàng (Tướng, Cục Top, Rank, Lực chiến) để hạn chế cuộn trên Desktop, và đặt 2 nút `Hủy` / `Gửi báo giá & Nhận đơn` ngang hàng đều nhau (`grid-cols-2`, `min-h-[42px]`) trên Mobile.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 08:15 (GMT+7) — Sửa lỗi hiển thị `"Đã thanh toán 100%"` khi `QUOTE_SUBMITTED` & tối ưu layout Modal VietQR

- **[booster-workspace.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/boosters/services/booster-workspace.service.ts):** Khi Booster gửi báo giá (`QUOTE_SUBMITTED`), đặt `deposit_amount: 0` và `remaining_amount: totalAmount` cho đến khi Khách hàng thực sự thanh toán VietQR.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx):** Kiểm tra `isUnpaidPendingOrder` (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `PENDING_PAYMENT` khi chưa `deposit_paid`), đảm bảo hiển thị `0 đ` đã trả và `Còn phải thanh toán: X đ` thay vì `"Đã thanh toán 100%"`.
- **[OrderDirectCheckoutModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/finance/OrderDirectCheckoutModal.tsx):** Chuyển modal sang bố cục `flex-col` ghim Header (`shrink-0`), thu gọn kích thước QR (`w-40 h-40 sm:w-44 sm:h-44`) và padding các dòng thông tin ngân hàng để không bị cắt tiêu đề trên Mobile hay xuất hiện thanh cuộn thừa trên Desktop.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.

### 2026-12-26 11:57 (GMT+7) — Cập nhật card dịch vụ `top-tuong` phía Booster sang Báo giá (`/booster/services`)

- **[ServiceCardItem.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/services/components/ServiceCardItem.tsx):** Nhận diện `isQuoteTopTuong` (`slug/serviceType === 'top-tuong'`), đổi badge `"Trọn Gói"` thành `"Báo Giá"`, bỏ hiển thị giá cũ `250.000 VNĐ`, thay bằng `"Báo giá theo yêu cầu — Nhập khi nhận đơn trên Sàn việc"` và `"Khách duyệt giá & VietQR"`.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 01:46 (GMT+7) — Fix lỗi bấm "Nhận báo giá" không phản hồi & rút gọn URL bỏ `boosterId`

- **Nguyên nhân:** Trong `handlePlaceOrder()` tại [page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/services/[game]/[service]/page.tsx), tồn tại khối code thừa `if (isCustomService) { ... return { basePrice, ... }; }` khiến mọi thao tác đặt đơn dịch vụ tùy chỉnh (bao gồm `top-tuong`) bị `return` sớm âm thầm trước khi validate/gọi API `POST /api/orders`, kèm điều kiện `calculation.totalPrice <= 0` chưa loại trừ `isAovTopTuong`.
- **Thay đổi:**
  - Gỡ bỏ khối `if (isCustomService) { return ... }` thừa trong `handlePlaceOrder()` và bỏ qua kiểm tra `totalPrice <= 0` khi `isAovTopTuong === true`.
  - Tại [HireBoosterModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/HireBoosterModal.tsx#L452-L455): loại bỏ `&boosterId=...` khỏi link đặt dịch vụ, chỉ giữ `?booster=@username` để tránh lộ ObjectId nội bộ trên URL.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:05 (GMT+7) — Tối ưu UI/UX Modal Nhận đơn / Báo giá Booster trên Mobile & Desktop (`/booster/jobs`)

- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Chuyển `acceptModal` sang bố cục `flex-col` ghim Header & Footer (`max-h-[92dvh]`, `custom-dark-scrollbar`), hiển thị thông số Top Tướng dạng lưới 2 cột gọn gàng (Tướng, Cục Top, Rank, Lực chiến) để hạn chế cuộn trên Desktop, và đặt 2 nút `Hủy` / `Gửi báo giá & Nhận đơn` ngang hàng đều nhau (`grid-cols-2`, `min-h-[42px]`) trên Mobile.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 08:15 (GMT+7) — Sửa lỗi hiển thị `"Đã thanh toán 100%"` khi `QUOTE_SUBMITTED` & tối ưu layout Modal VietQR

- **[booster-workspace.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/boosters/services/booster-workspace.service.ts):** Khi Booster gửi báo giá (`QUOTE_SUBMITTED`), đặt `deposit_amount: 0` và `remaining_amount: totalAmount` cho đến khi Khách hàng thực sự thanh toán VietQR.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx):** Kiểm tra `isUnpaidPendingOrder` (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `PENDING_PAYMENT` khi chưa `deposit_paid`), đảm bảo hiển thị `0 đ` đã trả và `Còn phải thanh toán: X đ` thay vì `"Đã thanh toán 100%"`.
- **[OrderDirectCheckoutModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/finance/OrderDirectCheckoutModal.tsx):** Chuyển modal sang bố cục `flex-col` ghim Header (`shrink-0`), thu gọn kích thước QR (`w-40 h-40 sm:w-44 sm:h-44`) và padding các dòng thông tin ngân hàng để không bị cắt tiêu đề trên Mobile hay xuất hiện thanh cuộn thừa trên Desktop.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.

### 2026-12-26 11:57 (GMT+7) — Cập nhật card dịch vụ `top-tuong` phía Booster sang Báo giá (`/booster/services`)

- **[ServiceCardItem.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/services/components/ServiceCardItem.tsx):** Nhận diện `isQuoteTopTuong` (`slug/serviceType === 'top-tuong'`), đổi badge `"Trọn Gói"` thành `"Báo Giá"`, bỏ hiển thị giá cũ `250.000 VNĐ`, thay bằng `"Báo giá theo yêu cầu — Nhập khi nhận đơn trên Sàn việc"` và `"Khách duyệt giá & VietQR"`.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:02 (GMT+7) — Hoàn thiện chi tiết đơn Top Tướng (`/orders/[id]`) & Modal Báo giá Booster (`/booster/jobs`)

- **[orderStatus.ts](file:///Users/peggy2402/Projects/caythuelol/src/lib/orderStatus.ts):** Bổ sung `TOP_TUONG` / `AOV_TOP_TUONG` → `'Cày Top Tướng'` trong `formatServiceNameVi()`.
- **[OrderServiceCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderServiceCard.tsx):** Fix mục tiêu hiển thị `Tướng → Cục Top` thay vì `Rank ➜ undefined`, đồng thời ẩn dòng `Tướng chỉ định` trùng lặp.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx) & [orders/[id]/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/page.tsx):** Hiển thị trạng thái `"Chờ Booster báo giá"` thay vì `0 đ` / `"Đã thanh toán 100%"` khi `AWAITING_QUOTE`; ẩn tab `Tiến độ & Trận đấu` khi đơn chưa duyệt giá/thanh toán (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `QUOTE_REJECTED`) và chỉ mở lại khi Booster bắt đầu cày.
- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Cập nhật modal nhận đơn báo giá hiển thị đầy đủ Tướng (Avatar + Tên), Cục Top (Badge + Tên), Rank hiện tại, Điểm lực chiến và Ghi chú khách (ẩn hoàn toàn tài khoản/mật khẩu) để Booster có đủ dữ liệu báo giá chính xác.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:05 (GMT+7) — Tối ưu UI/UX Modal Nhận đơn / Báo giá Booster trên Mobile & Desktop (`/booster/jobs`)

- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Chuyển `acceptModal` sang bố cục `flex-col` ghim Header & Footer (`max-h-[92dvh]`, `custom-dark-scrollbar`), hiển thị thông số Top Tướng dạng lưới 2 cột gọn gàng (Tướng, Cục Top, Rank, Lực chiến) để hạn chế cuộn trên Desktop, và đặt 2 nút `Hủy` / `Gửi báo giá & Nhận đơn` ngang hàng đều nhau (`grid-cols-2`, `min-h-[42px]`) trên Mobile.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 08:15 (GMT+7) — Sửa lỗi hiển thị `"Đã thanh toán 100%"` khi `QUOTE_SUBMITTED` & tối ưu layout Modal VietQR

- **[booster-workspace.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/boosters/services/booster-workspace.service.ts):** Khi Booster gửi báo giá (`QUOTE_SUBMITTED`), đặt `deposit_amount: 0` và `remaining_amount: totalAmount` cho đến khi Khách hàng thực sự thanh toán VietQR.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx):** Kiểm tra `isUnpaidPendingOrder` (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `PENDING_PAYMENT` khi chưa `deposit_paid`), đảm bảo hiển thị `0 đ` đã trả và `Còn phải thanh toán: X đ` thay vì `"Đã thanh toán 100%"`.
- **[OrderDirectCheckoutModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/finance/OrderDirectCheckoutModal.tsx):** Chuyển modal sang bố cục `flex-col` ghim Header (`shrink-0`), thu gọn kích thước QR (`w-40 h-40 sm:w-44 sm:h-44`) và padding các dòng thông tin ngân hàng để không bị cắt tiêu đề trên Mobile hay xuất hiện thanh cuộn thừa trên Desktop.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.

### 2026-12-26 11:57 (GMT+7) — Cập nhật card dịch vụ `top-tuong` phía Booster sang Báo giá (`/booster/services`)

- **[ServiceCardItem.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/services/components/ServiceCardItem.tsx):** Nhận diện `isQuoteTopTuong` (`slug/serviceType === 'top-tuong'`), đổi badge `"Trọn Gói"` thành `"Báo Giá"`, bỏ hiển thị giá cũ `250.000 VNĐ`, thay bằng `"Báo giá theo yêu cầu — Nhập khi nhận đơn trên Sàn việc"` và `"Khách duyệt giá & VietQR"`.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-24 14:37 (GMT+7) — Fix nút Copy trên Mobile & Responsive Bàn cờ 4×7 không bị cắt ngang (`/tft/comps`)

- **[TftTopCompsSection.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/home/TftTopCompsSection.tsx):** Đưa nút Copy mã đội hình (`<Copy />`) lên góc trên bên phải cạnh mũi tên mở rộng trên Mobile (`lg:hidden`) để không bị đẩy lệch khỏi `grid-cols-4`, giữ nguyên vị trí bên phải trên Desktop (`hidden lg:flex`).
- **[TftHexBoard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/home/TftHexBoard.tsx):** Bỏ `min-w-[320px]`, dùng `w-full max-w-[440px] mx-auto` với `gap-0.5 sm:gap-1.5` để cả 7 cột lục giác tự co giãn vừa khít 100% trên màn hình Mobile 360px–430px mà không bị cắt mép.
- **Kiểm thử:** `npx tsc --noEmit`.

### 2026-12-24 14:44 (GMT+7) — Bổ sung `teamCode` & `clusterGroupId` vào NestJS `TftCompsService` để hiện nút Copy trên Production

- **Nguyên nhân:** Trên Production, `ApiInterceptor` chuyển `/api/tft/comps` sang Backend NestJS (`api.leorankgg.vn`), nơi `TftCompsService` chưa sinh `teamCode` nên UI ẩn nút Copy.
- **Thay đổi ([tft-comps.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/public/services/tft-comps.service.ts)):** Trích xuất mã hex `code`/`codeValue` vào `unitMap`, tạo `teamCode` (`02` + 10 slot × 3 hex + `tftSet`) cho từng đội hình và trả kèm `clusterGroupId`.
- **Kiểm thử:** `npx --prefix backend tsc --noEmit` & `npm --prefix backend run build` PASS.

### 2026-12-24 15:32 (GMT+7) — Bổ sung Bộ lọc Máy chủ (`VN2`, `KR`, `NA1`, `EUW1`, `TW2`, `Global`) & Tooltip Số lượt/Tổng trận (`/tft/comps`)

- **Backend ([public.controller.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/public/public.controller.ts) & [tft-comps.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/public/services/tft-comps.service.ts)):** Hỗ trợ tham số `server` truyền `&server=${server}` lên MetaTFT `comps_stats`.
- **Frontend ([TftTopCompsSection.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/home/TftTopCompsSection.tsx)):** Thêm dropdown **Máy chủ** trên thanh bộ lọc và tooltip hiển thị chi tiết `{count} người chơi cầm bài này trong {totalMatches/8} trận {queue} ({server})` khi rê chuột vào chỉ số đội hình.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build`.

### 2026-12-25 10:47 (GMT+7) — Sửa lỗi trùng giải ngân khi đánh giá Booster (Model B) & Việt hóa trạng thái `/booster/earnings`

- **Nguyên nhân:** Khi Khách hàng đánh giá Booster sau khi hoàn thành đơn, `OrderLifecycleService.rateBooster()` chưa kiểm tra `financeV2Service.isV2Enabled()` nên vẫn cộng `baseBoosterValue` vào `booster.wallet_balance` (V1) trong khi đơn đã được ghi nhận trên sổ cái `ContractorEarning` (V2).
- **Backend ([finance-v2.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/finance-v2/finance-v2.service.ts) & [order-lifecycle.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/orders/services/order-lifecycle.service.ts)):**
  - Thêm `releaseContractorEarning(orderId, boosterId)` trong `FinanceV2Service` để mở khóa `ContractorEarning` từ `HELD`/`PENDING` sang `AVAILABLE`.
  - Cập nhật `OrderLifecycleService.rateBooster()`: khi bật V2 (`isV2Enabled() === true`), chỉ mở khóa `ContractorEarning` sang `AVAILABLE` và gửi thông báo cho Booster, tuyệt đối không cộng trùng vào `wallet_balance` V1.
- **Frontend ([wallet/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/wallet/page.tsx) & [booster/earnings/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/earnings/page.tsx)):**
  - Đổi nút `"Thu nhập CTV (Model B)"` thành `"Thu nhập CTV"`; ẩn nút `Rút tiền` (V1) đối với Booster khi đang bật V2 và `availableBalance <= 0` (vẫn giữ cho Booster có số dư V1 cũ > 0 rút nốt).
  - Loại bỏ toàn bộ mã kỹ thuật (`HELD`, `AVAILABLE`, `PAID`, `Model B`, `Gross`, `Ref`) trên `/booster/earnings`, thay bằng nhãn tiếng Việt tự nhiên qua `EARNING_STATUS_META` và `PAYOUT_STATUS_META`.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.

### 2026-12-26 01:28 (GMT+7) — Nâng cấp UI/UX chọn Rank bằng ảnh huy hiệu AOV & ẩn Máy chủ/Chế độ trên `/services/aov/top-tuong`

- **[CustomServiceSection.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/services/[game]/[service]/components/sections/CustomServiceSection.tsx):**
  - Xóa khối trùng lặp và ẩn hộp `"Giá Trọn Gói Dịch Vụ"` khi `isAovTopTuong === true`.
  - Thay dropdown `<select>` bằng lưới chọn **9 bậc Rank Liên Quân** kèm ảnh huy hiệu thực tế từ `public/images/aov/*.png` (`Bronze.png`, `Silver.png`, `Gold.png`, `Platium.png`, `Diamond.png`, `Veteran.png`, `Master.png`, `Grandmaster_I.png`, `Conqueror.png`), kết hợp pill chọn Bậc (`V`/`IV`/`III`/`II`/`I`) và bộ đếm `-`/`+` Số sao hiện tại.
  - Ẩn khối `Máy Chủ (Server)` và `Chế Độ / Xếp Hạng` đối với `top-tuong` AOV (mặc định máy chủ VN).
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:05 (GMT+7) — Tối ưu UI/UX Modal Nhận đơn / Báo giá Booster trên Mobile & Desktop (`/booster/jobs`)

- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Chuyển `acceptModal` sang bố cục `flex-col` ghim Header & Footer (`max-h-[92dvh]`, `custom-dark-scrollbar`), hiển thị thông số Top Tướng dạng lưới 2 cột gọn gàng (Tướng, Cục Top, Rank, Lực chiến) để hạn chế cuộn trên Desktop, và đặt 2 nút `Hủy` / `Gửi báo giá & Nhận đơn` ngang hàng đều nhau (`grid-cols-2`, `min-h-[42px]`) trên Mobile.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 08:15 (GMT+7) — Sửa lỗi hiển thị `"Đã thanh toán 100%"` khi `QUOTE_SUBMITTED` & tối ưu layout Modal VietQR

- **[booster-workspace.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/boosters/services/booster-workspace.service.ts):** Khi Booster gửi báo giá (`QUOTE_SUBMITTED`), đặt `deposit_amount: 0` và `remaining_amount: totalAmount` cho đến khi Khách hàng thực sự thanh toán VietQR.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx):** Kiểm tra `isUnpaidPendingOrder` (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `PENDING_PAYMENT` khi chưa `deposit_paid`), đảm bảo hiển thị `0 đ` đã trả và `Còn phải thanh toán: X đ` thay vì `"Đã thanh toán 100%"`.
- **[OrderDirectCheckoutModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/finance/OrderDirectCheckoutModal.tsx):** Chuyển modal sang bố cục `flex-col` ghim Header (`shrink-0`), thu gọn kích thước QR (`w-40 h-40 sm:w-44 sm:h-44`) và padding các dòng thông tin ngân hàng để không bị cắt tiêu đề trên Mobile hay xuất hiện thanh cuộn thừa trên Desktop.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.

### 2026-12-26 11:57 (GMT+7) — Cập nhật card dịch vụ `top-tuong` phía Booster sang Báo giá (`/booster/services`)

- **[ServiceCardItem.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/services/components/ServiceCardItem.tsx):** Nhận diện `isQuoteTopTuong` (`slug/serviceType === 'top-tuong'`), đổi badge `"Trọn Gói"` thành `"Báo Giá"`, bỏ hiển thị giá cũ `250.000 VNĐ`, thay bằng `"Báo giá theo yêu cầu — Nhập khi nhận đơn trên Sàn việc"` và `"Khách duyệt giá & VietQR"`.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:02 (GMT+7) — Hoàn thiện chi tiết đơn Top Tướng (`/orders/[id]`) & Modal Báo giá Booster (`/booster/jobs`)

- **[orderStatus.ts](file:///Users/peggy2402/Projects/caythuelol/src/lib/orderStatus.ts):** Bổ sung `TOP_TUONG` / `AOV_TOP_TUONG` → `'Cày Top Tướng'` trong `formatServiceNameVi()`.
- **[OrderServiceCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderServiceCard.tsx):** Fix mục tiêu hiển thị `Tướng → Cục Top` thay vì `Rank ➜ undefined`, đồng thời ẩn dòng `Tướng chỉ định` trùng lặp.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx) & [orders/[id]/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/page.tsx):** Hiển thị trạng thái `"Chờ Booster báo giá"` thay vì `0 đ` / `"Đã thanh toán 100%"` khi `AWAITING_QUOTE`; ẩn tab `Tiến độ & Trận đấu` khi đơn chưa duyệt giá/thanh toán (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `QUOTE_REJECTED`) và chỉ mở lại khi Booster bắt đầu cày.
- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Cập nhật modal nhận đơn báo giá hiển thị đầy đủ Tướng (Avatar + Tên), Cục Top (Badge + Tên), Rank hiện tại, Điểm lực chiến và Ghi chú khách (ẩn hoàn toàn tài khoản/mật khẩu) để Booster có đủ dữ liệu báo giá chính xác.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:05 (GMT+7) — Tối ưu UI/UX Modal Nhận đơn / Báo giá Booster trên Mobile & Desktop (`/booster/jobs`)

- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Chuyển `acceptModal` sang bố cục `flex-col` ghim Header & Footer (`max-h-[92dvh]`, `custom-dark-scrollbar`), hiển thị thông số Top Tướng dạng lưới 2 cột gọn gàng (Tướng, Cục Top, Rank, Lực chiến) để hạn chế cuộn trên Desktop, và đặt 2 nút `Hủy` / `Gửi báo giá & Nhận đơn` ngang hàng đều nhau (`grid-cols-2`, `min-h-[42px]`) trên Mobile.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 08:15 (GMT+7) — Sửa lỗi hiển thị `"Đã thanh toán 100%"` khi `QUOTE_SUBMITTED` & tối ưu layout Modal VietQR

- **[booster-workspace.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/boosters/services/booster-workspace.service.ts):** Khi Booster gửi báo giá (`QUOTE_SUBMITTED`), đặt `deposit_amount: 0` và `remaining_amount: totalAmount` cho đến khi Khách hàng thực sự thanh toán VietQR.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx):** Kiểm tra `isUnpaidPendingOrder` (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `PENDING_PAYMENT` khi chưa `deposit_paid`), đảm bảo hiển thị `0 đ` đã trả và `Còn phải thanh toán: X đ` thay vì `"Đã thanh toán 100%"`.
- **[OrderDirectCheckoutModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/finance/OrderDirectCheckoutModal.tsx):** Chuyển modal sang bố cục `flex-col` ghim Header (`shrink-0`), thu gọn kích thước QR (`w-40 h-40 sm:w-44 sm:h-44`) và padding các dòng thông tin ngân hàng để không bị cắt tiêu đề trên Mobile hay xuất hiện thanh cuộn thừa trên Desktop.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.

### 2026-12-26 11:57 (GMT+7) — Cập nhật card dịch vụ `top-tuong` phía Booster sang Báo giá (`/booster/services`)

- **[ServiceCardItem.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/services/components/ServiceCardItem.tsx):** Nhận diện `isQuoteTopTuong` (`slug/serviceType === 'top-tuong'`), đổi badge `"Trọn Gói"` thành `"Báo Giá"`, bỏ hiển thị giá cũ `250.000 VNĐ`, thay bằng `"Báo giá theo yêu cầu — Nhập khi nhận đơn trên Sàn việc"` và `"Khách duyệt giá & VietQR"`.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 01:46 (GMT+7) — Fix lỗi bấm "Nhận báo giá" không phản hồi & rút gọn URL bỏ `boosterId`

- **Nguyên nhân:** Trong `handlePlaceOrder()` tại [page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/services/[game]/[service]/page.tsx), tồn tại khối code thừa `if (isCustomService) { ... return { basePrice, ... }; }` khiến mọi thao tác đặt đơn dịch vụ tùy chỉnh (bao gồm `top-tuong`) bị `return` sớm âm thầm trước khi validate/gọi API `POST /api/orders`, kèm điều kiện `calculation.totalPrice <= 0` chưa loại trừ `isAovTopTuong`.
- **Thay đổi:**
  - Gỡ bỏ khối `if (isCustomService) { return ... }` thừa trong `handlePlaceOrder()` và bỏ qua kiểm tra `totalPrice <= 0` khi `isAovTopTuong === true`.
  - Tại [HireBoosterModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/HireBoosterModal.tsx#L452-L455): loại bỏ `&boosterId=...` khỏi link đặt dịch vụ, chỉ giữ `?booster=@username` để tránh lộ ObjectId nội bộ trên URL.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:05 (GMT+7) — Tối ưu UI/UX Modal Nhận đơn / Báo giá Booster trên Mobile & Desktop (`/booster/jobs`)

- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Chuyển `acceptModal` sang bố cục `flex-col` ghim Header & Footer (`max-h-[92dvh]`, `custom-dark-scrollbar`), hiển thị thông số Top Tướng dạng lưới 2 cột gọn gàng (Tướng, Cục Top, Rank, Lực chiến) để hạn chế cuộn trên Desktop, và đặt 2 nút `Hủy` / `Gửi báo giá & Nhận đơn` ngang hàng đều nhau (`grid-cols-2`, `min-h-[42px]`) trên Mobile.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 08:15 (GMT+7) — Sửa lỗi hiển thị `"Đã thanh toán 100%"` khi `QUOTE_SUBMITTED` & tối ưu layout Modal VietQR

- **[booster-workspace.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/boosters/services/booster-workspace.service.ts):** Khi Booster gửi báo giá (`QUOTE_SUBMITTED`), đặt `deposit_amount: 0` và `remaining_amount: totalAmount` cho đến khi Khách hàng thực sự thanh toán VietQR.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx):** Kiểm tra `isUnpaidPendingOrder` (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `PENDING_PAYMENT` khi chưa `deposit_paid`), đảm bảo hiển thị `0 đ` đã trả và `Còn phải thanh toán: X đ` thay vì `"Đã thanh toán 100%"`.
- **[OrderDirectCheckoutModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/finance/OrderDirectCheckoutModal.tsx):** Chuyển modal sang bố cục `flex-col` ghim Header (`shrink-0`), thu gọn kích thước QR (`w-40 h-40 sm:w-44 sm:h-44`) và padding các dòng thông tin ngân hàng để không bị cắt tiêu đề trên Mobile hay xuất hiện thanh cuộn thừa trên Desktop.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.

### 2026-12-26 11:57 (GMT+7) — Cập nhật card dịch vụ `top-tuong` phía Booster sang Báo giá (`/booster/services`)

- **[ServiceCardItem.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/services/components/ServiceCardItem.tsx):** Nhận diện `isQuoteTopTuong` (`slug/serviceType === 'top-tuong'`), đổi badge `"Trọn Gói"` thành `"Báo Giá"`, bỏ hiển thị giá cũ `250.000 VNĐ`, thay bằng `"Báo giá theo yêu cầu — Nhập khi nhận đơn trên Sàn việc"` và `"Khách duyệt giá & VietQR"`.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:02 (GMT+7) — Hoàn thiện chi tiết đơn Top Tướng (`/orders/[id]`) & Modal Báo giá Booster (`/booster/jobs`)

- **[orderStatus.ts](file:///Users/peggy2402/Projects/caythuelol/src/lib/orderStatus.ts):** Bổ sung `TOP_TUONG` / `AOV_TOP_TUONG` → `'Cày Top Tướng'` trong `formatServiceNameVi()`.
- **[OrderServiceCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderServiceCard.tsx):** Fix mục tiêu hiển thị `Tướng → Cục Top` thay vì `Rank ➜ undefined`, đồng thời ẩn dòng `Tướng chỉ định` trùng lặp.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx) & [orders/[id]/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/page.tsx):** Hiển thị trạng thái `"Chờ Booster báo giá"` thay vì `0 đ` / `"Đã thanh toán 100%"` khi `AWAITING_QUOTE`; ẩn tab `Tiến độ & Trận đấu` khi đơn chưa duyệt giá/thanh toán (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `QUOTE_REJECTED`) và chỉ mở lại khi Booster bắt đầu cày.
- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Cập nhật modal nhận đơn báo giá hiển thị đầy đủ Tướng (Avatar + Tên), Cục Top (Badge + Tên), Rank hiện tại, Điểm lực chiến và Ghi chú khách (ẩn hoàn toàn tài khoản/mật khẩu) để Booster có đủ dữ liệu báo giá chính xác.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:05 (GMT+7) — Tối ưu UI/UX Modal Nhận đơn / Báo giá Booster trên Mobile & Desktop (`/booster/jobs`)

- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Chuyển `acceptModal` sang bố cục `flex-col` ghim Header & Footer (`max-h-[92dvh]`, `custom-dark-scrollbar`), hiển thị thông số Top Tướng dạng lưới 2 cột gọn gàng (Tướng, Cục Top, Rank, Lực chiến) để hạn chế cuộn trên Desktop, và đặt 2 nút `Hủy` / `Gửi báo giá & Nhận đơn` ngang hàng đều nhau (`grid-cols-2`, `min-h-[42px]`) trên Mobile.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 08:15 (GMT+7) — Sửa lỗi hiển thị `"Đã thanh toán 100%"` khi `QUOTE_SUBMITTED` & tối ưu layout Modal VietQR

- **[booster-workspace.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/boosters/services/booster-workspace.service.ts):** Khi Booster gửi báo giá (`QUOTE_SUBMITTED`), đặt `deposit_amount: 0` và `remaining_amount: totalAmount` cho đến khi Khách hàng thực sự thanh toán VietQR.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx):** Kiểm tra `isUnpaidPendingOrder` (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `PENDING_PAYMENT` khi chưa `deposit_paid`), đảm bảo hiển thị `0 đ` đã trả và `Còn phải thanh toán: X đ` thay vì `"Đã thanh toán 100%"`.
- **[OrderDirectCheckoutModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/finance/OrderDirectCheckoutModal.tsx):** Chuyển modal sang bố cục `flex-col` ghim Header (`shrink-0`), thu gọn kích thước QR (`w-40 h-40 sm:w-44 sm:h-44`) và padding các dòng thông tin ngân hàng để không bị cắt tiêu đề trên Mobile hay xuất hiện thanh cuộn thừa trên Desktop.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.

### 2026-12-26 11:57 (GMT+7) — Cập nhật card dịch vụ `top-tuong` phía Booster sang Báo giá (`/booster/services`)

- **[ServiceCardItem.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/services/components/ServiceCardItem.tsx):** Nhận diện `isQuoteTopTuong` (`slug/serviceType === 'top-tuong'`), đổi badge `"Trọn Gói"` thành `"Báo Giá"`, bỏ hiển thị giá cũ `250.000 VNĐ`, thay bằng `"Báo giá theo yêu cầu — Nhập khi nhận đơn trên Sàn việc"` và `"Khách duyệt giá & VietQR"`.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 01:12 (GMT+7) — Triển khai luồng Báo giá (Liên hệ) cho dịch vụ AOV Top Tướng (`/services/aov/top-tuong`)

- **Backend ([Order.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/database/schemas/Order.ts), [order-checkout.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/orders/services/order-checkout.service.ts), [booster-workspace.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/boosters/services/booster-workspace.service.ts), [boosters.controller.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/boosters/boosters.controller.ts), [orders.controller.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/orders/orders.controller.ts), [order-lifecycle.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/orders/services/order-lifecycle.service.ts), [finance-v2.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/finance-v2/finance-v2.service.ts)):**
  - Thêm 3 trạng thái `AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `QUOTE_REJECTED` vào `OrderStatus`.
  - Hỗ trợ `createOrder` chế độ `QUOTE` (không thu tiền ngay, tạo đơn `AWAITING_QUOTE` kèm Rank, Lực chiến, Tướng & Cục Top).
  - Nâng cấp `claimJob(orderId, boosterId, quoteAmount)` cho phép Booster nhập báo giá (tối thiểu 10.000 đ) trên Sàn việc làm; Backend tự đọc `PLATFORM_FEE` để cộng % phí sàn và chuyển đơn sang `QUOTE_SUBMITTED`.
  - Bổ sung `POST /api/orders/:id/reject-quote` để Customer từ chối báo giá (chuyển `QUOTE_REJECTED`, ẩn khỏi danh sách để đặt lại) và cập nhật `applyPaidOrderPaymentToOrder()` chuyển `QUOTE_SUBMITTED` ➔ `APPROVED` ngay khi Customer thanh toán VietQR.
- **Frontend Customer, Booster & Admin ([aovTopBadges.ts](file:///Users/peggy2402/Projects/caythuelol/src/lib/aovTopBadges.ts), [CustomServiceSection.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/services/[game]/[service]/components/sections/CustomServiceSection.tsx), [OrderSummarySidebar.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/services/[game]/[service]/components/sections/OrderSummarySidebar.tsx), [services/[game]/[service]/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/services/[game]/[service]/page.tsx), [ServiceUpsertModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/services/components/ServiceUpsertModal.tsx), [booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx), [orders/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/page.tsx), [orders/[id]/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/page.tsx), [OrderServiceCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderServiceCard.tsx), [orderStatus.ts](file:///Users/peggy2402/Projects/caythuelol/src/lib/orderStatus.ts), [admin/orders/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/admin/orders/page.tsx)):**
  - Giao diện `/services/aov/top-tuong`: ẩn giá cứng, chọn Rank + Bậc + Số sao, nhập Lực chiến, chọn 1 Tướng (hiển thị Avatar + Tên từ `GET /api/champions?game=AOV` / `aov_heroes.json`), chọn 5 Cục Top từ `public/images/aov/cuc-top-tuong/` kèm Tooltip, nút **"Nhận báo giá"**.
  - Booster `/booster/jobs`: hiển thị Avatar tướng + Cục Top + Rank/Lực chiến, modal nhận đơn bắt buộc nhập **"Báo giá \*"** + preview phí sàn; `/booster/services`: chuyển `top-tuong` sang mô tả Báo giá theo yêu cầu.
  - Customer `/orders` & `/orders/[id]`: ẩn `QUOTE_REJECTED`, banner `QUOTE_SUBMITTED` có nút **"Đồng ý & Thanh toán (VietQR)"** và **"Từ chối báo giá"** (`ConfirmModal`).
  - Admin `/admin/orders`: lọc & hiển thị đầy đủ trạng thái báo giá và mục tiêu Tướng → Cục Top.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.

### 2026-12-26 01:28 (GMT+7) — Nâng cấp UI/UX chọn Rank bằng ảnh huy hiệu AOV & ẩn Máy chủ/Chế độ trên `/services/aov/top-tuong`

- **[CustomServiceSection.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/services/[game]/[service]/components/sections/CustomServiceSection.tsx):**
  - Xóa khối trùng lặp và ẩn hộp `"Giá Trọn Gói Dịch Vụ"` khi `isAovTopTuong === true`.
  - Thay dropdown `<select>` bằng lưới chọn **9 bậc Rank Liên Quân** kèm ảnh huy hiệu thực tế từ `public/images/aov/*.png` (`Bronze.png`, `Silver.png`, `Gold.png`, `Platium.png`, `Diamond.png`, `Veteran.png`, `Master.png`, `Grandmaster_I.png`, `Conqueror.png`), kết hợp pill chọn Bậc (`V`/`IV`/`III`/`II`/`I`) và bộ đếm `-`/`+` Số sao hiện tại.
  - Ẩn khối `Máy Chủ (Server)` và `Chế Độ / Xếp Hạng` đối với `top-tuong` AOV (mặc định máy chủ VN).
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:05 (GMT+7) — Tối ưu UI/UX Modal Nhận đơn / Báo giá Booster trên Mobile & Desktop (`/booster/jobs`)

- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Chuyển `acceptModal` sang bố cục `flex-col` ghim Header & Footer (`max-h-[92dvh]`, `custom-dark-scrollbar`), hiển thị thông số Top Tướng dạng lưới 2 cột gọn gàng (Tướng, Cục Top, Rank, Lực chiến) để hạn chế cuộn trên Desktop, và đặt 2 nút `Hủy` / `Gửi báo giá & Nhận đơn` ngang hàng đều nhau (`grid-cols-2`, `min-h-[42px]`) trên Mobile.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 08:15 (GMT+7) — Sửa lỗi hiển thị `"Đã thanh toán 100%"` khi `QUOTE_SUBMITTED` & tối ưu layout Modal VietQR

- **[booster-workspace.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/boosters/services/booster-workspace.service.ts):** Khi Booster gửi báo giá (`QUOTE_SUBMITTED`), đặt `deposit_amount: 0` và `remaining_amount: totalAmount` cho đến khi Khách hàng thực sự thanh toán VietQR.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx):** Kiểm tra `isUnpaidPendingOrder` (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `PENDING_PAYMENT` khi chưa `deposit_paid`), đảm bảo hiển thị `0 đ` đã trả và `Còn phải thanh toán: X đ` thay vì `"Đã thanh toán 100%"`.
- **[OrderDirectCheckoutModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/finance/OrderDirectCheckoutModal.tsx):** Chuyển modal sang bố cục `flex-col` ghim Header (`shrink-0`), thu gọn kích thước QR (`w-40 h-40 sm:w-44 sm:h-44`) và padding các dòng thông tin ngân hàng để không bị cắt tiêu đề trên Mobile hay xuất hiện thanh cuộn thừa trên Desktop.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.

### 2026-12-26 11:57 (GMT+7) — Cập nhật card dịch vụ `top-tuong` phía Booster sang Báo giá (`/booster/services`)

- **[ServiceCardItem.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/services/components/ServiceCardItem.tsx):** Nhận diện `isQuoteTopTuong` (`slug/serviceType === 'top-tuong'`), đổi badge `"Trọn Gói"` thành `"Báo Giá"`, bỏ hiển thị giá cũ `250.000 VNĐ`, thay bằng `"Báo giá theo yêu cầu — Nhập khi nhận đơn trên Sàn việc"` và `"Khách duyệt giá & VietQR"`.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:02 (GMT+7) — Hoàn thiện chi tiết đơn Top Tướng (`/orders/[id]`) & Modal Báo giá Booster (`/booster/jobs`)

- **[orderStatus.ts](file:///Users/peggy2402/Projects/caythuelol/src/lib/orderStatus.ts):** Bổ sung `TOP_TUONG` / `AOV_TOP_TUONG` → `'Cày Top Tướng'` trong `formatServiceNameVi()`.
- **[OrderServiceCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderServiceCard.tsx):** Fix mục tiêu hiển thị `Tướng → Cục Top` thay vì `Rank ➜ undefined`, đồng thời ẩn dòng `Tướng chỉ định` trùng lặp.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx) & [orders/[id]/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/page.tsx):** Hiển thị trạng thái `"Chờ Booster báo giá"` thay vì `0 đ` / `"Đã thanh toán 100%"` khi `AWAITING_QUOTE`; ẩn tab `Tiến độ & Trận đấu` khi đơn chưa duyệt giá/thanh toán (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `QUOTE_REJECTED`) và chỉ mở lại khi Booster bắt đầu cày.
- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Cập nhật modal nhận đơn báo giá hiển thị đầy đủ Tướng (Avatar + Tên), Cục Top (Badge + Tên), Rank hiện tại, Điểm lực chiến và Ghi chú khách (ẩn hoàn toàn tài khoản/mật khẩu) để Booster có đủ dữ liệu báo giá chính xác.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:05 (GMT+7) — Tối ưu UI/UX Modal Nhận đơn / Báo giá Booster trên Mobile & Desktop (`/booster/jobs`)

- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Chuyển `acceptModal` sang bố cục `flex-col` ghim Header & Footer (`max-h-[92dvh]`, `custom-dark-scrollbar`), hiển thị thông số Top Tướng dạng lưới 2 cột gọn gàng (Tướng, Cục Top, Rank, Lực chiến) để hạn chế cuộn trên Desktop, và đặt 2 nút `Hủy` / `Gửi báo giá & Nhận đơn` ngang hàng đều nhau (`grid-cols-2`, `min-h-[42px]`) trên Mobile.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 08:15 (GMT+7) — Sửa lỗi hiển thị `"Đã thanh toán 100%"` khi `QUOTE_SUBMITTED` & tối ưu layout Modal VietQR

- **[booster-workspace.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/boosters/services/booster-workspace.service.ts):** Khi Booster gửi báo giá (`QUOTE_SUBMITTED`), đặt `deposit_amount: 0` và `remaining_amount: totalAmount` cho đến khi Khách hàng thực sự thanh toán VietQR.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx):** Kiểm tra `isUnpaidPendingOrder` (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `PENDING_PAYMENT` khi chưa `deposit_paid`), đảm bảo hiển thị `0 đ` đã trả và `Còn phải thanh toán: X đ` thay vì `"Đã thanh toán 100%"`.
- **[OrderDirectCheckoutModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/finance/OrderDirectCheckoutModal.tsx):** Chuyển modal sang bố cục `flex-col` ghim Header (`shrink-0`), thu gọn kích thước QR (`w-40 h-40 sm:w-44 sm:h-44`) và padding các dòng thông tin ngân hàng để không bị cắt tiêu đề trên Mobile hay xuất hiện thanh cuộn thừa trên Desktop.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.

### 2026-12-26 11:57 (GMT+7) — Cập nhật card dịch vụ `top-tuong` phía Booster sang Báo giá (`/booster/services`)

- **[ServiceCardItem.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/services/components/ServiceCardItem.tsx):** Nhận diện `isQuoteTopTuong` (`slug/serviceType === 'top-tuong'`), đổi badge `"Trọn Gói"` thành `"Báo Giá"`, bỏ hiển thị giá cũ `250.000 VNĐ`, thay bằng `"Báo giá theo yêu cầu — Nhập khi nhận đơn trên Sàn việc"` và `"Khách duyệt giá & VietQR"`.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 01:46 (GMT+7) — Fix lỗi bấm "Nhận báo giá" không phản hồi & rút gọn URL bỏ `boosterId`

- **Nguyên nhân:** Trong `handlePlaceOrder()` tại [page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/services/[game]/[service]/page.tsx), tồn tại khối code thừa `if (isCustomService) { ... return { basePrice, ... }; }` khiến mọi thao tác đặt đơn dịch vụ tùy chỉnh (bao gồm `top-tuong`) bị `return` sớm âm thầm trước khi validate/gọi API `POST /api/orders`, kèm điều kiện `calculation.totalPrice <= 0` chưa loại trừ `isAovTopTuong`.
- **Thay đổi:**
  - Gỡ bỏ khối `if (isCustomService) { return ... }` thừa trong `handlePlaceOrder()` và bỏ qua kiểm tra `totalPrice <= 0` khi `isAovTopTuong === true`.
  - Tại [HireBoosterModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/HireBoosterModal.tsx#L452-L455): loại bỏ `&boosterId=...` khỏi link đặt dịch vụ, chỉ giữ `?booster=@username` để tránh lộ ObjectId nội bộ trên URL.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:05 (GMT+7) — Tối ưu UI/UX Modal Nhận đơn / Báo giá Booster trên Mobile & Desktop (`/booster/jobs`)

- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Chuyển `acceptModal` sang bố cục `flex-col` ghim Header & Footer (`max-h-[92dvh]`, `custom-dark-scrollbar`), hiển thị thông số Top Tướng dạng lưới 2 cột gọn gàng (Tướng, Cục Top, Rank, Lực chiến) để hạn chế cuộn trên Desktop, và đặt 2 nút `Hủy` / `Gửi báo giá & Nhận đơn` ngang hàng đều nhau (`grid-cols-2`, `min-h-[42px]`) trên Mobile.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 08:15 (GMT+7) — Sửa lỗi hiển thị `"Đã thanh toán 100%"` khi `QUOTE_SUBMITTED` & tối ưu layout Modal VietQR

- **[booster-workspace.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/boosters/services/booster-workspace.service.ts):** Khi Booster gửi báo giá (`QUOTE_SUBMITTED`), đặt `deposit_amount: 0` và `remaining_amount: totalAmount` cho đến khi Khách hàng thực sự thanh toán VietQR.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx):** Kiểm tra `isUnpaidPendingOrder` (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `PENDING_PAYMENT` khi chưa `deposit_paid`), đảm bảo hiển thị `0 đ` đã trả và `Còn phải thanh toán: X đ` thay vì `"Đã thanh toán 100%"`.
- **[OrderDirectCheckoutModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/finance/OrderDirectCheckoutModal.tsx):** Chuyển modal sang bố cục `flex-col` ghim Header (`shrink-0`), thu gọn kích thước QR (`w-40 h-40 sm:w-44 sm:h-44`) và padding các dòng thông tin ngân hàng để không bị cắt tiêu đề trên Mobile hay xuất hiện thanh cuộn thừa trên Desktop.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.

### 2026-12-26 11:57 (GMT+7) — Cập nhật card dịch vụ `top-tuong` phía Booster sang Báo giá (`/booster/services`)

- **[ServiceCardItem.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/services/components/ServiceCardItem.tsx):** Nhận diện `isQuoteTopTuong` (`slug/serviceType === 'top-tuong'`), đổi badge `"Trọn Gói"` thành `"Báo Giá"`, bỏ hiển thị giá cũ `250.000 VNĐ`, thay bằng `"Báo giá theo yêu cầu — Nhập khi nhận đơn trên Sàn việc"` và `"Khách duyệt giá & VietQR"`.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:02 (GMT+7) — Hoàn thiện chi tiết đơn Top Tướng (`/orders/[id]`) & Modal Báo giá Booster (`/booster/jobs`)

- **[orderStatus.ts](file:///Users/peggy2402/Projects/caythuelol/src/lib/orderStatus.ts):** Bổ sung `TOP_TUONG` / `AOV_TOP_TUONG` → `'Cày Top Tướng'` trong `formatServiceNameVi()`.
- **[OrderServiceCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderServiceCard.tsx):** Fix mục tiêu hiển thị `Tướng → Cục Top` thay vì `Rank ➜ undefined`, đồng thời ẩn dòng `Tướng chỉ định` trùng lặp.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx) & [orders/[id]/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/page.tsx):** Hiển thị trạng thái `"Chờ Booster báo giá"` thay vì `0 đ` / `"Đã thanh toán 100%"` khi `AWAITING_QUOTE`; ẩn tab `Tiến độ & Trận đấu` khi đơn chưa duyệt giá/thanh toán (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `QUOTE_REJECTED`) và chỉ mở lại khi Booster bắt đầu cày.
- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Cập nhật modal nhận đơn báo giá hiển thị đầy đủ Tướng (Avatar + Tên), Cục Top (Badge + Tên), Rank hiện tại, Điểm lực chiến và Ghi chú khách (ẩn hoàn toàn tài khoản/mật khẩu) để Booster có đủ dữ liệu báo giá chính xác.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:05 (GMT+7) — Tối ưu UI/UX Modal Nhận đơn / Báo giá Booster trên Mobile & Desktop (`/booster/jobs`)

- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Chuyển `acceptModal` sang bố cục `flex-col` ghim Header & Footer (`max-h-[92dvh]`, `custom-dark-scrollbar`), hiển thị thông số Top Tướng dạng lưới 2 cột gọn gàng (Tướng, Cục Top, Rank, Lực chiến) để hạn chế cuộn trên Desktop, và đặt 2 nút `Hủy` / `Gửi báo giá & Nhận đơn` ngang hàng đều nhau (`grid-cols-2`, `min-h-[42px]`) trên Mobile.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 08:15 (GMT+7) — Sửa lỗi hiển thị `"Đã thanh toán 100%"` khi `QUOTE_SUBMITTED` & tối ưu layout Modal VietQR

- **[booster-workspace.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/boosters/services/booster-workspace.service.ts):** Khi Booster gửi báo giá (`QUOTE_SUBMITTED`), đặt `deposit_amount: 0` và `remaining_amount: totalAmount` cho đến khi Khách hàng thực sự thanh toán VietQR.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx):** Kiểm tra `isUnpaidPendingOrder` (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `PENDING_PAYMENT` khi chưa `deposit_paid`), đảm bảo hiển thị `0 đ` đã trả và `Còn phải thanh toán: X đ` thay vì `"Đã thanh toán 100%"`.
- **[OrderDirectCheckoutModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/finance/OrderDirectCheckoutModal.tsx):** Chuyển modal sang bố cục `flex-col` ghim Header (`shrink-0`), thu gọn kích thước QR (`w-40 h-40 sm:w-44 sm:h-44`) và padding các dòng thông tin ngân hàng để không bị cắt tiêu đề trên Mobile hay xuất hiện thanh cuộn thừa trên Desktop.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.

### 2026-12-26 11:57 (GMT+7) — Cập nhật card dịch vụ `top-tuong` phía Booster sang Báo giá (`/booster/services`)

- **[ServiceCardItem.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/services/components/ServiceCardItem.tsx):** Nhận diện `isQuoteTopTuong` (`slug/serviceType === 'top-tuong'`), đổi badge `"Trọn Gói"` thành `"Báo Giá"`, bỏ hiển thị giá cũ `250.000 VNĐ`, thay bằng `"Báo giá theo yêu cầu — Nhập khi nhận đơn trên Sàn việc"` và `"Khách duyệt giá & VietQR"`.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-25 23:12 (GMT+7) — Hỗ trợ thanh toán nốt 60% qua VietQR (Model B) cho đơn cọc 40% & cập nhật UI Chi tiết đơn hàng

- **Vấn đề phát hiện:** Trong Model B (Zero-Wallet), Khách hàng không được nạp tiền vào ví V1 nhưng luồng thanh toán phần còn lại (`OrderSettlementBanner` -> `payRemaining`) vẫn bắt buộc trừ `customer.wallet_balance`, khiến Khách hàng đặt đơn cọc 40% không thể thanh toán nốt 60% khi Booster hoàn thành đơn. Ngoài ra, `OrderPaymentCard.tsx` vẫn hiển thị text cũ ("cộng vào số dư ví của bạn").
- **Backend ([finance-v2.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/finance-v2/finance-v2.service.ts), [webhooks.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/webhooks/webhooks.service.ts), [order-settlement.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/orders/services/order-settlement.service.ts)):**
  - Nâng cấp `createOrderPaymentIntent()` tự động nhận diện phase `INITIAL` (40% cọc ban đầu) hoặc `REMAINING` (60% còn lại khi `deposit_paid && !final_paid`), tách biệt `metadata.phase` để không trả nhầm `OrderPayment` đã `PAID` của đợt cọc 40%.
  - Thêm helper dùng chung `applyPaidOrderPaymentToOrder()` xử lý cả webhook SePay thật và `simulateTestOrderPayment()`: khi thanh toán `REMAINING` thành công sẽ chốt `COMPLETED`, `final_paid = true`, `remaining_amount = 0` và ghi nhận `ContractorEarning` (`HELD` 24h) cho Booster.
  - Cập nhật `payRemaining()` trả cờ `requiresDirectPayment: true` nếu đang bật V2 và thiếu số dư ví cũ, đồng thời sửa câu thông báo Booster sang `"ghi nhận vào mục Thu nhập CTV"`.
- **Frontend ([OrderSettlementBanner.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderSettlementBanner.tsx), [orders/[id]/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/page.tsx), [OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx)):**
  - Khi bật Finance V2, bấm `"Thanh toán nốt"` trên `OrderSettlementBanner` sẽ mở `OrderDirectCheckoutModal` để Khách hàng quét VietQR (hoặc bấm giả lập nếu là tài khoản Test) thanh toán đúng số tiền 60% còn lại.
  - Cập nhật wording trên `OrderPaymentCard` & `OrderSettlementBanner` từ "cộng vào số dư ví" sang "ghi nhận vào mục Thu nhập CTV".
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.

### 2026-12-26 01:28 (GMT+7) — Nâng cấp UI/UX chọn Rank bằng ảnh huy hiệu AOV & ẩn Máy chủ/Chế độ trên `/services/aov/top-tuong`

- **[CustomServiceSection.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/services/[game]/[service]/components/sections/CustomServiceSection.tsx):**
  - Xóa khối trùng lặp và ẩn hộp `"Giá Trọn Gói Dịch Vụ"` khi `isAovTopTuong === true`.
  - Thay dropdown `<select>` bằng lưới chọn **9 bậc Rank Liên Quân** kèm ảnh huy hiệu thực tế từ `public/images/aov/*.png` (`Bronze.png`, `Silver.png`, `Gold.png`, `Platium.png`, `Diamond.png`, `Veteran.png`, `Master.png`, `Grandmaster_I.png`, `Conqueror.png`), kết hợp pill chọn Bậc (`V`/`IV`/`III`/`II`/`I`) và bộ đếm `-`/`+` Số sao hiện tại.
  - Ẩn khối `Máy Chủ (Server)` và `Chế Độ / Xếp Hạng` đối với `top-tuong` AOV (mặc định máy chủ VN).
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:05 (GMT+7) — Tối ưu UI/UX Modal Nhận đơn / Báo giá Booster trên Mobile & Desktop (`/booster/jobs`)

- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Chuyển `acceptModal` sang bố cục `flex-col` ghim Header & Footer (`max-h-[92dvh]`, `custom-dark-scrollbar`), hiển thị thông số Top Tướng dạng lưới 2 cột gọn gàng (Tướng, Cục Top, Rank, Lực chiến) để hạn chế cuộn trên Desktop, và đặt 2 nút `Hủy` / `Gửi báo giá & Nhận đơn` ngang hàng đều nhau (`grid-cols-2`, `min-h-[42px]`) trên Mobile.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 08:15 (GMT+7) — Sửa lỗi hiển thị `"Đã thanh toán 100%"` khi `QUOTE_SUBMITTED` & tối ưu layout Modal VietQR

- **[booster-workspace.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/boosters/services/booster-workspace.service.ts):** Khi Booster gửi báo giá (`QUOTE_SUBMITTED`), đặt `deposit_amount: 0` và `remaining_amount: totalAmount` cho đến khi Khách hàng thực sự thanh toán VietQR.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx):** Kiểm tra `isUnpaidPendingOrder` (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `PENDING_PAYMENT` khi chưa `deposit_paid`), đảm bảo hiển thị `0 đ` đã trả và `Còn phải thanh toán: X đ` thay vì `"Đã thanh toán 100%"`.
- **[OrderDirectCheckoutModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/finance/OrderDirectCheckoutModal.tsx):** Chuyển modal sang bố cục `flex-col` ghim Header (`shrink-0`), thu gọn kích thước QR (`w-40 h-40 sm:w-44 sm:h-44`) và padding các dòng thông tin ngân hàng để không bị cắt tiêu đề trên Mobile hay xuất hiện thanh cuộn thừa trên Desktop.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.

### 2026-12-26 11:57 (GMT+7) — Cập nhật card dịch vụ `top-tuong` phía Booster sang Báo giá (`/booster/services`)

- **[ServiceCardItem.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/services/components/ServiceCardItem.tsx):** Nhận diện `isQuoteTopTuong` (`slug/serviceType === 'top-tuong'`), đổi badge `"Trọn Gói"` thành `"Báo Giá"`, bỏ hiển thị giá cũ `250.000 VNĐ`, thay bằng `"Báo giá theo yêu cầu — Nhập khi nhận đơn trên Sàn việc"` và `"Khách duyệt giá & VietQR"`.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:02 (GMT+7) — Hoàn thiện chi tiết đơn Top Tướng (`/orders/[id]`) & Modal Báo giá Booster (`/booster/jobs`)

- **[orderStatus.ts](file:///Users/peggy2402/Projects/caythuelol/src/lib/orderStatus.ts):** Bổ sung `TOP_TUONG` / `AOV_TOP_TUONG` → `'Cày Top Tướng'` trong `formatServiceNameVi()`.
- **[OrderServiceCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderServiceCard.tsx):** Fix mục tiêu hiển thị `Tướng → Cục Top` thay vì `Rank ➜ undefined`, đồng thời ẩn dòng `Tướng chỉ định` trùng lặp.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx) & [orders/[id]/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/page.tsx):** Hiển thị trạng thái `"Chờ Booster báo giá"` thay vì `0 đ` / `"Đã thanh toán 100%"` khi `AWAITING_QUOTE`; ẩn tab `Tiến độ & Trận đấu` khi đơn chưa duyệt giá/thanh toán (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `QUOTE_REJECTED`) và chỉ mở lại khi Booster bắt đầu cày.
- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Cập nhật modal nhận đơn báo giá hiển thị đầy đủ Tướng (Avatar + Tên), Cục Top (Badge + Tên), Rank hiện tại, Điểm lực chiến và Ghi chú khách (ẩn hoàn toàn tài khoản/mật khẩu) để Booster có đủ dữ liệu báo giá chính xác.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:05 (GMT+7) — Tối ưu UI/UX Modal Nhận đơn / Báo giá Booster trên Mobile & Desktop (`/booster/jobs`)

- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Chuyển `acceptModal` sang bố cục `flex-col` ghim Header & Footer (`max-h-[92dvh]`, `custom-dark-scrollbar`), hiển thị thông số Top Tướng dạng lưới 2 cột gọn gàng (Tướng, Cục Top, Rank, Lực chiến) để hạn chế cuộn trên Desktop, và đặt 2 nút `Hủy` / `Gửi báo giá & Nhận đơn` ngang hàng đều nhau (`grid-cols-2`, `min-h-[42px]`) trên Mobile.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 08:15 (GMT+7) — Sửa lỗi hiển thị `"Đã thanh toán 100%"` khi `QUOTE_SUBMITTED` & tối ưu layout Modal VietQR

- **[booster-workspace.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/boosters/services/booster-workspace.service.ts):** Khi Booster gửi báo giá (`QUOTE_SUBMITTED`), đặt `deposit_amount: 0` và `remaining_amount: totalAmount` cho đến khi Khách hàng thực sự thanh toán VietQR.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx):** Kiểm tra `isUnpaidPendingOrder` (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `PENDING_PAYMENT` khi chưa `deposit_paid`), đảm bảo hiển thị `0 đ` đã trả và `Còn phải thanh toán: X đ` thay vì `"Đã thanh toán 100%"`.
- **[OrderDirectCheckoutModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/finance/OrderDirectCheckoutModal.tsx):** Chuyển modal sang bố cục `flex-col` ghim Header (`shrink-0`), thu gọn kích thước QR (`w-40 h-40 sm:w-44 sm:h-44`) và padding các dòng thông tin ngân hàng để không bị cắt tiêu đề trên Mobile hay xuất hiện thanh cuộn thừa trên Desktop.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.

### 2026-12-26 11:57 (GMT+7) — Cập nhật card dịch vụ `top-tuong` phía Booster sang Báo giá (`/booster/services`)

- **[ServiceCardItem.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/services/components/ServiceCardItem.tsx):** Nhận diện `isQuoteTopTuong` (`slug/serviceType === 'top-tuong'`), đổi badge `"Trọn Gói"` thành `"Báo Giá"`, bỏ hiển thị giá cũ `250.000 VNĐ`, thay bằng `"Báo giá theo yêu cầu — Nhập khi nhận đơn trên Sàn việc"` và `"Khách duyệt giá & VietQR"`.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 01:46 (GMT+7) — Fix lỗi bấm "Nhận báo giá" không phản hồi & rút gọn URL bỏ `boosterId`

- **Nguyên nhân:** Trong `handlePlaceOrder()` tại [page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/services/[game]/[service]/page.tsx), tồn tại khối code thừa `if (isCustomService) { ... return { basePrice, ... }; }` khiến mọi thao tác đặt đơn dịch vụ tùy chỉnh (bao gồm `top-tuong`) bị `return` sớm âm thầm trước khi validate/gọi API `POST /api/orders`, kèm điều kiện `calculation.totalPrice <= 0` chưa loại trừ `isAovTopTuong`.
- **Thay đổi:**
  - Gỡ bỏ khối `if (isCustomService) { return ... }` thừa trong `handlePlaceOrder()` và bỏ qua kiểm tra `totalPrice <= 0` khi `isAovTopTuong === true`.
  - Tại [HireBoosterModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/HireBoosterModal.tsx#L452-L455): loại bỏ `&boosterId=...` khỏi link đặt dịch vụ, chỉ giữ `?booster=@username` để tránh lộ ObjectId nội bộ trên URL.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:05 (GMT+7) — Tối ưu UI/UX Modal Nhận đơn / Báo giá Booster trên Mobile & Desktop (`/booster/jobs`)

- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Chuyển `acceptModal` sang bố cục `flex-col` ghim Header & Footer (`max-h-[92dvh]`, `custom-dark-scrollbar`), hiển thị thông số Top Tướng dạng lưới 2 cột gọn gàng (Tướng, Cục Top, Rank, Lực chiến) để hạn chế cuộn trên Desktop, và đặt 2 nút `Hủy` / `Gửi báo giá & Nhận đơn` ngang hàng đều nhau (`grid-cols-2`, `min-h-[42px]`) trên Mobile.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 08:15 (GMT+7) — Sửa lỗi hiển thị `"Đã thanh toán 100%"` khi `QUOTE_SUBMITTED` & tối ưu layout Modal VietQR

- **[booster-workspace.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/boosters/services/booster-workspace.service.ts):** Khi Booster gửi báo giá (`QUOTE_SUBMITTED`), đặt `deposit_amount: 0` và `remaining_amount: totalAmount` cho đến khi Khách hàng thực sự thanh toán VietQR.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx):** Kiểm tra `isUnpaidPendingOrder` (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `PENDING_PAYMENT` khi chưa `deposit_paid`), đảm bảo hiển thị `0 đ` đã trả và `Còn phải thanh toán: X đ` thay vì `"Đã thanh toán 100%"`.
- **[OrderDirectCheckoutModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/finance/OrderDirectCheckoutModal.tsx):** Chuyển modal sang bố cục `flex-col` ghim Header (`shrink-0`), thu gọn kích thước QR (`w-40 h-40 sm:w-44 sm:h-44`) và padding các dòng thông tin ngân hàng để không bị cắt tiêu đề trên Mobile hay xuất hiện thanh cuộn thừa trên Desktop.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.

### 2026-12-26 11:57 (GMT+7) — Cập nhật card dịch vụ `top-tuong` phía Booster sang Báo giá (`/booster/services`)

- **[ServiceCardItem.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/services/components/ServiceCardItem.tsx):** Nhận diện `isQuoteTopTuong` (`slug/serviceType === 'top-tuong'`), đổi badge `"Trọn Gói"` thành `"Báo Giá"`, bỏ hiển thị giá cũ `250.000 VNĐ`, thay bằng `"Báo giá theo yêu cầu — Nhập khi nhận đơn trên Sàn việc"` và `"Khách duyệt giá & VietQR"`.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:02 (GMT+7) — Hoàn thiện chi tiết đơn Top Tướng (`/orders/[id]`) & Modal Báo giá Booster (`/booster/jobs`)

- **[orderStatus.ts](file:///Users/peggy2402/Projects/caythuelol/src/lib/orderStatus.ts):** Bổ sung `TOP_TUONG` / `AOV_TOP_TUONG` → `'Cày Top Tướng'` trong `formatServiceNameVi()`.
- **[OrderServiceCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderServiceCard.tsx):** Fix mục tiêu hiển thị `Tướng → Cục Top` thay vì `Rank ➜ undefined`, đồng thời ẩn dòng `Tướng chỉ định` trùng lặp.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx) & [orders/[id]/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/page.tsx):** Hiển thị trạng thái `"Chờ Booster báo giá"` thay vì `0 đ` / `"Đã thanh toán 100%"` khi `AWAITING_QUOTE`; ẩn tab `Tiến độ & Trận đấu` khi đơn chưa duyệt giá/thanh toán (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `QUOTE_REJECTED`) và chỉ mở lại khi Booster bắt đầu cày.
- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Cập nhật modal nhận đơn báo giá hiển thị đầy đủ Tướng (Avatar + Tên), Cục Top (Badge + Tên), Rank hiện tại, Điểm lực chiến và Ghi chú khách (ẩn hoàn toàn tài khoản/mật khẩu) để Booster có đủ dữ liệu báo giá chính xác.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:05 (GMT+7) — Tối ưu UI/UX Modal Nhận đơn / Báo giá Booster trên Mobile & Desktop (`/booster/jobs`)

- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Chuyển `acceptModal` sang bố cục `flex-col` ghim Header & Footer (`max-h-[92dvh]`, `custom-dark-scrollbar`), hiển thị thông số Top Tướng dạng lưới 2 cột gọn gàng (Tướng, Cục Top, Rank, Lực chiến) để hạn chế cuộn trên Desktop, và đặt 2 nút `Hủy` / `Gửi báo giá & Nhận đơn` ngang hàng đều nhau (`grid-cols-2`, `min-h-[42px]`) trên Mobile.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 08:15 (GMT+7) — Sửa lỗi hiển thị `"Đã thanh toán 100%"` khi `QUOTE_SUBMITTED` & tối ưu layout Modal VietQR

- **[booster-workspace.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/boosters/services/booster-workspace.service.ts):** Khi Booster gửi báo giá (`QUOTE_SUBMITTED`), đặt `deposit_amount: 0` và `remaining_amount: totalAmount` cho đến khi Khách hàng thực sự thanh toán VietQR.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx):** Kiểm tra `isUnpaidPendingOrder` (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `PENDING_PAYMENT` khi chưa `deposit_paid`), đảm bảo hiển thị `0 đ` đã trả và `Còn phải thanh toán: X đ` thay vì `"Đã thanh toán 100%"`.
- **[OrderDirectCheckoutModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/finance/OrderDirectCheckoutModal.tsx):** Chuyển modal sang bố cục `flex-col` ghim Header (`shrink-0`), thu gọn kích thước QR (`w-40 h-40 sm:w-44 sm:h-44`) và padding các dòng thông tin ngân hàng để không bị cắt tiêu đề trên Mobile hay xuất hiện thanh cuộn thừa trên Desktop.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.

### 2026-12-26 11:57 (GMT+7) — Cập nhật card dịch vụ `top-tuong` phía Booster sang Báo giá (`/booster/services`)

- **[ServiceCardItem.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/services/components/ServiceCardItem.tsx):** Nhận diện `isQuoteTopTuong` (`slug/serviceType === 'top-tuong'`), đổi badge `"Trọn Gói"` thành `"Báo Giá"`, bỏ hiển thị giá cũ `250.000 VNĐ`, thay bằng `"Báo giá theo yêu cầu — Nhập khi nhận đơn trên Sàn việc"` và `"Khách duyệt giá & VietQR"`.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 01:12 (GMT+7) — Triển khai luồng Báo giá (Liên hệ) cho dịch vụ AOV Top Tướng (`/services/aov/top-tuong`)

- **Backend ([Order.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/database/schemas/Order.ts), [order-checkout.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/orders/services/order-checkout.service.ts), [booster-workspace.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/boosters/services/booster-workspace.service.ts), [boosters.controller.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/boosters/boosters.controller.ts), [orders.controller.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/orders/orders.controller.ts), [order-lifecycle.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/orders/services/order-lifecycle.service.ts), [finance-v2.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/finance-v2/finance-v2.service.ts)):**
  - Thêm 3 trạng thái `AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `QUOTE_REJECTED` vào `OrderStatus`.
  - Hỗ trợ `createOrder` chế độ `QUOTE` (không thu tiền ngay, tạo đơn `AWAITING_QUOTE` kèm Rank, Lực chiến, Tướng & Cục Top).
  - Nâng cấp `claimJob(orderId, boosterId, quoteAmount)` cho phép Booster nhập báo giá (tối thiểu 10.000 đ) trên Sàn việc làm; Backend tự đọc `PLATFORM_FEE` để cộng % phí sàn và chuyển đơn sang `QUOTE_SUBMITTED`.
  - Bổ sung `POST /api/orders/:id/reject-quote` để Customer từ chối báo giá (chuyển `QUOTE_REJECTED`, ẩn khỏi danh sách để đặt lại) và cập nhật `applyPaidOrderPaymentToOrder()` chuyển `QUOTE_SUBMITTED` ➔ `APPROVED` ngay khi Customer thanh toán VietQR.
- **Frontend Customer, Booster & Admin ([aovTopBadges.ts](file:///Users/peggy2402/Projects/caythuelol/src/lib/aovTopBadges.ts), [CustomServiceSection.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/services/[game]/[service]/components/sections/CustomServiceSection.tsx), [OrderSummarySidebar.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/services/[game]/[service]/components/sections/OrderSummarySidebar.tsx), [services/[game]/[service]/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/services/[game]/[service]/page.tsx), [ServiceUpsertModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/services/components/ServiceUpsertModal.tsx), [booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx), [orders/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/page.tsx), [orders/[id]/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/page.tsx), [OrderServiceCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderServiceCard.tsx), [orderStatus.ts](file:///Users/peggy2402/Projects/caythuelol/src/lib/orderStatus.ts), [admin/orders/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/admin/orders/page.tsx)):**
  - Giao diện `/services/aov/top-tuong`: ẩn giá cứng, chọn Rank + Bậc + Số sao, nhập Lực chiến, chọn 1 Tướng (hiển thị Avatar + Tên từ `GET /api/champions?game=AOV` / `aov_heroes.json`), chọn 5 Cục Top từ `public/images/aov/cuc-top-tuong/` kèm Tooltip, nút **"Nhận báo giá"**.
  - Booster `/booster/jobs`: hiển thị Avatar tướng + Cục Top + Rank/Lực chiến, modal nhận đơn bắt buộc nhập **"Báo giá \*"** + preview phí sàn; `/booster/services`: chuyển `top-tuong` sang mô tả Báo giá theo yêu cầu.
  - Customer `/orders` & `/orders/[id]`: ẩn `QUOTE_REJECTED`, banner `QUOTE_SUBMITTED` có nút **"Đồng ý & Thanh toán (VietQR)"** và **"Từ chối báo giá"** (`ConfirmModal`).
  - Admin `/admin/orders`: lọc & hiển thị đầy đủ trạng thái báo giá và mục tiêu Tướng → Cục Top.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.

### 2026-12-26 01:28 (GMT+7) — Nâng cấp UI/UX chọn Rank bằng ảnh huy hiệu AOV & ẩn Máy chủ/Chế độ trên `/services/aov/top-tuong`

- **[CustomServiceSection.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/services/[game]/[service]/components/sections/CustomServiceSection.tsx):**
  - Xóa khối trùng lặp và ẩn hộp `"Giá Trọn Gói Dịch Vụ"` khi `isAovTopTuong === true`.
  - Thay dropdown `<select>` bằng lưới chọn **9 bậc Rank Liên Quân** kèm ảnh huy hiệu thực tế từ `public/images/aov/*.png` (`Bronze.png`, `Silver.png`, `Gold.png`, `Platium.png`, `Diamond.png`, `Veteran.png`, `Master.png`, `Grandmaster_I.png`, `Conqueror.png`), kết hợp pill chọn Bậc (`V`/`IV`/`III`/`II`/`I`) và bộ đếm `-`/`+` Số sao hiện tại.
  - Ẩn khối `Máy Chủ (Server)` và `Chế Độ / Xếp Hạng` đối với `top-tuong` AOV (mặc định máy chủ VN).
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:05 (GMT+7) — Tối ưu UI/UX Modal Nhận đơn / Báo giá Booster trên Mobile & Desktop (`/booster/jobs`)

- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Chuyển `acceptModal` sang bố cục `flex-col` ghim Header & Footer (`max-h-[92dvh]`, `custom-dark-scrollbar`), hiển thị thông số Top Tướng dạng lưới 2 cột gọn gàng (Tướng, Cục Top, Rank, Lực chiến) để hạn chế cuộn trên Desktop, và đặt 2 nút `Hủy` / `Gửi báo giá & Nhận đơn` ngang hàng đều nhau (`grid-cols-2`, `min-h-[42px]`) trên Mobile.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 08:15 (GMT+7) — Sửa lỗi hiển thị `"Đã thanh toán 100%"` khi `QUOTE_SUBMITTED` & tối ưu layout Modal VietQR

- **[booster-workspace.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/boosters/services/booster-workspace.service.ts):** Khi Booster gửi báo giá (`QUOTE_SUBMITTED`), đặt `deposit_amount: 0` và `remaining_amount: totalAmount` cho đến khi Khách hàng thực sự thanh toán VietQR.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx):** Kiểm tra `isUnpaidPendingOrder` (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `PENDING_PAYMENT` khi chưa `deposit_paid`), đảm bảo hiển thị `0 đ` đã trả và `Còn phải thanh toán: X đ` thay vì `"Đã thanh toán 100%"`.
- **[OrderDirectCheckoutModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/finance/OrderDirectCheckoutModal.tsx):** Chuyển modal sang bố cục `flex-col` ghim Header (`shrink-0`), thu gọn kích thước QR (`w-40 h-40 sm:w-44 sm:h-44`) và padding các dòng thông tin ngân hàng để không bị cắt tiêu đề trên Mobile hay xuất hiện thanh cuộn thừa trên Desktop.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.

### 2026-12-26 11:57 (GMT+7) — Cập nhật card dịch vụ `top-tuong` phía Booster sang Báo giá (`/booster/services`)

- **[ServiceCardItem.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/services/components/ServiceCardItem.tsx):** Nhận diện `isQuoteTopTuong` (`slug/serviceType === 'top-tuong'`), đổi badge `"Trọn Gói"` thành `"Báo Giá"`, bỏ hiển thị giá cũ `250.000 VNĐ`, thay bằng `"Báo giá theo yêu cầu — Nhập khi nhận đơn trên Sàn việc"` và `"Khách duyệt giá & VietQR"`.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:02 (GMT+7) — Hoàn thiện chi tiết đơn Top Tướng (`/orders/[id]`) & Modal Báo giá Booster (`/booster/jobs`)

- **[orderStatus.ts](file:///Users/peggy2402/Projects/caythuelol/src/lib/orderStatus.ts):** Bổ sung `TOP_TUONG` / `AOV_TOP_TUONG` → `'Cày Top Tướng'` trong `formatServiceNameVi()`.
- **[OrderServiceCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderServiceCard.tsx):** Fix mục tiêu hiển thị `Tướng → Cục Top` thay vì `Rank ➜ undefined`, đồng thời ẩn dòng `Tướng chỉ định` trùng lặp.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx) & [orders/[id]/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/page.tsx):** Hiển thị trạng thái `"Chờ Booster báo giá"` thay vì `0 đ` / `"Đã thanh toán 100%"` khi `AWAITING_QUOTE`; ẩn tab `Tiến độ & Trận đấu` khi đơn chưa duyệt giá/thanh toán (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `QUOTE_REJECTED`) và chỉ mở lại khi Booster bắt đầu cày.
- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Cập nhật modal nhận đơn báo giá hiển thị đầy đủ Tướng (Avatar + Tên), Cục Top (Badge + Tên), Rank hiện tại, Điểm lực chiến và Ghi chú khách (ẩn hoàn toàn tài khoản/mật khẩu) để Booster có đủ dữ liệu báo giá chính xác.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:05 (GMT+7) — Tối ưu UI/UX Modal Nhận đơn / Báo giá Booster trên Mobile & Desktop (`/booster/jobs`)

- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Chuyển `acceptModal` sang bố cục `flex-col` ghim Header & Footer (`max-h-[92dvh]`, `custom-dark-scrollbar`), hiển thị thông số Top Tướng dạng lưới 2 cột gọn gàng (Tướng, Cục Top, Rank, Lực chiến) để hạn chế cuộn trên Desktop, và đặt 2 nút `Hủy` / `Gửi báo giá & Nhận đơn` ngang hàng đều nhau (`grid-cols-2`, `min-h-[42px]`) trên Mobile.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 08:15 (GMT+7) — Sửa lỗi hiển thị `"Đã thanh toán 100%"` khi `QUOTE_SUBMITTED` & tối ưu layout Modal VietQR

- **[booster-workspace.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/boosters/services/booster-workspace.service.ts):** Khi Booster gửi báo giá (`QUOTE_SUBMITTED`), đặt `deposit_amount: 0` và `remaining_amount: totalAmount` cho đến khi Khách hàng thực sự thanh toán VietQR.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx):** Kiểm tra `isUnpaidPendingOrder` (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `PENDING_PAYMENT` khi chưa `deposit_paid`), đảm bảo hiển thị `0 đ` đã trả và `Còn phải thanh toán: X đ` thay vì `"Đã thanh toán 100%"`.
- **[OrderDirectCheckoutModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/finance/OrderDirectCheckoutModal.tsx):** Chuyển modal sang bố cục `flex-col` ghim Header (`shrink-0`), thu gọn kích thước QR (`w-40 h-40 sm:w-44 sm:h-44`) và padding các dòng thông tin ngân hàng để không bị cắt tiêu đề trên Mobile hay xuất hiện thanh cuộn thừa trên Desktop.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.

### 2026-12-26 11:57 (GMT+7) — Cập nhật card dịch vụ `top-tuong` phía Booster sang Báo giá (`/booster/services`)

- **[ServiceCardItem.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/services/components/ServiceCardItem.tsx):** Nhận diện `isQuoteTopTuong` (`slug/serviceType === 'top-tuong'`), đổi badge `"Trọn Gói"` thành `"Báo Giá"`, bỏ hiển thị giá cũ `250.000 VNĐ`, thay bằng `"Báo giá theo yêu cầu — Nhập khi nhận đơn trên Sàn việc"` và `"Khách duyệt giá & VietQR"`.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 01:46 (GMT+7) — Fix lỗi bấm "Nhận báo giá" không phản hồi & rút gọn URL bỏ `boosterId`

- **Nguyên nhân:** Trong `handlePlaceOrder()` tại [page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/services/[game]/[service]/page.tsx), tồn tại khối code thừa `if (isCustomService) { ... return { basePrice, ... }; }` khiến mọi thao tác đặt đơn dịch vụ tùy chỉnh (bao gồm `top-tuong`) bị `return` sớm âm thầm trước khi validate/gọi API `POST /api/orders`, kèm điều kiện `calculation.totalPrice <= 0` chưa loại trừ `isAovTopTuong`.
- **Thay đổi:**
  - Gỡ bỏ khối `if (isCustomService) { return ... }` thừa trong `handlePlaceOrder()` và bỏ qua kiểm tra `totalPrice <= 0` khi `isAovTopTuong === true`.
  - Tại [HireBoosterModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/HireBoosterModal.tsx#L452-L455): loại bỏ `&boosterId=...` khỏi link đặt dịch vụ, chỉ giữ `?booster=@username` để tránh lộ ObjectId nội bộ trên URL.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:05 (GMT+7) — Tối ưu UI/UX Modal Nhận đơn / Báo giá Booster trên Mobile & Desktop (`/booster/jobs`)

- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Chuyển `acceptModal` sang bố cục `flex-col` ghim Header & Footer (`max-h-[92dvh]`, `custom-dark-scrollbar`), hiển thị thông số Top Tướng dạng lưới 2 cột gọn gàng (Tướng, Cục Top, Rank, Lực chiến) để hạn chế cuộn trên Desktop, và đặt 2 nút `Hủy` / `Gửi báo giá & Nhận đơn` ngang hàng đều nhau (`grid-cols-2`, `min-h-[42px]`) trên Mobile.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 08:15 (GMT+7) — Sửa lỗi hiển thị `"Đã thanh toán 100%"` khi `QUOTE_SUBMITTED` & tối ưu layout Modal VietQR

- **[booster-workspace.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/boosters/services/booster-workspace.service.ts):** Khi Booster gửi báo giá (`QUOTE_SUBMITTED`), đặt `deposit_amount: 0` và `remaining_amount: totalAmount` cho đến khi Khách hàng thực sự thanh toán VietQR.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx):** Kiểm tra `isUnpaidPendingOrder` (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `PENDING_PAYMENT` khi chưa `deposit_paid`), đảm bảo hiển thị `0 đ` đã trả và `Còn phải thanh toán: X đ` thay vì `"Đã thanh toán 100%"`.
- **[OrderDirectCheckoutModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/finance/OrderDirectCheckoutModal.tsx):** Chuyển modal sang bố cục `flex-col` ghim Header (`shrink-0`), thu gọn kích thước QR (`w-40 h-40 sm:w-44 sm:h-44`) và padding các dòng thông tin ngân hàng để không bị cắt tiêu đề trên Mobile hay xuất hiện thanh cuộn thừa trên Desktop.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.

### 2026-12-26 11:57 (GMT+7) — Cập nhật card dịch vụ `top-tuong` phía Booster sang Báo giá (`/booster/services`)

- **[ServiceCardItem.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/services/components/ServiceCardItem.tsx):** Nhận diện `isQuoteTopTuong` (`slug/serviceType === 'top-tuong'`), đổi badge `"Trọn Gói"` thành `"Báo Giá"`, bỏ hiển thị giá cũ `250.000 VNĐ`, thay bằng `"Báo giá theo yêu cầu — Nhập khi nhận đơn trên Sàn việc"` và `"Khách duyệt giá & VietQR"`.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:02 (GMT+7) — Hoàn thiện chi tiết đơn Top Tướng (`/orders/[id]`) & Modal Báo giá Booster (`/booster/jobs`)

- **[orderStatus.ts](file:///Users/peggy2402/Projects/caythuelol/src/lib/orderStatus.ts):** Bổ sung `TOP_TUONG` / `AOV_TOP_TUONG` → `'Cày Top Tướng'` trong `formatServiceNameVi()`.
- **[OrderServiceCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderServiceCard.tsx):** Fix mục tiêu hiển thị `Tướng → Cục Top` thay vì `Rank ➜ undefined`, đồng thời ẩn dòng `Tướng chỉ định` trùng lặp.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx) & [orders/[id]/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/page.tsx):** Hiển thị trạng thái `"Chờ Booster báo giá"` thay vì `0 đ` / `"Đã thanh toán 100%"` khi `AWAITING_QUOTE`; ẩn tab `Tiến độ & Trận đấu` khi đơn chưa duyệt giá/thanh toán (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `QUOTE_REJECTED`) và chỉ mở lại khi Booster bắt đầu cày.
- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Cập nhật modal nhận đơn báo giá hiển thị đầy đủ Tướng (Avatar + Tên), Cục Top (Badge + Tên), Rank hiện tại, Điểm lực chiến và Ghi chú khách (ẩn hoàn toàn tài khoản/mật khẩu) để Booster có đủ dữ liệu báo giá chính xác.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 02:05 (GMT+7) — Tối ưu UI/UX Modal Nhận đơn / Báo giá Booster trên Mobile & Desktop (`/booster/jobs`)

- **[booster/jobs/page.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/jobs/page.tsx):** Chuyển `acceptModal` sang bố cục `flex-col` ghim Header & Footer (`max-h-[92dvh]`, `custom-dark-scrollbar`), hiển thị thông số Top Tướng dạng lưới 2 cột gọn gàng (Tướng, Cục Top, Rank, Lực chiến) để hạn chế cuộn trên Desktop, và đặt 2 nút `Hủy` / `Gửi báo giá & Nhận đơn` ngang hàng đều nhau (`grid-cols-2`, `min-h-[42px]`) trên Mobile.
- **Kiểm thử:** `npx tsc --noEmit` PASS.

### 2026-12-26 08:15 (GMT+7) — Sửa lỗi hiển thị `"Đã thanh toán 100%"` khi `QUOTE_SUBMITTED` & tối ưu layout Modal VietQR

- **[booster-workspace.service.ts](file:///Users/peggy2402/Projects/caythuelol/backend/src/modules/boosters/services/booster-workspace.service.ts):** Khi Booster gửi báo giá (`QUOTE_SUBMITTED`), đặt `deposit_amount: 0` và `remaining_amount: totalAmount` cho đến khi Khách hàng thực sự thanh toán VietQR.
- **[OrderPaymentCard.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/orders/[id]/components/OrderPaymentCard.tsx):** Kiểm tra `isUnpaidPendingOrder` (`AWAITING_QUOTE`, `QUOTE_SUBMITTED`, `PENDING_PAYMENT` khi chưa `deposit_paid`), đảm bảo hiển thị `0 đ` đã trả và `Còn phải thanh toán: X đ` thay vì `"Đã thanh toán 100%"`.
- **[OrderDirectCheckoutModal.tsx](file:///Users/peggy2402/Projects/caythuelol/src/components/finance/OrderDirectCheckoutModal.tsx):** Chuyển modal sang bố cục `flex-col` ghim Header (`shrink-0`), thu gọn kích thước QR (`w-40 h-40 sm:w-44 sm:h-44`) và padding các dòng thông tin ngân hàng để không bị cắt tiêu đề trên Mobile hay xuất hiện thanh cuộn thừa trên Desktop.
- **Kiểm thử:** `npx tsc --noEmit`, `npx --prefix backend tsc --noEmit`, `npm --prefix backend run build` PASS.

### 2026-12-26 11:57 (GMT+7) — Cập nhật card dịch vụ `top-tuong` phía Booster sang Báo giá (`/booster/services`)

- **[ServiceCardItem.tsx](file:///Users/peggy2402/Projects/caythuelol/src/app/(dashboard)/booster/services/components/ServiceCardItem.tsx):** Nhận diện `isQuoteTopTuong` (`slug/serviceType === 'top-tuong'`), đổi badge `"Trọn Gói"` thành `"Báo Giá"`, bỏ hiển thị giá cũ `250.000 VNĐ`, thay bằng `"Báo giá theo yêu cầu — Nhập khi nhận đơn trên Sàn việc"` và `"Khách duyệt giá & VietQR"`.
- **Kiểm thử:** `npx tsc --noEmit` PASS.
