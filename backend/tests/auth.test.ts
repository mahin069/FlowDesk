import bcrypt from 'bcrypt'
import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createApp } from '../src/app.js'
import { REFRESH_COOKIE_NAME } from '../src/config/cookies.js'
import { connectDatabase, disconnectDatabase, prisma } from '../src/config/database.js'
import { env } from '../src/config/env.js'
import { clearOutbox, peekLatestEmail } from '../src/services/email.service.js'
import { hashToken } from '../src/utils/token.js'

/**
 * Authentication integration tests.
 *
 * These run against a real PostgreSQL instance (the same database the API
 * uses) through the in-process Express app. Every user created here is
 * removed in `afterAll`, so the database — including Step 05 seed data — is
 * left exactly as it was found.
 */

const app = createApp()

const api = (path: string): string => `${env.API_PREFIX}${path}`

const VALID_PASSWORD = 'Str0ngPassw0rd'
const NEW_PASSWORD = 'Ev3nStr0ngerPass'

/** Emails created by this suite — deleted in `afterAll`. */
const createdEmails = new Set<string>()

const uniqueEmail = (label: string): string => {
  const email = `${label}.${Date.now()}.${Math.random().toString(36).slice(2, 8)}@flowdesk.test`
  createdEmails.add(email)
  return email
}

const registerPayload = (email: string): Record<string, unknown> => ({
  fullName: 'Ada Lovelace',
  email,
  password: VALID_PASSWORD,
  confirmPassword: VALID_PASSWORD,
})

/** Pull a single `name=value` pair out of a `Set-Cookie` header. */
const extractCookie = (setCookie: string | string[] | undefined, name: string): string => {
  const list = Array.isArray(setCookie) ? setCookie : setCookie ? [setCookie] : []
  const pair = list.find((cookie) => cookie.startsWith(`${name}=`))

  if (!pair) {
    throw new Error(`Cookie "${name}" was not set on the response`)
  }

  return pair.split(';')[0] as string
}

const findRawCookie = (setCookie: string | string[] | undefined, name: string): string | undefined => {
  const list = Array.isArray(setCookie) ? setCookie : setCookie ? [setCookie] : []
  return list.find((cookie) => cookie.startsWith(`${name}=`))
}

/** Register a user, sign in, and return the session credentials. */
const createSession = async (label: string) => {
  const email = uniqueEmail(label)

  const registered = await request(app).post(api('/auth/register')).send(registerPayload(email))
  const loggedIn = await request(app).post(api('/auth/login')).send({ email, password: VALID_PASSWORD })

  return {
    email,
    userId: registered.body.data.user.id as string,
    accessToken: loggedIn.body.data.accessToken as string,
    cookie: extractCookie(loggedIn.headers['set-cookie'], REFRESH_COOKIE_NAME),
  }
}

/** Read the newest password-reset token out of the development outbox. */
const resetTokenFor = (email: string): string => {
  const entry = peekLatestEmail(email)
  const resetUrl = entry?.meta?.resetUrl

  if (!resetUrl) {
    throw new Error(`No password-reset email was captured for ${email}`)
  }

  const token = new URL(resetUrl).searchParams.get('token')

  if (!token) {
    throw new Error('Password-reset URL did not contain a token')
  }

  return token
}

beforeAll(async () => {
  await connectDatabase()
})

afterAll(async () => {
  if (createdEmails.size > 0) {
    await prisma.user.deleteMany({ where: { email: { in: [...createdEmails] } } })
  }

  await disconnectDatabase()
})

// ---------------------------------------------------------------------------
// A. Registration
// ---------------------------------------------------------------------------

