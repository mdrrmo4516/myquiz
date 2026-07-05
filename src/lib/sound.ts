'use client'

import { useEffect, useRef } from 'react'
import type { AppSettings } from './types'

// Web Audio sound engine — generates all sound effects procedurally
// (no audio assets needed) AND supports custom uploaded MP3/WAV/OGG files
// stored as base64 data URLs in AppSettings.

type SoundName =
  | 'tick' | 'buzzIn' | 'correct' | 'wrong' | 'timeUp'
  | 'fanfare' | 'whoosh' | 'victory' | 'click' | 'score'
  | 'countdownBeep' | 'countdownEnd'

// Maps sound trigger names to the AppSettings field that holds the custom audio file
const SOUND_SETTING_MAP: Record<string, keyof AppSettings> = {
  tick: 'soundTick',
  timeUp: 'soundTimeUp',
  whoosh: 'soundShowQuestion',
  correct: 'soundCorrect',
  wrong: 'soundWrong',
  buzzIn: 'soundBuzzer',
  fanfare: 'soundRoundStart',
  victory: 'soundRoundEnd',
}

class SoundEngine {
  private ctx: AudioContext | null = null
  private enabled: Record<SoundName, boolean> = {
    tick: true, buzzIn: true, correct: true, wrong: true,
    timeUp: true, fanfare: true, whoosh: true, victory: true,
    click: true, score: true, countdownBeep: true, countdownEnd: true,
  }
  private masterEnabled = true
  private settings: Partial<AppSettings> = {}
  private customAudioCache: Map<string, HTMLAudioElement> = new Map()
  private bgMusicEl: HTMLAudioElement | null = null

  init() {
    if (typeof window === 'undefined') return
    try {
      if (!this.ctx) {
        const Ctx = window.AudioContext || (window as any).webkitAudioContext
        if (Ctx) this.ctx = new Ctx()
      }
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume()
    } catch {
      // Fail silently if AudioContext is unavailable
    }
  }

  setEnabled(name: SoundName, on: boolean) {
    this.enabled[name] = on
  }
  setMasterEnabled(on: boolean) {
    this.masterEnabled = on
  }
  isEnabled(name: SoundName) { return this.masterEnabled && this.enabled[name] }
  isMasterEnabled() { return this.masterEnabled }
  getAllEnabled() { return { ...this.enabled, master: this.masterEnabled } }

  /** Update settings (custom sounds + volumes). Called when settings change. */
  setSettings(settings: Partial<AppSettings>) {
    this.settings = settings
    // Clear the audio cache so new files are loaded
    this.customAudioCache.clear()
    // Update background music element
    this.updateBgMusic()
  }

  /** Get the effective volume for sound effects (0-1). */
  private getSfxVolume(): number {
    const master = (this.settings.masterVolume ?? 80) / 100
    const sfx = (this.settings.sfxVolume ?? 80) / 100
    return master * sfx
  }

  /** Get the effective volume for background music (0-1). */
  private getBgVolume(): number {
    const master = (this.settings.masterVolume ?? 80) / 100
    const bg = (this.settings.bgMusicVolume ?? 40) / 100
    return master * bg
  }

  /**
   * Play a custom audio file (if configured) or fall back to the
   * procedural Web Audio sound. Returns true if custom audio was played.
   */
  private playCustomOrProcedural(
    name: SoundName,
    proceduralFn: () => void
  ): void {
    const settingKey = SOUND_SETTING_MAP[name]
    if (settingKey) {
      const dataUrl = this.settings[settingKey] as string | null | undefined
      if (dataUrl) {
        this.playCustomAudio(dataUrl, this.getSfxVolume())
        return
      }
    }
    proceduralFn()
  }

  /** Play a custom audio file from a data URL. */
  private playCustomAudio(dataUrl: string, volume: number) {
    try {
      let el = this.customAudioCache.get(dataUrl)
      if (!el) {
        el = new Audio(dataUrl)
        this.customAudioCache.set(dataUrl, el)
      }
      el.currentTime = 0
      el.volume = Math.min(1, Math.max(0, volume))
      el.play().catch(() => { /* autoplay restriction */ })
    } catch {
      // Fail silently
    }
  }

