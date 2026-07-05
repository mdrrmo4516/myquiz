# Task: moderator-remove-buttons

**Agent:** full-stack-developer
**File edited:** `/home/z/my-project/src/components/quiz/ModeratorPanel.tsx`
**Status:** Complete — lint passes with zero errors.

## Summary of changes

### Scoring presets
- `POSITIVE_PRESETS`: `[20, 30, 50, 100]` → `[25, 50, 75, 100, 150, 200]`
- `NEGATIVE_PRESETS`: `[-20, -30, -50, -100]` → `[-25, -50, -75, -100, -150, -200]`

### Imports
Removed (no longer used after button removals):
- `Bell`, `Check`, `X` (used only by removed buttons / buzz indicator)
- `Zap`, `Megaphone` (already unused before this task)

Kept: `Trophy, RotateCcw, Crown, Search`.

### ScoringCard component
Props reduced from 11 to 4 — kept only:
- `p` (participant)
- `rank`
- `onAdjust` (delta => void)
- `delay`

Removed props: `isBuzzed`, `hasBuzz`, `currentQuestion`, `onBuzz`, `onClearBuzz`, `onMarkCorrect`, `onMarkWrong`.

Removed internal logic:
- `questionPoints` derived value
- `isBuzzed`-based conditional container styling (borderColor / background / boxShadow / `qbPulseBorder` animation) — now static premium glass.

Removed JSX:
- The bottom 3-col grid containing the blue **BUZZ** button, green **✓ +points** button, and red **✗ Wrong** button.
- The conditional "Clear buzz" link button.

Button grids changed from `grid-cols-4` to `grid-cols-3` so the 6 presets render as a clean 2×3 grid filling the vertical space freed by the removed row.

### Main panel
- `ScoringCard` usage now passes only `p`, `rank`, `onAdjust`, `delay`.
- Description text updated to: "Contestants write answers on illustration boards. Award or deduct points based on their answers."

### Leaderboard sidebar
- Removed the "Currently Answering" buzzed-participant indicator card at the bottom of the sidebar (the pulsing-border card with the `Bell` icon).
- Kept the leaderboard row styling logic (`isBuzzed` conditional border/bg/shadow) — harmless when `buzzedParticipantId` is null and outside this task's removal scope.

## Verification
- `cd /home/z/my-project && bun run lint` → `$ eslint .` with zero errors/warnings.
- dev.log shows clean compiles after the change.

## Notes for downstream agents
- The `BUZZ_IN` action and `emit.buzzIn` / `emit.clearBuzz` / `emit.markCorrect` / `emit.markWrong` are no longer invoked from the ModeratorPanel. If no other panel uses them, they can be considered for removal from `makeEmit` / the socket event map in a future cleanup task.
- `state.buzzedParticipantId` is still read by the leaderboard row styling in this file; if buzz is fully deprecated, that styling branch can be dropped too.
