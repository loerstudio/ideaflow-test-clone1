'use client'

import { useId, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { useRouter } from 'next/navigation'
import { AlertCircle } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import type { Role } from '@/lib/types'

interface Props {
  /** Ruolo iniziale. Default 'freelancer'. */
  initialRole?: Role
  /** Se true, campo ruolo è bloccato (utile per link invito). */
  lockRole?: boolean
  /** Email pre-compilata (utile per link invito). */
  initialEmail?: string
}

export default function RegisterForm({
  initialRole = 'freelancer',
  lockRole = false,
  initialEmail = '',
}: Props) {
  const router = useRouter()
  const [role, setRole] = useState<Role>(initialRole)
  const [name, setName] = useState('')
  const [email, setEmail] = useState(initialEmail)
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const errorRef = useRef<HTMLParagraphElement | null>(null)
  const errorId = useId()
  const passwordHintId = useId()

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setLoading(true)

    const supabase = createClient()

    // Il trigger DB `on_auth_user_created` legge `role` da raw_user_meta_data
    // e crea la riga public.users automaticamente. NO manual insert qui.
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { name, role } },
    })

    if (authError || !authData.user) {
      flushSync(() => {
        setError(authError?.message ?? 'Errore durante la registrazione.')
        setLoading(false)
      })
      errorRef.current?.focus()
      return
    }

    // Safety-net: se email confirmation è OFF e il trigger ha funzionato,
    // il ruolo è già corretto. Se l'utente esisteva già con ruolo sbagliato
    // (es. primi tentativi pre-fix), correggi ora.
    // RLS `users_own` permette l'update solo su se stessi, quindi serve sessione.
    if (authData.session) {
      await supabase.from('users').update({ role }).eq('id', authData.user.id)
    }

    router.push(role === 'client' ? '/client/calendar' : '/dashboard')
    router.refresh()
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
      {!lockRole && (
        <fieldset className="flex flex-col gap-1.5 border-0 p-0 m-0">
          <legend className="mb-1.5 text-xs font-medium uppercase tracking-wide text-[var(--text-muted)]">
            Registrati come
          </legend>
          <div className="grid grid-cols-2 gap-2">
            {(['freelancer', 'client'] as const).map((r) => {
              const selected = role === r
              const inputId = `role-${r}`
              return (
                <div key={r} className="relative">
                  <input
                    id={inputId}
                    type="radio"
                    name="role"
                    value={r}
                    checked={selected}
                    onChange={() => setRole(r)}
                    className="peer sr-only"
                  />
                  <label
                    htmlFor={inputId}
                    className={[
                      'flex cursor-pointer items-center justify-center rounded-[8px] border px-3 py-2 text-sm transition-all',
                      'peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[var(--accent-light)]',
                      selected
                        ? 'border-[var(--accent)] bg-[var(--accent-subtle)] text-[var(--accent)]'
                        : 'border-[var(--border)] bg-[var(--surface-2)] text-[var(--text-muted)] hover:text-[var(--text-primary)]',
                    ].join(' ')}
                  >
                    {r === 'freelancer' ? 'Social media manager' : 'Cliente'}
                  </label>
                </div>
              )
            })}
          </div>
        </fieldset>
      )}

      {lockRole && (
        <p className="rounded-[8px] bg-[var(--accent-subtle)] px-3 py-2 text-xs text-[var(--accent)]">
          Registrazione come <strong>{role === 'client' ? 'cliente' : 'social media manager'}</strong>
        </p>
      )}

      <div className="flex flex-col gap-1.5">
        <label htmlFor="name" className="text-xs font-medium uppercase tracking-wide text-[var(--text-muted)]">
          Nome
        </label>
        <input
          id="name"
          type="text"
          required
          autoComplete="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Mario Rossi"
          aria-invalid={hasError}
          aria-describedby={hasError ? errorId : undefined}
          className={inputClass}
        />
      </div>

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
          autoComplete="new-password"
          minLength={8}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="••••••••"
          aria-invalid={hasError}
          aria-describedby={hasError ? `${passwordHintId} ${errorId}` : passwordHintId}
          className={inputClass}
        />
        <p id={passwordHintId} className="text-xs text-[var(--text-muted)]">
          Minimo 8 caratteri
        </p>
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

      <span aria-live="polite" className="sr-only">
        {loading ? 'Registrazione in corso' : ''}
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
        {loading ? 'Registrazione…' : 'Crea account'}
      </button>
    </form>
  )
}
