import { NextResponse } from 'next/server'
import { dispatch, getState } from '@/lib/state-store'
import { actionSchema, parseBody } from '@/lib/validation'

export const dynamic = 'force-dynamic'

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}))
  const parsed = parseBody(body, actionSchema)
  if (!parsed.ok) return parsed.response
  const { type, payload } = parsed.data

  dispatch({ type, payload })
  return NextResponse.json({ ok: true, state: getState() })
}
