'use client'

import { useState } from 'react'
import {
  Tv, ShieldCheck, Info, AlertTriangle, RotateCcw, Save, ChevronDown,
  Clock, Music, Upload, Volume2,
} from 'lucide-react'
import { GlassCard, PremiumButton } from '../shared'
import { useQuizState } from '@/lib/use-quiz-state'
import { makeEmit } from '@/lib/emit-compat'
import { sound } from '@/lib/sound'
import { useSettings, readFileAsDataUrl } from '@/lib/settings'
import { FieldLabel, PremiumInput } from './shared'
import type { AppSettings } from '@/lib/types'

/* ============================================================
   ACCORDION SECTION — reusable collapsible for SettingsTab
   ============================================================ */
function AccordionSection({
  icon: Icon, title, subtitle, defaultOpen = false, children,
}: {
  icon: any
  title: string
  subtitle: string
  defaultOpen?: boolean
  children: React.ReactNode
}) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <GlassCard className="overflow-hidden animate-fade-in">
      <button
        type="button"
        onClick={() => { sound.click(); setOpen(o => !o) }}
        className="qb-ripple w-full flex items-center gap-3 p-4 hover:bg-white/5 transition-all text-left"
      >
        <div className="w-9 h-9 rounded-lg qb-grad-blue flex items-center justify-center flex-shrink-0 shadow-lg shadow-blue-500/20">
          <Icon className="w-4 h-4 text-white" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="font-display font-bold text-sm text-white">{title}</div>
          <div className="text-xs text-slate-400 truncate">{subtitle}</div>
        </div>
        <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform duration-300 flex-shrink-0 ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="px-4 pb-4 pt-3 space-y-4 border-t qb-border-default animate-fade-in">
          {children}
        </div>
      )}
    </GlassCard>
  )
}

/* ============================================================
   TOGGLE — premium pill switch
   ============================================================ */
function Toggle({
  checked, onChange, label, description,
}: {
  checked: boolean
  onChange: (v: boolean) => void
  label: string
  description?: string
}) {
  return (
    <div className="flex items-center gap-4 p-4 rounded-xl qb-bg-card border qb-border-default">
      <div className="flex-1 min-w-0">
        <div className="font-semibold text-sm text-white">{label}</div>
        {description && <div className="text-xs text-slate-400 mt-0.5 leading-relaxed">{description}</div>}
      </div>
      <button
        type="button"
        onClick={() => { sound.click(); onChange(!checked) }}
        className="qb-ripple relative w-14 h-8 rounded-full transition-all duration-300 flex-shrink-0"
        style={{
          background: checked ? 'rgba(16, 185, 129, 0.3)' : 'rgba(100, 116, 139, 0.3)',
          border: `1px solid ${checked ? 'rgba(16, 185, 129, 0.5)' : 'rgba(100, 116, 139, 0.4)'}`,
        }}
        aria-label={label}
        aria-pressed={checked}
      >
        <span
          className="absolute top-1/2 -translate-y-1/2 w-6 h-6 rounded-full transition-all duration-300 shadow-md"
          style={{
            left: checked ? 'calc(100% - 28px)' : '4px',
            background: checked ? '#10B981' : '#64748B',
            boxShadow: checked ? '0 0 12px rgba(16, 185, 129, 0.6)' : 'none',
          }}
        />
      </button>
    </div>
  )
}

/* ============================================================
   TIMER SETTINGS FIELDS — per-round + per-type durations (seconds)
   ============================================================ */
type TimerNumericKey =
  | 'timerRound1Text' | 'timerRound1Image'
  | 'timerRound2Text' | 'timerRound2Image'
  | 'timerRound3Text' | 'timerRound4Oral'
  | 'timerClincher' | 'gracePeriod'

