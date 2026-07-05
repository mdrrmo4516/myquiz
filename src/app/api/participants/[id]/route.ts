import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getAllParticipants } from '@/lib/queries'
import { dispatch } from '@/lib/state-store'
import { updateParticipantSchema, resetScoreSchema, parseBody } from '@/lib/validation'

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const body = await req.json().catch(() => ({}))
  const parsed = parseBody(body, updateParticipantSchema)
  if (!parsed.ok) return parsed.response
  const data = parsed.data

  const updateData: Record<string, unknown> = {}
  if (data.name !== undefined) updateData.name = data.name
  if (data.team !== undefined) updateData.team = data.team ? data.team.trim() : null
  if (data.color !== undefined) updateData.color = data.color
  if (data.score !== undefined) updateData.score = data.score

  const row = await db.participant.update({ where: { id }, data: updateData })
  const participants = await getAllParticipants()
  dispatch({ type: 'SET_PARTICIPANTS', payload: participants })
  return NextResponse.json(row)
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  await db.participant.delete({ where: { id } })
  const participants = await getAllParticipants()
  dispatch({ type: 'SET_PARTICIPANTS', payload: participants })
  return NextResponse.json({ ok: true })
}

// Reset score for one participant
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const body = await req.json().catch(() => ({}))
  const parsed = parseBody(body, resetScoreSchema)
  if (!parsed.ok) return parsed.response

  if (parsed.data.resetScore) {
    await db.participant.update({ where: { id }, data: { score: 0 } })
  }
  const participants = await getAllParticipants()
  dispatch({ type: 'SET_PARTICIPANTS', payload: participants })
  return NextResponse.json({ ok: true })
}
