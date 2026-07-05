# Task: enhance-data-exports — full-stack-developer

## Summary
Enhanced the `DataTab` in `/home/z/my-project/src/components/quiz/AdminDashboard.tsx` to add
**Export & Reports**, **Backup & Restore** (with auto-save indicator + restore modal),
restyled the existing **JSON Import/Export** section, and added a new **Bulk CSV Import** section.

## Files Touched
- `src/components/quiz/AdminDashboard.tsx` — 1300 → 1646 lines

## What Changed

### Imports added (top of file)
- From `lucide-react`: `FileText`, `FileSpreadsheet`, `List`, `Clock`, `HardDriveDownload`, `HardDriveUpload`
- From `@/lib/settings`: `useAutoSave`, `exportBackupJSON`, `exportResultsPDF`, `exportBuzzLogCSV`,
  `exportQuestionsCSV`, `parseBackupJSON`, `parseParticipantsCSV`, `readFileAsText`

### DataTab rewritten — 4 sections (each in its own GlassCard)

**Section 1: Export & Reports** (`qb-grad-blue` Download icon header)
- 4 buttons in responsive grid (`sm:grid-cols-2 lg:grid-cols-4`):
  - `Export Results PDF` — primary, `FileText` icon → `exportResultsPDF(state)`
  - `Question Bank CSV` — secondary, `FileSpreadsheet` icon → `exportQuestionsCSV(state.questions)`
  - `Competition Log CSV` — secondary, `List` icon → `exportBuzzLogCSV(state.buzzLog)`
  - `Full Backup (JSON)` — warning, `Download` icon → `exportBackupJSON(state)`
- Helper text below with `Info` icon

**Section 2: Backup & Restore** (`qb-grad-emerald` Save icon header)
- Auto-save status indicator (top-right): green pulse dot + `Clock` icon + "Auto-save active · Last saved: [time]"
  using `useAutoSave(state)` → `lastSaved.toLocaleTimeString()` (or "not yet")
- 2 buttons in `sm:grid-cols-2`:
  - `Save Backup Now` — primary → calls `saveNow()` + `exportBackupJSON(state)`, toast "Backup saved and downloaded"
  - `Restore from Backup` — secondary → opens restore modal
- Helper text about 2-minute auto-save interval

**Section 3: Import Questions / Participants** (`qb-grad-purple` Database icon header)
- Kept ALL existing functionality (Export JSON / Import append / Import replace all / Reseed Demo Data buttons,
  import + export textareas, JSON format info card) — just wrapped in GlassCard with proper header

**Section 4: Bulk Import Participants (CSV)** (`qb-grad-cyan` Users icon header)
- File drop zone (dashed border, `HardDriveDownload` icon, hidden `.csv` file input)
- "OR paste CSV" divider
- CSV textarea with format placeholder example
- `Import Participants` cyan button → parses via `parseParticipantsCSV()`, POSTs each to `/api/participants`,
  shows count toast, reloads. Live row-count preview next to button.
- Helper text with format reminder

### Restore Backup Modal (inline using existing `ModalShell`)
- Title: "Restore from Backup", icon: `HardDriveUpload`, accent: cyan, wide
- File drop zone (`.json` accept, hidden input via `readFileAsText`)
- "OR paste JSON" divider
- Textarea for manual paste
- Live preview panel (appears when text is non-empty):
  - If valid: shows 6 stat tiles (Participants, Questions, Categories, Buzz Events, Settings, Status)
    via new `PreviewStat` helper component
  - If invalid: red "Invalid JSON" message with `AlertCircle`
- Restore button: parses via `parseBackupJSON()`, then:
  - settings → `emit.setSettings(settings)`
  - participants → `emit.updateParticipants()` + POST `/api/import-export { participants, replace: false }`
  - questions → `emit.updateQuestions()` + POST `/api/import-export { questions, replace: false }`
  - buzzLog → skipped (no dedicated emit action; noted in code comment)
  - Toast "Backup restored successfully", closes modal
- Cancel button (via ModalShell footer)

### New helper component
- `PreviewStat({ label, count, color, isText })` — small two-column row for backup preview tiles

## Lint & Build Verification
- `cd /home/z/my-project && bun run lint` → **EXIT 0, zero errors**
- Dev server log shows clean polling (`GET /api/state 200`), no compile errors

## Notes
- `useAutoSave` hook handles its own effects internally (mount restore + 2-min interval + beforeunload).
  We only consume `lastSaved` and `saveNow` — no manual `useEffect`/`setState` violations.
- `parsedBackup` computed inline on each render (cheap JSON parse) — avoids `useMemo` import noise and
  satisfies lint rules.
- File inputs use the hidden-input-inside-styled-`<label>` pattern (keyboard accessible, no extra deps).
- All new lucide-react icons are used: `FileText` (S1 PDF btn), `FileSpreadsheet` (S1 CSV btn),
  `List` (S1 log btn), `Clock` (S2 auto-save indicator), `HardDriveDownload` (S4 CSV dropzone),
  `HardDriveUpload` (restore modal dropzone + modal icon).
- Existing `Save`/`Download`/`Upload`/`Users`/`Database`/`Info`/`AlertTriangle` icons reused.
