'use client'

import { useEffect, useRef } from 'react'

/* Shared constants/helpers used by the audience display views. */

// Circumference of the circular countdown timer ring (r=45 in the 100×100 SVG viewBox).
export const CIRCUMFERENCE = 2 * Math.PI * 45

// Map audienceFontSize setting to Tailwind text size classes
// Sizes are optimized for projection — large enough to read from the back of a room
export function fontSizeClasses(size: 'small' | 'medium' | 'large' | undefined) {
  switch (size) {
    case 'small': return { question: 'text-2xl md:text-4xl lg:text-5xl', tagalog: 'text-xl md:text-3xl lg:text-4xl', oral: 'text-2xl md:text-4xl' }
    case 'large': return { question: 'text-3xl md:text-5xl lg:text-6xl', tagalog: 'text-2xl md:text-4xl lg:text-5xl', oral: 'text-3xl md:text-5xl' }
    default: return { question: 'text-3xl md:text-4xl lg:text-5xl', tagalog: 'text-xl md:text-3xl lg:text-4xl', oral: 'text-2xl md:text-4xl' }
  }
}

// Medal colors for the scoreboard podium (gold / silver / bronze).
export const medalColors = ['#F59E0B', '#CBD5E1', '#D97706']

/* ============================================================
   PREMIUM COUNTDOWN TIMER — cinematic circular ring with:
   - Smooth animated arc that depletes as time runs out
   - Color-state transitions: calm (green/cyan) → warning (amber) → critical (red)
   - Tick pulse animation on every second change
   - Large tabular-nums digits (no width jitter)
   - "Time's up" flash + shake animation at 0
   - Accessible: uses motion + icon cues (not color alone)
   ============================================================ */
export function CountdownTimer({
  pct,           // 0-1 progress (1 = full, 0 = empty)
  remaining,     // seconds remaining
  timerRunning,  // is the timer actively counting down?
  ringWidth = 5, // SVG stroke width
  size = 'lg',   // 'sm' (host/moderator) | 'lg' (audience display)
}: {
  pct: number
  remaining: number
  timerRunning: boolean
  ringWidth?: number
  size?: 'sm' | 'lg'
}) {
  const tickPulseRef = useRef<HTMLDivElement>(null)
  const timeUpFlashRef = useRef<HTMLDivElement>(null)
  const prevRemainingRef = useRef<number>(remaining)

  // Color-state thresholds
  const pctRemaining = 1 - pct  // 1 = full time, 0 = no time
  const isCritical = remaining <= 10 && remaining > 0
  const isWarning = pctRemaining <= 0.3 && pctRemaining > 0.1 && !isCritical

  // Timer color
  const timerColor = isCritical ? '#EF4444' : isWarning ? '#F59E0B' : '#22D3EE'
  const timerGlow = isCritical ? '#EF4444' : isWarning ? '#F59E0B' : '#22D3EE'

  // Tick pulse: trigger a brief scale animation on every second change (via ref)
  useEffect(() => {
    if (remaining !== prevRemainingRef.current && timerRunning) {
      const el = tickPulseRef.current
      if (el) {
        el.style.transform = 'scale(1.05)'
        setTimeout(() => { if (el) el.style.transform = 'scale(1)' }, 200)
      }
    }
    prevRemainingRef.current = remaining
  }, [remaining, timerRunning])

  // Time's up flash: when remaining hits 0 (via ref)
  const isTimeUp = remaining === 0 && !timerRunning
  useEffect(() => {
    if (isTimeUp) {
      const el = timeUpFlashRef.current
      if (el) {
        el.classList.add('animate-timer-shake')
        setTimeout(() => { if (el) el.classList.remove('animate-timer-shake') }, 500)
      }
    }
  }, [isTimeUp])

  // Size classes
  const containerSize = size === 'lg'
    ? 'w-36 h-36 md:w-48 md:h-48 lg:w-56 lg:h-56'
    : 'w-20 h-20 md:w-24 md:h-24'
  const textSize = size === 'lg'
    ? 'text-5xl md:text-6xl lg:text-7xl'
    : 'text-2xl md:text-3xl'

  return (
    <div ref={timeUpFlashRef} className={`relative ${containerSize} flex-shrink-0`}>
      {/* Outer glow ring (critical state only) */}
      {isCritical && (
        <div
          className="absolute inset-0 rounded-full animate-timer-pulse"
          style={{
            boxShadow: `0 0 40px ${timerGlow}80, 0 0 80px ${timerGlow}40`,
          }}
        />
      )}

      {/* SVG ring */}
      <div ref={tickPulseRef} className="w-full h-full" style={{ transition: 'transform 200ms ease-out' }}>
      <svg
        viewBox="0 0 100 100"
        className="w-full h-full -rotate-90"
      >
        {/* Background track */}
        <circle
          cx="50" cy="50" r="45" fill="none"
          stroke="rgba(148, 163, 184, 0.08)"
          strokeWidth={Math.max(3, ringWidth - 1)}
        />
        {/* Progress arc */}
        <circle
          cx="50" cy="50" r="45" fill="none"
          strokeWidth={ringWidth}
          strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={pct * CIRCUMFERENCE}
          style={{
            stroke: timerColor,
            transition: 'stroke-dashoffset 1s linear, stroke 0.5s ease',
            filter: `drop-shadow(0 0 ${isCritical ? 12 : 6}px ${timerGlow})`,
          }}
        />
      </svg>
      </div>

      {/* Center number */}
      <div
        className={`absolute inset-0 flex items-center justify-center font-display font-black ${textSize} tabular-nums`}
        style={{
          color: isTimeUp ? '#EF4444' : 'var(--ad-timer-text)',
          textShadow: isTimeUp
            ? '0 0 30px #EF4444, 0 0 60px #EF444480'
            : `0 0 20px ${timerGlow}40`,
        }}
      >
        {isTimeUp ? (
          // Time's up icon (accessible: not color alone)
          <span className="text-3xl md:text-5xl">⏰</span>
        ) : (
          remaining
        )}
      </div>

      {/* Critical state pulse indicator (accessible cue) */}
      {isCritical && remaining > 0 && (
        <div className="absolute -top-1 left-1/2 -translate-x-1/2">
          <div
            className="w-2 h-2 rounded-full animate-ping"
            style={{ background: '#EF4444' }}
          />
        </div>
      )}
    </div>
  )
}
