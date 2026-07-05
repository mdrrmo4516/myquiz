'use client'

import { useState, useMemo, useRef } from 'react'
import {
  Users, Plus, Pencil, Trash2, RotateCcw, Upload, Search,
  ArrowUpDown, ArrowUp, ArrowDown, Image as ImageIcon, Info,
} from 'lucide-react'
import { GlassCard, Badge, PremiumButton } from '../shared'
import { useQuizState } from '@/lib/use-quiz-state'
import { makeEmit } from '@/lib/emit-compat'
import { sound } from '@/lib/sound'
import { CONTESTANT_COLORS } from '@/lib/types'
import type { Participant } from '@/lib/types'
import { parseParticipantsCSV, readFileAsText, readFileAsDataUrl } from '@/lib/settings'
import { SectionHeader, ModalShell, FieldLabel, PremiumInput, PremiumTextarea } from './shared'

/* ============================================================
   PARTICIPANT EXTRAS — localStorage persistence for school + photo
   The current Prisma schema doesn't (yet) have `school` / `photoDataUrl`
   columns, so the API silently ignores those fields. We persist them
   client-side keyed by participant name so they survive page reloads
   within a browser session. Forward-compatible: once the schema gains
   these columns, the API will accept the body fields directly.
   ============================================================ */
const PARTICIPANT_EXTRA_KEY = 'quizbee_participant_extra'

function getParticipantExtra(name: string): { school?: string; photoDataUrl?: string } {
  if (typeof window === 'undefined') return {}
  try {
    const raw = localStorage.getItem(PARTICIPANT_EXTRA_KEY)
    if (!raw) return {}
    const map = JSON.parse(raw)
    return map[name] || {}
  } catch { return {} }
}

function setParticipantExtra(name: string, extra: { school?: string; photoDataUrl?: string }) {
  if (typeof window === 'undefined') return
  try {
    const raw = localStorage.getItem(PARTICIPANT_EXTRA_KEY) || '{}'
    const map = JSON.parse(raw)
    map[name] = { ...map[name], ...extra }
    localStorage.setItem(PARTICIPANT_EXTRA_KEY, JSON.stringify(map))
  } catch {}
}

type SortKey = 'name' | 'score' | 'order'
type SortDir = 'asc' | 'desc'

/* ============================================================
   PARTICIPANTS TAB
   ============================================================ */
