import type { Server } from 'node:http'
import { createApp } from './app.js'
import { connectDatabase, disconnectDatabase } from './config/database.js'
import { env } from './config/env.js'
import { logger } from './utils/logger.js'

/**
 * Server entry point.
 *
 * Owns the HTTP listener and process lifecycle (startup logs + graceful
 * shutdown). All Express configuration lives in `app.ts`.
 */
const app = createApp()

const server: Server = app.listen(env.PORT, () => {
  const baseUrl = `http://localhost:${env.PORT}`
  logger.info(`FlowDesk API listening on ${baseUrl}`)
  logger.info(`Environment: ${env.NODE_ENV}`)
  logger.info(`Health check: ${baseUrl}${env.API_PREFIX}/health`)
})

/**
 * Warm the database connection pool on boot. A missing database is logged
 * loudly but does not stop the HTTP server — the health endpoint stays
 * reachable so operators can diagnose the outage.
 */
void connectDatabase().catch(() => {
  logger.warn('Continuing without a verified database connection')
})

/** Close the server gracefully, forcing exit if connections refuse to drain. */
const shutdown = (signal: NodeJS.Signals): void => {
  logger.info(`${signal} received — shutting down gracefully`)

  server.close(async (error) => {
    if (error) {
      logger.error({ err: error }, 'Failed to close the HTTP server cleanly')
      await disconnectDatabase()
      process.exit(1)
    }

    logger.info('HTTP server closed')
    await disconnectDatabase()
    process.exit(0)
  })

  setTimeout(() => {
    logger.error('Forcing shutdown after timeout')
    process.exit(1)
  }, 10_000).unref()
}

process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)

process.on('unhandledRejection', (reason) => {
  logger.error({ err: reason }, 'Unhandled promise rejection')
  process.exit(1)
})

process.on('uncaughtException', (error) => {
  logger.error({ err: error }, 'Uncaught exception')
  process.exit(1)
})
