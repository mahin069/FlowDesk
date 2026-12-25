# FlowDesk — Authentication API

STEP 06 · Cookie-based refresh tokens with short-lived JWT access tokens.

All routes are mounted under `API_PREFIX` (default `/api/v1`), so the full
paths below are relative to `http://localhost:5000/api/v1` in development.

---

## 1. How authentication works

| Credential | Format | Lifetime | Where it lives | Storage |
| --- | --- | --- | --- | --- |
| **Access token** | JWT (HS256), signed with `JWT_ACCESS_SECRET` | `JWT_ACCESS_EXPIRES_IN` (default `15m`) | `Authorization: Bearer <token>` header | Stateless — never persisted |
| **Refresh token** | 256-bit opaque random string | `REFRESH_TOKEN_EXPIRES_DAYS` (default 30) | HttpOnly cookie `flowdesk_refresh_token` | SHA-256 hash in `RefreshToken` |
| **Password reset token** | 256-bit opaque random string | `PASSWORD_RESET_EXPIRES_MINUTES` (default 30) | Emailed link query param | SHA-256 hash in `PasswordResetToken` |

Key properties:

- **Passwords** are hashed with bcrypt (`BCRYPT_ROUNDS`, default 10). Plaintext
  never reaches the database.
- **Raw tokens are never persisted.** Only their SHA-256 hashes are stored, so a
  database dump cannot be replayed as a live session.
- **User identity always comes from the verified JWT.** No endpoint accepts a
  user id from the client.
- **Refresh tokens rotate on every use.** Presenting an already-rotated token is
  treated as theft and revokes every session for that user.

### Error envelope

Every failure returns the same shape, produced by the shared error handler:

```json
{
  "success": false,
  "message": "Invalid email or password",
  "errors": [{ "path": "email", "message": "A valid email address is required" }]
}
```

`errors` is present only for validation (400) failures. Stack traces appear only
outside production and only for unexpected (non-operational) errors.

### Cookie behaviour

| Attribute | Value |
| --- | --- |
| Name | `flowdesk_refresh_token` |
| `HttpOnly` | always — unreadable from JavaScript |
| `SameSite` | `Lax` |
| `Secure` | `true` only when `NODE_ENV=production` |
| `Path` | `{API_PREFIX}/auth` (default `/api/v1/auth`) |
| `Max-Age` | `REFRESH_TOKEN_EXPIRES_DAYS × 24h` |
| Signed | yes, with `COOKIE_SECRET` — a tampered value is rejected before reaching a handler |

The cookie is scoped to the auth routes, so it is not attached to unrelated API
calls. Because it is a browser cookie, clients **must** send requests with
credentials (`fetch(..., { credentials: 'include' })` / `withCredentials: true`),
and `CLIENT_URL` must list the frontend origin so CORS returns
`Access-Control-Allow-Credentials: true`.

---

## 2. Endpoints

### A. `POST /auth/register`

Create an account. Rate-limited (20 requests / 15 min / IP).

**Body**

```json
{
  "fullName": "Ada Lovelace",
  "email": "ada@flowdesk.io",
  "password": "Str0ngPassw0rd",
  "confirmPassword": "Str0ngPassw0rd"
}
```

Password policy: 8–72 characters, at least one lowercase letter, one uppercase
letter and one digit. `confirmPassword` must match and is never persisted.

**201 Created**

```json
{
  "success": true,
  "message": "Account created successfully",
  "data": {
    "user": {
      "id": "0f2a1c1e-6a1c-4c53-9d0e-1c2a3b4c5d6e",
      "fullName": "Ada Lovelace",
      "email": "ada@flowdesk.io",
      "avatar": null,
      "emailVerified": false,
      "createdAt": "2026-12-17T06:33:58.000Z",
      "updatedAt": "2026-12-17T06:33:58.000Z"
    }
  }
}
```

| Status | When |
| --- | --- |
| 201 | Account created |
| 400 | Zod validation failed (bad email, weak password, mismatch) |
| 409 | Email already registered |
| 429 | Rate limit exceeded |

Registration does not sign the user in — call `/auth/login` next.

---

### B. `POST /auth/login`

Exchange credentials for an access token plus a refresh cookie.
Rate-limited (20 requests / 15 min / IP).

