import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getAllCategories } from '@/lib/queries'
import { createCategorySchema, parseBody } from '@/lib/validation'

export async function GET() {
  return NextResponse.json(await getAllCategories())
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}))
  const parsed = parseBody(body, createCategorySchema)
  if (!parsed.ok) return parsed.response
  const { name, color, description } = parsed.data

  const order = await db.category.count()
  const row = await db.category.create({
    data: {
      name,
      color,
      description: description || null,
      order,
    },
  })
  return NextResponse.json(row)
}
