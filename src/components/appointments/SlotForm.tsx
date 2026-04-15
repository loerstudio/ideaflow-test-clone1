'use client'

import { useState } from 'react'
import { proposeSlot } from '@/lib/appointments/actions'

interface Props {
  workspaceId: string
}

export default function SlotForm({ workspaceId }: Props) {
  const [datetime, setDatetime] = useState('')
  const [duration, setDuration] = useState(60)
  const [location, setLocation] = useState('')
  const [notes, setNotes] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const inputClass =
    'rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)] transition-colors'
  const labelClass = 'text-xs font-medium uppercase tracking-wide text-[var(--text-muted)]'

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!datetime) return
    setLoading(true)
    setError(null)
    try {
      await proposeSlot({
        workspaceId,
        datetime,
        durationMinutes: duration,
        location: location || null,
        notes: notes || null,
      })
      setDatetime('')
      setDuration(60)
      setLocation('')
      setNotes('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Errore durante la proposta')
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <label htmlFor="slot-datetime" className={labelClass}>
          Data e ora
        </label>
        <input
          id="slot-datetime"
          type="datetime-local"
          required
          value={datetime}
          onChange={(e) => setDatetime(e.target.value)}
          className={inputClass}
        />
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="slot-duration" className={labelClass}>
          Durata (minuti)
        </label>
        <select
          id="slot-duration"
          value={duration}
          onChange={(e) => setDuration(Number(e.target.value))}
          className={inputClass}
        >
          {[30, 60, 90, 120, 180].map((d) => (
            <option key={d} value={d}>
              {d} min
            </option>
          ))}
        </select>
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="slot-location" className={labelClass}>
          Luogo (opzionale)
        </label>
        <input
          id="slot-location"
          type="text"
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          placeholder="Via Roma 1, Milano"
          className={inputClass}
        />
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="slot-notes" className={labelClass}>
          Note (opzionale)
        </label>
        <textarea
          id="slot-notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Porta il tuo cellulare carico..."
          rows={2}
          className={inputClass}
        />
      </div>

      {error && (
        <p role="alert" className="text-sm text-red-400">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={loading || !datetime}
        className="cursor-pointer self-start rounded-[9999px] px-6 py-2 text-sm font-semibold text-white transition-all disabled:opacity-50"
        style={{ background: 'linear-gradient(135deg, var(--accent), var(--accent-dark))' }}
      >
        {loading ? 'Invio...' : 'Proponi data'}
      </button>
    </form>
  )
}
