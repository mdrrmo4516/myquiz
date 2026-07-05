import { PrismaClient } from '@prisma/client'
import { logger } from './logger'

const log = logger('db')

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
  _walEnabled?: boolean
}

export const db =
  globalForPrisma.prisma ??
  new PrismaClient({
    // Silence query logging in dev — it spams the log file and slows
    // the server under high polling load.
    log: ['error', 'warn'],
  })

/**
 * Enable SQLite WAL (Write-Ahead Logging) mode for much better read/write
 * concurrency. In the default rollback-journal mode, concurrent writes can
 * fail with SQLITE_BUSY under the 1.5s polling load; WAL lets readers and
 * a single writer coexist.
 *
 * Runs once per process (idempotent — the pragma is persistent for the DB
 * file, so it survives restarts, but we re-apply to be safe).
 */
export async function enableWalMode() {
  if (globalForPrisma._walEnabled) return
  try {
    // PRAGMA journal_mode returns a row, so use $queryRawUnsafe (not
    // $executeRawUnsafe, which rejects statements that return rows).
    await db.$queryRawUnsafe('PRAGMA journal_mode=WAL')
    await db.$queryRawUnsafe('PRAGMA busy_timeout=5000')
    globalForPrisma._walEnabled = true
    log.info('SQLite WAL mode enabled (busy_timeout=5000ms)')
  } catch (e) {
    log.error({ err: e }, 'failed to enable SQLite WAL mode')
  }
}

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = db