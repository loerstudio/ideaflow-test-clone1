'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Trash2 } from 'lucide-react'
import { reviewIdea, deleteIdea } from '@/lib/ideas/actions'
import type { VideoIdea, IdeaStatus } from '@/lib/types'

interface Props {
  idea: VideoIdea
  /**
   * Ruolo del viewer. Se 'freelancer', mostra azioni review + delete.
   * Se 'client', mostra solo delete se idea è propria (controlla anche canDelete).
   * Default: 'freelancer' per retrocompat.
   */
  viewerRole?: 'freelancer' | 'client'
  /** True se il viewer può cancellare (proprietario o freelancer del workspace). */
  canDelete?: boolean
}

const STATUS_LABEL: Record<IdeaStatus, string> = {
  pending: 'In attesa',
  approved: 'Approvata',
  rejected: 'Rifiutata',
}

const STATUS_STYLE: Record<IdeaStatus, string> = {
  pending: 'bg-yellow-500/20 text-yellow-400',
  approved: 'bg-green-500/20 text-green-400',
  rejected: 'bg-red-500/20 text-red-400',
}

export default function IdeaCard({ idea, viewerRole = 'freelancer', canDelete = false }: Props) {
  const router = useRouter()
  const [note, setNote] = useState('')
  const [loading, setLoading] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()

  async function handleReview(status: 'approved' | 'rejected') {
    setLoading(true)
    try {
      await reviewIdea({ ideaId: idea.id, status, freelancerNote: note || null })
    } finally {
      setLoading(false)
    }
  }

  function handleDelete() {
    setDeleteError(null)
    startTransition(async () => {
      try {
        await deleteIdea(idea.id)
        router.refresh()
      } catch (err) {
        setDeleteError(err instanceof Error ? err.message : 'Errore cancellazione')
        setConfirming(false)
      }
    })
  }

  return (
    <div className="flex flex-col gap-3 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-4">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-semibold text-[var(--text-primary)]">{idea.title}</h3>
          {idea.platform && (
            <span className="text-xs capitalize text-[var(--text-muted)]">{idea.platform}</span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <span className={`shrink-0 rounded-[9999px] px-2 py-0.5 text-[10px] font-semibold ${STATUS_STYLE[idea.status]}`}>
            {STATUS_LABEL[idea.status]}
          </span>
          {canDelete && !confirming && (
            <button
              type="button"
              onClick={() => setConfirming(true)}
              aria-label={`Cancella ${idea.title}`}
              className="cursor-pointer rounded-[8px] p-1 text-[var(--text-muted)] transition-colors hover:bg-red-500/10 hover:text-red-400"
            >
              <Trash2 size={13} />
            </button>
          )}
        </div>
      </div>

      <p className="text-xs text-[var(--text-muted)]">{idea.description}</p>

      {idea.freelancer_note && (
        <p className="rounded-[8px] bg-[var(--surface-2)] px-3 py-2 text-xs text-[var(--text-muted)]">
          Nota: {idea.freelancer_note}
        </p>
      )}

      {/* Conferma cancellazione */}
      {confirming && (
        <div className="flex flex-col gap-2 rounded-[8px] border border-red-500/30 bg-red-500/5 p-3">
          <p className="text-xs text-red-300">Cancellare questa idea? Azione irreversibile.</p>
          {deleteError && <p className="text-xs text-red-400">{deleteError}</p>}
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleDelete}
              disabled={pending}
              className="cursor-pointer rounded-[9999px] bg-red-600 px-3 py-1 text-xs font-semibold text-white transition-all hover:bg-red-500 disabled:opacity-50"
            >
              {pending ? 'Cancellazione…' : 'Sì, cancella'}
            </button>
            <button
              type="button"
              onClick={() => { setConfirming(false); setDeleteError(null) }}
              disabled={pending}
              className="cursor-pointer rounded-[9999px] border border-[var(--border)] px-3 py-1 text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            >
              Annulla
            </button>
          </div>
        </div>
      )}

      {/* Review actions — solo freelancer su idee pending */}
      {viewerRole === 'freelancer' && idea.status === 'pending' && !confirming && (
        <div className="flex flex-col gap-2 border-t border-[var(--border)] pt-3">
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Nota opzionale per il cliente..."
            aria-label="Nota per il cliente"
            className="rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] px-3 py-1.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-1 focus:ring-[var(--accent)] transition-colors"
          />
          <div className="flex gap-2">
            <button
              onClick={() => handleReview('approved')}
              disabled={loading}
              className="cursor-pointer rounded-[9999px] bg-green-600 px-4 py-1.5 text-xs font-semibold text-white transition-all disabled:opacity-50 hover:bg-green-500"
            >
              Approva
            </button>
            <button
              onClick={() => handleReview('rejected')}
              disabled={loading}
              className="cursor-pointer rounded-[9999px] bg-red-600 px-4 py-1.5 text-xs font-semibold text-white transition-all disabled:opacity-50 hover:bg-red-500"
            >
              Rifiuta
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
