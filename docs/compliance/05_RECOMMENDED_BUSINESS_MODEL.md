# 05. RECOMMENDED BUSINESS MODEL & TRANSFORMATION ROADMAP

> **Phase 1 — Discovery Deliverable** | Đề xuất phương án chuyển đổi mô hình kinh doanh khả thi và an toàn pháp lý nhất cho **LEORANK GG VIETNAM**.

---

## 1. Khuyến nghị mô hình chuyển đổi

### Lựa chọn ưu tiên (Ngắn & Trung hạn): **MODEL B — Direct Service Provider (Nhà cung cấp dịch vụ trực tiếp + Mạng lưới Booster CTV/Nhà thầu)**
*(Hoặc giữ lộ trình mở rộng sang **Model A** ở giai đoạn 2 sau khi đã hoàn tất Đăng ký Sàn TMĐT Tích đỏ & ký hợp đồng đối tác Trung gian thanh toán/Ngân hàng thu-chi hộ).*

### Vì sao Model B là lựa chọn tối ưu nhất để thoát rủi ro pháp lý ngay lập tức?
1. **Triệt tiêu rủi ro "Trung gian thanh toán không phép" (NĐ 52/2024/NĐ-CP):**
   - Khi Khách hàng thanh toán tiền mua gói dịch vụ **trực tiếp của Công ty LeoRank**, khoản tiền chảy vào tài khoản Công ty (qua SePay/VietQR/VNPay) là **doanh thu hợp pháp của chính Công ty**, không phải hành vi thu hộ – giữ hộ – chi hộ cho bên thứ ba.
2. **Đơn giản hóa thủ tục Bộ Công Thương (`online.gov.vn`):**
   - Chỉ cần thực hiện thủ tục **Thông báo Website TMĐT bán hàng/cung ứng dịch vụ (Tích xanh)** thay vì quy trình thẩm định Đề án Đăng ký Sàn TMĐT (Tích đỏ) kéo dài và yêu cầu khắt khe.
3. **Sổ sách thuế minh bạch, dễ quyết toán:**
   - Doanh thu = Giá trị đơn hàng đã thanh toán (xuất hóa đơn điện tử chuẩn NĐ 123/2020 & NĐ 70/2025).
   - Chi phí = Thù lao chi trả cho Booster theo Hợp đồng CTV/Dịch vụ (khấu trừ thuế TNCN 10% tại nguồn với các lần chi trả từ 2.000.000đ trở lên cho cá nhân không có ĐKKD).
4. **An toàn với điều khoản Nhà phát hành (Riot/Garena):**
   - Kết hợp chuẩn hóa bảng giá của LeoRank để đẩy mạnh các gói dịch vụ **không chia sẻ tài khoản** (Coaching 1-1, Chơi cùng Booster/Duo, Kéo rank không cần mật khẩu) làm sản phẩm chủ lực dài hạn.

---

## 2. Những thay đổi bắt buộc bất kể chọn Model A hay Model B

1. **Thành lập Pháp nhân (Công ty TNHH) & Mở Tài khoản Công ty:**
   - Chấm dứt nhận tiền vào tài khoản cá nhân Admin (`ADMIN_BANK_INFO`).
2. **Loại bỏ hoàn toàn Customer Wallet (Nạp/Rút tự do):**
   - Tắt `POST /api/wallet` (nạp tiền tự do) và chặn `POST /api/wallet/withdraw` đối với role `CUSTOMER`.
   - Chuyển sang **Order-Based Checkout**: Khách chọn dịch vụ ➔ tạo đơn với `paymentReference` duy nhất ➔ quét QR trả đúng số tiền đơn đó ➔ đơn tự động chuyển `PAID`.
   - Hoàn tiền (Refund): Thực hiện hoàn về tài khoản ngân hàng gốc của Khách từ TK Công ty (có chứng từ kế toán), không cộng vào ví rút tự do.
3. **Đổi "Ví Booster" thành Sổ cái Thu nhập / Thù lao (`Seller/Contractor Earnings Ledger`):**
   - Chuyển `wallet_balance` / `pending_balance` sang hệ thống trạng thái rõ ràng: `PENDING` ➔ `HELD` (chờ nghiệm thu) ➔ `AVAILABLE` (đủ điều kiện chi trả) ➔ `PAYOUT_REQUESTED` ➔ `PAID`, không cho Admin sửa số dư tay ngoài sổ cái bất biến.
4. **Sửa toàn bộ công bố pháp lý (`/terms`, `/privacy`, Chính sách hoàn tiền, Quy chế):**
   - Đồng bộ ngôn từ theo mô hình đã chốt (không dùng từ *"ví điện tử"*, không tự nhận là *"sàn giao dịch"* nếu vận hành theo Model B, không cam kết *"escrow"* khi chưa có ngân hàng/TGTT ký quỹ).

---

## 3. Lộ trình chuyển đổi (Gated Phases)

```mermaid
flowchart LR
    P1["Phase 1: Discovery\n(Đã hoàn tất tài liệu kiểm toán)"] --> G1{"Approval Gate 1\nFounder chọn Model A hay B"}
    G1 -->|"Chốt Model"| P2["Phase 2: Pháp nhân & Tài chính\nLập Công ty + Mở TK DN + Chọn đối tác thanh toán"]
    P2 --> P3["Phase 3: Legal & Contracts\nHoàn thiện Hợp đồng CTV/Sàn + Nộp online.gov.vn"]
    P3 --> P4["Phase 4: Refactor Code (Staging)\nXóa Customer Wallet, Order Checkout, Ledger bất biến"]
    P4 --> P5["Phase 5: Sandbox QA & Go-Live\nĐối soát 0đ lệch, kiểm thử 19 kịch bản, mở Production"]
```

### Phân loại việc có thể làm ngay vs việc phải chờ pháp lý (Approval Gate)
- **Có thể làm ngay (An toàn kỹ thuật):**
  - Thiết kế schema `financial_ledger` bất biến & luồng `Order-Based Checkout` trên nhánh riêng sau feature flag.
  - Chuẩn bị bộ 09 trang chính sách & bản nháp hợp đồng (`DRAFT – SUBJECT TO VIETNAMESE LEGAL COUNSEL REVIEW`).
- **Bắt buộc chờ hoàn tất thủ tục ngoài hệ thống trước khi bật Production:**
  - Giấy chứng nhận ĐKKD Công ty & Tài khoản ngân hàng Công ty.
  - Xác nhận của Luật sư Việt Nam về bộ hợp đồng & quy trình thuế (TNCN 10% nếu Model B, hoặc NĐ 117/2025 nếu Model A).
  - Hoàn tất Thông báo/Đăng ký Bộ Công Thương (`online.gov.vn`).
