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

## Phase 4 — Admin (complete)

- Added `/api/admin` router protected by `requireAuth` and `requireAdmin`
  (`401` unauthenticated, `403` for members).
- Added `GET /api/admin/ideas?status=...` review queue with optional status
  filter (`pending` by default), Zod query validation, newest-first ordering,
  author details, database-aggregated counts, and `hasVoted`.
- Added transactional admin actions:
  - `approve`: `pending` → `approved`, sets `publishedAt` and review metadata,
    clears rejection reason, keeps `isFeatured` false.
  - `reject`: `pending` → `rejected`; trimmed `reason` (1–2000, non-blank) is
    required; stores `rejectionReason`, review metadata, clears publication;
    author can read the reason in My Ideas.
  - `pin`: only `approved` ideas; sets `isFeatured: true` without changing
    status; non-approved returns `409 IDEA_NOT_APPROVED`; idempotent.
  - `unpin`: sets `isFeatured: false`, idempotent.
  - `archive`: `approved` → `archived`; clears `isFeatured`, `publishedAt`,
    and rejection reason; updates review metadata.
  - `restore`: `archived` → `approved`; sets new `publishedAt`, keeps
    `isFeatured: false` until pinned again, clears rejection reason.
- Invalid status transitions return `409 INVALID_STATUS_TRANSITION` with clear
  messages; invalid IDs return `400 INVALID_ID`; missing ideas return
  `404 IDEA_NOT_FOUND`.
- Verified with 5 Phase 4 integration groups plus the 7 Phase 3 groups:
  - Member submits idea → `pending`; admin approves → `approved`.
  - Rejection without a reason or with blank/unknown fields fails with `422`;
    rejection with a reason succeeds and appears in the author's My Ideas;
    editing/resubmitting clears the reason.
  - Editing an approved (including pinned, with votes/comments) idea returns it
    to `pending`, clears `isFeatured`, `publishedAt`, and review metadata, and
    preserves votes/comments; reapproval requires pinning again.
  - Member calls to every admin endpoint return `403`; unauthenticated calls
    return `401`.
  - Pinning pending, rejected, or archived ideas fails with
    `409 IDEA_NOT_APPROVED`; pin/unpin are idempotent on approved ideas.
  - Archive/restore transitions, invalid approvals/rejections/restores/archives,
    queue filters, and invalid/missing IDs.

## Phase 5 — Public feed and idea details (complete)

- Added `optionalAuth` middleware for public endpoints: a valid session attaches
  the safe user for viewer-specific `hasVoted`; visitors and stale sessions
  continue as unauthenticated.
- Added `GET /api/ideas` public feed:
  - Only `approved` ideas (BR04); featured ideas always ordered first (BR11).
  - `sort=popular` (default) orders by database vote count (`_count` relation
    ordering), then `publishedAt` and `id`; `sort=recent` orders by `publishedAt`
    and `id`. Sorting is applied inside the featured group and the regular group.
  - Case-insensitive search on title and description via Prisma `contains` with
    `mode: 'insensitive'`.
  - Category filter plus combined search/category filtering.
  - Pagination with `page` (default 1) and `limit` (default 10, max 100); count
    and page rows are fetched in one Prisma transaction, returning
    `meta: { page, limit, total, totalPages }`.
  - Zod query validation returns `422 VALIDATION_ERROR` with field `details`.
- Added `GET /api/ideas/:id` public details with database-computed
  `voteCount`, hidden-comment-excluded `commentCount`, and viewer `hasVoted`.
  Non-approved ideas return `404 IDEA_NOT_FOUND` except to their author and
  admins.
- Hardened `buildIdeaSelect` so unauthenticated viewers cannot match any vote
  row (`hasVoted: false`).
- Kept idea create, My Ideas, edit/resubmit, and withdraw authenticated with
  route-level `requireAuth`.
- Verified with 8 integration groups: feed visibility/metadata/viewer
  `hasVoted`, detail visibility for visitors/members/authors/admins, query
  validation, featured/popular/recent ordering, case-insensitive title and
  description search plus category filters, pagination metadata, archived-idea
  visibility, and hidden-comment exclusion from `commentCount`.

## Phase 6 — Votes and comments (complete)

- Added `PUT /api/ideas/:id/vote` and `DELETE /api/ideas/:id/vote`:
  - Require authentication; idea must be visible to the caller and `approved`
    (BR05, BR15). Hidden non-approved ideas return `404 IDEA_NOT_FOUND`;
    author/admin receive `409 IDEA_NOT_APPROVED`.
  - `PUT` uses `createMany(..., skipDuplicates: true)` inside a transaction, so
    repeated and concurrent votes rely on the unique `(user_id, idea_id)`
    constraint and leave exactly one row.
  - `DELETE` removes only the caller's vote idempotently; self-voting is
    allowed. Both return the updated idea with database-computed `voteCount`
    and `hasVoted`.
