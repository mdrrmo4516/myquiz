import { NextResponse, type NextRequest } from 'next/server'
import { getState, isHydrated, dispatch, persistState, restoreState, getStateEtag } from '@/lib/state-store'
import { getAllCategories, getAllParticipants, getAllQuestions, getCompetitionMeta } from '@/lib/queries'
import { db, enableWalMode } from '@/lib/db'

// Force dynamic — never cache at the CDN/proxy layer (we do our own ETag).
export const dynamic = 'force-dynamic'
export const revalidate = 0

export async function GET(req: NextRequest) {
  // Enable SQLite WAL mode once per process (idempotent).
  await enableWalMode()

  // Hydrate from the DB on first access (or after server restart)
  if (!isHydrated()) {
    const [categories, questions, participants, meta] = await Promise.all([
      getAllCategories(),
      getAllQuestions(),
      getAllParticipants(),
      getCompetitionMeta(),
    ])
    dispatch({
      type: 'HYDRATE',
      payload: { categories, questions, participants, title: meta.title, subtitle: meta.subtitle },
    })
    // Restore crash-recovery state (round, displayMode, scores, used flags)
    await restoreState(db)
    // Re-fetch participants/questions to pick up restored scores/used flags
    const [restoredParticipants, restoredQuestions] = await Promise.all([
      getAllParticipants(),
      getAllQuestions(),
    ])
    dispatch({ type: 'SET_PARTICIPANTS', payload: restoredParticipants })
    dispatch({ type: 'SET_QUESTIONS', payload: restoredQuestions })
  }

  // Persist state to SQLite every ~10s for crash recovery (batched in a
  // single $transaction to avoid blocking the event loop).
  await persistState(db)

  // ── ETag / 304 support ──
  // If the client's If-None-Match matches the current state ETag, return
  // 304 with no body — the client keeps its cached copy. This cuts
  // bandwidth ~95% under the 1.5s polling load (most polls see no change).
  const etag = getStateEtag()
  const ifNoneMatch = req.headers.get('if-none-match')
  if (ifNoneMatch && ifNoneMatch === etag) {
    return new NextResponse(null, {
      status: 304,
      headers: {
        ETag: etag,
        'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
      },
    })
  }

  const state = getState()
  return NextResponse.json(state, {
    headers: {
      ETag: etag,
      'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
      Pragma: 'no-cache',
      Expires: '0',
    },
  })
}
