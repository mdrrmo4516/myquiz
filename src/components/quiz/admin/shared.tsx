'use client'

import { X } from 'lucide-react'
import { PremiumButton } from '../shared'

/* ============================================================
   SECTION HEADER — reusable
   ============================================================ */
export function SectionHeader({ title, subtitle, action }: { title: string; subtitle: string; action?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between flex-wrap gap-3 mb-6 animate-fade-in">
      <div>
        <h2 className="font-display text-2xl font-bold qb-text-gradient mb-1">{title}</h2>
        <p className="text-sm text-slate-400">{subtitle}</p>
      </div>
      {action}
    </div>
  )
}

/* ============================================================
   PREMIUM MODAL SHELL — reusable
   ============================================================ */
export function ModalShell({
  title, icon: Icon, onClose, onSave, saveLabel, children, wide, accent = 'blue',
}: {
  title: string
  icon: any
  onClose: () => void
  onSave: () => void
  saveLabel: string
  children: React.ReactNode
  wide?: boolean
  accent?: 'blue' | 'cyan'
}) {
  const accentGrad = accent === 'cyan' ? 'qb-grad-cyan' : 'qb-grad-blue'
  const accentText = accent === 'cyan' ? 'text-cyan-300' : 'text-blue-300'

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-fade-in"
      style={{ background: 'rgba(0, 0, 0, 0.7)', backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)' }}
      onClick={onClose}
    >
      <div
        className={`qb-glass-strong rounded-3xl p-6 w-full ${wide ? 'max-w-2xl' : 'max-w-md'} max-h-[90vh] overflow-y-auto animate-fade-in-scale qb-shadow-xl`}
        onClick={(e) => e.stopPropagation()}
        style={{ boxShadow: '0 24px 60px rgba(0,0,0,0.55), 0 8px 16px rgba(0,0,0,0.35)' }}
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl ${accentGrad} flex items-center justify-center shadow-lg`}>
              <Icon className="w-5 h-5 text-white" />
            </div>
            <h3 className={`font-display font-bold text-lg ${accentText}`}>{title}</h3>
          </div>
          <button
            onClick={onClose}
            className="qb-ripple w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:text-white hover:bg-white/5 transition-all"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="space-y-4">{children}</div>

        {/* Footer */}
        <div className="flex gap-2 mt-6 pt-5 border-t qb-border-default">
          <PremiumButton variant="primary" onClick={onSave} className="flex-1">{saveLabel}</PremiumButton>
          <PremiumButton variant="ghost" onClick={onClose} className="flex-1">Cancel</PremiumButton>
        </div>
      </div>
    </div>
  )
}

export function FieldLabel({ children }: { children: React.ReactNode }) {
  return (
    <label className="block text-xs uppercase tracking-widest text-slate-500 font-semibold mb-1.5">
      {children}
    </label>
  )
}

export function PremiumInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={`w-full px-3 py-2.5 rounded-xl qb-bg-card border qb-border-default text-sm text-white placeholder:text-slate-500 focus:border-blue-400/50 focus:ring-2 focus:ring-blue-500/20 focus:outline-none transition-all ${props.className || ''}`}
    />
  )
}

export function PremiumTextarea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      {...props}
      className={`w-full px-3 py-2.5 rounded-xl qb-bg-card border qb-border-default text-sm text-white placeholder:text-slate-500 focus:border-blue-400/50 focus:ring-2 focus:ring-blue-500/20 focus:outline-none transition-all resize-y ${props.className || ''}`}
    />
  )
}

export function PremiumSelect(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      {...props}
      className={`w-full px-3 py-2.5 rounded-xl qb-bg-card border qb-border-default text-sm text-white focus:border-blue-400/50 focus:ring-2 focus:ring-blue-500/20 focus:outline-none transition-all cursor-pointer ${props.className || ''}`}
    />
  )
}
