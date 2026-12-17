# IdeaHub API

Backend-only JSON REST API for the IdeaHub community idea management platform.

Stack: Node.js, Express, PostgreSQL, Prisma, Argon2.

## Requirements

- Node.js 20.19+ (Node 24 recommended)
- npm
- Docker Desktop or Docker Engine with Compose

## Setup

1. Create your environment file and set its secrets:

   ```powershell
   Copy-Item .env.example .env
   ```

   Edit `.env` and set `SESSION_SECRET` (at least 32 characters) and
   `ADMIN_PASSWORD` (used when seeding the admin account). `SEED_MEMBER_PASSWORD`
   defaults to `Password123!` for `ahmed` and `sara`; you can change it before
   seeding.

2. Start PostgreSQL:

   ```powershell
   docker compose up -d --wait
   ```

3. Install dependencies:

   ```powershell
   npm install
   ```

4. Generate Prisma Client and apply the committed migration:

   ```powershell
   npm run db:generate
   npm run db:deploy
   ```

5. Seed the admin account and sample data:

   ```powershell
   npm run db:seed
   ```

6. Start the API:

   ```powershell
   npm run dev
   ```

The API runs at `http://localhost:3000`.

`SESSION_SECRET` is required and must be at least 32 characters. If it is
missing or too short, startup fails with a clear error and exit code 1.

