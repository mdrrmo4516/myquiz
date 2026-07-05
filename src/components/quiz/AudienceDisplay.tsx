'use client'

import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import { Maximize2, Minimize2 } from 'lucide-react'
import { useQuizState } from '@/lib/use-quiz-state'
import { sound, useTimerBeeps } from '@/lib/sound'
import { ParticleField, ConfettiCanvas } from './effects'
import { IdleView } from './audience/IdleView'
import { QuestionView } from './audience/QuestionView'
import { ScoreboardView } from './audience/ScoreboardView'
import { WinnerView } from './audience/WinnerView'

export function AudienceDisplay({ onExit }: { onExit: () => void }) {
  const { state, effects, dismissEffect } = useQuizState()
  const confettiLaunchRef = useRef<(() => void) | null>(null)
  const cardRef = useRef<HTMLDivElement>(null)
  const [isFullscreen, setIsFullscreen] = useState(false)

  /* ============================================================
     FEATURE 2 — Countdown timer audio beeps + custom sounds + bg music
     ============================================================ */
  const enableSound = state.settings?.enableSoundEffects ?? true
  useTimerBeeps(state.timerRemaining, state.timerRunning, enableSound)

  // Gate ALL sound.* calls via master enabled flag — single source of truth.
  useEffect(() => {
    sound.setMasterEnabled(enableSound)
  }, [enableSound])

  // Sync settings (custom sounds + volumes) to the sound engine
  useEffect(() => {
    sound.setSettings(state.settings || {})
  }, [state.settings])

  // Background music: play during idle, fade out when a question/scoreboard/winner is shown
  useEffect(() => {
    if (state.displayMode === 'idle' && enableSound) {
      sound.startBgMusic()
    } else {
      sound.stopBgMusic()
    }
  }, [state.displayMode, enableSound])

  /* ============================================================
     FEATURE 1 — Fullscreen toggle (button + keyboard 'F' shortcut)
     ============================================================ */
  const toggleFullscreen = () => {
    try {
      if (typeof document === 'undefined') return
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen?.().catch(() => {})
      } else {
        document.exitFullscreen?.().catch(() => {})
      }
    } catch {
      // Fail silently — fullscreen may be blocked or unsupported
    }
  }

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', onFsChange)
    return () => document.removeEventListener('fullscreenchange', onFsChange)
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'f' && e.key !== 'F') return
      // Ignore if user is typing in an input/textarea/select/contenteditable
      const t = e.target as HTMLElement | null
      if (t) {
        const tag = t.tagName
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || t.isContentEditable) return
      }
      // Ignore modifier combos (Ctrl+F, Cmd+F, etc.)
      if (e.ctrlKey || e.metaKey || e.altKey) return
      e.preventDefault()
      toggleFullscreen()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => {
    effects.forEach(eff => {
      switch (eff.type) {
        case 'SHOW_QUESTION': sound.whoosh(); break
        case 'TIMER_START': sound.tick(); break
        case 'TIME_UP': sound.timeUp(); break
        case 'REVEAL_ANSWER': sound.correct(); break
        case 'BUZZ_IN': sound.buzzIn(); break
        case 'ANSWER_RESULT':
          if (eff.payload?.correct) {
            sound.correct()
            // Confetti only if enabled in settings
            if (state.settings?.confettiOnCorrect !== false) {
              confettiLaunchRef.current?.()
            }
          } else {
            sound.wrong()
            if (cardRef.current) {
              cardRef.current.classList.add('animate-shake')
              setTimeout(() => cardRef.current?.classList.remove('animate-shake'), 500)
            }
          }
          break
        case 'SHOW_SCOREBOARD': sound.fanfare(); break
        case 'SHOW_WINNER':
          sound.victory()
          confettiLaunchRef.current?.()
          setTimeout(() => confettiLaunchRef.current?.(), 1500)
          setTimeout(() => confettiLaunchRef.current?.(), 3000)
          break
        case 'SCORE_ADJUST': sound.score(); break
      }
      dismissEffect(eff.id)
    })
  }, [effects, dismissEffect, state.settings?.confettiOnCorrect])

  const total = state.timerDuration || 20
  const remaining = state.timerRemaining
  const pct = total > 0 ? 1 - remaining / total : 0

  /* ============================================================
     FEATURE 5 — Light theme class on root container
     ============================================================ */
  const isLightTheme = state.settings?.audienceTheme === 'light'
  const s = state.settings
  const accentColor = s?.accentColorOverride || s?.themeColor || '#3B82F6'
  const showParticles = s?.enableParticles !== false
  const showGlow = s?.enableGlowEffects !== false
  const bgOpacity = (s?.backgroundOpacity ?? 30) / 100
  // Default background image — used when no custom background is configured.
  // Admins can override via App Settings (but that section was removed, so
  // the default bg1.webp is always shown unless a custom URL is set in the
  // settings JSON directly).
  const DEFAULT_BG = '/quiz-images/bg1.webp'
  const bgImageUrl = s?.backgroundImageUrl || DEFAULT_BG
  const hasBgImage = true // always show a background image now

  // Inject custom CSS from settings
  useEffect(() => {
    if (!s?.customCSS) return
    const styleEl = document.createElement('style')
    styleEl.id = 'audience-custom-css'
    styleEl.textContent = s.customCSS
    document.head.appendChild(styleEl)
    return () => { document.getElementById('audience-custom-css')?.remove() }
  }, [s?.customCSS])

  return (
    <div
      className={`ad-root group fixed inset-0 overflow-hidden ${isLightTheme ? 'theme-light' : ''} ${!showGlow ? 'no-glow' : ''}`}
      style={{ background: hasBgImage ? 'var(--ad-bg)' : 'var(--ad-bg-gradient)' }}
    >
      {/* Background image — uses the default bg1.webp unless a custom URL
          is configured in settings. Rendered as a next/image fill layer for
          lazy-loading + responsive sizing; unoptimized so arbitrary user
          URLs work without configuring remotePatterns. */}
      {hasBgImage && bgImageUrl && (
        <div
          className="absolute inset-0 z-0 pointer-events-none overflow-hidden"
          style={{ opacity: bgOpacity }}
        >
          <Image
            src={bgImageUrl}
            alt=""
            fill
            unoptimized
            className="object-cover"
            priority
          />
        </div>
      )}

      {/* Particle field (hidden in light theme or when disabled) */}
      {showParticles && (
        <div className="ad-particle-canvas absolute inset-0 z-0 pointer-events-none">
          <ParticleField density={70} />
        </div>
      )}
      <ConfettiCanvas launchRef={confettiLaunchRef} />

      {/* Animated mesh blobs (hidden in light theme or when bg image is set) */}
      {!hasBgImage && (
        <>
          <div
            className="ad-mesh-blob qb-mesh-blob w-[700px] h-[700px] -top-60 -left-40"
            style={{ background: `radial-gradient(circle, ${accentColor}40, transparent 70%)` }}
          />
          <div
            className="ad-mesh-blob qb-mesh-blob w-[800px] h-[800px] -bottom-60 -right-40"
            style={{ background: 'radial-gradient(circle, rgba(34, 211, 238, 0.25), transparent 70%)', animationDelay: '6s' }}
          />
        </>
      )}

      {/* FEATURE 5 — Theme badge (top-left, hidden in fullscreen) */}
      {!isFullscreen && (
        <div
          className="absolute top-4 left-4 z-40 text-[10px] font-semibold px-2 py-1 rounded-md ad-glass"
          style={{
            background: 'var(--ad-badge-bg)',
            border: '1px solid var(--ad-badge-border)',
            color: 'var(--ad-badge-text)',
          }}
        >
          Theme: {isLightTheme ? 'Light' : 'Dark'}
        </div>
      )}

      {/* FEATURE 1 — Fullscreen toggle (hover-reveal, top-right) */}
      <div className="absolute top-4 right-4 z-50 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
        <button
          onClick={toggleFullscreen}
          title="Press F to toggle fullscreen"
          aria-label="Toggle fullscreen"
          className="w-10 h-10 rounded-full flex items-center justify-center text-white transition-transform hover:scale-110"
          style={{
            background: 'rgba(0, 0, 0, 0.5)',
            backdropFilter: 'blur(8px)',
            WebkitBackdropFilter: 'blur(8px)',
          }}
        >
          {isFullscreen ? <Minimize2 className="w-5 h-5" /> : <Maximize2 className="w-5 h-5" />}
        </button>
      </div>

      <div className="relative z-10 w-full h-full flex flex-col">
        {/* Minimal exit button (top-left, hover-reveal) — the header (logo,
            event banner, round badge) has been removed for a cleaner
            full-screen projection. */}
        <div className="absolute top-4 left-4 z-50 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
          <button
            onClick={onExit}
            aria-label="Exit audience display"
            className="text-xs hover:opacity-80 transition-opacity px-3 py-2 rounded-lg ad-glass"
            style={{ color: 'var(--ad-exit-text)' }}
          >
            Exit
          </button>
        </div>

        {/* Main */}
        <main className="flex-1 flex flex-col items-center justify-center px-6 md:px-10 gap-6 overflow-y-auto overflow-x-hidden">
          {state.displayMode === 'idle' && <IdleView state={state} isLightTheme={isLightTheme} />}
          {state.displayMode === 'question' && state.currentQuestion && (
            <QuestionView
              state={state}
              cardRef={cardRef}
              pct={pct}
              remaining={remaining}
            />
          )}
          {state.displayMode === 'scoreboard' && (
            <ScoreboardView participants={state.participants} />
          )}
          {state.displayMode === 'winner' && state.winner && (
            <WinnerView winner={state.winner} participants={state.participants} />
          )}
        </main>
      </div>
    </div>
  )
}
