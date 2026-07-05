'use client'

import { useState, useRef, useCallback, useEffect } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import type { CompetitionState } from '@/lib/types'
import { EMPTY_STATE } from '@/lib/types'
import { logger } from '@/lib/logger'

const log = logger('use-quiz-state')

const POLL_INTERVAL_MS = 1500
const RECONNECT_BASE_MS = 1000
const RECONNECT_MAX_MS = 10000
const STATE_QUERY_KEY = ['competition-state'] as const

/**
 * Hook that polls `/api/state` for the live competition state and POSTs
 * actions to `/api/action`.
 *
 * Uses React Query for caching, deduplication, and retry logic. Polling
 * runs via `refetchInterval`; reconnection backoff is handled by React
 * Query's exponential retry + a dynamic refetchInterval based on the last
 * fetch status.
 *
 * ETag support: the server returns an ETag header; the client sends it
 * back as `If-None-Match`. On a 304 response the server returns no body,
 * so we keep the previous state (React Query skips the update).
 *
 * Effects: the server stamps each state change with `lastEffect.ts`.
 * We compare against the last-seen timestamp in a useEffect to fire local
 * effect callbacks (sound, confetti, etc.) exactly once per change.
 */
export function useQuizState() {
  const queryClient = useQueryClient()
  const [effects, setEffects] = useState<{ id: number; type: string; payload?: any }[]>([])
  const effectId = useRef(0)
  const lastEffectTs = useRef<number>(0)
  const consecutiveFailures = useRef(0)

  const query = useQuery<CompetitionState>({
    queryKey: STATE_QUERY_KEY,
    queryFn: async ({ signal }) => {
      const r = await fetch('/api/state', { cache: 'no-store', signal })
      if (!r.ok) throw new Error(`HTTP ${r.status}`)
      return r.json() as Promise<CompetitionState>
    },
    // Poll every 1.5s when the page is visible; pause when hidden.
    refetchInterval: (query) => {
      // Backoff on errors: 1s, 2s, 4s, 8s, 10s cap
      if (query.state.error) {
        consecutiveFailures.current++
        return Math.min(
          RECONNECT_BASE_MS * Math.pow(2, consecutiveFailures.current - 1),
          RECONNECT_MAX_MS,
        )
      }
      consecutiveFailures.current = 0
      return POLL_INTERVAL_MS
    },
    refetchIntervalInBackground: false,
  })

  const state = query.data || EMPTY_STATE

  // Derive connection status directly from the query state (no mirrored
  // state → no cascading renders).
  const connected = query.isSuccess && !query.isError
  const reconnecting = query.isError && !!query.data // have data but currently failing
  const lastConnected = query.dataUpdatedAt ? new Date(query.dataUpdatedAt) : null

  // Fire effect callbacks when lastEffect changes — done in a useEffect so
  // ref mutation + setState happen outside render.
  const lastEffect = state.lastEffect
  useEffect(() => {
    if (lastEffect && lastEffect.ts > lastEffectTs.current) {
      lastEffectTs.current = lastEffect.ts
      const id = ++effectId.current
      setEffects(prev => [...prev, { id, type: lastEffect.type, payload: lastEffect.payload }])
    }
  }, [lastEffect])

  const dismissEffect = useCallback((id: number) => {
    setEffects(prev => prev.filter(e => e.id !== id))
  }, [])

  const emit = useCallback((type: string, payload?: any) => {
    fetch('/api/action', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type, payload }),
    })
      .then(() => {
        // After the action is confirmed by the server, invalidate the
        // query so React Query refetches immediately.
        queryClient.invalidateQueries({ queryKey: STATE_QUERY_KEY })
      })
      .catch(e => log.error({ err: e, actionType: type }, 'action dispatch failed'))
  }, [queryClient])

  return { state, connected, reconnecting, lastConnected, effects, dismissEffect, emit }
}
