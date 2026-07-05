import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getAllCategories, getAllParticipants, getAllQuestions } from '@/lib/queries'
import { dispatch, setHydrated } from '@/lib/state-store'
import { logger } from '@/lib/logger'
import { readFile } from 'fs/promises'
import { join } from 'path'

const log = logger('seed')

// Difficulty → points mapping
const POINTS_MAP: Record<string, number> = {
  easy: 25,
  average: 75,
  difficult: 150,
}

// Color palette for categories
const CATEGORY_COLORS = [
  '#3B82F6', '#22D3EE', '#10B981', '#F59E0B', '#EF4444',
  '#8B5CF6', '#EC4899', '#F97316', '#06B6D4', '#84CC16',
  '#A855F7', '#14B8A6', '#EAB308', '#6366F1', '#D946EF',
]

export async function POST(_req: Request) {
  try {
    // Read the CSV file
    const csvPath = join(process.cwd(), 'upload', 'QuizBee-2.csv')
    const csvText = await readFile(csvPath, 'utf-8')

    // Parse CSV
    const lines = csvText.trim().split('\n')
    const headers = parseCSVLine(lines[0])
    const rows = lines.slice(1).map(line => {
      const values = parseCSVLine(line)
      const obj: Record<string, string> = {}
      headers.forEach((h, i) => { obj[h] = values[i] || '' })
      return obj
    })

    // Wipe existing questions and categories (keep participants)
    await db.scoreHistory.deleteMany()
    await db.question.deleteMany()
    await db.category.deleteMany()

    // Create categories
    const catMap: Record<string, string> = {}
    const uniqueCats = [...new Set(rows.map(r => r.category))]
    for (let i = 0; i < uniqueCats.length; i++) {
      const catName = uniqueCats[i]
      const row = await db.category.create({
        data: {
          name: catName,
          color: CATEGORY_COLORS[i % CATEGORY_COLORS.length],
          order: i,
        },
      })
      catMap[catName] = row.id
    }

    // Create questions
    let imported = 0
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i]
      const text = (r.question || '').trim()
      if (!text) continue
      const catName = (r.category || 'General').trim()
      const categoryId = catMap[catName]
      if (!categoryId) continue

      const opts = [r.optionA, r.optionB, r.optionC, r.optionD].map(o => (o || '').trim())
      if (opts.some(o => !o)) continue

      // Parse correct answer
      const ansLetter = (r['correctAnswer-Letter'] || 'A').trim().toUpperCase()
      const correctAnswer = ['A', 'B', 'C', 'D'].indexOf(ansLetter)
      if (correctAnswer < 0) continue

      const difficulty = (r.difficulty || 'easy').trim().toLowerCase()
      const points = POINTS_MAP[difficulty] || 25
      const tagalog = (r.tagalog || '').trim() || null
      const explanation = (r['Tagalog-Explanation'] || '').trim() || null

      await db.question.create({
        data: {
          categoryId,
          text,
          tagalog,
          questionType: 'text',
          imageUrl: null,
          answerText: null,
          explanation,
          optionsJson: JSON.stringify(opts),
          correctAnswer,
          points,
          difficulty,
          order: i,
        },
      })
      imported++
    }

    // Also add the image identification and oral questions from the old seed
    // Image questions (Round 1 - easy, 50pts)
    const ROUND1_IMAGE = [
      { cat: 'Fire Safety', text: 'What emergency equipment is shown in this image?', tagalog: 'Anong emergency equipment ang ipinapakita sa larawan?', imageUrl: '/quiz-images/fire-exting.webp', options: ['Fire extinguisher', 'Garden hose', 'Spray paint', 'Water bottle'], answer: 0, explanation: 'A fire extinguisher is used to put out small fires. Remember PASS: Pull, Aim, Squeeze, Sweep.' },
      { cat: 'Earthquake', text: 'What warning sign is displayed in this image?', tagalog: 'Anong warning sign ang ipinapakita sa larawan?', imageUrl: '/quiz-images/earthquake2.webp', options: ['Stop sign', 'Earthquake hazard zone sign', 'Restaurant sign', 'Directional arrow'], answer: 1, explanation: 'Earthquake hazard zone signs indicate areas at risk and instruct people to go to open space away from buildings during an earthquake.' },
      { cat: 'First Aid', text: 'Identify the safety equipment shown:', tagalog: 'Tukuyin ang safety equipment na ipinapakita:', imageUrl: '/quiz-images/helmet.webp', options: ['Swimming goggles', 'Safety helmet', 'Sunglasses', 'Reading glasses'], answer: 1, explanation: 'Safety helmets protect the head from falling debris during earthquakes, construction, or rescue operations.' },
      { cat: 'Emergency Kit', text: 'What type of emergency supply is shown?', tagalog: 'Anong uri ng emergency supply ang ipinapakita?', imageUrl: '/quiz-images/firstaid.webp', options: ['First aid kit', 'Lunch box', 'Tool kit', 'Makeup kit'], answer: 0, explanation: 'A first aid kit contains medical supplies to treat minor injuries during emergencies when professional help is delayed.' },
      { cat: 'Fire Safety', text: 'What hazard is depicted in this image?', tagalog: 'Anong hazard ang inilalarawan sa larawan?', imageUrl: '/quiz-images/fire.webp', options: ['Fire hazard', 'Water pollution', 'Air pollution', 'Noise pollution'], answer: 0, explanation: 'Recognizing fire hazards early allows for quick response and evacuation, saving lives and property.' },
      { cat: 'Earthquake', text: 'What earthquake safety technique is demonstrated in this image?', tagalog: 'Anong earthquake safety technique ang ipinapakita sa larawan?', imageUrl: '/quiz-images/drop.webp', options: ['Stop, Drop and Roll', 'Drop, Cover and Hold On', 'Run outside', 'Hide in a closet'], answer: 1, explanation: 'Drop, Cover, and Hold On protects you from falling debris during an earthquake. Stay under a sturdy table until shaking stops.' },
      { cat: 'Early Warning Systems', text: 'What emergency signaling device is shown in this image?', tagalog: 'Anong emergency signaling device ang ipinapakita sa larawan?', imageUrl: '/quiz-images/whistle.webp', options: ['Flashlight', 'Whistle', 'Flare gun', 'Signal mirror'], answer: 1, explanation: 'A whistle carries further than shouting and conserves energy. Three short blasts is the universal distress signal.' },
    ]

    for (const q of ROUND1_IMAGE) {
      let catId = catMap[q.cat]
      if (!catId) {
        // Create the category if it doesn't exist
        const newCat = await db.category.create({ data: { name: q.cat, color: CATEGORY_COLORS[Object.keys(catMap).length % CATEGORY_COLORS.length], order: Object.keys(catMap).length } })
        catMap[q.cat] = newCat.id
        catId = newCat.id
      }
      await db.question.create({
        data: {
          categoryId: catId,
          text: q.text,
          tagalog: q.tagalog || null,
          questionType: 'image',
          imageUrl: q.imageUrl,
          answerText: null,
          explanation: q.explanation || null,
          optionsJson: JSON.stringify(q.options),
          correctAnswer: q.answer,
          points: 50,
          difficulty: 'easy',
          order: 1000 + imported + ROUND1_IMAGE.indexOf(q),
        },
      })
    }

    // Image questions (Round 2 - average, 100pts)
    const ROUND2_IMAGE = [
      { cat: 'Government Agencies', text: 'Identify this hazard warning sign:', tagalog: 'Tukuyin ang hazard warning sign na ito:', imageUrl: '/quiz-images/radiation.webp', options: ['Radiation hazard', 'Biohazard', 'High voltage', 'Chemical hazard'], answer: 0, explanation: 'Radiation hazard signs warn of dangerous ionizing radiation. Evacuate immediately and follow official guidance.' },
      { cat: 'Emergency Kit', text: 'What emergency preparedness item is shown in this image?', tagalog: 'Anong emergency preparedness item ang ipinapakita sa larawan?', imageUrl: '/quiz-images/gobag.webp', options: ['Go Bag (emergency evacuation kit)', 'School backpack', 'Camping tent', 'Gym bag'], answer: 0, explanation: 'A Go Bag is pre-packed with 72 hours of essentials: water, food, first aid, documents, and tools for immediate evacuation.' },
      { cat: 'Tsunami', text: 'What natural hazard is shown in this image?', tagalog: 'Anong natural hazard ang ipinapakita sa larawan?', imageUrl: '/quiz-images/tsunami.webp', options: ['Earthquake', 'Tsunami', 'Wildfire', 'Volcanic eruption'], answer: 1, explanation: 'Tsunamis are series of ocean waves caused by underwater earthquakes. Move to high ground immediately if warned.' },
    ]

    for (const q of ROUND2_IMAGE) {
      let catId = catMap[q.cat]
      if (!catId) {
        const newCat = await db.category.create({ data: { name: q.cat, color: CATEGORY_COLORS[Object.keys(catMap).length % CATEGORY_COLORS.length], order: Object.keys(catMap).length } })
        catMap[q.cat] = newCat.id
        catId = newCat.id
      }
      await db.question.create({
        data: {
          categoryId: catId,
          text: q.text,
          tagalog: q.tagalog || null,
          questionType: 'image',
          imageUrl: q.imageUrl,
          answerText: null,
          explanation: q.explanation || null,
          optionsJson: JSON.stringify(q.options),
          correctAnswer: q.answer,
          points: 100,
          difficulty: 'average',
          order: 2000 + imported + ROUND2_IMAGE.indexOf(q),
        },
      })
    }

    // Oral questions (Final Round - 200pts)
    const FINAL_ORAL = [
      { cat: 'Earthquake', text: 'Explain the Drop, Cover, and Hold On technique and why it is important during an earthquake.', tagalog: 'Ipaliwanag ang Drop, Cover, at Hold On technique at bakit ito mahalaga sa lindol.', answerText: 'Drop to your hands and knees, take cover under a sturdy table or desk, and hold on to one of its legs. This protects your head and torso from falling debris and keeps you low to the ground where shaking is less violent.', explanation: 'This technique minimizes injury from falling objects and flying glass, which are the most common causes of earthquake injuries.' },
      { cat: 'Fire Safety', text: 'Describe the steps you should take if you smell gas in your home after an earthquake.', tagalog: 'Ilarawan ang mga hakbang kung amoy mo ang gas sa bahay pagkatapos ng lindol.', answerText: 'Do not light matches or turn on/off any electrical switches. Open windows to ventilate, evacuate everyone immediately, and call emergency services or the gas company from outside the house.', explanation: 'Gas leaks can cause explosions from even a tiny spark. Never use electronics or open flames near a suspected gas leak.' },
      { cat: 'Typhoon', text: 'Explain why coastal communities are particularly vulnerable to typhoons and what measures can reduce this vulnerability.', tagalog: 'Ipaliwanag bakit ang mga baybayin na komunidad ay vulnerable sa typhoon at ano ang mga hakbang para mabawasan ito.', answerText: 'Coastal communities face storm surges, strong winds, and flooding. Measures include building seawalls, establishing mangrove buffers, enforcing setback zones, early warning systems, and elevated housing.', explanation: 'Mangroves can reduce wave energy by up to 70%. Combined with proper zoning and early warning, coastal vulnerability can be significantly reduced.' },
      { cat: 'Community Resilience', text: 'What is the role of the barangay disaster risk reduction and management council (BDRRMC)?', tagalog: 'Ano ang papel ng barangay disaster risk reduction and management council (BDRRMC)?', answerText: 'The BDRRMC leads disaster preparedness, response, and recovery at the barangay level. It conducts risk assessments, maintains early warning systems, organizes drills, manages evacuation centers, and coordinates with higher-level agencies during emergencies.', explanation: 'Barangay-level preparedness is critical because local responders are first on scene. RA 10121 mandates BDRRMCs in every barangay.' },
      { cat: 'First Aid', text: 'Describe how you would perform the Heimlich maneuver on a choking adult.', tagalog: 'Ilarawan kung paano gawin ang Heimlich maneuver sa isang nahahawak na matanda.', answerText: 'Stand behind the person, make a fist with one hand placed thumb-side just above their navel, grasp the fist with the other hand, and deliver 5 quick upward abdominal thrusts. Repeat until the object is expelled or the person becomes unconscious.', explanation: 'The Heimlich maneuver creates pressure in the airway to dislodge the obstruction. If the person loses consciousness, begin CPR.' },
    ]

    for (const q of FINAL_ORAL) {
      let catId = catMap[q.cat]
      if (!catId) {
        const newCat = await db.category.create({ data: { name: q.cat, color: CATEGORY_COLORS[Object.keys(catMap).length % CATEGORY_COLORS.length], order: Object.keys(catMap).length } })
        catMap[q.cat] = newCat.id
        catId = newCat.id
      }
      await db.question.create({
        data: {
          categoryId: catId,
          text: q.text,
          tagalog: q.tagalog || null,
          questionType: 'oral',
          imageUrl: null,
          answerText: q.answerText || null,
          explanation: q.explanation || null,
          optionsJson: JSON.stringify([]),
          correctAnswer: -1,
          points: 200,
          order: 3000 + imported + FINAL_ORAL.indexOf(q),
        },
      })
    }

    // Ensure participants exist (create if none)
    let participants = await getAllParticipants()
    if (participants.length === 0) {
      const SEED_PARTICIPANTS = [
        { name: 'Juan Dela Cruz', team: 'Team Matatag', color: '#FF6B35' },
        { name: 'Maria Santos', team: 'Team Matatag', color: '#FF6B35' },
        { name: 'Pedro Penduko', team: 'Team Matatag', color: '#FF6B35' },
        { name: 'Ana Reyes', team: 'Team Masipag', color: '#00E5FF' },
        { name: 'Jose Rizal', team: 'Team Masipag', color: '#00E5FF' },
        { name: 'Clara Santos', team: 'Team Masipag', color: '#00E5FF' },
        { name: 'Ben Gomez', team: 'Team Malakas', color: '#FF3366' },
        { name: 'Lisa Ray', team: 'Team Malakas', color: '#FF3366' },
        { name: 'Sam Smith', team: 'Team Malakas', color: '#FF3366' },
        { name: 'Elena Luna', team: 'Team Matapat', color: '#7CFF01' },
        { name: 'Mark Tiam', team: 'Team Matapat', color: '#7CFF01' },
        { name: 'Gina Cruz', team: 'Team Matapat', color: '#7CFF01' },
        { name: 'Kyle Jen', team: 'Team Makisig', color: '#BD93F9' },
        { name: 'Sara Lee', team: 'Team Makisig', color: '#BD93F9' },
        { name: 'Tom Ford', team: 'Team Makisig', color: '#BD93F9' },
        { name: 'Nina Ricci', team: 'Team Matalino', color: '#FF79C6' },
        { name: 'Paul Rudd', team: 'Team Matalino', color: '#FF79C6' },
        { name: 'Ivy Park', team: 'Team Matalino', color: '#FF79C6' },
        { name: 'Alan Wake', team: 'Team Mapusok', color: '#50FA7B' },
        { name: 'Zoe Saldana', team: 'Team Mapusok', color: '#50FA7B' },
        { name: 'Ryan Gos', team: 'Team Mapusok', color: '#50FA7B' },
        { name: 'Mia Khalifa', team: 'Team Maluya', color: '#F1FA8C' },
        { name: 'John Doe', team: 'Team Maluya', color: '#F1FA8C' },
        { name: 'Jane Roe', team: 'Team Maluya', color: '#F1FA8C' },
        { name: 'Kim Soo', team: 'Team Makusog', color: '#FFB86C' },
        { name: 'Lee Min', team: 'Team Makusog', color: '#FFB86C' },
        { name: 'Park Seo', team: 'Team Makusog', color: '#FFB86C' },
        { name: 'Ian Wright', team: 'Team Masiba', color: '#8BE9FD' },
        { name: 'Beth Harmon', team: 'Team Masiba', color: '#8BE9FD' },
        { name: 'Hugo Boss', team: 'Team Masiba', color: '#8BE9FD' },
      ]
      for (let i = 0; i < SEED_PARTICIPANTS.length; i++) {
        await db.participant.create({
          data: {
            name: SEED_PARTICIPANTS[i].name,
            team: SEED_PARTICIPANTS[i].team,
            color: SEED_PARTICIPANTS[i].color,
            order: i,
          },
        })
      }
      participants = await getAllParticipants()
    }

    // Ensure competition state exists
    await db.competitionState.upsert({
      where: { id: 'singleton' },
      update: {},
      create: {
        id: 'singleton',
        title: 'NATIONAL DISASTER RESILIENCE MONTH 2026',
        subtitle: 'Quiz Bee Competition',
      },
    })

    // Push to live state store
    setHydrated(false)
    const [cats, qs, parts] = await Promise.all([getAllCategories(), getAllQuestions(), getAllParticipants()])
    dispatch({
      type: 'HYDRATE',
      payload: {
        categories: cats,
        questions: qs,
        participants: parts,
        title: 'NATIONAL DISASTER RESILIENCE MONTH 2026',
        subtitle: 'Quiz Bee Competition',
      },
    })

    return NextResponse.json({
      ok: true,
      csvQuestions: imported,
      imageQuestions: ROUND1_IMAGE.length + ROUND2_IMAGE.length,
      oralQuestions: FINAL_ORAL.length,
      totalQuestions: qs.length,
      categories: cats.length,
      participants: parts.length,
    })
  } catch (e: any) {
    log.error({ err: e }, 'seed failed')
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}

// Simple CSV line parser that handles quoted fields with commas
function parseCSVLine(line: string): string[] {
  const result: string[] = []
  let current = ''
  let inQuotes = false
  for (let i = 0; i < line.length; i++) {
    const char = line[i]
    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"'
        i++
      } else {
        inQuotes = !inQuotes
      }
    } else if (char === ',' && !inQuotes) {
      result.push(current)
      current = ''
    } else {
      current += char
    }
  }
  result.push(current)
  return result
}

export async function GET() {
  const [categories, questions, participants] = await Promise.all([
    getAllCategories(),
    getAllQuestions(),
    getAllParticipants(),
  ])
  return NextResponse.json({
    categories: categories.length,
    questions: questions.length,
    participants: participants.length,
    seeded: questions.length > 0,
  })
}
