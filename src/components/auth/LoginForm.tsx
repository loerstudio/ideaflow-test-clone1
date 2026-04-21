'use client'

import { useId, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { useRouter } from 'next/navigation'
import { AlertCircle } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { acceptInvitationByToken } from '@/lib/invitations/actions'
import { consumePendingInvite } from '@/lib/invitations/pending'
import type { Role } from '@/lib/types'

export default function LoginForm() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const errorRef = useRef<HTMLParagraphElement | null>(null)
  const errorId = useId()

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setLoading(true)

    const supabase = createClient()
    const { error: authError } = await supabase.auth.signInWithPassword({ email, password })

    if (authError) {
      // Render errore sincronamente, poi sposta focus
      flushSync(() => {
        setError('Email o password non corretti.')
        setLoading(false)
      })
      // Focus sull'alert (tabIndex=-1 per renderlo focusable)
      errorRef.current?.focus()
      return
    }

    const { data: { user } } = await supabase.auth.getUser()
    if (user) {
      const { data } = await supabase.from('users').select('role').eq('id', user.id).single()
      const role = data?.role as Role

      // Consume any invitation stashed during sign-up (email confirm flow).
      // Failures are non-blocking — log and continue to the normal redirect.
      if (role === 'client') {
        try {
          const pendingToken = await consumePendingInvite()
          if (pendingToken) {
            await acceptInvitationByToken(pendingToken)
          }
        } catch (err) {
          console.warn('Failed to consume pending invitation', err)
        }
      }

      router.push(role === 'client' ? '/client/calendar' : '/dashboard')
      router.refresh()
    }
  }

  const inputClass = "rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)] transition-colors aria-invalid:border-red-400/60"

  const hasError = !!error

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-4"
      aria-busy={loading}
      noValidate
    >
      <div className="flex flex-col gap-1.5">
        <label htmlFor="email" className="text-xs font-medium uppercase tracking-wide text-[var(--text-muted)]">
          Email
        </label>
        <input
          id="email"
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="tu@esempio.com"
          aria-invalid={hasError}
          aria-describedby={hasError ? errorId : undefined}
          className={inputClass}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="password" className="text-xs font-medium uppercase tracking-wide text-[var(--text-muted)]">
          Password
        </label>
        <input
          id="password"
          type="password"
          required
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="••••••••"
          aria-invalid={hasError}
          aria-describedby={hasError ? errorId : undefined}
          className={inputClass}
        />
      </div>

      {hasError && (
        <p
          id={errorId}
          ref={errorRef}
          role="alert"
          tabIndex={-1}
          className="flex items-start gap-2 rounded-[8px] border border-red-400/30 bg-red-950/30 px-3 py-2 text-sm text-red-300 focus:outline-none focus:ring-2 focus:ring-red-400/60"
        >
          <AlertCircle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </p>
      )}

      {/* Live region sr-only per annunciare loading */}
      <span aria-live="polite" className="sr-only">
        {loading ? 'Accesso in corso' : ''}
      </span>

      <button
        type="submit"
        disabled={loading}
        className="mt-1 cursor-pointer rounded-[9999px] py-2.5 text-sm font-semibold text-white transition-all disabled:opacity-50"
        style={{
          background: 'linear-gradient(135deg, #8B47D6, #6D28D9)',
          boxShadow: loading ? 'none' : '0 0 16px rgba(139,71,214,0.35)',
        }}
      >
        {loading ? 'Accesso…' : 'Accedi'}
      </button>
    </form>
  )
}
