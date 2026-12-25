import 'dotenv/config'
import { z } from 'zod'

/**
 * Environment schema for the FlowDesk API.
 *
 * Every value the server needs is validated here, once, at startup. If the
 * configuration is invalid the process fails fast with a readable report
 * instead of crashing mysteriously later on.
 */
const isValidUrl = (value: string): boolean => {
  try {
    new URL(value)
    return true
  } catch {
    return false
  }
}

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),

  PORT: z.coerce
    .number({ error: 'PORT must be a number' })
    .int('PORT must be an integer')
    .min(0, 'PORT must be between 0 and 65535')
    .max(65535, 'PORT must be between 0 and 65535')
    .default(5000),

  /** Comma-separated list of browser origins allowed to call the API (CORS). */
  CLIENT_URL: z
    .string()
    .min(1, 'CLIENT_URL is required')
    .default('http://localhost:5173')
    .refine(
      (value) =>
        value
          .split(',')
          .map((origin) => origin.trim())
          .filter(Boolean)
          .every(isValidUrl),
      { message: 'CLIENT_URL must be a comma-separated list of valid URLs' },
    ),

  /** Base path every API route is mounted under, e.g. `/api/v1`. */
  API_PREFIX: z
    .string()
    .regex(/^\/[A-Za-z0-9/_-]*$/, 'API_PREFIX must start with "/" and contain no trailing spaces')
    .default('/api/v1'),

  LOG_LEVEL: z
    .enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'])
    .default('info'),

  /** PostgreSQL connection string consumed by the Prisma driver adapter. */
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),

  // --- Authentication -----------------------------------------------------
  /** Secret used to sign short-lived JWT access tokens. */
  JWT_ACCESS_SECRET: z
    .string()
    .min(32, 'JWT_ACCESS_SECRET must be at least 32 characters long'),

  /** Access-token lifetime, as a `jsonwebtoken` duration string (e.g. `15m`). */
  JWT_ACCESS_EXPIRES_IN: z.string().min(1).default('15m'),

  /** Refresh-token lifetime in days. */
  REFRESH_TOKEN_EXPIRES_DAYS: z.coerce
    .number({ error: 'REFRESH_TOKEN_EXPIRES_DAYS must be a number' })
    .int('REFRESH_TOKEN_EXPIRES_DAYS must be an integer')
    .min(1)
    .max(365)
    .default(30),

  /** Password-reset link lifetime in minutes. */
  PASSWORD_RESET_EXPIRES_MINUTES: z.coerce
    .number({ error: 'PASSWORD_RESET_EXPIRES_MINUTES must be a number' })
    .int('PASSWORD_RESET_EXPIRES_MINUTES must be an integer')
    .min(1)
    .max(1440)
    .default(30),

  /** Workspace invitation link lifetime in days. */
  WORKSPACE_INVITATION_EXPIRES_DAYS: z.coerce
    .number({ error: 'WORKSPACE_INVITATION_EXPIRES_DAYS must be a number' })
    .int('WORKSPACE_INVITATION_EXPIRES_DAYS must be an integer')
    .min(1)
    .max(90)
    .default(7),

  /** Secret used to sign the refresh-token cookie. */
  COOKIE_SECRET: z.string().min(32, 'COOKIE_SECRET must be at least 32 characters long'),

  /** Public URL of the web app — used to build links inside emails. */
  FRONTEND_URL: z
    .string()
    .min(1, 'FRONTEND_URL is required')
    .default('http://localhost:5173')
    .refine(isValidUrl, { message: 'FRONTEND_URL must be a valid URL' }),

  /** bcrypt work factor. Higher is slower and more resistant to brute force. */
  BCRYPT_ROUNDS: z.coerce
    .number({ error: 'BCRYPT_ROUNDS must be a number' })
    .int('BCRYPT_ROUNDS must be an integer')
    .min(8, 'BCRYPT_ROUNDS must be between 8 and 15')
    .max(15, 'BCRYPT_ROUNDS must be between 8 and 15')
    .default(10),
})

export type Env = z.infer<typeof envSchema>

const formatIssues = (error: z.ZodError): string =>
  error.issues
    .map((issue) => `  - ${issue.path.join('.') || '(root)'}: ${issue.message}`)
    .join('\n')

const parsed = envSchema.safeParse(process.env)

if (!parsed.success) {
  console.error(
    [
      '',
      '[FlowDesk] Invalid environment configuration:',
      formatIssues(parsed.error),
      '',
      'Compare your .env file against .env.example and try again.',
      '',
    ].join('\n'),
  )
  process.exit(1)
}

/** Validated, strongly typed environment configuration. */
export const env: Env = parsed.data

export const isProduction = env.NODE_ENV === 'production'
export const isDevelopment = env.NODE_ENV === 'development'
export const isTest = env.NODE_ENV === 'test'
