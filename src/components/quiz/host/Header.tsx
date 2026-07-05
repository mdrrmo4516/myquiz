'use client'

import { Layers, Zap } from 'lucide-react'
import { ExitButton, Badge, ConnectionBadge } from '../shared'
import { TIMER_OPTIONS } from './shared'

/* ============================================================
   HEADER — floating top navigation
   ============================================================ */
export function Header({
  connected, reconnecting, lastConnected, round, timerDur, onTimerDur, onExit,
}: {
  connected: boolean
  reconnecting?: boolean
  lastConnected?: Date | null
  round: number
  timerDur: number
  onTimerDur: (n: number) => void
  onExit: () => void
}) {
  return (
    <header className="qb-glass-strong border-b qb-border-default px-5 py-3 flex items-center gap-4 flex-shrink-0 relative z-20">
      <ExitButton onExit={onExit} />
      <div className="flex items-center gap-2.5">
        <div className="w-8 h-8 rounded-xl qb-grad-blue flex items-center justify-center shadow-lg shadow-blue-500/25">
          <Zap className="w-4 h-4 text-white" />
        </div>
        <div>
          <div className="font-display font-bold text-sm text-white leading-tight">Host Panel</div>
          <div className="text-[10px] text-slate-500 uppercase tracking-widest">Game Control</div>
        </div>
      </div>
      <div className="h-8 w-px bg-slate-700/50 mx-1" />
      <Badge variant="blue" size="sm" dot>
        <Layers className="w-3 h-3" /> Round {round}
      </Badge>
      <div className="flex-1" />
      <div className="hidden md:flex items-center gap-2 text-xs">
        <span className="text-slate-500 font-medium">Timer:</span>
        <select
          value={timerDur}
          onChange={(e) => onTimerDur(parseInt(e.target.value))}
          className="px-3 py-1.5 rounded-lg qb-bg-card border qb-border-default text-xs font-semibold text-white cursor-pointer hover:border-blue-400/40 transition-colors focus:outline-none focus:border-blue-400/50"
        >
          {TIMER_OPTIONS.map(t => <option key={t} value={t}>{t}s</option>)}
        </select>
      </div>
      <div className="h-8 w-px bg-slate-700/50 mx-1 hidden md:block" />
      <ConnectionBadge connected={connected} reconnecting={reconnecting} lastConnected={lastConnected} />
    </header>
  )
}