**Body**

```json
{ "email": "ada@flowdesk.io", "password": "Str0ngPassw0rd" }
```

**200 OK** — plus `Set-Cookie: flowdesk_refresh_token=…`

```json
{
  "success": true,
  "message": "Logged in successfully",
  "data": {
    "user": { "id": "…", "fullName": "Ada Lovelace", "email": "ada@flowdesk.io", "avatar": null, "emailVerified": false, "createdAt": "…", "updatedAt": "…" },
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9…",
    "expiresIn": "15m"
  }
}
```

| Status | When |
| --- | --- |
| 200 | Credentials valid |
| 400 | Missing/invalid fields |
| 401 | `Invalid email or password` — identical for unknown email and wrong password |
| 429 | Rate limit exceeded |

The refresh token is **only** delivered as an HttpOnly cookie; it is never part
of the JSON body.

---

### C. `POST /auth/refresh`

Rotate the refresh token and mint a new access token. Requires the refresh
cookie.

**Body** — none.

**200 OK** — returns a new access token and sets a new refresh cookie. The old
token is revoked in the same transaction.

```json
{
  "success": true,
  "message": "Access token refreshed",
  "data": { "accessToken": "eyJhbGciOiJIUzI1NiIs…", "expiresIn": "15m" }
}
```

| Status | When |
| --- | --- |
| 200 | Token rotated |
| 401 | Cookie missing, signature invalid, token unknown, expired, revoked, or already used |

**Reuse protection.** Rotation is a compare-and-swap on `revokedAt`. If an
already-rotated token is presented again, the server assumes the token leaked
and revokes *every* active session for that user before returning 401.

---

### D. `POST /auth/logout`

Revoke the current refresh token and clear the cookie. Idempotent.

**200 OK**

```json
{ "success": true, "message": "Logged out successfully" }
```

Responds 200 even when no cookie is present. The `Set-Cookie` header clears the
cookie by expiring it.

---

### E. `GET /auth/me`

Return the authenticated user's profile. **Requires** `Authorization: Bearer <accessToken>`.

**200 OK**

```json
{ "success": true, "data": { "user": { "id": "…", "fullName": "Ada Lovelace", "email": "ada@flowdesk.io", "avatar": null, "emailVerified": false, "createdAt": "…", "updatedAt": "…" } } }
```

| Status | When |
| --- | --- |
| 200 | Valid access token |
| 401 | Header missing, malformed, or the token is invalid/expired |

The response never contains `passwordHash` or any token data.

---

### F. `PATCH /users/me`

Update the caller's own profile. **Requires** `Authorization: Bearer <accessToken>`.

**Body** (at least one field)

```json
{ "fullName": "Grace Hopper", "avatar": "https://cdn.flowdesk.io/avatars/grace.png" }
```

`avatar` may be `null` to clear it, or an absolute URL (max 512 characters).
`fullName` is 2–120 characters.

**200 OK**

```json
{ "success": true, "message": "Profile updated successfully", "data": { "user": { "id": "…", "fullName": "Grace Hopper", "avatar": "https://cdn.flowdesk.io/avatars/grace.png", "…": "…" } } }
```

| Status | When |
| --- | --- |
| 200 | Profile updated |
| 400 | Invalid field, or an empty body |
| 401 | Missing/invalid access token |

---

### G. `POST /auth/forgot-password`

Start a password reset. Rate-limited (10 requests / hour / IP). Requires no
authentication.

**Body**

```json
{ "email": "ada@flowdesk.io" }
```

**200 OK** — always, whether or not the account exists:

```json
{
  "success": true,
  "message": "If an account with that email exists, a password reset link has been sent."
}
```

The response body and status are byte-identical for known and unknown emails, so
this endpoint cannot be used to enumerate accounts. Requesting a new link
invalidates any earlier unused link for that account.

**Development outbox.** No email provider is wired up yet, so messages are
captured in an in-memory outbox and the plain-text body is printed to the
development log. The outbox is **disabled in production**: `peekOutbox()` returns
an empty array and the reset link never appears in production logs.

---

### H. `POST /auth/reset-password`

Complete a password reset with a token from the reset email.
Rate-limited (10 requests / hour / IP).

