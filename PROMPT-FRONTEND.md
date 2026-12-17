You are building the FRONTEND ONLY of "IdeaHub", a community idea management platform
for the CSCC Tech Department club. The backend API already exists in this repository
(Express + PostgreSQL, session cookies). Do NOT modify any backend code. Work only inside
the `frontend/` folder.

Sources of truth:
- @IdeaHub_CSCC.pdf: actors, permissions, pages (section 5), statuses, business rules.
- @PROMPT.md: backend rules and decisions.
- @README.md and the backend code in `src/routes`, `src/schemas`, `src/services`:
  the REAL API contract. Read them first and follow what the backend actually does
  (field names, status codes, error codes). If the backend and PROMPT.md disagree,
  the backend code wins. If an endpoint you need does not exist yet, tell me; do not
  invent it and do not change the backend.

## Stack
- React + Vite (JavaScript is fine; TypeScript optional), React Router
- Plain CSS with CSS variables (no heavy UI library). Keep dependencies minimal.
- Dev server on port 5173 (the backend CORS_ORIGIN is http://localhost:5173)
- Vite dev proxy: forward `/api` to `http://localhost:3000` so cookies work simply.
  All fetch calls use relative URLs like `/api/...` with `credentials: "include"`.
  Also support an optional `VITE_API_URL` env variable. Provide `frontend/.env.example`.

## API conventions (verify against the backend code)
- Success responses: `{ "data": ... }`. Errors: `{ "error": { "code", "message", "details" } }`.
- Field names are camelCase (e.g. fullName, avatarUrl, createdAt).
- Auth uses a session cookie (`ideahub.sid`). Login body is `{ identifier, password }`
  (identifier = email or username). Signup does NOT log the user in: after signup,
  send the user to the login page (or log them in by calling login immediately).
- Every POST/PUT/PATCH/DELETE with a body must send `Content-Type: application/json`.
- Status codes to handle in one central API helper: 401 (go to login / clear user state),
  403 (show "not allowed"), 404, 409 (show the message, e.g. duplicate email/username),
  422 (show per-field messages from `error.details`), 429 (too many attempts), 5xx.
- Build ONE API client module (`src/api/client.js`) that handles credentials, JSON,
  the error shape, and 401 handling. No fetch calls scattered through components.
- Never store tokens or passwords in localStorage. The session lives in the cookie;
  on app load call `GET /api/auth/me` to learn who is logged in.

## Branding and the club logo
- The club logo file is at `frontend/public/logo.png` (the user will place it there;
  if it is `.svg` or has another name, use whatever exists in `frontend/public/`).
  Do not redraw, recolor, stretch or modify it. If the file is missing, use a simple
  text wordmark "IdeaHub" and leave a clearly marked TODO, then continue.
- Use the logo in: the top navbar (left, links to the feed), the favicon, the Login and
  Sign Up cards, and the footer. Give it proper alt text ("CSCC Tech Department").
- Name in the UI: "IdeaHub", with the subtitle "CSCC Tech Department" where space allows.
- Palette: derive an accent color from the logo (the design PDF uses a calm blue accent
  with neutral grays and dark text). Define everything as CSS variables in one file:
  background, surface, text, muted text, border, accent, accent-hover, success, warning,
  danger. Light theme only.

## UI and design direction
- Clean, modern and friendly: generous spacing, rounded cards (8-12px radius), subtle
  borders and shadows, one accent color, system font stack or Inter.
- Fully responsive: mobile first, works from 360px up to desktop. The navbar collapses
  into a simple menu on mobile. Cards stack in one column on mobile, 2-3 columns on desktop.
- Every page has loading, empty and error states (skeletons or a spinner, friendly empty
  text with a call to action, and a retry button on errors).
- Success and error feedback through small toast notifications.
- Forms: labels, inline validation messages, disabled submit button while sending,
  password show/hide toggle, character counters on title/description.
- Status badges with distinct colors: Pending (amber), Approved (green),
  Rejected (red), Archived (gray). A "Featured" / pinned badge (accent) on pinned ideas.
- Avatars: show `avatarUrl` if present (http/https image) with a fallback to a circle with
  the user's initials. No file upload.
- Accessibility basics: semantic HTML, keyboard-focus styles, alt text, sufficient color
  contrast, buttons are real buttons, dialogs trap focus and close with Escape.
- Confirm dialogs (custom modal, not window.confirm) for destructive actions: withdraw
  idea, archive, delete comment.

## Pages and behavior (follow section 5 and the rules of the PDF)
Navbar: logo, Feed, and then depending on role:
- Visitor: Login, Sign Up
- Member: Propose Idea, My Ideas, Profile, user menu with Logout
- Admin: everything a member has plus Admin Dashboard

1. Public Feed (`/`): featured ideas first (visually highlighted with the Featured badge),
   search box (debounced), category filter (Project, Event, Improvement, Other), sort
   (Popular / Recent), pagination (page numbers or "Load more"), each card shows title,
   short description excerpt, category, author, date, vote count, comment count. The vote
   button on a card works inline: logged-out users are sent to login.
2. Idea Details (`/ideas/:id`): full title, description, author, published date, category,
   vote button with count (toggle vote / withdraw vote), flat comment list and a comment
   form (members only; visitors see "Log in to comment"). Authors can edit/delete their
   own comments; admins see moderation actions (hide/unhide, delete). Hidden comments
   follow whatever the backend returns. A non-public idea the user cannot see shows a
   friendly 404 page.
3. Login (`/login`) and Sign Up (`/signup`): validation matching the backend rules
   (username 3-30 chars of letters, digits, `_ . -`; valid email; password 8-128 chars).
   After login, return the user to the page they came from. Redirect logged-in users away.
4. Profile (`/profile`, members): edit full name, username, bio, avatar URL
   (http/https only), with live avatar preview. Email is read-only.
5. My Ideas (`/my-ideas`, members): list of the user's ideas with status badge, dates,
   vote/comment counts, and the rejection reason shown clearly on rejected ideas.
   Actions: Edit (rejected ideas can be edited and resubmitted; editing an approved idea
   warns "this will send it back for review and remove it from the feed until approved"),
   and Withdraw (with a confirm dialog). Filter tabs by status.
6. Propose Idea (`/propose`, members): title, description, category select; same form is
   reused for editing. On success go to My Ideas and show a "submitted for review" toast.
7. Admin Dashboard (`/admin`, admins only): tabs Pending / Approved / Rejected / Archived
   with counts if available. Review queue cards show the full idea and actions:
   Approve, Reject (opens a modal with a REQUIRED reason textarea), Pin / Unpin (approved
   ideas only), Archive, Restore. Also a comment moderation view or inline moderation
   on idea details, depending on what the backend supports.
8. Error pages: 403, 404 and a generic error boundary page.

## Route protection and state
- Protected routes redirect to `/login` (members) and show 403 (non-admins on `/admin`).
  This is only for UX; the backend enforces the real rules.
- A small auth context holds the current user, with `login`, `logout`, `refresh`.
- After vote, comment or admin actions, update the UI optimistically only where safe,
  otherwise refetch. Never show stale counts after an action.

## Structure
frontend/
  public/            logo and favicon
  src/
    api/             client.js and one file per area (auth, ideas, comments, admin)
    components/      Navbar, Footer, IdeaCard, StatusBadge, Avatar, Modal, Toast,
                     Pagination, EmptyState, ErrorState, Spinner, ConfirmDialog
    pages/           one file per page
    context/         AuthContext
    styles/          variables.css, base.css, component styles
    App.jsx, main.jsx
  index.html, vite.config.js, package.json, .env.example

## Build order (commit after each step, only `git add frontend`)
F1. Setup: Vite + React Router, proxy, CSS variables, layout (Navbar with logo, Footer),
    API client, AuthContext, Login, Sign Up, protected-route helpers, error pages.
F2. Feed and Idea Details (read-only first), search/filter/sort/pagination.
F3. Voting and comments.
F4. Propose Idea, My Ideas, Profile.
F5. Admin Dashboard.
F6. Polish: responsive pass, empty/error states, accessibility pass, frontend README
    (how to run: `cd frontend && npm install && npm run dev`, env variables, notes).
If a backend endpoint for a step is not available yet, build the page against the
documented contract, tell me which endpoints are missing, and continue with other steps.
Do not mock data permanently and do not change the backend.

## Rules
- Only edit files inside `frontend/`. Never touch `src/`, `docker-compose.yml`, Prisma files
  or the backend `package.json`.
- Do not commit `.env` or `node_modules` (make sure `frontend/.gitignore` covers them).
- Keep components small and readable. No dead code, no leftover console.logs.
- Do not render user content as HTML (no dangerouslySetInnerHTML).
- After each step: run `npm run build` to make sure it compiles, summarize what was done,
  and tell me how to check it in the browser at http://localhost:5173.
- Keep a `FRONTEND_PROGRESS.md` in `frontend/` listing what is done, what is next, and any
  missing backend endpoints.