describe(`POST ${env.API_PREFIX}/auth/register`, () => {
  it('creates an account and returns a safe user object', async () => {
    const email = uniqueEmail('register')
    const response = await request(app).post(api('/auth/register')).send(registerPayload(email))

    expect(response.status).toBe(201)
    expect(response.body.success).toBe(true)
    expect(response.body.data.user).toMatchObject({ email, fullName: 'Ada Lovelace' })
    expect(response.body.data.user).toHaveProperty('id')
    // The safe projection must never expose credentials.
    expect(response.body.data.user).not.toHaveProperty('passwordHash')
    expect(response.body.data.user).not.toHaveProperty('password')
  })

  it('stores the password as a bcrypt hash, never plaintext', async () => {
    const email = uniqueEmail('hashing')
    await request(app).post(api('/auth/register')).send(registerPayload(email))

    const user = await prisma.user.findUniqueOrThrow({ where: { email } })

    expect(user.passwordHash).toBeTruthy()
    expect(user.passwordHash).not.toBe(VALID_PASSWORD)
    expect(user.passwordHash).toMatch(/^\$2[aby]\$/)
    await expect(bcrypt.compare(VALID_PASSWORD, user.passwordHash as string)).resolves.toBe(true)
  })

  it('rejects a duplicate email with 409', async () => {
    const email = uniqueEmail('duplicate')
    await request(app).post(api('/auth/register')).send(registerPayload(email))

    const response = await request(app).post(api('/auth/register')).send(registerPayload(email))

    expect(response.status).toBe(409)
    expect(response.body.success).toBe(false)
  })

  it('rejects mismatched passwords with 400', async () => {
    const email = uniqueEmail('mismatch')
    const response = await request(app)
      .post(api('/auth/register'))
      .send({ ...registerPayload(email), confirmPassword: 'SomethingElse123' })

    expect(response.status).toBe(400)
    expect(response.body.success).toBe(false)
    expect(response.body.errors).toEqual(
      expect.arrayContaining([expect.objectContaining({ path: 'confirmPassword' })]),
    )
  })

  it('rejects a weak password with 400', async () => {
    const email = uniqueEmail('weak')
    const response = await request(app)
      .post(api('/auth/register'))
      .send({ ...registerPayload(email), password: 'weak', confirmPassword: 'weak' })

    expect(response.status).toBe(400)
    expect(response.body.success).toBe(false)
  })
})

// ---------------------------------------------------------------------------
// B. Login
// ---------------------------------------------------------------------------

describe(`POST ${env.API_PREFIX}/auth/login`, () => {
  it('returns an access token and sets an HttpOnly refresh cookie', async () => {
    const email = uniqueEmail('login')
    await request(app).post(api('/auth/register')).send(registerPayload(email))

    const response = await request(app).post(api('/auth/login')).send({ email, password: VALID_PASSWORD })

    expect(response.status).toBe(200)
    expect(typeof response.body.data.accessToken).toBe('string')
    expect(response.body.data.user.email).toBe(email)
    expect(response.body.data.user).not.toHaveProperty('passwordHash')
    // The refresh token must not appear in the JSON body.
    expect(response.body.data).not.toHaveProperty('refreshToken')

    const cookie = findRawCookie(response.headers['set-cookie'], REFRESH_COOKIE_NAME)
    expect(cookie).toBeDefined()
    expect(cookie).toContain('HttpOnly')
    expect(cookie).toContain('SameSite=Lax')
    expect(cookie).toContain(`Path=${env.API_PREFIX}/auth`)
  })

  it('rejects an incorrect password with a generic 401', async () => {
    const email = uniqueEmail('wrongpass')
    await request(app).post(api('/auth/register')).send(registerPayload(email))

    const response = await request(app)
      .post(api('/auth/login'))
      .send({ email, password: 'TotallyWrong123' })

    expect(response.status).toBe(401)
    expect(response.body.message).toBe('Invalid email or password')
  })

  it('rejects an unknown email with the same generic 401', async () => {
    const response = await request(app)
      .post(api('/auth/login'))
      .send({ email: uniqueEmail('nobody'), password: VALID_PASSWORD })

    expect(response.status).toBe(401)
    expect(response.body.message).toBe('Invalid email or password')
  })
})

// ---------------------------------------------------------------------------
// E. Current user + middleware
// ---------------------------------------------------------------------------

describe(`GET ${env.API_PREFIX}/auth/me`, () => {
  it('rejects a request with no access token', async () => {
    const response = await request(app).get(api('/auth/me'))

    expect(response.status).toBe(401)
    expect(response.body.success).toBe(false)
  })

  it('rejects a tampered access token', async () => {
    const { accessToken } = await createSession('tampered')
    const tampered = `${accessToken.slice(0, -4)}beef`

    const response = await request(app).get(api('/auth/me')).set('Authorization', `Bearer ${tampered}`)

    expect(response.status).toBe(401)
  })

  it('returns the authenticated profile with a valid token', async () => {
    const { email, accessToken } = await createSession('me')

    const response = await request(app).get(api('/auth/me')).set('Authorization', `Bearer ${accessToken}`)

    expect(response.status).toBe(200)
    expect(response.body.data.user.email).toBe(email)
    expect(response.body.data.user).not.toHaveProperty('passwordHash')
  })
})

