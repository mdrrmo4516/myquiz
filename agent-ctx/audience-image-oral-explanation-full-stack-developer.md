# Work Record — Task: audience-image-oral-explanation

**Agent:** full-stack-developer
**File edited:** `/home/z/my-project/src/components/quiz/AudienceDisplay.tsx`
**Lines:** 583 → 822 (+239 lines, all additions; existing functionality preserved)

## Features Delivered

### FEATURE 1 — Image Identification Phase

**Trigger:** `state.imagePhaseActive === true && q.questionType === 'image'`

**Countdown plumbing (inside QuestionView):**
```jsx
const [imageSecondsLeft, setImageSecondsLeft] = useState(() =>
  state.imagePhaseActive && state.imagePhaseEndsAt
    ? Math.max(0, Math.ceil((state.imagePhaseEndsAt - Date.now()) / 1000))
    : 0
)
useEffect(() => {
  if (!state.imagePhaseActive || !state.imagePhaseEndsAt) return
  const update = () => {
    const remaining = Math.max(0, Math.ceil((state.imagePhaseEndsAt! - Date.now()) / 1000))
    setImageSecondsLeft(remaining)
  }
  const interval = setInterval(update, 500)
  return () => clearInterval(interval)
}, [state.imagePhaseActive, state.imagePhaseEndsAt])
```
- Lazy `useState` initializer computes the correct initial seconds on first mount (avoids a "0 seconds" flash for 500ms).
- `setInterval(update, 500)` ticks every 500ms — `setState` is only ever called inside the interval callback, never synchronously in the effect body (satisfies the lint rule per the spec).
- Cleanup clears the interval on unmount / dependency change.

**Layout (early-return branch):**
- Vertical flex column, `max-w-4xl`, `animate-card-reveal`.
- Category badge (rounded-full, categoryColor-tinted, ad-glass class for light-theme override).
- Image inside `<div className="bg-white rounded-2xl p-4 shadow-2xl w-full max-w-3xl flex items-center justify-center">` — solid white background makes the image clearly visible in both dark and light themes. Contains `<img className="max-h-[60vh] w-auto max-w-full object-contain rounded-lg" />` (preserves aspect ratio, max 60vh height per spec). Fallback "No image available" message when `imageUrl` is falsy.
- Caption "Identify the image…" (text-lg md:text-2xl font-bold, var(--ad-question-text)).
- Countdown pill: `inline-flex items-center gap-2 px-4 py-2 rounded-full ... ad-glass` with `<Clock>` icon + "{imageSecondsLeft} seconds" text. Color shifts to `var(--ad-timer-warning)` when ≤3 seconds remain (matches existing timer warning convention), otherwise `var(--ad-timer-ring)`. Background/border use `var(--ad-badge-bg/border)`.
- The 2×2 answer grid and timer ring are NOT rendered during the image phase — only the image + countdown.

### FEATURE 2 — Oral Question View

**Trigger:** `q.questionType === 'oral'`

**Layout (early-return branch):**
- Single rounded card (`ref={cardRef}`, max-w-4xl, ad-glass, animate-card-reveal) so the wrong-answer shake animation still works.
- Glow accent in top-right (categoryColor blur).
- Category badge + points badge (side-by-side, flex-wrap, justify-center).
- Oral Round indicator: `inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm md:text-base font-bold uppercase tracking-widest` with `<Mic>` icon + "Oral Round" text. Amber-tinted bg/border (`rgba(245,158,11,0.12)` / `rgba(245,158,11,0.4)`, color `#F59E0B`) to match the trophy/winner color family.
- Question text (text-xl md:text-3xl lg:text-4xl font-bold, var(--ad-question-text)).
- Optional Tagalog translation (italic, var(--ad-tagalog-text), one step smaller than question text).
- Conditional reveal block (only when `state.answerRevealed`) with animate-fade-in:
  - **Correct Answer card** (only when `q.answerText` truthy): `var(--ad-correct-bg/border)`, "✓ Correct Answer" label in `var(--ad-correct-text)`, answer text in `var(--ad-question-text)`.
  - **Explanation card** (only when `q.explanation` truthy): `rgba(245,158,11,0.08)` bg + `rgba(245,158,11,0.25)` border, `<Lightbulb>` icon + "Explanation" label in amber `#F59E0B`, italic explanation text in `var(--ad-tagalog-text)`.
