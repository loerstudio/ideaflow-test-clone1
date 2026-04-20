'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { UserPlus, Check, AlertCircle } from 'lucide-react'
import { addClientToWorkspace } from '@/lib/workspace/actions'
import type { AvailableClient } from '@/lib/workspace/queries'

interface Props {
  workspaceId: string
  clients: AvailableClient[]
}

export default function ClientPicker({ workspaceId, clients }: Props) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [clickedId, setClickedId] = useState<string | null>(null)
  const [justAddedId, setJustAddedId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  function onAdd(clientId: string) {
    setError(null)
    setClickedId(clientId)
    startTransition(async () => {
      try {
        await addClientToWorkspace(workspaceId, clientId)
        setJustAddedId(clientId)
        router.refresh()
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Errore durante l\'aggiunta')
      } finally {
        setClickedId(null)
      }
    })
  }

  if (clients.length === 0) {
    return (
      <p className="text-xs text-[var(--text-muted)]">
        Nessun cliente disponibile da aggiungere. I client già associati non vengono mostrati.
      </p>
    )
  }

  return (
    <div className="flex flex-col gap-2">
      {error && (
        <div role="alert" className="flex items-start gap-2 rounded-[8px] border border-red-500/30 bg-red-500/10 p-2 text-sm text-red-400">
          <AlertCircle size={14} className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <ul className="flex flex-col gap-1">
        {clients.map((c) => {
          const loading = pending && clickedId === c.id
          const added = justAddedId === c.id
          return (
            <li
              key={c.id}
              className="flex items-center justify-between gap-3 rounded-[8px] bg-[var(--surface-2)] px-3 py-2 transition-colors"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs text-[var(--text-primary)]">{c.email}</p>
                <p className="text-[10px] text-[var(--text-muted)]">
                  registrato {new Date(c.created_at).toLocaleDateString('it-IT')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onAdd(c.id)}
                disabled={loading || added}
                className={[
                  'flex shrink-0 cursor-pointer items-center gap-1.5 rounded-[9999px] px-3 py-1 text-[11px] font-medium transition-all disabled:cursor-not-allowed',
                  added
                    ? 'bg-emerald-500/15 text-emerald-400'
                    : 'border border-[var(--border)] text-[var(--text-muted)] hover:border-[var(--accent)] hover:text-[var(--accent)]',
                ].join(' ')}
                aria-label={added ? `${c.email} aggiunto` : `Aggiungi ${c.email}`}
              >
                {added ? (
                  <>
                    <Check size={12} />
                    Aggiunto
                  </>
                ) : loading ? (
                  <>…</>
                ) : (
                  <>
                    <UserPlus size={12} />
                    Aggiungi
                  </>
                )}
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
