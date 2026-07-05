'use client'

import { useState, useEffect, useRef } from 'react'
import { Radio } from 'lucide-react'
import type { CompetitionState } from '@/lib/types'

/* ============================================================
   IDLE VIEW — Standby screen with animated round banner.
   Shows the round-specific banner (round1.webp, round2.webp, etc.)
   when a round is active, or the default logo when no round is
   selected. Includes smooth transitions when switching between
   banners: crossfade + scale, gentle floating, glow pulse, and
   a shine sweep. The standby badge and waiting text also fade in.
   ============================================================ */

const ROUND_BANNERS: Record<number, string> = {
  1: '/quiz-images/round1.webp',
  2: '/quiz-images/round2.webp',
  3: '/quiz-images/round3.webp',
  4: '/quiz-images/roundfinal.webp',
}

const ROUND_LABELS: Record<number, string> = {
  1: 'Round 1 — Easy',
  2: 'Round 2 — Average',
  3: 'Round 3 — Difficult',
  4: 'Final Round — Oral',
  5: 'Clincher — Tie-Breaker',
}

export function IdleView({ state }: { state: CompetitionState; isLightTheme?: boolean }) {
  const round = state.round || 0
  const roundBanner = round >= 1 ? ROUND_BANNERS[round] : null
  const roundLabel = round >= 1 ? (ROUND_LABELS[round] || `Round ${round}`) : null
  const logoSrc = roundBanner || '/quiz-images/quiz-bee-logo.webp'
  const logoAlt = roundBanner ? `${roundLabel} banner` : 'Quiz Bee Competition'

  // Track the previous image src so we can crossfade when it changes
  const [prevSrc, setPrevSrc] = useState<string | null>(null)
  const [currentSrc, setCurrentSrc] = useState<string>(logoSrc)
  const [fadeKey, setFadeKey] = useState(0)
  const prevSrcRef = useRef(logoSrc)

  useEffect(() => {
    if (logoSrc !== prevSrcRef.current) {
      setPrevSrc(prevSrcRef.current)
      setCurrentSrc(logoSrc)
      setFadeKey(k => k + 1)
      prevSrcRef.current = logoSrc
      // Clear the old image after the crossfade completes
      const id = setTimeout(() => setPrevSrc(null), 800)
      return () => clearTimeout(id)
    }
  }, [logoSrc])

  return (
    <div className="flex flex-col items-center justify-center w-full h-full text-center">
      {/* Banner image with crossfade + entrance animation */}
      <div
        key={fadeKey}
        className="relative flex items-center justify-center"
        style={{ maxWidth: '78vw', maxHeight: '60vh' }}
      >
        {/* Previous image (fading out) */}
        {prevSrc && (
          <img
            src={prevSrc}
            alt=""
            className="absolute inset-0 max-w-[78vw] max-h-[60vh] w-auto h-auto object-contain"
            style={{
              animation: 'idleBannerFadeOut 0.8s ease-out forwards',
            }}
          />
        )}

        {/* Current image (fading in + floating + shine) */}
        <div className="relative" style={{ animation: 'idleBannerFadeIn 0.8s ease-out forwards' }}>
          {/* Glow behind banner */}
          <div
            className="absolute inset-0 rounded-3xl"
            style={{
              background: 'radial-gradient(ellipse at center, rgba(34,211,238,0.15) 0%, transparent 70%)',
              animation: 'idleBannerGlowPulse 3s ease-in-out infinite',
            }}
          />
          {/* Banner image with gentle float */}
          <img
            src={currentSrc}
            alt={logoAlt}
            className="relative max-w-[78vw] max-h-[60vh] w-auto h-auto object-contain"
            style={{
              animation: 'idleBannerFloat 4s ease-in-out infinite',
              filter: 'drop-shadow(0 20px 40px rgba(0,0,0,0.5))',
            }}
          />
          {/* Shine sweep overlay */}
          <div
            className="absolute inset-0 overflow-hidden rounded-2xl pointer-events-none"
            style={{ animation: 'idleBannerShineSweep 5s ease-in-out infinite' }}
          >
            <div
              className="absolute inset-0"
              style={{
                background: 'linear-gradient(115deg, transparent 35%, rgba(255,255,255,0.15) 50%, transparent 65%)',
                backgroundSize: '250% 250%',
              }}
            />
          </div>
        </div>
      </div>

      {/* Standby indicator (fade in) */}
      <div
        className="mt-8 inline-flex items-center gap-2 px-4 py-1.5 rounded-full"
        style={{
          background: 'rgba(15, 23, 42, 0.6)',
          backdropFilter: 'blur(12px)',
          WebkitBackdropFilter: 'blur(12px)',
          border: '1px solid rgba(34, 211, 238, 0.3)',
          animation: 'idleBannerFadeIn 0.6s ease-out 0.3s both',
        }}
      >
        <Radio className="w-3.5 h-3.5 text-cyan-400" style={{ animation: 'idleBannerPulse 2s ease-in-out infinite' }} />
        <span className="text-xs font-semibold tracking-widest uppercase text-cyan-300">
          {roundLabel ? roundLabel : 'Standby'}
        </span>
      </div>

      {/* Waiting text (fade in) */}
      <div
        className="mt-4 flex items-center gap-2 text-sm"
        style={{
          color: 'rgba(148, 163, 184, 0.8)',
          animation: 'idleBannerFadeIn 0.6s ease-out 0.5s both',
        }}
      >
        <span
          className="w-2 h-2 rounded-full bg-cyan-400"
          style={{ animation: 'idleBannerPulse 2s ease-in-out infinite' }}
        />
        <span>
          {round >= 1
            ? `Waiting for the Game Host to start the next ${roundLabel} question…`
            : 'Waiting for the Game Host to select a round…'}
        </span>
      </div>
    </div>
  )
}
