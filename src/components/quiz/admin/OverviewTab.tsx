'use client'

import { useRef, useMemo, useEffect } from 'react'
import {
  Layers, FileQuestion, Check, Users, CheckCircle2, Clock, Trophy, Crown, Radio, Bell,
  Tv, Maximize2, Zap,
} from 'lucide-react'
import { GlassCard, Badge } from '../shared'
import { useQuizState } from '@/lib/use-quiz-state'
import { makeEmit } from '@/lib/emit-compat'
import { sound } from '@/lib/sound'
import { groupBySchool, OPTION_LETTERS } from '@/lib/types'
import type { BuzzLogEntry, CompetitionState, RoundScoreRecord } from '@/lib/types'

/* ============================================================
   OVERVIEW TAB
   ============================================================ */
export function OverviewTab({ state, notify }: { state: any; notify: (m: string, t?: any) => void }) {
  const { emit: rawEmit } = useQuizState()
  const emit = makeEmit(rawEmit)
  const totalAsked = state.questions.filter((q: any) => q.used).length
  const totalRemaining = state.questions.filter((q: any) => !q.used).length
  const buzzLog: BuzzLogEntry[] = state.buzzLog ?? []
  const sortedBuzzLog = useMemo(
    () => [...(state.buzzLog ?? [])].sort((a, b) => b.timestamp - a.timestamp),
    [state.buzzLog]
  )
  const logRef = useRef<HTMLDivElement>(null)

  // Auto-scroll buzz log to top (newest first) when entries change.
  useEffect(() => {
    if (logRef.current) logRef.current.scrollTop = 0
  }, [buzzLog.length])

  const stats = [
    { label: 'Categories', value: state.categories.length, icon: Layers, color: '#3B82F6' },
    { label: 'Questions', value: state.questions.length, icon: FileQuestion, color: '#22D3EE' },
    { label: 'Asked', value: totalAsked, icon: Check, color: '#10B981' },
    { label: 'Participants', value: state.participants.length, icon: Users, color: '#8B5CF6' },
    { label: 'Answered', value: totalAsked, icon: CheckCircle2, color: '#10B981' },
    { label: 'Remaining', value: totalRemaining, icon: Clock, color: '#F59E0B' },
  ]

  const medalColors = ['#F59E0B', '#CBD5E1', '#D97706']

  const statusVariant =
    state.status === 'RUNNING' ? 'emerald' as const
    : state.status === 'PAUSED' ? 'amber' as const
    : 'slate' as const
  const statusPulse = state.status === 'RUNNING'

  const formatTime = (ts: number) => {
    const d = new Date(ts)
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })
  }

  // Round-by-round score records — compute per-school per-round totals
  const roundRecords = useMemo(() => {
    const rh: RoundScoreRecord[] = state.roundHistory ?? []
    const schoolMap: Record<string, { color: string; rounds: Record<number, number> }> = {}
    rh.forEach(r => {
      if (!schoolMap[r.schoolName]) {
        schoolMap[r.schoolName] = { color: r.schoolColor, rounds: {} }
      }
      schoolMap[r.schoolName].rounds[r.round] = (schoolMap[r.schoolName].rounds[r.round] || 0) + r.points
    })
    // Determine which rounds have data
    const allRounds = new Set<number>()
    Object.values(schoolMap).forEach(s => Object.keys(s.rounds).forEach(r => allRounds.add(Number(r))))
    const sortedRounds = Array.from(allRounds).sort((a, b) => a - b)
    // Build table rows
    const rows = Object.entries(schoolMap).map(([schoolName, data]) => ({
      schoolName,
      color: data.color,
      rounds: sortedRounds.map(r => data.rounds[r] || 0),
      total: sortedRounds.reduce((sum, r) => sum + (data.rounds[r] || 0), 0),
    })).sort((a, b) => b.total - a.total)
    return { rows, rounds: sortedRounds }
  }, [state.roundHistory])

  const ROUND_LABELS: Record<number, string> = {
    1: 'R1 Easy',
    2: 'R2 Average',
    3: 'R3 Difficult',
    4: 'Final Oral',
    5: 'Clincher',
  }

  return (
    <div className="space-y-6 max-w-7xl">
      <div className="animate-fade-in">
        <h2 className="font-display text-3xl font-bold qb-text-gradient mb-1">Dashboard</h2>
        <p className="text-sm text-slate-400">Live overview of the entire competition.</p>
      </div>

      {/* Compact stat cards — 6 in one row on desktop, 3 on tablet, 2 on mobile */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
        {stats.map((s, i) => {
          const Icon = s.icon
          return (
            <div
              key={s.label}
              className="qb-glass rounded-xl p-3 animate-fade-in relative overflow-hidden flex flex-col gap-2"
              style={{ animationDelay: `${i * 60}ms` }}
            >
              <div className="flex items-center gap-2">
                <div
                  className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0"
                  style={{ background: `${s.color}1A`, border: `1px solid ${s.color}40` }}
                >
                  <Icon className="w-3.5 h-3.5" style={{ color: s.color }} />
                </div>
                <span className="text-[10px] uppercase tracking-wider font-semibold text-slate-400 truncate">{s.label}</span>
              </div>
              <div className="font-display text-2xl font-black tabular-nums" style={{ color: s.color }}>
                {s.value.toLocaleString()}
              </div>
            </div>
          )
        })}
      </div>

      {/* Live leaderboard + audience display monitor */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Leaderboard — grouped by school */}
        <GlassCard className="p-5 animate-fade-in" style={{ animationDelay: '120ms' }}>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg qb-grad-amber flex items-center justify-center shadow-lg shadow-amber-500/25">
                <Trophy className="w-4 h-4 text-white" />
              </div>
              <div>
                <h3 className="font-display font-bold text-sm text-white">School Leaderboard</h3>
                <div className="text-[10px] uppercase tracking-widest text-slate-500">Real-time standings</div>
              </div>
            </div>
            <Badge variant="amber" size="xs" dot pulse>Live</Badge>
          </div>
          <div className="space-y-1.5 max-h-80 overflow-y-auto pr-1">
            {groupBySchool(state.participants).map((s, i) => (
              <div
                key={s.schoolName}
                className="flex items-center gap-3 p-2.5 rounded-lg transition-all duration-200 animate-fade-in"
                style={{
                  background: i === 0 ? 'rgba(245, 158, 11, 0.08)' : 'transparent',
                  border: i === 0 ? '1px solid rgba(245, 158, 11, 0.2)' : '1px solid transparent',
                  animationDelay: `${i * 40}ms`,
                }}
              >
                <span
                  className="font-display font-black text-sm w-7 text-center"
                  style={{ color: i < 3 ? medalColors[i] : 'var(--qb-muted-dim)' }}
                >
                  {i + 1}
                </span>
                <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: s.color, boxShadow: `0 0 10px ${s.color}80` }} />
                <div className="flex-1 min-w-0">
                  <span className="text-sm font-semibold text-white truncate block">{s.schoolName}</span>
                  <span className="text-[10px] text-slate-500 truncate block">{s.students.length} students</span>
                </div>
                <span className="font-display font-bold text-sm" style={{ color: s.color }}>{s.score}</span>
              </div>
            ))}
            {state.participants.length === 0 && (
              <div className="text-xs text-slate-500 text-center py-10">No participants yet.</div>
            )}
          </div>
        </GlassCard>

        {/* Audience Display Monitor — real-time mirror of the audience screen */}
        <AudienceMonitor state={state as CompetitionState} statusVariant={statusVariant} statusPulse={statusPulse} />
      </div>

      {/* Scoring Activity Log */}
      <GlassCard className="p-5 animate-fade-in" style={{ animationDelay: '280ms' }}>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg qb-grad-blue flex items-center justify-center shadow-lg shadow-blue-500/25 relative">
              <Radio className="w-4 h-4 text-white" />
              {sortedBuzzLog.length > 0 && state.status === 'RUNNING' && (
                <span
                  className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse"
                  style={{ boxShadow: '0 0 8px #34D399' }}
                />
              )}
            </div>
            <div>
              <h3 className="font-display font-bold text-sm text-white">Scoring Activity Log</h3>
              <div className="text-[10px] uppercase tracking-widest text-slate-500">Real-time scoring actions</div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="blue" size="xs">{sortedBuzzLog.length} event{sortedBuzzLog.length !== 1 ? 's' : ''}</Badge>
            {sortedBuzzLog.length > 0 && (
              <button
                onClick={() => {
                  if (confirm('Clear all activity log entries?')) {
                    sound.click()
                    emit.clearBuzzLog()
                    notify('Activity log cleared', 'info')
                  }
                }}
                className="qb-ripple px-2.5 py-1 rounded-lg text-[11px] font-semibold text-slate-400 hover:text-red-300 hover:bg-red-500/10 transition-all"
              >
                Clear Log
              </button>
            )}
          </div>
        </div>

        <div ref={logRef} className="space-y-1 max-h-80 overflow-y-auto pr-1">
          {sortedBuzzLog.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-slate-500">
              <Bell className="w-8 h-8 mb-2 opacity-40" />
              <div className="text-xs">No scoring actions yet.</div>
            </div>
          ) : (
            sortedBuzzLog.map((e, i) => (
              <div
                key={e.id}
                className="flex items-center gap-2.5 p-2.5 rounded-lg hover:bg-white/5 transition-all animate-fade-in"
                style={{ animationDelay: `${Math.min(i * 25, 400)}ms` }}
              >
                <span className="text-[10px] font-mono text-slate-500 w-16 flex-shrink-0">{formatTime(e.timestamp)}</span>
                <div className="flex items-center gap-1.5 w-28 flex-shrink-0 min-w-0">
                  <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: e.participantColor, boxShadow: `0 0 8px ${e.participantColor}80` }} />
                  <span className="text-xs font-semibold text-white truncate">{e.participantName}</span>
                </div>
                <Badge variant="slate" size="xs">R{e.round}</Badge>
                <span className="text-xs text-slate-400 flex-1 truncate min-w-0">
                  {e.questionText.slice(0, 60)}{e.questionText.length > 60 ? '…' : ''}
                </span>
                {e.correct === true ? (
                  <Badge variant="emerald" size="xs">+{e.points}</Badge>
                ) : e.correct === false ? (
                  <Badge variant="red" size="xs">{e.points}</Badge>
                ) : (
                  <Badge variant="slate" size="xs">0</Badge>
                )}
                <span
                  className="text-sm font-bold w-10 text-right flex-shrink-0"
                  style={{ color: e.points > 0 ? '#34D399' : e.points < 0 ? '#F87171' : '#94A3B8' }}
                >
                  {e.points > 0 ? `+${e.points}` : e.points < 0 ? `${e.points}` : '0'}
                </span>
              </div>
            ))
          )}
        </div>
      </GlassCard>

      {/* Round-by-Round Score Records */}
      <GlassCard className="p-5 animate-fade-in" style={{ animationDelay: '340ms' }}>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg qb-grad-emerald flex items-center justify-center shadow-lg shadow-emerald-500/25">
              <Trophy className="w-4 h-4 text-white" />
            </div>
            <div>
              <h3 className="font-display font-bold text-sm text-white">Round-by-Round Records</h3>
              <div className="text-[10px] uppercase tracking-widest text-slate-500">Per-school score breakdown by round</div>
            </div>
          </div>
          <Badge variant="emerald" size="xs">{roundRecords.rows.length} schools</Badge>
        </div>

        {roundRecords.rows.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-slate-500">
            <Trophy className="w-8 h-8 mb-2 opacity-40" />
            <div className="text-xs">No scoring records yet. Scores will appear here as the moderator awards points.</div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b qb-border-default">
                  <th className="text-left py-2 px-2 text-[10px] uppercase tracking-widest text-slate-500 font-semibold">School</th>
                  {roundRecords.rounds.map(r => (
                    <th key={r} className="text-center py-2 px-2 text-[10px] uppercase tracking-widest text-slate-500 font-semibold whitespace-nowrap">
                      {ROUND_LABELS[r] || `Round ${r}`}
                    </th>
                  ))}
                  <th className="text-right py-2 px-2 text-[10px] uppercase tracking-widest text-amber-400 font-semibold">Total</th>
                </tr>
              </thead>
              <tbody>
                {roundRecords.rows.map((row, i) => (
                  <tr
                    key={row.schoolName}
                    className="border-b qb-border-default animate-fade-in"
                    style={{ animationDelay: `${i * 40}ms` }}
                  >
                    <td className="py-2.5 px-2">
                      <div className="flex items-center gap-2">
                        <span
                          className="font-display font-black text-xs w-5 text-center flex-shrink-0"
                          style={{ color: i < 3 ? ['#F59E0B', '#CBD5E1', '#D97706'][i] : 'var(--qb-muted)' }}
                        >
                          {i + 1}
                        </span>
                        <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: row.color }} />
                        <span className="text-xs font-semibold text-slate-100 truncate">{row.schoolName}</span>
                      </div>
                    </td>
                    {row.rounds.map((pts, ri) => (
                      <td key={ri} className="text-center py-2.5 px-2">
                        {pts > 0 ? (
                          <span className="font-display font-bold text-sm tabular-nums" style={{ color: '#34D399' }}>+{pts}</span>
                        ) : (
                          <span className="text-slate-600 text-xs">—</span>
                        )}
                      </td>
                    ))}
                    <td className="text-right py-2.5 px-2">
                      <span className="font-display font-black text-base tabular-nums" style={{ color: row.color }}>{row.total}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </GlassCard>
    </div>
  )
}

