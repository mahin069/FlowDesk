import { createHash, randomBytes } from 'node:crypto'
import jwt from 'jsonwebtoken'
import type { SignOptions } from 'jsonwebtoken'
import { z } from 'zod'
import { env } from '../config/env.js'
import { ApiError } from './ApiError.js'

/**
 * Token primitives shared by the authentication and users modules.
 *
 * Two kinds of credentials exist:
 *
 *  1. **Access tokens** — short-lived, stateless JWTs sent in the
 *     `Authorization: Bearer …` header on every request.
 *  2. **Opaque tokens** — high-entropy random strings (refresh tokens and
 *     password-reset tokens). Only their SHA-256 hash is ever persisted, so a
 *     database leak cannot be replayed as a live credential.
 */

// ---------------------------------------------------------------------------
// Opaque tokens
// ---------------------------------------------------------------------------

const OPAQUE_TOKEN_BYTES = 32

/** Generate a 256-bit URL-safe random token. */
export const generateOpaqueToken = (): string => randomBytes(OPAQUE_TOKEN_BYTES).toString('base64url')

/**
 * Deterministic SHA-256 hash of a token.
 *
 * Deterministic on purpose: the hash is what we store and look up, so lookups
 * must be reproducible. SHA-256 (not bcrypt) is correct here because the input
 * already has 256 bits of entropy — there is nothing to brute force.
 */
export const hashToken = (token: string): string => createHash('sha256').update(token).digest('hex')

/** Expiry timestamp for a newly issued refresh token. */
export const refreshTokenExpiresAt = (now: Date = new Date()): Date =>
  new Date(now.getTime() + env.REFRESH_TOKEN_EXPIRES_DAYS * 24 * 60 * 60 * 1000)

/** Expiry timestamp for a newly issued password-reset token. */
export const passwordResetExpiresAt = (now: Date = new Date()): Date =>
  new Date(now.getTime() + env.PASSWORD_RESET_EXPIRES_MINUTES * 60 * 1000)

/** Expiry timestamp for a newly issued workspace invitation token. */
export const invitationExpiresAt = (now: Date = new Date()): Date =>
  new Date(now.getTime() + env.WORKSPACE_INVITATION_EXPIRES_DAYS * 24 * 60 * 60 * 1000)

// ---------------------------------------------------------------------------
// Access tokens (JWT)
// ---------------------------------------------------------------------------

const accessTokenPayloadSchema = z.object({
  sub: z.string().min(1),
  email: z.string().min(1),
  type: z.literal('access'),
})

export type AccessTokenPayload = z.infer<typeof accessTokenPayloadSchema>

/**
 * Sign a short-lived access token. The user id lives in the standard `sub`
 * claim so it can never be confused with a client-supplied value.
 */
export const signAccessToken = (userId: string, email: string): string =>
  jwt.sign({ email, type: 'access' }, env.JWT_ACCESS_SECRET, {
    subject: userId,
    expiresIn: env.JWT_ACCESS_EXPIRES_IN as SignOptions['expiresIn'],
  })

/**
 * Verify an access token's signature and expiry.
 * Any failure is collapsed into a single generic 401 — callers must never
 * learn *why* a token was rejected.
 */
export const verifyAccessToken = (token: string): AccessTokenPayload => {
  let decoded: unknown

  try {
    decoded = jwt.verify(token, env.JWT_ACCESS_SECRET)
  } catch {
    throw ApiError.unauthorized('Invalid or expired access token')
  }

  if (typeof decoded === 'string') {
    throw ApiError.unauthorized('Invalid or expired access token')
  }

  const payload = accessTokenPayloadSchema.safeParse({
    sub: (decoded as { sub?: unknown }).sub,
    email: (decoded as { email?: unknown }).email,
    type: (decoded as { type?: unknown }).type,
  })

  if (!payload.success) {
    throw ApiError.unauthorized('Invalid or expired access token')
  }

  return payload.data
}