- Added flat comments:
  - `GET /api/ideas/:id/comments` (public with optional auth, oldest-first,
    hidden comments always excluded, idea visibility enforced).
  - `POST /api/ideas/:id/comments` (authenticated, trimmed 1–2000 characters,
    unknown fields stripped, approved ideas only per BR15).
  - `PATCH /api/comments/:id` (authenticated comment author only; content
    validation; hidden/non-public comment visibility safeguards).
  - `DELETE /api/comments/:id` (comment author or admin; hard delete).
  - Comment responses expose safe author fields and `isHidden`; hidden comments
    are excluded from public lists and `commentCount` database counts.
- Added `PATCH /api/admin/comments/:id` with `{ isHidden: boolean }` protected by
  `requireAuth` + `requireAdmin` for hide/unhide moderation (BR08).
- Added Zod comment schemas and new `404 COMMENT_NOT_FOUND` error; reused
  `409 IDEA_NOT_APPROVED` for BR15 vote/comment blocks.
- Verified with 6 integration groups:
  - Vote auth/visibility/non-approved blocking across pending, rejected, and
    archived ideas.
  - Idempotent duplicate votes, 5 concurrent duplicate votes leaving one DB
    row, self-voting, unvote/decrement, and feed/detail `hasVoted`/counts.
  - BR15 blocked votes/comments on archived, pending, and rejected ideas with
    appropriate 404/409 visibility behavior.
  - Comment listing, validation, creation, author editing, author/admin
    deletion, ownership `403`s, and count updates.
  - Admin hide/unhide authorization and validation, hidden comments excluded
    from public lists and `commentCount`, then restored on unhide.
  - Admin moderation of comments on non-public ideas.
- Also verified with a live PowerShell end-to-end script covering: pending idea
  hidden from visitor feed/search/details, approved ideas visible, pinned ideas
  first, popular/recent sorting, case-insensitive search, category filter,
  duplicate vote idempotence, unvote, unauthenticated vote `401`, archived idea
  rejecting votes/comments, and hidden comment disappearing from/reappearing in
  the public list.

## Phase 7 — Automated tests and final documentation (complete)

- Added `vitest` and `supertest` dev dependencies plus `npm test` and
  `npm run test:watch` scripts.
- Added `vitest.config.js` and `test/globalSetup.js`:
  - Refuses to run unless `DATABASE_URL_TEST` is set, differs from
    `DATABASE_URL`, and uses a database name ending in `_test`.
  - Connects to PostgreSQL's maintenance `postgres` database and creates the
    test database if missing.
  - Resets and migrates only the test database before every run via
    `prisma migrate reset --force --skip-seed --skip-generate` with
    `DATABASE_URL` pointed at `DATABASE_URL_TEST`.
  - Runs workers with `NODE_ENV=test` and `DATABASE_URL=DATABASE_URL_TEST`;
    the test file asserts this before importing application modules.
- Added `test/acceptance.test.js` with 8 integration tests using Supertest
  against the real Express app/session store/Prisma/PostgreSQL test DB and
  per-test database cleanup:
  - Full section 17 acceptance flow: signup/login and member features,
    pending idea in My Ideas and hidden from visitor search/feed/details,
    approval into the public feed, rejection with author-readable reason,
    pin to top, duplicate vote leaving one row, comment on published idea,
    member `403` on admin actions, and archive removal from the feed.
  - BR12 rejection reason required (missing/blank `422` with `reason` detail).
  - BR14 editing an approved idea returns it to `pending`, clears
    featured/publication/review metadata, and preserves votes/comments.
  - BR15 archived ideas reject votes/comments with `409 IDEA_NOT_APPROVED` for
    author/admin and `404 IDEA_NOT_FOUND` for other members.
  - BR10 only approved ideas can be pinned (`409 IDEA_NOT_APPROVED` for
    pending/rejected/archived ideas).
  - BR01 unique email and username (`409 EMAIL_IN_USE` / `USERNAME_TAKEN`
    after case normalization).
  - Unauthenticated vote/unvote returns `401 UNAUTHENTICATED`.
  - Five concurrent duplicate vote requests all return `200` and leave exactly
    one vote row in PostgreSQL.
- Verified `npm test` passes (8/8 tests) and confirmed the development
  `ideahub` database remained unchanged at its seeded state (`3` ideas,
  `3` users) while tests reset only `ideahub_test`.
- Finalized `README.md` for a fresh clone: prerequisites, copy `.env.example`,
  Docker Compose, migrate, seed, run, manual checks, environment variables,
  seeded accounts with password sources, `npm test` behavior and test DB
  safety, endpoint list with request/response examples, status transitions,
  and the CSRF rationale.

### Final status

All seven phases are complete. The backend JSON REST API, automated test suite,
and documentation are delivered.
