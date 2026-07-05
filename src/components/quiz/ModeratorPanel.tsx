'use client'

import { useState, useEffect, useCallback, useSyncExternalStore, useMemo } from 'react'
import {
  Trophy, RotateCcw, Crown, Search, Users, Undo2,
  WifiOff, Download, X, MoreVertical, Radio,
} from 'lucide-react'
import { useQuizState } from '@/lib/use-quiz-state'
import { makeEmit } from '@/lib/emit-compat'
import { sound } from '@/lib/sound'
import { ExitButton, PremiumButton, Badge, ToggleSwitch, ConnectionBadge } from './shared'
import { groupBySchool } from '@/lib/types'
import type { Participant } from '@/lib/types'

// Round-based point presets — only the relevant points for the current round
// are shown on the moderator panel. Clincher round shows all.
function getPresetsForRound(round: number): number[] {
  switch (round) {
    case 1: return [25, 50]
    case 2: return [75, 100]
    case 3: return [150]
    case 4: return [200]
    case 5: return [25, 50, 75, 100, 150, 200] // Clincher — all points
    default: return [25, 50, 75, 100, 150, 200]
  }
}

const ROUND_NAMES: Record<number, string> = {
  1: 'Round 1 — Easy',
  2: 'Round 2 — Average',
  3: 'Round 3 — Difficult',
  4: 'Final Round — Oral',
  5: 'Clincher — Tie-Breaker',
}

const INSTALL_DISMISS_KEY = 'mod-install-dismissed'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

function subscribeOnline(callback: () => void) {
  window.addEventListener('online', callback)
  window.addEventListener('offline', callback)
  return () => {
    window.removeEventListener('online', callback)
    window.removeEventListener('offline', callback)
  }
}
function getOnlineSnapshot() {
  return navigator.onLine
}
function getServerOnlineSnapshot() {
  return true
}

function haptic(pattern: number | number[] = 10) {
  try {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate(pattern)
    }
  } catch {
    // Vibration API not supported (iOS Safari) — fail silently
  }
}

