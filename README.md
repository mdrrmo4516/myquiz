# 🏆 Quiz Bee Competition System

> A premium, real-time management platform for live quiz competitions — built for municipal government Disaster Preparedness (DRRM) competitions.

![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-5-blue?logo=typescript)
![Prisma](https://img.shields.io/badge/Prisma-ORM-green?logo=prisma)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-CSS-4-blue?logo=tailwindcss)
![React Query](https://img.shields.io/badge/React-Query-5-red?logo=reactquery)
![License](https://img.shields.io/badge/License-MIT-yellow)

---

## 📋 Table of Contents

1. [Overview](#-overview)
2. [About the App](#-about-the-app)
3. [Game Mechanics](#-game-mechanics)
4. [Game Flow](#-game-flow)
5. [Who Is Responsible (Roles & Responsibilities)](#-who-is-responsible-roles--responsibilities)
6. [Questions & Scoring](#-questions--scoring)
7. [School Grouping](#-school-grouping)
8. [Timer & Audio](#-timer--audio)
9. [Tech Stack](#-tech-stack)
10. [Getting Started](#-getting-started)
11. [Usage Guide](#-usage-guide)
12. [Project Structure](#-project-structure)
13. [Environment Variables](#-environment-variables)
14. [Roles & Permissions Matrix](#-roles--permissions-matrix)
15. [Screenshots / Demo](#-screenshots--demo)
16. [Roadmap](#-roadmap--future-improvements)
17. [Contributing](#-contributing)
18. [License](#-license)
19. [Credits](#-credits)

---

## 🎯 Overview

The **Quiz Bee Competition System** is a professional, real-time web application designed to manage live quiz bee competitions from start to finish. Built specifically for municipal government **Disaster Risk Reduction and Management (DRRM)** preparedness competitions (e.g. the **National Disaster Resilience Month 2026** quiz bee), it transforms the traditional paper-and-stopwatch quiz bee into a cinematic, televised-quality experience.

### The Problem

Running a live quiz bee competition typically involves:
- Paper question sheets that are hard to manage and display
- Manual scorekeeping on whiteboards prone to errors
- No way for the audience to see questions, timers, or scores clearly
- Difficulty coordinating between the host, moderator, and scorer
- No record of competition history or results

### The Solution

This system provides **four synchronized control panels** that work together in real time:

| Panel | Who uses it | Where |
|-------|-------------|-------|
| **Game Host** | The quiz master / host | Laptop on stage |
| **Game Moderator** | Score verifier (mobile companion app) | Phone or tablet — score from anywhere in the venue |
| **Game Master** | System administrator | Backstage laptop |
| **Audience Display** | Projected for everyone | Projector / LED wall |

All panels sync instantly via React Query polling (1.5 s) — when the host shows a question, the audience sees it immediately. When the moderator awards points, the scoreboard updates on every screen.

### School-Based Scoring

The system uses a **school-based scoring model**: each school has one or more students, and all students in the same school share the same score. When the moderator awards points to any student, all students in that school automatically receive the same points. Scoreboards and rankings display schools (not individual students), eliminating duplicate entries.

---

## 📖 About the App

The Quiz Bee Competition System is a **single-page Next.js application** that turns one laptop + one projector into a complete quiz-bee production studio. It was purpose-built for the **NDRM 2026 (National Disaster Resilience Month 2026)** inter-school quiz bee, where teams from multiple schools compete across four rounds of increasing difficulty.

### What makes it different

- **Cinematic audience display** — A full-screen projector view with a cinematic idle banner (floating logo, corner glows, orbiting sparks, shine sweeps), animated question cards, a circular SVG countdown timer centered in a 2×2 answer grid, particle effects, confetti on correct answers, and a podium-style scoreboard. Designed to be readable from the back of a hall.
- **School-based scoring** — Scores are tracked per **school** (team), not per student. All students in a school share the same score, so the scoreboard never shows duplicate entries and one click awards points to the whole team.
- **Three question types** — Standard multiple-choice text questions, image-identification questions, and oral (no-options) final-round questions. Each type has its own display behavior.
- **Four synchronized roles** — Host drives the questions, Moderator scores (from a phone), Admin configures, Audience Display projects. Everything updates in real time across all open panels.
- **Mobile companion app** — The Moderator panel is a PWA-installable mobile app with touch-friendly 3×2 scoring grids, haptic feedback, offline indicator, and a sticky standings bar — score from anywhere in the venue.
- **Replay & highlight reel** — Every key competition event (question shown, answer revealed, score change, winner declared) is recorded to an event log. The admin can replay the entire competition as a timeline with play/pause controls, or jump to highlight moments.
- **Offline-ready PWA** — Installable on any device with a service worker that caches the app shell + API responses for offline use. Works in venues with no internet.
- **Crash-recoverable** — Competition state (scores, used questions, round, display mode) is persisted to SQLite every 10 seconds. If the server restarts mid-competition, the state is restored (except the running timer, which the host must restart manually).
- **Bilingual** — Every question can carry an optional **Tagalog translation** shown below the English text (on the host panel and, for non-image questions, on the audience display).

### Default competition configuration

The seeded database ships with a ready-to-run NDRM 2026 competition:

- **15 categories** covering DRRM themes (Typhoon, Earthquake, Flood, Volcanic Eruption, Government Agencies, Emergency Kit, Fire Safety, NDRM 2026 Theme, Climate Change, Early Warning Systems, Disaster Preparedness, First Aid, Landslide, Tsunami, Community Resilience)
- **80 questions** across 4 rounds (see [Questions & Scoring](#-questions--scoring))
- **10 schools × 3 students each** (Team Matatag, Masipag, Malakas, Matapat, Makisig, Matalino, Mapusok, Maluya, Makusog, Masiba)
- **10 image-identification images** + **1 default background** (`bg1.webp`) + **1 cinematic logo** (`quiz-bee-logo.webp`) bundled in `/public/quiz-images/`

---

## 🎮 Game Mechanics

The quiz bee follows a **four-round progressive format** with increasing difficulty and point values. Each round uses a different mix of question types. A 5th **Clincher** round is available for tie-breaking.

### Rounds

| Round | Name | Difficulty | Question Types | Timer (default) |
|-------|------|-----------|----------------|-----------------|
| **Round 1** | Easy | Easy | Text MC (25 pts) + Image ID (50 pts) | 20 s |
| **Round 2** | Average | Average | Text MC (75 pts) + Image ID (100 pts) | 30 s |
| **Round 3** | Difficult | Difficult | Text MC (150 pts) | 45 s |
| **Final Round** | Oral | — | Oral (200 pts, no MC) | host-set |
| **Clincher** | Tie-Breaker | Difficult | Text MC (150 pts) | 45 s |

The Clincher round appears in the host's round selector when `clincherEnabled` is on **OR** a tie is detected (2+ schools sharing the top score). A pink "Tie detected — switch to the Clincher round to break it." banner appears on the host panel.

### Question types

1. **Text (Multiple Choice)** — A standard question with 4 options (A/B/C/D). Shown on the audience display as a question card on top, with a 2×2 answer grid below and a circular timer in the center. The host reveals the correct answer after the timer ends.
2. **Image Identification** — A question built around an image (e.g. "What emergency equipment is shown in this image?"). On the audience display, the image is shown inside the question card and the 4 options appear in the grid immediately — **the question text and Tagalog translation are hidden on the audience screen** (only "Identify the image…" is shown), while the **host panel** shows the full question text so the host can read it aloud. The timer does **not** auto-start; the host clicks **Start Timer** when ready.
3. **Oral (Final Round)** — No multiple-choice options. The audience display shows the question text + Tagalog + a microphone "Oral Round" indicator. After the host reveals the answer, the correct answer text and an optional explanation appear.

### Answering & verification

- Contestants answer by **raising illustration boards** (physical boards, not built into the app) — this is a live, in-person competition format.
- The **host** reads the question aloud, runs the timer, then clicks **Reveal Answer** to highlight the correct option in green and show the explanation on the audience screen.
- The **moderator** then verifies each school's answer and awards or deducts points using the preset buttons. Points apply to the **entire school** (all students in the same team), not to an individual student.
- The **moderator can undo** the last scoring action with a single tap (the Undo button shows the last delta, e.g. "Undo (+50)").

### Tie-breaking

If two or more schools share the top score when the winner is declared, the audience display automatically shows a **"We Have a Tie!"** screen listing the tied schools and a **"Tie Breaker Round Required"** banner (instead of a single champion). The host then switches to the **Clincher** round, plays additional questions, and re-declares the winner.

---

## 🔄 Game Flow

### Phase 1 — Setup (before the event, Game Master)

1. **Launch the app** → click **Game Master** (enter the session PIN if one is set in App Settings).
2. **Dashboard** tab — verify the seeded counts (categories / questions / participants). The dashboard shows 6 compact stat cards + a live **Audience Display Monitor** (a real-time mini-preview of what's on the projector).
3. **Categories** tab — add/edit/remove categories (name, color, description, order).
4. **Questions** tab — add/edit/remove questions. For each question set: type (text/image/oral), difficulty, points, the 4 options, the correct answer index, optional Tagalog translation, optional explanation, and (for image questions) the image path.
5. **Participants** tab — add/edit/remove participants. Assign each student to a **team** (the team name is the school grouping key), a color, and an order. Students sharing the same `team` value share the same score.
6. **App Settings** tab — configure display options (font size, theme, confetti, sound effects) and system settings (session PIN, danger zone for resets).
7. **Import / Export** tab (optional) — import a CSV of participants or questions, or restore a JSON backup from a previous event.
8. Sidebar → **Start Competition** (sets status to `RUNNING`).

### Phase 2 — Live Play (during the event)

9. **Projector** — open the app in a separate browser tab and click **Audience Display**. Press **`F`** (or the fullscreen button) to enter fullscreen. The idle screen shows the cinematic banner (floating logo, corner glows, sparks). Keep this tab open — it updates automatically.
10. **Host laptop** — open **Game Host**. Pick the round (Round 1 Easy → Round 2 Average → Round 3 Difficult → Final Round Oral). The question bank filters to that round.
11. **Moderator phone** — open **Game Moderator** on a phone or tablet (install as a PWA for the best experience). Score from anywhere in the venue.
12. **For each question:**
    a. Host clicks a question in the Question Bank → it previews locally (PREVIEW ONLY — not yet on the audience screen).
    b. Host clicks **Show Question** → the question broadcasts to the Audience Display. The timer does **not** auto-start.
       - *Text questions:* question text + Tagalog + 4 options + center timer appear.
       - *Image questions:* image + 4 options appear; question text/Tagalog hidden on audience screen (host panel shows them).
       - *Oral questions:* question text + Tagalog + mic indicator appear (no options grid).
    c. Host reads the question aloud, then clicks **Start Timer** → the countdown begins (auto-set to 20/30/45 s based on difficulty). Beeps play on the host + audience during the final seconds. The timer counts down in real time on all panels.
    d. Contestants raise their illustration boards.
    e. When time is up (or the host clicks **Stop**), the host clicks **Reveal Answer** → the correct option highlights in green and the explanation card appears on the audience screen. The question is marked `used`.
    f. **Moderator** verifies each school's answer and taps the appropriate preset button (3×2 grid on mobile):
       - Correct: **+25 / +50 / +75 / +100 / +150 / +200** (match the question's point value).
       - Wrong: **−25 / −50 / −75 / −100 / −150 / −200** (only if deductions are enabled).
       - Points apply to **all students in that school**. Haptic feedback confirms each tap.
    g. Host clicks **Clear** (or waits for auto-advance, if enabled) to return the audience display to idle.
13. **Between rounds** — the host or moderator toggles **Scoreboard** to flash the live school standings on the audience screen.

### Phase 3 — Endgame

14. After the final round, the host or moderator toggles **Declare Winner**.
    - The system groups participants by school, sums each school's score, and picks the highest.
    - If there's a **clear winner**, the audience display shows the champion school with confetti, the score, and the top 3 students.
    - If there's a **tie** (2+ schools share the top score), the audience display shows "WE HAVE A TIE!" with the tied school names and a "TIE BREAKER ROUND REQUIRED" banner.
15. **Tie breaker** — the host switches to the Clincher round; plays clincher questions; the moderator awards points; the winner is re-declared.
16. **Export results** — Game Master → Import/Export → export the final results as a PDF report (school-grouped rankings) or CSV.
17. **Replay** — Game Master → Replay tab → review the event timeline, watch highlights, or play back the entire competition with the playback simulator.

### Phase 4 — Reset (between events)

18. Game Master sidebar → **Reset Competition** (confirm prompt) — wipes the current question, resets all scores to 0, marks all questions unused, resets the round to 1, sets status to `IDLE`, clears the buzz log, and stops the timer.

### Crash recovery (automatic)

- Competition state is persisted to SQLite **every 10 seconds** (scores, used-question flags, round, display mode, timer duration/remaining, answer-revealed flag, buzzed participant).
- If the server restarts mid-competition, `restoreState()` reloads that state on the next `/api/state` request — **except the running timer**, which is always forced to `false` (the host must click Start Timer again). This prevents a phantom timer from continuing after a crash.

---

## 👥 Who Is Responsible (Roles & Responsibilities)

The system defines **four roles**, each with a dedicated panel. All four run from the same app URL — the user picks a role from the home screen.

### 🎙️ Game Host (quiz master)

The host is the **on-stage emcee** who drives the live competition.

**Responsibilities:**
- Select the active round (Easy / Average / Difficult / Oral / Clincher).
- Pick questions from the filtered question bank and preview them locally.
- **Show Question** — broadcast the question to the audience display.
- **Start Timer** — begin the countdown (does NOT auto-start, even for image questions).
- **Pause / Stop / Resume** the timer as needed.
- **Reveal Answer** — highlight the correct option and show the explanation.
- **Clear** the display back to idle between questions.
- Toggle the **Scoreboard** and **Declare Winner** views on the audience display.

**Controls:** Show Question, Start Timer, Pause, Stop, Reveal Answer, Clear, Scoreboard toggle, Declare Winner toggle, Back to Idle toggle, timer-duration dropdown.

### 🏆 Game Moderator (score verifier — mobile companion app)

The moderator is the **backstage scorer** who verifies answers and manages points. The moderator panel is a **PWA-installable mobile app** optimized for phones and tablets.

**Responsibilities:**
- Watch the contestant illustration boards after each question.
- Verify each school's answer against the revealed correct answer.
- **Award points** to the correct school using the preset buttons (+25 to +200).
- **Deduct points** if wrong and deductions are enabled (−25 to −200).
- **Undo** the last scoring action with a single tap.
- Points apply to the **whole school** — one tap scores the entire team.
- Toggle the **Scoreboard** and **Declare Winner** views.
- **Reset All scores** to 0 (with confirm prompt) if a scoring error needs a fresh start.

**Mobile features:**
- **3×2 button grid** — The ±point preset buttons wrap into a 3-column × 2-row grid on mobile for easy tapping (44px minimum touch targets).
- **Collapsible Actions menu** — Scoreboard, Declare Winner, Undo, and Reset are behind an "Actions" dropdown to save vertical space.
- **Current question mini-display** — A bar showing the active question text, live timer countdown, and points badge — so the moderator always knows what's being asked.
- **Haptic feedback** — Vibration on every scoring action (positive: 15ms, negative: buzz pattern, undo: 20ms tap).
- **PWA install banner** — "Install Quiz Bee" prompt appears on mobile for home-screen installation.
- **Offline badge** — Red "Offline" indicator when the device loses Wi-Fi.
- **Sticky top-3 standings bar** — Pinned to the bottom of the screen so the moderator can see standings while scrolling.

**Controls:** Per-school scoring rows with 12 preset buttons (6 positive, 6 negative), Undo button, search box, Actions menu (scoreboard/declare/undo/reset), sticky standings bar.

### ⚙️ Game Master (system administrator)

The admin is the **backstage technician** who configures and oversees the entire system. This panel is **PIN-protected** if a session PIN is set.

**Responsibilities:**
- **Dashboard** — monitor 6 compact stat cards (Categories, Questions, Asked, Participants, Answered, Remaining) + the **Audience Display Monitor** (a live 16:9 mini-preview of what's on the projector — shows idle, question, scoreboard, or winner mode in real time) + the live school leaderboard + the scoring activity log.
- **Categories** — full CRUD on question categories.
- **Questions** — full CRUD on questions (type, difficulty, points, options, correct answer, Tagalog, explanation, image).
- **Participants** — full CRUD on participants (team, color, order, photo, school).
- **Replay** — view the event timeline, watch highlights, play back the competition, export the event log as JSON.
- **App Settings** — configure display options (font size, theme, confetti, sound effects) and system settings (session PIN, danger zone for resets).
- **Import / Export** — JSON backup/restore, participants CSV, questions CSV, results PDF, buzz-log CSV.
- **Start / Pause / Reset Competition** from the sidebar quick actions.

**Controls:** 7 sidebar tabs (Dashboard, Categories, Questions, Participants, Replay, App Settings, Import/Export) + quick-action buttons (Start Competition, Pause, Reset Competition).

### 📺 Audience Display (projector)

The audience display is a **read-only cinematic view** projected for everyone in the venue. It has no controls beyond fullscreen and exit.

**What it shows (by display mode):**
- **idle** — Cinematic banner: floating `quiz-bee-logo.webp` with halo + shine sweep, 4 corner color glows (amber/teal/magenta/indigo), 5 orbiting sparks, diagonal shine sweep, "Standby" badge, "Waiting for the Game Host…" text. Adapts between dark theme (bg photo + vignette) and light theme (paper gradient + pastel aurora + ray beams).
- **question** — Question card (text + optional image) with a 2×2 answer grid and a circular SVG countdown timer centered in the grid. For image questions, the question text/Tagalog are hidden and "Identify the image…" is shown instead. Default background is `bg1.webp`.
- **scoreboard** — "SCHOOL SCOREBOARD" header with a podium layout: **1st place featured alone on top**, **2nd & 3rd inline below**, and ranks 4+ in a 3-column grid. Grouped by school (no duplicates).
- **winner** — Champion school reveal with confetti and top 3 students, OR a "We Have a Tie!" screen with tied schools and a tie-breaker banner.

**Controls:** Fullscreen toggle (button or `F` key), Exit (hover-reveal). Theme and visual effects follow the admin's App Settings.

---

## ❓ Questions & Scoring

### Question types

| Type | Has options? | Has image? | Used in | Display on audience screen |
|------|:---:|:---:|---------|-----------------------------|
| `text` | ✅ (4) | ❌ | Rounds 1, 2, 3 | Full question text + Tagalog + 2×2 options grid + center timer |
| `image` | ✅ (4) | ✅ | Rounds 1, 2 | Image + "Identify the image…" caption + 2×2 options grid + center timer (question text & Tagalog **hidden**, shown only on host panel) |
| `oral` | ❌ | ❌ | Final Round | Question text + Tagalog + mic indicator (no options grid); after reveal shows answerText + explanation |

### Scoring matrix (default seeded values)

| Round | Difficulty | Text points | Image points | Oral points | # Text Q | # Image Q | # Oral Q |
|-------|-----------|:-----------:|:------------:|:-----------:|:--------:|:---------:|:--------:|
| Round 1 | Easy | 25 | 50 | — | 30 | 7 | — |
| Round 2 | Average | 75 | 100 | — | 20 | 3 | — |
| Round 3 | Difficult | 150 | — | — | 15 | — | — |
| Final | — | — | — | 200 | — | — | 5 |
| **Total** | | | | | **65** | **10** | **5** = **80 questions** |

Point values are defined in the `SCORING_MATRIX` constant (`src/lib/types.ts`). The moderator's preset buttons mirror these values (+25/+50/+75/+100/+150/+200 and their negatives).

### How scoring works (state-store actions)

Scoring is **school-wide** — every scoring action finds all participants sharing the same `team` and applies the same delta to each. The relevant action types in `src/lib/state-store.ts`:

| Action | Payload | Behavior | School-wide? |
|--------|---------|----------|:---:|
| `ADJUST_SCORE` | `{ participantId, delta }` | Adds `delta` to **every schoolmate**; clamps to ≥0 unless `allowNegativeScores` is on. Records the action to the activity log + event log. | ✅ |
| `UNDO_LAST_SCORE` | — | Reverts the most recent `ADJUST_SCORE`: reverses the delta on all schoolmates of the last-scored participant, pops the activity log entry. | ✅ |
| `RESET_SCORES` | — | Sets every participant's score to 0. | ✅ (all) |
| `RESET_COMPETITION` | — | Wipes scores, marks all questions unused, resets round to 1, status to `IDLE`, clears buzz log + event log, stops timer. | ✅ (all) |

**Undo:** The moderator's Undo button reverts the last scoring action. The button shows the last delta (e.g. "Undo (+50)") so the moderator knows exactly what they'd revert. Disabled when there's nothing to undo.

**Activity log:** Every scoring action (`ADJUST_SCORE`) is recorded in `state.buzzLog` as a `BuzzLogEntry` (timestamp, participant, correct/wrong, points). The admin can view this on the Dashboard and export it as CSV.

**Event log (replay):** Key competition events are also recorded in `state.eventLog` for the Replay tab: `SHOW_QUESTION`, `REVEAL_ANSWER` (highlight), `ADJUST_SCORE` (highlight if |delta| ≥ 100), `UNDO_LAST_SCORE`, `DECLARE_WINNER` (highlight), `RESET_COMPETITION` (highlight). Capped at 500 entries, in-memory only (not persisted to SQLite).

---

## 🏫 School Grouping

The system uses a **school-based (team-based) scoring model**. Each participant belongs to a school/team, and all students in the same school share a single score. This eliminates duplicate scoreboard entries and lets one click score an entire team.

### How grouping works

The `groupBySchool()` helper in `src/lib/types.ts` groups participants into `SchoolGroup` objects:

```typescript
interface SchoolGroup {
  schoolName: string   // the team/school name
  score: number        // shared score (all students have the same score)
  color: string        // the school's color (from the first student)
  students: Participant[]  // all students in this school
}
```

**Grouping key (fallback chain):** `participant.team || participant.school || participant.name`

- In the seeded data, every participant has a `team` set (e.g. "Team Matatag"), so `team` is used as the school name.
- If `team` is empty, it falls back to `school`, then to the participant's `name` (treating each participant as their own "school").

### Score synchronization

Because all scoring actions (`ADJUST_SCORE`, `UNDO_LAST_SCORE`) compute the same grouping key and apply the same delta to **every schoolmate**, all students in a school always have identical scores. The `groupBySchool()` function reads each participant's score (they're all the same), so there's never a discrepancy on the scoreboard.

### Where grouping is used

- **Audience Display scoreboard** — Top-3 podium (1st featured, 2nd & 3rd inline) + ranks 4+ in a 3-column grid, all grouped by school.
- **Audience Display winner** — Champion school + its top 3 students; tie detection across schools.
- **Host panel standings** — Live school leaderboard sidebar.
- **Moderator panel** — One scoring row per school (not per student), so the moderator scores teams, not individuals. Sticky top-3 bar on mobile.
- **Admin dashboard** — School-grouped leaderboard + scoring activity log + Audience Display Monitor preview.
- **PDF/CSV export** — Rankings grouped by school with the student roster listed under each.

---

## ⏱️ Timer & Audio

### Timer

- **Default durations** (configurable in App Settings type, but UI controls were removed): Easy = 20 s, Average = 30 s, Difficult = 45 s, fallback = 30 s.
- **Host dropdown options:** 10, 15, 20, 30, 45, 60, 90, 120 seconds.
- **Auto-set:** When the host shows a question, the timer duration is auto-set based on the question's difficulty (the host can still change it before clicking Start Timer).
- **Behavior:** The timer counts down in 1-second ticks. On reaching 0 it auto-stops and plays an end beep. If `autoAdvance` is enabled, the display clears to idle after `gracePeriod` seconds (default 5 s).
- **Image questions:** The timer does **not** auto-start — the host must click **Start Timer** manually.
- **Crash recovery:** A running timer is **never** restored after a server restart — the host must click Start Timer again.
- **Visual:** On the audience display, the timer renders as a circular SVG ring (with a glowing progress arc) centered in the 2×2 answer grid, with the remaining seconds in the middle.
- **Real-time:** The timer counts down in real time on all panels (server `setInterval` updates `timerRemaining` every second + recomputes the ETag so polling clients see the change).

### Audio

- All sounds are **procedurally generated** via the Web Audio API (no audio files needed).
- Countdown beeps play during the final seconds of the timer on both the host panel and the audience display.
- A distinct end beep plays when the timer reaches 0.
- Sound is gated by the `enableSoundEffects` setting (default: on) — toggle in App Settings → Display Settings.

---

## 🛠️ Tech Stack

| Layer | Technology | Notes |
|-------|-----------|-------|
| **Framework** | Next.js 16 (App Router) | TypeScript, Turbopack, standalone output |
| **Language** | TypeScript 5 | `strict: true`, `ignoreBuildErrors: false` |
| **Styling** | Tailwind CSS 4 + shadcn/ui | Glassmorphism, premium SaaS aesthetic |
| **Database** | Prisma ORM 6 + SQLite | WAL mode enabled, `prisma migrate` for schema history |
| **Real-Time Sync** | React Query 5 (HTTP polling, 1.5 s) | ETag/304 server-side, exponential backoff on errors |
| **Server State** | In-memory singleton + SQLite persistence | Crash recovery every 10 s |
| **Validation** | Zod 4 | All API routes validated |
| **Logging** | Pino + pino-pretty | Structured JSON logs with module context |
| **Icons** | Lucide React | `optimizePackageImports` enabled |
| **Audio** | Web Audio API | Procedural sound generation (no audio files) |
| **Fonts** | Inter (via `@fontsource/inter`) | Weights 300–900 |
| **PWA** | Service Worker + Web App Manifest | Offline-first caching, installable, 3 app shortcuts |
| **React** | React 19 | `reactStrictMode: true` |
| **Package Manager** | Bun | Fast installs, dev server, and production runtime |
| **Deployment** | Self-hosted (offline LAN-ready) | Single machine, projector, and optional LAN devices |

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** 18+ (or Bun runtime)
- **Bun** package manager (recommended) — [install](https://bun.sh)
- A modern browser (Chrome, Firefox, Safari, Edge)

### Installation

```bash
# 1. Clone the repository
git clone https://github.com/your-org/quiz-bee-system.git
cd quiz-bee-system

# 2. Install dependencies
bun install

# 3. Set up environment variables
cp .env.example .env
# Edit .env with your database URL and other settings

# 4. Push the database schema (or use migrations)
bun run db:push
# OR: bun run db:migrate  (uses prisma/migrations/ for schema history)

# 5. Seed the database with demo data
curl -X POST http://localhost:3000/api/seed
# Or use the Game Master → Import/Export → "Reseed Demo Data" button
```

### Running Locally

```bash
# Start the development server (port 3000)
bun run dev

# The app runs on http://localhost:3000
# Open it in your browser — you'll see the role selection screen
```

### Build & Deployment

```bash
# Build for production (standalone output)
bun run build

# Start the production server (runs via bun for speed)
bun run start
```

### Linting & Type Checking

```bash
# Check code quality (0 errors required)
bun run lint

# Type check (0 errors required)
bunx tsc --noEmit
```

### Health Check

```bash
# Verify the server is healthy (DB reachable, WAL active, state hydrated)
curl http://localhost:3000/api/health
# → {"status":"ok","db":true,"hydrated":true,"wal":true,"uptime":...}
```

---

## 📖 Usage Guide

### Step 1: Set Up Questions & Participants (Game Master)

1. Open the app and click **Game Master**. Enter the PIN if one is configured.
2. Go to the **Categories** tab — verify the 15 DRRM categories exist (or create your own).
3. Go to the **Questions** tab — add or edit questions:
   - Set the **question type** (Text, Image ID, or Oral).
   - For image questions, use local images in `/public/quiz-images/` (e.g. `/quiz-images/fire-exting.webp`).
   - Add a **Tagalog translation** (optional).
   - Add an **explanation** that shows after the answer reveal.
   - Set the **points** (25/50/75/100/150/200) based on the round.
4. Go to the **Participants** tab — add contestants with names and school/team affiliations. Students from the same school share the same score.
5. Go to **App Settings** → configure display options (font size, theme, confetti, sound effects) and system settings (session PIN).
6. Click **Save Settings** to sync to all panels.

### Step 2: Launch the Audience Display

1. Open a **new browser tab** (or a different device connected to the projector).
2. Navigate to the app URL and click **Audience Display**.
3. Press **`F`** (or hover and click the fullscreen button) to enter fullscreen.
4. The display shows the cinematic idle banner (floating logo, corner glows, sparks) with `bg1.webp` as the default background.
5. Keep this tab open — it will automatically update as the host controls the competition.

### Step 3: Run the Live Round (Game Host)

1. Open the app on the host's laptop and click **Game Host**.
2. **Select a round** (Round 1: Easy, Round 2: Average, Round 3: Difficult, Final Round, or Clincher for tie-breakers).
3. The question bank automatically filters to show only that round's questions.
4. **Click a question** to preview it locally (it won't show on the audience screen yet).
5. Click **Show Question** to broadcast it to the Audience Display.
   - For **text questions**: question text + Tagalog + options appear immediately.
   - For **image questions**: image + options appear immediately (question text hidden on audience screen; shown only on host panel). The timer does **not** auto-start.
   - For **oral questions**: question text + Tagalog + mic indicator appear (no options).
6. Read the question aloud, then click **Start Timer**.
7. The countdown begins — beeps play during the last seconds. The timer counts down in real time on all panels.
8. When the timer reaches zero, it auto-stops with a distinct end beep.
9. Click **Reveal Answer** to highlight the correct option and show the explanation.

### Step 4: Score the Round (Game Moderator — Mobile App)

1. Open the app on the moderator's **phone** and click **Game Moderator** (or install as a PWA).
2. After contestants raise their illustration boards, verify each answer.
3. Tap the appropriate **+points** button for the correct **school** (3×2 grid on mobile):
   - +25 for easy text, +50 for easy image
   - +75 for average text, +100 for average image
   - +150 for difficult text, +200 for oral
4. All students in that school automatically receive the same score. Haptic feedback confirms the tap.
5. Use **-points** buttons for deductions if needed (and if deductions are enabled).
6. Tap **Undo** to revert the last scoring action (shows the last delta, e.g. "Undo (+50)").
7. The scoreboard updates instantly on the Host panel, Audience Display, and Game Master dashboard.

### Step 5: Show Scoreboard & Declare Winner

1. On the Host or Moderator panel, toggle the **Scoreboard** switch to show the full-screen school leaderboard (podium layout: 1st on top, 2nd/3rd inline, rest in 3 columns).
2. After the final round, toggle the **Declare Winner** switch:
   - **Clear winner**: Shows the champion school name with confetti, score, and top 3 students.
   - **Tie**: Shows "WE HAVE A TIE!" with all tied school names and a "TIE BREAKER ROUND REQUIRED" message.
3. Use **Game Master → Import/Export** to export the final results as a PDF report (school-grouped rankings).

### Step 6: Replay the Competition (Game Master)

1. Go to **Game Master → Replay** tab.
2. View the **event timeline** — every question shown, answer revealed, score change, and winner declaration is logged with a timestamp.
3. Browse the **highlight reel** — key moments (answer reveals, big score changes ≥100 pts, winner declaration) are highlighted in amber.
4. Click **Play Replay** to watch the competition unfold event-by-event (1.5 s per event, auto-scrolling).
5. Click **Export** to download the event log as a JSON file for archival.

---

## 📁 Project Structure

```
quiz-bee-system/
├── prisma/
│   ├── schema.prisma              # Database schema (7 models: User, Category, Question, Participant, ScoreHistory, CompetitionState, Settings)
│   └── migrations/                # Prisma migration history (init migration)
├── public/
│   ├── manifest.json              # PWA Web App Manifest (3 shortcuts: Host, Moderator, Display)
│   ├── sw.js                      # Service Worker (offline-first caching: network-first for API, stale-while-revalidate for app shell)
│   └── quiz-images/               # Question images + bg1.webp (default bg) + quiz-bee-logo.webp (idle banner logo)
├── src/
│   ├── app/
│   │   ├── api/                   # 14 API routes (state, action, health, event-log, categories, questions, participants, competition, seed, import-export)
│   │   ├── error.tsx              # Next.js error boundary (friendly recovery UI)
│   │   ├── globals.css            # Tailwind + design tokens + idle banner animations (~985 lines)
│   │   ├── layout.tsx             # Root layout (Inter font, QueryProvider, Toaster, PWA meta, SW registration)
│   │   └── page.tsx               # Home screen — role selection (host/moderator/admin/display)
│   ├── components/
│   │   ├── quiz/
│   │   │   ├── AdminDashboard.tsx # Game Master shell (200 lines) — sidebar nav + Quick Actions + tab switching
│   │   │   ├── AudienceDisplay.tsx# Projector view shell (258 lines) — fullscreen, theme, effects, dispatches to view components
│   │   │   ├── HostPanel.tsx      # Game Host shell (252 lines) — 3-column layout, round selection, timer controls
│   │   │   ├── ModeratorPanel.tsx # Game Moderator (543 lines) — mobile companion app with 3×2 scoring grid, haptics, PWA install
│   │   │   ├── ModeSelect.tsx     # Role selection screen (4 cards)
│   │   │   ├── PinGate.tsx        # Session PIN protection (admin)
│   │   │   ├── effects.tsx        # Particle field + confetti canvas
│   │   │   └── shared.tsx         # Shared UI primitives (Badge, PremiumButton, ToggleSwitch, StatCard, etc.)
│   │   ├── quiz/admin/            # Admin tab components (8 files)
│   │   │   ├── OverviewTab.tsx    # Dashboard: 6 stat cards + Audience Display Monitor + leaderboard + activity log
│   │   │   ├── CategoriesTab.tsx  # Categories CRUD
│   │   │   ├── QuestionsTab.tsx   # Questions CRUD
│   │   │   ├── ParticipantsTab.tsx# Participants CRUD
│   │   │   ├── ReplayTab.tsx      # Replay & highlight reel (timeline, playback, export)
│   │   │   ├── SettingsTab.tsx    # App Settings (Display + System sections only)
│   │   │   ├── ImportExportTab.tsx# JSON/CSV import + export
│   │   │   └── shared.tsx         # Shared admin UI (FieldLabel, PremiumInput, etc.)
│   │   ├── quiz/audience/         # Audience display view components (5 files)
│   │   │   ├── IdleView.tsx       # Cinematic idle banner (dark/light themes, logo, glows, sparks, sweep)
│   │   │   ├── QuestionView.tsx   # Question card + 2×2 answer grid + center timer
│   │   │   ├── ScoreboardView.tsx # Podium scoreboard (1st featured, 2nd/3rd inline, rest 3-col grid)
│   │   │   ├── WinnerView.tsx     # Champion reveal + tie detection
│   │   │   └── shared.tsx         # CIRCUMFERENCE, fontSizeClasses, medalColors
│   │   ├── quiz/host/             # Host subcomponents (6 files)
│   │   │   ├── Header.tsx         # Top nav + timer duration dropdown
│   │   │   ├── RoundSelector.tsx  # Round buttons + tie-detection banner
│   │   │   ├── QuestionBank.tsx   # Left column: search + filtered question list
│   │   │   ├── ActiveQuestion.tsx # Center: question preview + controls
│   │   │   ├── SchoolStandings.tsx# Right column: live school rankings
│   │   │   └── shared.tsx         # ROUNDS array, TIMER_OPTIONS, RoundDef
│   │   └── ui/                    # shadcn/ui component library
│   └── lib/
│       ├── db.ts                  # Prisma client singleton + WAL mode enabler
│       ├── logger.ts              # Pino structured logger (module-scoped child loggers)
│       ├── query-client.tsx       # React Query client + QueryProvider
│       ├── validation.ts          # Zod schemas for all API routes (categories, questions, participants, action, import-export)
│       ├── queries.ts             # DB query helpers
│       ├── state-store.ts         # In-memory competition state + action dispatcher (24 actions) + ETag + event log recorder
│       ├── settings.ts            # Settings persistence (localStorage) + PDF/CSV export
│       ├── types.ts               # Shared types (Question, Participant, SchoolGroup, AppSettings, CompetitionState, EventLogEntry)
│       ├── use-quiz-state.ts      # React Query hook: polls /api/state every 1.5s + emit() for actions
│       ├── emit-compat.ts         # makeEmit() — named action dispatchers
│       ├── sound.ts               # Web Audio API procedural sounds
│       └── utils.ts               # cn() class merge helper
├── .env                           # DATABASE_URL
├── eslint.config.mjs              # Tightened ESLint (no-unused-vars, exhaustive-deps, no-console = error)
├── next.config.ts                 # standalone output, ignoreBuildErrors: false, reactStrictMode: true
├── package.json                   # Scripts: dev, build, start, lint, db:push, db:migrate
└── README.md                      # You are here
```

---

## 🔐 Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `DATABASE_URL` | Prisma SQLite database path | `file:/home/z/my-project/db/custom.db` |
| `LOG_LEVEL` | Pino log level (`debug`/`info`/`warn`/`error`) | `info` (production), `debug` (development) |

> Create a `.env` file in the project root with these variables. The app reads it automatically.

---

## 👥 Roles & Permissions Matrix

| Capability | Game Host | Game Moderator | Game Master | Audience Display |
|-----------|:---------:|:--------------:|:-----------:|:----------------:|
| View questions | ✅ | ❌ | ✅ | ✅ (active Q only) |
| Select/show questions | ✅ | ❌ | ✅ | ❌ |
| Control timer (start/pause/stop) | ✅ | ❌ | ✅ | ❌ |
| Reveal answer | ✅ | ❌ | ✅ | ❌ |
| Award/deduct points (per school) | ❌ | ✅ | ✅ | ❌ |
| Undo last scoring action | ❌ | ✅ | ✅ | ❌ |
| Manage questions (CRUD) | ❌ | ❌ | ✅ | ❌ |
| Manage participants (CRUD) | ❌ | ❌ | ✅ | ❌ |
| Manage categories (CRUD) | ❌ | ❌ | ✅ | ❌ |
| Configure app settings | ❌ | ❌ | ✅ | ❌ |
| Import/export data | ❌ | ❌ | ✅ | ❌ |
| Start/pause/reset competition | ❌ | ❌ | ✅ | ❌ |
| Reset all scores | ❌ | ✅ | ✅ | ❌ |
| Toggle scoreboard | ✅ | ✅ | ✅ | ❌ |
| Declare winner | ✅ | ✅ | ✅ | ❌ |
| View school scoreboard | ✅ | ✅ | ✅ | ✅ |
| View scoring activity log | ❌ | ❌ | ✅ | ❌ |
| View replay event log | ❌ | ❌ | ✅ | ❌ |
| View audience display monitor | ❌ | ❌ | ✅ | ❌ |
| Fullscreen toggle | ❌ | ❌ | ❌ | ✅ |
| Theme switching (dark/light) | ❌ | ❌ | ✅ (setting) | ✅ (applies) |
| Session PIN protection | ❌ | ❌ | ✅ | ❌ |
| PWA install (mobile) | ❌ | ✅ | ❌ | ❌ |

---

## 📸 Screenshots / Demo

> _Add your screenshots here — place image files in `public/screenshots/` or use external URLs._

| Screen | Description |
|--------|-------------|
| ![Mode Select](public/screenshots/mode-select.png) | Role selection screen — choose Host, Moderator, Master, or Display |
| ![Host Panel](public/screenshots/host-panel.png) | Game Host with round selector, question bank, timer controls, and school standings |
| ![Moderator Panel](public/screenshots/moderator-panel.png) | Game Moderator mobile companion app — 3×2 scoring grid, haptic feedback, sticky standings |
| ![Admin Dashboard](public/screenshots/admin-dashboard.png) | Game Master dashboard — 6 stat cards, Audience Display Monitor (live preview), school leaderboard |
| ![Audience Display - Idle](public/screenshots/audience-idle.png) | Cinematic idle banner — floating logo, corner glows, orbiting sparks, "Standby" |
| ![Audience Display - Question](public/screenshots/audience-question.png) | Audience Display showing a text question with 2×2 answer grid and center timer |
| ![Audience Display - Image Question](public/screenshots/audience-image.png) | Image identification question — image + options + center timer (question text hidden) |
| ![Audience Display - Scoreboard](public/screenshots/audience-scoreboard.png) | School scoreboard with podium layout (1st featured, 2nd/3rd inline, rest in 3 columns) |
| ![Audience Display - Winner](public/screenshots/audience-winner.png) | Champion school reveal with confetti and top 3 students |
| ![Audience Display - Tie Breaker](public/screenshots/audience-tie.png) | Tie breaker screen when schools share the top score |
| ![Replay Tab](public/screenshots/replay-tab.png) | Replay & highlight reel — event timeline, playback controls, export |
| ![App Settings](public/screenshots/app-settings.png) | Settings tab — Display Settings + System Settings |

### Live Demo

`[Add link to live demo deployment — e.g., https://quizbee-demo.vercel.app]`

---

## 🗺️ Roadmap / Future Improvements

This roadmap is derived from a full codebase audit. Items are grouped by priority and tagged with the files they touch.

### ✅ Completed

- [x] **Real-time sync** — React Query polling (1.5 s) with exponential backoff + immediate refetch on actions
- [x] **Tie-breaker detection** — Automatic tie detection with "TIE BREAKER ROUND REQUIRED" message + Clincher round
- [x] **School-based scoring** — All students in a school share the same score (`groupBySchool`)
- [x] **Image identification** — Image + options shown immediately; timer starts manually (no auto image phase)
- [x] **Oral round** — Final round with no multiple choice
- [x] **Tagalog translation** — Optional Tagalog text below each English question
- [x] **Explanation display** — Short explanation after answer reveal
- [x] **Light/dark theme** — Outdoor-ready high-contrast theme for daylight projection
- [x] **Session PIN** — 4-digit PIN gate on Game Master
- [x] **Podium scoreboard** — 1st featured, 2nd/3rd inline, rest in 3-column grid
- [x] **Crash recovery** — State persisted every 10 s to SQLite; restored on restart (except running timer)
- [x] **Cinematic audience display** — Particle field, confetti, circular SVG timer centered in 2×2 grid
- [x] **Cinematic idle banner** — Floating logo, corner glows, orbiting sparks, shine sweep (dark + light themes)
- [x] **Mobile companion app** — Moderator panel with 3×2 scoring grid, haptics, PWA install, offline badge
- [x] **Replay & highlight reel** — Event log + timeline + playback simulator + export
- [x] **PWA / offline mode** — Installable, service worker, offline caching
- [x] **Audience Display Monitor** — Live mini-preview of the projector on the admin dashboard
- [x] **Undo scoring** — Revert the last scoring action with one tap
- [x] **Input validation** — Zod schemas on all API routes (questionType/difficulty enums, hex colors, safe image URLs)
- [x] **Error boundary** — `src/app/error.tsx` with friendly recovery UI
- [x] **TypeScript build checks** — `ignoreBuildErrors: false` (TS errors fail the build)
- [x] **React StrictMode** — `reactStrictMode: true` (surfaces effect-cleanup bugs)
- [x] **Tightened ESLint** — `no-unused-vars`, `exhaustive-deps`, `no-console`, `no-unreachable` = error
- [x] **Structured logging** — Pino with module-scoped child loggers
- [x] **SQLite WAL mode** — `PRAGMA journal_mode=WAL` + `busy_timeout=5000`
- [x] **Health check endpoint** — `/api/health` returns DB/WAL/hydration status
- [x] **Prisma migrations** — `prisma/migrations/` with init migration
- [x] **Component splitting** — AdminDashboard (200 lines), AudienceDisplay (258), HostPanel (252) with subcomponent files

---

### 🔴 High Priority — Security & Correctness

- [ ] **Server-side authentication & authorization** — `POST /api/action` and `GET /api/state` currently have NO auth. Anyone on the LAN can reset the competition, award arbitrary points, or read the full question bank with correct answers. Add a server-checked session token or PIN.
- [ ] **Remove orphan dependencies** — `qrcode.react` and `socket.io-client` are in `package.json` but not imported anywhere in `src/` (leftovers from removed features).
- [ ] **Remove orphan images** — `quiz-bee-bg-dark.webp`, `quiz-bee-grain.webp`, `event-banner.webp` are in `public/quiz-images/` but not referenced in any `src/` file.
- [ ] **Fix server-side ETag / client mismatch** — The server still sends 304 responses with ETags, but the client (`use-quiz-state.ts`) no longer sends `If-None-Match`. Either remove the server ETag logic or re-enable client-side ETag handling.

---

### 🟠 High Priority — Incomplete Features

- [ ] **Persist event log to SQLite** — The `eventLog` is in-memory only (not in the Prisma schema). It's cleared on server restart. Add a column or table to persist it for cross-session replay.
- [ ] **Clean up AppSettings type** — The `AppSettings` interface still has all original fields (Branding, Timer, Scoring Rules, Advanced Display), but only Display + System have UI controls. Either remove the unused fields from the type or re-add UI controls.

---

### 🟡 Medium Priority — Architecture & Performance

- [ ] **Batch persist in a single transaction** — `persistState()` currently builds a transaction array but could be further optimized.
- [ ] **Adopt `prisma migrate` exclusively** — Both `db:push` and `db:migrate` scripts exist; standardize on migrations.
- [ ] **Add `next/image` for question images** — Question images still use plain `<img>`; adopt `next/image` for lazy-loading + responsive sizing.
- [ ] **Structured request IDs** — Add per-request IDs to the pino logger for tracing API calls through the stack.

---

### 🟢 Medium Priority — Testing & CI/CD

- [ ] **Unit tests** — Zero test files exist. Prioritize: `groupBySchool()`, `state-store.ts` dispatch, the CSV parser, the PDF/CSV exporters.
- [ ] **E2E tests** — Add Playwright/Cypress tests for the 4 core flows: Show Question → Reveal → Score → Scoreboard → Declare Winner.
- [ ] **CI/CD pipeline** — No `.github/` or CI config exists. Add a GitHub Actions workflow running `bun run lint`, `tsc --noEmit`, and tests on every push/PR.

---

### 🔵 Low Priority — Polish & Cleanup

- [ ] **Accessibility (WCAG AA)** — `AudienceDisplay.tsx` has minimal `aria-label`s. Add `aria-live` regions for the timer countdown, `role="status"` on the tie-breaker banner, make the 2×2 answer grid keyboard-navigable.
- [ ] **Keyboard shortcuts for Host** — Add Space = start/pause timer, R = reveal answer, C = clear display, S = toggle scoreboard.
- [ ] **Dockerfile + docker-compose** — No container config exists. Add a multi-stage Dockerfile (Next.js standalone) + compose file.
- [ ] **CONTRIBUTING.md / CHANGELOG.md** — No contributor guide or version history.

---

### ⚪ Future Vision

- [ ] **Authentication & user accounts** — Login system with role-based access control (the `User` Prisma model already exists, just unused).
- [ ] **Multi-competition support** — Run multiple competitions simultaneously (requires schema changes to namespace questions/participants by competition).
- [ ] **Audience polling** — Live audience participation via QR code (was implemented and removed; can be re-added).
- [ ] **Replay & highlight reel export to video** — Record competition events for post-event video playback.
- [ ] **Full Tagalog/Filipino UI localization** — Translate the entire interface (questions already support bilingual text).
- [ ] **Cloud backup** — Automatic cloud sync of competition data.
- [ ] **Print-ready certificates** — Generate winner certificates from final results.
- [ ] **Question image upload** — Upload images directly in the question editor (instead of file paths).

---

## 🤝 Contributing

Contributions are welcome! This project was built for government DRRM competitions but can be adapted for any quiz bee format.

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

### Development Guidelines

- Follow the existing TypeScript + Tailwind CSS patterns
- Run `bun run lint` before submitting — zero errors required (warnings for `any` are acceptable)
- Run `bunx tsc --noEmit` before submitting — zero errors required
- Test all 4 panels (Host, Moderator, Master, Display) after changes
- Keep the premium glassmorphism design language consistent
- Add comments for complex logic (especially in the state store)
- Use `groupBySchool()` from `types.ts` for all school-based displays
- Ensure school-based scoring propagates to all schoolmates in the state store
- Use the pino logger (`import { logger } from '@/lib/logger'`) instead of `console.log`

---

## 📄 License

```
MIT License

Copyright (c) 2026 [Your Organization / Municipality]

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

---

## 🙏 Credits

**Built for municipal government Disaster Preparedness (DRRM) competitions — National Disaster Resilience Month 2026.**

- **Concept & Requirements** — `[Your Municipality / DRRM Office]`
- **Development** — `[Your Name / Team]`
- **Design** — Premium SaaS aesthetic inspired by Linear, Vercel, Stripe, and Figma
- **DRRM Content** — Quiz questions covering Disaster Prevention & Mitigation, Preparedness, Response, and Rehabilitation & Recovery
- **DRRM Images** — 10 image identification questions covering hazard signs, emergency equipment, safety techniques, and natural hazards
- **Cinematic Banner** — Floating logo + corner glow + spark design inspired by premium awards-ceremony graphics
- **Powered by** — Next.js 16, Prisma, Tailwind CSS, React Query, Pino, and the Web Audio API

---

> 🛟 **Need help?** Open an issue on GitHub or contact `[your-email@example.gov.ph]`

> 🎉 **Ready to run your competition?** Open the app, select **Audience Display** on the projector, **Game Host** on your laptop, and **Game Moderator** on your phone. Let the quiz begin!
#   Q U I Z B E E  
 #   Q U I Z B E E  
 