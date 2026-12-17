# IdeaHub Frontend Progress

## Done

### F1 — Setup, layout and authentication
- Vite + React + React Router setup with dev server on port 5173 and `/api` proxy to `http://localhost:3000`.
- Optional `VITE_API_URL` support via `frontend/.env.example`; all requests use `credentials: "include"` and relative URLs by default.
- Tailwind CSS v3 (PostCSS + autoprefixer) with the palette defined in `tailwind.config.js`:
  - accent `#2A5C8A` (hover `#224B70`), page `#F7F8FA`, surface `#FFFFFF`, border `#E5E7EB`, text `#1F2937`, muted `#6B7280`, success `#16A34A`, warning `#D97706`, danger `#DC2626`.
  - No component library; components use only the named palette colors.
  - Inter/system font stack, 12px card radius (`rounded-xl`), pill badges, pastel initials avatars, light theme only.
- Club logo (`frontend/public/logo.png`, unchanged) used in the navbar, favicon, Login and Sign Up cards, and footer.
- Central API client (`src/api/client.js`) with JSON handling, error envelope parsing, 401 unauthorized hook, and status-aware fallback messages; area modules in `src/api/`.
- Auth context (`src/context/AuthContext.jsx`) with `user`, `initializing`, `login`, `logout`, `refresh`; session restored on app load via `GET /api/auth/me`.
- Toast context for success and error notifications.
- Navbar with role-based links (visitor, member, admin), user menu with logout, and collapsible mobile menu.
- Footer with logo, links, and brand text.
- Login and Sign Up pages with centered card and logo on top, backend-matched inline validation, password show/hide toggle, disabled submit while sending, and redirect back to the originally requested page after login.
- Protected route helpers (`RequireAuth`, `RequireAdmin`, `GuestOnly`).
- Error pages: 403, 404, and an error boundary fallback page.
- Placeholder routes for `/propose`, `/my-ideas`, `/profile`, and `/admin` so navigation and route protection work before those pages are built.

### F2 — Feed and Idea Details (read-only)
- Public feed (`/`): search with 350ms debounce, category filter, Popular/Recent sort, URL-synced query parameters, pagination (9 per page), featured-first cards with Featured badge and visual highlight.
- Feed cards show title, description excerpt, category, author avatar/name/username, date, vote count, and comment count.
- Feed loading skeletons, friendly empty states (with filters, visitor, and member CTAs), and error state with retry.
- Idea Details (`/ideas/:id`): full title, description, author, published/submitted date, category, featured badge, vote/comment counts, and read-only comment list.
- Non-public or invalid ideas show a friendly 404 page; non-approved ideas visible to their author/admin show a status notice (and rejection reason when rejected).
- Details loading skeletons, comments loading/empty/error states, and retry for failed idea/comment requests.

### F3 — Voting and comments (verified)
- Inline `VoteButton` on feed cards and Idea Details (optimistic upvote/withdraw with server sync, error rollback, and login redirect for visitors).
- `CommentSection` and `CommentItem` on Idea Details: comment creation form for members (2000-character limit and counter), "Log in to comment" prompt for visitors, inline edit and delete (with `ConfirmDialog`) for comment authors, and admin moderation actions (hide/unhide via `PATCH /api/admin/comments/:id` and delete).
- Handles 401, 403, 404, 409, 422, and 429 API errors cleanly across voting and commenting.

### F4 — Propose Idea, My Ideas, Profile (verified)
- Propose Idea (`/propose`) and Edit Idea (`/ideas/:id/edit`) via `IdeaFormPage`: title/description character counters, category select, inline validation, backend 422 field error mapping, approved-idea edit warning, rejection reason notice, and archived-idea edit guard.
- My Ideas (`/my-ideas`): status filter tabs with counts (`All`, `Pending`, `Approved`, `Rejected`, `Archived`), rejection reason display, edit/resubmit link, and withdraw flow with `ConfirmDialog`.
- Profile (`/profile`): edit username, full name, bio, and http/https avatar URL with live avatar preview, read-only email/role display, reset button, and 409/422 error handling.

### F5 — Admin Dashboard
- Admin Dashboard (`/admin`, protected by `RequireAdmin`; members receive the `/403` page).
- Status tabs (`Pending`, `Approved`, `Rejected`, `Archived`) synced with `?status=` query parameter, live item counts per queue, refresh action, and loading/empty/error states with retry.
- Review queue cards (`AdminIdeaCard`) display the full idea description, category, status/featured badges, author details, dates, vote/comment counts, rejection reason (when rejected), and a link to Idea Details for inline comment moderation.
- Pending actions: Approve (`POST /api/admin/ideas/:id/approve`) and Reject (`POST /api/admin/ideas/:id/reject`) via accessible `RejectIdeaDialog` with required reason validation (1-2000 chars) and backend 422 error mapping.
- Approved actions: Pin / Unpin (`POST /api/admin/ideas/:id/pin` and `/unpin`) and Archive (`POST /api/admin/ideas/:id/archive`) guarded by `ConfirmDialog`.
- Archived actions: Restore (`POST /api/admin/ideas/:id/restore`).
- Handles 401, 403, 404, 409, 422, and 429 responses with clear messages and queue synchronization.
- Removed unused `PlaceholderPage.jsx`.

### F6 — Polish, accessibility, and documentation
- Responsive/mobile pass (`360px` up to desktop): added `min-w-0` and `break-words` guards across cards, detail layouts, profile grid, feed search summary, and comments to prevent horizontal overflow on narrow viewports.
- Accessibility pass:
  - Added `Escape` key handling with focus restoration to the mobile navigation menu in `Navbar.jsx`.
  - Added WAI-ARIA `ArrowLeft`/`ArrowRight`/`Home`/`End` keyboard navigation to the `AdminDashboardPage` status tabs.
  - Added route-level `document.title` synchronization in `App.jsx` plus dynamic idea title updates on `IdeaDetailsPage.jsx`.
  - Added `ErrorBoundary` reset support on `GenericErrorPage` so clicking "Back to feed" recovers cleanly.
- Verified loading, empty, and error states across Feed, Idea Details, My Ideas, Profile, and Admin Dashboard.
- Added `frontend/README.md` with setup instructions for running alongside the backend, environment variables, scripts, routes, and seeded test accounts.

## Next

All planned frontend build steps (F1–F6) are complete.

## Missing backend endpoints

None. All endpoints used by F1 through F6 exist in the backend and were verified against `src/routes`, `src/schemas`, and `src/services`.

## Verification

- F3 and F4 recorded as verified per user confirmation.
- `npm run build` passes after F6 changes.
- F1 and F2 previously verified manually against the running backend through the Vite proxy.
