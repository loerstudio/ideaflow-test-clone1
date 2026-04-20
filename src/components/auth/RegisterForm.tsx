'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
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
      setError(authError?.message ?? 'Errore durante la registrazione.')
      setLoading(false)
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

  const inputClass = "rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)] transition-colors"

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      {!lockRole && (
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-medium uppercase tracking-wide text-[var(--text-muted)]">
            Registrati come
          </label>
          <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Ruolo">
            {(['freelancer', 'client'] as const).map((r) => {
              const selected = role === r
              return (
                <button
                  key={r}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setRole(r)}
                  className={[
                    'cursor-pointer rounded-[8px] border px-3 py-2 text-sm transition-all',
                    selected
                      ? 'border-[var(--accent)] bg-[var(--accent-subtle)] text-[var(--accent)]'
                      : 'border-[var(--border)] bg-[var(--surface-2)] text-[var(--text-muted)] hover:text-[var(--text-primary)]',
                  ].join(' ')}
                >
                  {r === 'freelancer' ? 'Social media manager' : 'Cliente'}
                </button>
              )
            })}
          </div>
        </div>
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
        <input id="name" type="text" required value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Mario Rossi" className={inputClass} />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="email" className="text-xs font-medium uppercase tracking-wide text-[var(--text-muted)]">
          Email
        </label>
        <input id="email" type="email" required value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="tu@esempio.com" className={inputClass} />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="password" className="text-xs font-medium uppercase tracking-wide text-[var(--text-muted)]">
          Password
        </label>
        <input id="password" type="password" required minLength={8} value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Minimo 8 caratteri" className={inputClass} />
      </div>

      {error && (
        <p role="alert" className="text-sm text-red-400">{error}</p>
      )}

      <button
        type="submit"
        disabled={loading}
        className="mt-1 cursor-pointer rounded-[9999px] py-2.5 text-sm font-semibold text-white transition-all disabled:opacity-50"
        style={{
          background: 'linear-gradient(135deg, #A855F7, #6D28D9)',
          boxShadow: loading ? 'none' : '0 0 16px rgba(168,85,247,0.3)',
        }}
      >
        {loading ? 'Registrazione...' : 'Crea account'}
      </button>
    </form>
  )
}
