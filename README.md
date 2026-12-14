# IdeaHub API

Backend-only JSON REST API for the IdeaHub community idea management platform.

Stack: Node.js, Express, PostgreSQL, Prisma, Argon2.

## Requirements

- Node.js 20.19+ (Node 24 recommended)
- npm
- Docker Desktop or Docker Engine with Compose

## Setup

1. Create your environment file and adjust the secrets:

   ```powershell
   Copy-Item .env.example .env
   ```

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

## Seed data

The seed script reads these variables from `.env`:

- `ADMIN_USERNAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` for the admin account.
- `SEED_MEMBER_PASSWORD` for the sample members.

Sample data:

- `admin` — admin account.
- `ahmed` and `sara` — member accounts.
- `Monthly Hackathon` — approved idea by ahmed, with two votes and two comments.
- `Linux Workshop` — pending idea by sara.
- `Tech Podcast` — rejected idea by ahmed, including a rejection reason.

The seed is safe to re-run: it upserts the users and recreates only the sample ideas.

## Database notes

- PostgreSQL data is stored in the named Docker volume `ideahub_pgdata`, so it
  survives `docker compose down`.
- `docker compose down -v` deletes the volume and all data.
- The init script also creates the `ideahub_test` database for the automated
  test suite added in a later phase.
- The example uses host port `5434` because a local PostgreSQL often occupies
  `5432`. If you change `POSTGRES_PORT`, update both `DATABASE_URL` and
  `DATABASE_URL_TEST` to match.

## API documentation

The endpoint documentation will be completed in phase 7. This phase only
includes the operational health endpoint.
