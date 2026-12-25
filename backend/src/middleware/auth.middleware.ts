import type { Request, RequestHandler } from 'express'
import { ApiError } from '../utils/ApiError.js'
import { verifyAccessToken } from '../utils/token.js'

/**
 * Authentication middleware.
 *
 * Protected routes mount `requireAuth` first. It is the *only* place a user id
 * enters the request context, and it comes exclusively from a verified JWT —
 * values supplied by the client (body, query, params, custom headers) are
 * never trusted as identity.
 */

const BEARER_PREFIX = 'bearer'

/** Extract the raw token from an `Authorization: Bearer <token>` header. */
const extractBearerToken = (authorization?: string): string | null => {
  if (!authorization) {
    return null
  }

  const [scheme, token, ...rest] = authorization.trim().split(/\s+/)

  if (!scheme || scheme.toLowerCase() !== BEARER_PREFIX || !token || rest.length > 0) {
    return null
  }

  return token
}

/**
 * Require a valid, unexpired access token.
 * On success, `req.auth` is populated and the request continues; on any
 * failure the request is rejected with a generic 401.
 */
export const requireAuth: RequestHandler = (req, _res, next) => {
  const token = extractBearerToken(req.headers.authorization)

  if (!token) {
    next(ApiError.unauthorized('Authentication required'))
    return
  }

  try {
    const payload = verifyAccessToken(token)
    req.auth = { userId: payload.sub, email: payload.email }
    next()
  } catch (error) {
    next(error)
  }
}

/**
 * Read the authenticated user id inside a protected handler.
 * Throws if the middleware was not applied — a programming error, not a
 * client one — so it fails loudly instead of silently trusting input.
 */
export const getAuthUserId = (req: Request): string => {
  if (!req.auth) {
    throw ApiError.internal('Authentication context is missing on a protected route')
  }

  return req.auth.userId
}
