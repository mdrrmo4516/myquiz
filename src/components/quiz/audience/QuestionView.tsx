'use client'

import { Mic, Lightbulb, Radio } from 'lucide-react'
import { OPTION_LETTERS } from '@/lib/types'
import type { CompetitionState } from '@/lib/types'
import { fontSizeClasses, CountdownTimer } from './shared'

/* ============================================================
   QUESTION VIEW — redesigned to match reference image
   Layout: question card on top, 2×2 answer grid below with
   the circular timer positioned in the CENTER of the grid
   (between the 4 options, like a 5th center cell).
   ============================================================ */
export function QuestionView({
  state, cardRef, pct, remaining,
}: {
  state: CompetitionState
  cardRef: React.RefObject<HTMLDivElement | null>
  pct: number
  remaining: number
}) {
  const q = state.currentQuestion!
  const fsc = fontSizeClasses(state.settings?.audienceFontSize)
  const stg = state.settings
  const hideCategory = stg?.hideCategoryBadge === true
  const hidePoints = stg?.hidePointsBadge === true
  const cardOpacity = (stg?.questionCardOpacity ?? 100) / 100
  const ringWidth = stg?.timerRingWidth || 5
  const showGlow = stg?.enableGlowEffects !== false

  /* ════════════════════════════════════════════════════════════
     ORAL QUESTION (Final Round)
     No multiple choice. Just the question + a microphone indicator.
     After the host reveals the answer, show the answerText and the
     explanation (if any).
     ════════════════════════════════════════════════════════════ */
  if (q.questionType === 'oral') {
    return (
      <div
        ref={cardRef}
        className="w-full md:w-[80vw] rounded-2xl md:rounded-3xl px-8 py-7 md:px-12 md:py-10 text-center animate-card-reveal relative overflow-hidden ad-glass"
        style={{
          background: 'var(--ad-card-bg)',
          border: '1px solid var(--ad-card-border)',
        }}
      >
        {/* Glow accent */}
        <div
          className="absolute -top-16 -right-16 w-48 h-48 rounded-full blur-3xl opacity-20"
          style={{ background: q.categoryColor }}
        />
        <div className="relative flex flex-col items-center gap-3 md:gap-5">
          {/* Category + points badges */}
          <div className="flex items-center gap-2 flex-wrap justify-center">
            <div
              className="inline-block px-3 py-1 rounded-full text-[10px] md:text-xs font-bold uppercase tracking-widest"
              style={{
                background: `${q.categoryColor}18`,
                color: q.categoryColor,
                border: `1px solid ${q.categoryColor}50`,
              }}
            >
              {q.categoryName}
            </div>
            <span
              className="px-4 py-1.5 rounded-lg text-xs md:text-sm font-bold uppercase tracking-widest"
              style={{
                background: 'var(--ad-badge-bg)',
                color: 'var(--ad-badge-text)',
                border: '1px solid var(--ad-badge-border)',
              }}
            >
              {q.points} points
            </span>
          </div>

          {/* Oral Round indicator */}
          <div
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm md:text-base font-bold uppercase tracking-widest"
            style={{
              background: 'rgba(245, 158, 11, 0.12)',
              color: '#F59E0B',
              border: '1px solid rgba(245, 158, 11, 0.4)',
            }}
          >
            <Mic className="w-4 h-4 md:w-5 md:h-5" />
            Oral Round
          </div>

          {/* Question text */}
          <div
            className={`${fsc.question} font-bold leading-tight`}
            style={{ color: 'var(--ad-question-text)' }}
          >
            {q.text}
          </div>

          {/* Tagalog translation (optional) */}
          {q.tagalog && (
            <div
              className={`${fsc.tagalog} italic leading-tight`}
              style={{ color: 'var(--ad-tagalog-text)' }}
            >
              {q.tagalog}
            </div>
          )}

          {/* After reveal: correct answer + explanation */}
          {state.answerRevealed && (
            <div className="w-full mt-3 md:mt-4 flex flex-col items-stretch gap-3 md:gap-4 animate-fade-in">
              {q.answerText && (
                <div
                  className="w-full rounded-2xl p-4 md:p-5 text-left"
                  style={{
                    background: 'var(--ad-correct-bg)',
                    border: '1px solid var(--ad-correct-border)',
                  }}
                >
                  <div
                    className="text-xs md:text-sm font-bold uppercase tracking-widest mb-1.5"
                    style={{ color: 'var(--ad-correct-text)' }}
                  >
                    ✓ Correct Answer
                  </div>
                  <div
                    className="text-base md:text-xl font-bold leading-tight"
                    style={{ color: 'var(--ad-question-text)' }}
                  >
                    {q.answerText}
                  </div>
                </div>
              )}
              {q.explanation && (
                <div
                  className="w-full rounded-2xl p-4 md:p-5 text-left"
                  style={{
                    background: 'rgba(245, 158, 11, 0.08)',
                    border: '1px solid rgba(245, 158, 11, 0.25)',
                  }}
                >
                  <div
                    className="text-xs md:text-sm font-bold uppercase tracking-widest mb-1.5 flex items-center gap-1.5"
                    style={{ color: '#F59E0B' }}
                  >
                    <Lightbulb className="w-4 h-4" />
                    Explanation
                  </div>
                  <div
                    className="text-sm md:text-base italic leading-relaxed"
                    style={{ color: 'var(--ad-tagalog-text)' }}
                  >
                    {q.explanation}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    )
  }

  /* ════════════════════════════════════════════════════════════
     NORMAL TEXT/IMAGE QUESTION
     Question card on top, 2×2 answer grid with center timer, and
     (after reveal) the explanation card below the grid.
     ════════════════════════════════════════════════════════════ */
  return (
    <div className="w-full md:w-[80vw] flex flex-col items-center gap-5 md:gap-6">
      {/* ── Question card (top, wide) ── */}
      <div
        ref={cardRef}
        className={`rounded-2xl md:rounded-3xl px-8 py-7 md:px-12 md:py-10 w-full text-center animate-card-reveal relative overflow-hidden ad-glass ${showGlow ? '' : 'no-glow'}`}
        style={{
          background: 'var(--ad-card-bg)',
          border: '1px solid var(--ad-card-border)',
          opacity: cardOpacity,
        }}
      >
        {/* Glow accent (hidden when glow effects disabled) */}
        {showGlow && (
          <div
            className="absolute -top-16 -right-16 w-48 h-48 rounded-full blur-3xl opacity-20"
            style={{ background: q.categoryColor }}
          />
        )}
        <div className="relative">
          {/* Category badge (hidden if configured) */}
          {!hideCategory && (
            <div
              className="inline-block px-4 py-1.5 rounded-full text-xs md:text-sm font-bold uppercase tracking-widest mb-4 md:mb-5"
              style={{
                background: `${q.categoryColor}18`,
                color: q.categoryColor,
                border: `1px solid ${q.categoryColor}50`,
              }}
            >
              {q.categoryName}
            </div>
          )}
          {/* Image (image identification questions) — shown inside the
              question card so contestants can see it together with the
              question text and the 2×2 answer grid below. */}
          {q.questionType === 'image' && q.imageUrl && (
            <div className="flex justify-center mb-4 md:mb-5">
              <div className="bg-white rounded-2xl p-3 shadow-xl inline-flex">
                <img
                  src={q.imageUrl}
                  alt="Identify this image"
                  className="max-h-[35vh] w-auto max-w-full object-contain rounded-lg"
                />
              </div>
            </div>
          )}
          {/* English question text + Tagalog translation.
              For image-identification questions these are hidden on the
              audience display (shown only on the Host panel) so contestants
              focus on identifying the image. A short caption replaces them. */}
          {q.questionType === 'image' ? (
            <div
              className="text-lg md:text-2xl font-bold leading-tight mb-3 md:mb-4"
              style={{ color: 'var(--ad-question-text)' }}
            >
              Identify the image…
            </div>
          ) : (
            <>
              <div
                className={`${fsc.question} font-bold leading-tight mb-2 md:mb-3`}
                style={{ color: 'var(--ad-question-text)' }}
              >
                {q.text}
              </div>
              {q.tagalog && (
                <div
                  className={`${fsc.tagalog} italic leading-tight mb-3 md:mb-4`}
                  style={{ color: 'var(--ad-tagalog-text)' }}
                >
                  {q.tagalog}
                </div>
              )}
            </>
          )}
          {/* Points badge (hidden if configured) */}
          {!hidePoints && (
            <div className="inline-flex items-center gap-2">
            <span
              className="px-4 py-1.5 rounded-lg text-xs md:text-sm font-bold uppercase tracking-widest"
              style={{
                background: 'var(--ad-badge-bg)',
                color: 'var(--ad-badge-text)',
                border: '1px solid var(--ad-badge-border)',
              }}
            >
              {q.points} points
            </span>
            </div>
          )}
        </div>
      </div>

      {/* ── Answer grid + center timer ──
          Uses a 3-column grid: [A] [timer] [B] / [C] [timer] [D]
          The timer spans the middle column and both rows. */}
      <div
        className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] md:grid-rows-2 gap-4 md:gap-5 w-full items-stretch justify-items-center"
      >
        {q.options.map((opt, i) => {
          const isCorrect = state.answerRevealed && i === q.correctAnswer
          // Layout: A(0)=top-left, B(1)=top-right, C(2)=bottom-left, D(3)=bottom-right
          const gridPos = i === 0
            ? 'md:col-start-1 md:row-start-1'
            : i === 1
            ? 'md:col-start-3 md:row-start-1'
            : i === 2
            ? 'md:col-start-1 md:row-start-2'
            : 'md:col-start-3 md:row-start-2'
          return (
            <div
              key={i}
              className={`flex items-center gap-4 md:gap-5 px-5 py-5 md:px-7 md:py-6 rounded-xl md:rounded-2xl border-2 transition-all duration-300 animate-option-slide ad-glass w-full ${gridPos}`}
              style={{
                borderColor: isCorrect ? 'var(--ad-correct-border)' : 'var(--ad-card-border)',
                background: isCorrect ? 'var(--ad-correct-bg)' : 'var(--ad-card-bg)',
                animationDelay: `${i * 0.1}s`,
              }}
            >
              <div
                className="w-14 h-14 md:w-16 md:h-16 rounded-xl md:rounded-2xl flex items-center justify-center font-display font-black text-2xl md:text-3xl flex-shrink-0"
                style={{
                  background: isCorrect ? 'rgba(16, 185, 129, 0.2)' : 'rgba(148, 163, 184, 0.08)',
                  border: `1px solid ${isCorrect ? 'rgba(16, 185, 129, 0.4)' : 'rgba(148, 163, 184, 0.2)'}`,
                  color: isCorrect ? 'var(--ad-correct-text)' : '#94A3B8',
                }}
              >
                {OPTION_LETTERS[i]}
              </div>
              <span
                className="font-semibold text-xl md:text-2xl lg:text-3xl"
                style={{ color: 'var(--ad-contestant-name)' }}
              >
                {opt.text}
              </span>
            </div>
          )
        })}

        {/* ── Premium center timer (spans middle column, both rows) ── */}
        <div
          className="md:col-start-2 md:row-start-1 md:row-span-2 flex items-center justify-center my-2 md:my-0"
        >
          <CountdownTimer
            pct={pct}
            remaining={remaining}
            timerRunning={state.timerRunning}
            ringWidth={ringWidth}
            size="lg"
          />
        </div>
      </div>

      {/* ── Explanation (after answer reveal, applies to all question types) ── */}
      {state.answerRevealed && q.explanation && (
        <div
          className="w-full max-w-3xl rounded-2xl p-4 md:p-5 text-left animate-fade-in ad-glass"
          style={{
            background: 'rgba(245, 158, 11, 0.08)',
            border: '1px solid rgba(245, 158, 11, 0.25)',
          }}
        >
          <div
            className="text-xs md:text-sm font-bold uppercase tracking-widest mb-1.5 flex items-center gap-1.5"
            style={{ color: '#F59E0B' }}
          >
            <Lightbulb className="w-4 h-4" />
            Explanation
          </div>
          <div
            className="text-sm md:text-base italic leading-relaxed"
            style={{ color: 'var(--ad-tagalog-text)' }}
          >
            {q.explanation}
          </div>
        </div>
      )}

      {/* Buzzed contestant indicator */}
      {state.buzzedParticipantId && (() => {
        const p = state.participants.find(x => x.id === state.buzzedParticipantId)
        if (!p) return null
        return (
          <div
            className="px-5 py-2.5 rounded-2xl border-2 font-bold text-base md:text-lg animate-pulse-border ad-glass"
            style={{
              borderColor: p.color,
              color: p.color,
              boxShadow: `0 0 40px ${p.color}40`,
            }}
          >
            <Radio className="w-4 h-4 inline mr-2" />
            {p.name} is answering…
          </div>
        )
      })()}
    </div>
  )
}
