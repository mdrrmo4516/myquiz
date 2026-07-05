---
Task ID: README-RESEARCH
Agent: general-purpose
Task: Research quiz app facts for README update

Work Log:
- Read /home/z/my-project/src/app/api/seed/route.ts (seed data + point map + image/oral rounds)
- Read /home/z/my-project/prisma/schema.prisma (Question / Participant / CompetitionState models)
- Read /home/z/my-project/src/lib/state-store.ts (all action handlers, timer logic, crash recovery)
- Read /home/z/my-project/src/lib/types.ts (SchoolGroup, groupBySchool, AppSettings, DEFAULT_SETTINGS, SCORING_MATRIX)
- Read /home/z/my-project/src/components/quiz/ModeSelect.tsx (4 roles)
- Read /home/z/my-project/src/components/quiz/HostPanel.tsx (rounds, timer options, controls)
- Read /home/z/my-project/src/components/quiz/ModeratorPanel.tsx (school scoring rows, presets)
- Read /home/z/my-project/src/components/quiz/AdminDashboard.tsx (tabs, quick actions, CompetitionTab, OverviewTab)
- Read /home/z/my-project/src/components/quiz/AudienceDisplay.tsx (4 modes, image-question hiding, tie breaker)
- Read /home/z/my-project/src/lib/emit-compat.ts (named emit methods → action types)
- Queried /home/z/my-project/db/custom.db (SQLite) via python3 to verify the actual seeded counts

Stage Summary:

═══════════════════════════════════════════════════════════════
1. QUESTION TYPES & SCORING (verified against the live SQLite DB)
═══════════════════════════════════════════════════════════════

Seed data is loaded from `upload/QuizBee-2.csv` (CSV-imported text questions)
plus three hard-coded arrays in `src/app/api/seed/route.ts`:
  - ROUND1_IMAGE (7 image questions, easy, 50 pts)
  - ROUND2_IMAGE (3 image questions, average, 100 pts)
  - FINAL_ORAL  (5 oral questions, 200 pts)

POINT MAP (from `POINTS_MAP` in seed/route.ts):
  - easy      → 25 (text only — used for CSV-imported text questions)
  - average   → 75 (text only)
  - difficult → 150 (text only)
  Image and oral rounds bypass POINTS_MAP and set their own points
  (50 / 100 / 200) directly.

SCORING_MATRIX constant in src/lib/types.ts (canonical reference):
  easy:      { text: 25,  image: 50  }
  average:   { text: 75,  image: 100 }
  difficult: { text: 150 }
  oral:      200

ACTUAL SEEDED COUNTS (queried from /home/z/my-project/db/custom.db):
  questionType | difficulty | points | count
  -------------|------------|--------|------
  text         | easy       |   25   |  30
  image        | easy       |   50   |   7
  text         | average    |   75   |  20
  image        | average    |  100   |   3
  text         | difficult  |  150   |  15
  oral         | (null)     |  200   |   5
  --------------------------------------------
  TOTAL QUESTIONS                = 80
  (text: 65, image: 10, oral: 5)

CATEGORIES (15 in DB, ordered):
  0  Typhoon                                   #3B82F6 (blue)
  1  Earthquake                                #22D3EE (cyan)
  2  Flood                                     #10B981 (emerald)
  3  Volcanic Eruption                         #F59E0B (amber)
  4  Government Agencies                       #EF4444 (red)
  5  Emergency Kit                             #8B5CF6 (purple)
  6  Fire Safety                               #EC4899 (pink)
  7  National Disaster Resilience Month 2026   #F97316 (orange)
  8  Climate Change                            #06B6D4 (teal)
  9  Early Warning Systems                     #84CC16 (lime)
  10 Disaster Preparedness                     #A855F7 (violet)
  11 First Aid                                 #14B8A6 (teal-2)
  12 Landslide                                 #EAB308 (yellow)
  13 Tsunami                                   #6366F1 (indigo)
  14 Community Resilience                      #D946EF (fuchsia)
  (Colors are assigned from CATEGORY_COLORS palette in order of first appearance.)

SCHEMA CONFIRMATION (prisma/schema.prisma, Question model):
  - questionType  String @default("text")   // 'text' | 'image' | 'oral'
  - imageUrl      String?                   // for image identification
  - answerText    String?                   // for oral questions
  - optionsJson   String                    // JSON of options array
  - correctAnswer Int                       // 0-3 index, -1 for oral
  - points        Int @default(100)
  - difficulty    String?                   // 'easy' | 'average' | 'difficult' | null
  - used          Boolean @default(false)
  (There is no enum constraint in SQLite — the values are enforced by
  convention in the TypeScript QuestionType union: 'text' | 'image' | 'oral'.)

PARTICIPANTS (30 in DB, grouped into 10 teams of 3 students each):
  Team Matatag, Team Masipag, Team Malakas, Team Matapat, Team Makisig,
  Team Matalino, Team Mapusok, Team Maluya, Team Makusog, Team Masiba

COMPETITION STATE (CompetitionState singleton in DB):
  title:    'NATIONAL DISASTER RESILIENCE MONTH 2026'
  subtitle: 'Quiz Bee Competition'
  status:   'IDLE'
  round:    1
  displayMode: 'idle'

═══════════════════════════════════════════════════════════════
2. SCORING ACTIONS (src/lib/state-store.ts dispatch switch)
═══════════════════════════════════════════════════════════════

There is NO AWARD_POINTS / DEDUCT_POINTS / ADD_SCORE action. Scoring is
done via MARK_CORRECT, MARK_WRONG, ADJUST_SCORE, RESET_SCORES. All scoring
propagates to ALL students in the same school (school-based scoring).

Action type → behavior:

- SHOW_QUESTION  payload: { question }
    Sets currentQuestion, displayMode='question', answerRevealed=false,
    buzzedParticipantId=null, stops timer, resets imagePhaseActive=false
    and imagePhaseEndsAt=null (image ID questions show image + MC
    immediately — NO image-phase countdown).

- SKIP_IMAGE_PHASE
    Resets imagePhaseActive=false and imagePhaseEndsAt=null. Broadcasts
    IMAGE_PHASE_END. (Kept for backwards compatibility — image phase is
    now disabled by default in SHOW_QUESTION.)

- START_TIMER     payload: { duration }
    Calls startTimer(duration). Sets timerDuration, timerRemaining,
    timerRunning=true, timerEndsAt = Date.now()+duration*1000.
    Broadcasts TIMER_START.

- PAUSE_TIMER     Stops the interval; preserves timerRemaining;
    timerRunning=false; timerEndsAt=null.

- STOP_TIMER      Stops interval; timerRunning=false; timerEndsAt=null;
    timerRemaining=0.

- RESUME_TIMER    Restarts timer with timerRemaining (or timerDuration
    if 0). Calls startTimer(remaining).

- REVEAL_ANSWER   Sets answerRevealed=true; marks currentQuestion.used
    =true (and mirrors used=true in the questions array so the host
    bank shows the ASKED badge). Broadcasts REVEAL_ANSWER.

- CLEAR_DISPLAY   currentQuestion=null; displayMode='idle';
    answerRevealed=false; buzzedParticipantId=null;
    imagePhaseActive=false; imagePhaseEndsAt=null; stopTimer().

- BUZZ_IN         payload: { participantId }
    Sets buzzedParticipantId=participantId; stopTimer().
    Appends a BuzzLogEntry { id, participantId, participantName,
    participantColor, questionId, questionText, round, correct:null,
    points:0, timestamp } to s.buzzLog.
    Broadcasts BUZZ_IN.

- CLEAR_BUZZ      Sets buzzedParticipantId=null. (No log change.)

- MARK_CORRECT    payload: { participantId, points }
    School-based scoring: finds participant p, computes
    schoolName = p.team || p.school || p.name, finds ALL schoolmates
    matching that key, and adds `points` to EVERY schoolmate's score.
    If settings.allowNegativeScores is false, clamps each score to >=0.
    Clears buzzedParticipantId. Updates the last pending buzzLog
    entry for that participant: correct=true, points=points.
    Broadcasts ANSWER_RESULT { participantId, correct:true, points,
    newScore: p.score }.

- MARK_WRONG      payload: { participantId }
    If settings.deductionsEnabled is true, looks up the deduction
    for the current question's difficulty
    (easy→settings.deductionEasy, average→deductionAverage,
    difficult→deductionDifficult). If deduction>0, subtracts it from
    EVERY schoolmate of the buzzed participant (clamped to 0 unless
    allowNegativeScores). Clears buzzedParticipantId. Updates last
    pending buzzLog entry: correct=false, points=0.
    Broadcasts ANSWER_RESULT { participantId, correct:false, points:0 }.

