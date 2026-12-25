import { PrismaPg } from '@prisma/adapter-pg'

import { PrismaClient } from '../generated/prisma/client.js'
import { logger } from '../utils/logger.js'
import { env, isProduction } from './env.js'

/**
 * Prisma database connectivity.
 *
 * Prisma 7 does not ship a Rust query engine in the common case: the client
 * talks to PostgreSQL through a *driver adapter* (`@prisma/adapter-pg`, which
 * wraps `node-postgres`). The adapter owns a connection pool, so we create the
 * adapter — and the client — exactly once for the lifetime of the process.
 *
 * See `backend/docs/database-design.md` for the wider design.
 */

/**
 * A single adapter instance backed by a pooled `pg` connection. Reusing it is
 * what keeps the process from opening a new set of sockets on every request.
 */
const adapter = new PrismaPg({ connectionString: env.DATABASE_URL })

const createPrismaClient = (): PrismaClient =>
  new PrismaClient({
    adapter,
    log: isProduction ? ['error'] : ['warn', 'error'],
  })

/**
 * Reuse the client across hot reloads in development so `tsx watch` does not
 * leak a connection pool on every restart. In production each process gets a
 * single, long-lived instance.
 */
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient }

export const prisma: PrismaClient = globalForPrisma.prisma ?? createPrismaClient()

if (!isProduction) {
  globalForPrisma.prisma = prisma
}

/**
 * Verify connectivity at startup. Prisma connects lazily on first query, so we
 * force a round-trip here and fail loudly — with a readable message — instead
 * of letting the first user request discover a broken database.
 */
export const connectDatabase = async (): Promise<void> => {
  try {
    await prisma.$connect()
    logger.info('Database connection established')
  } catch (error) {
    logger.error(
      { err: error },
      'Failed to connect to the database. Is PostgreSQL running and is DATABASE_URL correct?',
    )
    throw error
  }
}

/**
 * Close the pool cleanly. Safe to call more than once, which makes it suitable
 * for a graceful-shutdown handler.
 */
export const disconnectDatabase = async (): Promise<void> => {
  try {
    await prisma.$disconnect()
    logger.info('Database connection closed')
  } catch (error) {
    logger.error({ err: error }, 'Error while closing the database connection')
  }
}
