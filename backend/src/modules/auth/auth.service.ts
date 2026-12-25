import { prisma } from '../../config/database.js'
import { env } from '../../config/env.js'
import { buildPasswordResetUrl, sendPasswordResetEmail } from '../../services/email.service.js'
import { ApiError } from '../../utils/ApiError.js'
import { DUMMY_PASSWORD_HASH, hashPassword, verifyPassword } from '../../utils/password.js'
import {
  generateOpaqueToken,
  hashToken,
  passwordResetExpiresAt,
  refreshTokenExpiresAt,
  signAccessToken,
} from '../../utils/token.js'
import { toSafeUser } from '../users/user.service.js'
import type {
  ForgotPasswordInput,
  LoginInput,
  LoginResult,
  RefreshResult,
  RegisterInput,
  ResetPasswordInput,
  SafeUser,
} from './auth.types.js'

/**
 * Authentication service — all credential logic lives here.
 *
 * Controllers stay thin: they validate input, call these functions, and set
 * cookies. Nothing in this file ever returns a password hash or a raw token
 * that has already been persisted.
 */

/** Prisma's unique-constraint violation code (e.g. duplicate email). */
const isUniqueConstraintError = (error: unknown): boolean =>
  typeof error === 'object' && error !== null && (error as { code?: string }).code === 'P2002'

/**
 * Revoke every active refresh token for a user.
 * Used after a password reset and when refresh-token reuse is detected.
 */
export const revokeAllUserSessions = async (userId: string): Promise<void> => {
  await prisma.refreshToken.updateMany({
    where: { userId, revokedAt: null },
    data: { revokedAt: new Date() },
  })
}

// ---------------------------------------------------------------------------
// Registration
// ---------------------------------------------------------------------------

export const register = async (input: RegisterInput): Promise<SafeUser> => {
  const existing = await prisma.user.findUnique({ where: { email: input.email } })

  if (existing) {
    throw ApiError.conflict('An account with this email already exists')
  }

  const passwordHash = await hashPassword(input.password)

  try {
    const user = await prisma.user.create({
      data: { fullName: input.fullName, email: input.email, passwordHash },
    })

    return toSafeUser(user)
  } catch (error) {
    // Two concurrent registrations can both pass the check above; the unique
    // index on `email` is the real guard.
    if (isUniqueConstraintError(error)) {
      throw ApiError.conflict('An account with this email already exists')
    }

    throw error
  }
}

// ---------------------------------------------------------------------------
// Login / logout
// ---------------------------------------------------------------------------

export const login = async (input: LoginInput): Promise<LoginResult> => {
  const user = await prisma.user.findUnique({ where: { email: input.email } })

  // Always perform a bcrypt comparison — even for an unknown email — so the
  // response time cannot be used to enumerate accounts.
  const passwordMatches = await verifyPassword(input.password, user?.passwordHash ?? DUMMY_PASSWORD_HASH)

  if (!user || !user.passwordHash || !passwordMatches) {
    throw ApiError.unauthorized('Invalid email or password')
  }

  const accessToken = signAccessToken(user.id, user.email)
  const refreshToken = generateOpaqueToken()

  // Only the hash is persisted; the raw value leaves the server in a cookie.
  await prisma.refreshToken.create({
    data: {
      userId: user.id,
      tokenHash: hashToken(refreshToken),
      expiresAt: refreshTokenExpiresAt(),
    },
  })

  return { user: toSafeUser(user), accessToken, refreshToken }
}

/**
 * Revoke a single refresh token. Idempotent: an unknown or already-revoked
 * token is a no-op, so logging out twice is harmless.
 */
export const logout = async (rawRefreshToken: string | null): Promise<void> => {
  if (!rawRefreshToken) {
    return
  }

  await prisma.refreshToken.updateMany({
    where: { tokenHash: hashToken(rawRefreshToken), revokedAt: null },
    data: { revokedAt: new Date() },
  })
}

// ---------------------------------------------------------------------------
// Refresh-token rotation
// ---------------------------------------------------------------------------

