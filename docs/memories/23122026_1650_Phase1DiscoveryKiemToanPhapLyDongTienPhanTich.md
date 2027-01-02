### 2026-12-23 16:50 (GMT+7) — Phase 1 Discovery: Kiểm toán pháp lý, dòng tiền & phân tích chuyển đổi mô hình kinh doanh (`docs/compliance/`)

- **Phạm vi:** Chỉ khảo sát mã nguồn thực tế & đối chiếu quy định pháp luật Việt Nam (không sửa code production).
- **Tài liệu đã xuất:**
  - `docs/compliance/01_CURRENT_PLATFORM_AUDIT.md`: Sơ đồ dòng tiền As-Is (`ADMIN_BANK_INFO` ➔ SePay ➔ `wallet_balance` ➔ `PAYMENT_HOLD` ➔ `pending_balance` ➔ `Withdrawal`) và kiểm toán chi tiết `WalletController`, `WalletService`, `WebhooksService`, `OrderCheckoutService`, `OrderSettlementService`, `AdminFinanceService`, `TermsPage`, `PrivacyPage`.
  - `docs/compliance/03_LEGAL_RISK_REGISTER.md`: Sổ đăng ký 10 rủi ro pháp lý (`LR-01` ➔ `LR-10`) đối chiếu NĐ 52/2024/NĐ-CP, NĐ 117/2025/NĐ-CP, Luật BVQLNTD 19/2023/QH15, ToS Riot/Garena.
  - `docs/compliance/04_BUSINESS_MODEL_ANALYSIS.md`: Ma trận so sánh 9 tiêu chí giữa Model A (Sàn TMĐT), Model B (Cung ứng dịch vụ trực tiếp + CTV), Model C (Lai).
  - `docs/compliance/05_RECOMMENDED_BUSINESS_MODEL.md`: Khuyến nghị ưu tiên Model B (hoặc lộ trình lên Model A) cùng lộ trình Approval Gate 5 bước trước khi refactor code.
