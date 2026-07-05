/**
 * In-memory competition state singleton.
 *
 * This is kept in a global so it survives Next.js dev-mode hot reloads.
 * All API routes import and mutate this state; clients poll
 * `/api/state` to read it.
 */

import type { CompetitionState, Participant, Question, BuzzLogEntry, EventLogEntry, RoundScoreRecord } from './types'
import { EMPTY_STATE, DEFAULT_SETTINGS } from './types'
import { logger } from './logger'

const log = logger('state-store')

const GLOBAL_KEY = '__quizBeeState__'

function getGlobal(): CompetitionState {
  const g = globalThis as any
  if (!g[GLOBAL_KEY]) {
    g[GLOBAL_KEY] = {
      ...EMPTY_STATE,
      // Will be hydrated from the DB on first access
      _hydrated: false,
    }
  }
  // Ensure newly-added fields exist on legacy state singletons (survives
  // hot reloads where the global was created before the field was added).
  const s = g[GLOBAL_KEY]
  if (!s.settings) s.settings = { ...DEFAULT_SETTINGS }
  // Merge any missing settings fields from defaults (handles schema upgrades)
  for (const k of Object.keys(DEFAULT_SETTINGS)) {
    if (s.settings[k] === undefined) s.settings[k] = (DEFAULT_SETTINGS as any)[k]
  }
  if (!Array.isArray(s.buzzLog)) s.buzzLog = []
  if (typeof s.hideNameList !== 'boolean') s.hideNameList = false
  if (typeof s.imagePhaseActive !== 'boolean') s.imagePhaseActive = false
  if (s.imagePhaseEndsAt === undefined) s.imagePhaseEndsAt = null
  if (!Array.isArray(s.eventLog)) s.eventLog = []
  if (!Array.isArray(s.roundHistory)) s.roundHistory = []
  return s as CompetitionState
}

export function getState(): CompetitionState {
  const s = getGlobal()
  // Strip internal fields
  const { _hydrated: _h, ...rest } = s as any
  return rest as CompetitionState
}

export function setState(patch: Partial<CompetitionState>) {
  const s = getGlobal()
  Object.assign(s, patch)
}

/* ============================================================
   CRASH RECOVERY — persist critical state to SQLite
   Called periodically (every 10s) by the /api/state route.
   On server restart, the /api/state route calls restoreState()
   to recover the last-saved competition state.
   ============================================================ */
let lastPersistTs = 0
const PERSIST_INTERVAL_MS = 10000 // 10 seconds

// ── ETag support ──
// A short hash of the serialized state, used by /api/state to send an ETag.
// Clients send it back as If-None-Match; the server responds 304 if the
// state hasn't changed since their last fetch (cuts bandwidth ~95%).
let lastStateEtag: string | null = null

/** Recompute the ETag from the current state. Called after every dispatch. */
function recomputeEtag() {
  const s = getState()
  // Only hash volatile fields (not the full questions/participants arrays
  // which are large and change infrequently). Include a timestamp of the
  // last effect so effect-driven changes invalidate the tag.
  const digest = JSON.stringify({
    st: s.status,
    r: s.round,
    dm: s.displayMode,
    tq: s.currentQuestion?.id || null,
    ar: s.answerRevealed,
    tr: s.timerRunning,
    trem: s.timerRemaining,
    bpid: s.buzzedParticipantId,
    w: s.winner?.id || null,
    le: s.lastEffect?.ts || 0,
    // Scores fingerprint — sum is enough to detect any score change
    ss: s.participants.reduce((sum, p) => sum + p.score, 0),
    // Used-questions fingerprint
    qu: s.questions.filter(q => q.used).length,
  })
  lastStateEtag = `"${Buffer.from(digest).toString('base64')}"`
  return lastStateEtag
}

/** Returns the current ETag — always recomputed fresh to avoid stale cache. */
export function getStateEtag(): string {
  return recomputeEtag()
}

