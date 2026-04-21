'use client'

import { useEffect, useId, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { AlertCircle, Mail } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { acceptInvitationByToken } from '@/lib/invitations/actions'
import { setPendingInvite } from '@/lib/invitations/pending'
import type { Role } from '@/lib/types'

interface Props {
  /** Ruolo iniziale. Default 'freelancer'. */
  initialRole?: Role
  /** Se true, campo ruolo è bloccato (utile per link invito). */
  lockRole?: boolean
  /** Se true, anche il campo email è bloccato (caso invito con email fissata). */
  lockEmail?: boolean
  /** Email pre-compilata (utile per link invito). */
  initialEmail?: string
  /**
   * Token invito da consumare dopo signup. Se la sessione è immediata
   * (email confirm OFF) accettiamo subito l'invito; altrimenti salviamo il
   * token in un cookie short-lived che LoginForm consuma al primo accesso.
   */
  inviteToken?: string
  /** Nome workspace per UI informativa quando inviteToken è presente. */
  inviteWorkspaceName?: string
}

type Status = 'idle' | 'submitting' | 'error' | 'awaiting-confirmation'

export default function RegisterForm({
  initialRole = 'freelancer',
  lockRole = false,
  lockEmail = false,
  initialEmail = '',
  inviteToken,
  inviteWorkspaceName,
}: Props) {
  const router = useRouter()
  const [role, setRole] = useState<Role>(initialRole)
  const [name, setName] = useState('')
  const [email, setEmail] = useState(initialEmail)
  const [password, setPassword] = useState('')
  const [status, setStatus] = useState<Status>('idle')
  const [error, setError] = useState<string | null>(null)
  const [confirmEmail, setConfirmEmail] = useState('')

  const errorRef = useRef<HTMLParagraphElement | null>(null)
  const panelHeadingRef = useRef<HTMLHeadingElement | null>(null)
  const errorId = useId()
  const passwordHintId = useId()
  const confirmTitleId = useId()

  // When the awaiting-confirmation panel mounts, move focus to its heading
  // so screen readers announce the state change and keyboard users land in
  // the new content region.
  useEffect(() => {
    if (status === 'awaiting-confirmation') {
      panelHeadingRef.current?.focus()
    }
  }, [status])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setStatus('submitting')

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
        setStatus('error')
      })
      errorRef.current?.focus()
      return
    }

    // Email confirmation ON: Supabase returns a user but no session until the
    // user clicks the link in their inbox. Stash any invite token so the
    // post-confirm login can consume it, then show the confirm-email panel.
    if (!authData.session) {
      if (inviteToken) {
        try {
          await setPendingInvite(inviteToken)
        } catch (err) {
          console.warn('Failed to stash pending invitation', err)
        }
      }
      flushSync(() => {
        setConfirmEmail(email)
        setStatus('awaiting-confirmation')
      })
      return
    }

    // Safety-net: se email confirmation è OFF e il trigger ha funzionato,
    // il ruolo è già corretto. Se l'utente esisteva già con ruolo sbagliato
    // (es. primi tentativi pre-fix), correggi ora.
    await supabase.from('users').update({ role }).eq('id', authData.user.id)

    // Session is live → accept the invitation immediately so the client
    // lands directly in their new workspace.
    if (inviteToken && role === 'client') {
      try {
        await acceptInvitationByToken(inviteToken)
      } catch (err) {
        console.warn('Failed to auto-accept invitation after signup', err)
      }
    }

    router.push(role === 'client' ? '/client/calendar' : '/dashboard')
    router.refresh()
  }

  if (status === 'awaiting-confirmation') {
    return (
      <section
        aria-labelledby={confirmTitleId}
        className="flex flex-col gap-4 rounded-[12px] border border-[var(--border)] bg-[var(--surface-2)] p-5"
      >
        <div className="flex items-start gap-3">
          <span
            aria-hidden="true"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--accent-subtle)] text-[var(--accent)]"
          >
            <Mail className="h-5 w-5" />
          </span>
          <div className="flex flex-col gap-1.5">
            <h2
              id={confirmTitleId}
              ref={panelHeadingRef}
              tabIndex={-1}
              className="m-0 text-base font-semibold text-[var(--text-primary)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded-[4px]"
            >
              Controlla la tua email
            </h2>
            <p className="text-sm text-[var(--text-muted)]">
              Abbiamo inviato un link di conferma a{' '}
              <strong className="text-[var(--text-primary)]">{confirmEmail}</strong>.
              Clicca il link nel messaggio per attivare il tuo account.
            </p>
          </div>
        </div>
        <p className="text-xs text-[var(--text-muted)]">
          Non trovi l&apos;email? Controlla anche spam e promozioni.
        </p>
        <Link
          href="/login"
          className="self-start text-sm font-medium text-[var(--accent)] underline underline-offset-4 hover:text-[var(--accent-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded-[4px] px-1"
        >
          Torna al login
        </Link>
      </section>
    )
  }

  const inputClass = "rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)] transition-colors aria-invalid:border-red-400/60"

  const hasError = status === 'error'
  const loading = status === 'submitting'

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
          {inviteWorkspaceName && (
            <>
              {' '}di <strong>{inviteWorkspaceName}</strong>
            </>
          )}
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
          readOnly={lockEmail}
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="tu@esempio.com"
          aria-invalid={hasError}
          aria-describedby={hasError ? errorId : undefined}
          className={`${inputClass} ${lockEmail ? 'opacity-80 cursor-not-allowed' : ''}`}
        />
        {lockEmail && (
          <p className="text-[11px] text-[var(--text-muted)]">
            L&apos;email è fissata dall&apos;invito e non può essere cambiata.
          </p>
        )}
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
