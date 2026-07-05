// Shared types between client and server

export type Role = 'HOST' | 'MODERATOR' | 'ADMIN' | 'DISPLAY'

export interface QuizOption {
  letter: string
  text: string
}

export type QuestionType = 'text' | 'image' | 'oral'

export interface Question {
  id: string
  categoryId: string
  categoryName: string
  categoryColor: string
  text: string
  tagalog?: string | null  // Optional Tagalog translation shown below English text
  questionType: QuestionType  // 'text' (MC), 'image' (image ID + MC), 'oral' (no MC)
  imageUrl?: string | null    // For image identification questions
  answerText?: string | null  // For oral questions (correct answer text)
  explanation?: string | null // Short explanation shown after answer reveal
  options: QuizOption[]
  correctAnswer: number // 0-3 index into options (-1 for oral)
  points: number
  used: boolean
  order: number
  difficulty?: 'easy' | 'average' | 'difficult'
}

export interface Participant {
  id: string
  name: string
  team: string | null
  school?: string | null       // school / barangay affiliation (optional, falls back to team)
  color: string
  score: number
  order: number
  photoDataUrl?: string | null // base64-encoded avatar/photo
}

/* ============================================================
   SCHOOL GROUPING HELPER
   Groups participants by school (using team, school, or name field).
   All students in the same school share the same score.
   ============================================================ */
export interface SchoolGroup {
  schoolName: string
  score: number
  color: string
  students: Participant[]
}

export function groupBySchool(participants: Participant[]): SchoolGroup[] {
  const map: Record<string, SchoolGroup> = {}
  participants.forEach(p => {
    const schoolName = p.team || p.school || p.name
    if (!map[schoolName]) {
      map[schoolName] = { schoolName, score: p.score, color: p.color, students: [] }
    }
    map[schoolName].students.push(p)
    // Keep score in sync (all students in a school share the same score)
    map[schoolName].score = p.score
  })
  return Object.values(map).sort((a, b) => b.score - a.score)
}

export interface Category {
  id: string
  name: string
  color: string
  description: string | null
  order: number
}

/* ============================================================
   BUZZ LOG ENTRY — for live competition log + CSV export
   ============================================================ */
export interface BuzzLogEntry {
  id: string
  participantId: string
  participantName: string
  participantColor: string
  questionId: string | null
  questionText: string
  round: number
  correct: boolean | null      // null = buzzed but not yet judged
  points: number               // points awarded/deducted (0 if wrong)
  timestamp: number            // epoch ms
}

/* ============================================================
   APP SETTINGS — persisted to localStorage, synced via state
   ============================================================ */
export interface AppSettings {
  // Competition Branding
  logoDataUrl: string | null   // base64 PNG
  themeColor: string           // hex color (primary accent)

  // Timer Settings — per-round + per-question-type durations (seconds)
  defaultTimeLimit: number     // fallback seconds
  timerRound1Text: number      // Round 1 Easy text MC
  timerRound1Image: number     // Round 1 Easy image ID
  timerRound2Text: number      // Round 2 Average text MC
  timerRound2Image: number     // Round 2 Average image ID
  timerRound3Text: number      // Round 3 Difficult text MC
  timerRound4Oral: number      // Final Round oral
  timerClincher: number        // Clincher / tie-breaker
  gracePeriod: number          // seconds after timer ends before auto-lock
  autoAdvance: boolean         // auto-advance to next question when timer ends

  // Legacy timer presets (still used as fallbacks)
  timerEasy: number
  timerAverage: number
  timerDifficult: number

  // Scoring Rules
  deductionEasy: number
  deductionAverage: number
  deductionDifficult: number
  deductionsEnabled: boolean
  allowNegativeScores: boolean

  // Round Configuration
  clincherEnabled: boolean     // show the Clincher / tie-breaker round

  // Display Settings
  audienceFontSize: 'small' | 'medium' | 'large'
  confettiOnCorrect: boolean
  audienceTheme: 'dark' | 'light'           // Feature 5: light theme for outdoor use
  enableSoundEffects: boolean               // Feature 2: gate timer beeps

  // Advanced Display Settings
  hideLogo: boolean                         // Hide logo on audience display
  hideCategoryBadge: boolean                // Hide category badge on question card
  hidePointsBadge: boolean                  // Hide points badge on question card
  backgroundImageUrl: string | null         // Custom background image URL for audience display
  backgroundOpacity: number                 // 0-100 opacity for background image
  customCSS: string                         // Custom CSS injected into audience display
  questionCardOpacity: number               // 0-100 opacity for question card
  enableParticles: boolean                  // Show/hide particle field background
  enableGlowEffects: boolean                // Show/hide glow effects on cards
  timerRingWidth: number                    // SVG stroke width for timer ring (3-10)
  accentColorOverride: string | null        // Override accent color (null = use themeColor)

