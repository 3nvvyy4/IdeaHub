# IdeaHub Build Progress

Track phase-by-phase progress against `PROMPT.md`.

## Phase 1 — Setup (complete)

- Docker Compose PostgreSQL service with named volume, healthcheck, host port
  `5434`, and test database init script.
- Prisma schema and initial migration for `users`, `ideas`, `votes`, and
  `comments` with enums, timestamps, unique constraints, indexes, and cascades.
- Idempotent seed for the env-configured admin and section 12 sample data.
- Minimal Express app with helmet, JSON parsing, `/api/health`, JSON 404, and
  central error handler.
- Verified migration, seed idempotency, database reset, duplicate-vote
  constraint, cascading idea deletion, health endpoint, 404 shape, and
  persistence across container restarts.
- Commit: `7ec3dc1` (`chore: bootstrap IdeaHub API, PostgreSQL schema, migration and seed`).

## Phase 2 — Auth and profile (complete)

- Added `express-session` with `connect-pg-simple` and a shared `pg` pool backed
  by PostgreSQL; the store auto-creates its `session` table outside Prisma.
- Session cookie `ideahub.sid`: `HttpOnly`, `SameSite=Lax`, `Secure` in
  production, 7-day expiry, session ID regenerated on login, destroyed and
  cleared on logout.
- Startup config validation: `SESSION_SECRET` required with minimum 32
  characters; clear startup error when missing or too short.
- Added `POST /api/auth/signup`, `POST /api/auth/login`, `POST /api/auth/logout`,
  `GET /api/auth/me`, `GET /api/profile`, and `PATCH /api/profile`.
- Added Zod validation, Argon2 password hashing, safe user projections, and
  generic `401 INVALID_CREDENTIALS` responses for unknown identifiers and wrong
  passwords.
- Public signup always creates `role=member`; usernames and emails are trimmed
  and lowercased on write; login identifiers are trimmed and lowercased before
  lookup.
- Prisma `P2002` unique violations map to `409 EMAIL_IN_USE`,
  `409 USERNAME_TAKEN`, or generic `409 CONFLICT` with clear messages.
- Profile updates whitelist `username`, `fullName`, `bio`, and `avatarUrl`;
  `avatarUrl` requires an `http://` or `https://` URL or `null`; privileged
  fields are stripped.
- Added `requireAuth` (reloads safe user from DB and clears stale sessions) and
  `requireAdmin` (`401` unauthenticated, `403` non-admin).
- Added credentialed CORS allowlist from `CORS_ORIGIN`, login/signup rate
  limiters, and a global unsafe-method request guard:
  - `Origin` header, when present, must match the allowlist (`403`).
  - Requests with a body must use `application/json` (`415`).
- Documented the CSRF approach (SameSite cookie, Origin guard, JSON-only
  bodies, credentialed CORS allowlist) in `README.md`; no CSRF token endpoint.
- Verified with an integration harness (including API restarts):
  - Signup normalization, role-injection stripping, duplicate email/username
    `409`s, and validation `422`s.
  - Generic login failures, seeded admin login, seeded member login by email,
    cookie attributes, and unauthenticated `401`s.
  - Session persistence across API restarts and `session` table creation.
  - Profile updates, lowercase username normalization, avatar URL rules,
    stripped privileged fields, conflicts, and validation.
  - Logout invalidation and idempotency.
  - Login and signup rate limits returning `429`.
  - Production `Secure` cookie behind a trusted proxy.
  - Startup failure with missing/short `SESSION_SECRET`.
  - `requireAdmin` smoke test: `401` unauthenticated, `403` member, `200` admin.

## Phase 3 — Ideas (complete)

- Added `POST /api/ideas`, `GET /api/me/ideas`, `PATCH /api/ideas/:id`, and
  `DELETE /api/ideas/:id`, all requiring authentication.
- Added Zod schemas for title (1–150), description (1–5000), and category
  (`Project`, `Event`, `Improvement`, `Other`), plus positive-integer ID
  parsing and consistent `400 INVALID_ID` errors.
- Idea responses include author summary, `voteCount`/`commentCount` via Prisma
  `_count` database aggregation (hidden comments excluded), `hasVoted` for the
  current user, review metadata, and rejection reason.
- New ideas always start `pending`, `isFeatured: false`, with no publication or
  review metadata regardless of request fields (BR03).
- Edit/resubmit rules in `ideaService` transactions:
  - `pending` stays `pending`.
  - `rejected` moves to `pending` and clears `rejectionReason` (BR13).
  - `approved` moves to `pending`, clears `isFeatured`, `publishedAt`, and
    review metadata, while preserving votes and comments (BR14).
  - `archived` is rejected with `409 IDEA_NOT_EDITABLE`.
- Withdraw performs a hard delete that cascades to votes and comments.
- Ownership and visibility: only the author can edit or withdraw; non-author
  members get `403` for approved ideas and `404` for non-public ideas; admins
  can see non-public ideas but get `403` on another author's member actions.
- Verified with 7 integration groups: creation/auth/validation, My Ideas and
  visibility, pending edits, approved-idea edit reset with retained votes and
  comments, rejected-idea resubmission, archived edit rejection, withdrawal
  hard delete, and cascade deletion of votes/comments.

### Next phase

Phase 4 — Admin: review queue, approve, reject, pin/unpin, archive/restore.