  /** Start background music (looping). Called when entering idle mode. */
  startBgMusic() {
    const bgUrl = this.settings.soundBgMusic as string | null | undefined
    if (!bgUrl) return
    try {
      if (!this.bgMusicEl) {
        this.bgMusicEl = new Audio(bgUrl)
        this.bgMusicEl.loop = true
      }
      this.bgMusicEl.volume = this.getBgVolume()
      // Fade in
      this.bgMusicEl.volume = 0
      this.bgMusicEl.play().catch(() => { /* autoplay restriction */ })
      this.fadeAudio(this.bgMusicEl, this.getBgVolume(), 1000)
    } catch {
      // Fail silently
    }
  }

  /** Stop background music with a fade-out. */
  stopBgMusic() {
    if (!this.bgMusicEl) return
    try {
      this.fadeAudio(this.bgMusicEl, 0, 800, () => {
        this.bgMusicEl?.pause()
      })
    } catch {
      this.bgMusicEl?.pause()
    }
  }

  /** Smoothly fade an audio element to a target volume. */
  private fadeAudio(el: HTMLAudioElement, targetVolume: number, durationMs: number, onComplete?: () => void) {
    const startVolume = el.volume
    const startTime = performance.now()
    const animate = (now: number) => {
      const elapsed = now - startTime
      const progress = Math.min(1, elapsed / durationMs)
      el.volume = startVolume + (targetVolume - startVolume) * progress
      if (progress < 1) {
        requestAnimationFrame(animate)
      } else {
        onComplete?.()
      }
    }
    requestAnimationFrame(animate)
  }

  /** Update background music state based on settings. */
  private updateBgMusic() {
    const bgUrl = this.settings.soundBgMusic as string | null | undefined
    if (!bgUrl && this.bgMusicEl) {
      // Music was removed — stop and clean up
      this.bgMusicEl.pause()
      this.bgMusicEl = null
    } else if (bgUrl && this.bgMusicEl && this.bgMusicEl.src !== bgUrl) {
      // Music file changed — replace
      this.bgMusicEl.pause()
      this.bgMusicEl = null
    }
  }

  /**
   * Core oscillator player with optional gain ramp.
   * All Web Audio calls are wrapped in try/catch to fail silently.
   */
  private play(freq: number, dur: number, type: OscillatorType = 'sine', vol = 0.2, delay = 0, rampDown?: { start: number; end: number; duration: number }) {
    if (!this.ctx) return
    try {
      const t = this.ctx.currentTime + delay
      const osc = this.ctx.createOscillator()
      const gain = this.ctx.createGain()
      osc.type = type
      osc.frequency.value = freq
      const effectiveVol = vol * this.getSfxVolume()
      gain.gain.setValueAtTime(effectiveVol, t)
      if (rampDown) {
        const rampStart = t + (dur - rampDown.duration / 1000)
        gain.gain.setValueAtTime(effectiveVol, rampStart)
        gain.gain.linearRampToValueAtTime(0, t + dur)
      } else {
        gain.gain.exponentialRampToValueAtTime(0.001, t + dur)
      }
      osc.connect(gain)
      gain.connect(this.ctx.destination)
      osc.start(t)
      osc.stop(t + dur)
    } catch {
      // Fail silently
    }
  }

