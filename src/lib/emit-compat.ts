'use client'

/**
 * HTTP-polling based real-time state hook.
 *
 * Replaces the socket.io-based approach for reliability in the sandbox.
 * All panels import `useQuizState` and use the returned `emit` function
 * to dispatch actions.
 */

import type { CompetitionState, Participant, Question, AppSettings } from './types'

export { useQuizState } from './use-quiz-state'

/**
 * Convenience wrapper that exposes named methods for backwards
 * compatibility with components that were written for the socket
 * version. Each method calls the generic `emit(type, payload)`.
 */
export function makeEmit(emit: (type: string, payload?: any) => void) {
  return {
    getState: () => emit('GET_STATE'),
    pushState: (s: Partial<CompetitionState>) => emit('PUSH_STATE', s),
    updateParticipants: (p: Participant[]) => emit('SET_PARTICIPANTS', p),
    updateQuestions: (q: Question[]) => emit('SET_QUESTIONS', q),
    showQuestion: (q: Question) => emit('SHOW_QUESTION', { question: q }),
    startTimer: (duration: number) => emit('START_TIMER', { duration }),
    pauseTimer: () => emit('PAUSE_TIMER'),
    stopTimer: () => emit('STOP_TIMER'),
    resumeTimer: () => emit('RESUME_TIMER'),
    revealAnswer: () => emit('REVEAL_ANSWER'),
    clearDisplay: () => emit('CLEAR_DISPLAY'),
    adjustScore: (participantId: string, delta: number) => emit('ADJUST_SCORE', { participantId, delta }),
    undoLastScore: () => emit('UNDO_LAST_SCORE'),
    undoTeamScore: (participantId: string) => emit('UNDO_TEAM_SCORE', { participantId }),
    resetScores: () => emit('RESET_SCORES'),
    showScoreboard: () => emit('SHOW_SCOREBOARD'),
    showIdle: () => emit('SHOW_IDLE'),
    declareWinner: (winner: Participant) => emit('DECLARE_WINNER', { winner }),
    setRound: (round: number) => emit('SET_ROUND', { round }),
    setMeta: (meta: { title?: string; subtitle?: string }) => emit('SET_META', meta),
    setStatus: (status: 'IDLE' | 'RUNNING' | 'PAUSED' | 'ENDED') => emit('SET_STATUS', { status }),
    setHideNameList: (hideNameList: boolean) => emit('SET_HIDE_NAME_LIST', { hideNameList }),
    setSettings: (settings: Partial<AppSettings>) => emit('SET_SETTINGS', settings),
    clearBuzzLog: () => emit('CLEAR_BUZZ_LOG'),
    resetCompetition: () => emit('RESET_COMPETITION'),
    triggerEffect: (type: string, payload?: any) => emit('TRIGGER_EFFECT', { type, payload }),
    // Replay event log
    clearEventLog: () => emit('CLEAR_EVENT_LOG'),
  }
}

export type Emit = ReturnType<typeof makeEmit>
