// src/components/ideas/IdeaForm.tsx
'use client'

import { useState } from 'react'
import { submitIdea } from '@/lib/ideas/actions'
import type { Platform } from '@/lib/types'

const PLATFORMS: Platform[] = ['instagram', 'linkedin', 'facebook', 'tiktok', 'x']

interface Props {
  workspaceId: string
}

export default function IdeaForm({ workspaceId }: Props) {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [platform, setPlatform] = useState<Platform | ''>('')
  const [deadline, setDeadline] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const inputClass =
    'rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)] transition-colors'
  const labelClass = 'text-xs font-medium uppercase tracking-wide text-[var(--text-muted)]'

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError(null)
    try {
      await submitIdea({
        workspaceId,
        title,
        description,
        platform: platform || null,
        deadline: deadline || null,
      })
      setTitle('')
      setDescription('')
      setPlatform('')
      setDeadline('')
    } catch (err) {
      setError(err instanceof Error ? err.message : "Errore durante l'invio")
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <label htmlFor="idea-title" className={labelClass}>Titolo</label>
        <input
          id="idea-title"
          type="text"
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Titolo dell'idea"
          className={inputClass}
        />
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="idea-description" className={labelClass}>Descrizione</label>
        <textarea
          id="idea-description"
          required
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Descrizione dell'idea"
          rows={3}
          className={inputClass}
        />
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="idea-deadline" className={labelClass}>
          Scadenza <span className="normal-case text-[10px] text-[var(--text-muted)]/70">(opzionale)</span>
        </label>
        <input
          id="idea-deadline"
          type="date"
          value={deadline}
          onChange={(e) => setDeadline(e.target.value)}
          aria-describedby="idea-deadline-help"
          className={inputClass}
        />
        <span id="idea-deadline-help" className="text-[11px] text-[var(--text-muted)]">
          Se indicata, l&apos;idea apparirà sul calendario in quella data.
        </span>
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="idea-platform" className={labelClass}>Piattaforma (opzionale)</label>
        <select
          id="idea-platform"
          value={platform}
          onChange={(e) => setPlatform(e.target.value as Platform | '')}
          className={inputClass}
        >
          <option value="">Nessuna preferenza</option>
          {PLATFORMS.map((p) => (
            <option key={p} value={p} className="capitalize">{p}</option>
          ))}
        </select>
      </div>

      {error && (
        <p role="alert" className="text-sm text-red-400">{error}</p>
      )}

      <button
        type="submit"
        disabled={loading}
        className="cursor-pointer self-start rounded-[9999px] px-6 py-2 text-sm font-semibold text-white transition-all disabled:opacity-50"
        style={{ background: 'linear-gradient(135deg, var(--accent), var(--accent-dark))' }}
      >
        {loading ? 'Invio...' : 'Proponi idea'}
      </button>
    </form>
  )
}
