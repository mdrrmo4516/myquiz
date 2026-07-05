'use client'

import { useEffect, useRef, useState, useCallback } from 'react'
import type { AppSettings, CompetitionState, BuzzLogEntry, Participant, Question } from './types'
import { DEFAULT_SETTINGS } from './types'
import { logger } from './logger'

const log = logger('settings')

/* ============================================================
   SETTINGS LOCAL STORAGE PERSISTENCE
   ============================================================ */

const SETTINGS_KEY = 'quizbee_settings_v1'
const AUTOSAVE_KEY = 'quizbee_autosave_v1'
const AUTOSAVE_INTERVAL_MS = 2 * 60 * 1000 // 2 minutes

export function loadSettingsFromStorage(): AppSettings {
  if (typeof window === 'undefined') return { ...DEFAULT_SETTINGS }
  try {
    const raw = localStorage.getItem(SETTINGS_KEY)
    if (!raw) return { ...DEFAULT_SETTINGS }
    const parsed = JSON.parse(raw)
    // Only keep keys that exist in the current AppSettings schema —
    // drops stale fields from older versions (e.g. removed orphaned settings).
    const merged = { ...DEFAULT_SETTINGS }
    const validKeys = new Set(Object.keys(DEFAULT_SETTINGS))
    for (const k of Object.keys(parsed)) {
      if (validKeys.has(k) && parsed[k] !== undefined) {
        (merged as Record<string, unknown>)[k] = parsed[k]
      }
    }
    return merged
  } catch {
    return { ...DEFAULT_SETTINGS }
  }
}

export function saveSettingsToStorage(settings: AppSettings) {
  if (typeof window === 'undefined') return
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
  } catch (e) {
    log.error({ err: e }, 'failed to save settings to localStorage')
  }
}

/* ============================================================
   USE SETTINGS HOOK — syncs localStorage ↔ server state
   ============================================================
   Design:
   - Local state is the single source of truth for the UI.
   - localStorage is the persistence layer (auto-saved on every update).
   - Server state is synced ONLY when explicitly saved (via "Save Settings"
     button) or when another panel broadcasts a change.
   - We track a "dirty" flag: while the user has unsaved local edits, we
     do NOT overwrite local state from server polls. This prevents the
     "input reverts every 1.5s" bug.
   ============================================================ */
export function useSettings(serverSettings?: AppSettings) {
  const [settings, setSettings] = useState<AppSettings>(() => loadSettingsFromStorage())
  const [lastSavedJson, setLastSavedJson] = useState<string>(() => JSON.stringify(loadSettingsFromStorage()))
  const [serverJson, setServerJson] = useState<string>('')

  // Track the latest server settings as a JSON string (for cheap comparison).
  // We only sync FROM server → local when:
  //   1. We have no local dirty edits (lastSavedJson === current settings JSON), AND
  //   2. The server settings differ from what we last saved
  const incomingJson = serverSettings ? JSON.stringify(serverSettings) : ''
  if (incomingJson && incomingJson !== serverJson) {
    setServerJson(incomingJson)
    // Only accept server settings if our local copy matches what we last
    // saved (i.e., no unsaved edits). Otherwise the user is mid-edit and
    // we must not clobber their input.
    const currentJson = JSON.stringify(settings)
    if (currentJson === lastSavedJson && incomingJson !== lastSavedJson) {
      setSettings(serverSettings!)
      setLastSavedJson(incomingJson)
      saveSettingsToStorage(serverSettings!)
    }
  }

  const update = useCallback((patch: Partial<AppSettings>) => {
    setSettings(prev => {
      const next = { ...prev, ...patch }
      saveSettingsToStorage(next)
      return next
    })
  }, [])

  const reset = useCallback(() => {
    const fresh = { ...DEFAULT_SETTINGS }
    saveSettingsToStorage(fresh)
    setSettings(fresh)
    setLastSavedJson(JSON.stringify(fresh))
    return fresh
  }, [])

  /** Mark current settings as "saved" (synced to server). Call this after
   *  emitting SET_SETTINGS so subsequent server polls don't re-trigger a
   *  merge. */
  const markSaved = useCallback(() => {
    setLastSavedJson(JSON.stringify(settings))
  }, [settings])

  const isDirty = JSON.stringify(settings) !== lastSavedJson

  return { settings, update, reset, markSaved, isDirty }
}