- No options grid, no timer ring — completely different layout from the normal MC question view.

### FEATURE 3 — Explanation Display (all question types)

**Trigger:** `state.answerRevealed && q.explanation`

- In the **normal text/image question view**: inserted a new card between the 2×2 options grid and the buzzed contestant indicator. Conditional on `state.answerRevealed && q.explanation`.
- In the **oral question view**: rendered as part of the reveal block, below the Correct Answer card.
- **Styling (identical in both places):**
  - Card: `rounded-2xl p-4 md:p-5 text-left animate-fade-in ad-glass`, max-w-3xl in normal view / w-full in oral view.
  - Background: `rgba(245, 158, 11, 0.08)` (subtle amber).
  - Border: `1px solid rgba(245, 158, 11, 0.25)`.
  - Label row: `<Lightbulb>` icon + "Explanation" text in `#F59E0B`, `text-xs md:text-sm font-bold uppercase tracking-widest mb-1.5`.
  - Body text: `text-sm md:text-base italic leading-relaxed`, color `var(--ad-tagalog-text)`.

## Imports Changed

Original:
```jsx
import { Crown, Layers, Zap, Trophy, Radio, Maximize2, Minimize2 } from 'lucide-react'
```
New:
```jsx
import { Crown, Layers, Zap, Trophy, Radio, Maximize2, Minimize2, Mic, Lightbulb, Clock } from 'lucide-react'
```
- `Mic` — used in oral round indicator.
- `Lightbulb` — used in explanation cards (both oral and normal views).
- `Clock` — used in image phase countdown pill.

## Lint Verification
- `cd /home/z/my-project && bun run lint` → EXIT 0, zero errors, zero warnings.
- dev.log shows `✓ Compiled in 582ms` and clean GET /api/state 200 polling after the edits.

## Lint-Rule Compliance
- ✅ No `setState` synchronously inside `useEffect` — `setImageSecondsLeft` is only called inside the `setInterval` callback (never in the effect body). The lazy `useState(() => ...)` initializer returns a value, not a setState call.
- ✅ No ref access during render — `cardRef` is attached to JSX elements via the `ref={cardRef}` prop, never read during render.
- ✅ All imports used — Crown/Layers/Zap/Trophy/Radio/Maximize2/Minimize2 unchanged in IdleView/ScoreboardView/WinnerView/header/footer; Mic/Lightbulb/Clock all used in the new code paths.
- ✅ Both new `useEffect`s (only one added in this task) have cleanup functions (`clearInterval`).

## Files Referenced (Read-Only)
- `/home/z/my-project/src/lib/types.ts` — `Question.questionType: 'text'|'image'|'oral'`, `Question.imageUrl?/answerText?/explanation?`, `CompetitionState.imagePhaseActive: boolean`, `CompetitionState.imagePhaseEndsAt: number | null`.
- `/home/z/my-project/src/lib/state-store.ts` — confirmed `imagePhaseEndsAt` is set to `Date.now() + 15000` when image phase starts; reset to null/false on show-question and reveal-answer.
- `/home/z/my-project/src/app/globals.css` — confirmed `--ad-*` CSS vars exist in both `.ad-root` (dark) and `.theme-light` blocks: `--ad-timer-ring/warning/mid`, `--ad-correct-bg/border/text`, `--ad-badge-bg/border/text`, `--ad-card-bg/border`, `--ad-question-text`, `--ad-tagalog-text`.
- `/home/z/my-project/eslint.config.mjs` — confirmed `@next/next/no-img-element` is OFF (so bare `<img>` is fine, consistent with AdminDashboard usage), `react-hooks/exhaustive-deps` is OFF, `react-hooks/purity` is OFF.
- `/home/z/my-project/agent-ctx/audience-display-features-full-stack-developer.md` — prior agent's design rationale for the `--ad-*` CSS var system and `ad-glass` class usage in light/dark themes.
