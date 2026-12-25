import type { ErrorRequestHandler } from 'express'
import { ZodError } from 'zod'
import { env } from '../config/env.js'
import { ApiError } from '../utils/ApiError.js'
import { logger } from '../utils/logger.js'

interface ErrorResponseBody {
  success: false
  message: string
  errors?: unknown
  stack?: string
}

interface NormalizedError {
  statusCode: number
  message: string
  errors?: unknown
  isOperational: boolean
}

/**
 * Detect the error thrown by `express.json()` when a request body is not
 * valid JSON (body-parser flags it with `type === 'entity.parse.failed'`).
 */
const isMalformedJsonError = (error: unknown): boolean =>
  error instanceof SyntaxError &&
  (error as { status?: number }).status === 400 &&
  (error as { type?: string }).type === 'entity.parse.failed'

/** Turn any thrown value into a predictable, safe-to-send shape. */
const normalizeError = (error: unknown): NormalizedError => {
  if (error instanceof ApiError) {
    return {
      statusCode: error.statusCode,
      message: error.message,
      errors: error.details,
      isOperational: true,
    }
  }

  if (error instanceof ZodError) {
    return {
      statusCode: 400,
      message: 'Validation failed',
      errors: error.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message,
      })),
      isOperational: true,
    }
  }

  if (isMalformedJsonError(error)) {
    return {
      statusCode: 400,
      message: 'Malformed JSON in request body',
      isOperational: true,
    }
  }

  return { statusCode: 500, message: 'Internal server error', isOperational: false }
}

/**
 * Centralised error handler. Must be registered *after* all routes so that
 * every error — expected or not — funnels through a single place.
 */
export const errorHandler: ErrorRequestHandler = (error, req, res, _next) => {
  const normalized = normalizeError(error)

  if (normalized.statusCode >= 500) {
    logger.error({ err: error, method: req.method, url: req.originalUrl }, normalized.message)
  } else {
    logger.warn({ method: req.method, url: req.originalUrl }, normalized.message)
  }

  const body: ErrorResponseBody = {
    success: false,
    message: normalized.message,
  }

  if (normalized.errors !== undefined) {
    body.errors = normalized.errors
  }

  // Never expose internal stack traces outside development.
  if (env.NODE_ENV !== 'production' && !normalized.isOperational && error instanceof Error) {
    body.stack = error.stack
  }

  res.status(normalized.statusCode).json(body)
}