  // Public sound methods — each checks for custom audio first
  tick() { if (this.isEnabled('tick')) { this.init(); this.playCustomOrProcedural('tick', () => this.play(900, 0.04, 'sine', 0.06)) } }
  buzzIn() {
    if (!this.isEnabled('buzzIn')) return
    this.init()
    this.playCustomOrProcedural('buzzIn', () => { this.play(880, 0.12, 'square', 0.15); this.play(660, 0.08, 'square', 0.12, 0.06) })
  }
  correct() {
    if (!this.isEnabled('correct')) return
    this.init()
    this.playCustomOrProcedural('correct', () => {
      this.play(523, 0.15, 'sine', 0.2, 0)
      this.play(659, 0.15, 'sine', 0.2, 0.1)
      this.play(784, 0.3, 'sine', 0.25, 0.2)
    })
  }
  wrong() {
    if (!this.isEnabled('wrong')) return
    this.init()
    this.playCustomOrProcedural('wrong', () => {
      this.play(300, 0.25, 'sawtooth', 0.12)
      this.play(200, 0.35, 'sawtooth', 0.1, 0.12)
    })
  }
  timeUp() {
    if (!this.isEnabled('timeUp')) return
    this.init()
    this.playCustomOrProcedural('timeUp', () => {
      this.play(200, 0.4, 'square', 0.15)
      this.play(150, 0.5, 'square', 0.12, 0.15)
    })
  }
  fanfare() {
    if (!this.isEnabled('fanfare')) return
    this.init()
    this.playCustomOrProcedural('fanfare', () => {
      ;[523, 659, 784, 1047].forEach((n, i) => this.play(n, 0.3, 'sine', 0.18, i * 0.12))
    })
  }
  whoosh() {
    if (!this.isEnabled('whoosh')) return
    this.init()
    this.playCustomOrProcedural('whoosh', () => {
      if (!this.ctx) return
      try {
        const len = Math.floor(this.ctx.sampleRate * 0.25)
        const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate)
        const d = buf.getChannelData(0)
        for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len)
        const src = this.ctx.createBufferSource()
        src.buffer = buf
        const g = this.ctx.createGain()
        g.gain.value = 0.06 * this.getSfxVolume()
        const f = this.ctx.createBiquadFilter()
        f.type = 'bandpass'
        f.frequency.value = 1200
        src.connect(f); f.connect(g); g.connect(this.ctx.destination)
        src.start()
      } catch { /* fail silently */ }
    })
  }
  victory() {
    if (!this.isEnabled('victory')) return
    this.init()
    this.playCustomOrProcedural('victory', () => {
      ;[523, 659, 784, 1047, 784, 1047, 1319].forEach((n, i) =>
        this.play(n, 0.25, 'sine', 0.2, i * 0.15)
      )
    })
  }
  click() { if (this.isEnabled('click')) { this.init(); this.play(1200, 0.03, 'sine', 0.05) } }
  score() {
    if (!this.isEnabled('score')) return
    this.init()
    this.play(880, 0.08, 'triangle', 0.15)
    this.play(1175, 0.12, 'triangle', 0.18, 0.08)
  }

  /* ============================================================
     FEATURE 2 — Countdown timer audio beeps
     ============================================================ */

  countdownBeep() {
    if (!this.isEnabled('countdownBeep')) return
    this.init()
    // Use custom tick sound if configured, otherwise procedural
    const tickSetting = this.settings.soundTick as string | null | undefined
    if (tickSetting) {
      this.playCustomAudio(tickSetting, this.getSfxVolume())
    } else {
      this.play(880, 0.12, 'sine', 0.4)
    }
  }

  countdownEnd() {
    if (!this.isEnabled('countdownEnd')) return
    this.init()
    // Use custom time-up sound if configured
    const timeUpSetting = this.settings.soundTimeUp as string | null | undefined
    if (timeUpSetting) {
      this.playCustomAudio(timeUpSetting, this.getSfxVolume())
    } else {
      this.play(440, 0.4, 'sine', 0.5, 0, { start: 0.5, end: 0, duration: 200 })
    }
  }
}

export const sound = new SoundEngine()
export type { SoundName }

/* ============================================================
   FEATURE 2 — useTimerBeeps hook
   Plays 1 beep per second at t=5,4,3,2,1 and a longer end beep at t=0.
   Gated by the `enableSoundEffects` setting.
   ============================================================ */
export function useTimerBeeps(
  timerRemaining: number,
  timerRunning: boolean,
  enableSoundEffects: boolean
) {
  const prevRemainingRef = useRef<number>(timerRemaining)
  const prevRunningRef = useRef<boolean>(timerRunning)

  useEffect(() => {
    if (!enableSoundEffects) {
      prevRemainingRef.current = timerRemaining
      prevRunningRef.current = timerRunning
      return
    }

    const prev = prevRemainingRef.current
    const prevRunning = prevRunningRef.current

    // Detect transition to 0 (timer ended)
    if (timerRunning === false && prevRunning === true && prev <= 1) {
      sound.countdownEnd()
    }
    // Detect crossing into 5,4,3,2,1 while running
    else if (timerRunning && timerRemaining !== prev) {
      if (timerRemaining >= 1 && timerRemaining <= 5 && prev > timerRemaining) {
        sound.countdownBeep()
      }
    }

    prevRemainingRef.current = timerRemaining
    prevRunningRef.current = timerRunning
  }, [timerRemaining, timerRunning, enableSoundEffects])
}
