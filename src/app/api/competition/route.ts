import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getCompetitionMeta } from '@/lib/queries'
import { dispatch } from '@/lib/state-store'
import { competitionMetaSchema, parseBody } from '@/lib/validation'

export async function GET() {
  return NextResponse.json(await getCompetitionMeta())
}

export async function PUT(req: Request) {
  const body = await req.json().catch(() => ({}))
  const parsed = parseBody(body, competitionMetaSchema)
  if (!parsed.ok) return parsed.response
  const { title, subtitle } = parsed.data

  const data: Record<string, string> = {}
  if (title !== undefined) data.title = title
  if (subtitle !== undefined) data.subtitle = subtitle

  const row = await db.competitionState.upsert({
    where: { id: 'singleton' },
    update: data,
    create: { id: 'singleton', ...data },
  })
  dispatch({ type: 'SET_META', payload: { title: row.title, subtitle: row.subtitle } })
  return NextResponse.json(row)
}
