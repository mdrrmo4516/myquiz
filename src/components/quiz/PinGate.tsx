'use client'

import { useState } from 'react'
import { Shield, Lock, ArrowLeft } from 'lucide-react'

/**
 * PIN Gate — lightweight session PIN protection.
 * If a PIN is set in App Settings, this component blocks access to the
 * wrapped content until the correct 4-digit PIN is entered.
 */
export function PinGate({
  pin,
  label,
  onExit,
  children,
}: {
  pin: string
  label: string
  onExit: () => void
  children: React.ReactNode
}) {
  const [entered, setEntered] = useState('')
  const [error, setError] = useState(false)

  // No PIN set — grant access immediately
  if (!pin || pin.length === 0) {
    return <>{children}</>
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (entered === pin) {
      setError(false)
      // Store in sessionStorage so the PIN isn't asked again during this session
      sessionStorage.setItem('quizbee_pin_ok', pin)
      // Force re-render by clearing the entered value
      setEntered('')
    } else {
      setError(true)
      setEntered('')
    }
  }

  // Check if the PIN was already validated this session
  if (sessionStorage.getItem('quizbee_pin_ok') === pin) {
    return <>{children}</>
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-6 relative overflow-hidden">
      {/* Ambient background */}
      <div className="absolute inset-0 qb-mesh-bg opacity-50 pointer-events-none" />

      <div className="relative z-10 w-full max-w-sm">
        <button
          onClick={onExit}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold qb-bg-elevated border qb-border-default hover:border-blue-400/50 hover:text-blue-300 transition-all mb-6"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back
        </button>

        <div className="qb-glass-strong rounded-3xl p-8 qb-shadow-xl animate-fade-in-scale">
          <div className="text-center mb-6">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl qb-grad-blue shadow-lg shadow-blue-500/30 mb-4">
              <Lock className="w-8 h-8 text-white" />
            </div>
            <h2 className="font-display text-xl font-bold text-white mb-1">{label}</h2>
            <p className="text-xs text-slate-400">Enter the 4-digit PIN to access this panel</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <input
              type="password"
              inputMode="numeric"
              maxLength={4}
              value={entered}
              onChange={(e) => {
                setEntered(e.target.value.replace(/\D/g, '').slice(0, 4))
                setError(false)
              }}
              autoFocus
              placeholder="••••"
              className="w-full text-center text-3xl tracking-[0.5em] font-display font-bold px-4 py-4 rounded-xl qb-bg-card border qb-border-default text-white placeholder:text-slate-600 focus:border-blue-400/50 focus:ring-2 focus:ring-blue-500/20 focus:outline-none transition-all"
              style={{ borderColor: error ? 'rgba(239, 68, 68, 0.5)' : undefined }}
            />

            {error && (
              <div className="text-center text-sm text-red-400 font-semibold animate-shake">
                Incorrect PIN. Please try again.
              </div>
            )}

            <button
              type="submit"
              disabled={entered.length < 4}
              className="w-full py-3 rounded-xl qb-grad-blue text-white font-semibold text-sm shadow-lg shadow-blue-500/25 hover:brightness-110 transition-all disabled:opacity-40 disabled:cursor-not-allowed active:scale-95 qb-ripple inline-flex items-center justify-center gap-2"
            >
              <Shield className="w-4 h-4" />
              Unlock
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
