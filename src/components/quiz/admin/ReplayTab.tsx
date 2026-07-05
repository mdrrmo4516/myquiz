'use client'

import { useState, useRef, useEffect, useMemo } from 'react'
import {
  Eye, CheckCircle2, TrendingUp, TrendingDown, Crown, RotateCcw,
  Undo2, Star, Play, Pause, Download, Trash2, History,
  Clock, Zap, Trophy, FileText,
} from 'lucide-react'
import { GlassCard, PremiumButton, Badge } from '../shared'
import { useQuizState } from '@/lib/use-quiz-state'
import { makeEmit } from '@/lib/emit-compat'
import { sound } from '@/lib/sound'
import type { EventLogEntry } from '@/lib/types'

/* ============================================================
   REPLAY TAB — event timeline + highlight reel + playback
   ============================================================ */
export function ReplayTab({ notify }: { notify: (m: string, t?: any) => void }) {
  const { state, emit: rawEmit } = useQuizState()
  const emit = makeEmit(rawEmit)
  // Memoize so downstream useMemo/useEffect deps stay stable across renders
  // (state.eventLog is always reassigned on the server side, but the `?? []`
  // fallback would otherwise create a fresh array each render).
  const eventLog = useMemo<EventLogEntry[]>(
    () => state.eventLog ?? [],
    [state.eventLog],
  )

  // ----- Playback state -----
  // `playbackRequested` is the user's intent (Play pressed); `isPlaying` is
  // derived so we naturally stop at the end of the log without needing a
  // setState-in-effect (which would trip the cascading-renders lint rule).
  const [activeId, setActiveId] = useState<string | null>(null)
  const [playbackRequested, setPlaybackRequested] = useState(false)

  // Lookup index from id so playback survives new appended events.
  const activeIndex = useMemo(
    () => (activeId ? eventLog.findIndex(e => e.id === activeId) : -1),
    [activeId, eventLog],
  )

  const isAtEnd = activeIndex >= 0 && activeIndex >= eventLog.length - 1
  const isPlaying = playbackRequested && !isAtEnd

  // Refs for each timeline row, so playback can scroll-into-view.
  const eventRefs = useRef<Record<string, HTMLDivElement | null>>({})

  // ----- Stats -----
  const highlights = useMemo(() => eventLog.filter(e => e.highlight), [eventLog])
  const scoringCount = useMemo(() => eventLog.filter(e => e.type === 'ADJUST_SCORE').length, [eventLog])
  const questionsCount = useMemo(() => eventLog.filter(e => e.type === 'SHOW_QUESTION').length, [eventLog])
  const durationMs = eventLog.length >= 2
    ? eventLog[eventLog.length - 1].timestamp - eventLog[0].timestamp
    : 0

  // ----- Playback effect: advance through events at 1.5s intervals -----
  useEffect(() => {
    if (!isPlaying) return
    if (activeIndex < 0) return
    const t = setTimeout(() => {
      const next = eventLog[activeIndex + 1]
      if (next) setActiveId(next.id)
    }, 1500)
    return () => clearTimeout(t)
  }, [isPlaying, activeIndex, eventLog])

  // ----- Scroll the active event into view -----
  useEffect(() => {
    if (!activeId) return
    const el = eventRefs.current[activeId]
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }, [activeId])

  // ----- Handlers -----
  const onPlay = () => {
    if (eventLog.length === 0) {
      notify('No events to replay yet', 'info')
      return
    }
    sound.click()
    // If at end (or never started), begin from the first event
    if (activeIndex < 0 || isAtEnd) {
      setActiveId(eventLog[0].id)
    }
    setPlaybackRequested(true)
  }
  const onPause = () => {
    sound.click()
    setPlaybackRequested(false)
  }
  const onReset = () => {
    sound.click()
    setPlaybackRequested(false)
    setActiveId(null)
  }
  const onSeek = (id: string) => {
    sound.click()
    setPlaybackRequested(false)
    setActiveId(id)
  }
  const onClear = () => {
    if (!confirm('Clear the entire event log? This cannot be undone.')) return
    sound.click()
    setPlaybackRequested(false)
    setActiveId(null)
    emit.clearEventLog()
    notify('Event log cleared', 'info')
  }
  const onExport = () => {
    try {
      const payload = {
        exportedAt: new Date().toISOString(),
        count: eventLog.length,
        events: eventLog,
      }
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `event-log-${new Date().toISOString().replace(/[:.]/g, '-')}.json`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
      notify('Event log exported', 'success')
    } catch {
      notify('Export failed', 'error')
    }
  }

  const formatTime = (ts: number) => {
    const d = new Date(ts)
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })
  }
  const formatDuration = (ms: number) => {
    const s = Math.floor(ms / 1000)
    const m = Math.floor(s / 60)
    const r = s % 60
    return `${m}m ${r}s`
  }

  const stats = [
    { label: 'Total Events', value: eventLog.length, icon: History, color: 'var(--qb-blue)', bg: 'rgba(59, 130, 246, 0.12)', border: 'rgba(59, 130, 246, 0.25)' },
    { label: 'Highlights', value: highlights.length, icon: Star, color: 'var(--qb-amber)', bg: 'rgba(245, 158, 11, 0.12)', border: 'rgba(245, 158, 11, 0.25)' },
    { label: 'Scoring Actions', value: scoringCount, icon: TrendingUp, color: 'var(--qb-green)', bg: 'rgba(16, 185, 129, 0.12)', border: 'rgba(16, 185, 129, 0.25)' },
    { label: 'Questions Asked', value: questionsCount, icon: Eye, color: 'var(--qb-cyan)', bg: 'rgba(34, 211, 238, 0.12)', border: 'rgba(34, 211, 238, 0.25)' },
  ]

  const playbackProgress = eventLog.length > 0
    ? Math.round(((activeIndex < 0 ? 0 : activeIndex + 1) / eventLog.length) * 100)
    : 0

  return (
    <div className="space-y-6 max-w-7xl">
      {/* Page header */}
      <div className="animate-fade-in flex items-start justify-between flex-wrap gap-3">
        <div>
          <h2 className="font-display text-3xl font-bold qb-text-gradient mb-1">Replay &amp; Highlight Reel</h2>
          <p className="text-sm text-slate-400">Relive the competition — every event, every key moment.</p>
        </div>
        <div className="flex items-center gap-2">
          <PremiumButton variant="secondary" size="sm" icon={Download} onClick={onExport} disabled={eventLog.length === 0}>
            Export
          </PremiumButton>
          <PremiumButton variant="danger" size="sm" icon={Trash2} onClick={onClear} disabled={eventLog.length === 0}>
            Clear Log
          </PremiumButton>
        </div>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {stats.map((s, i) => (
          <div
            key={s.label}
            className="qb-glass rounded-2xl p-4 animate-fade-in relative overflow-hidden"
            style={{ animationDelay: `${i * 60}ms` }}
          >
            <div className="absolute -top-6 -right-6 w-24 h-24 rounded-full blur-3xl opacity-20" style={{ background: s.color }} />
            <div className="relative flex items-center justify-between">
              <div>
                <div className="text-[10px] uppercase tracking-widest text-slate-500 font-semibold mb-1">{s.label}</div>
                <div className="font-display text-3xl font-black" style={{ color: s.color }}>{s.value.toLocaleString()}</div>
              </div>
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                style={{ background: s.bg, border: `1px solid ${s.border}` }}
              >
                <s.icon className="w-5 h-5" style={{ color: s.color }} />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Playback controls */}
      <GlassCard className="p-5 animate-fade-in" style={{ animationDelay: '120ms' }}>
        <div className="flex items-center gap-2.5 mb-4">
          <div className="w-8 h-8 rounded-lg qb-grad-purple flex items-center justify-center shadow-lg shadow-purple-500/25">
            <Play className="w-4 h-4 text-white" />
          </div>
          <div>
            <h3 className="font-display font-bold text-sm text-white">Playback</h3>
            <div className="text-[10px] uppercase tracking-widest text-slate-500">Step through the competition at 1.5s per event</div>
          </div>
          <div className="flex-1" />
          {eventLog.length > 0 && (
            <Badge variant="slate" size="xs">
              {activeIndex < 0 ? 0 : activeIndex + 1} / {eventLog.length}
            </Badge>
          )}
        </div>

        {/* Controls + progress bar */}
        <div className="flex items-center gap-3 flex-wrap">
          {!isPlaying ? (
            <PremiumButton variant="success" icon={Play} onClick={onPlay} disabled={eventLog.length === 0}>
              {activeIndex < 0 || isAtEnd ? 'Play Replay' : 'Resume'}
            </PremiumButton>
          ) : (
            <PremiumButton variant="warning" icon={Pause} onClick={onPause}>
              Pause
            </PremiumButton>
          )}
          <PremiumButton variant="secondary" icon={RotateCcw} onClick={onReset} disabled={activeIndex < 0 && !isPlaying}>
            Reset
          </PremiumButton>
          {durationMs > 0 && (
            <div className="flex items-center gap-1.5 text-xs text-slate-500 ml-2">
              <Clock className="w-3.5 h-3.5" />
              <span>Span: <span className="text-slate-300 font-semibold">{formatDuration(durationMs)}</span></span>
            </div>
          )}
        </div>

        {/* Progress bar */}
        <div className="mt-4">
          <div className="h-1.5 rounded-full bg-white/5 overflow-hidden">
            <div
              className="h-full transition-all duration-500 ease-out"
              style={{
                width: `${playbackProgress}%`,
                background: 'linear-gradient(90deg, var(--qb-purple), var(--qb-blue))',
                boxShadow: '0 0 8px rgba(139, 92, 246, 0.6)',
              }}
            />
          </div>
        </div>
      </GlassCard>

      {/* Highlights reel */}
      <GlassCard className="p-5 animate-fade-in" style={{ animationDelay: '180ms' }}>
        <div className="flex items-center gap-2.5 mb-4">
          <div className="w-8 h-8 rounded-lg qb-grad-amber flex items-center justify-center shadow-lg shadow-amber-500/25">
            <Trophy className="w-4 h-4 text-white" />
          </div>
          <div>
            <h3 className="font-display font-bold text-sm text-white">Highlight Reel</h3>
            <div className="text-[10px] uppercase tracking-widest text-slate-500">Key moments — reveals, big scores, winner, ties</div>
          </div>
          <div className="flex-1" />
          <Badge variant="amber" size="xs" dot pulse={isPlaying}>{highlights.length} moment{highlights.length !== 1 ? 's' : ''}</Badge>
        </div>

        {highlights.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-10 text-slate-500">
            <Star className="w-8 h-8 mb-2 opacity-40" />
            <div className="text-xs">No highlights yet — answer reveals, big score changes, and the winner declaration will appear here.</div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {highlights.map((e, i) => {
              const v = getEventVisual(e)
              const isActive = e.id === activeId
              return (
                <button
                  key={e.id}
                  onClick={() => onSeek(e.id)}
                  className="text-left rounded-2xl p-4 relative overflow-hidden transition-all duration-200 qb-ripple hover:scale-[1.01] animate-fade-in"
                  style={{
                    background: isActive ? 'rgba(59, 130, 246, 0.10)' : 'rgba(245, 158, 11, 0.06)',
                    border: isActive
                      ? '1px solid rgba(59, 130, 246, 0.4)'
                      : '1px solid rgba(245, 158, 11, 0.25)',
                    animationDelay: `${Math.min(i * 40, 400)}ms`,
                  }}
                >
                  <Star className="absolute top-3 right-3 w-4 h-4 text-amber-400/50" />
                  <div className="flex items-start gap-3">
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                      style={{ background: v.bg, border: `1px solid ${v.border}`, boxShadow: '0 0 12px rgba(245, 158, 11, 0.2)' }}
                    >
                      <v.Icon className="w-5 h-5" style={{ color: v.color }} />
                    </div>
                    <div className="flex-1 min-w-0 pr-5">
                      <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                        <Badge variant="amber" size="xs">{v.label}</Badge>
                        <Badge variant="slate" size="xs">R{e.round}</Badge>
                        <span className="text-[10px] font-mono text-slate-500">{formatTime(e.timestamp)}</span>
                      </div>
                      <div className="text-sm text-amber-50 font-medium leading-snug">{e.description}</div>
                    </div>
                  </div>
                </button>
              )
            })}
          </div>
        )}
      </GlassCard>

      {/* Event timeline */}
      <GlassCard className="p-5 animate-fade-in" style={{ animationDelay: '240ms' }}>
        <div className="flex items-center gap-2.5 mb-4">
          <div className="w-8 h-8 rounded-lg qb-grad-blue flex items-center justify-center shadow-lg shadow-blue-500/25">
            <FileText className="w-4 h-4 text-white" />
          </div>
          <div>
            <h3 className="font-display font-bold text-sm text-white">Event Timeline</h3>
            <div className="text-[10px] uppercase tracking-widest text-slate-500">Full chronological log · click any event to seek</div>
          </div>
          <div className="flex-1" />
          <Badge variant="blue" size="xs">{eventLog.length} event{eventLog.length !== 1 ? 's' : ''}</Badge>
        </div>

        {eventLog.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-slate-500">
            <History className="w-10 h-10 mb-3 opacity-40" />
            <div className="text-sm font-medium text-slate-400">No events recorded yet</div>
            <div className="text-xs mt-1">Start the competition — questions, reveals, scores, and winner will show up here in real time.</div>
          </div>
        ) : (
          <div className="max-h-[560px] overflow-y-auto pr-1">
            {eventLog.map((e, i) => (
              <TimelineRow
                key={e.id}
                entry={e}
                isLast={i === eventLog.length - 1}
                isActive={e.id === activeId}
                isPlaying={isPlaying}
                formatTime={formatTime}
                onSeek={onSeek}
                refCb={(el) => { eventRefs.current[e.id] = el }}
              />
            ))}
          </div>
        )}
      </GlassCard>
    </div>
  )
}

