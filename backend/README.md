# FlowDesk API — Backend Foundation

**Everything flows together.**

The FlowDesk backend is a production-oriented **Node.js + Express.js + TypeScript** API.
This repository is the **STEP 04 foundation**: application bootstrapping, configuration,
security, logging, routing and centralised error handling.

> Scope note: this step establishes the **backend foundation only**. There is no database,
> no ORM, no authentication, no payments and no business modules yet. Those arrive in later
> steps. The only live endpoint is the health check.

---

## 1. Technology stack

| Concern | Choice |
|---|---|
| Runtime | Node.js 20+ |
| Framework | Express.js 5 |
| Language | TypeScript 7 (strict, ESM) |
| Validation | Zod 4 |
| Security headers | Helmet |
| CORS | cors |
| Logging | Pino + pino-http (+ pino-pretty in dev) |
| Database | PostgreSQL 18 + Prisma ORM 7 (`@prisma/adapter-pg` driver adapter) |
| Env loading | dotenv |
| Dev runner | tsx |
| Testing | Vitest + Supertest |

---

## 2. Installation

Requires **Node.js 20+**.

```bash
cd backend
npm install
cp .env.example .env
```

## 3. Environment configuration

All variables are validated with Zod at startup — the process fails fast with a readable
report if anything is invalid.

| Variable | Default | Description |
|---|---|---|
| `NODE_ENV` | `development` | `development` \| `test` \| `production` |
| `PORT` | `5000` | HTTP port the server listens on |
| `CLIENT_URL` | `http://localhost:5173` | Allowed browser origin(s) for CORS — comma-separated |
| `API_PREFIX` | `/api/v1` | Base path every route is mounted under |
| `LOG_LEVEL` | `info` | `fatal` \| `error` \| `warn` \| `info` \| `debug` \| `trace` \| `silent` |
| `DATABASE_URL` | — | PostgreSQL connection string (required) used by Prisma Migrate and the client |

`.env` is git-ignored; only `.env.example` is committed. Never commit real secrets.

## 4. Development commands

```bash
npm run dev        # start with hot reload (tsx watch) → http://localhost:5000
npm run build      # generate the Prisma client + compile TypeScript → dist/
npm start          # run the compiled build (node dist/server.js)
npm run typecheck  # tsc --noEmit
npm run test       # run the Vitest suite once
npm run test:watch # run tests in watch mode
```

### Database commands

```bash
npm run db:local -- start        # start the local dev PostgreSQL cluster
npm run prisma:migrate           # create + apply a dev migration
npm run prisma:deploy            # apply pending migrations (CI/production)
npm run prisma:status            # show migration state
npm run prisma:seed              # load demonstration data
npm run prisma:studio            # open Prisma Studio
npm run prisma:generate          # regenerate the typed client
```

See [docs/database-design.md](docs/database-design.md) for the full data model,
the ER diagram, and the multi-tenant isolation strategy.

---

## 5. Project structure

```
backend/
├── src/
│   ├── config/
│   │   ├── env.ts                  Zod-validated environment
│   │   ├── cors.ts                 Allowed origins + CORS options
│   │   └── database.ts             Prisma client singleton + connection lifecycle
│   ├── generated/prisma/           Generated Prisma client (git-ignored)
│   ├── middleware/
│   │   ├── error.middleware.ts     Centralised error handler
│   │   └── not-found.middleware.ts 404 catch-all
│   ├── modules/                    Domain modules (feature-scoped)
│   │   └── health/
│   │       └── health.routes.ts
│   ├── routes/
│   │   └── index.ts                Root API router (mounts every module)
│   ├── utils/
│   │   ├── ApiError.ts             Reusable HTTP error class
│   │   └── logger.ts               Shared Pino logger
│   ├── app.ts                      Express app configuration
│   └── server.ts                   HTTP server + process lifecycle
├── prisma/
│   ├── schema.prisma               Data model (16 models, 9 enums)
│   ├── migrations/                 Committed migration history
│   └── seed.ts                     Idempotent demonstration data
├── prisma7.config.ts               Prisma CLI config (schema, migrations, seed)
├── docs/
│   └── database-design.md          Data model + ER diagram + isolation strategy
├── scripts/
│   └── db-local.sh                 Local PostgreSQL cluster helper
├── tests/                          Vitest + Supertest suites
├── .env / .env.example
├── .gitignore
├── package.json
└── tsconfig.json
```

**Why two entry files?** `app.ts` builds and configures the Express application (and is
imported directly by tests, without opening a port). `server.ts` owns the listener and
process lifecycle (startup logs, graceful shutdown).

## 6. API structure

- Every route lives under `API_PREFIX` (default `/api/v1`).
- `routes/index.ts` exposes a single `apiRouter` that mounts each domain module.
  Adding a feature in a later step means creating `modules/<name>/<name>.routes.ts`
  and registering it in one place.

### Available endpoints

| Method | Path | Description |
|---|---|---|
| GET | `/api/v1/health` | Liveness probe |

**`GET /api/v1/health` → `200 OK`**

```json
{
  "success": true,
  "message": "FlowDesk API is running",
  "status": "healthy"
}
```

## 7. Error handling approach

All failures — expected or not — funnel through a single `errorHandler` and return a
consistent JSON body:

```json
{
  "success": false,
  "message": "Route GET /api/v1/nope not found"
}
```

| Situation | Status | Behaviour |
|---|---|---|
| Unknown route | `404` | `notFoundHandler` forwards an `ApiError` |
| Malformed JSON body | `400` | body-parser `entity.parse.failed` is mapped to a clean message |
| Zod validation error | `400` | Issues are returned under `errors[]` |
| Thrown `ApiError` | its code | Message + optional `details` are surfaced |
| Anything else | `500` | Generic message; the real error is logged server-side |

Stack traces are **never** sent in `production`. In development, non-operational errors
include a `stack` field to speed up debugging.

## 8. Security foundation

- **Helmet** — secure HTTP headers by default (plus `x-powered-by` disabled).
- **CORS** — only origins listed in `CLIENT_URL` may call the API from a browser;
  requests without an `Origin` header (curl, server-to-server) are allowed.
- **Body limits** — JSON and URL-encoded parsers are capped at `1mb`.
- **Validated environment** — the server refuses to boot with invalid configuration.
- **Centralised errors** — no internal details leak to clients in production.

Authentication, rate limiting and authorization are intentionally out of scope for this step.

## 9. Testing

```bash
npm run test
```

The suite (Vitest + Supertest) drives the Express app in-process and covers the health
endpoint, 404 handling, malformed JSON, CORS allow/deny and Helmet headers.
