import { pino } from 'pino'
import { env } from '../config/env.js'

/**
 * Shared application logger (Pino).
 *
 * - In development it pretty-prints with colours for readability.
 * - In test it is silenced so the suite output stays clean.
 * - In production it emits structured JSON, ready for log shipping.
 */
const isDevelopment = env.NODE_ENV === 'development'
const isTest = env.NODE_ENV === 'test'

export const logger = pino({
  level: isTest ? 'silent' : env.LOG_LEVEL,
  base: { service: 'flowdesk-api' },
  ...(isDevelopment
    ? {
        transport: {
          target: 'pino-pretty',
          options: {
            colorize: true,
            translateTime: 'SYS:HH:MM:ss.l',
            ignore: 'pid,hostname,service',
          },
        },
      }
    : {}),
})