export function ModeratorPanel({ onExit }: { onExit: () => void }) {
  const { state, connected, reconnecting, lastConnected, emit: rawEmit } = useQuizState()
  const emit = makeEmit(rawEmit)
  const [filter, setFilter] = useState('')
  const [actionsOpen, setActionsOpen] = useState(false)

  const isOnline = useSyncExternalStore(subscribeOnline, getOnlineSnapshot, getServerOnlineSnapshot)

  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null)
  const [installDismissed, setInstallDismissed] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false
    try {
      return localStorage.getItem(INSTALL_DISMISS_KEY) === '1'
    } catch {
      return false
    }
  })
  useEffect(() => {
    const onBeforeInstall = (e: Event) => {
      e.preventDefault()
      setInstallEvent(e as BeforeInstallPromptEvent)
    }
    const onInstalled = () => {
      setInstallEvent(null)
      setInstallDismissed(true)
    }
    window.addEventListener('beforeinstallprompt', onBeforeInstall)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  const handleInstall = useCallback(async () => {
    if (!installEvent) return
    try {
      await installEvent.prompt()
      await installEvent.userChoice
    } catch {
      // Some browsers reject prompt() if called twice or off-user-gesture
    }
    setInstallEvent(null)
  }, [installEvent])

  const dismissInstall = useCallback(() => {
    setInstallEvent(null)
    setInstallDismissed(true)
    try {
      localStorage.setItem(INSTALL_DISMISS_KEY, '1')
    } catch {
      // localStorage unavailable
    }
  }, [])

  const showInstallBanner = !!installEvent && !installDismissed

  const schools = groupBySchool(state.participants)
  const filteredSchools = schools.filter(s =>
    s.schoolName.toLowerCase().includes(filter.toLowerCase()) ||
    s.students.some(st => st.name.toLowerCase().includes(filter.toLowerCase()))
  )

  const leader = schools[0]
  const topThree = schools.slice(0, 3)

  // Round-based presets — only show the points relevant to the current round
  const currentRound = state.round || 1
  const presets = useMemo(() => getPresetsForRound(currentRound), [currentRound])

  // Current question info
  const currentQ = state.currentQuestion
  const remaining = state.timerRemaining
  const timerRunning = state.timerRunning

  const handleAdjust = useCallback((participantId: string, delta: number) => {
    sound.score()
    haptic(15)
    emit.adjustScore(participantId, delta)
  }, [emit])

  // Build a map of schoolName → last action for per-team undo display
  const teamLastAction = useMemo(() => {
    const map: Record<string, { points: number; timestamp: number } | null> = {}
    // Walk buzzLog backwards to find the last action per school
    for (let i = state.buzzLog.length - 1; i >= 0; i--) {
      const entry = state.buzzLog[i]
      const p = state.participants.find(x => x.id === entry.participantId)
      const schoolName = p?.team || p?.school || p?.name || ''
      if (schoolName && !(schoolName in map)) {
        map[schoolName] = { points: entry.points, timestamp: entry.timestamp }
      }
    }
    return map
  }, [state.buzzLog, state.participants])

  return (
    <div className="min-h-screen flex flex-col relative">
      <div className="absolute inset-0 qb-mesh-bg opacity-50 pointer-events-none" />

      {/* Mobile PWA install banner */}
      {showInstallBanner && (
        <div className="lg:hidden flex items-center gap-3 px-4 py-2.5 qb-glass-strong border-b qb-border-default relative z-20 animate-fade-in">
          <div className="w-9 h-9 rounded-lg qb-grad-cyan flex items-center justify-center flex-shrink-0">
            <Download className="w-4 h-4 text-slate-900" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-semibold text-white leading-tight">Install Quiz Bee</div>
            <div className="text-[11px] text-slate-400 leading-tight">Add to home screen for quick scoring access</div>
          </div>
          <button
            type="button"
            onClick={() => { sound.click(); void handleInstall() }}
            className="px-3 rounded-lg text-xs font-bold qb-grad-cyan text-slate-900 active:scale-95 transition-transform min-h-[44px] flex items-center"
          >
            Install
          </button>
          <button
            type="button"
            onClick={() => { sound.click(); dismissInstall() }}
            aria-label="Dismiss install banner"
            className="w-11 h-11 min-h-[44px] rounded-lg flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/5 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Compact header */}
      <header className="qb-glass-strong border-b qb-border-default px-3 py-2 flex items-center gap-2 flex-shrink-0 relative z-20">
        <ExitButton onExit={onExit} />
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl qb-grad-cyan flex items-center justify-center shadow-lg shadow-cyan-500/25">
            <Trophy className="w-4 h-4 text-slate-900" />
          </div>
          <div className="hidden sm:block">
            <div className="font-display font-bold text-sm text-white leading-tight">Moderator</div>
            <div className="text-[10px] text-slate-500 uppercase tracking-widest">School Scoring</div>
          </div>
        </div>
        <div className="flex-1" />
        {/* Round badge */}
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[10px] font-bold whitespace-nowrap"
          style={{ background: 'rgba(34, 211, 238, 0.12)', border: '1px solid rgba(34, 211, 238, 0.3)', color: '#22D3EE' }}>
          {ROUND_NAMES[currentRound] || `Round ${currentRound}`}
        </div>
        {/* Current question mini-display (desktop) */}
        {currentQ && (
          <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-lg qb-bg-card border qb-border-default max-w-xs">
            {timerRunning ? (
              <span className={`font-display font-black text-sm tabular-nums ${remaining <= 5 ? 'text-red-400' : 'text-cyan-300'}`}>
                {remaining}s
              </span>
            ) : (
              <Radio className="w-3.5 h-3.5 text-cyan-400" />
            )}
            <span className="text-xs text-slate-300 truncate flex-1">
              {currentQ.questionType === 'image' ? 'Identify the image…' : currentQ.text}
            </span>
            <Badge variant="cyan" size="xs">{currentQ.points}pt</Badge>
          </div>
        )}
        {!isOnline && (
          <div
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[10px] font-semibold whitespace-nowrap"
            style={{ background: 'rgba(239, 68, 68, 0.12)', border: '1px solid rgba(239, 68, 68, 0.4)', color: '#F87171' }}
            title="Your device is offline — scoring may not be received"
          >
            <WifiOff className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Offline</span>
          </div>
        )}
        <ConnectionBadge connected={connected} reconnecting={reconnecting} lastConnected={lastConnected} />
      </header>

      {/* Mobile current question bar */}
      {currentQ && (
        <div className="md:hidden flex items-center gap-2 px-3 py-2 qb-glass border-b qb-border-default relative z-10">
          {timerRunning ? (
            <span className={`font-display font-black text-base tabular-nums flex-shrink-0 ${remaining <= 5 ? 'text-red-400' : 'text-cyan-300'}`}>
              {remaining}s
            </span>
          ) : (
            <Radio className="w-4 h-4 text-cyan-400 flex-shrink-0" />
          )}
          <span className="text-xs text-slate-300 truncate flex-1">
            {currentQ.questionType === 'image' ? 'Identify the image…' : currentQ.text}
          </span>
          <Badge variant="cyan" size="xs">{currentQ.points}pt</Badge>
        </div>
      )}

      {/* Body */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-[1fr_260px] gap-0 relative z-10 overflow-hidden">
        {/* Left: school scoring list */}
        <main className="p-3 md:p-5 pb-28 lg:pb-5 overflow-y-auto border-r qb-border-default">
          {/* Title + actions */}
          <div className="flex items-center justify-between mb-3 flex-wrap gap-2 animate-fade-in">
            <div>
              <h2 className="font-display text-lg md:text-xl font-bold text-white mb-0.5">School Scoring</h2>
              <p className="text-xs text-slate-400 hidden sm:block">
                Award points to a school — all students share the same score. Tap undo to revert.
              </p>
            </div>
            {/* Desktop action buttons */}
            <div className="hidden lg:flex flex-wrap items-center gap-2">
              <ToggleSwitch
                checked={state.displayMode === 'scoreboard'}
                onChange={(v) => { if (v) emit.showScoreboard(); else emit.showIdle() }}
                label="Scoreboard"
                icon={Trophy}
                activeColor="amber"
                size="sm"
              />
              <ToggleSwitch
                checked={state.displayMode === 'winner'}
                onChange={(v) => { if (v) { if (leader) emit.declareWinner(leader.students[0]) } else emit.showIdle() }}
                label="Declare Winner"
                icon={Crown}
                activeColor="purple"
                size="sm"
              />
              <PremiumButton variant="secondary" icon={RotateCcw} size="sm" onClick={() => emit.resetScores()}>
                Reset All
              </PremiumButton>
            </div>
            {/* Mobile action menu button */}
            <button
              onClick={() => { sound.click(); setActionsOpen(o => !o) }}
              className="lg:hidden flex items-center gap-1.5 px-3 py-2 rounded-lg qb-bg-card border qb-border-default text-xs font-semibold text-slate-300 min-h-[44px]"
            >
              <MoreVertical className="w-4 h-4" />
              Actions
            </button>
          </div>

          {/* Mobile action menu dropdown */}
          {actionsOpen && (
            <div className="lg:hidden mb-3 p-3 rounded-xl qb-glass border qb-border-default animate-fade-in space-y-2">
              <button
                onClick={() => { sound.click(); emit.showScoreboard(); setActionsOpen(false) }}
                className="w-full flex items-center gap-2 px-3 py-2.5 rounded-lg qb-bg-card text-sm font-semibold text-slate-200 min-h-[44px]"
              >
                <Trophy className="w-4 h-4 text-amber-400" />
                {state.displayMode === 'scoreboard' ? '✓ Scoreboard On' : 'Show Scoreboard'}
              </button>
              <button
                onClick={() => { sound.click(); if (leader) emit.declareWinner(leader.students[0]); setActionsOpen(false) }}
                className="w-full flex items-center gap-2 px-3 py-2.5 rounded-lg qb-bg-card text-sm font-semibold text-slate-200 min-h-[44px]"
              >
                <Crown className="w-4 h-4 text-purple-400" />
                Declare Winner
              </button>
              <button
                onClick={() => { sound.click(); emit.resetScores(); setActionsOpen(false) }}
                className="w-full flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm font-semibold text-red-300 bg-red-500/5 border border-red-500/20 min-h-[44px]"
              >
                <RotateCcw className="w-4 h-4" />
                Reset All Scores
              </button>
            </div>
          )}

          {/* Search */}
          <div className="relative group mb-3 max-w-sm animate-fade-in">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 transition-colors group-focus-within:text-cyan-400" />
            <input
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder="Filter by school or student..."
              className="w-full pl-10 pr-3 py-2.5 rounded-lg qb-bg-card border qb-border-default text-sm text-white placeholder:text-slate-500 transition-all duration-200 focus:border-cyan-400/50 focus:ring-2 focus:ring-cyan-500/20 focus:outline-none min-h-[44px]"
            />
          </div>

          {/* School scoring rows */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-2">
            {filteredSchools.map((school, i) => (
              <SchoolScoringRow
                key={school.schoolName}
                school={school}
                rank={schools.findIndex(s => s.schoolName === school.schoolName) + 1}
                presets={presets}
                onAdjust={(delta) => {
                  handleAdjust(school.students[0].id, delta)
                }}
                onUndo={() => {
                  sound.click()
                  haptic(20)
                  emit.undoTeamScore(school.students[0].id)
                }}
                canUndo={!!teamLastAction[school.schoolName]}
                lastPoints={teamLastAction[school.schoolName]?.points}
                delay={i * 30}
              />
            ))}
            {filteredSchools.length === 0 && (
              <div className="col-span-full text-center py-8">
                <Search className="w-8 h-8 mx-auto mb-2 text-slate-700" />
                <p className="text-sm text-slate-500">No schools match.</p>
              </div>
            )}
          </div>
        </main>

        {/* Right: school leaderboard (desktop only) */}
        <aside className="hidden lg:block qb-glass-strong p-4 overflow-y-auto">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Trophy className="w-4 h-4 text-amber-400" />
              <span className="font-display font-bold text-sm text-white">School Rankings</span>
            </div>
            <Badge variant="amber" size="xs">{schools.length}</Badge>
          </div>
          <div className="space-y-1.5">
            {schools.map((s, i) => {
              const medalColor = i === 0 ? '#F59E0B' : i === 1 ? '#CBD5E1' : i === 2 ? '#D97706' : null
              return (
                <div
                  key={s.schoolName}
                  className="flex items-center gap-2 px-2.5 py-2 rounded-lg border transition-all duration-300 animate-fade-in"
                  style={{
                    borderColor: i === 0 ? 'rgba(245, 158, 11, 0.4)' : 'rgba(148, 163, 184, 0.1)',
                    background: i === 0 ? 'rgba(245, 158, 11, 0.06)' : 'rgba(15, 23, 42, 0.6)',
                    animationDelay: `${i * 30}ms`,
                  }}
                >
                  <span
                    className="font-display font-black text-sm w-5 text-center flex-shrink-0"
                    style={{ color: medalColor || 'var(--qb-muted)' }}
                  >
                    {i + 1}
                  </span>
                  <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: s.color }} />
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-semibold truncate text-slate-100">{s.schoolName}</div>
                    <div className="text-[9px] text-slate-500">{s.students.length} students</div>
                  </div>
                  <div className="font-display font-black text-base tabular-nums" style={{ color: s.color }}>{s.score}</div>
                </div>
              )
            })}
          </div>
        </aside>
      </div>

      {/* Mobile sticky standings */}
      <div
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 qb-glass-strong border-t qb-border-default px-3 pt-2"
        style={{ paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom))' }}
      >
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 flex-shrink-0 pr-2 border-r qb-border-default">
            <Trophy className="w-3.5 h-3.5 text-amber-400" />
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Top 3</span>
          </div>
          <div className="flex-1 flex items-center gap-3 overflow-x-auto">
            {topThree.map((s, i) => {
              const medalColor = i === 0 ? '#F59E0B' : i === 1 ? '#CBD5E1' : '#D97706'
              return (
                <div key={s.schoolName} className="flex items-center gap-1.5 flex-shrink-0">
                  <span className="font-display font-black text-xs w-4 text-center" style={{ color: medalColor }}>
                    {i + 1}
                  </span>
                  <div className="w-1.5 h-1.5 rounded-full" style={{ background: s.color }} />
                  <span className="text-xs font-semibold text-slate-200 max-w-[90px] truncate">{s.schoolName}</span>
                  <span className="font-display font-black text-sm tabular-nums" style={{ color: s.color }}>{s.score}</span>
                </div>
              )
            })}
            {topThree.length === 0 && (
              <span className="text-xs text-slate-500">No schools yet</span>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

/* ============================================================
   SCHOOL SCORING ROW - shows school name + score + award buttons
   + per-team undo button.
   Only positive preset buttons are shown (no deducts).
   The presets are filtered by the current round.
   ============================================================ */
function SchoolScoringRow({
  school, rank, presets, onAdjust, onUndo, canUndo, lastPoints, delay,
}: {
  school: { schoolName: string; score: number; color: string; students: Participant[] }
  rank: number
  presets: number[]
  onAdjust: (delta: number) => void
  onUndo: () => void
  canUndo: boolean
  lastPoints?: number
  delay: number
}) {
  const medalColor = rank === 1 ? '#F59E0B' : rank === 2 ? '#CBD5E1' : rank === 3 ? '#D97706' : null

  return (
    <div
      className="rounded-xl border transition-all duration-200 animate-fade-in overflow-hidden"
      style={{
        animationDelay: `${delay}ms`,
        borderWidth: '1px',
        borderStyle: 'solid',
        borderColor: rank <= 3 ? `${medalColor}30` : 'rgba(148, 163, 184, 0.1)',
        background: 'rgba(15, 23, 42, 0.6)',
      }}
    >
      {/* Row 1: School name + score + undo */}
      <div className="flex items-center gap-2.5 px-3 py-2">
        {medalColor ? (
          <span
            className="font-display font-black text-[10px] w-5 h-5 rounded-md flex items-center justify-center flex-shrink-0"
            style={{ background: `${medalColor}20`, color: medalColor }}
          >
            {rank}
          </span>
        ) : (
          <span className="font-display font-bold text-[10px] w-5 h-5 rounded-md flex items-center justify-center flex-shrink-0 text-slate-600" style={{ background: 'rgba(148, 163, 184, 0.06)' }}>
            {rank}
          </span>
        )}
        <Users className="w-4 h-4 flex-shrink-0" style={{ color: school.color }} />
        <div className="flex-1 min-w-0">
          <div className="font-semibold text-sm truncate text-slate-100 leading-tight">{school.schoolName}</div>
          <div className="text-[10px] text-slate-500 truncate leading-tight">
            {school.students.map(s => s.name).join(', ')}
          </div>
        </div>
        <div className="font-display font-black text-2xl lg:text-xl tabular-nums flex-shrink-0" style={{ color: school.color }}>{school.score}</div>
        {/* Per-team undo button */}
        {canUndo && (
          <button
            onClick={onUndo}
            className="flex items-center gap-1 px-2 py-1.5 rounded-lg text-[10px] font-bold transition-all active:scale-90 min-h-[36px] flex-shrink-0"
            style={{
              background: 'rgba(34, 211, 238, 0.1)',
              color: '#22D3EE',
              border: '1px solid rgba(34, 211, 238, 0.3)',
            }}
            title={`Undo last: ${lastPoints !== undefined ? (lastPoints > 0 ? '+' : '') + lastPoints : ''} to ${school.schoolName}`}
          >
            <Undo2 className="w-3 h-3" />
            <span className="hidden sm:inline">{lastPoints !== undefined ? (lastPoints > 0 ? '+' : '') + lastPoints : 'Undo'}</span>
          </button>
        )}
      </div>

      {/* Row 2: Award buttons only (no deducts) — grid adapts to preset count */}
      <div
        className="grid gap-1 px-2 pb-2"
        style={{ gridTemplateColumns: `repeat(${presets.length}, minmax(0, 1fr))` }}
      >
        {presets.map(pts => (
          <button
            key={pts}
            onClick={() => { sound.score(); onAdjust(pts) }}
            className="py-2.5 lg:py-1.5 rounded-md text-sm lg:text-[11px] font-bold transition-all duration-150 active:scale-90 qb-ripple min-h-[44px] lg:min-h-0"
            style={{
              background: 'rgba(16, 185, 129, 0.1)',
              color: '#34D399',
              border: '1px solid rgba(16, 185, 129, 0.2)',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = 'rgba(16, 185, 129, 0.2)'
              e.currentTarget.style.borderColor = 'rgba(16, 185, 129, 0.5)'
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'rgba(16, 185, 129, 0.1)'
              e.currentTarget.style.borderColor = 'rgba(16, 185, 129, 0.2)'
            }}
          >
            +{pts}
          </button>
        ))}
      </div>
    </div>
  )
}
