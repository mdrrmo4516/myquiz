'use client'

import { useRef } from 'react'
import { ArrowLeft, Wifi, WifiOff } from 'lucide-react'
import { sound } from '@/lib/sound'
import type { LucideIcon } from 'lucide-react'

/* ============================================================
   EXIT BUTTON — premium ghost button
   ============================================================ */
export function ExitButton({ onExit }: { onExit: () => void }) {
  return (
    <button
      onClick={() => { sound.click(); onExit() }}
      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold qb-bg-elevated border qb-border-default hover:border-blue-400/50 hover:text-blue-300 transition-all duration-200"
    >
      <ArrowLeft className="w-3.5 h-3.5" /> Exit
    </button>
  )
}

/* ============================================================
   PREMIUM BUTTON
   ============================================================ */
type ButtonVariant = 'primary' | 'secondary' | 'success' | 'warning' | 'danger' | 'ghost' | 'purple' | 'cyan'
type ButtonSize = 'sm' | 'md' | 'lg'

interface PremiumButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: ButtonSize
  icon?: React.ComponentType<{ className?: string }>
  loading?: boolean
}

const variantStyles: Record<ButtonVariant, string> = {
  primary: 'qb-grad-blue text-white shadow-lg shadow-blue-500/25 hover:shadow-blue-500/40 hover:brightness-110',
  secondary: 'qb-bg-elevated text-qb-fg-soft border qb-border-strong hover:border-blue-400/40 hover:text-white hover:bg-[var(--qb-bg-elevated)]/80',
  success: 'qb-grad-emerald text-white shadow-lg shadow-emerald-500/25 hover:shadow-emerald-500/40 hover:brightness-110',
  warning: 'qb-grad-amber text-white shadow-lg shadow-amber-500/25 hover:shadow-amber-500/40 hover:brightness-110',
  danger: 'qb-grad-red text-white shadow-lg shadow-red-500/25 hover:shadow-red-500/40 hover:brightness-110',
  purple: 'qb-grad-purple text-white shadow-lg shadow-purple-500/25 hover:shadow-purple-500/40 hover:brightness-110',
  cyan: 'qb-grad-cyan text-slate-900 shadow-lg shadow-cyan-500/25 hover:shadow-cyan-500/40 hover:brightness-110',
  ghost: 'text-qb-fg-soft hover:text-white hover:bg-white/5 border border-transparent',
}

const sizeStyles: Record<ButtonSize, string> = {
  sm: 'px-3 py-1.5 text-xs gap-1.5 rounded-lg',
  md: 'px-4 py-2.5 text-sm gap-2 rounded-xl',
  lg: 'px-6 py-3 text-base gap-2.5 rounded-xl',
}

export function PremiumButton({
  variant = 'primary',
  size = 'md',
  icon: Icon,
  loading,
  children,
  className = '',
  onClick,
  disabled,
  ...props
}: PremiumButtonProps) {
  const ref = useRef<HTMLButtonElement>(null)

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (disabled || loading) return
    sound.click()

    // Ripple effect
    const btn = ref.current
    if (btn) {
      const rect = btn.getBoundingClientRect()
      const ripple = document.createElement('span')
      const size = Math.max(rect.width, rect.height)
      ripple.className = 'qb-ripple-effect'
      ripple.style.width = ripple.style.height = `${size}px`
      ripple.style.left = `${e.clientX - rect.left - size / 2}px`
      ripple.style.top = `${e.clientY - rect.top - size / 2}px`
      btn.appendChild(ripple)
      setTimeout(() => ripple.remove(), 600)
    }

    onClick?.(e)
  }

  return (
    <button
      ref={ref}
      onClick={handleClick}
      disabled={disabled || loading}
      className={`qb-ripple inline-flex items-center justify-center font-semibold transition-all duration-200 active:scale-[0.97] disabled:opacity-40 disabled:cursor-not-allowed disabled:active:scale-100 ${variantStyles[variant]} ${sizeStyles[size]} ${className}`}
      {...props}
    >
      {loading ? (
        <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
      ) : (
        Icon && <Icon className={size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4'} />
      )}
      {children}
    </button>
  )
}

/* ============================================================
   GLASS CARD — frosted glass with gradient border
   ============================================================ */
