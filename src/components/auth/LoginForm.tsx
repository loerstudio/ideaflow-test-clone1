'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import type { Role } from '@/lib/types'

export default function LoginForm() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setLoading(true)

    const supabase = createClient()
    const { error: authError } = await supabase.auth.signInWithPassword({ email, password })

    if (authError) {
      setError('Email o password non corretti.')
      setLoading(false)
      return
    }

    const { data: { user } } = await supabase.auth.getUser()
    if (user) {
      const { data } = await supabase.from('users').select('role').eq('id', user.id).single()
      const role = data?.role as Role
      router.push(role === 'client' ? '/client/calendar' : '/dashboard')
      router.refresh()
    }
  }

  const inputClass = "rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)] transition-colors"

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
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
        <input id="password" type="password" required value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="••••••••" className={inputClass} />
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
        {loading ? 'Accesso...' : 'Accedi'}
      </button>
    </form>
  )
}
