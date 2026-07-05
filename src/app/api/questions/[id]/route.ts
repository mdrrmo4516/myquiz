import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getAllQuestions } from '@/lib/queries'
import { dispatch } from '@/lib/state-store'
import { updateQuestionSchema, parseBody } from '@/lib/validation'

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const body = await req.json().catch(() => ({}))
  const parsed = parseBody(body, updateQuestionSchema)
  if (!parsed.ok) return parsed.response
  const data = parsed.data

  const updateData: Record<string, unknown> = {}
  if (data.categoryId !== undefined) updateData.categoryId = data.categoryId
  if (data.text !== undefined) updateData.text = data.text
  if (data.tagalog !== undefined) updateData.tagalog = data.tagalog ? data.tagalog.trim() : null
  if (data.questionType !== undefined) updateData.questionType = data.questionType
  if (data.imageUrl !== undefined) updateData.imageUrl = data.imageUrl ? data.imageUrl.trim() : null
  if (data.answerText !== undefined) updateData.answerText = data.answerText ? data.answerText.trim() : null
  if (data.explanation !== undefined) updateData.explanation = data.explanation ? data.explanation.trim() : null
  if (data.difficulty !== undefined) updateData.difficulty = data.difficulty || null
  if (data.options !== undefined) updateData.optionsJson = JSON.stringify(data.options.map((o) => o.trim()))
  if (data.correctAnswer !== undefined) updateData.correctAnswer = data.correctAnswer
  if (data.points !== undefined) updateData.points = data.points
  if (data.used !== undefined) updateData.used = data.used

  const row = await db.question.update({ where: { id }, data: updateData })
  const questions = await getAllQuestions()
  dispatch({ type: 'SET_QUESTIONS', payload: questions })
  return NextResponse.json(row)
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  await db.question.delete({ where: { id } })
  const questions = await getAllQuestions()
  dispatch({ type: 'SET_QUESTIONS', payload: questions })
  return NextResponse.json({ ok: true })
}
