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

## Next

- **F3 — Voting and comments**: inline vote button on cards and details (toggle vote / withdraw vote, login redirect for visitors), comment form for members with "Log in to comment" for visitors, edit/delete own comments, admin hide/unhide and delete moderation, confirm dialogs.
- **F4 — Propose Idea, My Ideas, Profile**: idea form with counters and edit/resubmit flow, status tabs and withdraw confirm dialog, profile editing with live avatar preview.
- **F5 — Admin Dashboard**: review queue tabs with counts, approve/reject modal with required reason, pin/unpin, archive/restore, comment moderation.
- **F6 — Polish**: full responsive/accessibility pass, frontend README, final QA.

## Missing backend endpoints

None. All endpoints used by F1 and F2 exist in the backend and were verified against `src/routes`, `src/schemas`, and `src/services`.

## Verification

- `npm run build` passes.
- Manually verified against the running backend through the Vite proxy: visitor feed, search/filter empty state, idea details/comments, 404 idea page, login validation/error toasts, protected-route redirect to `/login`, and successful login/logout via the proxy cookie flow.