const TIMER_FIELDS: { key: TimerNumericKey; label: string; min: number; max: number }[] = [
  { key: 'timerRound1Text', label: 'Round 1 — Text MC (sec)', min: 5, max: 300 },
  { key: 'timerRound1Image', label: 'Round 1 — Image ID (sec)', min: 5, max: 300 },
  { key: 'timerRound2Text', label: 'Round 2 — Text MC (sec)', min: 5, max: 300 },
  { key: 'timerRound2Image', label: 'Round 2 — Image ID (sec)', min: 5, max: 300 },
  { key: 'timerRound3Text', label: 'Round 3 — Difficult (sec)', min: 5, max: 300 },
  { key: 'timerRound4Oral', label: 'Final Round — Oral (sec)', min: 5, max: 300 },
  { key: 'timerClincher', label: 'Clincher — Tie-Breaker (sec)', min: 5, max: 300 },
  { key: 'gracePeriod', label: 'Grace Period (sec)', min: 0, max: 30 },
]

/* ============================================================
   AUDIO SETTINGS — sound upload slots + volume sliders
   ============================================================ */
type SoundKey =
  | 'soundTick' | 'soundTimeUp' | 'soundShowQuestion'
  | 'soundCorrect' | 'soundWrong' | 'soundBuzzer'
  | 'soundRoundStart' | 'soundRoundEnd' | 'soundBgMusic'

const SOUND_SLOTS: { key: SoundKey; label: string }[] = [
  { key: 'soundTick', label: 'Timer Tick' },
  { key: 'soundTimeUp', label: "Time's Up" },
  { key: 'soundShowQuestion', label: 'Show Question' },
  { key: 'soundCorrect', label: 'Correct Answer' },
  { key: 'soundWrong', label: 'Wrong Answer' },
  { key: 'soundBuzzer', label: 'Buzzer' },
  { key: 'soundRoundStart', label: 'Round Start' },
  { key: 'soundRoundEnd', label: 'Round End' },
  { key: 'soundBgMusic', label: 'Background Music' },
]

type VolumeKey = 'masterVolume' | 'sfxVolume' | 'bgMusicVolume'

const VOLUME_SLIDERS: { key: VolumeKey; label: string }[] = [
  { key: 'masterVolume', label: 'Master Volume' },
  { key: 'sfxVolume', label: 'Sound Effects Volume' },
  { key: 'bgMusicVolume', label: 'Background Music Volume' },
]

const MAX_SOUND_BYTES = 5 * 1024 * 1024 // 5 MB upload limit per sound file

/** Clamp an integer into [min, max]. NaN/empty falls back to min. */
function clampInt(v: number, min: number, max: number): number {
  if (Number.isNaN(v)) return min
  return Math.max(min, Math.min(max, Math.round(v)))
}

/** Truncate a long filename, preserving the extension if short enough. */
function truncateFilename(name: string, max = 32): string {
  if (name.length <= max) return name
  const dot = name.lastIndexOf('.')
  if (dot > 0 && name.length - dot <= 8) {
    const ext = name.slice(dot)
    const base = name.slice(0, dot)
    const keep = Math.max(1, max - ext.length - 1)
    return base.slice(0, keep) + '…' + ext
  }
  return name.slice(0, max - 1) + '…'
}

/** Derive a short label like "MP3 audio" from a data URL's MIME prefix. */
function describeDataUrl(dataUrl: string): string {
  const match = dataUrl.match(/^data:([^;]+);base64/)
  if (!match) return 'Custom audio file'
  const map: Record<string, string> = {
    'audio/mpeg': 'MP3 audio',
    'audio/mp3': 'MP3 audio',
    'audio/wav': 'WAV audio',
    'audio/wave': 'WAV audio',
    'audio/x-wav': 'WAV audio',
    'audio/ogg': 'OGG audio',
    'audio/mp4': 'MP4 audio',
    'audio/aac': 'AAC audio',
    'audio/webm': 'WebM audio',
    'audio/flac': 'FLAC audio',
  }
  return map[match[1]] || `Custom ${match[1]} file`
}

/* ============================================================
   SETTINGS TAB — Timer, Audio, Display & System settings
   ============================================================ */
