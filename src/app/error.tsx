'use client'

/**
 * Next.js error boundary — catches render-time errors in any route
 * segment and shows a friendly recovery UI instead of a white screen.
 *
 * This file must be a Client Component ('use client') and must accept
 * `error` and `reset` props (Next.js convention).
 */

import { useEffect } from 'react'
import { AlertTriangle, RotateCcw, Home } from 'lucide-react'
import { logger } from '@/lib/logger'

const log = logger('error-boundary')

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  // Log the error to the structured logger so it shows up in server logs
  // (the error itself happens client-side, but the log call is safe here
  // because pino's browser transport writes to console).
  useEffect(() => {
    log.error({ err: error, digest: error.digest }, 'unhandled render error')
  }, [error])

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-slate-950">
      <div className="max-w-md w-full rounded-3xl border border-slate-800 bg-slate-900/80 backdrop-blur-xl p-8 text-center shadow-2xl">
        {/* Icon */}
        <div className="mx-auto w-16 h-16 rounded-2xl bg-red-500/15 border border-red-500/30 flex items-center justify-center mb-5">
          <AlertTriangle className="w-8 h-8 text-red-400" />
        </div>

        {/* Title */}
        <h2 className="font-bold text-xl text-white mb-2">
          Something went wrong
        </h2>

        {/* Description */}
        <p className="text-sm text-slate-400 mb-6 leading-relaxed">
          An unexpected error occurred while rendering this page. You can try
          again, or return to the start. The error has been logged.
        </p>

        {/* Error digest (if available) */}
        {error.digest && (
          <p className="text-[10px] font-mono text-slate-600 mb-6">
            Error ID: {error.digest}
          </p>
        )}

        {/* Actions */}
        <div className="flex flex-col sm:flex-row gap-3">
          <button
            onClick={reset}
            className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-500 hover:bg-blue-600 text-white font-semibold text-sm transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
            Try Again
          </button>
          <a
            href="/"
            className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-sm transition-colors border border-slate-700"
          >
            <Home className="w-4 h-4" />
            Back to Start
          </a>
        </div>
      </div>
    </div>
  )
}
