'use client'

import { useMemo, useState, useEffect } from 'react'
import {
  Eye, Play, Pause, Square, CheckCircle2, Eraser,
  Trophy, Crown, Clock, Tv, Radio,
} from 'lucide-react'
import { useQuizState } from '@/lib/use-quiz-state'
import { makeEmit } from '@/lib/emit-compat'
import { sound, useTimerBeeps } from '@/lib/sound'
import type { Question } from '@/lib/types'
import { PremiumButton, Badge, ToggleSwitch } from './shared'
import { ROUNDS } from './host/shared'
import { Header } from './host/Header'
import { ActiveQuestion, EmptyActive } from './host/ActiveQuestion'
import { QuestionBank } from './host/QuestionBank'
import { SchoolStandings } from './host/SchoolStandings'

export function HostPanel({ onExit }: { onExit: () => void }) {
  const { state, connected, reconnecting, lastConnected, emit: rawEmit } = useQuizState()
  const emit = makeEmit(rawEmit)
  const [search, setSearch] = useState('')
  // Default timer from settings, falls back to 30s
  const [timerDur, setTimerDur] = useState(() => state.settings?.defaultTimeLimit || 30)
  const [selectedQuestion, setSelectedQuestion] = useState<Question | null>(null)

  // Detect a tie for 1st place (2+ schools sharing the top score > 0).
  // When a tie exists, the clincher round becomes available even if the
  // admin disabled it, so the host can always break a tie.
  const schoolScores = useMemo(() => {
    const map: Record<string, number> = {}
    state.participants.forEach(p => {
      const key = p.team || p.school || p.name
      map[key] = p.score
    })
    const scores = Object.values(map).sort((a, b) => b - a)
    return scores
  }, [state.participants])
  const hasTie = schoolScores.length >= 2 && schoolScores[0] > 0 && schoolScores[0] === schoolScores[1]
  const clincherAvailable = !!state.settings?.clincherEnabled || hasTie

  // The active round is driven by state.round (synced across all panels).
  // Default is 0 (no round selected) — the host must pick a round from
  // the dropdown before questions or controls appear.
  const maxRound = clincherAvailable ? 5 : 4
  const activeRound = state.round >= 1 && state.round <= maxRound ? state.round : 0
  const currentRoundDef = activeRound >= 1 ? ROUNDS[activeRound - 1] : null

  // When a question is selected, auto-set the timer based on the current
  // round + question type. Uses per-round/per-type durations from App Settings,
  // falling back to legacy difficulty-based presets, then defaultTimeLimit.
  const getTimerForQuestion = (q: Question | null): number => {
    if (!q) return state.settings?.defaultTimeLimit || 30
    const s = state.settings
    const round = activeRound || state.round
    // Per-round + per-type resolution
    if (round === 1) return q.questionType === 'image' ? (s?.timerRound1Image ?? 25) : (s?.timerRound1Text ?? 20)
    if (round === 2) return q.questionType === 'image' ? (s?.timerRound2Image ?? 35) : (s?.timerRound2Text ?? 30)
    if (round === 3) return s?.timerRound3Text ?? 45
    if (round === 4) return s?.timerRound4Oral ?? 60
    if (round === 5) return s?.timerClincher ?? 30
    // Legacy fallback
    if (q.questionType === 'image') return s?.timerEasy || 30
    if (q.difficulty === 'easy') return s?.timerEasy || 30
    if (q.difficulty === 'average') return s?.timerAverage || 45
    if (q.difficulty === 'difficult') return s?.timerDifficult || 60
    return s?.defaultTimeLimit || 30
  }

  // ── Filter questions by the active round ──
  // If no round is selected (activeRound = 0), show no questions.
  const filteredQuestions = useMemo(() => {
    if (!currentRoundDef) return []
    let qs = state.questions.filter(q =>
      q.points >= currentRoundDef.pointRange[0] && q.points <= currentRoundDef.pointRange[1]
    )
    if (search.trim()) {
      const s = search.trim().toLowerCase()
      qs = qs.filter(q => q.text.toLowerCase().includes(s))
    }
    return qs
  }, [state.questions, currentRoundDef, search])

  const liveQ = state.currentQuestion
  const isSelectedLive = !!liveQ && !!selectedQuestion && liveQ.id === selectedQuestion.id

  // Round progress: count asked vs remaining in the current round
  const roundQuestions = currentRoundDef
    ? state.questions.filter(q =>
        q.points >= currentRoundDef.pointRange[0] && q.points <= currentRoundDef.pointRange[1]
      )
    : []
  const askedCount = roundQuestions.filter(q => q.used).length
  const remainingCount = roundQuestions.length - askedCount

  // FEATURE 2 — Play countdown beeps on the host's laptop so they can hear them too
  const enableSound = state.settings?.enableSoundEffects ?? true
  useTimerBeeps(state.timerRemaining, state.timerRunning, enableSound)

  // Sync settings (custom sounds + volumes) to the sound engine
  useEffect(() => {
    sound.setMasterEnabled(enableSound)
    sound.setSettings(state.settings || {})
  }, [enableSound, state.settings])

  return (
    <div className="h-screen flex flex-col relative">
      {/* Ambient mesh */}
      <div className="absolute inset-0 qb-mesh-bg opacity-50 pointer-events-none" />

      <Header
        connected={connected}
        reconnecting={reconnecting}
        lastConnected={lastConnected}
        round={state.round}
        timerDur={timerDur}
        onTimerDur={setTimerDur}
        onExit={onExit}
      />

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-[320px_1fr_340px] overflow-hidden relative z-10">
        {/* Left: question bank */}
        <QuestionBank
          questions={state.questions}
          activeRound={activeRound}
          clincherAvailable={clincherAvailable}
          hasTie={hasTie}
          currentRoundDef={currentRoundDef}
          search={search}
          setSearch={setSearch}
          selectedQuestion={selectedQuestion}
          setSelectedQuestion={setSelectedQuestion}
          setTimerDur={setTimerDur}
          getTimerForQuestion={getTimerForQuestion}
          liveQ={liveQ}
          filteredQuestions={filteredQuestions}
          askedCount={askedCount}
          remainingCount={remainingCount}
          roundQuestions={roundQuestions}
          emit={emit}
        />

        {/* Center: active question / controls */}
        <main className="overflow-y-auto p-6 flex flex-col gap-5">
          {!selectedQuestion ? (
            <EmptyActive />
          ) : (
            <>
              {/* Preview vs Live status banner */}
              <div
                className="flex items-center gap-2.5 px-4 py-3 rounded-xl text-xs font-semibold animate-fade-in"
                style={{
                  background: isSelectedLive ? 'rgba(16, 185, 129, 0.1)' : 'rgba(59, 130, 246, 0.08)',
                  border: `1px solid ${isSelectedLive ? 'rgba(16, 185, 129, 0.3)' : 'rgba(59, 130, 246, 0.3)'}`,
                  color: isSelectedLive ? '#34D399' : '#60A5FA',
                }}
              >
                {isSelectedLive ? (
                  <>
                    <Radio className="w-4 h-4 animate-pulse" />
                    <span className="uppercase tracking-wider">Live on Audience Display</span>
                  </>
                ) : (
                  <>
                    <Eye className="w-4 h-4" />
                    <span>Preview only — click "Show Question" to broadcast to the Audience Screen</span>
                  </>
                )}
              </div>

              <ActiveQuestion q={selectedQuestion} answerRevealed={state.answerRevealed} />

              {/* Controls */}
              <div className="flex flex-wrap gap-2.5">
                <PremiumButton
                  variant={isSelectedLive ? 'secondary' : 'primary'}
                  icon={Eye}
                  onClick={() => { sound.whoosh(); emit.showQuestion(selectedQuestion) }}
                >
                  {isSelectedLive ? 'Re-show Question' : 'Show Question'}
                </PremiumButton>
                <PremiumButton variant="cyan" icon={Play} onClick={() => { sound.tick(); emit.startTimer(timerDur) }}>
                  Start Timer
                </PremiumButton>
                <PremiumButton variant="secondary" icon={Pause} onClick={() => emit.pauseTimer()}>Pause</PremiumButton>
                <PremiumButton variant="secondary" icon={Square} onClick={() => emit.stopTimer()}>Stop</PremiumButton>
                <PremiumButton variant="success" icon={CheckCircle2} onClick={() => emit.revealAnswer()}>
                  Reveal Answer
                </PremiumButton>
                <PremiumButton variant="ghost" icon={Eraser} onClick={() => emit.clearDisplay()}>Clear</PremiumButton>
              </div>

              {/* Timer status */}
              <div className="flex items-center gap-3 px-5 py-4 rounded-2xl qb-glass">
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center"
                  style={{
                    background: state.timerRunning ? 'rgba(59, 130, 246, 0.15)' : 'rgba(148, 163, 184, 0.08)',
                    border: `1px solid ${state.timerRunning ? 'rgba(59, 130, 246, 0.3)' : 'rgba(148, 163, 184, 0.15)'}`,
                  }}
                >
                  <Clock className="w-5 h-5" style={{ color: state.timerRunning ? '#60A5FA' : '#64748B' }} />
                </div>
                <div>
                  <div className="text-[10px] uppercase tracking-widest text-slate-500 font-semibold">Timer</div>
                  <div className="flex items-baseline gap-2">
                    <span
                      className="font-display font-black text-2xl"
                      style={{ color: state.timerRunning ? '#60A5FA' : 'var(--qb-muted)' }}
                    >
                      {state.timerRemaining}s
                    </span>
                    <span className="text-xs text-slate-500">/ {state.timerDuration}s</span>
                  </div>
                </div>
                <div className="flex-1" />
                {state.timerRunning ? (
                  <Badge variant="blue" dot pulse>Running</Badge>
                ) : state.timerRemaining > 0 ? (
                  <Badge variant="amber">Paused</Badge>
                ) : (
                  <Badge variant="slate">Idle</Badge>
                )}
              </div>

              {/* Quick round/scoreboard actions */}
              <div className="flex flex-wrap items-center gap-2.5 pt-4 border-t qb-border-default">
                <ToggleSwitch
                  checked={state.displayMode === 'scoreboard'}
                  onChange={(v) => {
                    if (v) emit.showScoreboard()
                    else emit.showIdle()
                  }}
                  label="Scoreboard"
                  icon={Trophy}
                  activeColor="amber"
                />
                <ToggleSwitch
                  checked={state.displayMode === 'winner'}
                  onChange={(v) => {
                    if (v) {
                      const winner = [...state.participants].sort((a, b) => b.score - a.score)[0]
                      if (winner) emit.declareWinner(winner)
                    } else {
                      emit.showIdle()
                    }
                  }}
                  label="Declare Winner"
                  icon={Crown}
                  activeColor="purple"
                />
                <PremiumButton variant="ghost" icon={Tv} onClick={() => emit.showIdle()}>Back to Idle</PremiumButton>
              </div>
            </>
          )}
        </main>

        {/* Right: school standings */}
        <SchoolStandings
          participants={state.participants}
          displayMode={state.displayMode}
          emit={emit}
        />
      </div>
    </div>
  )
}
