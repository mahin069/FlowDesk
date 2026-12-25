import type { Request, Response } from 'express'
import {
  clearRefreshCookie,
  getRefreshTokenFromRequest,
  setRefreshCookie,
} from '../../config/cookies.js'
import { env } from '../../config/env.js'
import { getAuthUserId } from '../../middleware/auth.middleware.js'
import { ApiError } from '../../utils/ApiError.js'
import { getUserById } from '../users/user.service.js'
import {
  login,
  logout,
  refreshAccessToken,
  register,
  requestPasswordReset,
  resetPassword,
} from './auth.service.js'
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
} from './auth.validation.js'

/**
 * Authentication controllers.
 *
 * Controllers are the HTTP boundary: they validate the body, call a service,
 * translate the result into cookies + a JSON envelope, and nothing else.
 * Errors are thrown, never caught — the centralised error handler formats them.
 */

/** Identical response for known and unknown emails (no account enumeration). */
const PASSWORD_RESET_MESSAGE =
  'If an account with that email exists, a password reset link has been sent.'

// ---------------------------------------------------------------------------
// Registration / login
// ---------------------------------------------------------------------------

export const registerHandler = async (req: Request, res: Response): Promise<void> => {
  const input = registerSchema.parse(req.body)
  const user = await register(input)

  res.status(201).json({
    success: true,
    message: 'Account created successfully',
    data: { user },
  })
}

export const loginHandler = async (req: Request, res: Response): Promise<void> => {
  const input = loginSchema.parse(req.body)
  const result = await login(input)

  // The raw refresh token travels only in an HttpOnly cookie — never in JSON.
  setRefreshCookie(res, result.refreshToken)

  res.status(200).json({
    success: true,
    message: 'Logged in successfully',
    data: {
      user: result.user,
      accessToken: result.accessToken,
      expiresIn: env.JWT_ACCESS_EXPIRES_IN,
    },
  })
}

// ---------------------------------------------------------------------------
// Refresh / logout
// ---------------------------------------------------------------------------

export const refreshHandler = async (req: Request, res: Response): Promise<void> => {
  const rawRefreshToken = getRefreshTokenFromRequest(req)

  if (!rawRefreshToken) {
    throw ApiError.unauthorized('Refresh token cookie is missing')
  }

  const result = await refreshAccessToken(rawRefreshToken)

  setRefreshCookie(res, result.refreshToken)

  res.status(200).json({
    success: true,
    message: 'Access token refreshed',
    data: {
      accessToken: result.accessToken,
      expiresIn: env.JWT_ACCESS_EXPIRES_IN,
    },
  })
}

export const logoutHandler = async (req: Request, res: Response): Promise<void> => {
  await logout(getRefreshTokenFromRequest(req))

  clearRefreshCookie(res)

  res.status(200).json({
    success: true,
    message: 'Logged out successfully',
  })
}

// ---------------------------------------------------------------------------
// Current user
// ---------------------------------------------------------------------------

export const meHandler = async (req: Request, res: Response): Promise<void> => {
  const user = await getUserById(getAuthUserId(req))

  res.status(200).json({
    success: true,
    data: { user },
  })
}

// ---------------------------------------------------------------------------
// Password reset
// ---------------------------------------------------------------------------

export const forgotPasswordHandler = async (req: Request, res: Response): Promise<void> => {
  const input = forgotPasswordSchema.parse(req.body)
  await requestPasswordReset(input)

  res.status(200).json({
    success: true,
    message: PASSWORD_RESET_MESSAGE,
  })
}

export const resetPasswordHandler = async (req: Request, res: Response): Promise<void> => {
  const input = resetPasswordSchema.parse(req.body)
  await resetPassword(input)

  res.status(200).json({
    success: true,
    message: 'Password reset successfully. Please sign in with your new password.',
  })
}
