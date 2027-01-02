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
