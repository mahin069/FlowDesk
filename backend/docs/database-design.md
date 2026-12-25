# FlowDesk — Database Design

PostgreSQL 18 · Prisma ORM 7 · multi-tenant SaaS (workspace-scoped isolation)

This document is the reference for the FlowDesk data layer. It covers the
schema, every model and relationship, the constraints and indexes, the
multi-tenant isolation strategy, and how to run migrations and seeds.

The single source of truth for the schema is
[`prisma/schema.prisma`](../prisma/schema.prisma). Everything below describes
that file plus the hand-written constraint added in the initial migration.

---

## 1. Architecture overview

FlowDesk is a **multi-tenant SaaS** application. The tenant boundary is the
**`Workspace`**. Every project, task, label, notification and billing record
belongs to exactly one workspace, and a user's access is derived from their
`WorkspaceMember` row for that workspace — never from anything the client sends.

```
                ┌────────────────────────────────────────────┐
                │                 Workspace                  │  ← tenant boundary
                └────────────────────────────────────────────┘
                        ▲            ▲             ▲     ▲
        WorkspaceMember │   Project  │   Label     │  Subscription ── Payment
                        │            │             │
                     User  ◀── Task ─┘        Notification / ActivityLog
                                 │
                 Subtask · TaskComment · Attachment · TaskLabel ── Label
```

Key design decisions:

| Decision | Rationale |
| --- | --- |
| UUID primary keys (`@db.Uuid`) | No guessable/enumerable IDs across tenants; safe for distributed insert. |
| `Task` carries its own `workspaceId` | Enables a **composite foreign key** to `Project(id, workspaceId)`, making cross-tenant tasks structurally impossible. |
| `@@unique([id, workspaceId])` on `Project` | The target key that the composite FK above references. |
| `passwordHash` is nullable | Leaves room for future OAuth-only accounts without a migration of existing rows. |
| Billing stores `Decimal`, never floats | Exact money arithmetic. No card data is ever persisted. |
| Partial unique index on `Invitation` | "One *pending* invite per workspace + email" — not expressible in the Prisma schema language, so added in SQL. |

---

## 2. Technology stack

| Layer | Choice | Version |
| --- | --- | --- |
| Database | PostgreSQL | 18.7 |
| ORM | Prisma Client (`prisma-client` generator) | 7.10.1 |
| Migrations | Prisma Migrate | 7.10.1 |
| Driver adapter | `@prisma/adapter-pg` (wraps `node-postgres`) | 7.10.1 |
| Validation | Zod | 4.x |
| Runtime | Node.js / TypeScript / Express | 20 / 7 / 5 |