/* ============================================================
   AUDIENCE MONITOR — real-time mirror of the audience display.
   Shows a scaled-down preview of what's currently on the
   projector: idle, question (+timer +options), scoreboard, or
   winner. Any visual activity on the audience display (particles,
   mode changes, timer countdown) is reflected here so the admin
   can monitor the live output without looking at the projector.
   ============================================================ */
function AudienceMonitor({
  state, statusVariant, statusPulse,
}: {
  state: CompetitionState
  statusVariant: 'emerald' | 'amber' | 'slate'
  statusPulse: boolean
}) {
  const q = state.currentQuestion
  const total = state.timerDuration || 20
  const remaining = state.timerRemaining
  const pct = total > 0 ? 1 - remaining / total : 0
  const isWarning = remaining <= 5 && remaining > 0
  const timerColor = isWarning ? '#EF4444' : remaining <= total * 0.4 && remaining > 0 ? '#F59E0B' : '#22D3EE'
  const showParticles = state.settings?.enableParticles !== false

  return (
    <GlassCard className="p-5 animate-fade-in" style={{ animationDelay: '200ms' }}>
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg qb-grad-emerald flex items-center justify-center shadow-lg shadow-emerald-500/25">
            <Tv className="w-4 h-4 text-white" />
          </div>
          <div>
            <h3 className="font-display font-bold text-sm text-white">Audience Display Monitor</h3>
            <div className="text-[10px] uppercase tracking-widest text-slate-500">Live remote preview</div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant={statusVariant} size="xs" dot pulse={statusPulse}>{state.status}</Badge>
          <Badge variant="emerald" size="xs" dot pulse>{state.displayMode}</Badge>
        </div>
      </div>

      {/* Scaled preview of the audience display (16:9 aspect ratio) */}
      <div
        className="relative w-full rounded-xl overflow-hidden border-2 qb-border-default"
        style={{
          aspectRatio: '16 / 9',
          background: state.settings?.audienceTheme === 'light' ? '#f8fafc' : 'linear-gradient(135deg, #0f172a, #1e293b)',
        }}
      >
        {/* Particle dots (decorative — mirrors the audience display particle field) */}
        {showParticles && state.settings?.audienceTheme !== 'light' && (
          <div className="absolute inset-0 opacity-40 pointer-events-none">
            {Array.from({ length: 12 }).map((_, i) => (
              <span
                key={i}
                className="absolute w-1 h-1 rounded-full bg-cyan-400/60 animate-pulse"
                style={{
                  top: `${(i * 37) % 100}%`,
                  left: `${(i * 53) % 100}%`,
                  animationDelay: `${i * 0.3}s`,
                  animationDuration: '2s',
                }}
              />
            ))}
          </div>
        )}

        {/* Idle mode preview */}
        {state.displayMode === 'idle' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-4">
            <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-cyan-500/15 border border-cyan-500/30 mb-2">
              <Radio className="w-2.5 h-2.5 text-cyan-400 animate-pulse" />
              <span className="text-[7px] font-bold text-cyan-300 uppercase tracking-widest">Standby</span>
            </div>
            <Zap className="w-6 h-6 text-slate-600 mb-1" />
            <div className="text-[9px] text-slate-500">Waiting for host…</div>
          </div>
        )}

        {/* Question mode preview */}
        {state.displayMode === 'question' && q && (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-2 gap-1.5">
            {/* Category + points badges */}
            <div className="flex items-center gap-1">
              <span
                className="px-1.5 py-0.5 rounded-full text-[7px] font-bold uppercase tracking-widest"
                style={{ background: `${q.categoryColor}18`, color: q.categoryColor, border: `1px solid ${q.categoryColor}50` }}
              >
                {q.categoryName}
              </span>
              <span className="px-1.5 py-0.5 rounded text-[7px] font-bold" style={{ background: 'rgba(148,163,184,0.1)', color: '#94A3B8' }}>
                {q.points} pts
              </span>
            </div>
            {/* Question text (truncated) */}
            <div className="text-[10px] font-bold text-center leading-tight line-clamp-2 max-w-[90%]" style={{ color: state.settings?.audienceTheme === 'light' ? '#1e293b' : '#f1f5f9' }}>
              {q.questionType === 'image' ? 'Identify the image…' : q.text}
            </div>
            {/* Mini answer grid + center timer (only for non-oral questions) */}
            {q.questionType !== 'oral' && (
              <div className="grid grid-cols-3 gap-1 w-full max-w-[200px] mt-0.5">
                {q.options.slice(0, 4).map((opt, i) => {
                  const isCorrect = state.answerRevealed && i === q.correctAnswer
                  return (
                    <div
                      key={i}
                      className={`text-[7px] font-semibold px-1 py-0.5 rounded text-center truncate ${i === 1 ? 'col-start-1' : i === 2 ? 'col-start-3' : ''}`}
                      style={{
                        background: isCorrect ? 'rgba(16,185,129,0.2)' : 'rgba(148,163,184,0.08)',
                        border: `1px solid ${isCorrect ? 'rgba(16,185,129,0.5)' : 'rgba(148,163,184,0.2)'}`,
                        color: isCorrect ? '#34D399' : '#94A3B8',
                      }}
                    >
                      {OPTION_LETTERS[i]}. {opt.text}
                    </div>
                  )
                })}
                {/* Center timer */}
                <div className="col-start-2 row-start-1 row-span-2 flex items-center justify-center">
                  <div className={`relative w-8 h-8 ${isWarning ? 'animate-pulse' : ''}`}>
                    <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                      <circle cx="50" cy="50" r="45" fill="none" stroke="rgba(148,163,184,0.1)" strokeWidth="6" />
                      <circle
                        cx="50" cy="50" r="45" fill="none" strokeWidth="6" strokeLinecap="round"
                        strokeDasharray={282.7}
                        strokeDashoffset={pct * 282.7}
                        style={{ stroke: timerColor, transition: 'stroke-dashoffset 1s linear' }}
                      />
                    </svg>
                    <div className="absolute inset-0 flex items-center justify-center text-[9px] font-black" style={{ color: timerColor }}>
                      {state.timerRunning || remaining > 0 ? remaining : '--'}
                    </div>
                  </div>
                </div>
              </div>
            )}
            {q.questionType === 'oral' && (
              <div className="text-[7px] text-amber-400 font-bold uppercase tracking-widest mt-0.5">🎤 Oral Round</div>
            )}
          </div>
        )}

        {/* Scoreboard mode preview */}
        {state.displayMode === 'scoreboard' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-2 gap-0.5">
            <Trophy className="w-4 h-4 text-amber-400 mb-0.5" />
            <div className="text-[8px] font-bold text-amber-300 uppercase tracking-widest mb-1">Scoreboard</div>
            {groupBySchool(state.participants).slice(0, 4).map((s, i) => (
              <div key={s.schoolName} className="flex items-center gap-1.5 w-full max-w-[180px] text-[8px]">
                <span className="font-bold w-2.5" style={{ color: i < 3 ? ['#F59E0B', '#CBD5E1', '#D97706'][i] : '#64748B' }}>{i + 1}</span>
                <span className="w-1.5 h-1.5 rounded-full" style={{ background: s.color }} />
                <span className="flex-1 truncate text-slate-300">{s.schoolName}</span>
                <span className="font-bold" style={{ color: s.color }}>{s.score}</span>
              </div>
            ))}
          </div>
        )}

        {/* Winner mode preview */}
        {state.displayMode === 'winner' && state.winner && (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-2 gap-1">
            <Crown className="w-6 h-6 text-amber-400 mb-0.5" />
            <div className="text-[8px] font-bold text-amber-300 uppercase tracking-widest">Champion</div>
            <div className="text-xs font-bold text-white truncate max-w-[90%]">
              {state.winner.team || state.winner.school || state.winner.name}
            </div>
            <div className="text-[9px] font-black text-amber-300">{state.winner.score} pts</div>
          </div>
        )}

        {/* Live indicator overlay (top-right corner of preview) */}
        <div className="absolute top-1.5 right-1.5 flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-500/40">
          <span className="w-1 h-1 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-[6px] font-bold text-emerald-300 uppercase">Live</span>
        </div>

        {/* Fullscreen hint (top-left corner) */}
        <div className="absolute top-1.5 left-1.5 opacity-50">
          <Maximize2 className="w-2.5 h-2.5 text-slate-400" />
        </div>
      </div>

      {/* Status summary below the preview */}
      <div className="mt-3 grid grid-cols-3 gap-2 text-center">
        <div className="p-2 rounded-lg qb-bg-card">
          <div className="text-[9px] uppercase tracking-widest text-slate-500 font-semibold mb-0.5">Round</div>
          <div className="font-display font-bold text-sm text-cyan-300">R{state.round}</div>
        </div>
        <div className="p-2 rounded-lg qb-bg-card">
          <div className="text-[9px] uppercase tracking-widest text-slate-500 font-semibold mb-0.5">Timer</div>
          <div className="font-display font-bold text-sm" style={{ color: state.timerRunning ? timerColor : '#64748B' }}>
            {state.timerRunning ? `${remaining}s` : 'Idle'}
          </div>
        </div>
        <div className="p-2 rounded-lg qb-bg-card">
          <div className="text-[9px] uppercase tracking-widest text-slate-500 font-semibold mb-0.5">Leader</div>
          {(() => {
            const schools = groupBySchool(state.participants)
            const top = schools[0]
            return top && top.score > 0 ? (
              <div className="font-display font-bold text-sm truncate" style={{ color: top.color }}>{top.schoolName}</div>
            ) : (
              <div className="font-display font-bold text-sm text-slate-600">—</div>
            )
          })()}
        </div>
      </div>
    </GlassCard>
  )
}
