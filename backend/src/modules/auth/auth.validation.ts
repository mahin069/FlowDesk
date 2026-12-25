import { z } from 'zod'

/**
 * Request-body schemas for the authentication module.
 *
 * Every endpoint validates its input here before any business logic runs, so
 * services can assume well-formed data. Zod failures are thrown as
 * `ZodError`, which the centralised error handler renders as a 400 with
 * per-field messages.
 */

/** Email: trimmed, lower-cased, and syntactically valid. */
const emailSchema = z.string().trim().toLowerCase().email('A valid email address is required')

/**
 * Password policy.
 *
 * 72 bytes is bcrypt's effective input limit — anything longer is silently
 * truncated, so we reject it instead of accepting a password the user did not
 * actually choose.
 */
const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters long')
  .max(72, 'Password must be at most 72 characters long')
  .regex(/[a-z]/, 'Password must contain a lowercase letter')
  .regex(/[A-Z]/, 'Password must contain an uppercase letter')
  .regex(/\d/, 'Password must contain a number')

export const registerSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, 'Full name must be at least 2 characters long')
      .max(120, 'Full name must be at most 120 characters long'),
    email: emailSchema,
    password: passwordSchema,
    confirmPassword: z.string().min(1, 'Please confirm your password'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  })
  // `confirmPassword` is a transport-only field — it is dropped before the
  // value ever reaches a service.
  .transform(({ fullName, email, password }) => ({ fullName, email, password }))

export const loginSchema = z.object({
  email: emailSchema,
  // Deliberately lax: existing passwords are not re-validated against the
  // current policy at sign-in time.
  password: z.string().min(1, 'Password is required'),
})

export const forgotPasswordSchema = z.object({
  email: emailSchema,
})

export const resetPasswordSchema = z
  .object({
    token: z.string().trim().min(1, 'Reset token is required'),
    password: passwordSchema,
    confirmPassword: z.string().min(1, 'Please confirm your password'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  })
  .transform(({ token, password }) => ({ token, password }))