interface GlassCardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'strong' | 'light'
  hover?: boolean
}

export function GlassCard({
  variant = 'default',
  hover = false,
  className = '',
  children,
  ...props
}: GlassCardProps) {
  const glassClass = variant === 'strong' ? 'qb-glass-strong' : variant === 'light' ? 'qb-glass-light' : 'qb-glass'
  return (
    <div
      className={`${glassClass} ${hover ? 'qb-hover-lift hover:border-blue-400/30' : ''} rounded-2xl ${className}`}
      {...props}
    >
      {children}
    </div>
  )
}

/* ============================================================
   STAT CARD — premium dashboard stat with animated counter
   ============================================================ */
interface StatCardProps {
  label: string
  value: number
  icon: React.ComponentType<{ className?: string; style?: React.CSSProperties }>
  accent?: 'blue' | 'cyan' | 'emerald' | 'amber' | 'purple' | 'red'
  suffix?: string
  delay?: number
}

export function StatCard({ label, value, icon: Icon, accent = 'blue', suffix = '', delay = 0 }: StatCardProps) {
  const accentMap = {
    blue: { color: 'var(--qb-blue)', bg: 'rgba(59, 130, 246, 0.12)', border: 'rgba(59, 130, 246, 0.25)', grad: 'qb-grad-blue' },
    cyan: { color: 'var(--qb-cyan)', bg: 'rgba(34, 211, 238, 0.12)', border: 'rgba(34, 211, 238, 0.25)', grad: 'qb-grad-cyan' },
    emerald: { color: 'var(--qb-green)', bg: 'rgba(16, 185, 129, 0.12)', border: 'rgba(16, 185, 129, 0.25)', grad: 'qb-grad-emerald' },
    amber: { color: 'var(--qb-amber)', bg: 'rgba(245, 158, 11, 0.12)', border: 'rgba(245, 158, 11, 0.25)', grad: 'qb-grad-amber' },
    purple: { color: 'var(--qb-purple)', bg: 'rgba(139, 92, 246, 0.12)', border: 'rgba(139, 92, 246, 0.25)', grad: 'qb-grad-purple' },
    red: { color: 'var(--qb-red)', bg: 'rgba(239, 68, 68, 0.12)', border: 'rgba(239, 68, 68, 0.25)', grad: 'qb-grad-red' },
  }
  const a = accentMap[accent]

  return (
    <div
      className="qb-glass rounded-2xl p-6 qb-hover-lift hover:border-[rgba(59,130,246,0.3)] animate-fade-in relative overflow-hidden"
      style={{ animationDelay: `${delay}ms` }}
    >
      {/* Glow accent */}
      <div
        className="absolute -top-8 -right-8 w-32 h-32 rounded-full blur-3xl opacity-30"
        style={{ background: a.color }}
      />
      <div className="relative flex items-start justify-between">
        <div>
          <div className="text-xs uppercase tracking-wider font-semibold qb-text-muted mb-2">{label}</div>
          <div className="font-display text-4xl font-black animate-count-up" style={{ color: a.color }}>
            {value.toLocaleString()}{suffix}
          </div>
        </div>
        <div
          className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0"
          style={{ background: a.bg, border: `1px solid ${a.border}` }}
        >
          <Icon className="w-6 h-6" style={{ color: a.color }} />
        </div>
      </div>
    </div>
  )
}

/* ============================================================
   BADGE — premium pill badge
   ============================================================ */
interface BadgeProps {
  children: React.ReactNode
  variant?: 'blue' | 'cyan' | 'emerald' | 'amber' | 'red' | 'purple' | 'slate'
  size?: 'xs' | 'sm'
  dot?: boolean
  pulse?: boolean
}