- ADJUST_SCORE    payload: { participantId, delta }
    Manual adjust (used by the Moderator's +points / -points buttons).
    Applies delta to EVERY schoolmate of p (same team/school/name key),
    clamped to >=0 unless allowNegativeScores. Broadcasts SCORE_ADJUST
    { participantId, delta, newScore: p.score, school: schoolName }.

- RESET_SCORES    Sets every participant's score to 0 (no log change).

- SHOW_SCOREBOARD Sets displayMode='scoreboard'. Broadcasts SHOW_SCOREBOARD.

- SHOW_IDLE       displayMode='idle'; currentQuestion=null; stopTimer().

- DECLARE_WINNER  payload: { winner } (winner is a Participant).
    Builds a schoolMap from participants (grouping by team/school/name),
    sorts schools by total score, picks the highest-scoring school and
    uses its first student as the displayed winner.
    displayMode='winner'; s.winner=w; s.status='ENDED'.
    Broadcasts SHOW_WINNER { winner, school, students }.
    (Note: the AudienceDisplay independently re-checks for ties — see
    section 7.)

- SET_ROUND       payload: { round }  → s.round = round.
- SET_META        payload: { title?, subtitle? } → updates s.title / s.subtitle.
- SET_STATUS      payload: { status } → s.status (IDLE/RUNNING/PAUSED/ENDED).
- SET_HIDE_NAME_LIST  payload: { hideNameList } → s.hideNameList (boolean).
- SET_SETTINGS    Deep-merges incoming partial settings into s.settings
    (preserves roundNames array). Broadcasts SETTINGS_UPDATED.
- CLEAR_BUZZ_LOG  Sets s.buzzLog = [].
- RESET_COMPETITION  Wipes everything: currentQuestion=null,
    displayMode='idle', answerRevealed=false, buzzedParticipantId=null,
    winner=null, round=1, status='IDLE', marks all questions used=false,
    all participant scores=0, buzzLog=[]. stopTimer(). Broadcasts RESET.
- SET_PARTICIPANTS  Replaces s.participants.
- SET_QUESTIONS     Replaces s.questions.
- HYDRATE           payload: { participants, questions, categories, title,
    subtitle }. Replaces each array if present; calls setHydrated(true).

PERSISTENCE (best-effort): persistState() runs every 10 s from the
/api/state route, saving CompetitionState fields + participant scores +
question used flags to SQLite. restoreState() runs on server restart but
NEVER restores a running timer (timerRunning=false) — the host must
restart the timer manually.

═══════════════════════════════════════════════════════════════
3. SCHOOL GROUPING LOGIC (src/lib/types.ts)
═══════════════════════════════════════════════════════════════

SchoolGroup interface:
  interface SchoolGroup {
    schoolName: string
    score:      number
    color:      string
    students:   Participant[]
  }

groupBySchool(participants: Participant[]): SchoolGroup[]:
  - For each participant, computes:
      schoolName = p.team || p.school || p.name
    (Fallback chain: team → school → name. In the seed data, `team` is
    always set, so the team is used as the school key.)
  - Creates a SchoolGroup on first encounter; pushes the student.
  - On every iteration sets map[schoolName].score = p.score (so the
    group's score mirrors the last student seen — which is fine because
    the state-store scoring actions keep all schoolmates in sync).
  - Returns Object.values(map) sorted DESCENDING by score.
  - Result: ties are listed in insertion order.

SCORE-SYNC MECHANISM (in state-store MARK_CORRECT / MARK_WRONG / ADJUST_SCORE):
  - When ANY scoring action targets participant p, the handler computes
    the same schoolName key (p.team || p.school || p.name) and finds ALL
    participants with that same key. It then applies the same delta to
    every schoolmate. So all students in a school ALWAYS share the same
    score, and groupBySchool's "last writer wins" score assignment is
    safe.

═══════════════════════════════════════════════════════════════
4. ROLES & RESPONSIBILITIES
═══════════════════════════════════════════════════════════════

The Role type is: 'HOST' | 'MODERATOR' | 'ADMIN' | 'DISPLAY'.
ModeSelect.tsx offers four cards on the home screen:

(a) GAME HOST (HostPanel.tsx, accent: blue)
  Layout: 3-column grid [Question Bank | Active Question | School Standings].
  - Round selector: 4 round buttons (Round 1 Easy, Round 2 Average,
    Round 3 Difficult, Final Round Oral). Filters the question bank by
    point range.
  - Question Bank: searchable list filtered by active round's point
    range; each card shows category badge, IMG / ORAL badge, points,
    and ASKED / LIVE state.
  - Round progress bar: "asked / left" counts.
  - Timer duration dropdown in the header — values: 10, 15, 20, 30,
    45, 60, 90, 120 seconds.
  - Question controls (PremiumButtons):
      • Show Question  (Eye)        → emit.showQuestion(q)
      • Start Timer    (Play)       → emit.startTimer(timerDur)
      • Pause          (Pause)      → emit.pauseTimer()
      • Stop           (Square)     → emit.stopTimer()
      • Reveal Answer  (CheckCircle2) → emit.revealAnswer()
      • Clear          (Eraser)     → emit.clearDisplay()
  - Toggle switches for Scoreboard / Declare Winner / Back to Idle.
  - Right sidebar: live school standings (groupBySchool) + Scoreboard
    and Declare Winner toggles.
  - Plays countdown beeps locally (useTimerBeeps) gated by
    enableSoundEffects.

(b) GAME MODERATOR (ModeratorPanel.tsx, accent: cyan)
  Layout: [School scoring list | Compact school leaderboard].
  - Header toggles:
      • Scoreboard (toggle displayMode='scoreboard')
      • Declare Winner (toggle — declares leader as winner)
      • Reset All button → emit.resetScores()
  - Search box to filter by school name or student name.
  - Each SchoolScoringRow shows: rank medal, school color dot,
    school name, list of student names, current score, and two rows
    of buttons:
      Positive: +25, +50, +75, +100, +150, +200 (POSITIVE_PRESETS)
      Negative: -25, -50, -75, -100, -150, -200 (NEGATIVE_PRESETS)
    Clicking a button calls emit.adjustScore(students[0].id, delta) —
    the state-store propagates the delta to all schoolmates.
  - Right sidebar: compact school rankings with medal colors for top 3.
  - NOTE: The Moderator panel has NO buzz-verification buttons and NO
    MARK_CORRECT / MARK_WRONG buttons. Scoring is done purely by
    +points / -points presets. (MARK_CORRECT / MARK_WRONG exist in the
    state-store but are wired to the AudienceDisplay's BUZZ_IN flow
    via emit, not surfaced in the current Moderator UI.)

(c) GAME MASTER / ADMIN (AdminDashboard.tsx, accent: purple)
  Tab type: 'overview' | 'categories' | 'questions' | 'participants' |
            'competition' | 'settings' | 'data'
  Sidebar nav items (7 tabs):
      • Dashboard        (BarChart3)
      • Categories       (Layers)
      • Questions        (FileQuestion)
      • Participants     (Users)
      • Competition      (Trophy)
      • App Settings     (Settings)
      • Import / Export  (Database)
  Sidebar "Quick Actions":
      • Start Competition   → emit.setStatus('RUNNING')
      • Pause               → emit.setStatus('PAUSED')
      • Reset Competition   → confirm() then emit.resetCompetition()
  CompetitionTab adds: Start / Pause / Stop (IDLE) / Reset buttons +
    Round Control (Plus / Minus round number) + Display Options
    (Hide/Show participant name list toggle).
  PinGate: if settings.sessionPin is set, the admin must enter the PIN
    before accessing the dashboard.
  OverviewTab shows: 6 stat cards (Categories, Questions, Asked,
    Participants, Answered, Remaining), Live School Leaderboard,
    Competition Status card (status, round, displayMode, timer,
    current question, current leader), and a Live Buzz Log (with
    Clear Log button → emit.clearBuzzLog()).
  CategoriesTab / QuestionsTab / ParticipantsTab provide full CRUD
    (create/edit/delete via modals + REST API endpoints
    /api/categories, /api/questions, /api/participants).
  SettingsTab: edits all AppSettings fields (timer presets, scoring
    rules, display settings, branding, etc.) via useSettings hook
    (persisted to localStorage + synced via SET_SETTINGS).
  DataTab: Import / Export — JSON backup, participants CSV, questions
    CSV, results PDF, buzz-log CSV.

(d) AUDIENCE DISPLAY (AudienceDisplay.tsx, accent: emerald)
  Full-screen cinematic view for projectors. 4 display modes:
      • idle      → IdleView: Standby, event banner image, "Waiting for
                    the Game Host to start the next question…"
      • question  → QuestionView: question card + 2×2 answer grid with
                    a circular SVG countdown timer in the CENTER of the
                    grid (between the 4 options). See section 6 for
                    image-question behavior.
      • scoreboard → ScoreboardView: "SCHOOL SCOREBOARD" header, top-3
                     podium layout (1st featured + 2nd/3rd inline),
                     rest in 3-column grid. Grouped by school via
                     groupBySchool.
      • winner    → WinnerView: if a tie exists for top score → "We Have
                    a Tie!" + tied school chips + "Tie Breaker Round
                    Required" banner. Otherwise → champion crown,
                    winning school name, score, top 3 students.
  Extras: fullscreen toggle (button + 'F' keyboard shortcut), particle
    field background, confetti on correct answers + winner, custom CSS
    injection, light/dark theme, custom background image, accent color
    override.

═══════════════════════════════════════════════════════════════
5. TIMER SETTINGS
═══════════════════════════════════════════════════════════════

From DEFAULT_SETTINGS in src/lib/types.ts:
  defaultTimeLimit:   30 s   (fallback when difficulty is unknown)
  timerEasy:          20 s   (easy text + image questions)
  timerAverage:       30 s   (average text + image questions)
  timerDifficult:     45 s   (difficult text questions)
  gracePeriod:         5 s   (delay before auto-advance fires)
  autoAdvance:      false    (when true, time-up clears the display)
  imagePhaseDuration: 15 s   (legacy — image phase is now disabled)

From HostPanel.tsx header dropdown TIMER_OPTIONS:
  [10, 15, 20, 30, 45, 60, 90, 120] seconds.

Auto-set logic (getTimerForQuestion in HostPanel):
  - image question         → settings.timerEasy    (default 20 s)
  - difficulty='easy'      → settings.timerEasy    (default 20 s)
  - difficulty='average'   → settings.timerAverage (default 30 s)
  - difficulty='difficult' → settings.timerDifficult(default 45 s)
  - else                   → settings.defaultTimeLimit (default 30 s)

Timer behavior (state-store.ts):
  - startTimer(d): sets timerEndsAt = Date.now() + d*1000; ticks every
    1 s via setInterval; broadcasts TIMER_START.
  - When remaining hits 0: clearTimer(); timerRunning=false;
    timerEndsAt=null; timerRemaining=0; broadcasts TIME_UP.
  - If settings.autoAdvance === true: after settings.gracePeriod
    seconds, setTimeout clears currentQuestion, sets displayMode='idle',
    resets answerRevealed / buzzedParticipantId / imagePhaseActive.
    Broadcasts AUTO_ADVANCE. (Auto-advance does NOT auto-pick the next
    question — the host chooses.)
  - pauseTimer(): clears the interval; preserves timerRemaining;
    timerEndsAt=null.
  - stopTimer(): clears the interval; timerRemaining=0; timerEndsAt=null.
  - resumeTimer(): restarts with timerRemaining (or timerDuration if 0).
  - On server restart, restoreState() NEVER restores a running timer —
    timerRunning is forced to false; the host must restart it.

Beeps: Both HostPanel and AudienceDisplay call
useTimerBeeps(state.timerRemaining, state.timerRunning, enableSound)
where enableSound = settings.enableSoundEffects (default true). The
sound module gates ALL audio calls through a master enabled flag.

═══════════════════════════════════════════════════════════════
6. IMAGE IDENTIFICATION BEHAVIOR (recent change confirmed)
═══════════════════════════════════════════════════════════════

In src/lib/state-store.ts SHOW_QUESTION handler:
  - s.imagePhaseActive = false
  - s.imagePhaseEndsAt = null
  - stopTimer()
  Comment in the source:
    "Image identification: do NOT auto-start any timer. The image and
     multiple-choice options are shown immediately; the host starts the
     main question timer manually via the 'Start Timer' button."

Confirmed behaviors:
  (a) On Show Question for an image-identification question, the image
      AND the 4 multiple-choice options are shown immediately on both
      the Host panel preview AND the Audience Display. There is NO
      separate image-phase countdown.
  (b) The timer does NOT auto-start. The host must click "Start Timer"
      manually.
  (c) On the Audience Display (AudienceDisplay.tsx lines 541-580), the
      English question text and the Tagalog translation are HIDDEN for
      image questions. They are replaced with a short caption
      "Identify the image…". The image itself is rendered inside the
      question card (above the points badge), and the 4 options appear
      in the 2×2 grid below with the center timer.
  (d) On the Host panel (HostPanel.tsx ActiveQuestion component), the
      full question text AND Tagalog translation ARE shown (so the
      host can read the question aloud), along with the image preview.
  (e) A SKIP_IMAGE_PHASE action still exists in state-store.ts for
      backwards compatibility, but it's effectively a no-op now
      because imagePhaseActive is never set to true.

═══════════════════════════════════════════════════════════════
7. COMPETITION FLOW STEPS (from setup → winner)
═══════════════════════════════════════════════════════════════

SETUP (Admin/Game Master):
  1. Launch the app and click "Game Master" (admin). Enter session PIN
     if one is set.
  2. Dashboard tab: verify categories / questions / participants counts.
  3. Categories tab: add/edit/delete categories.
  4. Questions tab: CRUD questions; set questionType (text/image/oral),
     difficulty (easy/average/difficult), points, options, correct
     answer, Tagalog translation, explanation.
  5. Participants tab: CRUD participants; assign team, color, order,
     photo, school.
  6. App Settings tab: configure timer presets, scoring rules
     (pointsEasy/Average/Difficult, deductions, fastestBonus,
     allowNegativeScores), round names, display options, branding.
  7. Competition tab: edit Title/Subtitle, set Round number, toggle
     "Participant Name List" visibility.
  8. Import / Export tab (optional): import CSV of participants /
     questions, or restore a JSON backup.
  9. Click "Start Competition" in the sidebar Quick Actions
     (sets status='RUNNING').

LIVE PLAY (Host + Moderator + Audience Display):
  10. Open the Audience Display in a separate browser tab on the
      projector. Toggle fullscreen (F key).
  11. Open the Game Host panel. Pick a round (Round 1 Easy → Round 2
      Average → Round 3 Difficult → Final Round Oral).
  12. Open the Game Moderator panel on another device (tablet/laptop)
      for scoring.
  13. For each question:
      a. Host clicks a question in the Question Bank → preview shows.
      b. Host clicks "Show Question" → broadcast to Audience Display
         (displayMode='question'). Timer does NOT auto-start.
         - For image questions: image + 4 options appear immediately;
           question text is hidden on the audience screen.
         - For oral questions: question text + Tagalog appear with a
           microphone indicator; no options grid.
      c. Host clicks "Start Timer" → countdown begins (auto-duration
         based on difficulty: 20s easy/image, 30s average, 45s
         difficult). Beeps play on host + audience devices.
      d. (Buzz mode) A contestant buzzes in (BUZZ_IN) → timer stops,
         buzzed participant highlighted on host + audience screens,
         new BuzzLog entry created with correct=null.
      e. Host can Pause / Stop / Resume the timer as needed.
      f. Host clicks "Reveal Answer" → correct option highlighted in
         green on host + audience; explanation card appears; question
         is marked used=true.
      g. Moderator awards points: clicks +25/+50/+75/+100/+150/+200
         for a correct answer, or -25/-50/.../-200 for a wrong answer.
         - Points are added/deducted to ALL students in the same
           school (team), keeping the school's score in sync.
         - If settings.allowNegativeScores=false, scores clamp at 0.
      h. Host clicks "Clear" to reset the display to idle (or the
         timer's auto-advance fires after gracePeriod if enabled).
  14. Between rounds: Host/Moderator toggles "Scoreboard" to flash
      the school standings on the Audience Display.

ENDGAME / WINNER:
  15. When all rounds are done, Host or Moderator toggles "Declare
      Winner" (or Admin uses the Competition tab).
      - DECLARE_WINNER action: groups participants by school, sorts by
        total score, picks the highest-scoring school; sets
        displayMode='winner', status='ENDED'.
      - AudienceDisplay WinnerView checks for ties: if 2+ schools share
        the top score (and top score > 0), shows a "We Have a Tie!"
        screen listing all tied schools and a "Tie Breaker Round
        Required" banner instead of a single champion.
  16. TIE BREAKER: Admin enables clincherEnabled in App Settings (round
      name "Clincher" by default). Host plays additional clincher
      questions from the appropriate point range; Moderator awards
      points; Admin/Moderator re-toggles Declare Winner to re-evaluate.

RESET:
  17. To start over: Admin sidebar → "Reset Competition" (confirm
      prompt) — wipes current question, scores, used flags, round=1,
      status='IDLE', clears buzz log, stops timer.
  18. Or Admin → Competition tab → "Reset" button does the same thing.

CRASH RECOVERY:
  - persistState() runs every 10 s, saving status / round / displayMode
    / timerDuration / timerRemaining / answerRevealed / buzzedParticipantId
    + all participant scores + question used flags to SQLite.
  - On server restart, restoreState() re-loads those fields (except
    timerRunning is forced false). The /api/state route rehydrates
    participants, questions, and categories from the DB.

---
Task ID: ROADMAP-ANALYSIS
Agent: general-purpose
Task: Deep codebase analysis for roadmap

Work Log:
- Re-read prior worklog (README-RESEARCH task) for context: question types, scoring actions, school-grouping logic, roles & responsibilities, timer settings, image-identification behavior, and competition flow are already documented.
- Searched src/, mini-services/, prisma/ for TODO/FIXME/HACK/XXX/WORKAROUND/LEGACY/DEPRECATED markers.
- Read full content of: src/app/api/action/route.ts, src/app/api/state/route.ts, src/lib/state-store.ts, src/lib/types.ts, src/lib/use-quiz-state.ts, src/lib/emit-compat.ts, src/lib/queries.ts, src/lib/db.ts, src/lib/settings.ts, src/lib/socket.ts, src/lib/sync-server.ts.
- Read API CRUD routes: categories/, categories/[id]/, questions/, questions/[id]/, participants/, participants/[id]/, competition/, import-export/, seed/.
- Read next.config.ts, eslint.config.mjs, prisma/schema.prisma, package.json, Caddyfile, .env.
- Read components: PinGate.tsx (full), ModeratorPanel.tsx (full), AudienceDisplay.tsx (selected sections — 1065 lines), HostPanel.tsx (selected sections — 750 lines), AdminDashboard.tsx (selected sections — 3198 lines).
- Read mini-services/quiz-sync/index.ts (full — 370 lines) and start.sh + package.json.
- Read examples/websocket/server.ts (legacy sample, unrelated to current app).
- Read start-quiz-bee.sh, start-quiz-bee.bat, OFFLINE-LAN-SETUP.md.
- Globbed for test files (*.test.*, *.spec.*, __tests__/) — NONE found.
- Globbed for prisma/migrations/ — NONE found.
- Globbed for src/app/error.tsx, not-found.tsx, loading.tsx — NONE found.
- Grep for `next/image` — NOT used (only plain `<img>`).
- Grep for `ErrorBoundary|getDerivedStateFromError|componentDidCatch` — NONE found.
- Grep for `dangerouslySetInnerHTML|eval(|new Function` — only one occurrence (shadcn chart.tsx style injector, isolated).
- Grep for `aria-|role=|sr-only|aria-live` in AudienceDisplay.tsx — only 1 aria-label, no live regions.
- Confirmed orphaned AppSettings fields (defined but never read by application code) via targeted greps.
- Confirmed orphaned action handlers (BUZZ_IN, MARK_CORRECT, MARK_WRONG, SKIP_IMAGE_PHASE) by tracing emit calls across all components.
- Listed /public/quiz-images/ — 10 question images + 1 event banner (all referenced image URLs in seed route resolve).
- Checked /home/z/my-project for LICENSE, CONTRIBUTING.md, CHANGELOG.md, .github/, Dockerfile, docker-compose.yml — NONE found.
- Counted line counts of all major source files to identify split candidates.

Stage Summary:

═══════════════════════════════════════════════════════════════
1. CODE-LEVEL TODOS, FIXMES, HACKS & TECHNICAL DEBT
═══════════════════════════════════════════════════════════════

Direct TODO/FIXME markers found: ZERO. The codebase has NO TODO/FIXME/HACK/XXX/WORKAROUND comments anywhere in src/, mini-services/, or prisma/.

However, there is significant *implicit* technical debt:

(a) Dead legacy code — src/lib/socket.ts (4 lines) and src/lib/sync-server.ts (4 lines) are stub files with a comment "kept for reference but is no longer used". They are not imported anywhere and could be deleted.

(b) Dead mini-service — mini-services/quiz-sync/index.ts (370 lines) is a full Socket.io server that is NOT used by the running app (HTTP polling replaced it). The README still advertises Socket.io as a feature, which is a doc/code mismatch. The mini-service is still listed under mini-services/ and has its own package.json/start.sh.

(c) SKIP_IMAGE_PHASE — src/lib/state-store.ts:241-246 implements this action and src/lib/emit-compat.ts:27 exposes emit.skipImagePhase(), and src/components/quiz/HostPanel.tsx:326-334 renders a "Skip Image Phase" button — but the button is gated behind `state.imagePhaseActive === true` (HostPanel.tsx:312), which is NEVER set to true because SHOW_QUESTION explicitly sets `s.imagePhaseActive = false` (state-store.ts:236). This is dead UI + dead action handler.

(d) "Legacy JSON Export/Import" label — src/components/quiz/AdminDashboard.tsx:1857 has a comment `/* ----- Section 3: Legacy JSON Export/Import ----- */` on the DataTab's legacy import path, indicating the author knew this section was legacy but kept it.

(e) Backwards-compat shim in state-store.ts:23-36 — `getGlobal()` runs a per-call migration loop that fills in missing settings fields from DEFAULT_SETTINGS to survive "schema upgrades" and hot reloads. This is a band-aid for the lack of a proper migration/version field on the persisted state singleton.

(f) ScoreHistory Prisma model (prisma/schema.prisma:67-77) is defined with relations to Question and Participant, but NO code path ever creates a ScoreHistory row. The model is referenced only by `db.scoreHistory.deleteMany()` in seed/route.ts:39 and import-export/route.ts:47. Entirely dead schema.

(g) `examples/websocket/` directory contains a separate chat-room socket.io server (122 lines) that is unrelated to the quiz app — appears to be a leftover from the project scaffold.

(h) `skills/` directory at repo root and `agent-ctx/*.md` files (4 dev-task briefings) are agent workflow artifacts not part of the app but live alongside source. Could be moved to /docs.

(i) Console logging is sparse and unstructured: state-store.ts:121 `console.log('[state-store] Restored competition state:'…)`; state-store.ts:125 `console.error`; settings.ts:36,126; use-quiz-state.ts:91; seed/route.ts:286. No logger abstraction, no log levels, no request IDs.

═══════════════════════════════════════════════════════════════
2. SECURITY & ROBUSTNESS GAPS  [HIGH PRIORITY]
═══════════════════════════════════════════════════════════════

(a) **/api/action has NO authentication or authorization** — src/app/api/action/route.ts:6-13 accepts ANY POST `{ type, payload }` and dispatches it directly via `dispatch()`. Anyone on the LAN can call `POST /api/action { "type": "RESET_COMPETITION" }` or `POST /api/action { "type": "MARK_CORRECT", "payload": { "participantId": "...", "points": 9999 } }`. There is no auth header check, no session cookie, no rate limiting, no CSRF token. The PinGate component is the only "security" layer and it is client-side only (see (c)).

(b) **/api/state has NO authentication** — src/app/api/state/route.ts:10-45 accepts any GET. State contains participant names, scores, the full question bank (including correct answers), and the buzzer log. Anyone on the LAN can read it.

(c) **PinGate is client-side only** — src/components/quiz/PinGate.tsx:30-46 compares the entered PIN to `pin` (passed in as a prop from `state.settings?.sessionPin`) and writes a `sessionStorage` flag. The PIN is **delivered to the browser as part of the polled state** (it's in `state.settings.sessionPin`). Worse, the API endpoints (/api/action, /api/state, /api/import-export, etc.) do NOT check the PIN at all. So an attacker can:
   1. GET /api/state → read sessionPin in clear text
   2. POST /api/action directly with any action — bypassing the PIN entirely
   The PIN is effectively security theater.

(d) **No input validation on any CRUD endpoint** — zod is listed in package.json (^4.0.2) but is NEVER imported by any API route. Inputs are trusted:
   - /api/categories POST (categories/route.ts:10-14): checks `name` is a string, but `color` is taken raw with no hex validation. Could inject arbitrary CSS.
   - /api/questions POST (questions/route.ts:12-25): checks `categoryId` and `text` exist, validates `options.length === 4` and `correctAnswer 0-3`, but does NOT validate `difficulty` is one of easy/average/difficult, does NOT validate `questionType` is text/image/oral, does NOT validate `imageUrl` is a safe path (could be a `javascript:` URL).
   - /api/participants POST (participants/route.ts:11-15): only validates `name` is a string.
   - /api/questions/[id] PUT, /api/categories/[id] PUT, /api/participants/[id] PUT: NO validation at all — any field is written as-is.
   - /api/competition PUT: only validates `title`/`subtitle` are strings.

(e) **/api/import-export POST has NO validation** — src/app/api/import-export/route.ts:37-140 accepts arbitrary JSON, walks through `categories`, `questions`, `participants` arrays and creates DB rows. The `replace: true` branch deletes ALL existing data (lines 47-50) with no confirmation prompt at the API level. No size limit on the payload. No type checks on individual fields beyond `String(...)` coercion. A malicious or buggy import could wipe the entire DB in one request.

(f) **/api/seed reads a fixed CSV file with no error handling** — src/app/api/seed/route.ts:25-26 hard-codes `upload/QuizBee-2.csv`. If the file is missing, `readFile` throws, the route returns HTTP 500 (seed/route.ts:287). The route is also destructive: it calls `db.scoreHistory.deleteMany()`, `db.question.deleteMany()`, `db.category.deleteMany()` (lines 39-41) unconditionally on every POST.

(g) **dangerouslySetInnerHTML / eval usage** — Only one occurrence in the codebase: src/components/ui/chart.tsx:83 uses `dangerouslySetInnerHTML` on a `<style>` tag to inject CSS variable definitions. The content is constructed from `ChartConfig` color values which ARE user-controllable in principle (passed from chart consumers), but this is shadcn's standard pattern and the risk is low. There is NO `eval()` or `new Function()` anywhere.

(h) **Custom CSS injection** — src/components/quiz/AudienceDisplay.tsx:131-138 injects `state.settings.customCSS` into a `<style>` element via `styleEl.textContent = s.customCSS`. The `customCSS` value comes from the admin SettingsTab textarea (AdminDashboard.tsx:2984-2990) but is also writable via POST /api/action { type: 'SET_SETTINGS', payload: { customCSS: '<any CSS>' } }. textContent assignment is safe (no script execution), but a malicious admin/attacker could still phish by restyling the audience display.

(i) **No CSRF protection** — all state-mutating endpoints accept simple JSON POSTs with no CSRF token. Same-origin policy protects against most attacks, but since /api/action accepts `Content-Type: application/json` (which triggers preflight), CORS blocks cross-origin requests — this is the only mitigating factor.

(j) **No rate limiting** — /api/state is polled every 1.5s by every connected client; /api/action can be called as fast as a client can POST. A misbehaving client could DOS the server.

(k) **No security headers** — next.config.ts does not configure CSP, X-Frame-Options, X-Content-Type-Options, etc. The Audience Display can be embedded in an iframe by any site on the LAN.

═══════════════════════════════════════════════════════════════
3. ARCHITECTURE LIMITATIONS
═══════════════════════════════════════════════════════════════

(a) **In-memory state singleton** — src/lib/state-store.ts:14-36 uses `globalThis['__quizBeeState__']` to survive Next.js dev hot-reloads. Implications:
   - **Production restart loses live state** — restoreState() (state-store.ts:106-127) rehydrates from SQLite, but only status, round, displayMode, timer duration/remaining, answerRevealed, buzzedParticipantId. It does NOT restore: currentQuestion, participants (re-fetched from DB), questions (re-fetched), categories (re-fetched), settings (re-fetched), buzzLog (lost entirely), winner (lost). The buzzLog is wiped on every server restart.
   - **No horizontal scaling** — if you run 2+ Next.js instances (PM2 cluster, Kubernetes replicas), each has its own in-memory state. POST to instance A's /api/action won't be seen by instance B until both persist/reload from the shared SQLite DB (10s lag). And SQLite's single-writer model would block concurrent writes anyway.
   - **Race conditions** — MARK_CORRECT (state-store.ts:306-327), MARK_WRONG (328-354), ADJUST_SCORE (355-370) all do read-modify-write on `s.participants[].score` with NO lock. Two concurrent POSTs to /api/action could both read the same score and the second overwrites the first. The dispatch switch is synchronous JS so the read-modify-write is atomic at the language level for a single event-loop tick — but a `await` between read and write would break it. Currently there are no awaits inside the dispatch switch, so JS single-threading protects it. Still, this is fragile.
   - **Timer leaks across HMR** — `timerHandle` (state-store.ts:141) is a module-level `let`, NOT on globalThis. Under Next.js dev hot-reload, the module re-evaluates and the old `timerHandle` is lost, but the old `setInterval` keeps running. This causes "phantom timers" in dev mode.

(b) **Socket.io mini-service** — mini-services/quiz-sync/index.ts is NOT wired into the running app (the comment in src/lib/socket.ts confirms this). It was replaced by HTTP polling. But it still exists as a separate process (`bun run dev` per its package.json) that polls the Next.js API every second for initial state (refreshFromApi, index.ts:335-362). The better integration pattern would be:
   - Either delete the mini-service and document HTTP polling as the architecture (single-source-of-truth is the Next.js state store)
   - Or actually wire it in: Next.js API routes emit `PUSH_STATE` to the socket.io server after each dispatch, and clients subscribe via socket.io instead of polling. This would cut polling traffic dramatically and enable push-based real-time.

(c) **Database: SQLite single file** — prisma/schema.prisma:8 uses sqlite. Issues:
   - **No WAL mode configured** — concurrent reads are fine but concurrent writes can fail with `SQLITE_BUSY`. The app currently works because all writes go through a single Next.js process, but if a backup job or the import-export route writes while the state-store persistence runs, you could see write failures.
   - **No `prisma/migrations/` folder** — only `prisma db push` is used (package.json:11). `db push` is fine for prototyping but doesn't preserve migration history. If you ever change the schema in a way that requires data transformation, you'll have to write a one-off script. The schema has already drifted: ScoreHistory exists in schema but is never populated.
   - **No backup/restore automation** — the .db file lives at `/home/z/my-project/db/custom.db` (per .env). If the host machine dies, you lose all data unless someone manually exported a JSON backup. There's no cron job, no automated snapshot.
   - **ScoreHistory model is dead schema** — see (1)(f) above.

(d) **next.config.ts issues** — src/next.config.ts:
   - `typescript.ignoreBuildErrors: true` (line 6) — TypeScript errors do NOT fail the build. This means you can ship broken types to production. Combined with the eslint config disabling `@typescript-eslint/no-explicit-any` and `no-unused-vars`, the codebase has effectively no compile-time safety net.
   - `reactStrictMode: false` (line 8) — disables React's dev-mode double-rendering. React StrictMode intentionally double-invokes render and effects in dev to flush out side-effect bugs (e.g. writing to a ref during render, missing cleanups). Disabling it means these bugs surface only in production.
   - `allowedDevOrigins: ['*']` (line 12) — overly permissive in dev mode. Not a production concern.
   - `output: 'standalone'` (line 4) — good for deployment; bundles all needed node_modules.

═══════════════════════════════════════════════════════════════
4. MISSING FEATURES / INCOMPLETE IMPLEMENTATIONS  [HIGH PRIORITY]
═══════════════════════════════════════════════════════════════

(a) **Orphaned AppSettings fields** — src/lib/types.ts:95-154 defines 40+ settings fields. The SettingsTab in AdminDashboard.tsx:2440-3047 has UI controls for almost all of them, BUT several are NEVER READ by application code (verified by grep for `settings.<field>` across src/):

   - `eventTitle` (types.ts:97) — defined, default `'NDRRM Quiz Bee 2026'`, NO UI input in SettingsTab; only used as a PDF export title fallback (settings.ts:287).
   - `eventSubtitle` (types.ts:98) — same: only used in PDF export (settings.ts:288).
   - `hideEventTitle` (types.ts:137) — defined, default false, NEVER read by any code (grep returned zero matches).
   - `pointsEasy`, `pointsAverage`, `pointsDifficult` (types.ts:112-114) — UI inputs exist (AdminDashboard.tsx:2616-2635) but NEVER read by scoring logic. MARK_CORRECT uses `action.payload.points` (the Moderator's preset button values: 25/50/75/100/150/200), NOT these settings. These settings appear to be a relic of an earlier "auto-award points based on difficulty" design.
   - `fastestBonus` (types.ts:119) — UI input exists (AdminDashboard.tsx:2689) but NEVER read. No "first buzz bonus" logic exists in state-store.ts.
   - `imagePhaseDuration` (types.ts:109) — UI input exists (AdminDashboard.tsx:2590) but NEVER read. The image phase is disabled entirely (SHOW_QUESTION sets imagePhaseActive=false).
   - `requireModeratorConfirmation` (types.ts:151) — UI toggle exists (AdminDashboard.tsx:3003) but NEVER read. No "moderator must confirm buzz" flow exists.
   - `lockHostUntilConfirmed` (types.ts:152) — UI toggle exists (AdminDashboard.tsx:3010) but NEVER read. Host buttons are not disabled based on this.
   - `numberOfRounds` (types.ts:123) — UI input exists (AdminDashboard.tsx:2711) but only used to determine how many round-name input fields to render (line 2437). NOT enforced: nothing prevents the host from playing 10 rounds when numberOfRounds=3.
   - `questionsPerRound` (types.ts:125) — UI input exists (AdminDashboard.tsx:2721) but NEVER read. No enforcement of questions-per-round limit.
   - `roundNames` (types.ts:124) — UI inputs exist (AdminDashboard.tsx:2735) but NEVER displayed to anyone. The HostPanel uses its own hardcoded `ROUNDS` array (HostPanel.tsx:32-37: "Round 1", "Easy", etc.) instead of reading roundNames from settings.
   - `clincherEnabled` (types.ts:126) — UI toggle exists (AdminDashboard.tsx:2753) but NEVER read. The "Tie Breaker Round Required" message on the audience display (AudienceDisplay.tsx:996-1001) shows unconditionally when there's a tie, regardless of this setting.
   - `showScoreboardBetween` (types.ts:130) — UI toggle exists (AdminDashboard.tsx:2815) but NEVER read. The "show scoreboard between questions" behavior is NOT implemented; the host must manually toggle the Scoreboard switch.
   - `showTeamPhotos` (types.ts:132) — UI toggle exists (AdminDashboard.tsx:2829) but NEVER read. Team photos / avatars are not displayed anywhere (the Participant type has a `photoDataUrl` field but no UI shows it).

   That's **13 settings fields that are dead** — about a third of the entire AppSettings interface. Either implement them or remove the UI controls.

(b) **Orphaned action handlers in state-store** — src/lib/state-store.ts implements 25+ action types, but THREE are never invoked from any UI:

   - `BUZZ_IN` (state-store.ts:282) — exposed as `emit.buzzIn(participantId)` in emit-compat.ts:34. Grep across src/components/ shows NO `emit.buzzIn(` call anywhere. The state store creates a buzzLog entry on BUZZ_IN, but since nothing triggers it, the buzzLog is always empty in normal usage.
   - `MARK_CORRECT` (state-store.ts:306) — exposed as `emit.markCorrect(participantId, points)` in emit-compat.ts:36. Grep shows NO `emit.markCorrect(` call anywhere. The ModeratorPanel only uses `emit.adjustScore(students[0].id, +pts)` (ModeratorPanel.tsx:104) — bypassing the MARK_CORRECT path entirely.
   - `MARK_WRONG` (state-store.ts:328) — exposed as `emit.markWrong(participantId)` in emit-compat.ts:37. Grep shows NO `emit.markWrong(` call anywhere.
   - `CLEAR_BUZZ` (state-store.ts:303) — exposed as `emit.clearBuzz()` in emit-compat.ts:35. Grep shows NO `emit.clearBuzz(` call anywhere.
   - `SKIP_IMAGE_PHASE` — see (1)(c) above; dead UI.
   - `TRIGGER_EFFECT` — emit-compat.ts:50 exposes `triggerEffect`, no callers found.
   - `PUSH_STATE`, `getState` — emit-compat.ts:22-23, no callers found (these were for the old socket.io push pattern).

   Net effect: there is NO buzz-in workflow in the current UI. The HostPanel shows a "Currently Answering" card when `state.buzzedParticipantId` is set (HostPanel.tsx:393-412) with text "Use Moderator panel to score" — but the Moderator panel has no buzz-verification buttons either. The buzz-verification feature is half-built: state-store logic + UI display, but no UI trigger.

(c) **No clincher/tie-breaker round flow** — The audience display shows "Tie Breaker Round Required" when 2+ schools are tied for top score (AudienceDisplay.tsx:940-1003). But beyond this static message:
   - There is NO separate "clincher round" UI in HostPanel (the existing 4 rounds continue to work).
   - The `clincherEnabled` setting (see (a)) is never read.
   - There is no "clincher question pool" — clincher questions would just be more questions from the existing bank.
   - There is no "first to buzz correctly wins" tie-breaker mechanic.
   - The host must manually pick more questions and the moderator must manually award points; nothing automates the tie-breaker resolution.

(d) **Seed route is hard-coded** — src/app/api/seed/route.ts:25 reads `upload/QuizBee-2.csv`. If the file is missing or renamed, the route throws HTTP 500 with the raw error message (line 287). No graceful fallback, no error message guiding the user to upload a CSV via the Import/Export tab. The image/oral question arrays (ROUND1_IMAGE, ROUND2_IMAGE, FINAL_ORAL) are also hard-coded in the route file itself (lines 102-177) — they can't be edited without modifying source code.

(e) **No past-competition archive** — The ScoreHistory Prisma model (prisma/schema.prisma:67-77) exists for storing per-question scoring history, but is never written to. There is no "archive this competition" button. After RESET_COMPETITION (state-store.ts:429-443), all scores are zeroed and buzzLog is wiped. The only way to preserve a finished competition is to manually export a JSON backup or PDF before resetting.

═══════════════════════════════════════════════════════════════
5. UX / ACCESSIBILITY GAPS  [HIGH PRIORITY]
═══════════════════════════════════════════════════════════════

(a) **AudienceDisplay.tsx has minimal accessibility**:
   - Only ONE `aria-label` in the entire 1065-line file (line 199, "Toggle fullscreen").
   - No `aria-live` regions for the timer countdown, buzzed contestant, or winner announcement — screen readers won't announce state changes.
   - No `role="status"` or `role="alert"` on the buzzed-contestant card (line 703-714) or the tie-breaker banner (line 986-1002).
   - No `sr-only` text anywhere.
   - No keyboard navigation for question options (the 2×2 grid uses clickable `<div>`s, not `<button>`s).
   - The fullscreen keyboard shortcut (F) is documented in a `title` attribute (line 198) but not in an aria-label or visible help text.

(b) **Timer warning is color-only** — AudienceDisplay.tsx:109-112 computes `timerColor` and `isWarning` (red below 5s, amber below 40%, cyan otherwise). The warning is conveyed ONLY by color. There's no shape change, no icon, no text label, no vibration pattern — colorblind users (especially red-green colorblind) may not notice the warning. The timer text does get larger via `animate-timer-pulse` (line 647) which is a slight help, but the pulse is a transform animation, not a clear "WARNING" indicator.

(c) **Color contrast issues in dark theme**:
   - `--ad-tagalog-text: #94A3B8` (slate-400) on `rgba(15, 23, 42, 0.7)` (midnight blue at 70% opacity over a dark gradient) — roughly 5.5:1 contrast, borderline WCAG AA for normal text (requires 4.5:1), fails AAA (requires 7:1).
   - `text-slate-500` (`#64748B`) used widely on dark backgrounds — only ~3.5:1 contrast, fails WCAG AA for normal text.
   - `text-slate-600` (`#475569`) used in some places — even worse, ~2.5:1.
   - The light theme (`--ad-bg: #FFFFFF`, `--ad-tagalog-text: #444444`) is much better — ~9:1 contrast.
   - The scoreboard medal colors (`#CBD5E1` for silver, `#D97706` for bronze) may be hard to distinguish for colorblind users.

(d) **Responsive design is desktop-first** — AudienceDisplay.tsx uses `md:` breakpoints everywhere (lines 213, 268, 342-344, 378, etc.) but almost no `sm:` breakpoints. On a phone-sized screen, the 2×2 option grid collapses to a single column (line 603), but the timer ring is sized at `w-36 h-36` (144px) on mobile which is cramped. The host/moderator panels have similar `lg:` breakpoints — they're usable on tablet but not optimized for phone.

(e) **NO undo/redo for scoring actions** — ModeratorPanel.tsx has +points and -points preset buttons (lines 217-265) but NO undo button. ADJUST_SCORE is fire-and-forget — if the moderator accidentally clicks +200 instead of +20, the only recourse is to click -180 manually. There's no action history stack, no `UNDO_LAST_SCORE` action. The buzzLog tracks scoring events but is not used as an undo source.

(f) **No "reset single participant" UI** — The PATCH /api/participants/[id] endpoint supports `{ resetScore: true }` (participants/[id]/route.ts:30-38) but no UI calls it. The only score-reset options are "Reset All" (ModeratorPanel.tsx:78) which zeros everyone, or manual +/- adjustments.

(g) **No keyboard shortcut for common host actions** — AudienceDisplay has F for fullscreen (line 53-67). HostPanel has NO keyboard shortcuts (no Space to start/pause timer, no R to reveal answer, no C to clear). For a fast-paced live competition, keyboard shortcuts would significantly speed up the host's workflow.

(h) **PIN gate UX** — PinGate.tsx uses a 4-digit numeric input with `maxLength=4`. There's no lockout after N wrong attempts, no rate limit, no "show PIN" toggle. The PIN is stored in sessionStorage as `quizbee_pin_ok` which persists across browser tabs but not across browser restarts — acceptable.

═══════════════════════════════════════════════════════════════
6. TESTING & QUALITY  [HIGH PRIORITY]
═══════════════════════════════════════════════════════════════

(a) **ZERO test files** — Glob for `**/*.test.*`, `**/*.spec.*`, `**/__tests__/**` returned no matches. No unit tests, no integration tests, no end-to-end tests. The state-store dispatch switch (25+ action types with non-trivial scoring logic), the school-grouping function, the CSV parser, and the Prisma queries are all untested.

(b) **NO CI/CD** — No `.github/`, no `.gitlab-ci.yml`, no `circle.yml`, no Jenkinsfile. No automated lint, type-check, build, or test runs on push/PR.

(c) **ESLint config is permissive** — src/eslint.config.mjs disables nearly every meaningful rule:
   - `@typescript-eslint/no-explicit-any: off` — allows `any` everywhere (state-store.ts uses `any` extensively)
   - `@typescript-eslint/no-unused-vars: off` — allows unused variables
   - `@typescript-eslint/no-non-null-assertion: off` — allows `!` postfix
   - `react-hooks/exhaustive-deps: off` — disables the most common React bug catcher
   - `no-unreachable: off`, `no-fallthrough: off` — disables basic JS safety
   - `no-console: off`, `no-debugger: off` — allows console.log and debugger in production
   - `prefer-const: off` — allows `let` where `const` would do
   The only rules NOT disabled are the default Next.js core-web-vitals rules. Effectively, `npm run lint` will pass almost any code.

(d) **No error boundary** — Glob for `src/app/error.tsx` returned nothing. Glob for `ErrorBoundary|getDerivedStateFromError|componentDidCatch` returned nothing. If any component throws during render (e.g. a malformed question with missing options), the entire app crashes to a white screen. Next.js 16 supports `error.tsx` as a file-based error boundary — should add one per route segment.

(e) **No `not-found.tsx` or `loading.tsx`** — Glob returned nothing for either. The app doesn't use Next.js's file-based loading/error conventions.

(f) **No type checking at build time** — `typescript.ignoreBuildErrors: true` in next.config.ts means `next build` does NOT run `tsc`. Combined with `@typescript-eslint/no-explicit-any: off`, the codebase has very weak type safety. Type errors slip through to runtime.

═══════════════════════════════════════════════════════════════
7. PERFORMANCE OPPORTUNITIES
═══════════════════════════════════════════════════════════════

(a) **/api/state persists on every request (throttled to 10s)** — src/app/api/state/route.ts:35 calls `persistState(db)` on every GET. The throttle (state-store.ts:60-62, `PERSIST_INTERVAL_MS = 10000`) means only one persist per 10s actually runs. But the persist itself (state-store.ts:64-104) does:
   - 1 `competitionState.upsert` (1 SQL query)
   - N `participant.update` queries (one per participant — 30 in seed data)
   - M `question.update` queries (one per used question — up to 80)
   That's up to 111 SQL writes per persist. Under high polling (say 20 clients × 1 poll/1.5s = ~13 polls/sec), the throttle ensures only 1 persist/10s, which is fine. But the persist itself is a synchronous burst of 100+ writes — could block the event loop for ~50-100ms. Could be optimized with `db.$transaction([...])` for a single round-trip.

(b) **Polling interval is 1.5s** — src/lib/use-quiz-state.ts:7 `POLL_INTERVAL_MS = 1500`. Every connected client polls /api/state every 1.5s. With 20 clients that's ~13 requests/sec. Each response is the FULL state (participants array + questions array + categories array + buzzLog + settings) — easily 50-150KB JSON. At 13 req/s × 100KB = ~1.3MB/s of outbound bandwidth. For a LAN competition this is fine, but it doesn't scale to internet-facing deployments or 100+ clients.
   Optimization options:
   - **Etags / If-None-Match** — server computes a hash of state, client sends it back, server responds 304 if unchanged. Cuts bandwidth by ~95% (most polls return no change).
   - **Delta sync** — server tracks version numbers per section (participants, questions, etc.) and client only requests changed sections.
   - **WebSocket push** — re-enable the socket.io mini-service (see 3(b)) for true push notifications; clients only receive data when state changes.
   - **Long polling** — server holds the request open until state changes, then responds.

(c) **Large component files**:
   - `AdminDashboard.tsx`: 3198 lines (7 tabs, ~20 sub-components). Should be split into `tabs/OverviewTab.tsx`, `tabs/QuestionsTab.tsx`, etc. Each tab is ~300-500 lines and is independently testable.
   - `AudienceDisplay.tsx`: 1065 lines (4 view components + main). Could split `views/IdleView.tsx`, `views/QuestionView.tsx`, `views/ScoreboardView.tsx`, `views/WinnerView.tsx`.
   - `HostPanel.tsx`: 749 lines (3-column layout + sub-components). Could extract `QuestionBank.tsx`, `ActiveQuestion.tsx`, `SchoolStandings.tsx`.

(d) **No next/image** — Grep for `next/image` returned nothing. All images use plain `<img>` tags (e.g. AudienceDisplay.tsx:218, 239, 489; AdminDashboard.tsx:2455, 2890). For local /quiz-images/*.webp files this is fine (they're already optimized WebP). But for user-uploaded logos (base64 data URLs) and background images (arbitrary URLs), there's no lazy-loading, no responsive sizing, no placeholder. The admin's logo preview (AdminDashboard.tsx:2455) renders the full base64 image even when off-screen.

(e) **Mini-service broadcasts ENTIRE state on every change** — mini-services/quiz-sync/index.ts:88-90 `broadcastState()` calls `io.emit('STATE_SYNC', state)` with the full state object. Every socket action triggers a full state broadcast (lines 159, 168, 173, 178, 189, 204, 214, 222, 236, 243, 251, 257, 264, 271, 279, 285, 291, 296, 311). This is the same anti-pattern as the HTTP polling — no deltas. (Moot since the mini-service isn't used, but worth noting if it's ever re-enabled.)

(f) **No memoization in AudienceDisplay** — The view components (IdleView, QuestionView, etc.) are defined as inline functions in AudienceDisplay.tsx. They're not wrapped in `React.memo`, so they re-render on every parent render (every 1.5s poll). For 1065 lines of JSX this is measurable. Could memoize with `React.memo` and proper prop comparison.

(g) **No SWR / React Query** — package.json includes `@tanstack/react-query` (^5.82.0) but it's not used. use-quiz-state.ts uses raw `fetch` in a hand-rolled useEffect. React Query would give free caching, dedup, retry, and stale-while-revalidate.

═══════════════════════════════════════════════════════════════
8. DATA & CONTENT GAPS
═══════════════════════════════════════════════════════════════

(a) **Image files in /public/quiz-images/** — 11 files total (10 question images + 1 event banner):
   - drop.webp (93KB) — referenced by ROUND1_IMAGE[5] (drop, cover, hold on)
   - earthquake2.webp (209KB) — referenced by ROUND1_IMAGE[1]
   - event-banner.webp (488KB) — referenced by AudienceDisplay.tsx:239 as the always-shown header banner
   - fire-exting.webp (141KB) — referenced by ROUND1_IMAGE[0]
   - fire.webp (199KB) — referenced by ROUND1_IMAGE[4]
   - firstaid.webp (117KB) — referenced by ROUND1_IMAGE[3]
   - gobag.webp (167KB) — referenced by ROUND2_IMAGE[1]
   - helmet.webp (194KB) — referenced by ROUND1_IMAGE[2]
   - radiation.webp (207KB) — referenced by ROUND2_IMAGE[0]
   - tsunami.webp (126KB) — referenced by ROUND2_IMAGE[2]
   - whistle.webp (114KB) — referenced by ROUND1_IMAGE[6]
   All 10 question image URLs in the seed route resolve to existing files. ✅
   Note: event-banner.webp is hard-coded in AudienceDisplay.tsx:239 — not configurable via settings. If the user wants a different banner, they'd have to swap the file.

(b) **Schema fields defined but never populated by seed**:
   - `Question.tagalog` (schema.prisma:37) — IS populated by seed for some questions (CSV has a `tagalog` column; hard-coded image/oral questions have `tagalog` set). ✅
   - `Question.explanation` (schema.prisma:42) — IS populated for hard-coded image/oral questions but NOT for CSV-imported text questions unless the CSV has an explanation column. ⚠️
   - `Participant.school` (schema.prisma:58, in Participant type as `school: string | null` types.ts:35) — NOT populated by seed. Seed only sets `name`, `team`, `color`, `order` (seed/route.ts:240-244). The `school` field is in the schema but the seed doesn't use it. The groupBySchool function falls back to `team` first anyway, so this is harmless but the field is dead.
   - `Participant.photoDataUrl` (types.ts:39) — NOT in the Prisma schema at all! It's in the TypeScript type but there's no DB column for it. This means photos are only persisted client-side (via settings), never in the DB. ⚠️ Schema/type mismatch.
   - `ScoreHistory` model (schema.prisma:67-77) — NEVER populated. Dead table. See (1)(f).
   - `User` model (schema.prisma:12-19) — defined with username/password/role but NEVER used. No auth system exists. The seed route doesn't create any users. Dead table. ⚠️
   - `Settings` model (schema.prisma:98-101) — key/value store, NEVER used. Settings are persisted client-side via localStorage (settings.ts:11-38). The DB Settings table is dead. ⚠️
   - `CompetitionState.timerEndsAt` (schema.prisma:91) — IS in the schema but the state-store's persistState (state-store.ts:67-80) does NOT save `timerEndsAt`. On restore, timerEndsAt is not recovered. This is intentional (the timer is never restored as running) but the field is dead schema.
   - `CompetitionState.currentQuestionId` (schema.prisma:86) — in schema but NEVER written. The current question lives in memory only; on restart, currentQuestion is null. ⚠️
   - `CompetitionState.winnerId` (schema.prisma:94) — in schema but NEVER written. Same: winner is in-memory only.

(c) **No archive/history model** — There's no Prisma model for "past competitions" or "competition sessions". Once RESET_COMPETITION runs, the only trace is the buzzLog (which is also wiped) and whatever was persisted to CompetitionState (overwritten in place). To archive a competition, the user must manually export JSON/PDF before resetting.

═══════════════════════════════════════════════════════════════
9. DEPLOYMENT & OPS
═══════════════════════════════════════════════════════════════

(a) **start-quiz-bee.sh** (Linux/Mac) — 87 lines. Detects `bun` or `node`, checks for `.next/standalone` (production) vs `package.json` (dev), binds to `0.0.0.0:3000`, detects LAN IP via `hostname -I` or `ifconfig`, prints URLs for all 4 roles. Complete and well-documented. ✅ One gap: doesn't run `prisma db push` or seed automatically — assumes the DB is already set up.

(b) **start-quiz-bee.bat** (Windows) — 82 lines. Equivalent to the shell script. Uses `ipconfig | findstr IPv4` for LAN IP detection. Complete. ✅ Same gap: no auto-DB setup.

(c) **OFFLINE-LAN-SETUP.md** — 421 lines. Comprehensive guide covering: hardware requirements, Node.js install (Win/Mac/Linux), build steps, network setup (3 options: portable router, mobile hotspot, venue Wi-Fi), server start, device connection, competition flow, troubleshooting, firewall config (Win/Mac/Linux), crash recovery, quick reference card, FAQ. Excellent quality. ✅
   One inaccuracy: it says "Real-time sync: HTTP polling (1.5s)" (line 56) — correct. But the README.md still advertises Socket.io. Doc inconsistency.

(d) **No Dockerfile** — Not found. For a self-contained Next.js standalone server, a Dockerfile would be trivial (~10 lines). Would simplify deployment to NAS, Synology, k8s, etc.

(e) **No docker-compose.yml** — Not found.

(f) **No health check endpoint** — There's no `/api/health` or `/healthz`. The closest is GET /api/state (returns 200 if the server and DB are up). For Docker/PM2 health checks, a dedicated lightweight endpoint would be better.

(g) **No structured logging** — Only `console.log` / `console.error` (see (1)(i)). No winston, pino, or structured JSON logging. No request IDs. No log levels. dev.log and server.log files are created by `tee` in package.json scripts (lines 6, 8) but they're just stdout dumps.

(h) **.env contains only DATABASE_URL** — `/home/z/my-project/.env` is one line: `DATABASE_URL=file:/home/z/my-project/db/custom.db`. No `.env.example` documenting other potentially-needed vars:
   - `PORT` (used by start scripts, defaults to 3000)
   - `HOSTNAME` (used by start scripts, defaults to 0.0.0.0)
   - `NODE_ENV` (not set anywhere; start scripts assume production)
   - `API_BASE` (used by mini-services/quiz-sync/index.ts:12, defaults to http://localhost:3000)
   - `NEXT_PUBLIC_*` — none used, but if auth is added, would need a `NEXT_PUBLIC_API_URL` or similar.

(i) **Caddyfile exists** — port 81 reverse proxy with a `@transform_port_query` handler that forwards to `localhost:{query.XTransformPort}` — appears to be a sandbox-specific proxy, not a production config. Not documented in OFFLINE-LAN-SETUP.md.

(j) **No PM2 ecosystem file** — OFFLINE-LAN-SETUP.md mentions PM2 (lines 221-233) but there's no `ecosystem.config.js`. Users have to construct the PM2 command manually.

═══════════════════════════════════════════════════════════════
10. DOCUMENTATION GAPS
═══════════════════════════════════════════════════════════════

(a) **No CONTRIBUTING.md** — Not found. No guidance for contributors on setup, coding standards, PR process, commit message conventions.

(b) **No CHANGELOG.md** — Not found. No record of what changed between versions. The package.json version is `0.2.0` but there's no history.

(c) **No Architecture Decision Records (ADRs)** — Not found. No `docs/adr/` directory. Key decisions (why HTTP polling over socket.io, why in-memory state with SQLite backup, why school-based scoring, why no auth) are undocumented except in inline code comments.

(d) **No LICENSE file** — Despite the README badge claiming MIT, there's no LICENSE file in the repo root. Legally, this means the code is "all rights reserved" by default — the MIT badge is misleading.

(e) **No CODE_OF_CONDUCT.md or SECURITY.md** — Not found.

(f) **README.md inaccuracies** — The README (head confirmed via `head -20`) advertises:
   - `![Socket.io](…RealTime-Socket.io-black)` badge — but the app uses HTTP polling, NOT Socket.io. The mini-services/quiz-sync socket.io server exists but is unused.
   This mismatch should be fixed.

(g) **Code comments are sparse in large files** — state-store.ts and types.ts have good section comments (the `/* =========== */` blocks). But:
   - AdminDashboard.tsx (3198 lines) has minimal comments — the SettingsTab in particular has 13+ settings fields with no explanation of which are wired up.
   - AudienceDisplay.tsx (1065 lines) has section comments for each view but no explanation of the data flow or the effect-handling logic.
   - The school-grouping logic in types.ts:54-66 has a comment but doesn't explain WHY the fallback chain is `team → school → name` (it's because the seed data uses `team` as the school identifier).
   - The image-identification phase logic in state-store.ts:233-238 has a good inline comment explaining the disabled image phase, but the SKIP_IMAGE_PHASE handler (line 241) doesn't note that it's dead code.

(h) **No API documentation** — No OpenAPI/Swagger spec, no `docs/api.md`. The 8 API routes (action, state, categories, questions, participants, competition, import-export, seed) are only documented by their TypeScript signatures.

(i) **No component documentation** — No Storybook, no `docs/components.md`. The 4 main panels (HostPanel, ModeratorPanel, AdminDashboard, AudienceDisplay) and their sub-components are undocumented.

(j) **agent-ctx/ and skills/ directories** — These contain agent-workflow artifacts (4 task briefings in agent-ctx/, a skills/ directory at repo root). They're not part of the app but live alongside source code. Should be moved to `/docs/agent-ctx/` or excluded via `.gitignore` if they're not meant to be shared.

═══════════════════════════════════════════════════════════════
PRIORITIZED ROADMAP RECOMMENDATIONS
═══════════════════════════════════════════════════════════════

HIGH IMPACT (security & correctness):
1. Add server-side auth/PIN check to /api/action and /api/state (currently anyone on the LAN can reset/wipe the competition).
2. Add zod validation to ALL API routes (categories, questions, participants, competition, import-export, seed).
3. Wire up the buzz-in workflow OR remove MARK_CORRECT/MARK_WRONG/BUZZ_IN/CLEAR_BUZZ from state-store and emit-compat. Currently 4 dead action handlers + dead UI prompt ("Use Moderator panel to score").
4. Add an error.tsx boundary at src/app/error.tsx (and ideally per-route-segment).
5. Remove or implement the 13 orphaned AppSettings fields (hideEventTitle, pointsEasy/Average/Difficult, fastestBonus, imagePhaseDuration, requireModeratorConfirmation, lockHostUntilConfirmed, numberOfRounds, questionsPerRound, roundNames, clincherEnabled, showScoreboardBetween, showTeamPhotos).
6. Re-enable TypeScript build errors (next.config.ts:6) — currently shipping with no type safety net.
7. Add Undo button to ModeratorPanel (last scoring action reversal).
8. Add LICENSE file (README claims MIT but no LICENSE exists).

MEDIUM IMPACT (architecture & performance):
9. Split AdminDashboard.tsx (3198 lines) into tab files.
10. Add ETag/304 support to /api/state to cut polling bandwidth.
11. Switch SQLite to WAL mode for concurrent-write safety.
12. Adopt `prisma migrate dev` instead of `prisma db push` for proper migration history.
13. Add `next/image` for user-uploaded logos and background images.
14. Add a `/api/health` endpoint for Docker/PM2 health checks.
15. Add a Dockerfile and docker-compose.yml.
16. Add unit tests for state-store dispatch, groupBySchool, CSV parser.
17. Re-enable reactStrictMode and fix any double-render bugs it surfaces.
18. Add structured logging (pino or winston) with request IDs.

LOW IMPACT (polish & docs):
19. Remove dead mini-services/quiz-sync/ OR re-enable it for push-based real-time.
20. Remove dead src/lib/socket.ts and src/lib/sync-server.ts stubs.
21. Remove dead ScoreHistory, User, and Settings Prisma models (or implement them).
22. Remove the SKIP_IMAGE_PHASE button from HostPanel (unreachable).
23. Add CONTRIBUTING.md, CHANGELOG.md, SECURITY.md.
24. Fix README.md Socket.io badge (app uses HTTP polling).
25. Add aria-live regions and role="status" to AudienceDisplay for screen readers.
26. Add keyboard shortcuts to HostPanel (Space=start/pause, R=reveal, C=clear).
27. Add colorblind-safe timer warning (icon/shape in addition to color).
28. Document ADRs for key decisions.
29. Move agent-ctx/ and skills/ to /docs/ or .gitignore them.
30. Add a tie-breaker / clincher round UI flow.
31. Add past-competition archive (write ScoreHistory rows on each scoring action).

---
Task ID: ADMIN-CLEANUP
Agent: general-purpose
Task: Remove orphaned settings UI + rename buzz log in AdminDashboard

Work Log:
- Edited /home/z/my-project/src/components/quiz/AdminDashboard.tsx (only file touched)
- Removed controls referencing deleted AppSettings fields:
  - imagePhaseDuration input (Timer Settings section)
  - pointsEasy / pointsAverage / pointsDifficult inputs ("Points for Correct Answer" block in Scoring Rules)
  - fastestBonus input (Scoring Rules)
  - Entire "Round Configuration" AccordionSection: numberOfRounds input, questionsPerRound input, roundNames map; KEPT clincherEnabled toggle and moved it into the Scoring Rules section
  - showScoreboardBetween toggle (Display Settings)
  - showTeamPhotos toggle (Display Settings)
  - requireModeratorConfirmation toggle (System Settings)
  - lockHostUntilConfirmed toggle (System Settings)
  - const roundCount = Math.max(1, Math.min(20, settings.numberOfRounds || 1)) helper (no longer referenced)
- Updated section subtitles to reflect remaining content:
  - Scoring Rules subtitle: "Deductions, clincher & negative scores"
  - Display Settings subtitle: "Audience font, theme, confetti & sound"
  - System Settings subtitle: "Session PIN & danger zone"
  - Settings intro paragraph: dropped "rounds" word
- Renamed "Live Buzz Log" → "Scoring Activity Log" (heading + section comment)
- Renamed subtitle "Real-time buzz events" → "Real-time scoring actions"
- Renamed empty state "No buzz events yet." → "No scoring actions yet."
- Rewrote log entry badge logic to track scoring deltas:
  - e.correct === true  → emerald badge "+{e.points}"
  - e.correct === false → red badge "{e.points}" (shows negative number)
  - e.correct === null  → slate badge "0"
- Rewrote right-hand points column: +N (green) / -N (red) / 0 (slate)
- Kept the "Clear Log" button + emit.clearBuzzLog() call (action still exists in emit-compat)
- Updated user-facing labels in import/export/backup & danger zone:
  - "Clear Buzz Log" button → "Clear Activity Log"
  - confirm() prompts "Clear all buzz log entries?" → "Clear all activity log entries?" (both inline and handleClearBuzzLog)
  - notify text "Buzz log cleared" → "Activity log cleared"
  - Backup preview stat label "Buzz Events" → "Scoring Events"
- Left code identifiers (buzzLog, clearBuzzLog, handleClearBuzzLog, exportBuzzLogCSV) untouched as instructed

Stage Summary:
- All 14 removed AppSettings fields are no longer referenced anywhere in AdminDashboard.tsx (grep confirms zero matches for pointsEasy|pointsAverage|pointsDifficult|fastestBonus|imagePhaseDuration|requireModeratorConfirmation|lockHostUntilConfirmed|numberOfRounds|questionsPerRound|roundNames|showScoreboardBetween|showTeamPhotos|hideEventTitle|eventTitle|eventSubtitle).
- clincherEnabled toggle preserved and relocated into Scoring Rules section.
- All other functionality (Overview dashboard, Categories/Questions/Participants CRUD tabs, import/export, backup preview, danger zone, sticky save bar) untouched.
- `bun run lint` passes clean: exit code 0, no errors.

---
Task ID: SPLIT-ADMIN
Agent: general-purpose
Task: Split AdminDashboard.tsx into tab files

Work Log:
- Created `src/components/quiz/admin/shared.tsx` (112 lines): extracted `SectionHeader`, `ModalShell`, `FieldLabel`, `PremiumInput`, `PremiumTextarea`, `PremiumSelect` — helpers used by multiple tab files and modals.
- Created `src/components/quiz/admin/OverviewTab.tsx` (279 lines): extracted `OverviewTab` + `StatusRow` (live leaderboard, competition status, scoring activity log).
- Created `src/components/quiz/admin/CategoriesTab.tsx` (156 lines): extracted `CategoriesTab` + `CategoryModal`.
- Created `src/components/quiz/admin/QuestionsTab.tsx` (422 lines): extracted `QuestionsTab` + `QuestionModal` (filter row, type/difficulty/points selectors, MC editor).
- Created `src/components/quiz/admin/ParticipantsTab.tsx` (585 lines): extracted `ParticipantsTab` + `SortChip` + `ParticipantModal` + `ImportCSVModal` + the `PARTICIPANT_EXTRA_KEY` localStorage helpers and `SortKey`/`SortDir` types.
- Created `src/components/quiz/admin/CompetitionTab.tsx` (236 lines): extracted `CompetitionTab` (title/subtitle, live controls, round control, display options).
- Created `src/components/quiz/admin/SettingsTab.tsx` (703 lines): extracted `SettingsTab` + its local `AccordionSection` and `Toggle` helpers (branding, timer, scoring, display, advanced display, system, settings backup, sticky save bar).
- Created `src/components/quiz/admin/ImportExportTab.tsx` (458 lines): extracted `DataTab` + `PreviewStat` (export/reports, backup/restore, JSON import/export, bulk CSV participant import, restore backup modal).
- Edited `src/components/quiz/AdminDashboard.tsx`: replaced all 7 inline tab implementations with `<OverviewTab/>`, `<CategoriesTab/>`, `<QuestionsTab/>`, `<ParticipantsTab/>`, `<CompetitionTab/>`, `<SettingsTab/>`, `<DataTab/>` imports. Kept the main shell: header, sidebar nav + Quick Actions, `PinGate`, `useQuizState`, `notify` toast callback, `Tab` type. Kept local helpers `PremiumToast` and `NavBtn` in the main file since they are only used by the shell.

Stage Summary:
- AdminDashboard.tsx line count: **3058 → 200** (~93% reduction).
- 8 new files created under `src/components/quiz/admin/` (1 shared + 7 tab files).
- Public API unchanged: `src/components/quiz/AdminDashboard.tsx` still exports named `AdminDashboard`; `src/app/page.tsx` import `import { AdminDashboard } from '@/components/quiz/AdminDashboard'` continues to work.
- `bun run lint` passes clean (exit 0).
- Dev server (`/home/z/my-project/dev.log`) shows successful page compiles (`GET / 200`, `GET /api/state 200`). Only pre-existing Prisma SQLite WAL-mode errors remain in the log — those are unrelated to this refactor (database-level, existed before).
- No behavior, styling, or logic changes — pure mechanical extraction.

---
Task ID: SPLIT-AUDIENCE
Agent: general-purpose
Task: Split AudienceDisplay.tsx into view files

Work Log:
- Created src/components/quiz/audience/shared.tsx — exports CIRCUMFERENCE, fontSizeClasses, medalColors (shared constants/helpers)
- Created src/components/quiz/audience/IdleView.tsx — IdleView component (standby screen, logo via next/image, event banner)
- Created src/components/quiz/audience/QuestionView.tsx — QuestionView component (oral/text/image branching, 2×2 answer grid with center timer, image-in-card rendering, explanation card, buzzed-contestant indicator). Imports CIRCUMFERENCE + fontSizeClasses from ./shared, OPTION_LETTERS from @/lib/types
- Created src/components/quiz/audience/ScoreboardView.tsx — ScoreboardView component (podium: 1st featured, 2nd/3rd inline, rest in 3-column grid). Imports medalColors from ./shared, groupBySchool from @/lib/types
- Created src/components/quiz/audience/WinnerView.tsx — WinnerView component (tie detection + champion reveal with top-3 students). Imports groupBySchool from @/lib/types
- Edited src/components/quiz/AudienceDisplay.tsx — replaced inline IdleView/QuestionView/ScoreboardView/WinnerView/fontSizeClasses/CIRCUMFERENCE definitions with imports from ./audience/*; trimmed lucide-react imports to only Layers, Zap, Maximize2, Minimize2 (icons used by the shell); removed now-unused OPTION_LETTERS/groupBySchool/CompetitionState/Participant imports. Main shell (useQuizState hook, fullscreen toggle, header, particle/confetti effects, custom CSS injection, theme handling, next/image logo + background) preserved unchanged. Public named export `AudienceDisplay` kept identical; page.tsx import path `@/components/quiz/AudienceDisplay` still resolves.

Stage Summary:
- AudienceDisplay.tsx: 1069 → 296 lines (shell only). New view files total ~802 lines (IdleView 43, QuestionView 384, ScoreboardView 216, WinnerView 140, shared 19). Behavior/styling/logic unchanged — pure mechanical extraction.
- Recent edits preserved exactly: next/image (`Image`) used for logo + background image in the shell, and for the IdleView logo; image-identification question view still hides question text/Tagalog (shows "Identify the image…" caption). QuestionView uses plain <img> for the question image-in-card exactly as before.
- `bun run lint` → exit 0 (clean). No errors introduced.
- Dev server (port 3000) auto-recompiled successfully after edits: `GET / 200` with `✓ Compiled` (no AudienceDisplay/audience-related compile errors). Pre-existing Prisma SQLite WAL errors in dev.log are from /api/seed and unrelated to this refactor.

---
Task ID: SPLIT-HOST
Agent: general-purpose
Task: Split HostPanel.tsx into subcomponents

Work Log:
- Created `src/components/quiz/host/shared.tsx` — exports `TIMER_OPTIONS`, `ROUNDS`, and `RoundDef` type (module-level constants lifted out of the component for reuse).
- Created `src/components/quiz/host/Header.tsx` — extracts the floating top navigation header (exit button, brand, round badge, timer duration selector, connection badge).
- Created `src/components/quiz/host/ActiveQuestion.tsx` — extracts `ActiveQuestion` (selected-question preview with image/oral handling + answer reveal) and `EmptyActive` (placeholder shown when no question is selected).
- Created `src/components/quiz/host/RoundSelector.tsx` — extracts the round selector buttons + tie-detection banner.
- Created `src/components/quiz/host/QuestionBank.tsx` — extracts the left column (round selector via `RoundSelector`, current round header, progress bar, search box, round-filtered question list).
- Created `src/components/quiz/host/SchoolStandings.tsx` — extracts the right column (school-grouped leaderboard + Scoreboard / Declare Winner toggles).
- Edited `src/components/quiz/HostPanel.tsx` — replaced the inline sub-component definitions and JSX columns with imports from `./host/*`. Kept the main shell intact: `useQuizState` hook, `makeEmit`, `useState` for search/timerDur/selectedQuestion, `useMemo` for schoolScores/filteredQuestions, tie detection (`hasTie`, `clincherAvailable`), `activeRound`/`currentRoundDef` derivation, `getTimerForQuestion`, `roundQuestions`/`askedCount`/`remainingCount`, `useTimerBeeps`, the 3-column layout, the Preview-vs-Live status banner, the controls (Show Question / Start Timer / Pause / Stop / Reveal / Clear), the timer status card, and the Scoreboard / Declare Winner / Back-to-Idle toggles. The named export `HostPanel` is preserved.

Stage Summary:
- Line count: `HostPanel.tsx` went from 718 → 252 lines (in the 250–350 target range). Total across the new `host/` files: 644 lines (Header 52, ActiveQuestion 202, RoundSelector 70, QuestionBank 199, SchoolStandings 91, shared 30). Behavior, styling, and logic are unchanged — pure mechanical extraction. The 5th "Clincher" round, tie-detection banner, and removal of the buzz-in / image-phase banners are all preserved exactly.
- Lint: `bun run lint` exits 0 (clean).
- Dev server: `✓ Compiled in 477ms`, `GET / 200 in 245ms` after edits (from `dev.log` tail). The Prisma `WAL mode` errors in the log are pre-existing and unrelated to this refactor.

---
Task ID: HOST-POLL
Agent: general-purpose
Task: Add poll creation UI + QR code to HostPanel

Work Log:
- Created src/components/quiz/host/PollPanel.tsx — host-side audience poll management UI with three modes driven entirely by `state.currentPoll`:
  - No poll: create-poll form (question input + 4 option inputs A/B/C/D + Start Poll button → `emit.startPoll(question, options)`)
  - Active poll: question header + QR code card (using `QRCodeSVG` from `qrcode.react` encoding `${window.location.origin}/#poll`, white background, 180px, level M) + URL text below QR + live results card (per-option percentage + vote count + progress bar with purple/pink gradient for the leading option and blue/cyan for others) + total votes + End Poll button (`emit.endPoll()`) + Clear Poll button (`emit.clearPoll()`)
  - Ended poll (`active === false`): same results view + "Final" badge + Clear Poll button only
  - Uses `useQuizState()` + `makeEmit(rawEmit)` per task spec; matches existing dark glassmorphism (`qb-glass`, `qb-bg-card`, `qb-border-default`, `PremiumButton`, `Badge`)
  - Reads `window.location.origin` inline in render (no useEffect/setState) to satisfy the `react-hooks/set-state-in-effect` lint rule; safe because the URL only renders after the client fetches state and a poll is active, so no hydration mismatch
  - Filters blank options before calling `startPoll` (host can submit 2-4 options); requires ≥2 filled options + a question to enable Start

- Edited src/components/quiz/HostPanel.tsx — integrated PollPanel via a clean tabbed center column:
  - Added `BarChart3` to lucide-react imports and imported `PollPanel`
  - Added `centerTab` state (`'controls' | 'poll'`, default `'controls'`) and `pollActive` derived flag
  - Added a glass tab switcher pill at the top of the center `<main>` with two buttons ("Question Controls" with Eye icon, "Audience Poll" with BarChart3 icon); the poll tab shows a pulsing emerald dot when a poll is active
  - When `centerTab === 'poll'`, renders `<PollPanel />` instead of the existing EmptyActive/active-question content (existing content unchanged when on the controls tab — no behavior change)

Stage Summary:
- Built the host's audience poll management panel and integrated it as a second tab in the HostPanel center column. The host can now create a poll (question + up to 4 options), display a scannable QR code linking to `/#poll`, watch live vote counts/percentages update in real time, and end or clear the poll — all without leaving the host panel.
- `bun run lint` passes clean (0 errors, 61 pre-existing `no-explicit-any` warnings in other files — none in PollPanel.tsx or HostPanel.tsx).
- `bunx tsc --noEmit` passes clean (exit 0).
- Only the two permitted files were touched: created `src/components/quiz/host/PollPanel.tsx` and edited `src/components/quiz/HostPanel.tsx`. No other files modified.
- Note: the dev server (port 3000) was not running during this task, so dev.log was not used to verify runtime compilation; correctness was verified via lint + tsc only.

---
Task ID: MOBILE-MODERATOR
Agent: general-purpose
Task: Enhance ModeratorPanel for mobile

Work Log:
- Read /home/z/my-project/worklog.md (prior context) and /home/z/my-project/src/components/quiz/ModeratorPanel.tsx (the file to edit). Also read shared.tsx, layout.tsx, eslint.config.mjs, tsconfig.json, and package.json for context on existing styling helpers, PWA viewport config, lint rules, and TS strictness.
- Edited src/components/quiz/ModeratorPanel.tsx only — added mobile-first responsive improvements without touching desktop layout, scoring logic, or any other file:
  - **Touch-friendly preset buttons**: ±point buttons now use `py-2.5 lg:py-1.5` (more vertical padding on mobile, compact on desktop) and `text-sm lg:text-[11px]` (larger text on mobile, original size on desktop). Added `min-h-[44px] lg:min-h-0` to meet the 44px minimum tap target on mobile while preserving the desktop height. Both positive (+25…+200) and negative (-25…-200) button rows updated identically.
  - **Sticky mobile standings bar**: Added an `lg:hidden fixed bottom-0 left-0 right-0 z-30` glass bar pinned to the viewport bottom showing the top-3 schools (rank medal color, school color dot, truncated name, score) in a horizontally-scrollable row. Uses `paddingBottom: max(0.5rem, env(safe-area-inset-bottom))` to respect iPhone home-indicator insets. Both `<main>` and `<aside>` got `pb-24 lg:pb-5` / `pb-24 lg:pb-4` so the sticky bar doesn't cover the last scoring row or the last leaderboard row on mobile.
  - **PWA install banner**: Added a `lg:hidden` banner above the header that renders when `beforeinstallprompt` has fired and the moderator hasn't dismissed it. The event is stored in state and `prompt()` is called on the Install button click (async handler with try/catch for browsers that reject off-gesture). Dismissal is persisted to `localStorage` under `mod-install-dismissed`. The banner auto-hides on `appinstalled`. Install + dismiss buttons both meet the 44px minimum height.
  - **Offline badge in header**: Added a red `WifiOff` badge in the header (next to the existing `ConnectionBadge`) that appears only when `navigator.onLine === false`. This is a distinct signal from the socket ConnectionBadge — it tells the moderator that scoring isn't being received even while the socket tries to reconnect. The text "Offline" is hidden on very narrow screens (`hidden sm:inline`) to save horizontal space; the icon always shows.
  - **Larger mobile score display**: The per-school score in each `SchoolScoringRow` went from `text-xl` to `text-2xl lg:text-xl` so the number is more prominent on phones while remaining identical on desktop. Score is already right-aligned via the `flex-1` sibling.
  - **Online/offline subscription via `useSyncExternalStore`**: Rather than `useState` + `useEffect` (which trips the `react-hooks/set-state-in-effect` lint rule), `isOnline` is read through `useSyncExternalStore` with a `subscribeOnline` function (adds/removes `online`/`offline` window listeners), a `getOnlineSnapshot` returning `navigator.onLine`, and a `getServerOnlineSnapshot` returning `true` for SSR. This is the React 18+ recommended pattern and handles the SSR/hydration boundary correctly.
  - **Install-dismissed state via lazy `useState` initializer**: `installDismissed` is initialized by reading `localStorage` inside a lazy `useState(() => …)` initializer (guarded with `typeof window === 'undefined'`), so there's no synchronous `setState` call in the install `useEffect`. The effect now only registers `beforeinstallprompt` / `appinstalled` listeners — setState happens inside the event handlers (which run later, not synchronously in the effect body) so the lint rule is satisfied.
  - **No `user-select: none`**: Verified the existing component (and my additions) don't add any `select-none` or `user-select: none` that would block the filter input. The only `select-none` usages in the repo are in shadcn UI primitives (`label.tsx`, `menubar.tsx`, etc.), none of which affect the moderator filter input.
- Did NOT change the desktop layout — all responsive classes are paired with `lg:` overrides that restore the original sizes/positions on large screens. Did NOT change any scoring logic, preset values, emit calls, undo logic, or the leaderboard aside content.

Stage Summary:
- ModeratorPanel is now usable as a mobile companion app: 44px-min tap targets on all preset buttons, larger score numerals, a sticky bottom top-3 standings bar, an Install-App banner driven by `beforeinstallprompt` (with localStorage-backed dismissal), and an Offline badge in the header driven by `navigator.onLine`. Desktop layout is byte-identical to before (all changes are gated behind `lg:` overrides or `lg:hidden`).
- `bun run lint` exits 0 (0 errors, 61 pre-existing `no-explicit-any` warnings — none in ModeratorPanel.tsx). Initial lint run flagged 2 `react-hooks/set-state-in-effect` errors from the first draft (synchronous `setState` in the online + install effects); resolved by switching `isOnline` to `useSyncExternalStore` and reading `installDismissed` via a lazy `useState` initializer so no `setState` runs synchronously in any effect body.
- `bunx tsc --noEmit` exits 0 (clean). The `BeforeInstallPromptEvent` interface is declared locally because it's not in standard `lib.dom.d.ts`.
- Dev server (port 3000) was not restarted. `dev.log` shows `✓ Compiled in 220s` followed by `GET / 200 in 305ms` — no compile errors after the edits.
- Only `src/components/quiz/ModeratorPanel.tsx` was modified; no other files touched.

---
Task ID: REPLAY-TAB
Agent: general-purpose
Task: Add Replay admin tab with timeline player

Work Log:
- Created src/components/quiz/admin/ReplayTab.tsx (528 lines)
- Edited src/components/quiz/AdminDashboard.tsx (added History icon import, ReplayTab import, 'replay' to Tab union, nav button between Competition and Settings, render case for the new tab)

Stage Summary:
- Built a full Replay & Highlight Reel admin tab. Reads `state.eventLog` (live, via `useQuizState`) and renders:
  • Stats row — total events, highlights, scoring actions, questions asked (plus a duration span readout).
  • Highlight Reel section — filter `highlight === true` events into clickable amber cards (seek on click).
  • Event Timeline — vertical timeline with per-type icons (Eye / CheckCircle2 / TrendingUp / TrendingDown / Undo2 / Crown / RotateCcw / BarChart3 / Square), HH:MM:SS timestamps, round badges, gold-star accent + amber tint + larger bold text for highlights, blue pulsing ring for the active/playing event. Clicking any row seeks.
  • Playback controls — Play Replay / Pause / Resume / Reset, with a 1.5s/event scheduler that advances `activeId`, auto-scrolls the active row into view, and shows a purple→blue progress bar. At end-of-log, the derived `isPlaying` flips back to Play automatically.
  • Clear Event Log button (confirm prompt → `emit.clearEventLog()`).
  • Export Event Log button (downloads JSON blob with `exportedAt`, `count`, `events`).
- AdminDashboard.tsx integration: added `History` to lucide-react import, imported `ReplayTab`, extended the `Tab` union with `'replay'`, inserted a `{ id: 'replay', icon: History, label: 'Replay' }` nav item (positioned right after Competition), and added `{tab === 'replay' && <ReplayTab notify={notify} />}` to the main content switch.
- Lint: `bun run lint` → exit 0 (0 errors, 62 warnings — all pre-existing `@typescript-eslint/no-explicit-any` warnings; one new warning on the `notify` prop signature matches the existing pattern used by every other admin tab).
- TSC: `bunx tsc --noEmit` → exit 0 (clean, no output).
- Dev server (port 3000) recompiled cleanly after the edits — `dev.log` shows `✓ Compiled in 471.1s` with no errors.
- Implementation notes / lint-rule workarounds: (1) wrapped `eventLog` in its own `useMemo` so the `state.eventLog ?? []` fallback doesn't create a fresh array reference each render (which was tripping `react-hooks/exhaustive-deps` on the downstream `useMemo`/`useEffect` hooks). (2) Derived `isPlaying = playbackRequested && !isAtEnd` instead of storing it as state — this avoids the `react-hooks/set-state-in-effect` "cascading renders" error that would have fired if we called `setIsPlaying(false)` synchronously inside the playback effect when reaching the last event. The Play button handler restarts from the first event when `isAtEnd` is true.

---
Task ID: README-UPDATE-ANALYSIS
Agent: general-purpose
Task: Analyze codebase for README update

Work Log:
- Read /home/z/my-project/src/lib/types.ts (AppSettings, DEFAULT_SETTINGS, EventLogEntry, CompetitionState)
- Read /home/z/my-project/src/components/quiz/admin/SettingsTab.tsx (Display + System Settings sections only)
- Read /home/z/my-project/src/components/quiz/AdminDashboard.tsx (navItems, Quick Actions, no Competition tab)
- Read /home/z/my-project/src/components/quiz/AudienceDisplay.tsx (header removed; bg1.webp default; 4 modes)
- Read /home/z/my-project/src/components/quiz/audience/IdleView.tsx (cinematic banner, dark + light themes)
- Read /home/z/my-project/src/components/quiz/audience/shared.tsx (CIRCUMFERENCE, fontSizeClasses, medalColors)
- Listed src/components/quiz/audience/ (IdleView, QuestionView, ScoreboardView, WinnerView, shared)
- Read /home/z/my-project/src/components/quiz/HostPanel.tsx (252 lines; no buzz-in card; Clincher round still present)
- Read /home/z/my-project/src/components/quiz/host/shared.tsx (ROUNDS = 5 incl. Clincher; TIMER_OPTIONS)
- Read /home/z/my-project/src/components/quiz/host/Header.tsx (timer dropdown)
- Read /home/z/my-project/src/components/quiz/host/QuestionBank.tsx (round selector + list)
- Listed src/components/quiz/host/ (Header, RoundSelector, QuestionBank, ActiveQuestion, SchoolStandings, shared)
- Read /home/z/my-project/src/components/quiz/ModeratorPanel.tsx (mobile 3×2 grid, Actions menu, install banner, offline badge, sticky top-3, haptics)
- Read /home/z/my-project/src/components/quiz/admin/OverviewTab.tsx (6-stat-card row + Audience Display Monitor)
- Read /home/z/my-project/src/components/quiz/admin/ReplayTab.tsx (timeline, highlights, playback, export)
- Grep src/ for AudiencePoll|PollPanel|currentPoll|START_POLL|api/poll — no matches (feature fully removed)
- Grep src/ for "poll" (case-insensitive) — all hits are HTTP-polling references, not Audience Poll feature
- Read /home/z/my-project/public/manifest.json (PWA manifest, 3 shortcuts)
- Read /home/z/my-project/public/sw.js (SW: app shell SWR, API network-first, assets cache-first)
- Read /home/z/my-project/src/app/layout.tsx (inline SW register script, QueryProvider, manifest link)
- Read /home/z/my-project/src/lib/use-quiz-state.ts (React Query, 1.5s poll, no client-side ETag, invalidateQueries on emit)
- Read /home/z/my-project/src/app/api/state/route.ts (server ETag still active, 304 on If-None-Match)
- Read /home/z/my-project/src/lib/state-store.ts (all dispatch actions, recordEvent, recomputeEtag)
- Read /home/z/my-project/src/app/api/health/route.ts (DB + WAL + hydration check)
- Read /home/z/my-project/src/app/api/event-log/route.ts (GET + DELETE event log)
- Read /home/z/my-project/prisma/schema.prisma (User, Category, Question, Participant, ScoreHistory, CompetitionState, Settings)
- Read /home/z/my-project/prisma/migrations/20260704000000_init/migration.sql (single init migration)
- Read /home/z/my-project/src/lib/db.ts (Prisma client, enableWalMode: PRAGMA journal_mode=WAL + busy_timeout=5000)
- Read /home/z/my-project/package.json (pino, pino-pretty, @tanstack/react-query, qrcode.react, scripts)
- Grep src/ for qrcode|QRCode — no matches (qrcode.react is an orphan dependency)
- Grep src/ for BUZZ_IN|MARK_CORRECT|MARK_WRONG|CLEAR_BUZZ|SKIP_IMAGE_PHASE — only BUZZ_IN sound-effect case + CLEAR_BUZZ_LOG remain
- Read /home/z/my-project/eslint.config.mjs (no-unused-vars error, exhaustive-deps error, no-console error, prefer-const error)
- Read /home/z/my-project/next.config.ts (ignoreBuildErrors=false, reactStrictMode=true, standalone output)
- Read /home/z/my-project/tsconfig.json (excludes: node_modules, examples, skills, mini-services, .backup-orig)
- Listed src/app/api/ (14 route files; health + event-log present; NO poll route)
- Listed public/quiz-images/ (15 files incl. bg1.webp, quiz-bee-logo.webp, quiz-bee-bg-dark.webp, quiz-bee-grain.webp, event-banner.webp)
- wc -l on all main components and lib files (line counts captured)

Stage Summary:

═══════════════════════════════════════════════════════════════
1. APP SETTINGS — types.ts vs. SettingsTab.tsx
═══════════════════════════════════════════════════════════════

NOTE: The AppSettings interface in src/lib/types.ts was NOT pruned. It still
contains every original field grouped under 7 commented sections. Only the
SettingsTab.tsx UI was simplified to surface just 2 of those sections
(Display + System). The "removed" sections below refer to UI removal only;
the underlying type fields remain and are still applied by state-store.ts
(e.g. autoAdvance, gracePeriod, deductionsEnabled, allowNegativeScores,
clincherEnabled, accentColorOverride, hideCategoryBadge, etc. all still
drive behavior).

AppSettings interface (src/lib/types.ts lines 95-139) — EXACT current list:

  // Competition Branding
  - logoDataUrl: string | null
  - themeColor: string

  // Timer Settings
  - defaultTimeLimit: number
  - timerEasy: number
  - timerAverage: number
  - timerDifficult: number
  - gracePeriod: number
  - autoAdvance: boolean

  // Scoring Rules
  - deductionEasy: number
  - deductionAverage: number
  - deductionDifficult: number
  - deductionsEnabled: boolean
  - allowNegativeScores: boolean

  // Round Configuration
  - clincherEnabled: boolean

  // Display Settings
  - audienceFontSize: 'small' | 'medium' | 'large'
  - confettiOnCorrect: boolean
  - audienceTheme: 'dark' | 'light'
  - enableSoundEffects: boolean

  // Advanced Display Settings
  - hideLogo: boolean
  - hideCategoryBadge: boolean
  - hidePointsBadge: boolean
  - backgroundImageUrl: string | null
  - backgroundOpacity: number
  - customCSS: string
  - questionCardOpacity: number
  - enableParticles: boolean
  - enableGlowEffects: boolean
  - timerRingWidth: number
  - accentColorOverride: string | null

  // System Settings
  - sessionPin: string

DEFAULT_SETTINGS (src/lib/types.ts lines 141-178) mirrors the interface
1-to-1 with these defaults:
  logoDataUrl: null, themeColor: '#3B82F6'
  defaultTimeLimit: 30, timerEasy: 20, timerAverage: 30, timerDifficult: 45,
  gracePeriod: 5, autoAdvance: false
  deductionEasy: 5, deductionAverage: 10, deductionDifficult: 15,
  deductionsEnabled: false, allowNegativeScores: false
  clincherEnabled: true
  audienceFontSize: 'medium', confettiOnCorrect: true, audienceTheme: 'dark',
  enableSoundEffects: true
  hideLogo: false, hideCategoryBadge: false, hidePointsBadge: false,
  backgroundImageUrl: null, backgroundOpacity: 100, customCSS: '',
  questionCardOpacity: 100, enableParticles: true, enableGlowEffects: true,
  timerRingWidth: 5, accentColorOverride: null
  sessionPin: ''

NOTE: The previously-documented `imagePhaseDuration` field (referenced in
prior worklog) has been removed — it is NOT in the current AppSettings.

SettingsTab.tsx sections (current):
  ✅ Display Settings (defaultOpen) — Audience Font Size, Audience Theme
     (Dark/Light), Confetti on Correct, Sound Effects
  ✅ System Settings — Session PIN (4 digits) + Danger Zone (Clear Activity
     Log, Reset All Scores, Reset Entire Competition)
  ✅ Sticky save bar — Restore Defaults + Save Settings (uses useSettings hook
     with isDirty detection)

SettingsTab.tsx sections REMOVED from UI:
  ❌ Competition Branding (logo upload, theme color picker)
  ❌ Timer Settings (defaultTimeLimit, timerEasy/Average/Difficult, gracePeriod, autoAdvance)
  ❌ Scoring Rules (deductions, deductionsEnabled, allowNegativeScores)
  ❌ Advanced Display (hideLogo, hideCategoryBadge, hidePointsBadge,
     backgroundImageUrl, backgroundOpacity, customCSS, questionCardOpacity,
     enableParticles, enableGlowEffects, timerRingWidth, accentColorOverride)
  ❌ Settings Backup (no JSON import/export of settings; only DataTab has data export)

The SettingsTab also has no UI for clincherEnabled — that toggle was removed
with the Round Configuration section.

═══════════════════════════════════════════════════════════════
2. ADMIN DASHBOARD — navItems + Quick Actions
═══════════════════════════════════════════════════════════════

Tab type (AdminDashboard.tsx line 24):
  type Tab = 'overview' | 'categories' | 'questions' | 'participants' |
             'settings' | 'data' | 'replay'

navItems array (lines 40-48) — EXACT current list:
  { id: 'overview',    icon: BarChart3,    label: 'Dashboard' }
  { id: 'categories',  icon: Layers,       label: 'Categories' }
  { id: 'questions',   icon: FileQuestion, label: 'Questions' }
  { id: 'participants',icon: Users,        label: 'Participants' }
  { id: 'replay',      icon: History,      label: 'Replay' }
  { id: 'settings',    icon: Settings,     label: 'App Settings' }
  { id: 'data',        icon: Database,     label: 'Import / Export' }

✅ Competition tab was REMOVED. The previous CompetitionTab (with Start/Pause/
Stop/Reset, Round +/-, Hide name list toggle) no longer exists as a nav item
or component. There is no CompetitionTab.tsx file in src/components/quiz/admin/.

Quick Actions (sidebar, lines 99-128) — 3 buttons:
  1. Start Competition (Play icon, emerald) → emit.setStatus('RUNNING')
     + notify('Competition started', 'success')
  2. Pause (Pause icon, amber) → emit.setStatus('PAUSED')
     + notify('Competition paused', 'info')
  3. Reset Competition (RotateCcw icon, red) → confirm() dialog, then
     emit.resetCompetition() + notify('Competition reset', 'info')

Layout: lg:grid-cols-[240px_1fr] (240px sidebar + 1fr main content).
Header has ExitButton, "Game Master → Admin" breadcrumb, ConnectionBadge.
PremiumToast renders bottom-right (success/error/info variants).

═══════════════════════════════════════════════════════════════
3. AUDIENCE DISPLAY — current state
═══════════════════════════════════════════════════════════════

AudienceDisplay.tsx (258 lines):
  ✅ Header (logo, event banner, round badge) was REMOVED. A code comment at
     line 221-223 explicitly states: "the header (logo, event banner, round
     badge) has been removed for a cleaner full-screen projection." Only a
     minimal hover-reveal "Exit" button remains top-left.
  ✅ Theme badge (top-left, hidden in fullscreen) shows "Theme: Dark" or
     "Theme: Light".
  ✅ Fullscreen toggle (top-right, hover-reveal) + 'F' keyboard shortcut.
  ✅ bg1.webp is the DEFAULT background. Line 128: `const DEFAULT_BG = '/quiz-images/bg1.webp'`.
     Has a comment: "Admins can override via App Settings (but that section
     was removed, so the default bg1.webp is always shown unless a custom URL
     is set in the settings JSON directly)." bgImageUrl = s?.backgroundImageUrl || DEFAULT_BG.
     hasBgImage is hardcoded true (always show a background image).
  ✅ Background image rendered as next/image fill layer with bgOpacity
     (default 30% — `backgroundOpacity ?? 30`); unoptimized for arbitrary URLs.

  Display modes (lines 237-253):
    - idle     → <IdleView state={state} isLightTheme={isLightTheme} />
    - question → <QuestionView state={state} cardRef={cardRef} pct={pct}
                            remaining={remaining} timerColor={timerColor}
                            isWarning={isWarning} />
    - scoreboard → <ScoreboardView participants={state.participants} />
    - winner   → <WinnerView winner={state.winner} participants={state.participants} />

  Sound effects handled via useEffect (lines 71-105): SHOW_QUESTION→whoosh,
  TIMER_START→tick, TIME_UP→timeUp, REVEAL_ANSWER→correct, BUZZ_IN→buzzIn
  (legacy effect handler — no longer dispatched but case still present),
  ANSWER_RESULT→correct/wrong+shake, SHOW_SCOREBOARD→fanfare, SHOW_WINNER→
  victory+confetti burst×3, SCORE_ADJUST→score.

IdleView.tsx (86 lines) — cinematic banner design:
  ✅ Uses quiz-bee-logo.webp: `<img src="/quiz-images/quiz-bee-logo.webp" .../>`
  ✅ Dark theme (idle-dark): bg photo (`idle-bg-photo`), 4 corner color glows
     (`idle-glow--tl/tr/bl/br`), vignette (`idle-vignette`).
  ✅ Light theme (idle-light): paper gradient (`idle-paper-bg`), 4 pastel
     aurora blooms (`idle-glow--tl/tr/bl/br`), 4 ray beams (`idle-ray--tl/tr/bl/br`),
     ground shadow under logo (`idle-ground-shadow`).
  ✅ Both themes: diagonal shine sweep (`idle-sweep`), halo behind logo
     (`idle-halo`), floating logo with shine (`idle-logo-wrap` + `idle-logo-shine`),
     5 orbiting sparks (`idle-spark--1` through `--5`), Standby badge with
     pulsing Radio icon, "Waiting for the Game Host to start the next question…"
     text with pulsing dot.
  ✅ Idle view DOES support both dark and light themes (toggled via the
     `isLightTheme` prop from AudienceDisplay, which reads
     `state.settings?.audienceTheme === 'light'`).

Audience view files in src/components/quiz/audience/ (5 files):
  - IdleView.tsx       (86 lines)
  - QuestionView.tsx   (383 lines — handles text/image/oral question types)
  - ScoreboardView.tsx (216 lines — top-3 podium + 3-column grid for rest)
  - WinnerView.tsx     (140 lines — champion view OR tie-breaker view)
  - shared.tsx         (19 lines — CIRCUMFERENCE, fontSizeClasses, medalColors)

═══════════════════════════════════════════════════════════════
4. HOST PANEL — current state
═══════════════════════════════════════════════════════════════

HostPanel.tsx = 252 lines (significantly slimmed from prior monolithic version).

Subcomponent files in src/components/quiz/host/ (6 files):
  - Header.tsx         (52 lines)  — top nav with timer duration dropdown
  - RoundSelector.tsx  (70 lines)  — round button row (4 + optional Clincher)
  - QuestionBank.tsx   (199 lines) — left column: search, list, round progress
  - ActiveQuestion.tsx (202 lines) — center: question preview + EmptyActive
  - SchoolStandings.tsx (91 lines) — right column: live school rankings
  - shared.tsx         (30 lines)  — TIMER_OPTIONS, RoundDef, ROUNDS array

ROUNDS array (host/shared.tsx lines 24-30):
  Round 1: Easy         — pointRange [25, 50]   — color #10B981 (emerald)
  Round 2: Average      — pointRange [75, 100]  — color #F59E0B (amber)
  Round 3: Difficult    — pointRange [150, 150] — color #EF4444 (red)
  Round 4: Final Round  — pointRange [200, 200] — color #8B5CF6 (purple) — Oral
  Round 5: Clincher     — pointRange [150, 150] — color #EC4899 (pink) — Tie-Breaker

TIMER_OPTIONS: [10, 15, 20, 30, 45, 60, 90, 120] seconds.

✅ Clincher round STILL EXISTS. clincherAvailable = settings.clincherEnabled || hasTie
   (auto-enabled when 2+ schools share the top score > 0). HostPanel caps
   activeRound at 5 when clincherAvailable, else 4 (line 44).
✅ Audience Poll tab was REMOVED — no poll-related UI or state.
✅ Buzz-in card was REMOVED — no BUZZ_IN dispatch, no buzzedParticipantId
   UI in HostPanel. The sound-effect case 'BUZZ_IN' in AudienceDisplay.tsx
   is a legacy handler that never fires (no action emits it).

HostPanel layout (line 106): lg:grid-cols-[320px_1fr_340px] — 3-column grid:
  Left:   QuestionBank (320px)
  Center: Active Question + controls (PremiumButtons: Show Question, Start
          Timer, Pause, Stop, Reveal Answer, Clear) + timer status card +
          Scoreboard/Declare Winner/Back-to-Idle toggle switches
  Right:  SchoolStandings (340px)

HostPanel plays countdown beeps locally via useTimerBeeps (line 89), gated
by settings.enableSoundEffects.

═══════════════════════════════════════════════════════════════
5. MODERATOR PANEL — mobile features (ModeratorPanel.tsx, 543 lines)
═══════════════════════════════════════════════════════════════

✅ 3×2 button grid layout for mobile:
   SchoolScoringRow component (line 445) renders two button rows:
     Row 2 (positive): 6 buttons (+25, +50, +75, +100, +150, +200) in a
       `grid grid-cols-3 lg:grid-cols-6` — 3 cols × 2 rows on mobile,
       1 row × 6 cols on desktop. min-h-[44px] on mobile for touch target.
     Row 3 (negative): 6 buttons (-25, -50, -75, -100, -150, -200) in same
       `grid grid-cols-3 lg:grid-cols-6` layout.
   Buttons use POSITIVE_PRESETS / NEGATIVE_PRESETS constants (lines 15-16).

✅ Collapsible Actions menu (mobile only, lg:hidden):
   Triggered by a "Actions" button with MoreVertical icon (line 280). Shows
   a badge with the last action's points delta when canUndo is true.
   When expanded (actionsOpen state), shows a dropdown (line 295) with:
     - Show Scoreboard / ✓ Scoreboard On
     - Declare Winner
     - Undo (with delta)
     - Reset All Scores (red)
   All buttons min-h-[44px] for touch. Closes after each action.

✅ Current question mini-display:
   - Desktop (md:flex, line 187): badge with timer seconds (red if ≤5s, cyan
     otherwise) or Radio icon, question text (truncated), points badge.
   - Mobile (md:hidden, line 221): full-width bar below header with same
     info, larger text.

✅ Haptic feedback:
   haptic() helper (line 41) wraps navigator.vibrate(pattern) with try/catch
   for unsupported devices (iOS Safari). Called from:
     - handleAdjust: haptic(delta > 0 ? 15 : [10, 30, 10])
     - handleUndo:   haptic(20)

✅ PWA install banner (mobile only, lg:hidden):
   Lines 146-171. Shows when beforeinstallprompt fires AND user hasn't
   dismissed (localStorage key 'mod-install-dismissed'). Banner has:
     - Download icon (qb-grad-cyan)
     - "Install Quiz Bee" / "Add to home screen for quick scoring access"
     - Install button (calls installEvent.prompt())
     - Dismiss button (X icon, sets localStorage flag)
   handleInstall (line 85) awaits prompt() + userChoice. dismissInstall
   (line 96) sets installEvent=null + localStorage='1'.

✅ Offline badge:
   Lines 203-216. Uses useSyncExternalStore(subscribeOnline,
   getOnlineSnapshot, getServerOnlineSnapshot) for SSR-safe online status.
   When navigator.onLine is false, shows a red WifiOff badge with "Offline"
   label (hidden on xs screens). Title: "Your device is offline — scoring
   may not be received".

✅ Sticky top-3 standings bar (mobile only, lg:hidden, fixed bottom):
   Lines 404-435. Fixed bottom-0 left-0 right-0 z-30 qb-glass-strong with
   safe-area-inset-bottom padding. Shows:
     - Trophy icon + "Top 3" label (left, with right border separator)
     - Horizontal scrollable list of top 3 schools, each with rank medal
       color (#F59E0B/#CBD5E1/#D97706), color dot, school name (max 90px
       truncate), score.
   Empty state: "No schools yet".

Desktop layout: lg:grid-cols-[1fr_260px] — main scoring list + 260px
rankings sidebar (hidden on mobile, replaced by sticky top-3 bar).

Header also has: ExitButton, Moderator title, current question mini-display
(md+), offline badge, ConnectionBadge.

═══════════════════════════════════════════════════════════════
6. OVERVIEW TAB (OverviewTab.tsx, 432 lines)
═══════════════════════════════════════════════════════════════

✅ Compact 6-stat-card row layout:
   Lines 64-89. `grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5`.
   Each card: small icon (w-7 h-7) + label (10px uppercase) + big number
   (2xl font-black, tabular-nums). Animation: animate-fade-in with
   staggered delay (i * 60ms).
   6 stats:
     1. Categories   (Layers icon,    #3B82F6 blue)
     2. Questions    (FileQuestion,   #22D3EE cyan)
     3. Asked        (Check,          #10B981 emerald)
     4. Participants (Users,          #8B5CF6 purple)
     5. Answered     (CheckCircle2,   #10B981 emerald)
     6. Remaining    (Clock,          #F59E0B amber)

✅ Audience Display Monitor (live preview card):
   Lines 231-432. AudienceMonitor component renders a 16:9 aspect-ratio
   scaled preview of the audience screen.
   Header: Tv icon + "Audience Display Monitor" / "Live remote preview" +
     status badge (emerald/amber/slate) + displayMode badge (emerald).
   Preview pane: aspect-ratio 16/9, dark gradient (or #f8fafc for light
   theme), 12 decorative particle dots (hidden in light theme), Live
   indicator (top-right), Maximize2 icon (top-left).

   Per display mode:
     - idle: Standby pill (Radio pulse) + Zap icon + "Waiting for host…"
     - question: Category + points badges, question text (truncated, 2 lines,
       "Identify the image…" for image questions), 3-col mini answer grid
       (4 options with correct one highlighted when answerRevealed) with a
       CENTER timer ring (SVG circle, 8x8, color shifts cyan→amber→red),
       "🎤 Oral Round" label for oral questions.
     - scoreboard: Trophy + "SCOREBOARD" header + top 4 schools with rank,
       color dot, name, score.
     - winner: Crown + "CHAMPION" label + winner school name + score in amber.
   Below preview: 3-col status grid (Round / Timer / Leader).

Other OverviewTab sections:
   - School Leaderboard card (groupBySchool, medal colors for top 3, Live badge)
   - Scoring Activity Log card (sorted buzzLog newest-first, auto-scroll,
     Clear Log button → emit.clearBuzzLog())

═══════════════════════════════════════════════════════════════
7. AUDIENCE POLL — REMOVED
═══════════════════════════════════════════════════════════════

✅ Feature FULLY REMOVED. Verified:
  - Grep for AudiencePoll|PollPanel|currentPoll|START_POLL|api/poll
    (case-sensitive): NO matches in src/.
  - Grep for "poll" (case-insensitive): 10 file hits, ALL are HTTP-polling
    references (e.g. "real-time polling", "polling load", "poll every 1.5s",
    "POLL_INTERVAL_MS"), NOT Audience Poll feature code.
  - No /api/poll route exists (confirmed by LS of src/app/api/).
  - No PollPanel component, no AudiencePoll type, no currentPoll state field.
  - qrcode.react (the lib previously used to render poll QR codes) is still
    listed in package.json (^4.2.0) but is NOT imported anywhere in src/ —
    it's an orphan dependency that should be removed in a cleanup pass.

═══════════════════════════════════════════════════════════════
8. REPLAY / EVENT LOG
═══════════════════════════════════════════════════════════════

EventLogEntry interface (src/lib/types.ts lines 183-191):
  - id: string
  - type: string (action type: SHOW_QUESTION, ADJUST_SCORE, etc.)
  - description: string (human-readable summary)
  - timestamp: number (epoch ms)
  - round: number
  - data?: any (full action payload for replay)
  - highlight: boolean (true for key moments)

recordEvent function (src/lib/state-store.ts lines 493-514):
  Called from dispatch for key actions. Skips HYDRATE, SET_PARTICIPANTS,
  SET_QUESTIONS, SET_SETTINGS (no logging for internal state-sync).
  Caps eventLog at 500 entries (slice(-500) when exceeded).

Events recorded (via recordEvent calls in dispatch):
  - SHOW_QUESTION       — `Question shown: "<text>" (<points> pts)` — not highlight
  - REVEAL_ANSWER       — `Answer revealed: <A/B/C/D> — "<text>…"` — HIGHLIGHT
  - ADJUST_SCORE        — `<+/-delta> to <school> (now <score>)` — highlight if |delta| >= 100
  - UNDO_LAST_SCORE     — `Undid <+/-points> to <name>` — not highlight
  - DECLARE_WINNER      — `Winner declared: <school> (<score> pts)` — HIGHLIGHT
  - RESET_COMPETITION   — `Competition reset` — HIGHLIGHT

Actions NOT recorded (no recordEvent call): START_TIMER, PAUSE_TIMER,
STOP_TIMER, RESUME_TIMER, CLEAR_DISPLAY, RESET_SCORES, SHOW_SCOREBOARD,
SHOW_IDLE, SET_ROUND, SET_META, SET_STATUS, SET_HIDE_NAME_LIST,
CLEAR_BUZZ_LOG, SET_PARTICIPANTS, SET_QUESTIONS, HYDRATE, CLEAR_EVENT_LOG.

eventLog field on CompetitionState (types.ts line 219): `eventLog: EventLogEntry[]`
Persisted only in-memory (NOT in the SQLite schema — the CompetitionState
Prisma model does not have an eventLog column). Cleared on server restart.

ReplayTab.tsx (517 lines) features:
  ✅ Timeline — full chronological log of events; each row has timestamp,
     round badge, type label, description, highlight star, "Now Playing"
     pulse when active. Click any event to seek. Auto-scroll active event
     into view during playback. Max height 560px with overflow-y-auto.
  ✅ Highlights reel — separate card showing only highlight=true events in
     a 2-column grid; each is a clickable card that seeks to that event.
     Empty state: "No highlights yet — answer reveals, big score changes,
     and the winner declaration will appear here."
  ✅ Playback — Play/Pause/Reset buttons. Plays at 1.5s per event
     (setTimeout 1500ms). Progress bar shows percentage through the log.
     Auto-stops at end. "Resume" button if paused mid-replay. Span
     indicator shows total duration (formatDuration m:s).
  ✅ Export — downloads full eventLog as JSON file:
     `event-log-<ISO-timestamp>.json` with shape { exportedAt, count, events }.
  ✅ Clear Log — confirm() dialog then emit.clearEventLog().
  ✅ Stats row (4 cards): Total Events, Highlights, Scoring Actions
     (count of ADJUST_SCORE), Questions Asked (count of SHOW_QUESTION).

Event visual mapping (getEventVisual function, lines 465-517):
  SHOW_QUESTION       → Eye icon, blue,    label "Question"
  REVEAL_ANSWER       → CheckCircle2, emerald, label "Reveal"
  ADJUST_SCORE (pos)  → TrendingUp,  emerald, label "+ Score"
  ADJUST_SCORE (neg)  → TrendingDown, red,    label "− Score"
  UNDO_LAST_SCORE     → Undo2,       purple, label "Undo"
  DECLARE_WINNER      → Crown,       amber,  label "Winner"
  RESET_COMPETITION   → RotateCcw,   slate,  label "Reset"
  (fallback)          → Zap,         slate,  label = type.toLowerCase()

API: /api/event-log route (GET returns events+count+highlights; DELETE clears).

═══════════════════════════════════════════════════════════════
9. PWA / OFFLINE
═══════════════════════════════════════════════════════════════

public/manifest.json (51 lines):
  name: "Quiz Bee Competition System"
  short_name: "Quiz Bee"
  description: "Professional Quiz Bee Competition Management System with
               real-time scoring, cinematic audience display, and multi-role
               control panels."
  start_url: "/"
  display: "standalone"
  orientation: "any"
  background_color: "#0f172a"
  theme_color: "#3B82F6"
  categories: ["education", "productivity", "utilities"]
  icons: 3 entries
    - /favicon.svg       (sizes: any,      type: image/svg+xml, purpose: any maskable)
    - /icon-192.png      (sizes: 192x192,  type: image/png,     purpose: any maskable)
    - /icon-512.png      (sizes: 512x512,  type: image/png,     purpose: any maskable)
  shortcuts (3):
    1. Game Host        short_name: "Host"      url: /#host        "Drive the live competition"
    2. Game Moderator   short_name: "Moderator" url: /#moderator   "Score from anywhere in the venue"
    3. Audience Display short_name: "Display"   url: /#display     "Project the cinematic audience view"

public/sw.js (83 lines) — service worker:
  CACHE_VERSION = 'quizbee-v1'
  APP_SHELL = ['/', '/manifest.json', '/favicon.svg']
  Install: pre-cache app shell + self.skipWaiting()
  Activate: clean up old caches (any cache key != 'quizbee-v1') + clients.claim()
  Fetch strategies:
    - GET only (skips POST/PUT/DELETE and Next.js HMR)
    - API requests (/api/*): NETWORK-FIRST — fetch, cache successful 200
      responses, fall back to cache on network failure; if no cache, return
      Response('Offline', {status: 503}).
    - App shell + static assets: STALE-WHILE-REVALIDATE — serve cache
      immediately, fetch in background to update cache.

src/app/layout.tsx (65 lines):
  - Metadata: title, description, keywords, authors, icons (favicon.svg),
    manifest: "/manifest.json", appleWebApp {capable: true,
    statusBarStyle: "black-translucent", title: "Quiz Bee"}
  - Viewport: themeColor #3B82F6, width device-width, initialScale 1,
    maximumScale 5, userScalable true.
  - Inline SW register script (lines 39-45): registers /sw.js on window
    'load' event if 'serviceWorker' in navigator, wrapped in .catch().
  - Body: Inter font (300-900 weights from @fontsource/inter), QueryProvider
    wraps children, Toaster component.
  - PWA install prompt handled client-side in ModeratorPanel (beforeinstallprompt).

═══════════════════════════════════════════════════════════════
10. REAL-TIME SYNC (use-quiz-state.ts, 101 lines)
═══════════════════════════════════════════════════════════════

✅ Uses React Query: `import { useQuery, useQueryClient } from '@tanstack/react-query'`.
  QueryClient configured in src/lib/query-client.tsx with:
    - retry: false (useQuizState handles its own backoff)
    - refetchOnWindowFocus: false
    - staleTime: 0
  Single shared browserQueryClient (singleton per browser session).

✅ Polling interval: 1500ms (1.5s) when page is visible.
  refetchInterval = (query) => {
    if (query.state.error) {
      // Exponential backoff: 1s → 2s → 4s → 8s → 10s cap
      return Math.min(1000 * 2^(failures-1), 10000)
    }
    return 1500
  }
  refetchIntervalInBackground: false (pauses when tab hidden).

✅ Client-side ETag was REMOVED. The queryFn (lines 42-46) is a plain
  fetch with no If-None-Match header:
    const r = await fetch('/api/state', { cache: 'no-store', signal })
    if (!r.ok) throw new Error(`HTTP ${r.status}`)
    return r.json()
  The previous worklog mentioned client-side ETag handling — that is
  GONE. The client always accepts whatever the server returns (200 with
  body, or 304 with no body — React Query treats 304 as an error because
  r.json() fails on empty body).
  NOTE: This is a potential bug — the server still sends 304s but the
  client no longer handles them gracefully. Worth flagging.

✅ emit() triggers immediate refetch (lines 86-98):
  const emit = useCallback((type, payload) => {
    fetch('/api/action', { method: 'POST', ... })
      .then(() => queryClient.invalidateQueries({ queryKey: STATE_QUERY_KEY }))
      .catch(e => log.error(...))
  }, [queryClient])
  invalidateQueries forces React Query to refetch /api/state immediately,
  bypassing the 1.5s polling cycle.

✅ Server STILL uses ETags. Verified in:
  - src/lib/state-store.ts: recomputeEtag() (lines 70-93) hashes volatile
    state fields (status, round, displayMode, currentQuestion.id,
    answerRevealed, timerRunning, timerRemaining, buzzedParticipantId,
    winner.id, lastEffect.ts, scores sum, used-questions count) into a
    base64-encoded ETag string. Called after EVERY dispatch + every timer
    tick. getStateEtag() always returns a fresh recompute.
  - src/app/api/state/route.ts (lines 41-55): reads If-None-Match header,
    returns 304 with no body + Cache-Control: no-store headers if it
    matches getStateEtag(). Otherwise returns 200 with ETag header.
  - Comment at line 44: "cuts bandwidth ~95% under the 1.5s polling load".

  BUT since the client no longer sends If-None-Match, the server always
  returns 200 with the full body. The ETag infrastructure is dormant.

Connection status derivation (no mirrored state):
  connected     = query.isSuccess && !query.isError
  reconnecting  = query.isError && !!query.data
  lastConnected = query.dataUpdatedAt ? new Date(query.dataUpdatedAt) : null

Effects system: server stamps lastEffect on each state change. Client
compares lastEffect.ts to a ref (lastEffectTs) in a useEffect and fires
local effect callbacks (sound, confetti) exactly once per change.

═══════════════════════════════════════════════════════════════
11. SCORING ACTIONS (state-store.ts dispatch)
═══════════════════════════════════════════════════════════════

All action types in the dispatch switch (state-store.ts lines 279-487):
  1.  SHOW_QUESTION
  2.  START_TIMER
  3.  PAUSE_TIMER
  4.  STOP_TIMER
  5.  RESUME_TIMER
  6.  REVEAL_ANSWER
  7.  CLEAR_DISPLAY
  8.  ADJUST_SCORE
  9.  UNDO_LAST_SCORE
  10. RESET_SCORES
  11. SHOW_SCOREBOARD
  12. SHOW_IDLE
  13. DECLARE_WINNER
  14. SET_ROUND
  15. SET_META
  16. SET_STATUS
  17. SET_HIDE_NAME_LIST
  18. SET_SETTINGS
  19. CLEAR_BUZZ_LOG
  20. RESET_COMPETITION
  21. SET_PARTICIPANTS
  22. SET_QUESTIONS
  23. HYDRATE
  24. CLEAR_EVENT_LOG

Confirmed removals:
  ✅ BUZZ_IN            — REMOVED (no dispatch case). Only a legacy
     sound-effect case remains in AudienceDisplay.tsx line 78.
  ✅ MARK_CORRECT       — REMOVED.
  ✅ MARK_WRONG         — REMOVED.
  ✅ CLEAR_BUZZ         — REMOVED. (CLEAR_BUZZ_LOG is a different action —
     it clears the activity log array, not the buzzedParticipantId.)
  ✅ SKIP_IMAGE_PHASE   — REMOVED. (Image phase is now permanently disabled
     in SHOW_QUESTION — imagePhaseActive=false, imagePhaseEndsAt=null.)

Confirmed additions:
  ✅ UNDO_LAST_SCORE    — ADDED (lines 365-384). Reverts the most recent
     ADJUST_SCORE: finds last buzzLog entry, reverses delta on all
     schoolmates of that participant, pops the buzzLog entry. Records to
     eventLog as UNDO_LAST_SCORE (not a highlight).
  ✅ CLEAR_EVENT_LOG    — ADDED (line 479). Clears s.eventLog = [].

Confirmed eventLog recording:
  ✅ ADJUST_SCORE       — calls recordEvent(s, 'ADJUST_SCORE', `<+/-delta>
     to <school> (now <score>)`, Math.abs(delta) >= 100, action.payload).
     Highlight flag is true when |delta| >= 100.
  ✅ RESET_COMPETITION  — calls recordEvent(s, 'RESET_COMPETITION',
     'Competition reset', true). Always a highlight.
  ✅ Also recorded: SHOW_QUESTION, REVEAL_ANSWER, DECLARE_WINNER,
     UNDO_LAST_SCORE (see section 8 for details).

  NOT recorded to eventLog: timer actions, display mode changes
  (SHOW_SCOREBOARD, SHOW_IDLE, CLEAR_DISPLAY), RESET_SCORES, all SET_*
  actions, CLEAR_BUZZ_LOG, HYDRATE.

═══════════════════════════════════════════════════════════════
12. COMPONENT FILE SIZES (line counts via wc -l)
═══════════════════════════════════════════════════════════════

Main panel components:
  - AdminDashboard.tsx          200 lines
  - AudienceDisplay.tsx         258 lines
  - HostPanel.tsx               252 lines
  - ModeratorPanel.tsx          543 lines

admin/ subcomponents (7 files):
  - CategoriesTab.tsx           156 lines
  - ImportExportTab.tsx         458 lines
  - OverviewTab.tsx             432 lines
  - ParticipantsTab.tsx         585 lines
  - QuestionsTab.tsx            422 lines
  - ReplayTab.tsx               517 lines
  - SettingsTab.tsx             277 lines
  - shared.tsx                  112 lines

audience/ subcomponents (5 files):
  - IdleView.tsx                 86 lines
  - QuestionView.tsx            383 lines
  - ScoreboardView.tsx          216 lines
  - WinnerView.tsx              140 lines
  - shared.tsx                   19 lines

host/ subcomponents (6 files):
  - ActiveQuestion.tsx          202 lines
  - Header.tsx                   52 lines
  - QuestionBank.tsx            199 lines
  - RoundSelector.tsx            70 lines
  - SchoolStandings.tsx          91 lines
  - shared.tsx                   30 lines

Lib files:
  - state-store.ts              514 lines
  - types.ts                    268 lines
  - use-quiz-state.ts           101 lines

Total of all above: 6,583 lines.

═══════════════════════════════════════════════════════════════
13. IMAGES (public/quiz-images/, 15 files)
═══════════════════════════════════════════════════════════════

All files in public/quiz-images/:
  1.  bg1.webp                ← DEFAULT audience display background
  2.  quiz-bee-logo.webp      ← Used in IdleView (floating logo)
  3.  quiz-bee-bg-dark.webp   ← Dark theme background (not currently
                                referenced in src — likely a leftover
                                from an earlier design iteration, or
                                used via customCSS)
  4.  quiz-bee-grain.webp     ← Grain texture overlay (not currently
                                referenced in src — likely leftover)
  5.  event-banner.webp       ← Event banner image (was used in the
                                removed header — now orphaned)
  6.  drop.webp               ← Image identification question (DRRM:
                                "Water pollution" / drop)
  7.  tsunami.webp            ← Image ID question
  8.  gobag.webp              ← Image ID question (Go Bag / emergency kit)
  9.  fire-exting.webp        ← Image ID question (fire extinguisher)
 10.  helmet.webp             ← Image ID question (helmet)
 11.  fire.webp               ← Image ID question (fire hazard)
 12.  firstaid.webp           ← Image ID question (first aid kit)
 13.  earthquake2.webp        ← Image ID question (earthquake)
 14.  whistle.webp            ← Image ID question (whistle)
 15.  radiation.webp          ← Image ID question (radiation hazard)

Recently added (referenced in IdleView + AudienceDisplay):
  ✅ bg1.webp             — used as DEFAULT_BG in AudienceDisplay.tsx line 128
  ✅ quiz-bee-logo.webp   — used in IdleView.tsx line 59
  ✅ quiz-bee-bg-dark.webp — present but not referenced in src (orphan)

═══════════════════════════════════════════════════════════════
14. API ROUTES (src/app/api/, 14 route files)
═══════════════════════════════════════════════════════════════

All route files under src/app/api/:
  1.  route.ts                    ← Root API (likely health/info)
  2.  state/route.ts              ← GET live competition state (+ETag/304)
  3.  action/route.ts             ← POST dispatch an action
  4.  health/route.ts             ← ADDED: lightweight health check
                                    (DB + WAL + hydration + uptime + responseMs)
                                    Returns 200 if healthy, 503 if DB unreachable.
  5.  event-log/route.ts          ← ADDED: GET events+count+highlights,
                                    DELETE clears the event log
  6.  competition/route.ts        ← Competition meta (title/subtitle)
  7.  seed/route.ts               ← Seed DB from CSV + hardcoded rounds
  8.  categories/route.ts         ← Categories CRUD
  9.  categories/[id]/route.ts    ← Category by ID
 10.  questions/route.ts          ← Questions CRUD
 11.  questions/[id]/route.ts     ← Question by ID
 12.  participants/route.ts       ← Participants CRUD
 13.  participants/[id]/route.ts  ← Participant by ID
 14.  import-export/route.ts      ← JSON/CSV import + export

REMOVED:
  ❌ poll/route.ts — does NOT exist (Audience Poll feature fully removed)

═══════════════════════════════════════════════════════════════
15. DATABASE / PRISMA
═══════════════════════════════════════════════════════════════

prisma/schema.prisma (102 lines) — 7 models:
  1. User             — id, username (unique), password, role
                        (HOST|MODERATOR|ADMIN), createdAt, updatedAt
  2. Category         — id, name, color (default #FFD700), description?,
                        order, questions[], createdAt, updatedAt
  3. Question         — id, categoryId (FK→Category, cascade delete),
                        text, tagalog?, questionType (default "text"),
                        imageUrl?, answerText?, explanation?,
                        optionsJson (JSON string — SQLite has no list type),
                        correctAnswer (0-3, -1 for oral), points (default 100),
                        difficulty? ('easy'|'average'|'difficult'|null),
                        used (default false), order, scoreHistory[],
                        createdAt, updatedAt
  4. Participant      — id, name, team?, color (default #FF6B35),
                        score (default 0), order, scoreHistory[],
                        createdAt, updatedAt
  5. ScoreHistory     — id, participantId (FK→Participant, cascade),
                        questionId? (FK→Question, set null on delete),
                        points (can be negative), correct?, note?,
                        timestamp
  6. CompetitionState — SINGLETON (id default "singleton"), title,
                        subtitle, status (IDLE|RUNNING|PAUSED|ENDED),
                        round, currentQuestionId?, displayMode
                        (idle|question|scoreboard|winner), timerDuration,
                        timerRunning, timerRemaining, timerEndsAt? (epoch ms),
                        answerRevealed, buzzedParticipantId?, winnerId?,
                        updatedAt
  7. Settings         — id, value (string — KV store for app settings)

Datasource: sqlite, url = env("DATABASE_URL") → db/custom.db

Generator: prisma-client-js

✅ prisma/migrations/ EXISTS. Single migration:
   prisma/migrations/20260704000000_init/migration.sql (96 lines)
   Creates all 7 tables + unique index on User.username.

✅ WAL mode enabled. src/lib/db.ts:
  - enableWalMode() (lines 28-40): runs `PRAGMA journal_mode=WAL` and
    `PRAGMA busy_timeout=5000` once per process (idempotent — guarded by
    globalForPrisma._walEnabled flag). Comment: "WAL lets readers and a
    single writer coexist" — prevents SQLITE_BUSY under 1.5s polling load.
  - Prisma client: log: ['error', 'warn'] (silenced query logging in dev
    to avoid log spam + slowdown under polling load).
  - globalForPrisma.prisma singleton (dev-only — production creates a new
    client per process).

The /api/state GET route calls enableWalMode() on every request (idempotent).
The /api/health route additionally verifies WAL is active by querying
`PRAGMA journal_mode` and checking the returned row.

═══════════════════════════════════════════════════════════════
16. TECH STACK (package.json)
═══════════════════════════════════════════════════════════════

Key dependencies (relevant to README):
  - next: ^16.1.1                  (Next.js 16, App Router)
  - react: ^19.0.0 / react-dom: ^19.0.0  (React 19)
  - @prisma/client: ^6.11.1 / prisma: ^6.11.1  (Prisma ORM 6)
  - @tanstack/react-query: ^5.82.0  ← ADDED (real-time polling, cache, dedup)
  - pino: ^10.3.1 / pino-pretty: ^13.1.3  ← ADDED (structured logging;
                                    all console.log usage is eslint-banned)
  - qrcode.react: ^4.2.0           ← STILL LISTED but NOT imported anywhere
                                    in src/ (orphan from removed Audience
                                    Poll feature — candidate for removal)
  - socket.io-client: ^4.8.3       ← STILL LISTED but NOT used for realtime
                                    (the app moved to HTTP polling; socket
                                    import in src/lib/socket.ts is just a
                                    comment explaining the migration)
  - framer-motion: ^12.23.2        (animations)
  - lucide-react: ^0.525.0         (icons — optimizePackageImports enabled)
  - sonner: ^2.0.6                 (toasts)
  - recharts: ^2.15.4              (charts — likely for ReplayTab analytics)
  - sharp: ^0.34.3                 (image processing for next/image)
  - zod: ^4.0.2                    (schema validation)
  - date-fns: ^4.1.0               (date utilities)
  - uuid: ^11.1.0                  (UUID generation)
  - zustand: ^5.0.6                (state management — possibly unused,
                                    the app uses React Query + in-memory
                                    singleton instead)
  - @dnd-kit/*: core ^6.3.1, sortable ^10.0.0, utilities ^3.2.2
                                   (drag-and-drop for question reordering)
  - @mdxeditor/editor: ^3.39.1     (MDX editor — possibly for explanations)
  - react-markdown: ^10.1.0        (Markdown rendering)
  - react-syntax-highlighter: ^15.6.1 (code highlighting)
  - @fontsource/inter: ^5.2.8      (Inter font, weights 300-900)
  - tailwindcss: ^4 + tailwindcss-animate + tw-animate-css  (Tailwind v4)
  - class-variance-authority: ^0.7.1 + clsx: ^2.1.1 + tailwind-merge: ^3.3.1
                                   (shadcn/ui utilities)
  - shadcn/ui via @radix-ui/* primitives (28 packages) + cmdk + vaul + embla-carousel-react

Scripts (7 total):
  - dev:      next dev -p 3000 2>&1 | tee dev.log
  - build:    next build && cp -r .next/static .next/standalone/.next/ && cp -r public .next/standalone/
              (builds + copies static + public into standalone output)
  - start:    NODE_ENV=production bun .next/standalone/server.js 2>&1 | tee server.log
              (production runs via bun for speed)
  - lint:     eslint .
  - db:push:  prisma db push
  - db:generate: prisma generate
  - db:migrate:  prisma migrate dev
  - db:reset:    prisma migrate reset

Dev dependencies: @tailwindcss/postcss ^4, @types/react ^19, @types/react-dom
^19, bun-types ^1.3.4, eslint ^9, eslint-config-next ^16.1.1, tailwindcss ^4,
tw-animate-css ^1.3.5, typescript ^5.

═══════════════════════════════════════════════════════════════
17. LINT / TYPESCRIPT CONFIG
═══════════════════════════════════════════════════════════════

eslint.config.mjs (53 lines) — flat config extending next core-web-vitals +
typescript. Rules tightened to "error":

  TypeScript rules:
    - @typescript-eslint/no-explicit-any: "warn" (not error — state-store
      and emit-compat legitimately use `any` for generic action payloads)
    - @typescript-eslint/no-unused-vars: "error" with argsIgnorePattern: "^_",
      varsIgnorePattern: "^_", caughtErrorsIgnorePattern: "^_",
      destructuredArrayIgnorePattern: "^_"
    - @typescript-eslint/no-non-null-assertion: "off"
    - @typescript-eslint/ban-ts-comment: "off"
    - @typescript-eslint/prefer-as-const: "off"
    - @typescript-eslint/no-unused-disable-directive: "off"

  React rules:
    - react-hooks/exhaustive-deps: "error"  ← TIGHTENED (catches missing deps)
    - react-hooks/purity: "off"
    - react/no-unescaped-entities: "off"
    - react/display-name: "off"
    - react/prop-types: "off"
    - react-compiler/react-compiler: "off"

  Next.js rules:
    - @next/next/no-img-element: "off"  (the IdleView uses <img> intentionally)
    - @next/next/no-html-link-for-pages: "off"

  General JS rules tightened to "error":
    - prefer-const: "error"
    - no-console: "error"  ← TIGHTENED (use pino logger instead)
    - no-debugger: "error"
    - no-irregular-whitespace: "error"
    - no-fallthrough: "error"
    - no-mixed-spaces-and-tabs: "error"
    - no-unreachable: "error"
    - no-useless-escape: "error"
  Disabled (handled by TypeScript):
    - no-unused-vars: "off"
    - no-redeclare: "off"
    - no-undef: "off"
  Off:
    - no-empty: "off"
    - no-case-declarations: "off"

  Ignores: node_modules/**, .next/**, out/**, build/**, next-env.d.ts,
  examples/**, skills, .backup-orig/**, mini-services/**

next.config.ts (21 lines):
  - output: "standalone"  (for self-contained production builds)
  - typescript.ignoreBuildErrors: false  ← TIGHTENED (TS errors fail the build)
  - reactStrictMode: true  ← RE-ENABLED (was off; now surfaces effect-cleanup bugs)
  - allowedDevOrigins: ['*']  (allows LAN connections for offline deployment)
  - experimental.optimizePackageImports: ['lucide-react']  (tree-shaking)

tsconfig.json (46 lines):
  - target: ES2017, lib: dom + dom.iterable + esnext
  - strict: true, noImplicitAny: false (allows some implicit any)
  - module: esnext, moduleResolution: bundler
  - isolatedModules: true, incremental: true
  - jsx: react-jsx
  - paths: { "@/*": ["./src/*"] }
  - include: next-env.d.ts, **/*.ts, **/*.tsx, .next/types/**/*.ts, .next/dev/types/**/*.ts
  - exclude: ["node_modules", "examples", "skills", "mini-services", ".backup-orig"]
    ← Excluded directories: examples/, skills/, mini-services/, .backup-orig/


---
Task ID: ADMIN-TIMER-AUDIO
Agent: general-purpose
Task: Add Timer Settings + Audio Settings sections to admin SettingsTab

Work Log:
- Read worklog.md, src/lib/types.ts (AppSettings + DEFAULT_SETTINGS), src/lib/settings.ts (useSettings hook + readFileAsDataUrl), src/components/quiz/admin/shared.tsx (FieldLabel, PremiumInput), and src/components/quiz/admin/SettingsTab.tsx to understand existing AccordionSection / Toggle / update() patterns.
- Updated imports in SettingsTab.tsx: added `Clock, Music, Upload, Volume2` from lucide-react; added `readFileAsDataUrl` from `@/lib/settings`; added `import type { AppSettings } from '@/lib/types'` (needed for the `Partial<AppSettings>` casts on computed-key update calls).
- Added module-level helpers (placed above `SettingsTab`):
  - `TimerNumericKey` union + `TIMER_FIELDS` array describing all 8 numeric timer inputs (label, min, max) — Round1/2 Text+Image (5–300s), Round3 Difficult (5–300s), Final Oral (5–300s), Clincher (5–300s), Grace Period (0–30s).
  - `SoundKey` union + `SOUND_SLOTS` array describing all 9 sound upload slots (Timer Tick, Time's Up, Show Question, Correct Answer, Wrong Answer, Buzzer, Round Start, Round End, Background Music).
  - `VolumeKey` union + `VOLUME_SLIDERS` array (Master Volume, Sound Effects Volume, Background Music Volume).
  - `MAX_SOUND_BYTES = 5 * 1024 * 1024` constant for the 5 MB upload guard.
  - `clampInt(v, min, max)` helper (NaN → min, otherwise rounded & clamped) used by timer inputs on blur and by volume sliders on change.
  - `truncateFilename(name, max=32)` helper that preserves the file extension when truncating long upload names.
  - `describeDataUrl(dataUrl)` helper that maps a data-URL MIME prefix to a friendly label ("MP3 audio", "WAV audio", …) as a fallback when the original filename isn't in component state (e.g. after a page refresh).
- Added new component state + handlers inside `SettingsTab`:
  - `soundFileNames: Partial<Record<SoundKey, string>>` — tracks the original filename per slot so the UI can show it next to the audio preview.
  - `soundErrors: Partial<Record<SoundKey, string>>` — tracks per-slot error messages (non-audio file, > 5 MB, read failure).
  - `handleSoundUpload(key, file)` — guards on `file.type.startsWith('audio/')` and `file.size > MAX_SOUND_BYTES`, reads the file via `readFileAsDataUrl`, stores the filename in state, then calls `update({ [key]: dataUrl })`.
  - `handleSoundReset(key)` — clears filename/error state and calls `update({ [key]: null })` to restore procedural sound.
- Added two new accordion sections BEFORE the existing "Display Settings" section:
  1. **Timer Settings** (Clock icon, defaultOpen): 2-column responsive grid (`grid-cols-1 sm:grid-cols-2`) of `PremiumInput type="number"` inputs bound to the 8 `TIMER_FIELDS` (with `min`/`max` HTML guardrails, live `onChange` numeric update, and `onBlur` clamp). Followed by a `Toggle` for `autoAdvance` ("Auto-advance after timer ends").
  2. **Audio Settings** (Music icon): For each of the 9 `SOUND_SLOTS`, a card showing the label + an "Upload" pill (`<input type="file" accept="audio/*">` styled via a wrapping `<label>`). When a custom sound is set, the card shows the filename (truncated) or a friendly MIME-derived label, an inline `<audio controls>` preview, and a "Reset to Default" button. When unset, it shows "Using default procedural sound". Errors are displayed inline with an `AlertTriangle` icon. Below the slots, a "Volume Levels" sub-section with 3 range sliders (0–100) for `masterVolume`, `sfxVolume`, `bgMusicVolume` — each shows the current percentage and updates live via `update()`.
- Kept the existing Display Settings, System Settings, and sticky save bar (Save / Restore Defaults) completely intact. The save bar's `isDirty` detection works automatically with the new fields because `useSettings` compares the full settings JSON.
- The dev server was left untouched (running on port 3000).

Stage Summary:
- `bun run lint` → exit 0 (0 errors, 59 pre-existing `any` warnings; the 2 warnings in SettingsTab.tsx at lines 22 and 186 are pre-existing — the `icon: any` on AccordionSection and `notify: (m: string, t?: any)` on SettingsTab props — and were intentionally left in place per the "do not change existing behaviour" constraint).
- `bunx tsc --noEmit` → exit 0 (no type errors). One initial tsc failure was fixed by changing `useState<Record<SoundKey, string>>` to `useState<Partial<Record<SoundKey, string>>>` so the empty-object initial value is assignable.