**Body**

```json
{ "token": "<token from the reset link>", "password": "Ev3nStr0ngerPass", "confirmPassword": "Ev3nStr0ngerPass" }
```

**200 OK**

```json
{ "success": true, "message": "Password reset successfully. Please sign in with your new password." }
```

| Status | When |
| --- | --- |
| 200 | Password changed |
| 400 | Token unknown, expired, already used, or the new password fails validation |

On success the token is marked used (single-use) and **every existing refresh
session for that user is revoked**, so a leaked session cannot outlive the
password change.

---

## 3. Endpoint summary

| Method | Path | Auth | Rate limited |
| --- | --- | --- | --- |
| POST | `/auth/register` | — | yes (20 / 15 min) |
| POST | `/auth/login` | — | yes (20 / 15 min) |
| POST | `/auth/refresh` | refresh cookie | — |
| POST | `/auth/logout` | refresh cookie (optional) | — |
| GET | `/auth/me` | access token | — |
| PATCH | `/users/me` | access token | — |
| POST | `/auth/forgot-password` | — | yes (10 / h) |
| POST | `/auth/reset-password` | reset token in body | yes (10 / h) |

---

## 4. Data model

```prisma
model RefreshToken {
  id                  String    @id @default(uuid()) @db.Uuid
  userId              String    @db.Uuid
  tokenHash           String    @unique @db.VarChar(255)  // SHA-256 of the raw token
  expiresAt           DateTime
  revokedAt           DateTime?                            // set on logout / rotation / reuse
  replacedByTokenHash String?   @db.VarChar(255)           // audit trail of rotation
  createdAt           DateTime  @default(now())
  user                User      @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId])
  @@index([userId, revokedAt])
  @@index([expiresAt])
}

model PasswordResetToken {
  id        String    @id @default(uuid()) @db.Uuid
  userId    String    @db.Uuid
  tokenHash String    @unique @db.VarChar(255)
  expiresAt DateTime
  usedAt    DateTime?                                       // set on first use (single-use)
  createdAt DateTime  @default(now())
  user      User      @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId])
  @@index([expiresAt])
}
```

Rows are **revoked, not deleted** — that history is exactly what makes refresh
token reuse detectable. A user can hold many active `RefreshToken` rows, so
multiple devices are supported independently.

Migration: `prisma/migrations/20261217063358_add_auth_credentials/`.

---

## 5. Environment variables

| Variable | Required | Default | Notes |
| --- | --- | --- | --- |
| `JWT_ACCESS_SECRET` | yes | — | Signs access tokens. Minimum 32 characters. |
| `JWT_ACCESS_EXPIRES_IN` | no | `15m` | Any `jsonwebtoken` duration (`15m`, `1h`, `7d`). |
| `REFRESH_TOKEN_EXPIRES_DAYS` | no | `30` | 1–365. Also sets the cookie `Max-Age`. |
| `PASSWORD_RESET_EXPIRES_MINUTES` | no | `30` | 1–1440. |
| `COOKIE_SECRET` | yes | — | Signs the refresh cookie. Minimum 32 characters. |
| `FRONTEND_URL` | no | `http://localhost:5173` | Used to build the reset link. |
| `BCRYPT_ROUNDS` | no | `10` | 8–15. |
| `CLIENT_URL` | no | `http://localhost:5173` | CORS allow-list (comma-separated) for credentialed requests. |
| `DATABASE_URL` | yes | — | PostgreSQL connection string. |

Generate secrets with:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
```

`.env.example` documents the full set. Never commit a real `.env`.

---

## 6. Running the tests

The auth suite runs against a **real PostgreSQL instance** and cleans up every
user it creates.

```bash
# 1. Start the local database (if it is not already running)
npm run db:local start

# 2. Apply migrations
npm run prisma:migrate

# 3. Run everything
npm run typecheck
npm test
npm run build
```

`tests/auth.test.ts` covers: successful registration, duplicate email, bcrypt
password hashing, successful login, incorrect password, access-token
verification (valid / missing / tampered), refresh-token rotation, refresh reuse
detection, invalid refresh token, logout, protected-route rejection, profile
update, forgot-password (including non-enumeration), reset-password, and
expired/reused reset tokens.
