'use client'

import { useCallback, useRef, useState } from 'react'
import { Upload, X, AlertCircle, Loader2 } from 'lucide-react'
import { detectKind, validateMime, validateSize, MediaValidationError } from '@/lib/media/validators'
import type { MediaAsset } from '@/lib/types'

interface Props {
  workspaceId: string
  /** Chiamata su upload riuscito. */
  onUploaded: (asset: MediaAsset, warnings: string[]) => void
  /** Optional: chiamata su errore (in aggiunta al display interno). */
  onError?: (message: string) => void
}

type State =
  | { kind: 'idle' }
  | { kind: 'uploading'; fileName: string }
  | { kind: 'error'; message: string }

export default function MediaUploader({ workspaceId, onUploaded, onError }: Props) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [state, setState] = useState<State>({ kind: 'idle' })
  const [dragActive, setDragActive] = useState(false)

  const handleFile = useCallback(
    async (file: File) => {
      // client-side validation (fast feedback prima del POST)
      try {
        validateMime(file.type)
        const kind = detectKind(file.type)
        validateSize(file.size, kind)
      } catch (err) {
        const msg = err instanceof MediaValidationError ? err.message : 'File non valido'
        setState({ kind: 'error', message: msg })
        onError?.(msg)
        return
      }

      setState({ kind: 'uploading', fileName: file.name })

      const fd = new FormData()
      fd.append('file', file)
      fd.append('workspace_id', workspaceId)

      try {
        const res = await fetch('/api/media/upload', { method: 'POST', body: fd })
        const json = (await res.json()) as
          | { asset: MediaAsset; warnings: string[] }
          | { error: string; detail?: string; code?: string; step?: string }

        if (!res.ok || !('asset' in json)) {
          const base = 'error' in json ? json.error : `HTTP ${res.status}`
          const detail = 'detail' in json && json.detail ? ` — ${json.detail}` : ''
          const step = 'step' in json && json.step ? ` [${json.step}]` : ''
          const msg = `${base}${step}${detail}`
          setState({ kind: 'error', message: msg })
          onError?.(msg)
          return
        }

        setState({ kind: 'idle' })
        onUploaded(json.asset, json.warnings ?? [])
      } catch (err) {
        const msg = (err as Error).message ?? 'Upload fallito'
        setState({ kind: 'error', message: msg })
        onError?.(msg)
      }
    },
    [workspaceId, onUploaded, onError],
  )

  const onChangeInput = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const f = e.target.files?.[0]
      if (f) void handleFile(f)
      e.target.value = '' // reset così il prossimo onChange parte anche con lo stesso file
    },
    [handleFile],
  )

  const onDrop = useCallback(
    (e: React.DragEvent<HTMLLabelElement>) => {
      e.preventDefault()
      setDragActive(false)
      const f = e.dataTransfer.files?.[0]
      if (f) void handleFile(f)
    },
    [handleFile],
  )

  const onDragOver = useCallback((e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault()
    setDragActive(true)
  }, [])

  const onDragLeave = useCallback(() => setDragActive(false), [])

  const isUploading = state.kind === 'uploading'

  return (
    <div className="flex flex-col gap-2">
      <label
        onDrop={onDrop}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        className={[
          'flex cursor-pointer flex-col items-center justify-center gap-2 rounded-[12px]',
          'border border-dashed p-8 text-sm transition-all',
          dragActive
            ? 'border-[var(--accent)] bg-[var(--accent-subtle)]'
            : 'border-[var(--border)] bg-[var(--surface)] hover:border-[var(--border-hover)]',
          isUploading ? 'pointer-events-none opacity-60' : '',
        ].join(' ')}
        aria-busy={isUploading}
      >
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/quicktime,video/webm"
          className="hidden"
          onChange={onChangeInput}
          disabled={isUploading}
        />
        {isUploading ? (
          <>
            <Loader2 size={20} className="animate-spin text-[var(--accent)]" />
            <p className="text-[var(--text-muted)]">
              Upload in corso: <span className="text-[var(--text-primary)]">{state.fileName}</span>
            </p>
            <p className="text-xs text-[var(--text-muted)]">
              Elaborazione (strip metadata, eventuale compressione, thumbnail)…
            </p>
          </>
        ) : (
          <>
            <Upload size={20} className="text-[var(--text-muted)]" />
            <p className="text-[var(--text-primary)]">Trascina o clicca per caricare</p>
            <p className="text-xs text-[var(--text-muted)]">
              Immagini ≤ 30 MB · Video ≤ 200 MB · Reels ≤ 90s
            </p>
            <p className="text-[10px] text-[var(--text-muted)]">
              Video automaticamente compressi (target ≤ 45 MB)
            </p>
          </>
        )}
      </label>

      {state.kind === 'error' && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-[8px] border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-400"
        >
          <AlertCircle size={16} className="mt-0.5 shrink-0" />
          <span className="flex-1">{state.message}</span>
          <button
            type="button"
            onClick={() => setState({ kind: 'idle' })}
            className="cursor-pointer text-red-400/70 hover:text-red-400"
            aria-label="Chiudi errore"
          >
            <X size={16} />
          </button>
        </div>
      )}
    </div>
  )
}
