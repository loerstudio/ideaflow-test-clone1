'use client'

import { useEffect, useState } from 'react'
import { ImageOff, Play } from 'lucide-react'
import type { MediaAsset } from '@/lib/types'

interface Props {
  asset: MediaAsset
  /** Mostra X per rimuovere. Click chiama onRemove. */
  onRemove?: () => void
  /** Square thumbnail size (px). Default 96. */
  size?: number
}

/**
 * Render thumbnail di un MediaAsset usando signed URL.
 * Fetch lazy on mount, cache per istanza.
 */
export default function MediaThumbnail({ asset, onRemove, size = 96 }: Props) {
  const [url, setUrl] = useState<string | null>(null)
  const [errored, setErrored] = useState(false)
  const path = asset.thumbnail_path ?? asset.storage_path

  useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        const res = await fetch(`/api/media/signed-url?path=${encodeURIComponent(path)}`)
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        const json = (await res.json()) as { url?: string; error?: string }
        if (!cancelled && json.url) setUrl(json.url)
        else if (!cancelled) setErrored(true)
      } catch {
        if (!cancelled) setErrored(true)
      }
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [path])

  return (
    <div
      className="group relative shrink-0 overflow-hidden rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)]"
      style={{ width: size, height: size }}
    >
      {url && !errored ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={url}
          alt={asset.kind}
          className="h-full w-full object-cover"
          onError={() => setErrored(true)}
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center text-[var(--text-muted)]">
          {errored ? <ImageOff size={20} /> : <span className="text-[10px]">…</span>}
        </div>
      )}

      {asset.kind === 'video' && (
        <span
          className="absolute bottom-1 right-1 rounded-[4px] bg-black/70 px-1.5 py-0.5 text-[9px] font-mono text-white"
          aria-label="Video"
        >
          <Play size={10} className="inline" />
          {asset.duration_seconds ? ` ${asset.duration_seconds.toFixed(0)}s` : ''}
        </span>
      )}

      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          aria-label="Rimuovi media"
          className="absolute -right-1 -top-1 flex h-5 w-5 cursor-pointer items-center justify-center rounded-full bg-red-500 text-white opacity-0 shadow-md transition-opacity group-hover:opacity-100"
        >
          ×
        </button>
      )}
    </div>
  )
}
