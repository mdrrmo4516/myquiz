import { NextResponse } from 'next/server'
import { getState, dispatch } from '@/lib/state-store'

export const dynamic = 'force-dynamic'

// GET: returns the full event log for replay/highlight playback
export async function GET() {
  const state = getState()
  return NextResponse.json({
    events: state.eventLog,
    count: state.eventLog.length,
    highlights: state.eventLog.filter((e) => e.highlight),
  })
}

// DELETE: clear the event log
export async function DELETE() {
  dispatch({ type: 'CLEAR_EVENT_LOG' })
  return NextResponse.json({ ok: true })
}
