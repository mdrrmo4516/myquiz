import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getAllCategories, getAllParticipants, getAllQuestions } from '@/lib/queries'
import { dispatch } from '@/lib/state-store'
import { importPayloadSchema, parseBody } from '@/lib/validation'

// GET: export everything as JSON
export async function GET() {
  const [categories, questions, participants] = await Promise.all([
    getAllCategories(),
    getAllQuestions(),
    getAllParticipants(),
  ])
  // Flatten questions for easier CSV/Excel editing
  const flat = questions.map(q => ({
    category: q.categoryName,
    question: q.text,
    tagalog: q.tagalog || '',
    questionType: q.questionType || 'text',
    imageUrl: q.imageUrl || '',
    answerText: q.answerText || '',
    explanation: q.explanation || '',
    optionA: q.options[0]?.text || '',
    optionB: q.options[1]?.text || '',
    optionC: q.options[2]?.text || '',
    optionD: q.options[3]?.text || '',
    correctAnswer: q.questionType === 'oral' ? '' : String.fromCharCode(65 + q.correctAnswer),
    points: q.points,
  }))
  return NextResponse.json({
    categories: categories.map(c => ({ name: c.name, color: c.color, description: c.description })),
    participants: participants.map(p => ({ name: p.name, team: p.team, color: p.color })),
    questions: flat,
  })
}

// POST: bulk import questions (and optionally categories/participants)
export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}))
  const parsed = parseBody(body, importPayloadSchema)
  if (!parsed.ok) return parsed.response
  const { questions, participants, categories, replace } = parsed.data

  if (replace) {
    await db.scoreHistory.deleteMany()
    await db.question.deleteMany()
    await db.participant.deleteMany()
    await db.category.deleteMany()
  }

  // Categories
  if (categories) {
    for (let i = 0; i < categories.length; i++) {
      const c = categories[i]
      if (!c.name) continue
      const exists = await db.category.findFirst({ where: { name: c.name } })
      if (exists) continue
      await db.category.create({
        data: {
          name: c.name,
          color: c.color,
          description: c.description || null,
          order: i,
        },
      })
    }
  }

  // Questions
  let importedQuestions = 0
  if (questions) {
    for (let i = 0; i < questions.length; i++) {
      const q = questions[i]
      const text = (q.question || q.text || '').trim()
      if (!text) continue
      const catName = (q.category || 'General').trim()
      let cat = await db.category.findFirst({ where: { name: catName } })
      if (!cat) {
        cat = await db.category.create({ data: { name: catName, color: '#FFD700', order: i } })
      }
      const opts = [q.optionA, q.optionB, q.optionC, q.optionD].map(o => (o || '').trim())
      if (opts.some(o => !o)) continue
      let ans = 0
      if (typeof q.correctAnswer === 'string' && /^[A-Da-d]$/.test(q.correctAnswer)) {
        ans = q.correctAnswer.toUpperCase().charCodeAt(0) - 65
      } else if (typeof q.correctAnswer === 'number' && q.correctAnswer >= 0 && q.correctAnswer <= 3) {
        ans = q.correctAnswer
      }
      await db.question.create({
        data: {
          categoryId: cat.id,
          text,
          tagalog: q.tagalog ? q.tagalog.trim() : null,
          questionType: q.questionType || 'text',
          imageUrl: q.imageUrl ? q.imageUrl.trim() : null,
          answerText: q.answerText ? q.answerText.trim() : null,
          explanation: q.explanation ? q.explanation.trim() : null,
          optionsJson: (q.questionType === 'oral') ? JSON.stringify([]) : JSON.stringify(opts),
          correctAnswer: (q.questionType === 'oral') ? -1 : ans,
          points: typeof q.points === 'number' ? q.points : 100,
          order: i,
        },
      })
      importedQuestions++
    }
  }

  // Participants
  let importedParticipants = 0
  if (participants) {
    for (let i = 0; i < participants.length; i++) {
      const p = participants[i]
      if (!p.name) continue
      await db.participant.create({
        data: {
          name: p.name,
          team: p.team ? p.team.trim() : null,
          color: p.color || ['#FF6B35', '#00E5FF', '#FF3366', '#7CFF01', '#BD93F9', '#FF79C6', '#50FA7B', '#F1FA8C'][i % 8],
          order: i,
        },
      })
      importedParticipants++
    }
  }

  // Push to live state store
  const [qs, parts] = await Promise.all([getAllQuestions(), getAllParticipants()])
  dispatch({ type: 'SET_QUESTIONS', payload: qs })
  dispatch({ type: 'SET_PARTICIPANTS', payload: parts })

  return NextResponse.json({
    ok: true,
    importedQuestions,
    importedParticipants,
    importedCategories: categories ? categories.length : 0,
  })
}
