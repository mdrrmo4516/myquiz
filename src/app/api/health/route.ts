import { NextResponse } from 'next/server'
import { db, enableWalMode } from '@/lib/db'
import { isHydrated } from '@/lib/state-store'
import { logger } from '@/lib/logger'

const log = logger('health')

export const dynamic = 'force-dynamic'

/**
 * Lightweight health check for deployment monitoring / load balancers.
 *
 * Returns 200 if the server is up and the database is reachable; returns
 * 503 otherwise so the orchestrator can restart the instance.
 *
 * Response body: { status, db, hydrated, wal, uptime, timestamp, responseMs }
 */
export async function GET() {
  const start = Date.now()
  let dbOk = false
  let hydrated = false
  let wal = false

  try {
    // A trivial query confirms the DB connection + Prisma client work.
    await db.competitionState.count()
    dbOk = true
    // Ensure WAL mode is on (idempotent — runs once per process).
    await enableWalMode()
    // Confirm WAL is actually active.
    const rows = await db.$queryRaw<{ journal_mode: string }[]>`PRAGMA journal_mode`
    wal = String(rows[0]?.journal_mode).toLowerCase() === 'wal'
  } catch (e) {
    log.error({ err: e }, 'health check: DB unreachable')
  }

  try {
    hydrated = isHydrated()
  } catch {
    hydrated = false
  }

  const healthy = dbOk
  const status = healthy ? 'ok' : 'degraded'
  const httpStatus = healthy ? 200 : 503

  return NextResponse.json(
    {
      status,
      db: dbOk,
      hydrated,
      wal,
      uptime: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
      responseMs: Date.now() - start,
    },
    { status: httpStatus },
  )
}
