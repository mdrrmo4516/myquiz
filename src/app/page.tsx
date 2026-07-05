'use client'

import { useEffect, useState } from 'react'
import { ModeSelect } from '@/components/quiz/ModeSelect'
import { HostPanel } from '@/components/quiz/HostPanel'
import { ModeratorPanel } from '@/components/quiz/ModeratorPanel'
import { AdminDashboard } from '@/components/quiz/AdminDashboard'
import { AudienceDisplay } from '@/components/quiz/AudienceDisplay'

type Mode = 'host' | 'moderator' | 'admin' | 'display'

const VALID_MODES: Mode[] = ['host', 'moderator', 'admin', 'display']

export default function Home() {
  // Always start as null so SSR and the first client render match.
  const [mode, setMode] = useState<Mode | null>(null)

  // Read the URL hash on mount (after hydration) so a refresh keeps the user
  // on the same screen — useful for projecting the Audience Display.
  useEffect(() => {
    const saved = (window.location.hash.replace('#', '') as Mode) || null
    if (saved && VALID_MODES.includes(saved)) {
      Promise.resolve().then(() => setMode(saved))
    }
  }, [])

  // Persist current mode in URL hash
  useEffect(() => {
    if (mode) window.location.hash = mode
    else if (window.location.hash) history.replaceState(null, '', window.location.pathname)
  }, [mode])

  if (mode === 'display') return <AudienceDisplay onExit={() => setMode(null)} />
  if (mode === 'host') return <HostPanel onExit={() => setMode(null)} />
  if (mode === 'moderator') return <ModeratorPanel onExit={() => setMode(null)} />
  if (mode === 'admin') return <AdminDashboard onExit={() => setMode(null)} />
  return <ModeSelect onSelect={setMode} />
}
