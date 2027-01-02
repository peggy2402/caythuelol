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
