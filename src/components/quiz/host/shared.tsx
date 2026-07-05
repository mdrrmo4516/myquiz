'use client'

/* ============================================================
   Shared constants & types for the HostPanel sub-components.
   ============================================================ */

export const TIMER_OPTIONS = [10, 15, 20, 30, 45, 60, 90, 120]

export interface RoundDef {
  num: number
  name: string
  subtitle: string
  color: string
  pointRange: readonly [number, number]
}

// ── Round definitions ──
// Round 1 = Easy (25pts text, 50pts image)
// Round 2 = Average (75pts text, 100pts image)
// Round 3 = Difficult (150pts text)
// Round 4 = Final / Oral (200pts oral)
// Round 5 = Clincher / Tie-Breaker (150pts difficult) — only shown when
//           clincherEnabled is on OR a tie has been detected at the top.
export const ROUNDS: readonly RoundDef[] = [
  { num: 1, name: 'Round 1', subtitle: 'Easy', color: '#10B981', pointRange: [25, 50] },
  { num: 2, name: 'Round 2', subtitle: 'Average', color: '#F59E0B', pointRange: [75, 100] },
  { num: 3, name: 'Round 3', subtitle: 'Difficult', color: '#EF4444', pointRange: [150, 150] },
  { num: 4, name: 'Final Round', subtitle: 'Oral', color: '#8B5CF6', pointRange: [200, 200] },
  { num: 5, name: 'Clincher', subtitle: 'Tie-Breaker', color: '#EC4899', pointRange: [150, 150] },
]
