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
