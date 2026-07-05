'use client'

import {
  Eye, CheckCircle2,
  Image as ImageIcon, Mic, Lightbulb,
} from 'lucide-react'
import { OPTION_LETTERS } from '@/lib/types'
import type { Question } from '@/lib/types'
import { Badge } from '../shared'

/* ============================================================
   EMPTY ACTIVE — placeholder shown when no question is selected
   ============================================================ */
export function EmptyActive() {
  return (
    <div className="flex-1 flex flex-col items-center justify-center text-center py-20 animate-fade-in">
      <div className="w-20 h-20 rounded-3xl qb-glass flex items-center justify-center mb-5">
        <Eye className="w-10 h-10 text-slate-600" />
      </div>
      <p className="text-lg font-bold text-white mb-1.5">Select a question from the bank</p>
      <p className="text-sm text-slate-400 max-w-sm">
        Click any question to preview it here. Then use "Show Question" to broadcast it to the Audience Screen.
      </p>
    </div>
  )
}

/* ============================================================
   ACTIVE QUESTION — preview of the selected question with image /
   oral handling and answer reveal state.
   ============================================================ */
export function ActiveQuestion({ q, answerRevealed }: { q: Question; answerRevealed: boolean }) {
  const isOral = q.questionType === 'oral'
  const isImage = q.questionType === 'image'

  return (
    <div className="qb-glass rounded-2xl p-5 animate-card-reveal relative overflow-hidden">
      {/* Glow accent */}
      <div
        className="absolute -top-16 -right-16 w-48 h-48 rounded-full blur-3xl opacity-20"
        style={{ background: q.categoryColor }}
      />
      <div className="relative">
        <div className="flex items-center gap-3 mb-5 flex-wrap">
          <span
            className="px-3 py-1.5 rounded-lg text-xs font-bold uppercase tracking-widest"
            style={{
              background: `${q.categoryColor}15`,
              color: q.categoryColor,
              border: `1px solid ${q.categoryColor}40`,
            }}
          >
            {q.categoryName}
          </span>
          <Badge variant="amber" size="sm">{q.points} points</Badge>
          {isImage && (
            <Badge variant="cyan" size="sm">
              <ImageIcon className="w-3 h-3" /> Image ID
            </Badge>
          )}
          {isOral && (
            <Badge variant="purple" size="sm">
              <Mic className="w-3 h-3" /> Oral
            </Badge>
          )}
        </div>
        <h2 className="text-lg md:text-xl font-bold mb-1.5 text-white leading-snug">{q.text}</h2>
        {q.tagalog && (
          <div className="text-sm md:text-base italic text-slate-400 mb-4 mt-1">
            <span className="font-semibold not-italic">Tagalog:</span> {q.tagalog}
          </div>
        )}

        {/* Image preview for image identification questions */}
        {isImage && q.imageUrl && (
          <div className="mb-4 flex justify-center">
            <img
              src={q.imageUrl}
              alt="Question"
              className="rounded-xl max-h-44 object-contain"
              style={{ border: '1px solid rgba(148, 163, 184, 0.15)' }}
              onError={(e) => {
                (e.target as HTMLImageElement).style.display = 'none'
              }}
            />
          </div>
        )}

        {isOral ? (
          <div className="space-y-3">
            {/* Oral question — show correct answer text after reveal */}
            <div
              className="p-4 rounded-xl"
              style={{
                background: answerRevealed ? 'rgba(16, 185, 129, 0.08)' : 'rgba(139, 92, 246, 0.06)',
                border: `1px solid ${answerRevealed ? 'rgba(16, 185, 129, 0.3)' : 'rgba(139, 92, 246, 0.25)'}`,
              }}
            >
              <div className="flex items-center gap-2 mb-1.5">
                <Mic className="w-4 h-4 text-purple-300 flex-shrink-0" />
                <span className="text-xs font-bold uppercase tracking-widest text-purple-300">
                  {answerRevealed ? 'Correct Answer:' : '🎤 Oral Question — awaiting reveal'}
                </span>
              </div>
              {answerRevealed ? (
                <div className="text-base font-bold text-emerald-300">
                  {q.answerText || <span className="italic text-slate-500 font-normal">No answer text provided</span>}
                </div>
              ) : (
                <div className="text-sm text-slate-400">
                  The correct answer will be shown here once revealed.
                </div>
              )}
            </div>

            {/* Explanation after reveal */}
            {answerRevealed && q.explanation && (
              <div
                className="p-3.5 rounded-xl flex items-start gap-2.5 animate-fade-in"
                style={{
                  background: 'rgba(245, 158, 11, 0.06)',
                  border: '1px solid rgba(245, 158, 11, 0.2)',
                }}
              >
                <Lightbulb className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs text-amber-300 font-bold uppercase tracking-widest mb-0.5">Explanation:</div>
                  <div className="text-sm text-amber-100/90">{q.explanation}</div>
                </div>
              </div>
            )}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 mb-4">
              {q.options.map((opt, i) => {
                const isCorrect = i === q.correctAnswer
                const revealed = answerRevealed && isCorrect
                return (
                  <div
                    key={i}
                    className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg border text-sm font-medium transition-all duration-300"
                    style={{
                      borderColor: revealed ? '#10B981' : 'rgba(148, 163, 184, 0.12)',
                      background: revealed ? 'rgba(16, 185, 129, 0.08)' : 'rgba(15, 23, 42, 0.5)',
                      boxShadow: revealed ? '0 0 24px rgba(16, 185, 129, 0.2)' : 'none',
                    }}
                  >
                    <span
                      className="w-8 h-8 rounded-lg flex items-center justify-center font-display font-bold text-xs"
                      style={{
                        background: revealed ? 'rgba(16, 185, 129, 0.15)' : 'rgba(148, 163, 184, 0.08)',
                        color: revealed ? '#34D399' : '#94A3B8',
                        border: `1px solid ${revealed ? 'rgba(16, 185, 129, 0.3)' : 'rgba(148, 163, 184, 0.15)'}`,
                      }}
                    >
                      {OPTION_LETTERS[i]}
                    </span>
                    <span className="flex-1 text-slate-100">{opt.text}</span>
                    {isCorrect && answerRevealed && <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
                  </div>
                )
              })}
            </div>
            <div
              className="p-4 rounded-xl"
              style={{
                background: 'rgba(16, 185, 129, 0.06)',
                border: '1px solid rgba(16, 185, 129, 0.2)',
              }}
            >
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                <span className="text-xs text-emerald-300 font-bold uppercase tracking-widest">Correct Answer:</span>
                <span className="text-sm font-bold text-emerald-300">
                  {OPTION_LETTERS[q.correctAnswer]}: {q.options[q.correctAnswer]?.text}
                </span>
              </div>
            </div>

            {/* Explanation after reveal */}
            {answerRevealed && q.explanation && (
              <div
                className="mt-3 p-3.5 rounded-xl flex items-start gap-2.5 animate-fade-in"
                style={{
                  background: 'rgba(245, 158, 11, 0.06)',
                  border: '1px solid rgba(245, 158, 11, 0.2)',
                }}
              >
                <Lightbulb className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs text-amber-300 font-bold uppercase tracking-widest mb-0.5">Explanation:</div>
                  <div className="text-sm text-amber-100/90">{q.explanation}</div>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
