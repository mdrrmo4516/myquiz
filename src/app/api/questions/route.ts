import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getAllQuestions } from '@/lib/queries'
import { dispatch } from '@/lib/state-store'
import { createQuestionSchema, parseBody } from '@/lib/validation'

export async function GET() {
  return NextResponse.json(await getAllQuestions())
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}))
  const parsed = parseBody(body, createQuestionSchema)
  if (!parsed.ok) return parsed.response
  const {
    categoryId, text, tagalog, questionType, imageUrl, answerText,
    explanation, options, correctAnswer, points, difficulty,
  } = parsed.data

  const order = await db.question.count()
  const row = await db.question.create({
    data: {
      categoryId,
      text,
      tagalog: tagalog ? tagalog.trim() : null,
      questionType,
      imageUrl: imageUrl ? imageUrl.trim() : null,
      answerText: answerText ? answerText.trim() : null,
      explanation: explanation ? explanation.trim() : null,
      optionsJson: questionType === 'oral' ? JSON.stringify([]) : JSON.stringify(options!.map((o) => o.trim())),
      correctAnswer: questionType === 'oral' ? -1 : correctAnswer!,
      points,
      difficulty: difficulty || null,
      order,
    },
  })
  const questions = await getAllQuestions()
  dispatch({ type: 'SET_QUESTIONS', payload: questions })
  return NextResponse.json(row)
}