// ---------------------------------------------------------------------------
// C. Refresh rotation
// ---------------------------------------------------------------------------

describe(`POST ${env.API_PREFIX}/auth/refresh`, () => {
  it('rotates the refresh token and issues a new access token', async () => {
    const { cookie } = await createSession('rotate')

    const response = await request(app).post(api('/auth/refresh')).set('Cookie', cookie)

    expect(response.status).toBe(200)
    expect(typeof response.body.data.accessToken).toBe('string')

    const rotatedCookie = extractCookie(response.headers['set-cookie'], REFRESH_COOKIE_NAME)
    expect(rotatedCookie).not.toBe(cookie)
  })

  it('rejects the previous token after rotation and revokes the session family', async () => {
    const { userId, cookie } = await createSession('reuse')

    const rotated = await request(app).post(api('/auth/refresh')).set('Cookie', cookie)
    const freshCookie = extractCookie(rotated.headers['set-cookie'], REFRESH_COOKIE_NAME)

    // Replaying the already-rotated token must fail.
    const replay = await request(app).post(api('/auth/refresh')).set('Cookie', cookie)
    expect(replay.status).toBe(401)

    // Reuse is treated as a compromise: the freshly minted token dies too.
    const afterReuse = await request(app).post(api('/auth/refresh')).set('Cookie', freshCookie)
    expect(afterReuse.status).toBe(401)

    const active = await prisma.refreshToken.count({ where: { userId, revokedAt: null } })
    expect(active).toBe(0)
  })

  it('rejects an invalid refresh token', async () => {
    const response = await request(app)
      .post(api('/auth/refresh'))
      .set('Cookie', `${REFRESH_COOKIE_NAME}=not-a-real-token`)

    expect(response.status).toBe(401)
  })

  it('rejects a request with no refresh cookie', async () => {
    const response = await request(app).post(api('/auth/refresh'))

    expect(response.status).toBe(401)
  })
})

// ---------------------------------------------------------------------------
// D. Logout
// ---------------------------------------------------------------------------

describe(`POST ${env.API_PREFIX}/auth/logout`, () => {
  it('revokes the session and clears the cookie', async () => {
    const { userId, cookie } = await createSession('logout')

    const response = await request(app).post(api('/auth/logout')).set('Cookie', cookie)

    expect(response.status).toBe(200)
    expect(response.body.success).toBe(true)

    const cleared = findRawCookie(response.headers['set-cookie'], REFRESH_COOKIE_NAME)
    expect(cleared).toContain(`${REFRESH_COOKIE_NAME}=;`)

    // The revoked token can no longer be used to refresh.
    const refresh = await request(app).post(api('/auth/refresh')).set('Cookie', cookie)
    expect(refresh.status).toBe(401)

    const active = await prisma.refreshToken.count({ where: { userId, revokedAt: null } })
    expect(active).toBe(0)
  })

  it('succeeds even without a refresh cookie', async () => {
    const response = await request(app).post(api('/auth/logout'))

    expect(response.status).toBe(200)
  })
})

// ---------------------------------------------------------------------------
// F. Update profile
// ---------------------------------------------------------------------------

describe(`PATCH ${env.API_PREFIX}/users/me`, () => {
  it('requires authentication', async () => {
    const response = await request(app).patch(api('/users/me')).send({ fullName: 'No Token' })

    expect(response.status).toBe(401)
  })

  it('updates the full name and avatar', async () => {
    const { accessToken } = await createSession('profile')

    const response = await request(app)
      .patch(api('/users/me'))
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ fullName: 'Grace Hopper', avatar: 'https://cdn.flowdesk.test/avatars/grace.png' })

    expect(response.status).toBe(200)
    expect(response.body.data.user.fullName).toBe('Grace Hopper')
    expect(response.body.data.user.avatar).toBe('https://cdn.flowdesk.test/avatars/grace.png')
    expect(response.body.data.user).not.toHaveProperty('passwordHash')
  })

  it('rejects an invalid avatar URL with 400', async () => {
    const { accessToken } = await createSession('badavatar')

    const response = await request(app)
      .patch(api('/users/me'))
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ avatar: 'not-a-url' })

    expect(response.status).toBe(400)
    expect(response.body.success).toBe(false)
  })

  it('rejects an empty payload with 400', async () => {
    const { accessToken } = await createSession('emptyprofile')

    const response = await request(app)
      .patch(api('/users/me'))
      .set('Authorization', `Bearer ${accessToken}`)
      .send({})

    expect(response.status).toBe(400)
  })
})

