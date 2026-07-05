'use client'

import { useState, useCallback } from 'react'
import {
  Settings, BarChart3, Layers, FileQuestion, Users, Database,
  Play, Pause, RotateCcw, ChevronRight,
  CheckCircle2, Info, AlertCircle, History,
} from 'lucide-react'
import {
  ExitButton, BackgroundMesh, ConnectionBadge,
} from './shared'
import { PinGate } from './PinGate'
import { useQuizState } from '@/lib/use-quiz-state'
import { makeEmit } from '@/lib/emit-compat'
import { sound } from '@/lib/sound'
import { OverviewTab } from './admin/OverviewTab'
import { CategoriesTab } from './admin/CategoriesTab'
import { QuestionsTab } from './admin/QuestionsTab'
import { ParticipantsTab } from './admin/ParticipantsTab'
import { SettingsTab } from './admin/SettingsTab'
import { DataTab } from './admin/ImportExportTab'
import { ReplayTab } from './admin/ReplayTab'

type Tab = 'overview' | 'categories' | 'questions' | 'participants' | 'settings' | 'data' | 'replay'

export function AdminDashboard({ onExit }: { onExit: () => void }) {
  const { state, connected, reconnecting, lastConnected, emit: rawEmit } = useQuizState()
  const emit = makeEmit(rawEmit)
  const [tab, setTab] = useState<Tab>('overview')
  const [toast, setToast] = useState<{ msg: string; type: 'info' | 'success' | 'error' } | null>(null)

  // Session PIN gate — if a PIN is set in settings, require it before access
  const sessionPin = state.settings?.sessionPin || ''

  const notify = useCallback((msg: string, type: 'info' | 'success' | 'error' = 'info') => {
    setToast({ msg, type })
    setTimeout(() => setToast(null), 2500)
  }, [])

  const navItems: { id: Tab; icon: any; label: string }[] = [
    { id: 'overview', icon: BarChart3, label: 'Dashboard' },
    { id: 'categories', icon: Layers, label: 'Categories' },
    { id: 'questions', icon: FileQuestion, label: 'Questions' },
    { id: 'participants', icon: Users, label: 'Participants' },
    { id: 'replay', icon: History, label: 'Replay' },
    { id: 'settings', icon: Settings, label: 'App Settings' },
    { id: 'data', icon: Database, label: 'Import / Export' },
  ]

  return (
    <PinGate pin={sessionPin} label="Game Master Access" onExit={onExit}>
    <div className="min-h-screen flex flex-col relative">
      <BackgroundMesh />

      {/* ---------- Floating premium header ---------- */}
      <header className="qb-glass-strong border-b qb-border-default px-5 py-3 flex items-center gap-4 flex-shrink-0 relative z-20">
        <ExitButton onExit={onExit} />

        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl qb-grad-purple flex items-center justify-center shadow-lg shadow-purple-500/30">
            <Settings className="w-5 h-5 text-white" />
          </div>
          <div className="leading-tight">
            <div className="font-display font-bold text-sm text-white flex items-center gap-1.5">
              <span>Game Master</span>
              <ChevronRight className="w-3 h-3 text-slate-500" />
              <span className="qb-text-gradient">Admin</span>
            </div>
            <div className="text-[10px] uppercase tracking-widest text-slate-500 font-semibold">Control Center</div>
          </div>
        </div>

        <div className="flex-1" />

        <ConnectionBadge connected={connected} reconnecting={reconnecting} lastConnected={lastConnected} />
      </header>

      {/* ---------- Body: sidebar + main ---------- */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-[240px_1fr] overflow-hidden relative z-10">
        {/* Sidebar */}
        <nav className="qb-glass border-r qb-border-default p-3 space-y-1 overflow-y-auto">
          <div className="px-3 pt-2 pb-1.5 text-[10px] uppercase tracking-widest text-slate-500 font-semibold">
            Navigation
          </div>
          {navItems.map(item => (
            <NavBtn
              key={item.id}
              icon={item.icon}
              label={item.label}
              active={tab === item.id}
              onClick={() => setTab(item.id)}
            />
          ))}

          <div className="pt-4 mt-4 border-t qb-border-default">
            <div className="px-3 pb-2 text-[10px] uppercase tracking-widest text-slate-500 font-semibold">
              Quick Actions
            </div>
            <div className="space-y-1.5">
              <button
                onClick={() => { sound.click(); emit.setStatus('RUNNING'); notify('Competition started', 'success') }}
                className="qb-ripple w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition-all duration-200 hover:bg-emerald-500/10 text-emerald-300"
              >
                <span className="w-6 h-6 rounded-md qb-grad-emerald flex items-center justify-center flex-shrink-0">
                  <Play className="w-3 h-3 text-white" />
                </span>
                Start Competition
              </button>
              <button
                onClick={() => { sound.click(); emit.setStatus('PAUSED'); notify('Competition paused', 'info') }}
                className="qb-ripple w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition-all duration-200 hover:bg-amber-500/10 text-amber-300"
              >
                <span className="w-6 h-6 rounded-md qb-grad-amber flex items-center justify-center flex-shrink-0">
                  <Pause className="w-3 h-3 text-white" />
                </span>
                Pause
              </button>
              <button
                onClick={() => { if (confirm('Reset all scores, marks, and rounds?')) { emit.resetCompetition(); notify('Competition reset', 'info') } }}
                className="qb-ripple w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition-all duration-200 hover:bg-red-500/10 text-red-300"
              >
                <span className="w-6 h-6 rounded-md qb-grad-red flex items-center justify-center flex-shrink-0">
                  <RotateCcw className="w-3 h-3 text-white" />
                </span>
                Reset Competition
              </button>
            </div>
          </div>
        </nav>

        {/* Main content */}
        <main className="overflow-y-auto p-6 lg:p-8">
          {tab === 'overview' && <OverviewTab state={state} notify={notify} />}
          {tab === 'categories' && <CategoriesTab notify={notify} />}
          {tab === 'questions' && <QuestionsTab notify={notify} />}
          {tab === 'participants' && <ParticipantsTab notify={notify} />}
          {tab === 'settings' && <SettingsTab notify={notify} />}
          {tab === 'data' && <DataTab notify={notify} />}
          {tab === 'replay' && <ReplayTab notify={notify} />}
        </main>
      </div>

      {/* ---------- Premium toast ---------- */}
      {toast && <PremiumToast msg={toast.msg} type={toast.type} />}
    </div>
    </PinGate>
  )
}

/* ============================================================
   PREMIUM TOAST
   ============================================================ */
function PremiumToast({ msg, type }: { msg: string; type: 'info' | 'success' | 'error' }) {
  const palette = {
    success: { color: 'var(--qb-green)', border: 'rgba(16, 185, 129, 0.4)', bg: 'rgba(16, 185, 129, 0.12)', icon: CheckCircle2 },
    error: { color: 'var(--qb-red)', border: 'rgba(239, 68, 68, 0.4)', bg: 'rgba(239, 68, 68, 0.12)', icon: AlertCircle },
    info: { color: 'var(--qb-cyan)', border: 'rgba(34, 211, 238, 0.4)', bg: 'rgba(34, 211, 238, 0.12)', icon: Info },
  }
  const p = palette[type]
  const Icon = p.icon
  return (
    <div
      className="fixed bottom-5 right-5 z-50 px-4 py-3 rounded-xl qb-glass-strong animate-slide-in-right flex items-center gap-3 max-w-sm"
      style={{ borderColor: p.border, boxShadow: '0 12px 32px rgba(0,0,0,0.4)' }}
    >
      <div
        className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
        style={{ background: p.bg, border: `1px solid ${p.border}` }}
      >
        <Icon className="w-4 h-4" style={{ color: p.color }} />
      </div>
      <span className="text-sm font-medium text-white">{msg}</span>
    </div>
  )
}

/* ============================================================
   NAV BUTTON — premium with left accent bar
   ============================================================ */
function NavBtn({ icon: Icon, label, active, onClick }: { icon: any; label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      onClick={() => { sound.click(); onClick() }}
      className={`qb-ripple relative w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 group ${
        active ? 'text-blue-300' : 'text-slate-400 hover:text-white hover:bg-white/5'
      }`}
      style={active ? { background: 'rgba(59, 130, 246, 0.10)' } : undefined}
    >
      {/* Left accent bar */}
      {active && (
        <span
          className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-5 rounded-r-full"
          style={{ background: 'var(--qb-blue)', boxShadow: '0 0 12px rgba(59, 130, 246, 0.6)' }}
        />
      )}
      <Icon className={`w-4 h-4 transition-colors ${active ? 'text-blue-300' : 'text-slate-500 group-hover:text-slate-300'}`} />
      {label}
    </button>
  )
}
