# IdeaHub Frontend

React + Vite single-page application for **IdeaHub** (CSCC Tech Department), connecting to the Express + PostgreSQL backend API in the repository root.

## Stack

- React 18 & React Router 7
- Vite 6 (dev server on port `5173`, `/api` proxy to `http://localhost:3000`)
- Tailwind CSS 3 (custom light-theme palette, no heavy UI component library)

## Prerequisites

- Node.js 20.19+ (Node 24 recommended) and `npm`
- Docker Desktop / Docker Engine (to run the backend's PostgreSQL database)
- The backend API running at `http://localhost:3000`

## Running with the Backend

### 1. Start the backend API (from the repository root)

If you have not initialized the backend yet:

```powershell
Copy-Item .env.example .env
# Edit .env to set SESSION_SECRET (32+ chars) and ADMIN_PASSWORD
docker compose up -d --wait
npm install
npm run db:generate
npm run db:deploy
npm run db:seed
npm run dev
```

The API runs at `http://localhost:3000` and allows `http://localhost:5173` via `CORS_ORIGIN`.

### 2. Start the frontend (from `frontend/`)

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

> Vite is configured with `port: 5173` and `strictPort: true` in `vite.config.js` so it always matches the backend's default `CORS_ORIGIN`.

## Environment Variables

Copy `frontend/.env.example` to `frontend/.env` only if you need to override the API origin:

| Variable | Default | Purpose |
| --- | --- | --- |
| `VITE_API_URL` | `""` (empty) | Optional API base URL (e.g., `http://localhost:3000`). Leave empty in local development so `/api/*` requests go through the Vite proxy and share the `http://localhost:5173` origin with the `ideahub.sid` session cookie. |

Do not commit `frontend/.env` or `frontend/node_modules/` (both are ignored in `frontend/.gitignore`).

## Scripts

Run from `frontend/`:

| Script | Purpose |
| --- | --- |
| `npm run dev` | Start the Vite development server at `http://localhost:5173` |
| `npm run build` | Build the production bundle into `frontend/dist/` |
| `npm run preview` | Preview the built production bundle locally |

## Pages and Access Control

| Route | Access | Purpose |
| --- | --- | --- |
| `/` | Public | Approved & featured idea feed with debounced search, category filter, Popular/Recent sort, pagination, and inline voting |
| `/ideas/:id` | Public (approved) / Author & Admin (non-approved) | Full idea details, upvoting, flat discussion comments, and admin comment moderation (hide/unhide, delete) |
| `/login` | Visitors only | Log in with email or username and password; redirects back to the requested page |
| `/signup` | Visitors only | Register a new member account (`role: "member"`) and redirect to login |
| `/propose` | Members & Admin | Submit a new idea (`pending` review) |
| `/my-ideas` | Members & Admin | Filter own submissions by status, read rejection reasons, edit/resubmit, or withdraw |
| `/ideas/:id/edit` | Idea author | Edit/resubmit pending, rejected, or approved ideas (archived ideas are locked) |
| `/profile` | Members & Admin | Update username, full name, bio, and http/https avatar URL with live preview |
| `/admin` | Admin only | Review queue tabs (`Pending`, `Approved`, `Rejected`, `Archived`), approve, reject with required reason, pin/unpin featured ideas, archive, and restore |
| `/403` | Public | Access denied page shown when a member visits an admin-only route |
| `*` | Public | Friendly 404 page |

## Seeded Accounts

When the backend database is seeded (`npm run db:seed`), you can test all roles with:

| Username | Email | Role | Password |
| --- | --- | --- | --- |
| `admin` | `admin@ideahub.local` | `admin` | `ADMIN_PASSWORD` from root `.env` |
| `ahmed` | `ahmed@example.com` | `member` | `SEED_MEMBER_PASSWORD` (`Password123!` in `.env.example`) |
| `sara` | `sara@example.com` | `member` | `SEED_MEMBER_PASSWORD` (`Password123!` in `.env.example`) |

## Architecture & Implementation Notes

- **Session authentication**: Uses cookie-based sessions (`ideahub.sid`) with `credentials: "include"` on all API calls. No tokens or passwords are stored in `localStorage`. On app startup, `AuthContext` calls `GET /api/auth/me`.
- **Central API client**: All HTTP requests go through `src/api/client.js`, which handles JSON envelopes (`{ data }` / `{ error: { code, message, details } }`), field validation extraction, `401` session clearing, and status-aware error messages (`401`, `403`, `404`, `409`, `422`, `429`, `5xx`).
- **Branding**: Uses `frontend/public/logo.png` unchanged across the navbar, favicon, authentication cards, and footer, with a light-theme blue/neutral palette defined in `tailwind.config.js`.
- **Accessibility & responsiveness**: Responsive from `360px` mobile up to desktop, skip-to-content link, semantic landmarks, keyboard-accessible dialogs (`Escape` to close, focus trap, focus restoration), keyboard-navigable admin tabs, per-route document titles, and loading/empty/error states on every data view.
