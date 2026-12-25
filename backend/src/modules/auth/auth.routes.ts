import { Router } from 'express'
import { requireAuth } from '../../middleware/auth.middleware.js'
import { authRateLimiter, passwordResetRateLimiter } from '../../middleware/rate-limit.middleware.js'
import {
  forgotPasswordHandler,
  loginHandler,
  logoutHandler,
  meHandler,
  refreshHandler,
  registerHandler,
  resetPasswordHandler,
} from './auth.controller.js'

/**
 * Authentication routes.
 *
 * Mounted at `{API_PREFIX}/auth` (default: `/api/v1/auth`).
 *
 * Endpoints that accept credentials are rate-limited; `/auth/me` is protected
 * by the access-token middleware.
 */
export const authRouter = Router()

authRouter.post('/register', authRateLimiter, registerHandler)
authRouter.post('/login', authRateLimiter, loginHandler)
authRouter.post('/refresh', refreshHandler)
authRouter.post('/logout', logoutHandler)
authRouter.get('/me', requireAuth, meHandler)
authRouter.post('/forgot-password', passwordResetRateLimiter, forgotPasswordHandler)
authRouter.post('/reset-password', passwordResetRateLimiter, resetPasswordHandler)