export function SettingsTab({ notify }: { notify: (m: string, t?: any) => void }) {
  const { state, emit: rawEmit } = useQuizState()
  const emit = makeEmit(rawEmit)
  const { settings, update, reset, markSaved, isDirty } = useSettings(state.settings)

  // Filename + error tracking for audio uploads (kept in component state so the
  // original filename can be shown next to the data URL preview). Keys are
  // populated on demand — uninitialised slots are simply absent.
  const [soundFileNames, setSoundFileNames] = useState<Partial<Record<SoundKey, string>>>({})
  const [soundErrors, setSoundErrors] = useState<Partial<Record<SoundKey, string>>>({})

  const handleSoundUpload = async (key: SoundKey, file: File) => {
    if (!file.type.startsWith('audio/')) {
      setSoundErrors(prev => ({ ...prev, [key]: 'Please choose an audio file.' }))
      return
    }
    if (file.size > MAX_SOUND_BYTES) {
      const mb = (file.size / 1024 / 1024).toFixed(1)
      setSoundErrors(prev => ({ ...prev, [key]: `File is too large (${mb} MB). Maximum is 5 MB.` }))
      return
    }
    try {
      const dataUrl = await readFileAsDataUrl(file)
      setSoundErrors(prev => {
        const next = { ...prev }
        next[key] = ''
        return next
      })
      setSoundFileNames(prev => {
        const next = { ...prev }
        next[key] = file.name
        return next
      })
      update({ [key]: dataUrl } as Partial<AppSettings>)
    } catch {
      setSoundErrors(prev => {
        const next = { ...prev }
        next[key] = 'Failed to read file. Please try a different audio file.'
        return next
      })
    }
  }

  const handleSoundReset = (key: SoundKey) => {
    sound.click()
    setSoundErrors(prev => {
      const next = { ...prev }
      next[key] = ''
      return next
    })
    setSoundFileNames(prev => {
      const next = { ...prev }
      next[key] = ''
      return next
    })
    update({ [key]: null } as Partial<AppSettings>)
  }

  const handleSave = () => {
    emit.setSettings(settings)
    markSaved()
    notify('Settings saved and synced to all panels', 'success')
  }

  const handleReset = () => {
    if (!confirm('Restore all settings to their default values? This will overwrite your current settings.')) return
    const fresh = reset()
    emit.setSettings(fresh)
    notify('Settings restored to defaults', 'info')
  }

  const handleClearBuzzLog = () => {
    if (!confirm('Clear all activity log entries? This cannot be undone.')) return
    emit.clearBuzzLog()
    notify('Activity log cleared', 'info')
  }

  const handleResetScores = () => {
    if (!confirm('Reset ALL participant scores to 0?')) return
    emit.resetScores()
    notify('All scores reset to 0', 'info')
  }

  const handleResetCompetition = () => {
    if (!confirm('Reset the ENTIRE competition? This clears questions, marks, rounds and scores.')) return
    emit.resetCompetition()
    notify('Competition has been reset', 'info')
  }

  return (
    <div className="space-y-4 max-w-5xl">
      <div className="animate-fade-in mb-2">
        <h2 className="font-display text-3xl font-bold qb-text-gradient mb-1">App Settings</h2>
        <p className="text-sm text-slate-400">Display &amp; system behaviour. Changes auto-save locally — click Save to sync all panels.</p>
      </div>

      {/* ---------- Timer Settings ---------- */}
      <AccordionSection icon={Clock} title="Timer Settings" subtitle="Per-round countdown durations" defaultOpen>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {TIMER_FIELDS.map(field => (
            <div key={field.key}>
              <FieldLabel>{field.label}</FieldLabel>
              <PremiumInput
                type="number"
                min={field.min}
                max={field.max}
                value={settings[field.key]}
                onChange={(e) => {
                  const n = Number(e.target.value)
                  if (!Number.isNaN(n)) update({ [field.key]: n } as Partial<AppSettings>)
                }}
                onBlur={(e) => {
                  const n = clampInt(Number(e.target.value), field.min, field.max)
                  update({ [field.key]: n } as Partial<AppSettings>)
                }}
              />
            </div>
          ))}
        </div>
        <Toggle
          label="Auto-advance after timer ends"
          description="When on, the next question is shown automatically when the countdown reaches zero."
          checked={settings.autoAdvance}
          onChange={(v) => update({ autoAdvance: v })}
        />
      </AccordionSection>

      {/* ---------- Audio Settings ---------- */}
      <AccordionSection icon={Music} title="Audio Settings" subtitle="Custom sound effects & volumes">
        <div className="space-y-3">
          {SOUND_SLOTS.map(slot => {
            const value = settings[slot.key]
            const fileName = soundFileNames[slot.key]
            const error = soundErrors[slot.key]
            return (
              <div key={slot.key} className="p-3 rounded-xl qb-bg-card border qb-border-default">
                <div className="flex items-center justify-between flex-wrap gap-2 mb-2">
                  <div className="font-semibold text-sm text-white flex items-center gap-2 min-w-0">
                    <Volume2 className="w-3.5 h-3.5 text-blue-300 flex-shrink-0" />
                    <span className="truncate">{slot.label}</span>
                  </div>
                  <label className="qb-ripple cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg qb-grad-blue text-white text-xs font-semibold hover:shadow-lg hover:shadow-blue-500/25 transition-all flex-shrink-0">
                    <Upload className="w-3.5 h-3.5" />
                    Upload
                    <input
                      type="file"
                      accept="audio/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0]
                        if (f) void handleSoundUpload(slot.key, f)
                        e.target.value = ''
                      }}
                    />
                  </label>
                </div>
                {error ? (
                  <div className="text-xs text-red-400 flex items-center gap-1.5">
                    <AlertTriangle className="w-3 h-3 flex-shrink-0" />
                    <span>{error}</span>
                  </div>
                ) : value ? (
                  <div className="space-y-2">
                    <div className="text-xs text-emerald-300 flex items-center gap-1.5 min-w-0">
                      <span className="w-2 h-2 rounded-full bg-emerald-400 flex-shrink-0" />
                      <span className="truncate">{fileName ? truncateFilename(fileName) : describeDataUrl(value)}</span>
                    </div>
                    <audio controls src={value} className="w-full" style={{ height: '36px' }} />
                    <button
                      type="button"
                      onClick={() => handleSoundReset(slot.key)}
                      className="qb-ripple text-xs text-slate-400 hover:text-red-400 transition-colors inline-flex items-center gap-1"
                    >
                      <RotateCcw className="w-3 h-3" />
                      Reset to Default
                    </button>
                  </div>
                ) : (
                  <div className="text-xs text-slate-500 flex items-center gap-1.5">
                    <Info className="w-3 h-3 flex-shrink-0" />
                    <span>Using default procedural sound</span>
                  </div>
                )}
              </div>
            )
          })}
        </div>

        <div className="pt-3 mt-2 border-t qb-border-default">
          <div className="text-[10px] uppercase tracking-widest text-blue-300 font-semibold mb-3 flex items-center gap-1.5">
            <Volume2 className="w-3 h-3" />
            Volume Levels
          </div>
          <div className="space-y-4">
            {VOLUME_SLIDERS.map(slider => (
              <div key={slider.key}>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs uppercase tracking-widest text-slate-500 font-semibold">{slider.label}</span>
                  <span className="text-xs font-semibold text-white tabular-nums">{settings[slider.key]}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={settings[slider.key]}
                  onChange={(e) => update({ [slider.key]: clampInt(Number(e.target.value), 0, 100) } as Partial<AppSettings>)}
                  className="w-full h-2 rounded-full appearance-none cursor-pointer qb-bg-card border qb-border-default"
                  style={{ accentColor: '#3B82F6' }}
                />
              </div>
            ))}
          </div>
        </div>
      </AccordionSection>

      {/* ---------- Display Settings ---------- */}
      <AccordionSection icon={Tv} title="Display Settings" subtitle="Audience font, theme, confetti & sound" defaultOpen>
        <div>
          <FieldLabel>Audience Display Font Size</FieldLabel>
          <div className="inline-flex p-1 rounded-xl qb-bg-card border qb-border-default">
            {(['small', 'medium', 'large'] as const).map(size => (
              <button
                key={size}
                type="button"
                onClick={() => update({ audienceFontSize: size })}
                className={`px-5 py-1.5 rounded-lg text-xs font-semibold capitalize transition-all ${
                  settings.audienceFontSize === size
                    ? 'qb-grad-blue text-white shadow-lg shadow-blue-500/25'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {size}
              </button>
            ))}
          </div>
        </div>

        <div>
          <FieldLabel>Audience Display Theme</FieldLabel>
          <div className="inline-flex p-1 rounded-xl qb-bg-card border qb-border-default">
            <button
              type="button"
              onClick={() => update({ audienceTheme: 'dark' })}
              className={`px-6 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                settings.audienceTheme === 'dark'
                  ? 'qb-grad-blue text-white shadow-lg shadow-blue-500/25'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Dark
            </button>
            <button
              type="button"
              onClick={() => update({ audienceTheme: 'light' })}
              className={`px-6 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                settings.audienceTheme === 'light'
                  ? 'bg-gradient-to-r from-amber-400 to-amber-500 text-white shadow-lg shadow-amber-500/25'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Light
            </button>
          </div>
          <div className="text-xs text-slate-500 mt-1.5 flex items-center gap-1.5">
            <Info className="w-3 h-3 flex-shrink-0" />
            <span>Light theme is optimized for outdoor use on bright LED screens in daylight.</span>
          </div>
        </div>

        <Toggle
          label="Confetti on Correct Answer"
          description="When on, a confetti burst plays whenever a contestant answers correctly."
          checked={settings.confettiOnCorrect}
          onChange={(v) => update({ confettiOnCorrect: v })}
        />

        <Toggle
          label="Sound Effects"
          description="Play countdown beeps during the last 5 seconds of the timer, plus buzz/score sounds."
          checked={settings.enableSoundEffects}
          onChange={(v) => update({ enableSoundEffects: v })}
        />
      </AccordionSection>

      {/* ---------- System Settings ---------- */}
      <AccordionSection icon={ShieldCheck} title="System Settings" subtitle="Session PIN & danger zone">
        <div>
          <FieldLabel>Session PIN (4 digits)</FieldLabel>
          <PremiumInput
            value={settings.sessionPin}
            maxLength={4}
            inputMode="numeric"
            onChange={(e) => update({ sessionPin: e.target.value.replace(/\D/g, '').slice(0, 4) })}
            placeholder="Leave empty for no PIN"
          />
          <div className="text-xs text-slate-500 mt-1.5 flex items-center gap-1.5">
            <Info className="w-3 h-3 flex-shrink-0" />
            <span>Leave empty for no PIN. Audience Display will prompt for this PIN before showing controls.</span>
          </div>
        </div>

        {/* Danger zone */}
        <div className="pt-2 border-t qb-border-default">
          <div className="text-[10px] uppercase tracking-widest text-red-400 font-semibold mb-3 flex items-center gap-1.5">
            <AlertTriangle className="w-3 h-3" />
            Danger Zone
          </div>
          <div className="flex flex-wrap gap-3">
            <PremiumButton variant="secondary" icon={RotateCcw} onClick={handleClearBuzzLog}>
              Clear Activity Log
            </PremiumButton>
            <PremiumButton variant="warning" icon={RotateCcw} onClick={handleResetScores}>
              Reset All Scores
            </PremiumButton>
            <PremiumButton variant="danger" icon={AlertTriangle} onClick={handleResetCompetition}>
              Reset Entire Competition
            </PremiumButton>
          </div>
        </div>
      </AccordionSection>

      {/* ---------- Sticky save bar ---------- */}
      <div className="sticky bottom-0 z-10 mt-4 py-3 px-4 -mx-4 qb-glass-strong border-t qb-border-default rounded-xl">
        <div className="flex items-center gap-3 flex-wrap">
          <span className={`text-xs hidden sm:flex items-center gap-1.5 mr-auto ${isDirty ? 'text-amber-300' : 'text-slate-500'}`}>
            {isDirty ? (
              <>
                <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
                Unsaved changes — click Save to sync.
              </>
            ) : (
              <>
                <Info className="w-3 h-3 flex-shrink-0" />
                All changes saved and synced.
              </>
            )}
          </span>
          <div className="flex gap-2 ml-auto">
            <PremiumButton variant="ghost" icon={RotateCcw} onClick={handleReset}>
              Restore Defaults
            </PremiumButton>
            <PremiumButton
              variant={isDirty ? 'primary' : 'secondary'}
              icon={Save}
              onClick={handleSave}
            >
              {isDirty ? 'Save Settings' : 'Saved ✓'}
            </PremiumButton>
          </div>
        </div>
      </div>
    </div>
  )
}