/* ============================================================
   AUTO-SAVE COMPETITION STATE TO LOCALSTORAGE
   Saves every 2 minutes + on unmount. Shows last-saved timestamp.
   ============================================================ */
export function useAutoSave(state: CompetitionState) {
  const [lastSaved, setLastSaved] = useState<Date | null>(null)
  const stateRef = useRef(state)

  // Keep the ref in sync via an effect (not during render).
  useEffect(() => {
    stateRef.current = state
  }, [state])

  const save = useCallback(() => {
    if (typeof window === 'undefined') return
    try {
      const snapshot = {
        ...stateRef.current,
        savedAt: new Date().toISOString(),
      }
      localStorage.setItem(AUTOSAVE_KEY, JSON.stringify(snapshot))
      setLastSaved(new Date())
    } catch (e) {
      log.error({ err: e }, 'autosave failed')
    }
  }, [])

  // Restore last-saved timestamp on mount
  useEffect(() => {
    if (typeof window === 'undefined') return
    try {
      const raw = localStorage.getItem(AUTOSAVE_KEY)
      if (raw) {
        const parsed = JSON.parse(raw)
        if (parsed.savedAt) {
          const d = new Date(parsed.savedAt)
          Promise.resolve().then(() => setLastSaved(d))
        }
      }
    } catch {}
  }, [])

  // Auto-save every 2 minutes
  useEffect(() => {
    const interval = setInterval(save, AUTOSAVE_INTERVAL_MS)
    // Also save on unmount / page hide
    const onHide = () => save()
    window.addEventListener('beforeunload', onHide)
    return () => {
      clearInterval(interval)
      window.removeEventListener('beforeunload', onHide)
      save()
    }
  }, [save])

  return { lastSaved, saveNow: save }
}

export function getAutoSaveSnapshot(): { state: CompetitionState; savedAt: string } | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = localStorage.getItem(AUTOSAVE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    return { state: parsed, savedAt: parsed.savedAt }
  } catch {
    return null
  }
}

/* ============================================================
   EXPORT UTILITIES
   ============================================================ */

