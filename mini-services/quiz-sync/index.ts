import { createServer } from 'http'
import { Server } from 'socket.io'

const httpServer = createServer()
const io = new Server(httpServer, {
  path: '/',
  cors: { origin: '*', methods: ['GET', 'POST'] },
  pingTimeout: 60000,
  pingInterval: 25000,
})

const API_BASE = process.env.API_BASE || 'http://localhost:3000'

/* ============================================================
   TYPES
   ============================================================ */
type Role = 'HOST' | 'MODERATOR' | 'ADMIN' | 'DISPLAY'

interface Option { letter: string; text: string }
interface Question {
  id: string
  categoryId: string
  categoryName: string
  categoryColor: string
  text: string
  options: Option[]
  correctAnswer: number
  points: number
  used: boolean
  order: number
}
interface Participant {
  id: string
  name: string
  team: string | null
  color: string
  score: number
  order: number
}
interface CompetitionState {
  title: string
  subtitle: string
  status: 'IDLE' | 'RUNNING' | 'PAUSED' | 'ENDED'
  round: number
  currentQuestion: Question | null
  displayMode: 'idle' | 'question' | 'scoreboard' | 'winner'
  timerDuration: number
  timerRunning: boolean
  timerRemaining: number
  timerEndsAt: number | null
  answerRevealed: boolean
  buzzedParticipantId: string | null
  winner: Participant | null
  participants: Participant[]
  questions: Question[]
  categories: { id: string; name: string; color: string }[]
  lastEffect: { type: string; payload?: any; ts: number } | null
}

/* ============================================================
   IN-MEMORY STATE
   (Initialised by the Next.js API via HTTP push; this service
   keeps a working copy so displays stay in sync even if the
   web app rebuilds.)
   ============================================================ */
let state: CompetitionState = {
  title: 'Quiz Bee Competition',
  subtitle: 'Professional Quiz Bee Competition System',
  status: 'IDLE',
  round: 1,
  currentQuestion: null,
  displayMode: 'idle',
  timerDuration: 20,
  timerRunning: false,
  timerRemaining: 0,
  timerEndsAt: null,
  answerRevealed: false,
  buzzedParticipantId: null,
  winner: null,
  participants: [],
  questions: [],
  categories: [],
  lastEffect: null,
}

let timerHandle: any = null

function broadcastState() {
  io.emit('STATE_SYNC', state)
}

function emitEffect(type: string, payload?: any) {
  state.lastEffect = { type, payload, ts: Date.now() }
  io.emit('EFFECT', { type, payload, ts: state.lastEffect.ts })
}

function clearTimer() {
  if (timerHandle) {
    clearInterval(timerHandle)
    timerHandle = null
  }
}

function startTimer(duration: number) {
  clearTimer()
  state.timerDuration = duration
  state.timerRemaining = duration
  state.timerRunning = true
  state.timerEndsAt = Date.now() + duration * 1000
  timerHandle = setInterval(() => {
    const remaining = Math.max(0, Math.round((state.timerEndsAt! - Date.now()) / 1000))
    state.timerRemaining = remaining
    if (remaining <= 0) {
      clearTimer()
      state.timerRunning = false
      state.timerEndsAt = null
      state.timerRemaining = 0
      emitEffect('TIME_UP')
      broadcastState()
    } else {
      // Tick broadcast every second; clients can also compute from timerEndsAt
      io.emit('TIMER_TICK', { remaining, total: state.timerDuration })
    }
  }, 1000)
  emitEffect('TIMER_START')
  broadcastState()
}

function stopTimer() {
  clearTimer()
  state.timerRunning = false
  state.timerEndsAt = null
  state.timerRemaining = 0
  broadcastState()
}

function pauseTimer() {
  if (!state.timerRunning) return
  clearTimer()
  state.timerRunning = false
  state.timerRemaining = Math.max(0, Math.round((state.timerEndsAt! - Date.now()) / 1000))
  state.timerEndsAt = null
  broadcastState()
}

function resumeTimer() {
  if (state.timerRunning) return
  const remaining = state.timerRemaining > 0 ? state.timerRemaining : state.timerDuration
  startTimer(remaining)
}

/* ============================================================
   EVENT HANDLERS
   ============================================================ */
