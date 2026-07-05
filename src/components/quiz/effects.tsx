'use client'

import { useEffect, useRef } from 'react'

interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  size: number
  alpha: number
  color: string
  life: number
  decay: number
}

/**
 * Background particle field — gold + cyan dots floating upward.
 * Used on the audience display idle/transition screens.
 */
export function ParticleField({ density = 60 }: { density?: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const particlesRef = useRef<Particle[]>([])
  const burstRef = useRef<((n?: number) => void) | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const resize = () => {
      canvas.width = canvas.offsetWidth * window.devicePixelRatio
      canvas.height = canvas.offsetHeight * window.devicePixelRatio
    }
    resize()
    window.addEventListener('resize', resize)

    const createParticle = (burst = false): Particle => {
      const w = canvas.width
      const h = canvas.height
      return {
        x: Math.random() * w,
        y: burst ? h * 0.5 : Math.random() * h,
        vx: (Math.random() - 0.5) * (burst ? 6 : 0.3) * window.devicePixelRatio,
        vy: burst
          ? -(Math.random() * 4 + 2) * window.devicePixelRatio
          : -(Math.random() * 0.4 + 0.1) * window.devicePixelRatio,
        size: (Math.random() * 3 + 1) * window.devicePixelRatio,
        alpha: Math.random() * 0.5 + 0.1,
        color: Math.random() > 0.5 ? '#FFD700' : '#00E5FF',
        life: burst ? 1 : Infinity,
        decay: burst ? Math.random() * 0.015 + 0.008 : 0,
      }
    }

    // Initial fill
    particlesRef.current = []
    for (let i = 0; i < density; i++) particlesRef.current.push(createParticle())

    burstRef.current = (n = 30) => {
      for (let i = 0; i < n; i++) particlesRef.current.push(createParticle(true))
    }

    let raf = 0
    const animate = () => {
      const w = canvas.width, h = canvas.height
      ctx.clearRect(0, 0, w, h)
      particlesRef.current = particlesRef.current.filter(p => {
        p.x += p.vx; p.y += p.vy
        if (p.life !== Infinity) {
          p.life -= p.decay
          if (p.life <= 0) return false
        }
        if (p.y < -10) { p.y = h + 10; p.x = Math.random() * w }
        if (p.x < -10) p.x = w + 10
        if (p.x > w + 10) p.x = -10
        const a = p.life !== Infinity ? p.alpha * p.life : p.alpha
        ctx.beginPath()
        ctx.arc(p.x, p.y, Math.max(0.5, p.size), 0, Math.PI * 2)
        ctx.fillStyle = p.color
        ctx.globalAlpha = Math.max(0, a)
        ctx.fill()
        return true
      })
      ctx.globalAlpha = 1
      raf = requestAnimationFrame(animate)
    }
    animate()

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
    }
  }, [density])

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 z-0 pointer-events-none"
      style={{ width: '100%', height: '100%' }}
    />
  )
}

/**
 * Confetti burst canvas. Use the `launch` ref to trigger a burst.
 */
export function ConfettiCanvas({
  launchRef,
}: {
  launchRef: React.MutableRefObject<(() => void) | null>
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const partsRef = useRef<any[]>([])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const resize = () => {
      canvas.width = canvas.offsetWidth * window.devicePixelRatio
      canvas.height = canvas.offsetHeight * window.devicePixelRatio
    }
    resize()
    window.addEventListener('resize', resize)

    const launch = () => {
      const w = canvas.width, h = canvas.height
      const colors = ['#FFD700', '#00E5FF', '#FF6B35', '#7CFF01', '#FF3366', '#BD93F9', '#ffffff']
      const dpr = window.devicePixelRatio
      for (let i = 0; i < 150; i++) {
        partsRef.current.push({
          x: w * 0.5 + (Math.random() - 0.5) * w * 0.4,
          y: h * 0.4,
          vx: (Math.random() - 0.5) * 14 * dpr,
          vy: -(Math.random() * 12 + 4) * dpr,
          w: (Math.random() * 10 + 4) * dpr,
          h: (Math.random() * 6 + 2) * dpr,
          color: colors[Math.floor(Math.random() * colors.length)],
          rot: Math.random() * 360,
          rotSpeed: (Math.random() - 0.5) * 12,
          gravity: 0.25 * dpr + Math.random() * 0.15 * dpr,
          life: 1,
          decay: 0.004 + Math.random() * 0.004,
        })
      }
    }
    launchRef.current = launch

    let raf = 0
    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      partsRef.current = partsRef.current.filter(p => {
        p.x += p.vx; p.vy += p.gravity; p.y += p.vy
        p.vx *= 0.99; p.rot += p.rotSpeed; p.life -= p.decay
        if (p.life <= 0 || p.y > canvas.height + 20) return false
        ctx.save()
        ctx.translate(p.x, p.y)
        ctx.rotate(p.rot * Math.PI / 180)
        ctx.globalAlpha = Math.max(0, p.life)
        ctx.fillStyle = p.color
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h)
        ctx.restore()
        return true
      })
      raf = requestAnimationFrame(animate)
    }
    animate()

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
    }
  }, [launchRef])

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 z-40 pointer-events-none"
      style={{ width: '100%', height: '100%' }}
    />
  )
}