/* ============================================================
   TIMELINE ROW — single event in the vertical timeline
   ============================================================ */
function TimelineRow({
  entry,
  isLast,
  isActive,
  isPlaying,
  formatTime,
  onSeek,
  refCb,
}: {
  entry: EventLogEntry
  isLast: boolean
  isActive: boolean
  isPlaying: boolean
  formatTime: (ts: number) => string
  onSeek: (id: string) => void
  refCb: (el: HTMLDivElement | null) => void
}) {
  const v = getEventVisual(entry)
  return (
    <div
      ref={refCb}
      onClick={() => onSeek(entry.id)}
      className="relative flex gap-3 cursor-pointer rounded-xl px-2 py-1 transition-all duration-200 hover:bg-white/5"
      style={{
        background: isActive
          ? 'rgba(59, 130, 246, 0.08)'
          : entry.highlight
            ? 'rgba(245, 158, 11, 0.04)'
            : 'transparent',
        boxShadow: isActive ? 'inset 0 0 0 1px rgba(59, 130, 246, 0.3)' : 'none',
      }}
    >
      {/* Timeline marker column */}
      <div className="relative flex flex-col items-center flex-shrink-0">
        <div
          className="relative w-9 h-9 rounded-full flex items-center justify-center transition-all duration-300"
          style={{
            background: entry.highlight ? 'rgba(245, 158, 11, 0.14)' : v.bg,
            border: `1.5px solid ${entry.highlight ? 'rgba(245, 158, 11, 0.5)' : v.border}`,
            boxShadow: isActive
              ? '0 0 0 3px rgba(59, 130, 246, 0.35)'
              : entry.highlight
                ? '0 0 14px rgba(245, 158, 11, 0.35)'
                : 'none',
          }}
        >
          <v.Icon className="w-4 h-4" style={{ color: entry.highlight ? '#FBBF24' : v.color }} />
          {entry.highlight && (
            <span
              className="absolute -top-1 -right-1 w-4 h-4 rounded-full flex items-center justify-center"
              style={{ background: 'rgba(245, 158, 11, 0.25)', border: '1px solid rgba(245, 158, 11, 0.6)' }}
            >
              <Star className="w-2.5 h-2.5 text-amber-300 fill-amber-400" />
            </span>
          )}
          {isActive && isPlaying && (
            <span
              className="absolute inset-0 rounded-full animate-ping"
              style={{ background: 'rgba(59, 130, 246, 0.25)' }}
            />
          )}
        </div>
        {/* Connector line to next event */}
        {!isLast && (
          <div
            className="w-0.5 flex-1 mt-1 mb-1"
            style={{ background: 'linear-gradient(to bottom, rgba(148, 163, 184, 0.3), rgba(148, 163, 184, 0.08))' }}
          />
        )}
      </div>

      {/* Content */}
      <div className={`flex-1 min-w-0 ${isLast ? 'pb-1' : 'pb-3'} pt-1`}>
        <div className="flex items-center gap-2 mb-1 flex-wrap">
          <span className="text-[10px] font-mono text-slate-500">{formatTime(entry.timestamp)}</span>
          <Badge variant={entry.highlight ? 'amber' : 'slate'} size="xs">R{entry.round}</Badge>
          <Badge variant="slate" size="xs">{v.label}</Badge>
          {entry.highlight && (
            <Badge variant="amber" size="xs" dot>Highlight</Badge>
          )}
          {isActive && (
            <Badge variant="blue" size="xs" dot pulse>Now Playing</Badge>
          )}
        </div>
        <div
          className={`leading-snug ${
            entry.highlight
              ? 'text-sm font-semibold text-amber-50'
              : 'text-sm text-slate-200'
          }`}
        >
          {entry.description}
        </div>
      </div>
    </div>
  )
}