export function Badge({ children, variant = 'slate', size = 'sm', dot = false, pulse = false }: BadgeProps) {
  const variantMap = {
    blue: { color: '#60A5FA', bg: 'rgba(59, 130, 246, 0.12)', border: 'rgba(59, 130, 246, 0.3)' },
    cyan: { color: '#22D3EE', bg: 'rgba(34, 211, 238, 0.12)', border: 'rgba(34, 211, 238, 0.3)' },
    emerald: { color: '#34D399', bg: 'rgba(16, 185, 129, 0.12)', border: 'rgba(16, 185, 129, 0.3)' },
    amber: { color: '#FBBF24', bg: 'rgba(245, 158, 11, 0.12)', border: 'rgba(245, 158, 11, 0.3)' },
    red: { color: '#F87171', bg: 'rgba(239, 68, 68, 0.12)', border: 'rgba(239, 68, 68, 0.3)' },
    purple: { color: '#A78BFA', bg: 'rgba(139, 92, 246, 0.12)', border: 'rgba(139, 92, 246, 0.3)' },
    slate: { color: '#94A3B8', bg: 'rgba(148, 163, 184, 0.1)', border: 'rgba(148, 163, 184, 0.2)' },
  }
  const v = variantMap[variant]
  const sizeClass = size === 'xs' ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-xs'

  return (
    <span
      className={`inline-flex items-center gap-1.5 ${sizeClass} font-semibold rounded-full`}
      style={{ background: v.bg, border: `1px solid ${v.border}`, color: v.color }}
    >
      {dot && (
        <span
          className={`w-1.5 h-1.5 rounded-full ${pulse ? 'animate-pulse' : ''}`}
          style={{ background: v.color, boxShadow: `0 0 8px ${v.color}` }}
        />
      )}
      {children}
    </span>
  )
}

/* ============================================================
   ANIMATED BACKGROUND MESH — premium ambient backdrop
   ============================================================ */
export function BackgroundMesh() {
  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden -z-10">
      {/* Mesh blobs */}
      <div
        className="qb-mesh-blob w-[500px] h-[500px] -top-40 -left-40"
        style={{ background: 'radial-gradient(circle, rgba(59, 130, 246, 0.4), transparent 70%)' }}
      />
      <div
        className="qb-mesh-blob w-[600px] h-[600px] top-1/3 -right-40"
        style={{ background: 'radial-gradient(circle, rgba(34, 211, 238, 0.3), transparent 70%)', animationDelay: '4s' }}
      />
      <div
        className="qb-mesh-blob w-[450px] h-[450px] -bottom-40 left-1/4"
        style={{ background: 'radial-gradient(circle, rgba(139, 92, 246, 0.25), transparent 70%)', animationDelay: '8s' }}
      />
      {/* Grid overlay */}
      <div className="absolute inset-0 qb-grid-overlay opacity-40" />
    </div>
  )
}

/* ============================================================
   TOAST
   ============================================================ */
export function Toast({ message, type = 'info' }: { message: string; type?: 'info' | 'success' | 'error' }) {
  const colors = {
    info: { color: 'var(--qb-cyan)', border: 'rgba(34, 211, 238, 0.4)' },
    success: { color: 'var(--qb-green)', border: 'rgba(16, 185, 129, 0.4)' },
    error: { color: 'var(--qb-red)', border: 'rgba(239, 68, 68, 0.4)' },
  }
  const c = colors[type]
  return (
    <div
      className="fixed bottom-5 right-5 z-50 px-5 py-3 rounded-xl qb-glass-strong text-sm font-medium animate-slide-in-right"
      style={{ borderColor: c.border, color: c.color }}
    >
      {message}
    </div>
  )
}

/* ============================================================
   TOGGLE SWITCH — premium pill switch with label + icon
   Can be activated/deactivated. Used for Show Scoreboard,
   Declare Winner, and other binary display controls.
   ============================================================ */
interface ToggleSwitchProps {
  checked: boolean
  onChange: (v: boolean) => void
  label: string
  icon?: LucideIcon
  activeColor?: 'amber' | 'purple' | 'blue' | 'emerald' | 'cyan'
  size?: 'sm' | 'md'
}

