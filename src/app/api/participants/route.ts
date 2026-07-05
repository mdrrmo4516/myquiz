import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getAllParticipants } from '@/lib/queries'
import { dispatch } from '@/lib/state-store'
import { createParticipantSchema, parseBody } from '@/lib/validation'

export async function GET() {
  return NextResponse.json(await getAllParticipants())
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}))
  const parsed = parseBody(body, createParticipantSchema)
  if (!parsed.ok) return parsed.response
  const { name, team, color } = parsed.data

  const order = await db.participant.count()
  const row = await db.participant.create({
    data: {
      name,
      team: team ? team.trim() : null,
      color,
      order,
    },
  })
  const participants = await getAllParticipants()
  dispatch({ type: 'SET_PARTICIPANTS', payload: participants })
  return NextResponse.json(row)
}
