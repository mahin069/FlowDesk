import type { CorsOptions } from 'cors'
import { ApiError } from '../utils/ApiError.js'
import { env } from './env.js'

/**
 * Origins allowed to call the API from a browser.
 * Derived from `CLIENT_URL`, which accepts a comma-separated list.
 *
 * Example: CLIENT_URL="http://localhost:5173,https://app.flowdesk.io"
 */
export const allowedOrigins: string[] = env.CLIENT_URL.split(',')
  .map((origin) => origin.trim())
  .filter(Boolean)

/**
 * Shared CORS configuration.
 *
 * Requests without an `Origin` header (curl, server-to-server, same-origin)
 * are allowed; browser requests must come from a configured origin.
 */
export const corsOptions: CorsOptions = {
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true)
      return
    }

    callback(ApiError.forbidden(`Origin "${origin}" is not allowed by CORS`))
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  maxAge: 86_400,
}
