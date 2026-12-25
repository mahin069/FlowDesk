import cookieParser from 'cookie-parser'
import cors from 'cors'
import express from 'express'
import type { Express } from 'express'
import helmet from 'helmet'
import { pinoHttp } from 'pino-http'
import { corsOptions } from './config/cors.js'
import { env } from './config/env.js'
import { errorHandler } from './middleware/error.middleware.js'
import { notFoundHandler } from './middleware/not-found.middleware.js'
import { apiRouter } from './routes/index.js'
import { logger } from './utils/logger.js'

/**
 * Build and configure the Express application.
 *
 * Kept separate from `server.ts` so the app can be imported directly in tests
 * without opening a network port.
 */
export function createApp(): Express {
  const app = express()

  // --- Security ---------------------------------------------------------
  app.disable('x-powered-by')
  app.use(helmet())
  app.use(cors(corsOptions))

  // --- Observability ----------------------------------------------------
  app.use(
    pinoHttp({
      logger,
      // Health checks are polled frequently — keep them out of the logs.
      autoLogging: { ignore: (req) => req.url === `${env.API_PREFIX}/health` },
    }),
  )

  // --- Body parsing (with sensible size limits) -------------------------
  app.use(express.json({ limit: '1mb' }))
  app.use(express.urlencoded({ extended: true, limit: '1mb' }))

  // --- Cookies ----------------------------------------------------------
  // The secret signs the refresh-token cookie, so a tampered value is rejected
  // before it ever reaches a handler.
  app.use(cookieParser(env.COOKIE_SECRET))

  // --- Routes -----------------------------------------------------------
  app.use(env.API_PREFIX, apiRouter)

  // --- Error handling (must be registered last) -------------------------
  app.use(notFoundHandler)
  app.use(errorHandler)

  return app
}