export const refreshAccessToken = async (rawRefreshToken: string): Promise<RefreshResult> => {
  const record = await prisma.refreshToken.findUnique({ where: { tokenHash: hashToken(rawRefreshToken) } })

  if (!record) {
    throw ApiError.unauthorized('Invalid refresh token')
  }

  if (record.revokedAt) {
    // A revoked token being presented again means it leaked and is being
    // replayed. Treat the whole session family as compromised.
    await revokeAllUserSessions(record.userId)
    throw ApiError.unauthorized('Invalid refresh token')
  }

  if (record.expiresAt.getTime() <= Date.now()) {
    throw ApiError.unauthorized('Invalid refresh token')
  }

  const newRawToken = generateOpaqueToken()
  const newTokenHash = hashToken(newRawToken)

  // Rotation is a compare-and-swap: the old row is only revoked if it is still
  // active. Two simultaneous refreshes therefore cannot both succeed, which is
  // what makes reuse detectable instead of silently allowing a fork.
  const rotation = await prisma.$transaction(async (tx) => {
    const claimed = await tx.refreshToken.updateMany({
      where: { id: record.id, revokedAt: null },
      data: { revokedAt: new Date(), replacedByTokenHash: newTokenHash },
    })

    if (claimed.count === 0) {
      return null
    }

    return tx.refreshToken.create({
      data: {
        userId: record.userId,
        tokenHash: newTokenHash,
        expiresAt: refreshTokenExpiresAt(),
      },
    })
  })

  if (!rotation) {
    await revokeAllUserSessions(record.userId)
    throw ApiError.unauthorized('Invalid refresh token')
  }

  const user = await prisma.user.findUnique({ where: { id: record.userId } })

  if (!user) {
    await revokeAllUserSessions(record.userId)
    throw ApiError.unauthorized('Invalid refresh token')
  }

  return {
    userId: user.id,
    accessToken: signAccessToken(user.id, user.email),
    refreshToken: newRawToken,
  }
}

// ---------------------------------------------------------------------------
// Password reset
// ---------------------------------------------------------------------------

/**
 * Begin a password reset.
 *
 * Resolves identically whether or not the email exists — the caller cannot
 * learn which accounts are registered.
 */
export const requestPasswordReset = async (input: ForgotPasswordInput): Promise<void> => {
  const user = await prisma.user.findUnique({ where: { email: input.email } })

  if (!user || !user.passwordHash) {
    return
  }

  const rawToken = generateOpaqueToken()

  await prisma.$transaction([
    // Invalidate any earlier, still-usable link so only the newest works.
    prisma.passwordResetToken.updateMany({
      where: { userId: user.id, usedAt: null },
      data: { usedAt: new Date() },
    }),
    prisma.passwordResetToken.create({
      data: {
        userId: user.id,
        tokenHash: hashToken(rawToken),
        expiresAt: passwordResetExpiresAt(),
      },
    }),
  ])

  await sendPasswordResetEmail({
    to: user.email,
    fullName: user.fullName,
    resetUrl: buildPasswordResetUrl(rawToken),
    expiresInMinutes: env.PASSWORD_RESET_EXPIRES_MINUTES,
  })
}

/**
 * Complete a password reset.
 *
 * A reset token is single-use, time-boxed, and revokes every existing session
 * once it succeeds.
 */
export const resetPassword = async (input: ResetPasswordInput): Promise<void> => {
  const record = await prisma.passwordResetToken.findUnique({
    where: { tokenHash: hashToken(input.token) },
  })

  if (!record || record.usedAt || record.expiresAt.getTime() <= Date.now()) {
    throw ApiError.badRequest('Invalid or expired password reset token')
  }

  const passwordHash = await hashPassword(input.password)

  await prisma.$transaction(async (tx) => {
    // Single-use guard: claim the token atomically before acting on it.
    const claimed = await tx.passwordResetToken.updateMany({
      where: { id: record.id, usedAt: null },
      data: { usedAt: new Date() },
    })

    if (claimed.count === 0) {
      throw ApiError.badRequest('Invalid or expired password reset token')
    }

    await tx.user.update({ where: { id: record.userId }, data: { passwordHash } })

    // Any session opened with the old password is no longer trustworthy.
    await tx.refreshToken.updateMany({
      where: { userId: record.userId, revokedAt: null },
      data: { revokedAt: new Date() },
    })
  })
}
