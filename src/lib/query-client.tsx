'use client'

import { useState, useEffect } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

/**
 * Single shared QueryClient for the app. Created once per browser session.
 * Default options are tuned for real-time polling (no stale-time gating,
 * no retry on the polling query since it has its own backoff).
 */
function makeQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: false, // useQuizState handles its own reconnection backoff
        refetchOnWindowFocus: false,
        staleTime: 0,
      },
    },
  })
}

let browserQueryClient: QueryClient | undefined

function getQueryClient() {
  if (typeof window === 'undefined') {
    // Server: always make a new instance (no sharing across requests)
    return makeQueryClient()
  }
  if (!browserQueryClient) browserQueryClient = makeQueryClient()
  return browserQueryClient
}

export function QueryProvider({ children }: { children: React.ReactNode }) {
  const [client] = useState(getQueryClient)
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>
}

/**
 * Convenience hook so components don't need to import useQuery directly.
 * Re-exported from use-quiz-state for the polling logic.
 */
export function useStableQueryClient() {
  const [client] = useState(getQueryClient)
  useEffect(() => {
    // no-op: just keeps the client stable across renders
  }, [client])
  return client
}
