'use client'

import { Trophy } from 'lucide-react'
import { groupBySchool } from '@/lib/types'
import type { Participant } from '@/lib/types'
import { medalColors } from './shared'

/* ============================================================
   SCOREBOARD VIEW — grouped by school (no duplicates)
   ============================================================ */
export function ScoreboardView({ participants }: { participants: Participant[] }) {
  const schools = groupBySchool(participants)
  // Top 3 are shown in one podium-style row; the rest in a 3-column grid.
  const top3 = schools.slice(0, 3)
  const rest = schools.slice(3)
  return (
    <div className="w-full md:w-[80vw] animate-blur-reveal flex flex-col items-center">
      {/* Header */}
      <div className="text-center mb-6 md:mb-8">
        <div className="inline-flex items-center justify-center w-14 h-14 md:w-16 md:h-16 rounded-2xl qb-grad-amber shadow-lg shadow-amber-500/30 mb-3 md:mb-4 animate-float">
          <Trophy className="w-8 h-8 md:w-9 md:h-9 text-white" />
        </div>
        <h2 className="font-display text-3xl md:text-5xl lg:text-6xl font-black qb-text-gradient-blue">SCHOOL SCOREBOARD</h2>
      </div>

      {/* ── Top 3 — podium layout ──
          Row 1: 1st place (centered, featured)
          Row 2: 2nd and 3rd (2-column grid) */}
      <div className="flex flex-col gap-3 md:gap-5 w-full mb-5 md:mb-7">
        {/* Row 1 — 1st place */}
        {top3[0] && (
          <div className="flex justify-center w-full">
            <div
              key={top3[0].schoolName}
              className="flex flex-col items-center text-center rounded-2xl md:rounded-3xl animate-fade-in ad-glass qb-hover-lift px-5 py-5 md:px-10 md:py-8 w-full md:w-[60%]"
              style={{
                borderColor: 'rgba(245, 158, 11, 0.7)',
                borderWidth: '2px',
                borderStyle: 'solid',
                boxShadow: '0 16px 48px rgba(245, 158, 11, 0.35)',
                animationDelay: '0s',
                background: 'var(--ad-row-even)',
              }}
            >
              {/* Rank medal */}
              <div
                className="w-16 h-16 md:w-20 md:h-20 rounded-full flex items-center justify-center font-display font-black text-3xl md:text-5xl mb-3 md:mb-4"
                style={{
                  background: `${medalColors[0]}22`,
                  border: `3px solid ${medalColors[0]}`,
                  color: medalColors[0],
                  boxShadow: `0 0 24px ${medalColors[0]}50`,
                }}
              >
                1
              </div>
              {/* Color dot + school name */}
              <div className="flex items-center justify-center gap-2 mb-1.5 min-w-0">
                <div
                  className="w-3 h-3 md:w-3.5 md:h-3.5 rounded-full flex-shrink-0"
                  style={{ background: top3[0].color, boxShadow: `0 0 10px ${top3[0].color}80` }}
                />
                <div
                  className="font-bold text-lg md:text-2xl lg:text-3xl truncate leading-tight"
                  style={{ color: 'var(--ad-contestant-name)' }}
                >
                  {top3[0].schoolName}
                </div>
              </div>
              {/* Students */}
              <div
                className="text-xs md:text-sm truncate leading-tight mb-3 md:mb-4 w-full"
                style={{ color: 'var(--ad-subtitle-text)' }}
              >
                {top3[0].students.map(st => st.name).join(', ')}
              </div>
              {/* Score */}
              <div
                className="font-display font-black text-4xl md:text-6xl lg:text-7xl tabular-nums"
                style={{
                  color: 'var(--ad-score-value)',
                  textShadow: `0 0 20px ${top3[0].color}60`,
                }}
              >
                {top3[0].score}
              </div>
            </div>
          </div>
        )}

        {/* Row 2 — 2nd and 3rd (inline: medal, dot, name, score) */}
        {top3.length > 1 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 md:gap-5 w-full">
            {top3.slice(1).map((s, i) => {
              const rank = i + 2
              return (
                <div
                  key={s.schoolName}
                  className="flex items-center gap-3 md:gap-4 rounded-2xl md:rounded-3xl animate-fade-in ad-glass qb-hover-lift px-3 md:px-5 py-3 md:py-4"
                  style={{
                    borderColor: `${medalColors[i + 1]}50`,
                    borderWidth: '1px',
                    borderStyle: 'solid',
                    boxShadow: `0 4px 20px ${medalColors[i + 1]}15`,
                    animationDelay: `${(i + 1) * 0.1}s`,
                    background: 'var(--ad-row-odd)',
                  }}
                >
                  {/* Rank medal (inline) */}
                  <div
                    className="w-11 h-11 md:w-14 md:h-14 rounded-full flex items-center justify-center font-display font-black text-xl md:text-3xl flex-shrink-0"
                    style={{
                      background: `${medalColors[i + 1]}22`,
                      border: `2px solid ${medalColors[i + 1]}`,
                      color: medalColors[i + 1],
                      boxShadow: `0 0 20px ${medalColors[i + 1]}40`,
                    }}
                  >
                    {rank}
                  </div>
                  {/* Color dot */}
                  <div
                    className="w-2.5 h-2.5 md:w-3 md:h-3 rounded-full flex-shrink-0"
                    style={{ background: s.color, boxShadow: `0 0 8px ${s.color}80` }}
                  />
                  {/* School name + students (flexible, truncates) */}
                  <div className="min-w-0 flex-1 flex flex-col">
                    <div
                      className="font-bold text-sm md:text-lg lg:text-xl truncate leading-tight"
                      style={{ color: 'var(--ad-contestant-name)' }}
                    >
                      {s.schoolName}
                    </div>
                    <div
                      className="text-[10px] md:text-xs truncate leading-tight"
                      style={{ color: 'var(--ad-subtitle-text)' }}
                    >
                      {s.students.map(st => st.name).join(', ')}
                    </div>
                  </div>
                  {/* Score (inline, right-aligned) */}
                  <div
                    className="font-display font-black text-2xl md:text-3xl lg:text-4xl tabular-nums flex-shrink-0"
                    style={{
                      color: 'var(--ad-score-value)',
                      textShadow: `0 0 16px ${s.color}50`,
                    }}
                  >
                    {s.score}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* ── Rest — 3-column grid (rank 4+) ── */}
      {rest.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 md:gap-3 w-full">
          {rest.map((s, i) => (
            <div
              key={s.schoolName}
              className="flex items-center gap-3 rounded-xl md:rounded-2xl animate-fade-in ad-glass px-3 md:px-4 py-2.5 md:py-3"
              style={{
                borderColor: `${s.color}30`,
                borderWidth: '1px',
                borderStyle: 'solid',
                animationDelay: `${(i + 3) * 0.08}s`,
                background: i % 2 === 0 ? 'var(--ad-row-even)' : 'var(--ad-row-odd)',
              }}
            >
              {/* Rank */}
              <div
                className="font-display font-black text-lg md:text-xl text-center flex-shrink-0 w-7"
                style={{ color: '#64748B' }}
              >
                {i + 4}
              </div>
              {/* Color dot */}
              <div
                className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                style={{ background: s.color, boxShadow: `0 0 8px ${s.color}80` }}
              />
              {/* School name + students */}
              <div className="min-w-0 flex-1 flex flex-col">
                <div
                  className="font-bold text-sm md:text-base truncate leading-tight"
                  style={{ color: 'var(--ad-contestant-name)' }}
                >
                  {s.schoolName}
                </div>
                <div
                  className="text-[10px] md:text-xs truncate leading-tight"
                  style={{ color: 'var(--ad-subtitle-text)' }}
                >
                  {s.students.map(st => st.name).join(', ')}
                </div>
              </div>
              {/* Score */}
              <div
                className="font-display font-black text-lg md:text-xl tabular-nums flex-shrink-0"
                style={{
                  color: 'var(--ad-score-value)',
                  textShadow: `0 0 12px ${s.color}40`,
                }}
              >
                {s.score}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
