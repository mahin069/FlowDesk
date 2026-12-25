import type { RequestHandler } from 'express'
import { ApiError } from '../utils/ApiError.js'

/**
 * Catch-all for requests that did not match any registered route.
 * Forwards a 404 `ApiError` to the centralised error handler so the client
 * receives the same JSON shape as every other failure.
 */
export const notFoundHandler: RequestHandler = (req, _res, next) => {
  next(ApiError.notFound(`Route ${req.method} ${req.originalUrl} not found`))
}
