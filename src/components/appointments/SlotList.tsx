'use client'

import { useState } from 'react'
import { confirmSlot, cancelSlot } from '@/lib/appointments/actions'
import type { AppointmentSlot, SlotStatus } from '@/lib/types'

interface Props {
  slots: AppointmentSlot[]
  currentUserId: string
  isFreelancer: boolean
}

const STATUS_LABEL: Record<SlotStatus, string> = {
  proposed: 'Proposto',
  confirmed: 'Confermato',
  cancelled: 'Cancellato',
}

const STATUS_STYLE: Record<SlotStatus, string> = {
  proposed: 'bg-yellow-500/20 text-yellow-400',
  confirmed: 'bg-green-500/20 text-green-400',
  cancelled: 'bg-red-500/20 text-red-400',
}

function formatDatetime(dt: string): string {
  return new Date(dt).toLocaleString('it-IT', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export default function SlotList({ slots, currentUserId, isFreelancer }: Props) {
  const [loadingId, setLoadingId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function handleConfirm(id: string) {
    setLoadingId(id)
    setError(null)
    try {
      await confirmSlot(id)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Errore nella conferma')
    } finally {
      setLoadingId(null)
    }
  }

  async function handleCancel(id: string) {
    setLoadingId(id)
    setError(null)
    try {
      await cancelSlot(id)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Errore nella cancellazione')
    } finally {
      setLoadingId(null)
    }
  }

  if (slots.length === 0) {
    return (
      <p className="py-4 text-sm text-[var(--text-muted)]">
        Nessun appuntamento. Proponi una data con il form qui sopra.
      </p>
    )
  }

  return (
    <>
      {error && (
        <p role="alert" className="mb-3 text-sm text-red-400">
          {error}
        </p>
      )}
      <ul className="flex flex-col gap-3">
      {slots.map((slot) => {
        const isOwn = slot.proposed_by_id === currentUserId
        const isConfirmed = slot.status === 'confirmed'
        const canConfirm = slot.status === 'proposed' && !isOwn
        const canCancel =
          slot.status !== 'cancelled' &&
          (isFreelancer || (isOwn && slot.status === 'proposed'))

        return (
          <li
            key={slot.id}
            className="flex flex-col gap-2 rounded-[12px] border p-4 transition-all"
            style={{
              borderColor: isConfirmed ? 'var(--accent)' : 'var(--border)',
              background: isConfirmed ? 'var(--accent-subtle)' : 'var(--surface)',
              boxShadow: isConfirmed ? '0 0 0 1px var(--accent-glow)' : 'none',
            }}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-sm font-semibold text-[var(--text-primary)]">
                  {formatDatetime(slot.datetime)}
                </p>
                <p className="text-xs text-[var(--text-muted)]">
                  {slot.duration_minutes} min
                  {slot.location && ` · ${slot.location}`}
                </p>
              </div>
              <span
                className={`shrink-0 rounded-[9999px] px-2 py-0.5 text-[10px] font-semibold ${STATUS_STYLE[slot.status]}`}
              >
                {STATUS_LABEL[slot.status]}
              </span>
            </div>

            {slot.notes && (
              <p className="text-xs text-[var(--text-muted)]">{slot.notes}</p>
            )}

            <p className="text-[10px] text-[var(--text-muted)]">
              {isOwn ? 'Proposto da te' : "Proposto dall'altro"}
            </p>

            {(canConfirm || canCancel) && (
              <div className="flex gap-2 border-t border-[var(--border)] pt-2">
                {canConfirm && (
                  <button
                    onClick={() => handleConfirm(slot.id)}
                    disabled={loadingId === slot.id}
                    className="cursor-pointer rounded-[9999px] bg-green-600 px-4 py-1.5 text-xs font-semibold text-white transition-all disabled:opacity-50 hover:bg-green-500"
                  >
                    Conferma
                  </button>
                )}
                {canCancel && (
                  <button
                    onClick={() => handleCancel(slot.id)}
                    disabled={loadingId === slot.id}
                    className="cursor-pointer rounded-[9999px] border border-[var(--border)] px-4 py-1.5 text-xs font-medium text-[var(--text-muted)] transition-all disabled:opacity-50 hover:border-red-500 hover:text-red-400"
                  >
                    Cancella
                  </button>
                )}
              </div>
            )}
          </li>
        )
      })}
      </ul>
    </>
  )
}