/* ============================================================
   EVENT VISUAL — icon / color / label per event type
   ============================================================ */
type EventVisual = {
  Icon: React.ComponentType<{ className?: string; style?: React.CSSProperties }>
  color: string
  bg: string
  border: string
  label: string
}

function getEventVisual(entry: EventLogEntry): EventVisual {
  const delta = (entry.data?.delta as number | undefined) ?? 0
  const positive = delta >= 0

  const fallback: EventVisual = {
    Icon: Zap,
    color: '#94A3B8',
    bg: 'rgba(148, 163, 184, 0.12)',
    border: 'rgba(148, 163, 184, 0.3)',
    label: entry.type.replace(/_/g, ' ').toLowerCase(),
  }

  const map: Record<string, EventVisual> = {
    SHOW_QUESTION: {
      Icon: Eye, color: '#60A5FA',
      bg: 'rgba(59, 130, 246, 0.12)', border: 'rgba(59, 130, 246, 0.3)',
      label: 'Question',
    },
    REVEAL_ANSWER: {
      Icon: CheckCircle2, color: '#34D399',
      bg: 'rgba(16, 185, 129, 0.12)', border: 'rgba(16, 185, 129, 0.3)',
      label: 'Reveal',
    },
    ADJUST_SCORE: positive
      ? {
          Icon: TrendingUp, color: '#34D399',
          bg: 'rgba(16, 185, 129, 0.12)', border: 'rgba(16, 185, 129, 0.3)',
          label: '+ Score',
        }
      : {
          Icon: TrendingDown, color: '#F87171',
          bg: 'rgba(239, 68, 68, 0.12)', border: 'rgba(239, 68, 68, 0.3)',
          label: '− Score',
        },
    UNDO_LAST_SCORE: {
      Icon: Undo2, color: '#A78BFA',
      bg: 'rgba(139, 92, 246, 0.12)', border: 'rgba(139, 92, 246, 0.3)',
      label: 'Undo',
    },
    DECLARE_WINNER: {
      Icon: Crown, color: '#FBBF24',
      bg: 'rgba(245, 158, 11, 0.12)', border: 'rgba(245, 158, 11, 0.3)',
      label: 'Winner',
    },
    RESET_COMPETITION: {
      Icon: RotateCcw, color: '#94A3B8',
      bg: 'rgba(148, 163, 184, 0.12)', border: 'rgba(148, 163, 184, 0.3)',
      label: 'Reset',
    },
  }

  return map[entry.type] ?? fallback
}