export function ParticipantsTab({ notify }: { notify: (m: string, t?: any) => void }) {
  const { state, emit: rawEmit } = useQuizState()
  const emit = makeEmit(rawEmit)
  const [editing, setEditing] = useState<Participant | null>(null)
  const [creating, setCreating] = useState(false)
  const [showImport, setShowImport] = useState(false)
  const [filter, setFilter] = useState('')
  const [sortKey, setSortKey] = useState<SortKey>('order')
  const [sortDir, setSortDir] = useState<SortDir>('asc')

  const medalColors = ['#F59E0B', '#CBD5E1', '#D97706']

  const filteredSorted = useMemo(() => {
    const q = filter.toLowerCase()
    const list = state.participants.filter((p: Participant) => {
      if (!filter) return true
      const extra = getParticipantExtra(p.name)
      const school = (extra.school || p.school || '').toLowerCase()
      return (
        p.name.toLowerCase().includes(q) ||
        (p.team || '').toLowerCase().includes(q) ||
        school.includes(q)
      )
    })
    return list.sort((a: Participant, b: Participant) => {
      let cmp = 0
      if (sortKey === 'name') cmp = a.name.localeCompare(b.name)
      else if (sortKey === 'score') cmp = a.score - b.score
      else cmp = (a.order ?? 0) - (b.order ?? 0)
      return sortDir === 'asc' ? cmp : -cmp
    })
  }, [state.participants, filter, sortKey, sortDir])

  const save = async (data: any, id?: string) => {
    try {
      const url = id ? `/api/participants/${id}` : '/api/participants'
      const method = id ? 'PUT' : 'POST'
      // NOTE: `school` and `photoDataUrl` are passed in the body for
      // forward-compat. The current Prisma schema doesn't have these
      // columns yet, so the API silently ignores them. We persist them
      // client-side via localStorage so they survive page reloads.
      const r = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      if (!r.ok) throw new Error()
      if (data.name) {
        setParticipantExtra(data.name, {
          school: data.school || '',
          photoDataUrl: data.photoDataUrl || '',
        })
      }
      notify(id ? 'Participant updated' : 'Participant added', 'success')
      setEditing(null); setCreating(false)
      window.location.reload()
    } catch { notify('Failed to save participant', 'error') }
  }

  const del = async (id: string) => {
    if (!confirm('Remove this participant?')) return
    try {
      await fetch(`/api/participants/${id}`, { method: 'DELETE' })
      notify('Participant removed', 'info')
      window.location.reload()
    } catch { notify('Failed to remove', 'error') }
  }

  const resetScore = async (id: string) => {
    try {
      await fetch(`/api/participants/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ resetScore: true }) })
      notify('Score reset', 'info')
    } catch { notify('Failed to reset', 'error') }
  }

  const setSort = (key: SortKey) => {
    if (key === sortKey) {
      setSortDir(prev => (prev === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortKey(key)
      setSortDir(key === 'score' ? 'desc' : 'asc')
    }
  }

  return (
    <div className="space-y-6 max-w-7xl">
      <SectionHeader
        title="Participants"
        subtitle="Manage contestants, teams, photos and starting scores."
        action={
          <div className="flex gap-2 flex-wrap">
            <PremiumButton
              variant="ghost"
              icon={RotateCcw}
              onClick={() => { sound.click(); emit.resetScores(); notify('All scores reset to 0', 'info') }}
            >
              Reset All Scores
            </PremiumButton>
            <PremiumButton variant="secondary" icon={Upload} onClick={() => { sound.click(); setShowImport(true) }}>
              Import CSV
            </PremiumButton>
            <PremiumButton variant="cyan" icon={Plus} onClick={() => setCreating(true)}>Add Participant</PremiumButton>
          </div>
        }
      />

      {/* Filter + Sort row */}
      <GlassCard className="p-4 animate-fade-in">
        <div className="flex gap-3 flex-wrap items-center">
          <div className="relative flex-1 min-w-[220px] group">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 transition-colors group-focus-within:text-blue-400" />
            <input
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder="Search by name, team, or school…"
              className="w-full pl-10 pr-3 py-2.5 rounded-xl qb-bg-card border qb-border-default text-sm text-white placeholder:text-slate-500 focus:border-blue-400/50 focus:ring-2 focus:ring-blue-500/20 focus:outline-none transition-all"
            />
          </div>
          <div className="flex items-center gap-1.5">
            <ArrowUpDown className="w-3.5 h-3.5 text-slate-500" />
            <SortChip active={sortKey === 'name'} dir={sortDir} onClick={() => setSort('name')}>Name</SortChip>
            <SortChip active={sortKey === 'score'} dir={sortDir} onClick={() => setSort('score')}>Score</SortChip>
            <SortChip active={sortKey === 'order'} dir={sortDir} onClick={() => setSort('order')}>Order</SortChip>
          </div>
          <Badge variant="blue" size="sm">{filteredSorted.length} shown</Badge>
        </div>
      </GlassCard>

      {/* Participants table (card-style rows) */}
      {filteredSorted.length === 0 ? (
        <GlassCard className="text-center py-16 animate-fade-in">
          <Users className="w-10 h-10 mx-auto mb-3 text-slate-600" />
          <div className="text-slate-400 text-sm">
            {state.participants.length === 0 ? 'No participants yet.' : 'No matches for your search.'}
          </div>
        </GlassCard>
      ) : (
        <div className="space-y-2">
          {/* Sticky header row (desktop only) */}
          <div className="hidden md:grid grid-cols-[64px_1.6fr_1fr_1fr_120px_160px] gap-3 px-4 py-2 text-[10px] uppercase tracking-widest text-slate-500 font-semibold">
            <div>Rank</div>
            <div>Participant</div>
            <div>Team</div>
            <div>School</div>
            <div className="text-right">Score</div>
            <div className="text-right">Actions</div>
          </div>
          {filteredSorted.map((p: Participant, i: number) => {
            const extra = getParticipantExtra(p.name)
            const photo = extra.photoDataUrl || p.photoDataUrl || null
            const school = extra.school || p.school || ''
            return (
              <GlassCard
                key={p.id}
                hover
                className="p-4 animate-fade-in"
                style={{ animationDelay: `${Math.min(i * 30, 400)}ms` }}
              >
                <div className="grid grid-cols-2 md:grid-cols-[64px_1.6fr_1fr_1fr_120px_160px] gap-3 md:items-center">
                  {/* Rank */}
                  <div className="flex items-center gap-2 md:block">
                    <span className="md:hidden text-[10px] uppercase tracking-widest text-slate-500 font-semibold">Rank</span>
                    <span
                      className="font-display font-black text-lg"
                      style={{ color: i < 3 ? medalColors[i] : 'var(--qb-muted-dim)' }}
                    >
                      {i + 1}
                    </span>
                  </div>

                  {/* Participant (color dot + optional avatar + name) */}
                  <div className="flex items-center gap-2.5 min-w-0 md:col-span-1">
                    {photo ? (
                      <img
                        src={photo}
                        alt={p.name}
                        className="w-9 h-9 rounded-full object-cover flex-shrink-0"
                        style={{ border: `2px solid ${p.color}`, boxShadow: `0 0 10px ${p.color}60` }}
                      />
                    ) : (
                      <div
                        className="w-9 h-9 rounded-full flex-shrink-0 flex items-center justify-center"
                        style={{ background: `${p.color}20`, border: `1px solid ${p.color}60` }}
                      >
                        <span className="text-xs font-bold" style={{ color: p.color }}>
                          {p.name.charAt(0).toUpperCase()}
                        </span>
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-white truncate flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: p.color, boxShadow: `0 0 8px ${p.color}80` }} />
                        <span className="truncate">{p.name}</span>
                      </div>
                      {/* Mobile-only meta line: team · school */}
                      <div className="md:hidden text-xs text-slate-400 mt-0.5 truncate">
                        {p.team && <span>{p.team}</span>}
                        {p.team && school && <span className="mx-1">·</span>}
                        {school && <span>{school}</span>}
                        {!p.team && !school && <span className="italic text-slate-600">No team</span>}
                      </div>
                    </div>
                  </div>

                  {/* Team (desktop) */}
                  <div className="hidden md:block text-xs text-slate-400 truncate">{p.team || '—'}</div>

                  {/* School (desktop) */}
                  <div className="hidden md:block text-xs text-slate-400 truncate">{school || '—'}</div>

                  {/* Score */}
                  <div className="flex items-baseline md:justify-end gap-1.5 md:col-span-1 col-span-2">
                    <span className="md:hidden text-[10px] uppercase tracking-widest text-slate-500 font-semibold">Score</span>
                    <span className="font-display font-black text-2xl md:text-right w-full md:w-auto" style={{ color: p.color }}>{p.score}</span>
                  </div>

                  {/* Actions */}
                  <div className="flex gap-1 md:justify-end col-span-2 md:col-span-1">
                    <button
                      onClick={() => resetScore(p.id)}
                      title="Reset score"
                      className="qb-ripple p-2 rounded-lg text-slate-500 hover:text-amber-300 hover:bg-amber-500/10 transition-all"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => { sound.click(); setEditing(p) }}
                      title="Edit"
                      className="qb-ripple p-2 rounded-lg text-slate-500 hover:text-blue-300 hover:bg-blue-500/10 transition-all"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => del(p.id)}
                      title="Delete"
                      className="qb-ripple p-2 rounded-lg text-slate-500 hover:text-red-300 hover:bg-red-500/10 transition-all"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </GlassCard>
            )
          })}
        </div>
      )}

      {(editing || creating) && (
        <ParticipantModal
          initial={editing}
          onClose={() => { setEditing(null); setCreating(false) }}
          onSave={save}
        />
      )}

      {showImport && (
        <ImportCSVModal
          onClose={() => setShowImport(false)}
          onImported={() => { setShowImport(false); window.location.reload() }}
          notify={notify}
        />
      )}
    </div>
  )
}

/* ============================================================
   SORT CHIP — toggleable sort pill used in ParticipantsTab
   ============================================================ */
function SortChip({ active, dir, onClick, children }: {
  active: boolean
  dir: SortDir
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      onClick={() => { sound.click(); onClick() }}
      className={`qb-ripple inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all border ${
        active
          ? 'text-blue-300 bg-blue-500/10 border-blue-400/30'
          : 'text-slate-400 hover:text-white hover:bg-white/5 border-transparent'
      }`}
    >
      {children}
      {active && (dir === 'asc'
        ? <ArrowUp className="w-3 h-3" />
        : <ArrowDown className="w-3 h-3" />)}
    </button>
  )
}

function ParticipantModal({ initial, onClose, onSave }: {
  initial: Participant | null
  onClose: () => void
  onSave: (data: any, id?: string) => void
}) {
  const [name, setName] = useState(initial?.name || '')
  const [team, setTeam] = useState(initial?.team || '')
  const [school, setSchool] = useState(
    initial?.school || (initial ? getParticipantExtra(initial.name).school || '' : '')
  )
  const [color, setColor] = useState(initial?.color || CONTESTANT_COLORS[0])
  const [photoDataUrl, setPhotoDataUrl] = useState<string>(
    initial?.photoDataUrl || (initial ? getParticipantExtra(initial.name).photoDataUrl || '' : '')
  )
  const [photoLoading, setPhotoLoading] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.match(/^image\/(png|jpe?g)$/i)) {
      alert('Please select a PNG or JPG image.')
      if (fileInputRef.current) fileInputRef.current.value = ''
      return
    }
    if (file.size > 2 * 1024 * 1024) {
      alert('Image must be under 2 MB.')
      if (fileInputRef.current) fileInputRef.current.value = ''
      return
    }
    setPhotoLoading(true)
    try {
      const dataUrl = await readFileAsDataUrl(file)
      setPhotoDataUrl(dataUrl)
    } catch {
      alert('Failed to read image file.')
    }
    setPhotoLoading(false)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  return (
    <ModalShell
      title={initial ? 'Edit Participant' : 'Add Participant'}
      icon={Users}
      onClose={onClose}
      onSave={() => onSave({ name, team, school, color, photoDataUrl: photoDataUrl || undefined }, initial?.id)}
      saveLabel={initial ? 'Save Changes' : 'Add Participant'}
      accent="cyan"
    >
      {/* Photo / Avatar upload */}
      <FieldLabel>Photo / Avatar</FieldLabel>
      <div className="flex items-center gap-4">
        <div className="relative flex-shrink-0">
          {photoDataUrl ? (
            <img
              src={photoDataUrl}
              alt="Avatar preview"
              className="w-20 h-20 rounded-full object-cover"
              style={{ border: `2px solid ${color}`, boxShadow: `0 0 16px ${color}60` }}
            />
          ) : (
            <div
              className="w-20 h-20 rounded-full flex items-center justify-center"
              style={{ background: `${color}20`, border: `2px dashed ${color}80` }}
            >
              {photoLoading ? (
                <span className="w-6 h-6 border-2 border-current border-t-transparent rounded-full animate-spin" style={{ color }} />
              ) : (
                <ImageIcon className="w-7 h-7" style={{ color: `${color}cc` }} />
              )}
            </div>
          )}
        </div>
        <div className="flex-1 space-y-2 min-w-0">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg"
            onChange={handlePhotoChange}
            className="hidden"
          />
          <PremiumButton
            type="button"
            variant="secondary"
            size="sm"
            icon={Upload}
            onClick={() => fileInputRef.current?.click()}
            loading={photoLoading}
          >
            {photoDataUrl ? 'Change Photo' : 'Upload Photo'}
          </PremiumButton>
          {photoDataUrl && (
            <button
              type="button"
              onClick={() => { sound.click(); setPhotoDataUrl('') }}
              className="qb-ripple block text-xs text-red-300 hover:text-red-200 font-semibold"
            >
              Remove Photo
            </button>
          )}
          <div className="text-[11px] text-slate-500">PNG or JPG, up to 2 MB.</div>
        </div>
      </div>

      <FieldLabel>Name</FieldLabel>
      <PremiumInput value={name} onChange={(e) => setName(e.target.value)} autoFocus placeholder="Participant name…" />

      <FieldLabel>Team (optional)</FieldLabel>
      <PremiumInput value={team} onChange={(e) => setTeam(e.target.value)} placeholder="Team name…" />

      <FieldLabel>School / Barangay (optional)</FieldLabel>
      <PremiumInput value={school} onChange={(e) => setSchool(e.target.value)} placeholder="School or barangay affiliation…" />

      <FieldLabel>Color</FieldLabel>
      <div className="flex gap-2 flex-wrap">
        {CONTESTANT_COLORS.map(c => (
          <button
            key={c}
            onClick={() => setColor(c)}
            type="button"
            className="w-8 h-8 rounded-lg transition-transform hover:scale-110"
            style={{
              background: c,
              border: color === c ? '2px solid #fff' : '2px solid transparent',
              boxShadow: color === c ? `0 0 16px ${c}80` : 'none',
            }}
          />
        ))}
      </div>
    </ModalShell>
  )
}

/* ============================================================
   IMPORT CSV MODAL — bulk participant upload via pasted text or .csv file
   ============================================================ */
function ImportCSVModal({ onClose, onImported, notify }: {
  onClose: () => void
  onImported: () => void
  notify: (m: string, t?: any) => void
}) {
  const [csvText, setCsvText] = useState('')
  const [importing, setImporting] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const parsedRows = useMemo(() => parseParticipantsCSV(csvText), [csvText])

  const handleFile = async (file: File) => {
    try {
      const text = await readFileAsText(file)
      setCsvText(text)
    } catch { notify('Failed to read file', 'error') }
  }

  const doImport = async () => {
    if (parsedRows.length === 0) {
      notify('No valid rows. CSV needs a header: name,team,school', 'error')
      return
    }
    setImporting(true)
    let ok = 0
    for (const p of parsedRows) {
      try {
        const r = await fetch('/api/participants', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: p.name, team: p.team, school: p.school }),
        })
        if (r.ok) {
          ok++
          setParticipantExtra(p.name, { school: p.school || '', photoDataUrl: '' })
        }
      } catch {}
    }
    setImporting(false)
    notify(`Imported ${ok} of ${parsedRows.length} participant${ok !== 1 ? 's' : ''}`, 'success')
    onImported()
  }

  const saveLabel = importing
    ? 'Importing…'
    : parsedRows.length > 0
      ? `Import ${parsedRows.length} participant${parsedRows.length !== 1 ? 's' : ''}`
      : 'Import'

  return (
    <ModalShell
      title="Bulk Import Participants"
      icon={Upload}
      onClose={onClose}
      onSave={doImport}
      saveLabel={saveLabel}
      accent="cyan"
      wide
    >
      <div>
        <FieldLabel>Paste CSV data</FieldLabel>
        <PremiumTextarea
          value={csvText}
          onChange={(e) => setCsvText(e.target.value)}
          rows={9}
          placeholder={'name,team,school\nJuan Dela Cruz,Team A,Central School\nMaria Santos,Team B,North District'}
        />
      </div>

      <div className="flex items-start gap-2 text-xs text-slate-500">
        <Info className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
        <span>
          CSV format: <code className="text-cyan-300 bg-cyan-500/10 px-1 py-0.5 rounded">name, team, school</code> (header row required). Tab-separated also accepted.
        </span>
      </div>

      <div className="flex items-center gap-3 pt-3 border-t qb-border-default flex-wrap">
        <input
          ref={fileInputRef}
          type="file"
          accept=".csv,text/csv"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0]
            if (f) handleFile(f)
            if (fileInputRef.current) fileInputRef.current.value = ''
          }}
        />
        <PremiumButton
          type="button"
          variant="secondary"
          size="sm"
          icon={Upload}
          onClick={() => fileInputRef.current?.click()}
        >
          Upload .csv file
        </PremiumButton>
        {parsedRows.length > 0 && (
          <Badge variant="emerald" size="sm" dot>{parsedRows.length} row{parsedRows.length !== 1 ? 's' : ''} detected</Badge>
        )}
      </div>
    </ModalShell>
  )
}
