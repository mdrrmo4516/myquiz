'use client'

import { useState } from 'react'
import {
  Download, Upload, FileText, FileSpreadsheet, List, Info, Database,
  AlertTriangle, AlertCircle, Users, Save, Clock,
  HardDriveDownload, HardDriveUpload,
} from 'lucide-react'
import { GlassCard, PremiumButton } from '../shared'
import { useQuizState } from '@/lib/use-quiz-state'
import { makeEmit } from '@/lib/emit-compat'
import { sound } from '@/lib/sound'
import {
  useAutoSave, exportBackupJSON, exportResultsPDF, exportBuzzLogCSV,
  exportQuestionsCSV, parseBackupJSON, parseParticipantsCSV, readFileAsText,
} from '@/lib/settings'
import { ModalShell } from './shared'

/* ============================================================
   DATA TAB (Import / Export / Backup & Restore)
   ============================================================ */
export function DataTab({ notify }: { notify: (m: string, t?: any) => void }) {
  const { state, emit: rawEmit } = useQuizState()
  const emit = makeEmit(rawEmit)
  const { lastSaved, saveNow } = useAutoSave(state)

  const [importText, setImportText] = useState('')
  const [exportData, setExportData] = useState<any>(null)
  const [restoreOpen, setRestoreOpen] = useState(false)
  const [restoreText, setRestoreText] = useState('')
  const [csvText, setCsvText] = useState('')
  const [busy, setBusy] = useState(false)

  /* ----- Section 3: Legacy JSON Export/Import ----- */
  const doExport = async () => {
    try {
      const r = await fetch('/api/import-export')
      const d = await r.json()
      setExportData(d)
      notify('Export ready — copy the JSON below', 'success')
    } catch { notify('Export failed', 'error') }
  }

  const doImport = async (replace: boolean) => {
    try {
      const data = JSON.parse(importText)
      const r = await fetch('/api/import-export', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...data, replace }),
      })
      const d = await r.json()
      notify(`Imported ${d.importedQuestions} questions, ${d.importedParticipants} participants`, 'success')
      window.location.reload()
    } catch {
      notify('Invalid JSON', 'error')
    }
  }

  const reseed = async () => {
    if (!confirm('Wipe ALL data and reload demo content?')) return
    await fetch('/api/seed', { method: 'POST' })
    notify('Database reseeded', 'success')
    window.location.reload()
  }

  /* ----- Section 1: Export & Reports handlers ----- */
  const onExportPDF = () => {
    try { exportResultsPDF(state); notify('Opening PDF report…', 'success') }
    catch { notify('Failed to generate PDF', 'error') }
  }
  const onExportQuestionsCSV = () => {
    try { exportQuestionsCSV(state.questions); notify('Question bank CSV downloaded', 'success') }
    catch { notify('Failed to export questions', 'error') }
  }
  const onExportLogCSV = () => {
    try { exportBuzzLogCSV(state.buzzLog); notify('Competition log CSV downloaded', 'success') }
    catch { notify('Failed to export log', 'error') }
  }
  const onExportBackup = () => {
    try { exportBackupJSON(state); notify('Full backup downloaded', 'success') }
    catch { notify('Failed to export backup', 'error') }
  }

  /* ----- Section 2: Backup & Restore handlers ----- */
  const onSaveBackupNow = () => {
    saveNow()
    try { exportBackupJSON(state); notify('Backup saved and downloaded', 'success') }
    catch { notify('Backup saved locally (download failed)', 'info') }
  }

  const onRestoreFile = async (file: File) => {
    try {
      const text = await readFileAsText(file)
      setRestoreText(text)
      notify('Backup file loaded', 'info')
    } catch { notify('Failed to read file', 'error') }
  }

  // Parse on demand (cheap for small JSON); null when empty/invalid
  const parsedBackup = restoreText.trim() ? parseBackupJSON(restoreText) : null

  const doRestore = async () => {
    if (!parsedBackup) { notify('Invalid backup JSON', 'error'); return }
    setBusy(true)
    try {
      // Settings
      if (parsedBackup.settings) {
        emit.setSettings(parsedBackup.settings)
      }
      // Participants
      if (Array.isArray(parsedBackup.participants) && parsedBackup.participants.length > 0) {
        emit.updateParticipants(parsedBackup.participants)
        await fetch('/api/import-export', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ participants: parsedBackup.participants, replace: false }),
        })
      }
      // Questions
      if (Array.isArray(parsedBackup.questions) && parsedBackup.questions.length > 0) {
        emit.updateQuestions(parsedBackup.questions)
        await fetch('/api/import-export', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ questions: parsedBackup.questions, replace: false }),
        })
      }
      // buzzLog — no dedicated action in emit-compat; noted as skipped.
      notify('Backup restored successfully', 'success')
      setRestoreOpen(false)
      setRestoreText('')
    } catch {
      notify('Restore failed', 'error')
    } finally {
      setBusy(false)
    }
  }

  /* ----- Section 4: Bulk CSV Import handlers ----- */
  const onCsvFile = async (file: File) => {
    try {
      const text = await readFileAsText(file)
      setCsvText(text)
      notify('CSV file loaded', 'info')
    } catch { notify('Failed to read CSV', 'error') }
  }

  const doImportCsv = async () => {
    const rows = parseParticipantsCSV(csvText)
    if (rows.length === 0) { notify('No valid rows found in CSV', 'error'); return }
    setBusy(true)
    try {
      let count = 0
      for (const r of rows) {
        if (!r.name) continue
        const res = await fetch('/api/participants', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: r.name, team: r.team || r.school || undefined }),
        })
        if (res.ok) count++
      }
      notify(`Imported ${count} participant${count === 1 ? '' : 's'}`, 'success')
      setCsvText('')
      window.location.reload()
    } catch {
      notify('CSV import failed', 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-6 max-w-7xl">
      {/* Page header */}
      <div className="animate-fade-in">
        <h2 className="font-display text-3xl font-bold qb-text-gradient mb-1">Import / Export</h2>
        <p className="text-sm text-slate-400">Backup, restore, and export competition data.</p>
      </div>

      {/* ============ Section 1: Export & Reports ============ */}
      <GlassCard className="p-6 animate-fade-in" style={{ animationDelay: '60ms' }}>
        <div className="flex items-center gap-2.5 mb-4">
          <div className="w-8 h-8 rounded-lg qb-grad-blue flex items-center justify-center shadow-lg shadow-blue-500/25">
            <Download className="w-4 h-4 text-white" />
          </div>
          <div>
            <h3 className="font-display font-bold text-sm text-white">Export & Reports</h3>
            <div className="text-[10px] uppercase tracking-widest text-slate-500">PDF reports · CSV · JSON</div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <PremiumButton variant="primary" icon={FileText} onClick={onExportPDF} className="w-full">
            Export Results PDF
          </PremiumButton>
          <PremiumButton variant="secondary" icon={FileSpreadsheet} onClick={onExportQuestionsCSV} className="w-full">
            Question Bank CSV
          </PremiumButton>
          <PremiumButton variant="secondary" icon={List} onClick={onExportLogCSV} className="w-full">
            Competition Log CSV
          </PremiumButton>
          <PremiumButton variant="warning" icon={Download} onClick={onExportBackup} className="w-full">
            Full Backup (JSON)
          </PremiumButton>
        </div>

        <p className="text-xs text-slate-500 mt-4 flex items-center gap-1.5">
          <Info className="w-3 h-3 flex-shrink-0" />
          Generate PDF reports for printing, or export data as CSV/JSON for external use.
        </p>
      </GlassCard>

      {/* ============ Section 2: Backup & Restore ============ */}
      <GlassCard className="p-6 animate-fade-in" style={{ animationDelay: '120ms' }}>
        <div className="flex items-center justify-between flex-wrap gap-3 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg qb-grad-emerald flex items-center justify-center shadow-lg shadow-emerald-500/25">
              <Save className="w-4 h-4 text-white" />
            </div>
            <div>
              <h3 className="font-display font-bold text-sm text-white">Backup & Restore</h3>
              <div className="text-[10px] uppercase tracking-widest text-slate-500">Auto-save · Manual backups</div>
            </div>
          </div>

          {/* Auto-save status indicator */}
          <div
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg"
            style={{ background: 'rgba(16, 185, 129, 0.10)', border: '1px solid rgba(16, 185, 129, 0.25)' }}
          >
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" style={{ boxShadow: '0 0 8px rgba(52, 211, 153, 0.8)' }} />
            <Clock className="w-3 h-3 text-emerald-300" />
            <span className="text-[11px] text-slate-400">Auto-save active · Last saved:</span>
            <span className="text-[11px] text-emerald-300 font-semibold">
              {lastSaved ? lastSaved.toLocaleTimeString() : 'not yet'}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <PremiumButton variant="primary" icon={Download} onClick={onSaveBackupNow} className="w-full">
            Save Backup Now
          </PremiumButton>
          <PremiumButton variant="secondary" icon={Upload} onClick={() => { sound.click(); setRestoreOpen(true) }} className="w-full">
            Restore from Backup
          </PremiumButton>
        </div>

        <p className="text-xs text-slate-500 mt-4 flex items-center gap-1.5">
          <Info className="w-3 h-3 flex-shrink-0" />
          Auto-save runs every 2 minutes to localStorage. Manual backups download as JSON files.
        </p>
      </GlassCard>

      {/* ============ Section 3: Import Questions/Participants (JSON) ============ */}
      <GlassCard className="p-6 animate-fade-in" style={{ animationDelay: '180ms' }}>
        <div className="flex items-center gap-2.5 mb-4">
          <div className="w-8 h-8 rounded-lg qb-grad-purple flex items-center justify-center shadow-lg shadow-purple-500/25">
            <Database className="w-4 h-4 text-white" />
          </div>
          <div>
            <h3 className="font-display font-bold text-sm text-white">Import Questions / Participants</h3>
            <div className="text-[10px] uppercase tracking-widest text-slate-500">JSON import · Export · Reseed</div>
          </div>
        </div>

        <div className="flex flex-wrap gap-3 mb-4">
          <PremiumButton variant="secondary" icon={Download} onClick={doExport}>Export JSON</PremiumButton>
          <PremiumButton variant="secondary" icon={Upload} onClick={() => doImport(false)}>Import (append)</PremiumButton>
          <PremiumButton variant="warning" icon={Upload} onClick={() => doImport(true)}>Import (replace all)</PremiumButton>
          <PremiumButton variant="danger" icon={AlertTriangle} onClick={reseed}>Reseed Demo Data</PremiumButton>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Upload className="w-4 h-4 text-cyan-400" />
              <label className="text-xs uppercase tracking-widest text-slate-400 font-semibold">Import JSON</label>
            </div>
            <textarea
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              rows={12}
              placeholder='Paste JSON here: { "questions": [...], "participants": [...], "categories": [...] }'
              className="w-full px-3 py-2.5 rounded-xl qb-bg-card border qb-border-default text-xs font-mono text-white placeholder:text-slate-500 focus:border-blue-400/50 focus:ring-2 focus:ring-blue-500/20 focus:outline-none transition-all resize-y"
            />
          </div>

          <div>
            <div className="flex items-center gap-2 mb-2">
              <Download className="w-4 h-4 text-blue-400" />
              <label className="text-xs uppercase tracking-widest text-slate-400 font-semibold">Exported JSON</label>
            </div>
            <textarea
              value={exportData ? JSON.stringify(exportData, null, 2) : ''}
              readOnly
              rows={12}
              placeholder="Click Export JSON to view the data…"
              className="w-full px-3 py-2.5 rounded-xl qb-bg-card border qb-border-default text-xs font-mono text-slate-300 placeholder:text-slate-500 focus:outline-none resize-y"
            />
          </div>
        </div>

        <div className="mt-4 flex items-start gap-3 text-xs text-slate-400 leading-relaxed">
          <div className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: 'rgba(59, 130, 246, 0.12)', border: '1px solid rgba(59, 130, 246, 0.3)' }}>
            <Info className="w-3.5 h-3.5 text-blue-400" />
          </div>
          <div>
            <strong className="text-amber-300 font-semibold">JSON format:</strong> All fields are optional except question text. Correct answer can be a letter (A-D) or index (0-3).
            Use <code className="text-cyan-300 bg-cyan-500/10 px-1.5 py-0.5 rounded">replace: true</code> when calling the API directly to wipe existing data first.
          </div>
        </div>
      </GlassCard>

      {/* ============ Section 4: Bulk CSV Import for Participants ============ */}
      <GlassCard className="p-6 animate-fade-in" style={{ animationDelay: '240ms' }}>
        <div className="flex items-center gap-2.5 mb-4">
          <div className="w-8 h-8 rounded-lg qb-grad-cyan flex items-center justify-center shadow-lg shadow-cyan-500/25">
            <Users className="w-4 h-4 text-slate-900" />
          </div>
          <div>
            <h3 className="font-display font-bold text-sm text-white">Bulk Import Participants (CSV)</h3>
            <div className="text-[10px] uppercase tracking-widest text-slate-500">Add many participants at once</div>
          </div>
        </div>

        {/* File drop zone */}
        <label className="block cursor-pointer mb-3">
          <div className="border-2 border-dashed qb-border-default rounded-xl p-5 text-center hover:border-cyan-400/50 hover:bg-cyan-500/5 transition-all">
            <HardDriveDownload className="w-7 h-7 mx-auto text-slate-500 mb-2" />
            <div className="text-sm font-semibold text-white">Click to select a .csv file</div>
            <div className="text-xs text-slate-500 mt-0.5">Header row required: name, team, school</div>
          </div>
          <input
            type="file"
            accept=".csv,text/csv"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) onCsvFile(f)
            }}
          />
        </label>

        {/* OR divider */}
        <div className="flex items-center gap-2 text-[11px] text-slate-500 my-2">
          <div className="flex-1 h-px" style={{ background: 'var(--qb-border)' }} />
          <span className="uppercase tracking-widest">or paste CSV</span>
          <div className="flex-1 h-px" style={{ background: 'var(--qb-border)' }} />
        </div>

        <textarea
          value={csvText}
          onChange={(e) => setCsvText(e.target.value)}
          rows={6}
          placeholder={'name,team,school\nJuan Dela Cruz,Team A,Central School\nMaria Santos,Team B,North School'}
          className="w-full px-3 py-2.5 rounded-xl qb-bg-card border qb-border-default text-xs font-mono text-white placeholder:text-slate-500 focus:border-cyan-400/50 focus:ring-2 focus:ring-cyan-500/20 focus:outline-none transition-all resize-y"
        />

        <div className="flex items-center gap-3 mt-3">
          <PremiumButton variant="cyan" icon={Users} onClick={doImportCsv} loading={busy} disabled={!csvText.trim()}>
            Import Participants
          </PremiumButton>
          {csvText.trim() && (
            <span className="text-xs text-slate-500">
              {parseParticipantsCSV(csvText).length} row(s) detected
            </span>
          )}
        </div>

        <p className="text-xs text-slate-500 mt-3 flex items-center gap-1.5">
          <Info className="w-3 h-3 flex-shrink-0" />
          Format: <code className="text-cyan-300 bg-cyan-500/10 px-1.5 py-0.5 rounded">name, team, school</code> — first row is the header.
        </p>
      </GlassCard>

      {/* ============ Restore Backup Modal ============ */}
      {restoreOpen && (
        <ModalShell
          title="Restore from Backup"
          icon={HardDriveUpload}
          onClose={() => { setRestoreOpen(false); setRestoreText('') }}
          onSave={doRestore}
          saveLabel={busy ? 'Restoring…' : 'Restore Backup'}
          wide
          accent="cyan"
        >
          {/* File drop zone */}
          <label className="block cursor-pointer">
            <div className="border-2 border-dashed qb-border-default rounded-xl p-6 text-center hover:border-cyan-400/50 hover:bg-cyan-500/5 transition-all">
              <HardDriveUpload className="w-8 h-8 mx-auto text-slate-500 mb-2" />
              <div className="text-sm font-semibold text-white">Click to select a .json backup file</div>
              <div className="text-xs text-slate-500 mt-0.5">Backup files exported from this system</div>
            </div>
            <input
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0]
                if (f) onRestoreFile(f)
              }}
            />
          </label>

          {/* OR divider */}
          <div className="flex items-center gap-2 text-[11px] text-slate-500">
            <div className="flex-1 h-px" style={{ background: 'var(--qb-border)' }} />
            <span className="uppercase tracking-widest">or paste JSON</span>
            <div className="flex-1 h-px" style={{ background: 'var(--qb-border)' }} />
          </div>

          <textarea
            value={restoreText}
            onChange={(e) => setRestoreText(e.target.value)}
            rows={6}
            placeholder='Paste backup JSON here…'
            className="w-full px-3 py-2.5 rounded-xl qb-bg-card border qb-border-default text-xs font-mono text-white placeholder:text-slate-500 focus:border-cyan-400/50 focus:ring-2 focus:ring-cyan-500/20 focus:outline-none transition-all resize-y"
          />

          {/* Preview of parsed backup */}
          {restoreText.trim() && (
            <div className="rounded-xl p-3 qb-bg-card border qb-border-default">
              <div className="text-[10px] uppercase tracking-widest text-slate-500 font-semibold mb-2">Backup Preview</div>
              {parsedBackup ? (
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <PreviewStat label="Participants" count={parsedBackup.participants?.length || 0} color="#34D399" />
                  <PreviewStat label="Questions" count={parsedBackup.questions?.length || 0} color="#22D3EE" />
                  <PreviewStat label="Categories" count={parsedBackup.categories?.length || 0} color="#A78BFA" />
                  <PreviewStat label="Scoring Events" count={parsedBackup.buzzLog?.length || 0} color="#FBBF24" />
                  <PreviewStat label="Settings" count={parsedBackup.settings ? 1 : 0} color="#60A5FA" />
                  <PreviewStat label="Status" count={parsedBackup.state?.status || '—'} color="#94A3B8" isText />
                </div>
              ) : (
                <div className="text-xs text-red-300 flex items-center gap-1.5">
                  <AlertCircle className="w-3.5 h-3.5" />
                  Invalid JSON — please check the format
                </div>
              )}
            </div>
          )}
        </ModalShell>
      )}
    </div>
  )
}

/* ============================================================
   PREVIEW STAT — small stat tile for backup restore modal
   ============================================================ */
function PreviewStat({ label, count, color, isText }: { label: string; count: number | string; color: string; isText?: boolean }) {
  return (
    <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg" style={{ background: 'rgba(255,255,255,0.02)' }}>
      <span className="text-slate-400 text-[11px]">{label}</span>
      <span className="font-display font-bold text-sm" style={{ color }}>
        {isText ? count : (typeof count === 'number' ? count.toLocaleString() : count)}
      </span>
    </div>
  )
}
