// src/components/posts/PostEditor.tsx
'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createPost } from '@/lib/posts/actions'
import PlatformTabs from './PlatformTabs'
import type { Platform, PostStatus } from '@/lib/types'

interface PlatformVersion {
  caption: string
  hashtags: string
}

const DEFAULT_VERSION: PlatformVersion = { caption: '', hashtags: '' }

const INITIAL_VERSIONS: Record<Platform, PlatformVersion> = {
  instagram: { ...DEFAULT_VERSION },
  linkedin: { ...DEFAULT_VERSION },
  facebook: { ...DEFAULT_VERSION },
  tiktok: { ...DEFAULT_VERSION },
  x: { ...DEFAULT_VERSION },
}

interface Props {
  workspaceId: string
}

export default function PostEditor({ workspaceId }: Props) {
  const router = useRouter()
  const [title, setTitle] = useState('')
  const [status, setStatus] = useState<PostStatus>('draft')
  const [scheduledAt, setScheduledAt] = useState('')
  const [selectedPlatforms, setSelectedPlatforms] = useState<Platform[]>([])
  const [activePlatform, setActivePlatform] = useState<Platform | null>(null)
  const [versions, setVersions] = useState(INITIAL_VERSIONS)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  function handleTogglePlatform(platform: Platform) {
    setSelectedPlatforms((prev) => {
      const next = prev.includes(platform)
        ? prev.filter((p) => p !== platform)
        : [...prev, platform]
      if (!activePlatform || !next.includes(activePlatform)) {
        setActivePlatform(next[0] ?? null)
      }
      return next
    })
    if (!activePlatform) setActivePlatform(platform)
  }

  function updateCaption(value: string) {
    if (!activePlatform) return
    setVersions((v) => ({
      ...v,
      [activePlatform]: { ...v[activePlatform], caption: value },
    }))
  }

  function updateHashtags(value: string) {
    if (!activePlatform) return
    setVersions((v) => ({
      ...v,
      [activePlatform]: { ...v[activePlatform], hashtags: value },
    }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (selectedPlatforms.length === 0) {
      setError('Seleziona almeno una piattaforma.')
      return
    }
    setLoading(true)
    setError(null)
    try {
      await createPost({
        title,
        status,
        scheduled_at: scheduledAt || null,
        workspace_id: workspaceId,
        versions: selectedPlatforms.map((p) => ({
          platform: p,
          caption: versions[p].caption,
          hashtags: versions[p].hashtags
            .split(/[\s,]+/)
            .map((h) => h.trim())
            .filter(Boolean),
        })),
      })
      router.push('/calendar')
      router.refresh()
    } catch {
      setError('Errore durante il salvataggio. Riprova.')
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex max-w-2xl flex-col gap-6">
      {/* Titolo */}
      <div className="flex flex-col gap-1">
        <label
          htmlFor="title"
          className="text-sm font-medium text-[var(--text-primary)]"
        >
          Titolo
        </label>
        <input
          id="title"
          type="text"
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Titolo del post"
          className="rounded-[8px] border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
        />
      </div>

      {/* Stato e data */}
      <div className="flex gap-4">
        <div className="flex flex-col gap-1">
          <label
            htmlFor="status"
            className="text-sm font-medium text-[var(--text-primary)]"
          >
            Stato
          </label>
          <select
            id="status"
            value={status}
            onChange={(e) => setStatus(e.target.value as PostStatus)}
            className="rounded-[8px] border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
          >
            <option value="draft">Bozza</option>
            <option value="ready">Pronto</option>
          </select>
        </div>

        <div className="flex flex-1 flex-col gap-1">
          <label
            htmlFor="scheduled_at"
            className="text-sm font-medium text-[var(--text-primary)]"
          >
            Data pianificata
          </label>
          <input
            id="scheduled_at"
            type="datetime-local"
            value={scheduledAt}
            onChange={(e) => setScheduledAt(e.target.value)}
            className="rounded-[8px] border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
          />
        </div>
      </div>

      {/* Selezione piattaforme */}
      <div className="flex flex-col gap-2">
        <span className="text-sm font-medium text-[var(--text-primary)]">
          Piattaforme
        </span>
        <PlatformTabs selected={selectedPlatforms} onToggle={handleTogglePlatform} />
      </div>

      {/* Editor per piattaforma attiva */}
      {selectedPlatforms.length > 0 && activePlatform && (
        <div className="rounded-[8px] border border-[var(--border)] bg-[var(--surface)] p-4">
          {/* Tab switch */}
          <div className="mb-4 flex gap-1 border-b border-[var(--border)] pb-2">
            {selectedPlatforms.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setActivePlatform(p)}
                className={`rounded-[8px] px-3 py-1 text-sm capitalize transition-colors ${
                  p === activePlatform
                    ? 'bg-[var(--accent)] text-white'
                    : 'text-[var(--text-muted)] hover:bg-[var(--background)]'
                }`}
              >
                {p}
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-[var(--text-muted)] uppercase">
                Caption
              </label>
              <textarea
                value={versions[activePlatform].caption}
                onChange={(e) => updateCaption(e.target.value)}
                rows={4}
                placeholder={`Testo per ${activePlatform}...`}
                className="rounded-[8px] border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-[var(--text-muted)] uppercase">
                Hashtag (separati da spazio o virgola)
              </label>
              <input
                type="text"
                value={versions[activePlatform].hashtags}
                onChange={(e) => updateHashtags(e.target.value)}
                placeholder="#marketing #social"
                className="rounded-[8px] border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
              />
            </div>
          </div>
        </div>
      )}

      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}

      <div className="flex gap-3">
        <button
          type="submit"
          disabled={loading}
          className="rounded-[9999px] bg-[var(--accent)] px-6 py-2 text-sm font-medium text-white transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-50"
        >
          {loading ? 'Salvataggio...' : 'Salva post'}
        </button>
        <a
          href="/calendar"
          className="rounded-[9999px] border border-[var(--border)] px-6 py-2 text-sm font-medium text-[var(--text-muted)] transition-colors hover:bg-[var(--surface)]"
        >
          Annulla
        </a>
      </div>
    </form>
  )
}
