// src/components/posts/PostEditor.tsx
'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Image as ImageIcon } from 'lucide-react'
import { createPost, updatePost } from '@/lib/posts/actions'
import PlatformTabs from './PlatformTabs'
import MediaUploader from '@/components/media/MediaUploader'
import MediaThumbnail from '@/components/media/MediaThumbnail'
import type { MediaAsset, Platform, PostStatus, PostWithMedia, PostWithVersions } from '@/lib/types'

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
  /** Se passato, il form lavora in modalità edit. Accetta sia PostWithVersions che PostWithMedia. */
  initialPost?: PostWithVersions | PostWithMedia
}

/**
 * Estrae i media iniziali (deduplicati) dal post in edit.
 * Funziona sia con PostWithMedia (versioni con .media) che PostWithVersions (no media).
 */
function extractInitialMedia(post: PostWithVersions | PostWithMedia | undefined): MediaAsset[] {
  if (!post) return []
  type MaybeWithMedia = { post_versions: Array<{ media?: MediaAsset[] }> }
  const cast = post as unknown as MaybeWithMedia
  const seen = new Set<string>()
  const out: MediaAsset[] = []
  for (const v of cast.post_versions) {
    for (const m of v.media ?? []) {
      if (!seen.has(m.id)) {
        seen.add(m.id)
        out.push(m)
      }
    }
  }
  return out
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
        { ...INITIAL_VERSIONS },
      )
    : INITIAL_VERSIONS

  const [title, setTitle] = useState(initialPost?.title ?? '')
  const [status, setStatus] = useState<PostStatus>(initialPost?.status ?? 'draft')
  const [scheduledAt, setScheduledAt] = useState(
    initialPost?.scheduled_at
      ? new Date(initialPost.scheduled_at).toISOString().slice(0, 16)
      : '',
  )
  const [selectedPlatforms, setSelectedPlatforms] = useState<Platform[]>(initPlatforms)
  const [activePlatform, setActivePlatform] = useState<Platform | null>(initPlatforms[0] ?? null)
  const [versions, setVersions] = useState(initVersions)
  const [media, setMedia] = useState<MediaAsset[]>(extractInitialMedia(initialPost))
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [warnings, setWarnings] = useState<string[]>([])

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

  function addMedia(asset: MediaAsset, uploadWarnings: string[]) {
    setMedia((curr) => (curr.find((m) => m.id === asset.id) ? curr : [...curr, asset]))
    if (uploadWarnings.length > 0) setWarnings(uploadWarnings)
  }

  function removeMedia(id: string) {
    setMedia((curr) => curr.filter((m) => m.id !== id))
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

      const mediaIds = media.map((m) => m.id)

      if (initialPost) {
        await updatePost({
          postId: initialPost.id,
          title,
          status,
          scheduled_at: scheduledAt || null,
          versions: versionPayload,
          media_ids: mediaIds,
        })
      } else {
        await createPost({
          title,
          status,
          scheduled_at: scheduledAt || null,
          workspace_id: workspaceId,
          versions: versionPayload,
          media_ids: mediaIds,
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
            <option value="submitted">In review</option>
            <option value="approved">Approvato</option>
            <option value="scheduled">Programmato</option>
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

      {/* Media — sempre visibile, drop zone + thumbnails */}
      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <ImageIcon size={14} className="text-[var(--accent)]" />
          <span className={labelClass}>
            Media {media.length > 0 && <span className="ml-1 text-[var(--accent)]">· {media.length}</span>}
          </span>
        </div>

        {media.length > 0 && (
          <div className="flex flex-wrap gap-2 rounded-[12px] border border-[var(--border)] bg-[var(--surface-2)]/40 p-3">
            {media.map((m) => (
              <MediaThumbnail key={m.id} asset={m} onRemove={() => removeMedia(m.id)} size={96} />
            ))}
          </div>
        )}

        <MediaUploader
          workspaceId={workspaceId}
          onUploaded={(asset, w) => addMedia(asset, w)}
          onError={(msg) => setWarnings((w) => [...w, msg])}
        />

        {warnings.length > 0 && (
          <ul className="rounded-[8px] border border-amber-500/30 bg-amber-500/5 p-2 text-xs text-amber-300">
            {warnings.map((w, i) => (
              <li key={i}>{w}</li>
            ))}
          </ul>
        )}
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
