import { rateLimit } from 'express-rate-limit'
import type { RateLimitRequestHandler } from 'express-rate-limit'
import { isTest } from '../config/env.js'
import { ApiError } from '../utils/ApiError.js'

/**
 * Rate limiters for credential endpoints.
 *
 * These endpoints are the only ones worth brute-forcing, so they get their own
 * buckets. Limits are disabled while running the test suite to keep assertions
 * deterministic — production and development behaviour is unaffected.
 */

const createLimiter = (windowMs: number, limit: number, message: string): RateLimitRequestHandler =>
  rateLimit({
    windowMs,
    limit,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    skip: () => isTest,
    handler: (_req, _res, next) => {
      next(ApiError.tooManyRequests(message))
    },
  })

/** Registration and login: 20 attempts per 15 minutes per IP. */
export const authRateLimiter = createLimiter(
  15 * 60 * 1000,
  20,
  'Too many authentication attempts. Please try again later.',
)

/** Password reset (request + confirm): 10 attempts per hour per IP. */
export const passwordResetRateLimiter = createLimiter(
  60 * 60 * 1000,
  10,
  'Too many password reset attempts. Please try again later.',
)
