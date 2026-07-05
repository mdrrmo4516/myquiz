'use client'

import { Trophy, ChevronDown } from 'lucide-react'
import { sound } from '@/lib/sound'
import type { Emit } from '@/lib/emit-compat'
import type { Question } from '@/lib/types'
import { ROUNDS } from './shared'

/* ============================================================
   ROUND SELECTOR — a dropdown to select the active round.
   Defaults to no round selected (0). The host must pick a
   round before questions appear. The Clincher round only
   appears when clincherAvailable is true.
   ============================================================ */
export function RoundSelector({
  activeRound,
  clincherAvailable,
  hasTie,
  questions,
  emit,
}: {
  activeRound: number
  clincherAvailable: boolean
  hasTie: boolean
  questions: Question[]
  emit: Emit
}) {
  const visibleRounds = ROUNDS.filter(r => r.num < 5 || clincherAvailable)

  const handleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = Number(e.target.value)
    sound.click()
    if (val === 0) {
      // Deselect — set round to 0 (no active round)
      emit.setRound(0)
    } else {
      emit.setRound(val)
    }
  }

  return (
    <div>
      <div className="text-[10px] uppercase tracking-widest text-slate-500 font-semibold mb-2">Select Round</div>
      <div className="relative">
        <select
          value={activeRound}
          onChange={handleChange}
          className="w-full appearance-none pl-3 pr-10 py-2.5 rounded-lg qb-bg-card border qb-border-default text-sm font-semibold text-white transition-all duration-200 focus:border-blue-400/50 focus:ring-2 focus:ring-blue-500/20 focus:outline-none cursor-pointer"
          style={{
            borderColor: activeRound >= 1 ? ROUNDS[activeRound - 1]?.color + '50' : undefined,
          }}
        >
          <option value={0} className="bg-slate-800 text-slate-400">
            — Select a round —
          </option>
          {visibleRounds.map(r => {
            const count = questions.filter(q =>
              q.points >= r.pointRange[0] && q.points <= r.pointRange[1]
            ).length
            return (
              <option key={r.num} value={r.num} className="bg-slate-800 text-white">
                {r.name} — {r.subtitle} ({count} Q)
              </option>
            )
          })}
        </select>
        <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
      </div>
      {hasTie && (
        <div
          className="mt-2 px-3 py-2 rounded-lg text-xs font-bold flex items-center gap-2 animate-fade-in"
          style={{
            background: 'rgba(236, 72, 153, 0.1)',
            border: '1px solid rgba(236, 72, 153, 0.4)',
            color: '#EC4899',
          }}
        >
          <Trophy className="w-3.5 h-3.5 flex-shrink-0" />
          Tie detected — switch to the Clincher round to break it.
        </div>
      )}
    </div>
  )
}
