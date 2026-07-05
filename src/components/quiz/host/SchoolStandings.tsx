'use client'

import { Trophy, Crown } from 'lucide-react'
import { groupBySchool } from '@/lib/types'
import type { Participant } from '@/lib/types'
import type { Emit } from '@/lib/emit-compat'
import { Badge, ToggleSwitch } from '../shared'

/* ============================================================
   SCHOOL STANDINGS — right column.
   Shows the leaderboard grouped by school plus Scoreboard /
   Declare Winner toggles at the bottom.
   ============================================================ */
export function SchoolStandings({
  participants,
  displayMode,
  emit,
}: {
  participants: Participant[]
  displayMode: 'idle' | 'question' | 'scoreboard' | 'winner'
  emit: Emit
}) {
  return (
    <aside className="qb-glass-strong border-l qb-border-default overflow-y-auto p-5 flex flex-col">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Trophy className="w-4 h-4 text-amber-400" />
          <span className="font-display font-bold text-sm text-white">School Standings</span>
        </div>
        <Badge variant="amber" size="xs">{groupBySchool(participants).length}</Badge>
      </div>
      <div className="space-y-2 flex-1">
        {groupBySchool(participants).map((s, i) => {
          const medalColor = i === 0 ? '#F59E0B' : i === 1 ? '#CBD5E1' : i === 2 ? '#D97706' : null
          return (
            <div
              key={s.schoolName}
              className="p-3 rounded-xl border transition-all duration-300 animate-fade-in"
              style={{
                borderColor: medalColor ? `${medalColor}40` : 'rgba(148, 163, 184, 0.1)',
                background: 'rgba(15, 23, 42, 0.6)',
              }}
            >
              <div className="flex items-center gap-2.5 mb-1.5">
                <span
                  className="font-display font-bold text-sm w-6 text-center"
                  style={{ color: medalColor || 'var(--qb-muted)' }}
                >
                  {i + 1}
                </span>
                <div className="w-2.5 h-2.5 rounded-full" style={{ background: s.color, boxShadow: `0 0 8px ${s.color}80` }} />
                <span className="text-sm font-semibold flex-1 truncate text-slate-100">{s.schoolName}</span>
              </div>
              <div className="flex items-center justify-between pl-8">
                <span className="text-[9px] text-slate-500 truncate">{s.students.map(st => st.name).join(', ')}</span>
                <span className="font-display font-black text-lg flex-shrink-0 ml-2" style={{ color: s.color }}>{s.score}</span>
              </div>
            </div>
          )
        })}
      </div>

      {/* Scoreboard + Declare Winner toggles (same as Moderator) */}
      <div className="pt-3 mt-3 border-t qb-border-default space-y-2">
        <ToggleSwitch
          checked={displayMode === 'scoreboard'}
          onChange={(v) => { if (v) emit.showScoreboard(); else emit.showIdle() }}
          label="Scoreboard"
          icon={Trophy}
          activeColor="amber"
          size="sm"
        />
        <ToggleSwitch
          checked={displayMode === 'winner'}
          onChange={(v) => {
            if (v) {
              const schools = groupBySchool(participants)
              if (schools[0]) emit.declareWinner(schools[0].students[0])
            } else {
              emit.showIdle()
            }
          }}
          label="Declare Winner"
          icon={Crown}
          activeColor="purple"
          size="sm"
        />
      </div>
    </aside>
  )
}