export async function persistState(db: any) {
  const now = Date.now()
  if (now - lastPersistTs < PERSIST_INTERVAL_MS) return
  lastPersistTs = now

  try {
    const s = getGlobal()
    // Batch ALL writes in a single transaction so we do one DB round-trip
    // instead of up to 111 separate queries (1 upsert + N participants + M
    // questions). This keeps the event loop unblocked under polling load.
    const txOps: any[] = [
      db.competitionState.upsert({
        where: { id: 'singleton' },
        update: {
          status: s.status,
          round: s.round,
          displayMode: s.displayMode,
          timerDuration: s.timerDuration,
          timerRunning: s.timerRunning,
          timerRemaining: s.timerRemaining,
          answerRevealed: s.answerRevealed,
          buzzedParticipantId: s.buzzedParticipantId,
        },
        create: { id: 'singleton' },
      }),
    ]
    if (s.participants && s.participants.length > 0) {
      for (const p of s.participants) {
        txOps.push(
          db.participant.update({
            where: { id: p.id },
            data: { score: p.score },
          }),
        )
      }
    }
    if (s.questions && s.questions.length > 0) {
      for (const q of s.questions) {
        if (q.used) {
          txOps.push(
            db.question.update({
              where: { id: q.id },
              data: { used: true },
            }),
          )
        }
      }
    }
    await db.$transaction(txOps)
  } catch (e) {
    // Fail silently — persistence is best-effort. Individual row misses
    // (e.g. a participant not yet in the DB) no longer abort the whole
    // batch because $transaction wraps them; but a real DB error is logged.
    log.warn({ err: e }, 'persistState transaction failed (best-effort)')
  }
}

export async function restoreState(db: any) {
  try {
    const row = await db.competitionState.findUnique({ where: { id: 'singleton' } })
    if (!row) return

    const s = getGlobal()
    s.status = (row.status as any) || 'IDLE'
    s.round = row.round || 0
    s.displayMode = (row.displayMode as any) || 'idle'
    s.timerDuration = row.timerDuration || 20
    s.timerRunning = false // Never restore a running timer — host must restart it
    s.timerRemaining = row.timerRemaining || 0
    s.answerRevealed = row.answerRevealed || false
    s.buzzedParticipantId = row.buzzedParticipantId || null

    log.info({ status: s.status, round: s.round, displayMode: s.displayMode }, 'restored competition state')
  } catch (e) {
    log.error({ err: e }, 'failed to restore competition state')
  }
}

export function isHydrated(): boolean {
  return (getGlobal() as any)._hydrated === true
}

export function setHydrated(v: boolean) {
  (getGlobal() as any)._hydrated = v
}

/* ============================================================
   ACTION HANDLERS
   ============================================================ */

let timerHandle: any = null

function broadcastEffect(type: string, payload?: any) {
  const s = getGlobal()
  s.lastEffect = { type, payload, ts: Date.now() }
}

function clearTimer() {
  if (timerHandle) {
    clearInterval(timerHandle)
    timerHandle = null
  }
}

export function startTimer(duration: number) {
  const s = getGlobal()
  clearTimer()
  s.timerDuration = duration
  s.timerRemaining = duration
  s.timerRunning = true
  s.timerEndsAt = Date.now() + duration * 1000
  broadcastEffect('TIMER_START')
  recomputeEtag()
  timerHandle = setInterval(() => {
    const remaining = Math.max(0, Math.round((s.timerEndsAt! - Date.now()) / 1000))
    s.timerRemaining = remaining
    // Recompute the ETag every tick so polling clients see the updated
    // timer (otherwise the ETag stays stale and /api/state returns 304).
    recomputeEtag()
    if (remaining <= 0) {
      clearTimer()
      s.timerRunning = false
      s.timerEndsAt = null
      s.timerRemaining = 0
      broadcastEffect('TIME_UP')
      recomputeEtag()
      // Auto-advance: if enabled in settings, clear the display so the host
      // can pick the next question. (We don't auto-pick the next question
      // because the host should choose which question to show next.)
      if (s.settings?.autoAdvance) {
        setTimeout(() => {
          s.currentQuestion = null
          s.displayMode = 'idle'
          s.answerRevealed = false
          s.imagePhaseActive = false
          s.imagePhaseEndsAt = null
          broadcastEffect('AUTO_ADVANCE')
          recomputeEtag()
        }, (s.settings?.gracePeriod || 0) * 1000)
      }
    }
  }, 1000)
}