Prisma 7 removes the bundled Rust query engine from the common path: the client
talks to PostgreSQL through a **driver adapter**. `@prisma/adapter-pg` owns a
`pg` connection pool, which is why the client is created exactly once (see
[§9](#9-connection-configuration)).

---

## 3. ER diagram

```mermaid
erDiagram
    User ||--o{ Workspace : "owns (ownerId)"
    User ||--o{ WorkspaceMember : "belongs to"
    Workspace ||--o{ WorkspaceMember : "has members"
    Workspace ||--o{ Invitation : "issues"
    User ||--o{ Invitation : "invited by"

    Workspace ||--o{ Project : "contains"
    User |o--o{ Project : "manages (managerId)"
    User ||--o{ Project : "created (createdById)"
    Project ||--o{ ProjectMember : "has"
    User ||--o{ ProjectMember : "is member of"

    Project ||--o{ Task : "contains (projectId, workspaceId)"
    User |o--o{ Task : "assigned (assigneeId)"
    User ||--o{ Task : "created (createdById)"

    Task ||--o{ Subtask : "contains"
    User |o--o{ Subtask : "assigned (assigneeId)"
    Task ||--o{ TaskComment : "has"
    User ||--o{ TaskComment : "writes"
    Task ||--o{ Attachment : "has"
    User ||--o{ Attachment : "uploads"

    Workspace ||--o{ Label : "defines"
    Task ||--o{ TaskLabel : "tagged with"
    Label ||--o{ TaskLabel : "applied to"

    User ||--o{ Notification : "receives"
    Workspace ||--o{ Notification : "scopes"
    Workspace ||--o{ ActivityLog : "records"
    User ||--o{ ActivityLog : "performs"

    Workspace ||--o| Subscription : "billed by"
    Subscription ||--o{ Payment : "has"

    User {
        uuid id PK
        varchar fullName
        varchar email UK
        varchar passwordHash "nullable (OAuth-ready)"
        varchar avatar
        boolean emailVerified
        varchar authProvider "nullable"
        varchar providerAccountId "nullable"
        timestamp createdAt
        timestamp updatedAt
    }

    Workspace {
        uuid id PK
        varchar name
        varchar slug UK
        text description
        varchar logo
        uuid ownerId FK
        timestamp createdAt
        timestamp updatedAt
    }

    WorkspaceMember {
        uuid id PK
        uuid userId FK
        uuid workspaceId FK
        enum role
        timestamp joinedAt
        timestamp createdAt
    }

    Invitation {
        uuid id PK
        uuid workspaceId FK
        varchar email
        enum role
        varchar tokenHash UK
        uuid invitedById FK
        timestamp expiresAt
        timestamp acceptedAt "nullable"
        timestamp createdAt
    }

    Project {
        uuid id PK
        uuid workspaceId FK
        varchar name
        text description
        enum status
        enum priority
        timestamp startDate
        timestamp dueDate
        uuid managerId FK
        uuid createdById FK
        timestamp createdAt
        timestamp updatedAt
        timestamp archivedAt
    }

    ProjectMember {
        uuid id PK
        uuid projectId FK
        uuid userId FK
        timestamp createdAt
    }

    Task {
        uuid id PK
        uuid workspaceId FK
        uuid projectId FK
        varchar title
        text description
        enum status
        enum priority
        uuid assigneeId FK
        uuid createdById FK
        timestamp startDate
        timestamp dueDate
        timestamp completedAt
        timestamp createdAt
        timestamp updatedAt
    }

    Subtask {
        uuid id PK
        uuid taskId FK
        varchar title
        boolean isCompleted
        uuid assigneeId FK
        timestamp dueDate
        timestamp createdAt
        timestamp updatedAt
    }

    TaskComment {
        uuid id PK
        uuid taskId FK
        uuid userId FK
        text content
        timestamp createdAt
        timestamp updatedAt
    }

    Attachment {
        uuid id PK
        uuid taskId FK
        uuid uploadedById FK
        varchar fileName
        varchar fileUrl
        varchar fileType
        int fileSize
        timestamp createdAt
    }

    Label {
        uuid id PK
        uuid workspaceId FK
        varchar name
        varchar color
        timestamp createdAt
    }

    TaskLabel {
        uuid taskId PK,FK
        uuid labelId PK,FK
    }

    Notification {
        uuid id PK
        uuid userId FK
        uuid workspaceId FK
        enum type
        varchar title
        text message
        boolean isRead
        uuid relatedEntityId "nullable"
        timestamp createdAt
    }

    ActivityLog {
        uuid id PK
        uuid workspaceId FK
        uuid userId FK
        varchar action
        varchar entityType
        uuid entityId "nullable"
        json metadata "nullable"
        timestamp createdAt
    }

    Subscription {
        uuid id PK
        uuid workspaceId FK,UK
        enum plan
        enum status
        enum billingInterval
        timestamp currentPeriodStart
        timestamp currentPeriodEnd
        varchar providerSubscriptionId UK
        timestamp createdAt
        timestamp updatedAt
    }

    Payment {
        uuid id PK
        uuid subscriptionId FK
        decimal amount
        varchar currency
        enum status
        varchar providerPaymentId UK
        timestamp paidAt
        timestamp createdAt
    }
```

---

## 4. Enums

| Enum | Values | Used by |
| --- | --- | --- |
| `WorkspaceRole` | `OWNER`, `ADMIN`, `PROJECT_MANAGER`, `MEMBER` | `WorkspaceMember.role`, `Invitation.role` |
| `ProjectStatus` | `PLANNING`, `ACTIVE`, `ON_HOLD`, `COMPLETED`, `ARCHIVED` | `Project.status` |
| `Priority` | `LOW`, `MEDIUM`, `HIGH`, `URGENT` | `Project.priority`, `Task.priority` |
| `TaskStatus` | `TODO`, `IN_PROGRESS`, `IN_REVIEW`, `COMPLETED` | `Task.status` |
| `NotificationType` | `TASK_ASSIGNED`, `TASK_DUE_SOON`, `TASK_COMPLETED`, `COMMENT_ADDED`, `MENTION`, `PROJECT_UPDATE`, `WORKSPACE_INVITATION` | `Notification.type` |
| `SubscriptionPlan` | `FREE`, `STARTER`, `PROFESSIONAL`, `BUSINESS`, `ENTERPRISE` | `Subscription.plan` |
| `SubscriptionStatus` | `TRIALING`, `ACTIVE`, `PAST_DUE`, `CANCELED`, `UNPAID`, `INCOMPLETE` | `Subscription.status` |
| `BillingInterval` | `MONTHLY`, `ANNUAL` | `Subscription.billingInterval` |
| `PaymentStatus` | `PENDING`, `SUCCEEDED`, `FAILED`, `REFUNDED` | `Payment.status` |

---

## 5. Models reference

### 5.1 Identity

**`User`** — a FlowDesk account.

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` | PK |
| `fullName` | `varchar(120)` | |
| `email` | `varchar(255)` | **unique** |
| `passwordHash` | `varchar(255)` | nullable — plaintext passwords are never stored |
| `avatar` | `varchar(512)` | nullable |
| `emailVerified` | `boolean` | default `false` |
| `authProvider` / `providerAccountId` | `varchar` | nullable, OAuth-ready; unique pair |
| `createdAt` / `updatedAt` | `timestamp` | |

### 5.2 Tenancy

**`Workspace`** — the tenant boundary.

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` | PK |
| `name` | `varchar(120)` | |
| `slug` | `varchar(140)` | **unique** |
| `description` | `text` | nullable |
| `logo` | `varchar(512)` | nullable |
| `ownerId` | `uuid` | FK → `User.id` (`RESTRICT`) |
| `createdAt` / `updatedAt` | `timestamp` | |

**`WorkspaceMember`** — join table `User` ↔ `Workspace`; the source of truth for
authorisation.

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` | PK |
| `userId` | `uuid` | FK → `User.id` (`CASCADE`) |
| `workspaceId` | `uuid` | FK → `Workspace.id` (`CASCADE`) |
| `role` | `WorkspaceRole` | default `MEMBER` |
| `joinedAt` / `createdAt` | `timestamp` | |

**`Invitation`** — pending workspace invite. Only the **hash** of the token is
stored.

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` | PK |
| `workspaceId` | `uuid` | FK → `Workspace.id` (`CASCADE`) |
| `email` | `varchar(255)` | invitee |
| `role` | `WorkspaceRole` | default `MEMBER` |
| `tokenHash` | `varchar(255)` | **unique** |
| `invitedById` | `uuid` | FK → `User.id` (`RESTRICT`) |
| `expiresAt` / `acceptedAt` / `createdAt` | `timestamp` | `acceptedAt` nullable |

### 5.3 Projects & tasks

**`Project`** | **`ProjectMember`** | **`Task`** | **`Subtask`** | **`TaskComment`** | **`Attachment`**

See the ER diagram in [§3](#3-er-diagram) and
[`prisma/schema.prisma`](../prisma/schema.prisma) for the exact column list.
Notable points:

- `Task` has **both** `workspaceId` and `projectId`. The pair is a composite FK
  into `Project(id, workspaceId)` — a cross-workspace task is rejected by the
  database itself.
- `Attachment` stores **metadata only** (`fileName`, `fileUrl`, `fileType`,
  `fileSize`). Binaries live in object storage, never in PostgreSQL.
- `Subtask` is a lightweight checklist item nested in a `Task`.

### 5.4 Labels

**`Label`** (workspace-scoped, unique per workspace by name) and **`TaskLabel`**
(a join table with a composite primary key, so a task cannot carry the same
label twice).

### 5.5 Notifications & audit

- **`Notification`** — per-user, workspace-scoped in-app notification.
- **`ActivityLog`** — append-only audit trail. `action` is an open string
  (`task.created`), `metadata` is `jsonb` holding a free-form snapshot.

### 5.6 Billing

- **`Subscription`** — one per workspace (`workspaceId` unique).
- **`Payment`** — charges belonging to a subscription; `amount` is
  `decimal(12,2)`. **No card data is stored** and no payment processing is
  implemented in this step.

---

## 6. Relationships & foreign keys

| Child → Parent | Columns | On delete |
| --- | --- | --- |
| `Workspace` → `User` (owner) | `ownerId` | `RESTRICT` |
| `WorkspaceMember` → `User` | `userId` | `CASCADE` |
| `WorkspaceMember` → `Workspace` | `workspaceId` | `CASCADE` |
| `Invitation` → `Workspace` | `workspaceId` | `CASCADE` |
| `Invitation` → `User` (inviter) | `invitedById` | `RESTRICT` |
| `Project` → `Workspace` | `workspaceId` | `CASCADE` |
| `Project` → `User` (manager) | `managerId` | `SET NULL` |
| `Project` → `User` (creator) | `createdById` | `RESTRICT` |
| `ProjectMember` → `Project` | `projectId` | `CASCADE` |
| `ProjectMember` → `User` | `userId` | `CASCADE` |
| **`Task` → `Project`** | **`(projectId, workspaceId)`** | **`CASCADE`** |
| `Task` → `User` (assignee) | `assigneeId` | `SET NULL` |
| `Task` → `User` (creator) | `createdById` | `RESTRICT` |
| `Subtask` → `Task` | `taskId` | `CASCADE` |
| `Subtask` → `User` (assignee) | `assigneeId` | `SET NULL` |
| `TaskComment` → `Task` | `taskId` | `CASCADE` |
| `TaskComment` → `User` | `userId` | `CASCADE` |
| `Attachment` → `Task` | `taskId` | `CASCADE` |
| `Attachment` → `User` (uploader) | `uploadedById` | `CASCADE` |
| `Label` → `Workspace` | `workspaceId` | `CASCADE` |
| `TaskLabel` → `Task` | `taskId` | `CASCADE` |
| `TaskLabel` → `Label` | `labelId` | `CASCADE` |
| `Notification` → `User` | `userId` | `CASCADE` |
| `Notification` → `Workspace` | `workspaceId` | `CASCADE` |
| `ActivityLog` → `Workspace` | `workspaceId` | `CASCADE` |
| `ActivityLog` → `User` | `userId` | `CASCADE` |
| `Subscription` → `Workspace` | `workspaceId` | `CASCADE` |
| `Payment` → `Subscription` | `subscriptionId` | `CASCADE` |

---

## 7. Unique constraints

| Constraint | Table | Purpose |
| --- | --- | --- |
| `User_email_key` | `User` | One account per email. |
| `User_authProvider_providerAccountId_key` | `User` | One external identity per provider account. |
| `Workspace_slug_key` | `Workspace` | Globally unique, URL-safe workspace slug. |
| `WorkspaceMember_userId_workspaceId_key` | `WorkspaceMember` | **No duplicate membership** for the same user + workspace. |
| `Invitation_tokenHash_key` | `Invitation` | Invite tokens cannot collide. |
| `Invitation_workspaceId_email_pending_key` | `Invitation` | **Hand-written partial unique index** — at most one *pending* invite per workspace + email. |
| `Project_id_workspaceId_key` | `Project` | Target key for the `Task` composite FK. |
| `ProjectMember_projectId_userId_key` | `ProjectMember` | A user joins a project once. |
| `Label_workspaceId_name_key` | `Label` | Label names unique inside a workspace. |
| `TaskLabel_pkey` | `TaskLabel` | Composite PK — no duplicate task ↔ label pair. |
| `Subscription_workspaceId_key` | `Subscription` | One subscription per workspace. |
| `Subscription_providerSubscriptionId_key` | `Subscription` | Unique external billing id. |
| `Payment_providerPaymentId_key` | `Payment` | Unique external payment id. |

---

## 8. Indexes

Indexes exist for the query patterns the API will use. Beyond the unique
constraints above:

| Table | Index | Serves |
| --- | --- | --- |
| `User` | `fullName`, `createdAt` | Member search; admin listings. |
| `Workspace` | `ownerId`, `createdAt` | "Workspaces I own". |
| `WorkspaceMember` | `(workspaceId, role)`, `userId` | Member lists by role; "my workspaces". |
| `Invitation` | `(workspaceId, email)`, `email`, `expiresAt` | Pending-invite lookups; expiry sweeps. |
| `Project` | `(workspaceId, status)`, `(workspaceId, priority)`, `(workspaceId, archivedAt)`, `managerId` | Board/list filters inside a workspace. |
| `ProjectMember` | `userId` | "Projects I'm on". |
| `Task` | `(projectId, status)`, `(workspaceId, status)`, `(assigneeId, status)`, `dueDate`, `priority` | Board columns, "my tasks", due-date and priority filters. |
| `Subtask` | `(taskId, isCompleted)`, `assigneeId` | Checklist rendering; "my subtasks". |
| `TaskComment` | `(taskId, createdAt)`, `userId` | Threaded task discussion. |
| `Attachment` | `taskId`, `uploadedById` | Task attachments. |
| `Label` | `workspaceId` | Workspace label picker. |
| `TaskLabel` | `labelId` | "Tasks with this label". |
| `Notification` | `(userId, isRead, createdAt)`, `workspaceId` | Unread badge + inbox feed. |
| `ActivityLog` | `(workspaceId, createdAt)`, `(entityType, entityId)`, `userId` | Workspace activity feed; per-entity history. |
| `Subscription` | `status` | Dunning / lifecycle jobs. |
| `Payment` | `(subscriptionId, createdAt)`, `status` | Billing history; reconciliation. |

---

## 9. Connection configuration

### 9.1 Environment

`DATABASE_URL` is validated by Zod in
[`src/config/env.ts`](../src/config/env.ts) and consumed by the Prisma CLI
(via [`prisma7.config.ts`](../prisma7.config.ts)) and by the runtime client.

```dotenv
DATABASE_URL="postgresql://flowdesk@127.0.0.1:5433/flowdesk_dev?schema=public"
```

`prisma7.config.ts` reads the same variable so migrations and the application
always agree on the target database:

```ts
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations", seed: "tsx prisma/seed.ts" },
  datasource: { url: process.env["DATABASE_URL"] },
});
```

### 9.2 Client

[`src/config/database.ts`](../src/config/database.ts) creates **one** pooled
client for the whole process:

- a single `PrismaPg` adapter (which owns the `pg` connection pool);
- `PrismaClient` is created lazily and cached on `globalThis` in development so
  `tsx watch` reloads do not leak pools;
- `connectDatabase()` forces a round-trip at boot and logs a readable error if
  the database is unreachable;
- `disconnectDatabase()` closes the pool and is called from the graceful
  shutdown handler in [`src/server.ts`](../src/server.ts).

See [§11](#11-multi-tenant-isolation-strategy) for how this client is intended
to be used once the API modules exist.

---

## 10. Multi-tenant isolation strategy

Security is enforced **in the database and in the service layer**, never in the
frontend.

### 10.1 Structural guarantees (database-enforced)

1. **Every tenant-owned row carries a `workspaceId`.** `Project`, `Task`,
   `Label`, `Notification` and `ActivityLog` are all directly workspace-scoped.
2. **A task cannot leave its workspace.** `Task` stores `workspaceId` alongside
   `projectId`, and the pair is a composite foreign key into
   `Project(id, workspaceId)`:

   ```sql
   ALTER TABLE "Task"
     ADD CONSTRAINT "Task_projectId_workspaceId_fkey"
     FOREIGN KEY ("projectId", "workspaceId")
     REFERENCES "Project" ("id", "workspaceId") ON DELETE CASCADE;
   ```

   Inserting a task whose `workspaceId` disagrees with its project's workspace
   raises a foreign-key violation — verified in [§13](#13-validation-results).
3. **A user can only join a workspace once** — `@@unique([userId, workspaceId])`.
4. **Deleting a workspace cascades** to its projects, tasks, labels and logs, so
   no orphaned cross-tenant data can survive.
5. **Owners cannot be deleted while they own a workspace** — `onDelete: Restrict`.

### 10.2 Service-layer rules (to be implemented in later steps)

Relational constraints cannot express every tenancy rule, so backend services
must additionally enforce:

- every request resolving a workspace resource starts from the caller's
  `WorkspaceMember` row (membership decides access);
- **`ProjectMember` may only reference users who are members of the project's
  workspace** — checked in the service layer before insert;
- `Task.assigneeId` must reference a member of the task's workspace;
- invitations and notifications are scoped to the workspace that owns them.

> **Rule of thumb:** never trust a `workspaceId` sent by the client. Derive it
> from the authenticated user's membership and constrain every query by it.

---

## 11. Migrations

Migration files live in `prisma/migrations/` and are **committed to version
control**. The initial migration is `20261217061830_init`.

```bash
# From backend/

# Create + apply a migration during development
npm run prisma:migrate -- --name add_something

# Create a migration file without applying it (to hand-edit the SQL)
npx prisma migrate dev --name add_something --create-only

# Apply pending migrations (CI / production — never prompts, never resets)
npm run prisma:deploy

# Inspect migration state
npm run prisma:status

# Regenerate the typed client after editing the schema
npm run prisma:generate
```

> The **initial migration was hand-edited** to append the partial unique index
> `Invitation_workspaceId_email_pending_key`, because the Prisma schema language
> cannot express partial indexes. If you ever recreate the initial migration,
> re-add that statement.

**Never** drop data to make a migration pass. `prisma migrate dev` will offer to
reset the database when the schema has drifted — decline and fix the migration
instead.

### Local development database

The project ships a helper for a **user-scoped** PostgreSQL cluster (no `sudo`,
no system service) that lives under `~/.flowdesk-pgdata` on port `5433`:

```bash
npm run db:local -- start     # create (first run) and start the cluster
npm run db:local -- status
npm run db:local -- stop
npm run db:local -- psql      # open a shell against flowdesk_dev
```

Override defaults with environment variables (`PGPORT`, `DATA_DIR`, `PG_BIN`,
`PGUSER`, `DB_NAME`) — see [`scripts/db-local.sh`](../scripts/db-local.sh).

---

## 12. Seeding

The seed script is [`prisma/seed.ts`](../prisma/seed.ts), wired to
`prisma db seed` through `prisma7.config.ts`.

```bash
npm run prisma:seed
# equivalently:
npx prisma db seed
```

What it creates, and why:

| Data | Multi-tenancy point |
| --- | --- |
| 2 users (Maya Chen, Daniel Okafor) | Passwords bcrypt-hashed; never plaintext. |
| 2 workspaces (`northwind-studio`, `orbit-labs`) | Different owners. |
| 4 memberships | Each user belongs to **both** workspaces with a **different role** — the classic multi-tenant case. |
| 3 projects (2 in one workspace, 1 in the other) | Independent project sets per tenant. |
| 8 tasks across `TODO`/`IN_PROGRESS`/`IN_REVIEW`/`COMPLETED` and all four priorities | Exercises board columns and filters. |
| 2 subtasks, 3 comments, 5 labels, 6 task-label links | Realistic collaboration data. |
| 2 subscriptions, 1 payment, 2 notifications, 3 activity logs | Demonstrates the billing and audit models. |

**Idempotent by construction:** every row uses a fixed UUID and an `upsert`, so
the script is safe to run repeatedly — it converges on the same state instead of
duplicating records.

Demo credentials (development only — they are **not** read from any production
configuration):

```
maya.chen@flowdesk.dev      / FlowDesk#Demo2026
daniel.okafor@flowdesk.dev  / FlowDesk#Demo2026
```

---

## 13. Validation results

All checks below were executed against the local PostgreSQL 18.7 cluster.

| # | Check | Result |
| --- | --- | --- |
| 1 | `prisma validate` | ✅ schema valid |
| 2 | `prisma generate` | ✅ client generated to `src/generated/prisma` |
| 3 | `prisma migrate dev` | ✅ `20261217061830_init` applied |
| 4 | `prisma migrate status` | ✅ "Database schema is up to date!" |
| 5 | `prisma db seed` (×2) | ✅ identical row counts — idempotent |
| 6 | Runtime connectivity | ✅ "Database connection established" on boot |
| 7 | Duplicate `WorkspaceMember` | ✅ rejected (`WorkspaceMember_userId_workspaceId_key`) |
| 8 | **Cross-tenant task insert** | ✅ rejected (`Task_projectId_workspaceId_fkey`) |
| 9 | Duplicate pending invitation | ✅ rejected (`Invitation_workspaceId_email_pending_key`) |
| 10 | Accepted invite frees the slot | ✅ new pending invite allowed |
| 11 | Duplicate user email / workspace slug | ✅ rejected |
| 12 | Workspace data separation | ✅ 5 tasks in `northwind-studio`, 3 in `orbit-labs` |
| 13 | `tsc --noEmit` | ✅ clean |
| 14 | `vitest run` | ✅ 8/8 tests pass |
| 15 | `npm run build` | ✅ compiles to `dist/` |

---

## 14. Known issues

- **`npm audit` reports 3 high-severity advisories** in the Prisma dependency
  tree (`effect` ReDoS transitively via `@prisma/config`). `npm audit fix
  --force` would downgrade Prisma to 6.x and break the code, so it was **not**
  applied. Track upstream for a patched 7.x release.
- `npm install @prisma/adapter-pg` emits an `EBADENGINE` warning on Node 20
  (that package declares `node >= 22`). It installs and runs correctly on
  Node 20.20.2 in testing; upgrading Node to 22+ is recommended.
- The frontend currently calls `VITE_API_BASE_URL=/api`, while the backend
  serves routes under `/api/v1`. Aligning the two is a later integration step.

---

## 15. Command reference

| Command | Purpose |
| --- | --- |
| `npm run prisma:generate` | Regenerate the typed client. |
| `npm run prisma:validate` | Validate `schema.prisma`. |
| `npm run prisma:format` | Format `schema.prisma`. |
| `npm run prisma:migrate` | Create + apply a dev migration. |
| `npm run prisma:deploy` | Apply pending migrations (CI/production). |
| `npm run prisma:status` | Show migration state. |
| `npm run prisma:studio` | Open Prisma Studio. |
| `npm run prisma:seed` | Run the seed script. |
| `npm run db:local -- {start\|stop\|restart\|status\|psql}` | Manage the local PostgreSQL cluster. |