export function ToggleSwitch({
  checked,
  onChange,
  label,
  icon: Icon,
  activeColor = 'amber',
  size = 'md',
}: ToggleSwitchProps) {
  const colorMap = {
    amber: { on: '#F59E0B', onBg: 'rgba(245, 158, 11, 0.3)', onBorder: 'rgba(245, 158, 11, 0.5)', glow: 'rgba(245, 158, 11, 0.6)' },
    purple: { on: '#8B5CF6', onBg: 'rgba(139, 92, 246, 0.3)', onBorder: 'rgba(139, 92, 246, 0.5)', glow: 'rgba(139, 92, 246, 0.6)' },
    blue: { on: '#3B82F6', onBg: 'rgba(59, 130, 246, 0.3)', onBorder: 'rgba(59, 130, 246, 0.5)', glow: 'rgba(59, 130, 246, 0.6)' },
    emerald: { on: '#10B981', onBg: 'rgba(16, 185, 129, 0.3)', onBorder: 'rgba(16, 185, 129, 0.5)', glow: 'rgba(16, 185, 129, 0.6)' },
    cyan: { on: '#22D3EE', onBg: 'rgba(34, 211, 238, 0.3)', onBorder: 'rgba(34, 211, 238, 0.5)', glow: 'rgba(34, 211, 238, 0.6)' },
  }
  const c = colorMap[activeColor]
  const isSm = size === 'sm'
  const trackW = isSm ? 'w-11' : 'w-14'
  const trackH = isSm ? 'h-6' : 'h-8'
  const knobSize = isSm ? 'w-4 h-4' : 'w-6 h-6'
  const knobLeft = isSm ? 'calc(100% - 20px)' : 'calc(100% - 28px)'

  return (
    <div
      className={`inline-flex items-center gap-2.5 ${isSm ? 'px-2.5 py-1.5' : 'px-3.5 py-2'} rounded-xl border transition-all duration-300 qb-ripple ${checked ? 'qb-glow-amber' : ''}`}
      style={{
        background: checked ? c.onBg : 'rgba(100, 116, 139, 0.1)',
        borderColor: checked ? c.onBorder : 'rgba(100, 116, 139, 0.25)',
      }}
    >
      {Icon && (
        <Icon
          className={isSm ? 'w-3.5 h-3.5' : 'w-4 h-4'}
          style={{ color: checked ? c.on : '#94A3B8' }}
        />
      )}
      <span
        className={`font-semibold ${isSm ? 'text-[11px]' : 'text-xs'} whitespace-nowrap`}
        style={{ color: checked ? c.on : '#94A3B8' }}
      >
        {label}
      </span>
      <button
        type="button"
        onClick={() => { sound.click(); onChange(!checked) }}
        className={`relative ${trackW} ${trackH} rounded-full transition-all duration-300 flex-shrink-0`}
        style={{
          background: checked ? c.onBg : 'rgba(100, 116, 139, 0.3)',
          border: `1px solid ${checked ? c.onBorder : 'rgba(100, 116, 139, 0.4)'}`,
        }}
        aria-label={label}
        aria-pressed={checked}
      >
        <span
          className={`absolute top-1/2 -translate-y-1/2 ${knobSize} rounded-full transition-all duration-300 shadow-md`}
          style={{
            left: checked ? knobLeft : '3px',
            background: checked ? c.on : '#64748B',
            boxShadow: checked ? `0 0 10px ${c.glow}` : 'none',
          }}
        />
      </button>
    </div>
  )
}

/* ============================================================
   CONNECTION BADGE — shows LAN connection status
   Green = connected, Amber = reconnecting, Red = offline
   ============================================================ */
export function ConnectionBadge({
  connected,
  reconnecting,
  lastConnected,
}: {
  connected: boolean
  reconnecting?: boolean
  lastConnected?: Date | null
}) {
  let bg = 'rgba(239, 68, 68, 0.1)'
  let border = 'rgba(239, 68, 68, 0.25)'
  let color = '#F87171'
  let icon = <WifiOff className="w-3 h-3" />
  let label = 'Offline'

  if (connected) {
    bg = 'rgba(16, 185, 129, 0.1)'
    border = 'rgba(16, 185, 129, 0.25)'
    color = '#34D399'
    icon = <Wifi className="w-3 h-3" />
    label = 'Connected'
  } else if (reconnecting) {
    bg = 'rgba(245, 158, 11, 0.1)'
    border = 'rgba(245, 158, 11, 0.25)'
    color = '#FBBF24'
    icon = <Wifi className="w-3 h-3 animate-pulse" />
    label = 'Reconnecting...'
  }

  return (
    <div
      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-semibold whitespace-nowrap"
      style={{ background: bg, border: `1px solid ${border}`, color }}
      title={lastConnected ? `Last connected: ${lastConnected.toLocaleTimeString()}` : undefined}
    >
      {icon}
      {label}
    </div>
  )
}