io.on('connection', (socket) => {
  console.log(`[quiz-sync] connected: ${socket.id}`)

  // Send current state immediately
  socket.emit('STATE_SYNC', state)

  socket.on('GET_STATE', () => {
    socket.emit('STATE_SYNC', state)
  })

  // Push full state from Next.js API (after DB writes)
  socket.on('PUSH_STATE', (newState: Partial<CompetitionState>) => {
    state = { ...state, ...newState }
    broadcastState()
  })

  socket.on('UPDATE_PARTICIPANTS', (participants: Participant[]) => {
    state.participants = participants
    broadcastState()
  })

  socket.on('UPDATE_QUESTIONS', (questions: Question[]) => {
    state.questions = questions
    broadcastState()
  })

  // Host actions
  socket.on('SHOW_QUESTION', ({ question }: { question: Question }) => {
    state.currentQuestion = question
    state.displayMode = 'question'
    state.answerRevealed = false
    state.buzzedParticipantId = null
    stopTimer()
    emitEffect('SHOW_QUESTION', { question })
    broadcastState()
  })

  socket.on('START_TIMER', ({ duration }: { duration: number }) => {
    startTimer(duration)
  })

  socket.on('PAUSE_TIMER', () => pauseTimer())
  socket.on('STOP_TIMER', () => stopTimer())
  socket.on('RESUME_TIMER', () => resumeTimer())

  socket.on('REVEAL_ANSWER', () => {
    state.answerRevealed = true
    if (state.currentQuestion) state.currentQuestion.used = true
    emitEffect('REVEAL_ANSWER', { answer: state.currentQuestion?.correctAnswer ?? 0 })
    broadcastState()
  })

  socket.on('CLEAR_DISPLAY', () => {
    state.currentQuestion = null
    state.displayMode = 'idle'
    state.answerRevealed = false
    state.buzzedParticipantId = null
    stopTimer()
    emitEffect('CLEAR_DISPLAY')
    broadcastState()
  })

  // Moderator scoring
  socket.on('BUZZ_IN', ({ participantId }: { participantId: string }) => {
    state.buzzedParticipantId = participantId
    stopTimer()
    emitEffect('BUZZ_IN', { participantId })
    broadcastState()
  })

  socket.on('CLEAR_BUZZ', () => {
    state.buzzedParticipantId = null
    broadcastState()
  })

  socket.on('MARK_CORRECT', ({ participantId, points }: { participantId: string; points: number }) => {
    const p = state.participants.find(x => x.id === participantId)
    if (p) {
      p.score += points
      state.buzzedParticipantId = null
      emitEffect('ANSWER_RESULT', { participantId, correct: true, points, newScore: p.score })
      broadcastState()
    }
  })

  socket.on('MARK_WRONG', ({ participantId }: { participantId: string }) => {
    state.buzzedParticipantId = null
    emitEffect('ANSWER_RESULT', { participantId, correct: false, points: 0 })
    broadcastState()
  })

  socket.on('ADJUST_SCORE', ({ participantId, delta }: { participantId: string; delta: number }) => {
    const p = state.participants.find(x => x.id === participantId)
    if (p) {
      p.score = Math.max(0, p.score + delta)
      emitEffect('SCORE_ADJUST', { participantId, delta, newScore: p.score })
      broadcastState()
    }
  })

  socket.on('RESET_SCORES', () => {
    state.participants.forEach(p => (p.score = 0))
    broadcastState()
  })

  // Display modes
  socket.on('SHOW_SCOREBOARD', () => {
    state.displayMode = 'scoreboard'
    emitEffect('SHOW_SCOREBOARD')
    broadcastState()
  })

  socket.on('SHOW_IDLE', () => {
    state.displayMode = 'idle'
    state.currentQuestion = null
    stopTimer()
    broadcastState()
  })

  socket.on('DECLARE_WINNER', ({ winner }: { winner: Participant }) => {
    state.displayMode = 'winner'
    state.winner = winner
    state.status = 'ENDED'
    emitEffect('SHOW_WINNER', { winner })
    broadcastState()
  })

  // Admin controls
  socket.on('SET_ROUND', ({ round }: { round: number }) => {
    state.round = round
    broadcastState()
  })

  socket.on('SET_META', ({ title, subtitle }: { title?: string; subtitle?: string }) => {
    if (title !== undefined) state.title = title
    if (subtitle !== undefined) state.subtitle = subtitle
    broadcastState()
  })

  socket.on('SET_STATUS', ({ status }: { status: 'IDLE' | 'RUNNING' | 'PAUSED' | 'ENDED' }) => {
    state.status = status
    broadcastState()
  })

  socket.on('RESET_COMPETITION', () => {
    state.currentQuestion = null
    state.displayMode = 'idle'
    state.answerRevealed = false
    state.buzzedParticipantId = null
    state.winner = null
    state.round = 1
    state.status = 'IDLE'
    state.questions.forEach(q => (q.used = false))
    state.participants.forEach(p => (p.score = 0))
    stopTimer()
    emitEffect('RESET')
    broadcastState()
  })

  // Effects (manual triggers from admin for testing)
  socket.on('TRIGGER_EFFECT', ({ type, payload }: { type: string; payload?: any }) => {
    emitEffect(type, payload)
  })

  socket.on('disconnect', () => {
    console.log(`[quiz-sync] disconnected: ${socket.id}`)
  })

  socket.on('error', (err: any) => {
    console.error(`[quiz-sync] socket error (${socket.id}):`, err)
  })
})

const PORT = 3003
httpServer.listen(PORT, () => {
  console.log(`[quiz-sync] WebSocket server running on port ${PORT}`)
  // Fetch initial state from the API (retry until the API is ready)
  refreshFromApi()
})

async function refreshFromApi() {
  for (let attempt = 0; attempt < 30; attempt++) {
    try {
      const [catsRes, qsRes, partsRes, metaRes] = await Promise.all([
        fetch(`${API_BASE}/api/categories`),
        fetch(`${API_BASE}/api/questions`),
        fetch(`${API_BASE}/api/participants`),
        fetch(`${API_BASE}/api/competition`),
      ])
      if (!catsRes.ok || !qsRes.ok || !partsRes.ok) throw new Error('api not ready')
      const [categories, questions, participants, meta] = await Promise.all([
        catsRes.json(), qsRes.json(), partsRes.json(), metaRes.json(),
      ])
      state.categories = categories
      state.questions = questions
      state.participants = participants
      if (meta?.title) state.title = meta.title
      if (meta?.subtitle) state.subtitle = meta.subtitle
      console.log(`[quiz-sync] Loaded from API: ${categories.length} cats, ${questions.length} questions, ${participants.length} participants`)
      broadcastState()
      return
    } catch (e: any) {
      if (attempt === 0) console.log(`[quiz-sync] Waiting for Next.js API... (${e.message})`)
      await new Promise(r => setTimeout(r, 1000))
    }
  }
  console.error('[quiz-sync] Failed to load initial state from API after 30 attempts')
}

process.on('SIGTERM', () => {
  httpServer.close(() => process.exit(0))
})
process.on('SIGINT', () => {
  httpServer.close(() => process.exit(0))
})
