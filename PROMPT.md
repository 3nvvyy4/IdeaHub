You are building the BACKEND ONLY of "IdeaHub", a community idea management platform.
The attached PDF (IdeaHub system design) is the source of truth for actors, permissions,
the data model, business rules BR01-BR15, and acceptance criteria. Follow it exactly.
Where it is ambiguous, use the decisions listed below.

Do NOT build any frontend, HTML pages or templates. Deliver a JSON REST API only.

## Stack
- Node.js + Express
- PostgreSQL with Prisma (provider: postgresql). Do NOT use SQLite.
- docker-compose.yml that runs PostgreSQL locally (with a named volume so data survives
  restarts); DATABASE_URL in .env / .env.example
- Auth: express-session with a persistent PostgreSQL-backed session store
  (e.g. connect-pg-simple), so sessions survive restarts. Cookie httpOnly + sameSite=lax,
  secure in production. CORS configurable via environment variable with credentials enabled.
- Password hashing: argon2 (or bcrypt)
- Validation: Zod
- Security: helmet, express-rate-limit on login/signup, CSRF protection for
  state-changing requests (or document why sameSite cookies + CORS suffice)
- Tests: Vitest or Jest + supertest, run against a separate test database
  (e.g. DATABASE_URL_TEST), reset between test runs

## Project structure
src/
  routes/       auth, ideas, votes, comments, profile, admin
  middleware/   requireAuth, requireAdmin, validate, error handler
  services/     ALL business rules live here, never in route handlers
  db/           Prisma schema, migrations, seed script
  app.js / server.js
docker-compose.yml
.env.example

## Data model
Exactly four tables as in the PDF: users, ideas, votes, comments, with the fields shown.
Add: ideas.reviewed_by, ideas.reviewed_at, comments.is_hidden.
(The session store may create its own session table; that is allowed.)
- Unique: users.username, users.email, votes(user_id, idea_id)
- Use native PostgreSQL types: enums for role (member, admin), status (pending, approved,
  rejected, archived) and category (Project, Event, Improvement, Other); timestamptz for
  dates; text for descriptions and comments
- Make email uniqueness case-insensitive (normalize to lowercase before saving)
- Foreign keys with cascade delete from ideas to votes and comments
- Indexes: ideas(status, is_featured, published_at), ideas(user_id), votes(idea_id),
  comments(idea_id)
- Seed script creates one admin (credentials from environment variables) plus the
  sample data from section 12 of the PDF

## Decisions on ambiguous points
- Status transitions:
  Pending -> Approved | Rejected (admin only)
  Rejected -> Pending (author edits and resubmits)
  Approved -> Pending (author edits; also reset is_featured, BR14)
  Approved -> Archived (admin; "unpublish" and "archive" are the same action)
  Archived -> Approved (admin restore)
- Editing a published idea keeps its votes and comments but resets is_featured.
- Author withdraw/delete = hard delete of the idea (cascade votes and comments).
- published_at is set on every approval.
- Self-voting is allowed. Voting or commenting on pending, rejected or archived ideas is blocked.
- Comments are flat. The author can edit; the author or admin can delete.
  Admin moderation sets is_hidden; hidden comments are excluded from public responses.
- Non-public ideas return 404 to everyone except their author and the admin.
- Feed ordering: featured first, then by sort (popular = vote count, recent = published_at).
  Search matches title and description (case-insensitive). Filter by category.
  Paginate (default 10 per page, page and limit query params, response includes total count).
- Avatar upload is OUT of scope: keep avatar_url as a plain text field the user can set.

## API (suggested; refine if needed and document the final version)
Auth:     POST /api/auth/signup, /login, /logout; GET /api/auth/me
Profile:  GET/PATCH /api/profile
Ideas:    GET /api/ideas (public feed), GET /api/ideas/:id
          POST /api/ideas, GET /api/me/ideas, PATCH /api/ideas/:id, DELETE /api/ideas/:id
Votes:    PUT /api/ideas/:id/vote, DELETE /api/ideas/:id/vote
Comments: GET/POST /api/ideas/:id/comments, PATCH/DELETE /api/comments/:id
Admin:    GET /api/admin/ideas?status=pending
          POST /api/admin/ideas/:id/approve, /reject (reason required), /pin, /unpin,
          /archive, /restore
          PATCH /api/admin/comments/:id (hide/unhide) or DELETE
Responses: consistent JSON shape; correct status codes (400, 401, 403, 404, 409, 422).
Feed items include vote_count, comment_count, and has_voted for the logged-in user.
Compute counts in the database query (aggregation), not by loading rows into memory.

## Rules
- Enforce all BR01-BR15 in the services layer and in DB constraints, never rely on the client.
- Public signup always creates role=member.
- Handle unique-constraint violations (Prisma error P2002) and return 409 with a clear message.
- Use transactions for multi-step operations (e.g. status change + featured reset).
- One central error handler with clear error messages and a consistent error format.
- Never log or return password hashes.
- Use environment variables for secrets and config; provide .env.example.

## Build order (vertical slices; commit after each)
1. Setup: docker-compose, schema, migrations, seed
2. Auth: signup, login, logout, me, profile, requireAuth/requireAdmin
3. Ideas: create, my ideas, edit/resubmit, withdraw
4. Admin: review queue, approve, reject, pin/unpin, archive/restore
5. Public feed and idea details: search, category, sorting, pagination
6. Votes and comments, including moderation
7. Tests, README (setup with Docker, env vars, endpoint documentation), cleanup

## Tests
Cover every scenario in section 17 of the PDF, plus: rejection requires a reason (BR12),
editing a published idea returns it to pending (BR14), archived ideas reject votes and
comments (BR15), only approved ideas can be pinned (BR10), unique email/username (BR01),
unauthenticated voting is denied, concurrent duplicate votes result in one vote.

## Working style
Work one phase at a time. After each phase, summarize what was done, run the tests,
and tell me how to run the API before moving on. Ask me before making any decision
that contradicts the PDF.