  // Audio Settings — custom sound files (base64 data URLs) + volumes
  soundTick: string | null                  // Timer tick (last 5-10 seconds)
  soundTimeUp: string | null                // Timer expired / time's up
  soundShowQuestion: string | null          // Show Question / question reveal
  soundCorrect: string | null               // Correct answer
  soundWrong: string | null                 // Wrong / incorrect answer
  soundBuzzer: string | null               // Buzzer / lock-in
  soundRoundStart: string | null            // Round start
  soundRoundEnd: string | null              // Round end
  soundBgMusic: string | null              // Background/idle music (looping)
  masterVolume: number                      // 0-100 master volume
  sfxVolume: number                         // 0-100 sound effects volume
  bgMusicVolume: number                     // 0-100 background music volume

  // System Settings
  sessionPin: string           // 4-digit PIN, empty = no PIN
}

export const DEFAULT_SETTINGS: AppSettings = {
  logoDataUrl: null,
  themeColor: '#3B82F6',

  defaultTimeLimit: 30,
  timerRound1Text: 20,
  timerRound1Image: 25,
  timerRound2Text: 30,
  timerRound2Image: 35,
  timerRound3Text: 45,
  timerRound4Oral: 60,
  timerClincher: 30,
  gracePeriod: 5,
  autoAdvance: false,

  // Legacy fallbacks
  timerEasy: 20,
  timerAverage: 30,
  timerDifficult: 45,

  deductionEasy: 5,
  deductionAverage: 10,
  deductionDifficult: 15,
  deductionsEnabled: false,
  allowNegativeScores: false,

  clincherEnabled: true,

  audienceFontSize: 'medium',
  confettiOnCorrect: true,
  audienceTheme: 'dark',
  enableSoundEffects: true,

  hideLogo: false,
  hideCategoryBadge: false,
  hidePointsBadge: false,
  backgroundImageUrl: null,
  backgroundOpacity: 100,
  customCSS: '',
  questionCardOpacity: 100,
  enableParticles: true,
  enableGlowEffects: true,
  timerRingWidth: 5,
  accentColorOverride: null,

  // Audio defaults — null = use procedural Web Audio sounds
  soundTick: null,
  soundTimeUp: null,
  soundShowQuestion: null,
  soundCorrect: null,
  soundWrong: null,
  soundBuzzer: null,
  soundRoundStart: null,
  soundRoundEnd: null,
  soundBgMusic: null,
  masterVolume: 80,
  sfxVolume: 80,
  bgMusicVolume: 40,

  sessionPin: '',
}

/* ============================================================
   EVENT LOG — replay & highlight reel (post-event playback)
   ============================================================ */
export interface EventLogEntry {
  id: string
  type: string              // action type (SHOW_QUESTION, ADJUST_SCORE, etc.)
  description: string       // human-readable summary
  timestamp: number         // epoch ms
  round: number
  data?: any                // full action payload for replay
  highlight: boolean        // true for key moments (winner, tie, big score change)
}

/* ============================================================
   ROUND SCORE RECORD — per-round per-school score tracking
   ============================================================ */
export interface RoundScoreRecord {
  round: number
  schoolName: string
  schoolColor: string
  points: number          // points awarded in this round (net)
  timestamp: number       // epoch ms
}

export interface CompetitionState {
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
  categories: Category[]
  lastEffect: { type: string; payload?: any; ts: number } | null
  hideNameList: boolean
  settings: AppSettings
  buzzLog: BuzzLogEntry[]
  // Image identification phase: when the image is showing before choices appear
  // epoch ms when the image phase ends and choices are revealed (null = no image phase)
  imagePhaseEndsAt: number | null
  imagePhaseActive: boolean
  // Replay event log — every competition event recorded for post-event playback
  eventLog: EventLogEntry[]
  // Round-by-round score records — tracks points per school per round
  roundHistory: RoundScoreRecord[]
}

export const CONTESTANT_COLORS = [
  '#FF6B35', '#00E5FF', '#FF3366', '#7CFF01',
  '#BD93F9', '#FF79C6', '#50FA7B', '#F1FA8C',
  '#FFB86C', '#8BE9FD', '#FF5555', '#50FA7B',
]

export const OPTION_LETTERS = ['A', 'B', 'C', 'D']

export const POINT_PRESETS = [25, 50, 75, 100, 150, 200]

// Scoring matrix: points determined by difficulty + question type
// easy + text = 25, easy + image = 50
// average + text = 75, average + image = 100
// difficult + text = 150
// oral (final round) = 200
export const SCORING_MATRIX = {
  easy: { text: 25, image: 50 },
  average: { text: 75, image: 100 },
  difficult: { text: 150 },
  oral: 200,
} as const

export const EMPTY_STATE: CompetitionState = {
  title: 'Quiz Bee Competition',
  subtitle: 'Professional Quiz Bee Competition System',
  status: 'IDLE',
  round: 0,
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
  hideNameList: false,
  settings: { ...DEFAULT_SETTINGS },
  buzzLog: [],
  imagePhaseEndsAt: null,
  imagePhaseActive: false,
  eventLog: [],
  roundHistory: [],
}
