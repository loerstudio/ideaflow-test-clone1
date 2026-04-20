'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { CheckCircle } from 'lucide-react'
import { assignClient } from '@/lib/workspace/actions'

interface Props {
  workspaceId: string
}

type Feedback =
  | { kind: 'idle' }
  | { kind: 'success'; email: string }
  | { kind: 'error'; message: string }

export default function AssignClientForm({ workspaceId }: Props) {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [feedback, setFeedback] = useState<Feedback>({ kind: 'idle' })

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setFeedback({ kind: 'idle' })
    const submittedEmail = email
    try {
      await assignClient(workspaceId, submittedEmail)
      setEmail('')
      setFeedback({ kind: 'success', email: submittedEmail })
      router.refresh() // forza re-fetch della pagina /clients
    } catch (err) {
      setFeedback({
        kind: 'error',
        message: err instanceof Error ? err.message : "Errore durante l'associazione",
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <label
          htmlFor="assign-client-email"
          className="text-xs font-medium uppercase tracking-wide text-[var(--text-muted)]"
        >
          Email cliente
        </label>
        <input
          id="assign-client-email"
          type="email"
          required
          value={email}
          onChange={(e) => {
            setEmail(e.target.value)
            if (feedback.kind !== 'idle') setFeedback({ kind: 'idle' })
          }}
          placeholder="email@cliente.com"
          className="rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)] transition-colors"
        />
      </div>

      {feedback.kind === 'error' && (
        <p role="alert" className="text-sm text-red-400">
          {feedback.message}
        </p>
      )}

      {feedback.kind === 'success' && (
        <p role="status" className="flex items-center gap-1.5 text-sm text-emerald-400">
          <CheckCircle size={14} />
          Cliente <span className="font-mono text-xs">{feedback.email}</span> associato.
        </p>
      )}

      <button
        type="submit"
        disabled={loading}
        className="cursor-pointer self-start rounded-[9999px] px-4 py-2 text-sm font-semibold text-white transition-all disabled:opacity-50"
        style={{ background: 'linear-gradient(135deg, var(--accent), var(--accent-dark))' }}
      >
        {loading ? 'Associazione...' : 'Associa cliente'}
      </button>
    </form>
  )
}
