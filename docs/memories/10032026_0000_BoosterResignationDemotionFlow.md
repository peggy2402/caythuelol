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