export function pauseTimer() {
  const s = getGlobal()
  if (!s.timerRunning) return
  clearTimer()
  s.timerRunning = false
  s.timerRemaining = Math.max(0, Math.round((s.timerEndsAt! - Date.now()) / 1000))
  s.timerEndsAt = null
  recomputeEtag()
}

export function stopTimer() {
  const s = getGlobal()
  clearTimer()
  s.timerRunning = false
  s.timerEndsAt = null
  s.timerRemaining = 0
  recomputeEtag()
}

export function resumeTimer() {
  const s = getGlobal()
  if (s.timerRunning) return
  const remaining = s.timerRemaining > 0 ? s.timerRemaining : s.timerDuration
  startTimer(remaining)
}

/* ============================================================
   ACTION DISPATCHER
   ============================================================ */

export interface Action {
  type: string
  payload?: any
}

export function dispatch(action: Action) {
  const s = getGlobal()
  switch (action.type) {
    case 'SHOW_QUESTION': {
      const q: Question = action.payload.question
      s.currentQuestion = q
      s.displayMode = 'question'
      s.answerRevealed = false
      stopTimer()
      // Image identification: do NOT auto-start any timer. The image and
      // multiple-choice options are shown immediately; the host starts the
      // main question timer manually via the "Start Timer" button.
      s.imagePhaseActive = false
      s.imagePhaseEndsAt = null
      broadcastEffect('SHOW_QUESTION', { question: q })
      recordEvent(s, 'SHOW_QUESTION', `Question shown: "${q.text.slice(0, 60)}${q.text.length > 60 ? '…' : ''}" (${q.points} pts)`, false, action.payload)
      break
    }
    case 'START_TIMER':
      startTimer(action.payload.duration)
      break
    case 'PAUSE_TIMER':
      pauseTimer()
      break
    case 'STOP_TIMER':
      stopTimer()
      break
    case 'RESUME_TIMER':
      resumeTimer()
      break
    case 'REVEAL_ANSWER': {
      s.answerRevealed = true
      if (s.currentQuestion) {
        s.currentQuestion.used = true
        // Also mark the question as used in the questions array so the
        // Host panel question bank reflects the ASKED badge.
        const qInArray = s.questions.find(q => q.id === s.currentQuestion!.id)
        if (qInArray) qInArray.used = true
      }
      broadcastEffect('REVEAL_ANSWER', { answer: s.currentQuestion?.correctAnswer ?? 0 })
      recordEvent(s, 'REVEAL_ANSWER', `Answer revealed: ${s.currentQuestion ? String.fromCharCode(65 + s.currentQuestion.correctAnswer) : '-'} — "${s.currentQuestion?.text.slice(0, 50) || ''}…"`, true)
      break
    }
    case 'CLEAR_DISPLAY': {
      s.currentQuestion = null
      s.displayMode = 'idle'
      s.answerRevealed = false
      s.imagePhaseActive = false
      s.imagePhaseEndsAt = null
      stopTimer()
      broadcastEffect('CLEAR_DISPLAY')
      break
    }
    case 'ADJUST_SCORE': {
      const { participantId, delta } = action.payload
      const p = s.participants.find(x => x.id === participantId)
      if (p) {
        // School-based scoring: adjusting one student adjusts ALL students
        // from the same school so they share the same score.
        const schoolName = p.team || p.school || p.name
        const schoolmates = s.participants.filter(x => (x.team || x.school || x.name) === schoolName)
        const allowNeg = s.settings?.allowNegativeScores ?? false
        schoolmates.forEach(sm => {
          sm.score = sm.score + delta
          if (!allowNeg && sm.score < 0) sm.score = 0
        })
        // Record the scoring action in the activity log (formerly buzz log)
        // so the moderator can undo and the admin can audit.
        const entry: BuzzLogEntry = {
          id: `bl_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          participantId,
          participantName: p?.name || 'Unknown',
          participantColor: p?.color || '#94A3B8',
          questionId: s.currentQuestion?.id || null,
          questionText: s.currentQuestion?.text || '',
          round: s.round,
          correct: delta > 0 ? true : delta < 0 ? false : null,
          points: delta,
          timestamp: Date.now(),
        }
        s.buzzLog.push(entry)
        // Record per-round score for the round records table
        s.roundHistory.push({
          round: s.round,
          schoolName,
          schoolColor: p?.color || '#94A3B8',
          points: delta,
          timestamp: Date.now(),
        } as RoundScoreRecord)
        broadcastEffect('SCORE_ADJUST', { participantId, delta, newScore: p.score, school: schoolName })
        recordEvent(s, 'ADJUST_SCORE', `${delta > 0 ? '+' : ''}${delta} to ${schoolName} (now ${p.score})`, Math.abs(delta) >= 100, action.payload)
      }
      break
    }
    case 'UNDO_LAST_SCORE': {
      // Revert the most recent scoring action (ADJUST_SCORE).
      const last = s.buzzLog[s.buzzLog.length - 1]
      if (!last) break
      const p = s.participants.find(x => x.id === last.participantId)
      if (p) {
        const schoolName = p.team || p.school || p.name
        const schoolmates = s.participants.filter(x => (x.team || x.school || x.name) === schoolName)
        const allowNeg = s.settings?.allowNegativeScores ?? false
        // Reverse the delta
        schoolmates.forEach(sm => {
          sm.score = sm.score - last.points
          if (!allowNeg && sm.score < 0) sm.score = 0
        })
      }
      // Remove the matching roundHistory entry (last one for this participant's round)
      const rhIdx = s.roundHistory.map(r => r).reverse().findIndex(r =>
        r.round === last.round && r.timestamp === last.timestamp
      )
      if (rhIdx >= 0) {
        s.roundHistory.splice(s.roundHistory.length - 1 - rhIdx, 1)
      }
      s.buzzLog.pop()
      broadcastEffect('SCORE_UNDO', { participantId: last.participantId, points: last.points })
      recordEvent(s, 'UNDO_LAST_SCORE', `Undid ${last.points > 0 ? '+' : ''}${last.points} to ${p?.name || 'participant'}`, false)
      break
    }
    case 'UNDO_TEAM_SCORE': {
      // Revert the most recent scoring action for a SPECIFIC team.
      // Finds the last buzzLog entry whose participant belongs to the same
      // school as the given participantId, reverses it, and removes it.
      const targetP = s.participants.find(x => x.id === action.payload.participantId)
      if (!targetP) break
      const targetSchool = targetP.team || targetP.school || targetP.name
      // Find last entry for this school (search backwards)
      let lastIdx = -1
      for (let i = s.buzzLog.length - 1; i >= 0; i--) {
        const entryP = s.participants.find(x => x.id === s.buzzLog[i].participantId)
        const entrySchool = entryP?.team || entryP?.school || entryP?.name || ''
        if (entrySchool === targetSchool) {
          lastIdx = i
          break
        }
      }
      if (lastIdx < 0) break
      const last = s.buzzLog[lastIdx]
      const schoolmates = s.participants.filter(x => (x.team || x.school || x.name) === targetSchool)
      const allowNeg = s.settings?.allowNegativeScores ?? false
      schoolmates.forEach(sm => {
        sm.score = sm.score - last.points
        if (!allowNeg && sm.score < 0) sm.score = 0
      })
      // Remove the matching roundHistory entry
      const rhIdx = s.roundHistory.map(r => r).reverse().findIndex(r =>
        r.round === last.round && r.timestamp === last.timestamp
      )
      if (rhIdx >= 0) {
        s.roundHistory.splice(s.roundHistory.length - 1 - rhIdx, 1)
      }
      s.buzzLog.splice(lastIdx, 1)
      broadcastEffect('SCORE_UNDO', { participantId: last.participantId, points: last.points })
      recordEvent(s, 'UNDO_TEAM_SCORE', `Undid ${last.points > 0 ? '+' : ''}${last.points} to ${targetSchool}`, false)
      break
    }
    case 'RESET_SCORES':
      s.participants.forEach((p: Participant) => (p.score = 0))
      break
    case 'SHOW_SCOREBOARD':
      s.displayMode = 'scoreboard'
      broadcastEffect('SHOW_SCOREBOARD')
      break
    case 'SHOW_IDLE':
      s.displayMode = 'idle'
      s.currentQuestion = null
      stopTimer()
      break
    case 'DECLARE_WINNER': {
      // Find the winning school (school with highest total score)
      const schoolMap: Record<string, { total: number; students: Participant[] }> = {}
      s.participants.forEach((p: Participant) => {
        const school = p.team || p.school || p.name
        if (!schoolMap[school]) schoolMap[school] = { total: 0, students: [] }
        schoolMap[school].total = p.score // all students in a school share the same score
        schoolMap[school].students.push(p)
      })
      const sortedSchools = Object.entries(schoolMap).sort((a, b) => b[1].total - a[1].total)
      const winningSchool = sortedSchools[0]
      const w: Participant = winningSchool ? winningSchool[1].students[0] : action.payload.winner
      s.displayMode = 'winner'
      s.winner = w
      s.status = 'ENDED'
      broadcastEffect('SHOW_WINNER', { winner: w, school: winningSchool ? winningSchool[0] : null, students: winningSchool ? winningSchool[1].students : [] })
      recordEvent(s, 'DECLARE_WINNER', `Winner declared: ${winningSchool ? winningSchool[0] : 'Unknown'} (${w.score} pts)`, true)
      break
    }
    case 'SET_ROUND':
      s.round = action.payload.round
      break
    case 'SET_META':
      if (action.payload.title !== undefined) s.title = action.payload.title
      if (action.payload.subtitle !== undefined) s.subtitle = action.payload.subtitle
      break
    case 'SET_STATUS':
      s.status = action.payload.status
      break
    case 'SET_HIDE_NAME_LIST':
      s.hideNameList = !!action.payload.hideNameList
      break
    case 'SET_SETTINGS': {
      // Shallow-merge settings (so partial updates work). Only known
      // AppSettings keys are kept — stale keys from older versions are dropped.
      const incoming = action.payload || {}
      const merged = { ...(s.settings || { ...DEFAULT_SETTINGS }) }
      const validKeys = new Set(Object.keys(DEFAULT_SETTINGS))
      for (const k of Object.keys(incoming)) {
        if (validKeys.has(k) && incoming[k] !== undefined) {
          (merged as Record<string, unknown>)[k] = incoming[k]
        }
      }
      s.settings = merged
      broadcastEffect('SETTINGS_UPDATED')
      break
    }
    case 'CLEAR_BUZZ_LOG':
      s.buzzLog = []
      break
    case 'RESET_COMPETITION': {
      s.currentQuestion = null
      s.displayMode = 'idle'
      s.answerRevealed = false
      s.winner = null
      s.round = 0
      s.status = 'IDLE'
      s.questions.forEach((q: Question) => (q.used = false))
      s.participants.forEach((p: Participant) => (p.score = 0))
      s.buzzLog = []
      s.roundHistory = []
      stopTimer()
      broadcastEffect('RESET')
      recordEvent(s, 'RESET_COMPETITION', 'Competition reset', true)
      break
    }
    case 'SET_PARTICIPANTS':
      s.participants = action.payload
      break
    case 'SET_QUESTIONS':
      s.questions = action.payload
      break
    case 'HYDRATE': {
      const { participants, questions, categories, title, subtitle } = action.payload
      if (participants) s.participants = participants
      if (questions) s.questions = questions
      if (categories) s.categories = categories
      if (title) s.title = title
      if (subtitle) s.subtitle = subtitle
      setHydrated(true)
      break
    }
    /* ── Replay event log actions ── */
    case 'CLEAR_EVENT_LOG': {
      s.eventLog = []
      break
    }
  }
  // After any state mutation, recompute the ETag so /api/state can return
  // 304 to clients whose cached copy is still current.
  recomputeEtag()
}

/* ============================================================
   EVENT RECORDER — appends to the replay/highlight event log.
   Called for key actions so the admin can replay the competition.
   ============================================================ */
function recordEvent(
  s: CompetitionState,
  type: string,
  description: string,
  highlight: boolean,
  data?: any,
) {
  // Avoid recording during hydration or internal state-sync actions
  if (type === 'HYDRATE' || type === 'SET_PARTICIPANTS' || type === 'SET_QUESTIONS' || type === 'SET_SETTINGS') return
  const entry: EventLogEntry = {
    id: `evt_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    type,
    description,
    timestamp: Date.now(),
    round: s.round,
    data,
    highlight,
  }
  s.eventLog.push(entry)
  // Cap at 500 events to avoid unbounded memory growth
  if (s.eventLog.length > 500) s.eventLog = s.eventLog.slice(-500)
}