/** Download a blob as a file */
export function downloadBlob(data: string | Blob, filename: string, mime = 'text/plain') {
  if (typeof window === 'undefined') return
  const blob = typeof data === 'string' ? new Blob([data], { type: mime }) : data
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** Convert array of objects to CSV */
export function toCSV(rows: Record<string, any>[], headers?: string[]): string {
  if (rows.length === 0) return headers ? headers.join(',') + '\n' : ''
  const cols = headers || Object.keys(rows[0])
  const escape = (v: any) => {
    const s = v === null || v === undefined ? '' : String(v)
    if (s.includes(',') || s.includes('"') || s.includes('\n')) {
      return '"' + s.replace(/"/g, '""') + '"'
    }
    return s
  }
  const headerLine = cols.join(',')
  const dataLines = rows.map(r => cols.map(c => escape(r[c])).join(','))
  return [headerLine, ...dataLines].join('\n')
}

/** Export competition log as CSV */
export function exportBuzzLogCSV(buzzLog: BuzzLogEntry[]) {
  const rows = buzzLog.map(e => ({
    timestamp: new Date(e.timestamp).toLocaleString(),
    round: e.round,
    participant: e.participantName,
    question: e.questionText.slice(0, 80),
    result: e.correct === null ? 'Pending' : e.correct ? 'Correct' : 'Wrong',
    points: e.points,
  }))
  const csv = toCSV(rows, ['timestamp', 'round', 'participant', 'question', 'result', 'points'])
  downloadBlob(csv, `competition-log-${Date.now()}.csv`, 'text/csv')
}

/** Export question bank as CSV */
export function exportQuestionsCSV(questions: Question[]) {
  const rows = questions.map(q => ({
    category: q.categoryName,
    question: q.text,
    tagalog: q.tagalog || '',
    optionA: q.options[0]?.text || '',
    optionB: q.options[1]?.text || '',
    optionC: q.options[2]?.text || '',
    optionD: q.options[3]?.text || '',
    correctAnswer: String.fromCharCode(65 + q.correctAnswer),
    points: q.points,
    used: q.used ? 'Yes' : 'No',
    difficulty: q.difficulty || 'average',
  }))
  const csv = toCSV(rows, ['category', 'question', 'tagalog', 'optionA', 'optionB', 'optionC', 'optionD', 'correctAnswer', 'points', 'used', 'difficulty'])
  downloadBlob(csv, `question-bank-${Date.now()}.csv`, 'text/csv')
}

/** Export final results as a printable HTML "PDF" (opens print dialog) */
export function exportResultsPDF(state: CompetitionState) {
  // Group by school for the PDF report
  const schoolMap: Record<string, { score: number; students: any[] }> = {}
  state.participants.forEach(p => {
    const school = p.team || p.school || p.name
    if (!schoolMap[school]) schoolMap[school] = { score: p.score, students: [] }
    schoolMap[school].students.push(p)
    schoolMap[school].score = p.score
  })
  const sorted = Object.entries(schoolMap)
    .map(([name, data]) => ({ schoolName: name, ...data }))
    .sort((a, b) => b.score - a.score)
  
  const now = new Date().toLocaleString()

  const html = `<!DOCTYPE html>
<html><head><meta charset="utf-8">
<title>${state.title} — Results</title>
<style>
  @page { size: A4; margin: 20mm; }
  * { box-sizing: border-box; }
  body { font-family: 'Inter', -apple-system, system-ui, sans-serif; color: #0f172a; margin: 0; padding: 40px; }
  .header { text-align: center; margin-bottom: 40px; border-bottom: 3px solid #3B82F6; padding-bottom: 20px; }
  .header h1 { font-size: 28px; margin: 0 0 8px; color: #1e293b; }
  .header .sub { font-size: 14px; color: #64748b; }
  .header .meta { font-size: 12px; color: #94a3b8; margin-top: 8px; }
  .section { margin-bottom: 32px; }
  .section h2 { font-size: 18px; color: #1e293b; border-bottom: 1px solid #e2e8f0; padding-bottom: 8px; margin: 0 0 16px; }
  table { width: 100%; border-collapse: collapse; font-size: 13px; }
  th { background: #1e293b; color: #fff; padding: 10px 12px; text-align: left; font-weight: 600; }
  td { padding: 10px 12px; border-bottom: 1px solid #e2e8f0; }
  tr:nth-child(even) td { background: #f8fafc; }
  .rank { font-weight: 700; font-size: 16px; }
  .rank-1 { color: #F59E0B; }
  .rank-2 { color: #94a3b8; }
  .rank-3 { color: #D97706; }
  .score { font-weight: 700; font-size: 15px; }
  .footer { margin-top: 40px; text-align: center; font-size: 11px; color: #94a3b8; border-top: 1px solid #e2e8f0; padding-top: 16px; }
  .badge { display: inline-block; padding: 2px 8px; border-radius: 4px; font-size: 11px; font-weight: 600; }
  .badge-correct { background: #d1fae5; color: #065f46; }
  .badge-wrong { background: #fee2e2; color: #991b1b; }
  .students { font-size: 11px; color: #64748b; margin-top: 2px; }
  @media print { body { padding: 0; } }
</style>
</head><body>
  <div class="header">
    <h1>${state.title}</h1>
    <div class="sub">${state.subtitle}</div>
    <div class="meta">Generated: ${now} · ${sorted.length} schools · ${state.questions.filter(q => q.used).length} questions asked</div>
  </div>

  <div class="section">
    <h2>School Rankings</h2>
    <table>
      <thead><tr><th>Rank</th><th>School</th><th>Students</th><th>Score</th></tr></thead>
      <tbody>
        ${sorted.map((s, i) => `
          <tr>
            <td><span class="rank rank-${i + 1 <= 3 ? i + 1 : 'x'}">${i + 1}</span></td>
            <td><strong>${s.schoolName}</strong></td>
            <td><div class="students">${s.students.map((st: any) => st.name).join(', ')}</div></td>
            <td><span class="score">${s.score}</span></td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  </div>

  ${state.buzzLog.length > 0 ? `
  <div class="section">
    <h2>Competition Log (${state.buzzLog.length} events)</h2>
    <table>
      <thead><tr><th>Time</th><th>Round</th><th>Participant</th><th>Question</th><th>Result</th><th>Points</th></tr></thead>
      <tbody>
        ${state.buzzLog.slice(-30).map(e => `
          <tr>
            <td>${new Date(e.timestamp).toLocaleTimeString()}</td>
            <td>R${e.round}</td>
            <td>${e.participantName}</td>
            <td>${e.questionText.slice(0, 50)}${e.questionText.length > 50 ? '…' : ''}</td>
            <td>${e.correct === null ? '—' : e.correct ? '<span class="badge badge-correct">Correct</span>' : '<span class="badge badge-wrong">Wrong</span>'}</td>
            <td>${e.points > 0 ? '+' : ''}${e.points}</td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  </div>
  ` : ''}

  <div class="footer">
    Quiz Bee Competition System · Generated ${now}
  </div>
</body></html>`

  // Open in a new window and trigger print dialog
  const win = window.open('', '_blank')
  if (win) {
    win.document.write(html)
    win.document.close()
    setTimeout(() => {
      win.focus()
      win.print()
    }, 500)
  } else {
    // Fallback: download as HTML
    downloadBlob(html, `results-${Date.now()}.html`, 'text/html')
  }
}

/** Export full backup as JSON (state + settings + buzzLog) */
export function exportBackupJSON(state: CompetitionState) {
  const backup = {
    version: 2,
    exportedAt: new Date().toISOString(),
    state: {
      title: state.title,
      subtitle: state.subtitle,
      status: state.status,
      round: state.round,
      participants: state.participants,
      questions: state.questions,
      categories: state.categories,
      buzzLog: state.buzzLog,
      settings: state.settings,
    },
  }
  downloadBlob(JSON.stringify(backup, null, 2), `quizbee-backup-${Date.now()}.json`, 'application/json')
}

/** Parse a backup JSON file and return the state parts */
export function parseBackupJSON(json: string): {
  state?: any
  settings?: AppSettings
  participants?: Participant[]
  questions?: Question[]
  categories?: any[]
  buzzLog?: BuzzLogEntry[]
} | null {
  try {
    const parsed = JSON.parse(json)
    // Support both v1 (flat) and v2 (nested under state) formats
    const statePart = parsed.state || parsed
    return {
      state: statePart,
      settings: statePart.settings,
      participants: statePart.participants,
      questions: statePart.questions,
      categories: statePart.categories,
      buzzLog: statePart.buzzLog,
    }
  } catch {
    return null
  }
}

/** Parse CSV text for bulk participant import */
export function parseParticipantsCSV(csv: string): { name: string; team: string; school: string }[] {
  const lines = csv.trim().split(/\r?\n/)
  if (lines.length < 2) return []
  // Detect delimiter (comma or tab)
  const delim = lines[0].includes('\t') ? '\t' : ','
  const headers = lines[0].split(delim).map(h => h.trim().toLowerCase().replace(/^"|"$/g, ''))
  const nameIdx = headers.findIndex(h => h.includes('name') || h === 'participant')
  const teamIdx = headers.findIndex(h => h.includes('team'))
  const schoolIdx = headers.findIndex(h => h.includes('school') || h.includes('barangay'))
  const result: { name: string; team: string; school: string }[] = []
  for (let i = 1; i < lines.length; i++) {
    const parts = lines[i].split(delim).map(p => p.trim().replace(/^"|"$/g, ''))
    const name = nameIdx >= 0 ? parts[nameIdx] : parts[0]
    if (!name) continue
    result.push({
      name,
      team: teamIdx >= 0 ? parts[teamIdx] || '' : '',
      school: schoolIdx >= 0 ? parts[schoolIdx] || '' : '',
    })
  }
  return result
}

/** Read a File as base64 data URL (for image uploads) */
export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}

/** Read a File as text */
export function readFileAsText(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = reject
    reader.readAsText(file)
  })
}
