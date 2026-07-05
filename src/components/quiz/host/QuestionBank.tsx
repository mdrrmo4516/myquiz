'use client'

import {
  Layers, Search, CheckCircle2, Radio, ChevronDown,
} from 'lucide-react'
import { sound } from '@/lib/sound'
import type { Question } from '@/lib/types'
import type { Emit } from '@/lib/emit-compat'
import { Badge } from '../shared'
import type { RoundDef } from './shared'
import { RoundSelector } from './RoundSelector'

/* ============================================================
   QUESTION BANK — left column.
   Contains the round selector (dropdown), current round header,
   progress bar, search box, and the round-filtered question list.
   When no round is selected, shows a placeholder message.
   ============================================================ */
export function QuestionBank({
  questions,
  activeRound,
  clincherAvailable,
  hasTie,
  currentRoundDef,
  search,
  setSearch,
  selectedQuestion,
  setSelectedQuestion,
  setTimerDur,
  getTimerForQuestion,
  liveQ,
  filteredQuestions,
  askedCount,
  remainingCount,
  roundQuestions,
  emit,
}: {
  questions: Question[]
  activeRound: number
  clincherAvailable: boolean
  hasTie: boolean
  currentRoundDef: RoundDef | null
  search: string
  setSearch: (s: string) => void
  selectedQuestion: Question | null
  setSelectedQuestion: (q: Question) => void
  setTimerDur: (n: number) => void
  getTimerForQuestion: (q: Question) => number
  liveQ: Question | null
  filteredQuestions: Question[]
  askedCount: number
  remainingCount: number
  roundQuestions: Question[]
  emit: Emit
}) {
  return (
    <aside className="qb-glass-strong border-r qb-border-default overflow-y-auto p-5 space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Layers className="w-4 h-4 text-blue-400" />
          <span className="font-display font-bold text-sm text-white">Question Bank</span>
        </div>
        <Badge variant="blue" size="xs">{currentRoundDef ? filteredQuestions.length : 0}</Badge>
      </div>

      {/* Round selector dropdown */}
      <RoundSelector
        activeRound={activeRound}
        clincherAvailable={clincherAvailable}
        hasTie={hasTie}
        questions={questions}
        emit={emit}
      />

      {/* No round selected placeholder */}
      {!currentRoundDef ? (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <ChevronDown className="w-8 h-8 mb-3 text-slate-600" />
          <div className="text-sm text-slate-500 font-semibold mb-1">No round selected</div>
          <div className="text-xs text-slate-600">Select a round from the dropdown above to view questions.</div>
        </div>
      ) : (
        <>
          {/* Current round header */}
          <div
            className="px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-2"
            style={{
              background: `${currentRoundDef.color}10`,
              border: `1px solid ${currentRoundDef.color}30`,
              color: currentRoundDef.color,
            }}
          >
            <span className="w-2 h-2 rounded-full" style={{ background: currentRoundDef.color }} />
            {currentRoundDef.name} — {currentRoundDef.subtitle}
            <span className="ml-auto text-slate-500">{currentRoundDef.pointRange[0]}{currentRoundDef.pointRange[0] !== currentRoundDef.pointRange[1] ? `-${currentRoundDef.pointRange[1]}` : ''} pts</span>
          </div>

          {/* Round progress bar */}
          <div className="flex items-center gap-2 text-[10px] text-slate-500">
            <span className="text-emerald-400 font-semibold">{askedCount} asked</span>
            <div className="flex-1 h-1.5 rounded-full bg-slate-700/50 overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${roundQuestions.length > 0 ? (askedCount / roundQuestions.length) * 100 : 0}%`,
                  background: currentRoundDef.color,
                }}
              />
            </div>
            <span className="text-slate-400 font-semibold">{remainingCount} left</span>
          </div>

          {/* Search */}
          <div className="relative group">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 transition-colors group-focus-within:text-blue-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search questions…"
              className="w-full pl-10 pr-3 py-2.5 rounded-xl qb-bg-card border qb-border-default text-sm text-white placeholder:text-slate-500 transition-all duration-200 focus:border-blue-400/50 focus:ring-2 focus:ring-blue-500/20 focus:outline-none"
            />
          </div>

          {/* List */}
          <div className="space-y-2">
            {filteredQuestions.map((q, i) => {
              const isSelected = selectedQuestion?.id === q.id
              const isLive = liveQ?.id === q.id
              const isUsed = q.used
              return (
                <button
                  key={q.id}
                  onClick={() => { sound.click(); setSelectedQuestion(q); setTimerDur(getTimerForQuestion(q)) }}
                  className={`w-full text-left p-3.5 rounded-xl transition-all duration-200 animate-fade-in ${isUsed && !isLive ? 'opacity-50' : ''} group`}
                  style={{
                    animationDelay: `${i * 30}ms`,
                    border: `1px solid ${isSelected ? '#3B82F6' : isUsed ? 'rgba(16, 185, 129, 0.2)' : 'rgba(148, 163, 184, 0.1)'}`,
                    background: isSelected
                      ? 'linear-gradient(135deg, rgba(59, 130, 246, 0.12), rgba(34, 211, 238, 0.06))'
                      : isUsed
                      ? 'rgba(16, 185, 129, 0.04)'
                      : 'rgba(15, 23, 42, 0.6)',
                    boxShadow: isSelected ? '0 4px 20px rgba(59, 130, 246, 0.15)' : 'none',
                  }}
                  onMouseEnter={(e) => {
                    if (!isSelected) e.currentTarget.style.borderColor = 'rgba(59, 130, 246, 0.4)'
                  }}
                  onMouseLeave={(e) => {
                    if (!isSelected) e.currentTarget.style.borderColor = isUsed ? 'rgba(16, 185, 129, 0.2)' : 'rgba(148, 163, 184, 0.1)'
                  }}
                >
                  <div className="flex items-center gap-2 mb-1">
                    {/* Category badge */}
                    <span
                      className="inline-block px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-widest"
                      style={{ background: `${q.categoryColor}18`, color: q.categoryColor, border: `1px solid ${q.categoryColor}40` }}
                    >
                      {q.categoryName}
                    </span>
                    {/* Points */}
                    <span className="text-[10px] font-bold text-slate-400">{q.points}pt</span>
                    {/* Live badge */}
                    {isLive && (
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[9px] font-bold bg-emerald-500/15 text-emerald-400">
                        <Radio className="w-2.5 h-2.5" /> LIVE
                      </span>
                    )}
                    {/* Used badge */}
                    {isUsed && !isLive && (
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[9px] font-bold bg-emerald-500/10 text-emerald-500/80">
                        <CheckCircle2 className="w-2.5 h-2.5" /> ASKED
                      </span>
                    )}
                    {/* Image badge */}
                    {q.questionType === 'image' && (
                      <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-cyan-500/10 text-cyan-400">IMG</span>
                    )}
                    {/* Oral badge */}
                    {q.questionType === 'oral' && (
                      <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-purple-500/10 text-purple-400">ORAL</span>
                    )}
                  </div>
                  <div className={`text-xs leading-snug font-medium line-clamp-2 ${isUsed && !isLive ? 'text-slate-500 line-through' : 'text-slate-200'}`}>{q.text}</div>
                </button>
              )
            })}
            {filteredQuestions.length === 0 && (
              <div className="text-center py-8">
                <Search className="w-8 h-8 mx-auto mb-2 text-slate-700" />
                <p className="text-xs text-slate-500">No questions match.</p>
              </div>
            )}
          </div>
        </>
      )}
    </aside>
  )
}
