### 2026-12-23 16:56 (GMT+7) — Phase 4 Design (Model B): Kiến trúc Tài chính Zero-Wallet, Kế hoạch Migration & Bộ Bản Nháp Hợp Đồng

- **Quyết định:** Chủ dự án chốt chuyển đổi sang **Model B (Direct Service Provider + Booster CTV/Nhà thầu)** để tuân thủ pháp luật TMĐT, Trung gian thanh toán & Thuế Việt Nam. (Chưa sửa code production — chờ Approval Gate & pháp nhân).
- **Tài liệu thiết kế & hợp đồng đã xuất:**
  - `docs/compliance/06_FINANCIAL_ARCHITECTURE.md`: Kiến trúc Zero-Wallet (bỏ Customer Wallet), `Order-Based Checkout` về TK Công ty, `ContractorEarnings` (`PENDING` ➔ `HELD` ➔ `AVAILABLE` ➔ `PAID`), khấu trừ thuế TNCN 10% (ngưỡng 2.000.000đ/lần), hoàn tiền trực tiếp về TK gốc và Sổ cái bất biến (`financial_ledger`).
  - `docs/compliance/08_DATABASE_AND_API_MIGRATION.md`: Thiết kế 5 collection mới (`order_payments`, `contractor_earnings`, `payout_requests`, `refund_transactions`, `financial_ledger`), lộ trình chuyển đổi API/UI và chiến lược cutover bảo toàn 100% số dư cũ qua feature flag `FINANCE_MODEL_V2_ENABLED`.
  - `docs/contracts/{CUSTOMER_TERMS_DRAFT,BOOSTER_CONTRACTOR_AGREEMENT_DRAFT,PAYMENT_REFUND_POLICY_DRAFT,PRIVACY_POLICY_DRAFT}.md`: 04 bản nháp hợp đồng & chính sách cho Model B (`DRAFT – SUBJECT TO VIETNAMESE LEGAL COUNSEL REVIEW`).

<<<<<<< HEAD
