'use client'

import { Crown, Trophy, Users } from 'lucide-react'
import { groupBySchool } from '@/lib/types'
import type { Participant } from '@/lib/types'

/* ============================================================
   WINNER VIEW — highlights winning school + top 3 students
   If there's a tie for 1st place, shows all tied schools and
   a "TIE BREAKER ROUND" message instead of a single champion.
   ============================================================ */
export function WinnerView({ winner, participants }: { winner: Participant; participants: Participant[] }) {
  const schools = groupBySchool(participants)
  const topScore = schools.length > 0 ? schools[0].score : 0
  const tiedSchools = schools.filter(s => s.score === topScore && topScore > 0)
  const isTie = tiedSchools.length > 1

  // ── TIE BREAKER VIEW ──
  if (isTie) {
    return (
      <div className="text-center flex flex-col items-center gap-5 md:gap-6 animate-blur-reveal w-full max-w-4xl">
        {/* Warning icon */}
        <div className="w-20 h-20 md:w-24 md:h-24 rounded-3xl flex items-center justify-center shadow-2xl animate-float"
          style={{ background: 'linear-gradient(135deg, #F59E0B, #EF4444)', boxShadow: '0 8px 40px rgba(245, 158, 11, 0.4)' }}
        >
          <Trophy className="w-10 h-10 md:w-12 md:h-12 text-white" />
        </div>

        {/* Tie message */}
        <div className="text-lg md:text-2xl tracking-[0.3em] uppercase font-bold" style={{ color: 'var(--ad-subtitle-text)' }}>
          We Have a Tie!
        </div>

        {/* Tied score */}
        <div className="font-display text-3xl md:text-5xl font-black qb-text-gradient-blue">
          {topScore} <span className="text-lg md:text-xl" style={{ color: 'var(--ad-subtitle-text)' }}>points</span>
        </div>

        {/* Tied school names */}
        <div className="flex flex-wrap items-center justify-center gap-3 md:gap-4 mt-2">
          {tiedSchools.map((s, i) => (
            <div
              key={s.schoolName}
              className="flex items-center gap-2.5 px-5 py-3 rounded-2xl ad-glass animate-fade-in"
              style={{
                borderColor: `${s.color}50`,
                borderWidth: '2px',
                borderStyle: 'solid',
                boxShadow: `0 0 30px ${s.color}30`,
                animationDelay: `${i * 0.15}s`,
              }}
            >
              <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ background: s.color, boxShadow: `0 0 12px ${s.color}` }} />
              <span className="font-display font-black text-xl md:text-2xl" style={{ color: s.color }}>
                {s.schoolName}
              </span>
            </div>
          ))}
        </div>

        {/* Tie breaker message */}
        <div
          className="mt-6 px-6 md:px-8 py-4 md:py-5 rounded-2xl animate-pulse-border"
          style={{
            background: 'rgba(245, 158, 11, 0.1)',
            border: '2px solid rgba(245, 158, 11, 0.4)',
          }}
        >
          <div className="flex items-center justify-center gap-2.5">
            <Trophy className="w-5 h-5 md:w-6 md:h-6 text-amber-400" />
            <span className="font-display font-black text-lg md:text-2xl text-amber-300 uppercase tracking-widest">
              Tie Breaker Round Required
            </span>
          </div>
          <div className="text-xs md:text-sm text-amber-200/70 mt-2 max-w-md">
            {tiedSchools.length} schools are tied with {topScore} points. A clincher / tie-breaker round must be played to determine the champion.
          </div>
        </div>
      </div>
    )
  }

  // ── SINGLE WINNER VIEW ──
  const winningSchool = schools[0]
  const topStudents = winningSchool ? winningSchool.students.slice(0, 3) : []

  return (
    <div className="text-center flex flex-col items-center gap-4 md:gap-5 animate-blur-reveal">
      {/* Crown */}
      <div className="w-20 h-20 md:w-28 md:h-28 rounded-3xl qb-grad-amber flex items-center justify-center shadow-2xl shadow-amber-500/40 animate-float">
        <Crown className="w-10 h-10 md:w-14 md:h-14 text-white" />
      </div>
      <div className="text-lg md:text-xl tracking-[0.4em] uppercase font-semibold" style={{ color: 'var(--ad-subtitle-text)' }}>
        Champion School
      </div>

      {/* School name — highlighted */}
      <div
        className="font-display text-4xl md:text-6xl lg:text-7xl font-black animate-winner-pulse"
        style={{ color: winningSchool ? winningSchool.color : winner.color }}
      >
        {winningSchool ? winningSchool.schoolName : winner.name}
      </div>

      {/* Score */}
      <div className="font-display text-2xl md:text-4xl lg:text-5xl font-bold qb-text-gradient-blue">
        {winningSchool ? winningSchool.score : winner.score} <span className="text-base md:text-xl lg:text-2xl" style={{ color: 'var(--ad-subtitle-text)' }}>points</span>
      </div>

      {/* Top 3 students */}
      {topStudents.length > 0 && (
        <div className="mt-4 md:mt-6 flex flex-col items-center gap-2">
          <div className="flex items-center gap-2 text-sm md:text-base font-semibold" style={{ color: 'var(--ad-subtitle-text)' }}>
            <Users className="w-4 h-4 md:w-5 md:h-5" />
            Top Students
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2 md:gap-3 max-w-2xl">
            {topStudents.map((student, i) => (
              <div
                key={student.id}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl ad-glass animate-fade-in"
                style={{
                  borderColor: `${student.color}40`,
                  borderWidth: '1px',
                  borderStyle: 'solid',
                  animationDelay: `${0.3 + i * 0.15}s`,
                }}
              >
                <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: student.color, boxShadow: `0 0 8px ${student.color}` }} />
                <span className="font-semibold text-base md:text-lg" style={{ color: 'var(--ad-contestant-name)' }}>
                  {student.name}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
