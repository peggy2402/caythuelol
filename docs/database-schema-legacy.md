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