// ---------------------------------------------------------------------------
// G / H. Forgot + reset password
// ---------------------------------------------------------------------------

describe(`POST ${env.API_PREFIX}/auth/forgot-password`, () => {
  it('captures a single-use reset link for a known email', async () => {
    const email = uniqueEmail('forgot')
    await request(app).post(api('/auth/register')).send(registerPayload(email))
    clearOutbox()

    const response = await request(app).post(api('/auth/forgot-password')).send({ email })

    expect(response.status).toBe(200)
    expect(response.body.success).toBe(true)

    const token = resetTokenFor(email)
    const stored = await prisma.passwordResetToken.findUnique({ where: { tokenHash: hashToken(token) } })

    expect(stored).not.toBeNull()
    // Only the hash is persisted — the raw token must never be in the database.
    expect(stored?.tokenHash).not.toBe(token)
  })

  it('does not reveal whether an email exists', async () => {
    const known = uniqueEmail('enumknown')
    await request(app).post(api('/auth/register')).send(registerPayload(known))

    const knownResponse = await request(app).post(api('/auth/forgot-password')).send({ email: known })
    const unknownResponse = await request(app)
      .post(api('/auth/forgot-password'))
      .send({ email: uniqueEmail('enumunknown') })

    expect(knownResponse.status).toBe(200)
    expect(unknownResponse.status).toBe(200)
    expect(unknownResponse.body).toEqual(knownResponse.body)
  })
})

describe(`POST ${env.API_PREFIX}/auth/reset-password`, () => {
  it('resets the password, invalidates sessions, and lets the user sign in again', async () => {
    const session = await createSession('reset')
    clearOutbox()

    await request(app).post(api('/auth/forgot-password')).send({ email: session.email })
    const token = resetTokenFor(session.email)

    const response = await request(app)
      .post(api('/auth/reset-password'))
      .send({ token, password: NEW_PASSWORD, confirmPassword: NEW_PASSWORD })

    expect(response.status).toBe(200)
    expect(response.body.success).toBe(true)

    // Every session opened before the reset is gone.
    const refresh = await request(app).post(api('/auth/refresh')).set('Cookie', session.cookie)
    expect(refresh.status).toBe(401)

    // The old password no longer works…
    const oldLogin = await request(app)
      .post(api('/auth/login'))
      .send({ email: session.email, password: VALID_PASSWORD })
    expect(oldLogin.status).toBe(401)

    // …and the new one does.
    const newLogin = await request(app)
      .post(api('/auth/login'))
      .send({ email: session.email, password: NEW_PASSWORD })
    expect(newLogin.status).toBe(200)
  })

  it('rejects an already-used reset token', async () => {
    const { email } = await createSession('reuse-token')
    clearOutbox()

    await request(app).post(api('/auth/forgot-password')).send({ email })
    const token = resetTokenFor(email)

    const first = await request(app)
      .post(api('/auth/reset-password'))
      .send({ token, password: NEW_PASSWORD, confirmPassword: NEW_PASSWORD })
    expect(first.status).toBe(200)

    const second = await request(app)
      .post(api('/auth/reset-password'))
      .send({ token, password: VALID_PASSWORD, confirmPassword: VALID_PASSWORD })

    expect(second.status).toBe(400)
    expect(second.body.success).toBe(false)
  })

  it('rejects an expired reset token', async () => {
    const { email } = await createSession('expired-token')
    clearOutbox()

    await request(app).post(api('/auth/forgot-password')).send({ email })
    const token = resetTokenFor(email)

    // Force the token past its expiry.
    await prisma.passwordResetToken.update({
      where: { tokenHash: hashToken(token) },
      data: { expiresAt: new Date(Date.now() - 1000) },
    })

    const response = await request(app)
      .post(api('/auth/reset-password'))
      .send({ token, password: NEW_PASSWORD, confirmPassword: NEW_PASSWORD })

    expect(response.status).toBe(400)
    expect(response.body.success).toBe(false)
  })

  it('rejects an unknown reset token', async () => {
    const response = await request(app)
      .post(api('/auth/reset-password'))
      .send({ token: 'not-a-real-token', password: NEW_PASSWORD, confirmPassword: NEW_PASSWORD })

    expect(response.status).toBe(400)
  })
})
