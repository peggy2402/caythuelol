18. 2026-03-08 — Chat System Enhancements (Drag & Drop, Reply)

- **Chat Features:**
  - **Drag & Drop Upload:** Implemented file upload via drag and drop in `ChatWindow`.
  - **Reply Message:** Added ability to reply to specific messages.
  - **Backend:**
    - Updated `/api/orders/[id]/messages` to handle `replyToId` and populate `replyTo`.
    - Created `/api/upload` to handle image uploads to Cloudinary.
