/**
 * Structured logging — pino-based logger used across server and client.
 *
 * Server-side (API routes, state-store): pino writes JSON to stdout with
 * request-scoped context (level, timestamp, module).
 *
 * Client-side (settings, use-quiz-state): pino's browser build writes to
 * console with the same API, so call sites are identical.
 */

import { pino, type Logger } from 'pino'

const isBrowser = typeof window !== 'undefined'

const baseLogger: Logger = pino({
  level: process.env.LOG_LEVEL || (process.env.NODE_ENV === 'production' ? 'info' : 'debug'),
  base: {
    env: process.env.NODE_ENV || 'development',
  },
  // In the browser, pino auto-detects and uses console transport.
  // On the server, use pino-pretty in dev for readable logs, raw JSON in prod.
  transport: isBrowser
    ? undefined
    : process.env.NODE_ENV === 'production'
      ? undefined
      : { target: 'pino-pretty', options: { colorize: true, translateTime: 'HH:MM:ss' } },
})

/**
 * Create a child logger scoped to a module (e.g. `logger('state-store')`).
 * Adds a `module` field to every log line for easy filtering.
 */
export function logger(module: string): Logger {
  return baseLogger.child({ module })
}

export { baseLogger as log }
