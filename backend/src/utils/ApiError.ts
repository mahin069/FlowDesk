/**
 * ApiError — a single, reusable error type for the FlowDesk API.
 *
 * Throwing an `ApiError` anywhere in the request lifecycle guarantees the
 * client receives a predictable JSON body with a meaningful HTTP status code.
 * Errors that are *not* `ApiError` (or a known library error) are treated as
 * unexpected and reported as `500 Internal Server Error`.
 */
export class ApiError extends Error {
  /** HTTP status code that should be sent to the client. */
  readonly statusCode: number

  /** Optional machine-readable context (validation issues, error codes, …). */
  readonly details?: unknown

  /** `true` when the error is expected and safe to surface to the client. */
  readonly isOperational: boolean

  constructor(statusCode: number, message: string, details?: unknown) {
    super(message)

    this.name = 'ApiError'
    this.statusCode = statusCode
    this.details = details
    this.isOperational = true

    Error.captureStackTrace(this, ApiError)
  }

  static badRequest(message = 'Bad request', details?: unknown): ApiError {
    return new ApiError(400, message, details)
  }

  static unauthorized(message = 'Unauthorized', details?: unknown): ApiError {
    return new ApiError(401, message, details)
  }

  static forbidden(message = 'Forbidden', details?: unknown): ApiError {
    return new ApiError(403, message, details)
  }

  static notFound(message = 'Resource not found', details?: unknown): ApiError {
    return new ApiError(404, message, details)
  }

  static conflict(message = 'Resource already exists', details?: unknown): ApiError {
    return new ApiError(409, message, details)
  }

  static tooManyRequests(
    message = 'Too many requests, please try again later',
    details?: unknown,
  ): ApiError {
    return new ApiError(429, message, details)
  }

  static internal(message = 'Internal server error', details?: unknown): ApiError {
    return new ApiError(500, message, details)
  }
}
