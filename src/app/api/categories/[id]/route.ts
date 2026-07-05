import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { updateCategorySchema, parseBody } from '@/lib/validation'

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const body = await req.json().catch(() => ({}))
  const parsed = parseBody(body, updateCategorySchema)
  if (!parsed.ok) return parsed.response
  const { name, color, description } = parsed.data

  const row = await db.category.update({
    where: { id },
    data: {
      ...(name !== undefined && { name }),
      ...(color !== undefined && { color }),
      ...(description !== undefined && { description: description || null }),
    },
  })
  return NextResponse.json(row)
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  await db.category.delete({ where: { id } })
  return NextResponse.json({ ok: true })
}
