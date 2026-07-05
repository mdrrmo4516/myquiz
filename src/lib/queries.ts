import { db } from './db'
import type { Category, Participant, Question, QuizOption } from './types'

export async function getAllCategories(): Promise<Category[]> {
  const rows = await db.category.findMany({ orderBy: [{ order: 'asc' }, { createdAt: 'asc' }] })
  return rows.map(r => ({
    id: r.id,
    name: r.name,
    color: r.color,
    description: r.description,
    order: r.order,
  }))
}

export async function getAllParticipants(): Promise<Participant[]> {
  const rows = await db.participant.findMany({ orderBy: [{ order: 'asc' }, { createdAt: 'asc' }] })
  return rows.map(r => ({
    id: r.id,
    name: r.name,
    team: r.team,
    color: r.color,
    score: r.score,
    order: r.order,
  }))
}

export async function getAllQuestions(): Promise<Question[]> {
  const rows = await db.question.findMany({
    orderBy: [{ order: 'asc' }, { createdAt: 'asc' }],
    include: { category: true },
  })
  return rows.map(r => {
    let options: QuizOption[] = []
    try {
      const parsed = JSON.parse(r.optionsJson)
      if (Array.isArray(parsed)) {
        options = parsed.map((o: any, i: number) => ({
          letter: String.fromCharCode(65 + i),
          text: typeof o === 'string' ? o : o.text,
        }))
      }
    } catch {}
    return {
      id: r.id,
      categoryId: r.categoryId,
      categoryName: r.category.name,
      categoryColor: r.category.color,
      text: r.text,
      tagalog: (r as any).tagalog || null,
      questionType: ((r as any).questionType || 'text') as any,
      imageUrl: (r as any).imageUrl || null,
      answerText: (r as any).answerText || null,
      explanation: (r as any).explanation || null,
      options,
      correctAnswer: r.correctAnswer,
      points: r.points,
      difficulty: (r as any).difficulty || null,
      used: r.used,
      order: r.order,
    }
  })
}

export async function getCompetitionMeta() {
  let row = await db.competitionState.findUnique({ where: { id: 'singleton' } })
  if (!row) {
    row = await db.competitionState.create({ data: { id: 'singleton' } })
  }
  return row
}