To run the automated test suite against the separate test database, see
[Running the tests](#running-the-tests).

## Environment variables

| Variable | Purpose |
| --- | --- |
| `NODE_ENV` | `development` by default. `production` enables `Secure` session cookies and `trust proxy` (1 hop). `test` disables rate limiters and is set automatically by `npm test`. |
| `PORT` | API port. Defaults to `3000`. |
| `CORS_ORIGIN` | Comma-separated allowlist of browser origins. Defaults to `http://localhost:5173` when unset. Exact origins including scheme and port; no wildcards. |
| `DATABASE_URL` | PostgreSQL connection string used by Prisma and the session store for the application database. |
| `DATABASE_URL_TEST` | Separate test database used only by `npm test`. Must differ from `DATABASE_URL` and use a database name ending in `_test`. |
| `SESSION_SECRET` | Session signing secret. Required, minimum 32 characters. Changing it invalidates existing cookies. |
| `ADMIN_USERNAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Admin account created by the seed. |
| `SEED_MEMBER_PASSWORD` | Password for the seeded `ahmed` and `sara` members. |
| `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`, `POSTGRES_PORT` | Local Docker Compose PostgreSQL settings. |

## Health check

```powershell
Invoke-RestMethod http://localhost:3000/api/health
```

Expected response:

```json
{
  "data": {
    "status": "ok",
    "database": "up"
  }
}
```

## Scripts

| Script | Purpose |
| --- | --- |
| `npm run dev` | Start the API with file watching |
| `npm start` | Start the API without watching |
| `npm run db:generate` | Generate Prisma Client |
| `npm run db:migrate` | Create/apply development migrations |
| `npm run db:deploy` | Apply existing migrations |
| `npm run db:seed` | Seed the database |
| `npm run db:reset` | Reset the database and reseed it |
| `npm run db:studio` | Open Prisma Studio |
| `npm test` | Run the Vitest + Supertest suite against `DATABASE_URL_TEST` |
| `npm run test:watch` | Run the test suite in watch mode |

## Running the tests

```powershell
npm test
```

The tests use Vitest and Supertest and only connect to `DATABASE_URL_TEST`
(`ideahub_test` in `.env.example`). They never use or modify `DATABASE_URL`.

Before the tests run, `test/globalSetup.js`:

1. Verifies `DATABASE_URL_TEST` is set, differs from `DATABASE_URL`, and has a
   database name ending in `_test`.
2. Connects to PostgreSQL's `postgres` maintenance database and creates the
   test database if it does not exist.
3. Runs `prisma migrate reset --force --skip-seed --skip-generate` with
   `DATABASE_URL` pointed at the test database, so every test run starts from a
   freshly migrated, empty test schema.

The test worker asserts that its `DATABASE_URL` equals `DATABASE_URL_TEST` and
runs with `NODE_ENV=test`. Each test creates its own admin fixture and API
users, so the development seed database is untouched and no seed step is needed
before testing. Rate limiters are disabled under `NODE_ENV=test`; all other
validation, session, and database behavior is the real application stack.

Coverage includes every section 17 acceptance scenario plus BR01 unique
email/username, BR10 pin only approved ideas, BR12 rejection reason required,
BR14 editing an approved idea returns it to pending while preserving votes and
comments, BR15 archived ideas reject votes/comments, unauthenticated voting
`401`, and concurrent duplicate votes leaving exactly one vote row.

## Seed data

The seed script reads these variables from `.env`:

- `ADMIN_USERNAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` for the admin account.
- `SEED_MEMBER_PASSWORD` for the sample members.

Seeded accounts:

| Account | Email | Role | Password source |
| --- | --- | --- | --- |
| `admin` (`ADMIN_USERNAME`) | `admin@ideahub.local` (`ADMIN_EMAIL`) | `admin` | `ADMIN_PASSWORD` in `.env` |
| `ahmed` | `ahmed@example.com` | `member` | `SEED_MEMBER_PASSWORD` in `.env` (`Password123!` in `.env.example`) |
| `sara` | `sara@example.com` | `member` | `SEED_MEMBER_PASSWORD` in `.env` (`Password123!` in `.env.example`) |

Login accepts either username or email. Change the passwords in `.env` before
seeding; re-run `npm run db:seed` after changing them to update the hashes.

Sample data:

- `admin` — admin account.
- `ahmed` and `sara` — member accounts.
- `Monthly Hackathon` — approved idea by ahmed, with two votes and two comments.
- `Linux Workshop` — pending idea by sara.
- `Tech Podcast` — rejected idea by ahmed, including a rejection reason.

The seed is safe to re-run: it upserts the users and recreates only the sample ideas.

## Authentication and security

- Passwords are hashed with Argon2. Hashes are never returned in responses or
  logged.
- Sessions use `express-session` with `connect-pg-simple` and a PostgreSQL
  `session` table. The table is created automatically on first session use and
  is not part of the Prisma schema or the four IdeaHub data tables.
- The session cookie is named `ideahub.sid` and is `HttpOnly`, `SameSite=Lax`,
  `Path=/`, and expires after 7 days. It is `Secure` when
  `NODE_ENV=production`.
- Successful login regenerates the session ID before storing `userId`. Logout
  destroys the session and clears the cookie.
- `requireAuth` reloads the safe user from the database on every request. If
  the user no longer exists, the stale session is destroyed, the cookie is
  cleared, and the request receives `401 UNAUTHENTICATED`.
- `requireAdmin` returns `401 UNAUTHENTICATED` when no user is attached and
  `403 FORBIDDEN` for non-admin members. Every `/api/admin` route uses both
  `requireAuth` and `requireAdmin`.
- Credentialed CORS is enabled only for the exact origins in `CORS_ORIGIN`.
  Disallowed origins receive no CORS headers.
- Rate limits per IP, using an in-memory store that resets when the API
  restarts and is skipped when `NODE_ENV=test`:
  - `POST /api/auth/login`: 10 failed attempts per 15 minutes. Successful
    logins are not counted.
  - `POST /api/auth/signup`: 20 attempts per hour.
  - Exceeding a limit returns `429` with code `TOO_MANY_REQUESTS` in the
    standard error envelope.

### Global request guard (POST, PUT, PATCH, DELETE)

Every `POST`, `PUT`, `PATCH`, and `DELETE` request passes through a global guard
before JSON parsing, sessions, and routes:

- If an `Origin` header is present, it must exactly match an entry in
  `CORS_ORIGIN`. Otherwise the request is rejected with
  `403 FORBIDDEN` (`"Origin is not allowed"`). Requests without an `Origin`
  header, such as curl or server-to-server calls, are allowed.
- If the request has a body (nonzero `Content-Length` or a
  `Transfer-Encoding` header), its media type must be `application/json`
  (a charset parameter such as `application/json; charset=utf-8` is allowed).
  Other content types are rejected with `415 UNSUPPORTED_MEDIA_TYPE`.
  Bodyless requests such as logout are allowed without a `Content-Type`.
- Malformed JSON is rejected with `400 INVALID_JSON`.
- `GET`, `HEAD`, and `OPTIONS` requests are not blocked by this guard. CORS
  still controls which browser origins can read their responses.

### CSRF approach

No CSRF token endpoint is provided. State-changing requests are protected by
layered browser controls instead:

1. The session cookie is `SameSite=Lax` and `HttpOnly`, so cross-site unsafe
   browser requests do not carry the session cookie.
2. The global request guard rejects unsafe requests whose `Origin` header is
   present and not in the `CORS_ORIGIN` allowlist.
3. Unsafe requests with a body must use `Content-Type: application/json`. Plain
   HTML forms cannot send that media type, and cross-origin `fetch` requests
   with JSON trigger a CORS preflight that only allowlisted origins pass.
4. Credentialed CORS is restricted to explicitly configured origins, never a
   wildcard.

Non-browser clients without an `Origin` header are allowed because they do not
carry a victim browser's ambient cookie. Every future state-changing route must
keep following these conventions.

## API

Unless noted otherwise, endpoints return JSON.

### Endpoint list

| Method and path | Access | Purpose |
| --- | --- | --- |
| `GET /api/health` | Public | API and database health check |
| `POST /api/auth/signup` | Public | Create a member account |
| `POST /api/auth/login` | Public | Start a session |
| `POST /api/auth/logout` | Public | Destroy the current session |
| `GET /api/auth/me` | Authenticated | Current user |
| `GET /api/profile` | Authenticated | Current user's profile |
| `PATCH /api/profile` | Authenticated | Update own profile |
| `GET /api/ideas` | Public, optional session | Approved idea feed with search/filter/sort/pagination |
| `GET /api/ideas/:id` | Public, optional session | Idea details (non-public ideas limited to author/admin) |
| `POST /api/ideas` | Authenticated | Submit a pending idea |
| `GET /api/me/ideas` | Authenticated | Own ideas across all statuses |
| `PATCH /api/ideas/:id` | Authenticated (author) | Edit or resubmit own idea |
| `DELETE /api/ideas/:id` | Authenticated (author) | Withdraw own idea |
| `PUT /api/ideas/:id/vote` | Authenticated | Idempotently upvote an approved idea |
| `DELETE /api/ideas/:id/vote` | Authenticated | Idempotently withdraw own vote |
| `GET /api/ideas/:id/comments` | Public, optional session | Visible comments for an idea, oldest first |
| `POST /api/ideas/:id/comments` | Authenticated | Comment on an approved idea |
| `PATCH /api/comments/:id` | Authenticated (author) | Edit own comment content |
| `DELETE /api/comments/:id` | Authenticated (author or admin) | Delete a comment |
| `GET /api/admin/ideas` | Admin | Review queue filtered by `status` |
| `POST /api/admin/ideas/:id/approve` | Admin | Approve a pending idea |
| `POST /api/admin/ideas/:id/reject` | Admin | Reject a pending idea with a required reason |
| `POST /api/admin/ideas/:id/pin` | Admin | Pin an approved idea to the top of the feed |
| `POST /api/admin/ideas/:id/unpin` | Admin | Remove an idea's pinned state |
| `POST /api/admin/ideas/:id/archive` | Admin | Unpublish an approved idea |
| `POST /api/admin/ideas/:id/restore` | Admin | Restore an archived idea to the feed |
| `PATCH /api/admin/comments/:id` | Admin | Hide or unhide a comment |

Detailed request/response examples follow for each endpoint group.

Success responses use:

```json
{
  "data": {}
}
```

Error responses use:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Validation failed",
    "details": [
      {
        "field": "email",
        "message": "Enter a valid email address"
      }
    ]
  }
}
```

`details` is included only when additional information exists, such as field
validation failures.

### User representation

Endpoints that return a user use this shape. `passwordHash` is never included.

```json
{
  "id": 1,
  "username": "ahmed",
  "email": "ahmed@example.com",
  "fullName": "Ahmed",
  "bio": null,
  "avatarUrl": null,
  "role": "member",
  "createdAt": "2026-12-17T12:00:00.000Z"
}
```

### `POST /api/auth/signup`

Create a member account. Signup does not start a session; log in afterward.

Request body:

```json
{
  "username": "NewMember",
  "email": "NewMember@Example.com",
  "password": "Password123!"
}
```

- `username` is trimmed and lowercased, then validated as 3–30 characters using
  only letters, numbers, dots, underscores, and hyphens.
- `email` is trimmed and lowercased, then validated as an email address up to
  254 characters.
- `password` is 8–128 characters and is not trimmed.
- Unknown fields are stripped. The service always creates `role: "member"`,
  even if the request includes `role: "admin"`.

Responses:

- `201` — `{ "data": user }`. No session cookie is set.
- `409 EMAIL_IN_USE` — `"Email is already registered"`.
- `409 USERNAME_TAKEN` — `"Username is already taken"`.
- `422 VALIDATION_ERROR` — invalid fields, with `details`.
- `429 TOO_MANY_REQUESTS` — signup rate limit exceeded.

### `POST /api/auth/login`

Request body:

```json
{
  "identifier": "ahmed@example.com",
  "password": "Password123!"
}
```

- `identifier` is trimmed and lowercased, then matched against either `email`
  or `username`. Email login is case-insensitive; usernames are stored
  lowercase.
- Unknown identifiers and wrong passwords both return the same generic error:
  `401 INVALID_CREDENTIALS` with `"Invalid credentials"`.
- On success the session ID is regenerated and the session cookie is set.

Responses:

- `200` — `{ "data": user }` and `Set-Cookie: ideahub.sid=...`.
- `401 INVALID_CREDENTIALS` — unknown identifier or wrong password.
- `422 VALIDATION_ERROR` — missing or invalid fields.
- `429 TOO_MANY_REQUESTS` — login rate limit exceeded.

### `POST /api/auth/logout`

Destroys the current session if one exists and clears the session cookie. No
authentication or body is required, and repeated calls succeed.

Response: `200`

```json
{
  "data": {
    "message": "Logged out"
  }
}
```

### `GET /api/auth/me`

Requires a valid session. Returns the currently authenticated user.

- `200` — `{ "data": user }`.
- `401 UNAUTHENTICATED` — missing, invalid, expired, or stale session.

### `GET /api/profile`

Requires a valid session. Returns the current user's profile.

- `200` — `{ "data": user }`.
- `401 UNAUTHENTICATED`.

### `PATCH /api/profile`

Requires a valid session. Updates the current user's profile. At least one
recognized field is required.

| Field | Rules |
| --- | --- |
| `username` | Trimmed and lowercased, then 3–30 characters using only letters, numbers, dots, underscores, and hyphens. Must be unique. |
| `fullName` | Nullable string, trimmed, max 100 characters. An empty or whitespace-only string becomes `null`. |
| `bio` | Nullable string, trimmed, max 1000 characters. An empty or whitespace-only string becomes `null`. |
| `avatarUrl` | Nullable string, trimmed, max 2048 characters. Must be a valid `http://` or `https://` URL, or `null`. Empty string is invalid. |

Unknown fields are stripped. `email`, `role`, and `passwordHash` cannot be
changed through this endpoint. Avatar upload is out of scope; only the text URL
is stored.

Example request:

```json
{
  "fullName": "Ahmed Hassan",
  "bio": "Community organizer",
  "avatarUrl": "https://example.com/avatar.png"
}
```

Responses:

- `200` — `{ "data": updatedUser }`.
- `401 UNAUTHENTICATED`.
- `409 USERNAME_TAKEN` — `"Username is already taken"`.
- `422 VALIDATION_ERROR` — empty patch, invalid field, or only unknown fields;
  includes `details`.

### Idea representation

Idea responses from member and admin endpoints use this shape:

```json
{
  "id": 2,
  "title": "Linux Workshop",
  "description": "A hands-on workshop covering Linux basics.",
  "category": "Event",
  "status": "pending",
  "isFeatured": false,
  "rejectionReason": null,
  "author": {
    "id": 3,
    "username": "sara",
    "fullName": "Sara",
    "avatarUrl": null
  },
  "voteCount": 0,
  "commentCount": 0,
  "hasVoted": false,
  "createdAt": "2026-12-17T12:00:00.000Z",
  "updatedAt": "2026-12-17T12:00:00.000Z",
  "publishedAt": null,
  "reviewedBy": null,
  "reviewedAt": null
}
```

- `status` is one of `pending`, `approved`, `rejected`, or `archived`.
- `author` contains only safe public profile fields.
- `voteCount` and `commentCount` are computed by database aggregation.
  `commentCount` excludes hidden comments.
- `hasVoted` is `true` when the authenticated user has voted on the idea.
  Visitors receive `false`.
- `reviewedBy` is the admin user ID that last approved, rejected, archived, or
  restored the idea. Editing an idea clears review metadata.

### Public feed and idea details

These endpoints are public. Authentication is optional: when a valid session
cookie is present, `hasVoted` reflects the logged-in user. Visitors and requests
without a valid session receive `hasVoted: false`. Vote and comment counts are
computed by database aggregation, and `commentCount` excludes hidden comments.

#### `GET /api/ideas`

Returns approved ideas only, with featured ideas first (BR04, BR11).

Query parameters (unknown parameters are ignored; invalid values return
`422 VALIDATION_ERROR` with `details`):

| Parameter | Default | Rules |
| --- | --- | --- |
| `search` | none | Trimmed, maximum 100 characters. Case-insensitive match on title or description. |
| `category` | none | One of `Project`, `Event`, `Improvement`, `Other`. |
| `sort` | `popular` | `popular` orders by vote count descending; `recent` orders by `publishedAt` descending. Featured ideas always come first, then the selected sort. Remaining ties are ordered by `publishedAt` descending and `id` descending. |
| `page` | `1` | Positive integer. |
| `limit` | `10` | Integer from 1 to 100. |

Response: `200`

```json
{
  "data": [idea, ...],
  "meta": {
    "page": 1,
    "limit": 10,
    "total": 3,
    "totalPages": 1
  }
}
```

- `total` is the number of approved ideas matching the search and category
  filters before pagination.
- `data` is empty when `page` is beyond the last page.
- Pending, rejected, and archived ideas never appear in the feed.

Other responses: `422 VALIDATION_ERROR`.

#### `GET /api/ideas/:id`

Returns idea details. Approved ideas are public. Non-approved ideas (`pending`,
`rejected`, and `archived`) return `404 IDEA_NOT_FOUND` to visitors and other
members; only the idea's author and admins can view them.

Responses:

- `200` — `{ "data": idea }`, including database-computed `voteCount`,
  `commentCount`, and `hasVoted` for the current user (if any).
- `400 INVALID_ID` — `:id` is not a positive integer.
- `404 IDEA_NOT_FOUND` — idea does not exist, or is non-public and hidden from
  the requester.

### Member ideas

These endpoints require authentication. Unauthenticated requests return
`401 UNAUTHENTICATED`.

#### `POST /api/ideas`

Create a new idea. The author is the authenticated user.

Request body:

```json
{
  "title": "Community Coding Night",
  "description": "A weekly evening for members to build projects together.",
  "category": "Project"
}
```

- `title`: trimmed, 1–150 characters.
- `description`: trimmed, 1–5000 characters.
- `category`: one of `Project`, `Event`, `Improvement`, `Other`.
- Unknown fields are stripped. New ideas always start with `status: "pending"`,
  `isFeatured: false`, `rejectionReason: null`, `publishedAt: null`, and no review
  metadata, regardless of request fields (BR03).

Responses:

- `201` — `{ "data": idea }`.
- `401 UNAUTHENTICATED`.
- `422 VALIDATION_ERROR` — invalid or missing fields, with `details`.

#### `GET /api/me/ideas`

Returns all ideas owned by the authenticated user across every status,
newest first. Rejected ideas include `rejectionReason`, so the author can read
why a submission was rejected.

- `200` — `{ "data": [idea, ...] }`.
- `401 UNAUTHENTICATED`.

#### `PATCH /api/ideas/:id`

Edit an idea owned by the authenticated user. At least one of `title`,
`description`, or `category` is required. Unknown fields are stripped.

Status transitions:

- `pending` → remains `pending`.
- `rejected` → `pending` (resubmission; clears `rejectionReason`).
- `approved` → `pending` (BR14; resets `isFeatured` to `false`, clears
  `publishedAt` and review metadata, and **keeps existing votes and comments**).
- `archived` → rejected with `409 IDEA_NOT_EDITABLE`.

Only the author can edit an idea. Non-author members receive `403 FORBIDDEN` for
an approved idea and `404 IDEA_NOT_FOUND` for a non-public idea. Admins can see
non-public ideas but still receive `403 FORBIDDEN` when trying to edit another
author's idea through this endpoint.

Responses:

- `200` — `{ "data": updatedIdea }`.
- `400 INVALID_ID` — `:id` is not a positive integer.
- `401 UNAUTHENTICATED`.
- `403 FORBIDDEN` — not the author.
- `404 IDEA_NOT_FOUND` — idea does not exist or is non-public and hidden from
  the requester.
- `409 IDEA_NOT_EDITABLE` — idea is archived.
- `422 VALIDATION_ERROR` — empty patch or invalid field.

#### `DELETE /api/ideas/:id`

Withdraw an idea owned by the authenticated user. This is a hard delete of the
idea and cascades to its votes and comments. The author can withdraw an idea in
any status. The same visibility and ownership rules as edit apply.

Response: `200`

```json
{
  "data": {
    "message": "Idea withdrawn"
  }
}
```

Other responses: `400 INVALID_ID`, `401 UNAUTHENTICATED`, `403 FORBIDDEN`,
`404 IDEA_NOT_FOUND`.

### Votes

The vote endpoints require authentication. Unauthenticated requests return
`401 UNAUTHENTICATED`. One vote per user per idea is enforced by the unique
`(user_id, idea_id)` database constraint; self-voting is allowed (BR05, BR06,
BR07).

Voting and unvoting require the idea to be `approved` (BR15):

- For an `approved` idea, any authenticated user can vote or withdraw their own
  vote.
- For a `pending`, `rejected`, or `archived` idea, the idea's author and admins
  receive `409 IDEA_NOT_APPROVED`; all other users receive
  `404 IDEA_NOT_FOUND` because the idea is non-public.

Vote responses return the updated idea representation as `200 { "data": idea }`,
including database-computed `voteCount` and the caller's `hasVoted`.

#### `PUT /api/ideas/:id/vote`

Casts the authenticated user's upvote. This is idempotent: repeating or
concurrently sending the request succeeds and leaves exactly one vote row.

- `200` — `{ "data": idea }` with `hasVoted: true` and updated `voteCount`.
- `400 INVALID_ID`.
- `401 UNAUTHENTICATED`.
- `404 IDEA_NOT_FOUND` — idea does not exist or is hidden from the requester.
- `409 IDEA_NOT_APPROVED` — idea is not approved.

#### `DELETE /api/ideas/:id/vote`

Withdraws the authenticated user's vote. This is idempotent: withdrawing when
no vote exists succeeds with `hasVoted: false`.

- `200` — `{ "data": idea }` with `hasVoted: false` and updated `voteCount`.
- `400 INVALID_ID`.
- `401 UNAUTHENTICATED`.
- `404 IDEA_NOT_FOUND` — idea does not exist or is hidden from the requester.
- `409 IDEA_NOT_APPROVED` — idea is not approved.

### Comments

Comments are flat (no replies). Comment responses use this shape:

```json
{
  "id": 1,
  "ideaId": 1,
  "content": "Great idea!",
  "isHidden": false,
  "author": {
    "id": 3,
    "username": "sara",
    "fullName": "Sara",
    "avatarUrl": null
  },
  "createdAt": "2026-12-17T12:00:00.000Z",
  "updatedAt": "2026-12-17T12:00:00.000Z"
}
```

`author` contains only safe public profile fields. Comments are listed oldest
first (`createdAt` ascending, then `id` ascending). Hidden comments are always
excluded from `GET /api/ideas/:id/comments` and from `commentCount` on idea
responses.

#### `GET /api/ideas/:id/comments`

Public endpoint; authentication is optional. Returns the visible comments for an
idea. Approved ideas are public; for non-approved ideas only the idea's author
and admins can view the list (others receive `404 IDEA_NOT_FOUND`).

- `200` — `{ "data": [comment, ...] }` (hidden comments omitted).
- `400 INVALID_ID`.
- `404 IDEA_NOT_FOUND` — idea does not exist, or is non-public and hidden from
  the requester.

#### `POST /api/ideas/:id/comments`

Requires authentication. Adds a comment to an `approved` idea (BR05, BR15).
Request body:

```json
{
  "content": "This would make a great workshop."
}
```

- `content` is required, trimmed, 1–2000 characters, and must not be blank.
  Unknown fields (including `isHidden`) are stripped.
- Non-approved ideas return `404 IDEA_NOT_FOUND` to other members and
  `409 IDEA_NOT_APPROVED` to the idea's author or an admin.
- `201` — `{ "data": comment }`.
- `400 INVALID_ID`.
- `401 UNAUTHENTICATED`.
- `404 IDEA_NOT_FOUND`.
- `409 IDEA_NOT_APPROVED` — idea is not approved.
- `422 VALIDATION_ERROR` — missing, blank, or too-long content, with `details`.

#### `PATCH /api/comments/:id`

Requires authentication. Edits the comment's content. Only the comment author
can edit; admins cannot edit another user's content (BR08). Request body:

```json
{
  "content": "Updated comment text."
}
```

- `content` has the same rules as comment creation. Unknown fields including
  `isHidden` are stripped; a patch with no recognized content fails validation.
- Editing a hidden comment is allowed for its author and keeps it hidden.
- `200` — `{ "data": comment }`.
- `400 INVALID_ID`.
- `401 UNAUTHENTICATED`.
- `403 FORBIDDEN` — authenticated user is not the comment's author.
- `404 COMMENT_NOT_FOUND` — comment does not exist or is not visible to the
  requester (for example, a hidden comment requested by another member).
- `422 VALIDATION_ERROR`.

#### `DELETE /api/comments/:id`

Requires authentication. Deletes a comment. The comment's author or any admin
can delete it (BR08). This is a hard delete.

Response: `200`

```json
{
  "data": {
    "message": "Comment deleted"
  }
}
```

Other responses: `400 INVALID_ID`, `401 UNAUTHENTICATED`, `403 FORBIDDEN` (the
caller is neither the author nor an admin), `404 COMMENT_NOT_FOUND` (missing or
not visible to the requester).

### Admin ideas

All admin routes require authentication and the `admin` role. Unauthenticated
requests return `401 UNAUTHENTICATED`; members receive `403 FORBIDDEN`
(`"Admin access required"`). Invalid IDs return `400 INVALID_ID`, unknown idea
IDs return `404 IDEA_NOT_FOUND`, and admins do not receive hidden-idea `404`s.

Admin action responses return the updated idea as `200 { "data": idea }`.

#### `GET /api/admin/ideas?status=pending`

Returns ideas filtered by status, newest first.

- `status` is optional and must be one of `pending`, `approved`, `rejected`,
  or `archived`. It defaults to `pending`.
- `200` — `{ "data": [idea, ...] }`.
- `422 VALIDATION_ERROR` — invalid status value.

#### `POST /api/admin/ideas/:id/approve`

Approves a `pending` idea (BR09).

- Sets `status: "approved"`, `publishedAt` to the current time, `reviewedBy` and
  `reviewedAt`, resets `isFeatured: false`, and clears `rejectionReason`.
- `200` — `{ "data": updatedIdea }`.
- `409 INVALID_STATUS_TRANSITION` — idea is not pending.

#### `POST /api/admin/ideas/:id/reject`

Rejects a `pending` idea (BR09, BR12). Request body:

```json
{
  "reason": "Please include a budget and timeline."
}
```

- `reason` is required, trimmed, 1–2000 characters, and must not be blank.
- Sets `status: "rejected"`, stores `rejectionReason`, sets `reviewedBy` and
  `reviewedAt`, and clears `isFeatured` and `publishedAt`.
- Authors can read `rejectionReason` via `GET /api/me/ideas`; editing the idea
  resubmits it as `pending` and clears the reason.
- `200` — `{ "data": updatedIdea }`.
- `422 VALIDATION_ERROR` — missing or blank reason, with `details`.
- `409 INVALID_STATUS_TRANSITION` — idea is not pending.

#### `POST /api/admin/ideas/:id/pin`

Pins an `approved` idea to the top of the public feed (BR10, BR11).

- Requires `status: "approved"`; otherwise returns
  `409 IDEA_NOT_APPROVED` (`"Only approved ideas can be pinned"`).
- Sets `isFeatured: true` without changing `status`. Repeating pin on an
  already-featured idea succeeds.
- `200` — `{ "data": updatedIdea }`.

#### `POST /api/admin/ideas/:id/unpin`

Sets `isFeatured: false` without changing `status`. Works for any existing idea
and is idempotent.

- `200` — `{ "data": updatedIdea }`.

#### `POST /api/admin/ideas/:id/archive`

Archives an `approved` idea (unpublish). Archived ideas disappear from the
public feed and cannot receive votes or comments (BR04, BR15).

- Requires `status: "approved"`. Sets `status: "archived"`,
  `isFeatured: false`, `publishedAt: null`, `rejectionReason: null`, and updates
  `reviewedBy`/`reviewedAt`.
- `200` — `{ "data": updatedIdea }`.
- `409 INVALID_STATUS_TRANSITION` — idea is not approved.

#### `POST /api/admin/ideas/:id/restore`

Restores an `archived` idea to the public feed.

- Requires `status: "archived"`. Sets `status: "approved"`, `publishedAt` to the
  current time, `isFeatured: false` (pin again separately), clears
  `rejectionReason`, and updates `reviewedBy`/`reviewedAt`.
- `200` — `{ "data": updatedIdea }`.
- `409 INVALID_STATUS_TRANSITION` — idea is not archived.

### Admin comment moderation

All admin routes require authentication and the `admin` role; unauthenticated
requests return `401 UNAUTHENTICATED` and members receive `403 FORBIDDEN`
(`"Admin access required"`).

#### `PATCH /api/admin/comments/:id`

Hides or unhides a comment (BR08). Request body:

```json
{
  "isHidden": true
}
```

- `isHidden` is a required boolean. Unknown fields are stripped.
- Hidden comments are excluded from `GET /api/ideas/:id/comments` (for every
  caller) and from `commentCount`; unhide with `{ "isHidden": false }`.
- Repeating the same state is idempotent.
- `200` — `{ "data": comment }` including the updated `isHidden` value.
- `400 INVALID_ID` — `:id` is not a positive integer.
- `401 UNAUTHENTICATED`.
- `403 FORBIDDEN` — caller is not an admin.
- `404 COMMENT_NOT_FOUND` — comment does not exist.
- `422 VALIDATION_ERROR` — missing or non-boolean `isHidden`, with `details`.

### Idea status transition summary

| From | Action | To |
| --- | --- | --- |
| — (create) | Member creates idea | `pending` |
| `pending` | Admin approves | `approved` |
| `pending` | Admin rejects with reason | `rejected` |
| `rejected` | Author edits/resubmits | `pending` |
| `approved` | Author edits (resets `isFeatured`) | `pending` |
| `approved` | Admin archives | `archived` |
| `archived` | Admin restores | `approved` |

Editing a `pending` idea keeps it `pending`. Editing an `archived` idea is
blocked with `409 IDEA_NOT_EDITABLE`; restore it first.

## Error codes

| Status | Code | Meaning |
| --- | --- | --- |
| `400` | `INVALID_JSON` | Request body is not valid JSON. |
| `400` | `INVALID_ID` | A route ID parameter is not a positive integer. |
| `401` | `UNAUTHENTICATED` | Authentication is required. |
| `401` | `INVALID_CREDENTIALS` | Login identifier or password is incorrect. |
| `403` | `FORBIDDEN` | Origin is not allowed, admin access is required, or the caller does not own the content. |
| `404` | `NOT_FOUND` | Route or resource not found. |
| `404` | `IDEA_NOT_FOUND` | Idea does not exist or is hidden from the requester. |
| `404` | `COMMENT_NOT_FOUND` | Comment does not exist or is not visible to the requester. |
| `409` | `EMAIL_IN_USE` | Email is already registered. |
| `409` | `USERNAME_TAKEN` | Username is already taken. |
| `409` | `CONFLICT` | Other unique constraint conflict. |
| `409` | `IDEA_NOT_EDITABLE` | Archived ideas cannot be edited. |
| `409` | `IDEA_NOT_APPROVED` | The idea must be approved to be pinned, voted on, commented on, or have a vote withdrawn. |
| `409` | `INVALID_STATUS_TRANSITION` | The admin action is not allowed from the idea's current status. |
| `413` | `PAYLOAD_TOO_LARGE` | Request body exceeds the JSON size limit. |
| `415` | `UNSUPPORTED_MEDIA_TYPE` | Body is not `application/json` or encoding is unsupported. |
| `422` | `VALIDATION_ERROR` | Request validation failed; see `details`. |
| `429` | `TOO_MANY_REQUESTS` | Rate limit exceeded. |
| `500` | `INTERNAL_ERROR` | Unexpected server error; details are not exposed. |
| `503` | `DATABASE_UNAVAILABLE` | Health check cannot reach PostgreSQL. |

## Quick manual check

With the API running, this PowerShell flow signs in as the seeded admin, keeps
the session cookie in `$session`, and calls protected endpoints:

```powershell
$base = 'http://localhost:3000'

$loginBody = @{
  identifier = 'admin'
  password   = '<ADMIN_PASSWORD>'
} | ConvertTo-Json

$login = Invoke-RestMethod -Method Post -Uri "$base/api/auth/login" `
  -ContentType 'application/json' -Body $loginBody -SessionVariable session
$login.data

(Invoke-RestMethod -Uri "$base/api/auth/me" -WebSession $session).data

$profileBody = @{
  fullName = 'IdeaHub Admin'
  bio      = 'Testing profile updates'
} | ConvertTo-Json

(Invoke-RestMethod -Method Patch -Uri "$base/api/profile" `
  -ContentType 'application/json' -Body $profileBody -WebSession $session).data

Invoke-RestMethod -Method Post -Uri "$base/api/auth/logout" -WebSession $session
```

Replace `<ADMIN_PASSWORD>` with the value from `.env`.

## Database notes

- PostgreSQL data is stored in the named Docker volume `ideahub_pgdata`, so it
  survives `docker compose down`.
- `docker compose down -v` deletes the volume and all data.
- The init script also creates the `ideahub_test` database for the automated
  test suite. `npm test` creates it automatically if it is missing and resets it
  before each run.
- The example uses host port `5434` because a local PostgreSQL often occupies
  `5432`. If you change `POSTGRES_PORT`, update both `DATABASE_URL` and
  `DATABASE_URL_TEST` to match.
- The `session` table is managed by `connect-pg-simple`, not Prisma. It is
  created on first session write and dropped by `npm run db:reset`; the store
  recreates it automatically. Avoid running `prisma migrate dev` against a
  database that already contains this extra table, as Prisma may report drift.

## API documentation status

All endpoint groups are documented above: health, auth, profile, public
feed/details, member ideas, votes, comments, admin ideas, and admin comment
moderation, with request/response examples, error codes, status transitions,
and the CSRF rationale.
