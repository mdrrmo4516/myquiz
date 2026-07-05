'use client'

import { useEffect, useState } from 'react'
import {
  Megaphone, Trophy, Settings, Tv, Sparkles, ArrowRight, Wifi,
} from 'lucide-react'
import { sound } from '@/lib/sound'
import { BackgroundMesh } from './shared'

type Mode = 'host' | 'moderator' | 'admin' | 'display'

interface Props {
  onSelect: (mode: Mode) => void
}

export function ModeSelect({ onSelect }: Props) {
  const [stats, setStats] = useState<{ categories: number; questions: number; participants: number } | null>(null)

  useEffect(() => {
    fetch('/api/seed')
      .then(r => r.json())
      .then(d => setStats({ categories: d.categories, questions: d.questions, participants: d.participants }))
      .catch(() => {})
  }, [])

  const modes: {
    id: Mode
    title: string
    desc: string
    icon: any
    accent: 'blue' | 'cyan' | 'emerald' | 'purple'
    features: string[]
  }[] = [
    {
      id: 'host',
      title: 'Game Host',
      desc: 'Drive the live competition — select questions, control the timer, reveal answers.',
      icon: Megaphone,
      accent: 'blue',
      features: ['Question Bank', 'Timer Controls', 'Live Sync'],
    },
    {
      id: 'moderator',
      title: 'Game Moderator',
      desc: 'Verify contestant answers and award or deduct points with instant scoreboard sync.',
      icon: Trophy,
      accent: 'cyan',
      features: ['Quick Scoring', 'Buzz Verification', 'Live Leaderboard'],
    },
    {
      id: 'admin',
      title: 'Game Master',
      desc: 'Full system control — manage questions, categories, participants, and competition state.',
      icon: Settings,
      accent: 'purple',
      features: ['CRUD Management', 'Import / Export', 'Competition Controls'],
    },
    {
      id: 'display',
      title: 'Audience Display',
      desc: 'Cinematic full-screen view for projectors — animated questions, timer, and scoreboard.',
      icon: Tv,
      accent: 'emerald',
      features: ['4K Ready', 'Motion Graphics', 'Confetti Effects'],
    },
  ]

  const accentMap = {
    blue: { color: '#3B82F6', bg: 'rgba(59, 130, 246, 0.12)', border: 'rgba(59, 130, 246, 0.3)', grad: 'qb-grad-blue' },
    cyan: { color: '#22D3EE', bg: 'rgba(34, 211, 238, 0.12)', border: 'rgba(34, 211, 238, 0.3)', grad: 'qb-grad-cyan' },
    emerald: { color: '#10B981', bg: 'rgba(16, 185, 129, 0.12)', border: 'rgba(16, 185, 129, 0.3)', grad: 'qb-grad-emerald' },
    purple: { color: '#8B5CF6', bg: 'rgba(139, 92, 246, 0.12)', border: 'rgba(139, 92, 246, 0.3)', grad: 'qb-grad-purple' },
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 relative overflow-hidden">
      <BackgroundMesh />

      {/* Hero */}
      <div className="text-center relative z-10 max-w-4xl mx-auto animate-blur-reveal">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full qb-glass mb-6">
          <Sparkles className="w-3.5 h-3.5 text-blue-400" />
          <span className="text-xs font-semibold tracking-widest uppercase text-blue-300">
            Disaster Preparedness · Quiz Bee System
          </span>
        </div>

        <h1 className="font-display text-5xl md:text-7xl font-black mb-4 leading-[1.05] tracking-tight">
          <span className="qb-text-gradient">Quiz Bee</span>
          <br />
          <span className="text-white">Competition System</span>
        </h1>

        <p className="text-base md:text-lg text-slate-400 max-w-2xl mx-auto leading-relaxed mb-8">
          A premium, real-time management platform for live quiz competitions.
          Multi-role control panels, cinematic audience display, and instant scoreboard sync.
        </p>

        {/* Stats */}
        {stats && (
          <div className="flex items-center justify-center gap-3 mb-8 flex-wrap">
            {[
              { label: 'Categories', value: stats.categories, color: '#3B82F6' },
              { label: 'Questions', value: stats.questions, color: '#22D3EE' },
              { label: 'Participants', value: stats.participants, color: '#10B981' },
            ].map((s, i) => (
              <div
                key={s.label}
                className="qb-glass rounded-2xl px-5 py-3 animate-fade-in-scale"
                style={{ animationDelay: `${i * 100}ms` }}
              >
                <div className="font-display text-2xl font-black" style={{ color: s.color }}>
                  {s.value}
                </div>
                <div className="text-xs text-slate-400 uppercase tracking-wider mt-0.5">{s.label}</div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Mode cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 max-w-6xl w-full relative z-10">
        {modes.map((m, i) => {
          const a = accentMap[m.accent]
          const Icon = m.icon
          return (
            <button
              key={m.id}
              onClick={() => { sound.init(); sound.click(); onSelect(m.id) }}
              className="group relative p-6 rounded-2xl qb-glass text-left transition-all duration-300 hover:-translate-y-2 animate-fade-in overflow-hidden"
              style={{ animationDelay: `${i * 80}ms` }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = a.border
                e.currentTarget.style.boxShadow = `0 20px 50px rgba(0,0,0,0.4), 0 0 0 1px ${a.border}, 0 0 40px ${a.bg}`
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = ''
                e.currentTarget.style.boxShadow = ''
              }}
            >
              {/* Gradient glow on hover */}
              <div
                className="absolute -top-12 -right-12 w-40 h-40 rounded-full blur-3xl opacity-0 group-hover:opacity-60 transition-opacity duration-500"
                style={{ background: a.color }}
              />

              <div className="relative">
                {/* Icon */}
                <div
                  className="w-14 h-14 rounded-2xl flex items-center justify-center mb-5 transition-transform duration-300 group-hover:scale-110"
                  style={{ background: a.bg, border: `1px solid ${a.border}` }}
                >
                  <Icon className="w-7 h-7" style={{ color: a.color }} />
                </div>

                {/* Title + description */}
                <h2 className="font-display text-lg font-bold mb-2" style={{ color: a.color }}>
                  {m.title}
                </h2>
                <p className="text-sm text-slate-400 leading-relaxed mb-5 min-h-[60px]">
                  {m.desc}
                </p>

                {/* Features */}
                <div className="flex flex-wrap gap-1.5 mb-5">
                  {m.features.map(f => (
                    <span
                      key={f}
                      className="text-[10px] font-semibold px-2 py-1 rounded-md"
                      style={{ background: a.bg, color: a.color, border: `1px solid ${a.border}` }}
                    >
                      {f}
                    </span>
                  ))}
                </div>

                {/* Launch */}
                <div
                  className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider transition-all duration-300 group-hover:gap-2.5"
                  style={{ color: a.color }}
                >
                  Launch
                  <ArrowRight className="w-3.5 h-3.5 transition-transform duration-300 group-hover:translate-x-1" />
                </div>
              </div>
            </button>
          )
        })}
      </div>

      {/* Footer note */}
      <div className="mt-12 text-center relative z-10 max-w-2xl">
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl qb-glass-light text-xs text-slate-400">
          <Wifi className="w-3.5 h-3.5 text-emerald-400" />
          <span>
            <span className="text-white font-semibold">Tip:</span> Open the
            <span className="text-emerald-400 font-semibold mx-1">Audience Display</span>
            on a separate tab projected to the crowd. All panels sync in real-time.
          </span>
        </div>
      </div>
    </div>
  )
}
