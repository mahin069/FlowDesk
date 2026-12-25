import type { z } from 'zod'
import type {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
} from './auth.validation.js'

/**
 * Types for the authentication module.
 *
 * Input types are inferred from the Zod schemas so the validated shape and the
 * type the service receives can never drift apart.
 */

export type RegisterInput = z.infer<typeof registerSchema>
export type LoginInput = z.infer<typeof loginSchema>
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>

/**
 * The only user shape the API ever exposes.
 *
 * `passwordHash` and every token-related field are deliberately absent — a
 * safe user object cannot leak credentials by construction.
 */
export interface SafeUser {
  id: string
  fullName: string
  email: string
  avatar: string | null
  emailVerified: boolean
  createdAt: Date
  updatedAt: Date
}

/** Result of a successful sign-in. */
export interface LoginResult {
  user: SafeUser
  accessToken: string
  refreshToken: string
}

/** Result of a successful token rotation. */
export interface RefreshResult {
  userId: string
  accessToken: string
  refreshToken: string
}
