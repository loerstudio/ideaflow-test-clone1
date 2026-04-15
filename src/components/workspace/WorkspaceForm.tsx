'use client'

import { useState } from 'react'
import { createWorkspace } from '@/lib/workspace/actions'

export default function WorkspaceForm() {
  const [name, setName] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim()) return
    setLoading(true)
    setError(null)
    try {
      await createWorkspace(name.trim())
      setName('')
    } catch {
      setError('Errore nella creazione. Riprova.')
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3">
      <div className="flex gap-3">
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Nome cliente (es. Ristorante Bianchi)"
          required
          className="flex-1 rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)] transition-colors"
        />
        <button
          type="submit"
          disabled={loading || !name.trim()}
          className="cursor-pointer rounded-[9999px] px-4 py-2 text-sm font-semibold text-white transition-all disabled:opacity-50"
          style={{
            background: 'linear-gradient(135deg, #A855F7, #6D28D9)',
            boxShadow: (loading || !name.trim()) ? 'none' : '0 0 12px rgba(168,85,247,0.25)',
          }}
        >
          {loading ? 'Creazione...' : 'Crea'}
        </button>
      </div>
      {error && (
        <p role="alert" className="text-sm text-red-400">{error}</p>
      )}
    </form>
  )
}
