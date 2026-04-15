// src/components/posts/PostEditor.tsx
'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createPost, updatePost } from '@/lib/posts/actions'
import PlatformTabs from './PlatformTabs'
import type { Platform, PostStatus, PostWithVersions } from '@/lib/types'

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
  initialPost?: PostWithVersions
}

export default function PostEditor({ workspaceId, initialPost }: Props) {
  const router = useRouter()

  const initPlatforms = initialPost
    ? (initialPost.post_versions.map((v) => v.platform) as Platform[])
    : []

  const initVersions = initialPost
    ? initialPost.post_versions.reduce(
        (acc, v) => ({
          ...acc,
          [v.platform]: {
            caption: v.caption,
            hashtags: v.hashtags.join(' '),
          },
        }),
        { ...INITIAL_VERSIONS }
      )
    : INITIAL_VERSIONS

  const [title, setTitle] = useState(initialPost?.title ?? '')
  const [status, setStatus] = useState<PostStatus>(initialPost?.status ?? 'draft')
  const [scheduledAt, setScheduledAt] = useState(
    initialPost?.scheduled_at
      ? new Date(initialPost.scheduled_at).toISOString().slice(0, 16)
      : ''
  )
  const [selectedPlatforms, setSelectedPlatforms] = useState<Platform[]>(initPlatforms)
  const [activePlatform, setActivePlatform] = useState<Platform | null>(initPlatforms[0] ?? null)
  const [versions, setVersions] = useState(initVersions)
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
      const versionPayload = selectedPlatforms.map((p) => ({
        platform: p,
        caption: versions[p].caption,
        hashtags: versions[p].hashtags
          .split(/[\s,]+/)
          .map((h) => h.trim())
          .filter(Boolean),
      }))

      if (initialPost) {
        await updatePost({
          postId: initialPost.id,
          title,
          status,
          scheduled_at: scheduledAt || null,
          versions: versionPayload,
        })
      } else {
        await createPost({
          title,
          status,
          scheduled_at: scheduledAt || null,
          workspace_id: workspaceId,
          versions: versionPayload,
        })
      }
      router.push('/calendar')
      router.refresh()
    } catch {
      setError('Errore durante il salvataggio. Riprova.')
      setLoading(false)
    }
  }

  const inputClass = "rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)] transition-colors"
  const labelClass = "text-xs font-medium uppercase tracking-wide text-[var(--text-muted)]"

  return (
    <form onSubmit={handleSubmit} className="flex max-w-2xl flex-col gap-6">
      {/* Titolo */}
      <div className="flex flex-col gap-1">
        <label htmlFor="title" className={labelClass}>
          Titolo
        </label>
        <input
          id="title"
          type="text"
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Titolo del post"
          className={inputClass}
        />
      </div>

      {/* Stato e data */}
      <div className="flex gap-4">
        <div className="flex flex-col gap-1">
          <label htmlFor="status" className={labelClass}>
            Stato
          </label>
          <select
            id="status"
            value={status}
            onChange={(e) => setStatus(e.target.value as PostStatus)}
            className={inputClass}
          >
            <option value="draft">Bozza</option>
            <option value="ready">Pronto</option>
          </select>
        </div>

        <div className="flex flex-1 flex-col gap-1">
          <label htmlFor="scheduled_at" className={labelClass}>
            Data pianificata
          </label>
          <input
            id="scheduled_at"
            type="datetime-local"
            value={scheduledAt}
            onChange={(e) => setScheduledAt(e.target.value)}
            className={inputClass}
          />
        </div>
      </div>

      {/* Selezione piattaforme */}
      <div className="flex flex-col gap-2">
        <span className={labelClass}>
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
                className={`rounded-[8px] px-3 py-1 text-sm capitalize transition-colors cursor-pointer ${
                  p === activePlatform
                    ? 'text-white'
                    : 'text-[var(--text-muted)] hover:bg-[var(--surface-2)]'
                }`}
                style={p === activePlatform ? { background: 'linear-gradient(135deg, #A855F7, #6D28D9)' } : {}}
              >
                {p}
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-1">
              <label className={labelClass}>
                Caption
              </label>
              <textarea
                value={versions[activePlatform].caption}
                onChange={(e) => updateCaption(e.target.value)}
                rows={4}
                placeholder={`Testo per ${activePlatform}...`}
                className={inputClass}
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className={labelClass}>
                Hashtag (separati da spazio o virgola)
              </label>
              <input
                type="text"
                value={versions[activePlatform].hashtags}
                onChange={(e) => updateHashtags(e.target.value)}
                placeholder="#marketing #social"
                className={inputClass}
              />
            </div>
          </div>
        </div>
      )}

      {error && (
        <p role="alert" className="text-sm text-red-400">
          {error}
        </p>
      )}

      <div className="flex gap-3">
        <button
          type="submit"
          disabled={loading}
          className="cursor-pointer rounded-[9999px] px-6 py-2 text-sm font-semibold text-white transition-all disabled:opacity-50"
          style={{
            background: 'linear-gradient(135deg, #A855F7, #6D28D9)',
            boxShadow: loading ? 'none' : '0 0 16px rgba(168,85,247,0.25)',
          }}
        >
          {loading ? 'Salvataggio...' : initialPost ? 'Aggiorna post' : 'Salva post'}
        </button>
        <a
          href="/calendar"
          className="cursor-pointer rounded-[9999px] border border-[var(--border)] px-6 py-2 text-sm font-medium text-[var(--text-muted)] transition-colors hover:border-[var(--border-hover)] hover:text-[var(--text-primary)]"
        >
          Annulla
        </a>
      </div>
    </form>
  )
}
