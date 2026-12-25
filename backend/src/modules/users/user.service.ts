import type { User } from '../../generated/prisma/client.js'
import { prisma } from '../../config/database.js'
import { ApiError } from '../../utils/ApiError.js'
import type { SafeUser } from '../auth/auth.types.js'
import type { UpdateProfileInput } from './user.validation.js'

/**
 * Users module — reading and updating a user's own profile.
 *
 * This module owns the "safe user" projection: the single place that decides
 * which columns of `User` may leave the server.
 */

/**
 * Project a database row into the safe, client-facing shape.
 * Never add `passwordHash`, `authProvider` or token fields here.
 */
export const toSafeUser = (user: User): SafeUser => ({
  id: user.id,
  fullName: user.fullName,
  email: user.email,
  avatar: user.avatar,
  emailVerified: user.emailVerified,
  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
})

/** Load the authenticated user's profile. */
export const getUserById = async (userId: string): Promise<SafeUser> => {
  const user = await prisma.user.findUnique({ where: { id: userId } })

  // A syntactically valid token can still reference a deleted account.
  if (!user) {
    throw ApiError.unauthorized('Your account is no longer available')
  }

  return toSafeUser(user)
}

/** Update the caller's own profile. Only whitelisted fields are written. */
export const updateUserProfile = async (
  userId: string,
  input: UpdateProfileInput,
): Promise<SafeUser> => {
  const existing = await prisma.user.findUnique({ where: { id: userId }, select: { id: true } })

  if (!existing) {
    throw ApiError.notFound('User not found')
  }

  const user = await prisma.user.update({
    where: { id: userId },
    data: {
      ...(input.fullName !== undefined ? { fullName: input.fullName } : {}),
      ...(input.avatar !== undefined ? { avatar: input.avatar } : {}),
    },
  })

  return toSafeUser(user)
}
