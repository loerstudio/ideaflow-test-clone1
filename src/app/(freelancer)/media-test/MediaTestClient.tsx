'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { CheckCircle, AlertCircle } from 'lucide-react'
import MediaUploader from '@/components/media/MediaUploader'
import type { MediaAsset } from '@/lib/types'

interface Result {
  asset: MediaAsset
  warnings: string[]
}

export default function MediaTestClient({ workspaceId }: { workspaceId: string }) {
  const router = useRouter()
  const [last, setLast] = useState<Result | null>(null)

  return (
    <div className="flex flex-col gap-4">
      <MediaUploader
        workspaceId={workspaceId}
        onUploaded={(asset, warnings) => {
          setLast({ asset, warnings })
          router.refresh() // ricarica lista server-side
        }}
      />

      {last && (
        <div className="rounded-[8px] border border-[var(--border)] bg-[var(--surface)] p-4 text-sm">
          <div className="mb-2 flex items-center gap-2 text-emerald-400">
            <CheckCircle size={16} />
            <span className="font-medium">Upload completato</span>
          </div>

          <dl className="grid grid-cols-[max-content_1fr] gap-x-4 gap-y-1 font-mono text-xs text-[var(--text-muted)]">
            <dt>id</dt>            <dd className="break-all text-[var(--text-primary)]">{last.asset.id}</dd>
            <dt>kind</dt>          <dd>{last.asset.kind}</dd>
            <dt>mime</dt>          <dd>{last.asset.mime_type}</dd>
            <dt>storage_path</dt>  <dd className="break-all">{last.asset.storage_path}</dd>
            <dt>thumbnail</dt>     <dd className="break-all">{last.asset.thumbnail_path ?? '—'}</dd>
            <dt>size</dt>          <dd>{(last.asset.file_size_bytes / 1024 / 1024).toFixed(2)} MB</dd>
            <dt>dimensions</dt>    <dd>{last.asset.width && last.asset.height ? `${last.asset.width}×${last.asset.height}` : '—'}</dd>
            <dt>duration</dt>      <dd>{last.asset.duration_seconds != null ? `${last.asset.duration_seconds.toFixed(2)}s` : '—'}</dd>
            <dt>exif_stripped</dt> <dd>{last.asset.exif_stripped ? '✓' : '✗'}</dd>
            <dt>processing</dt>    <dd>{last.asset.processing_status}</dd>
          </dl>

          {last.warnings.length > 0 && (
            <div className="mt-3 border-t border-[var(--border)] pt-3">
              <p className="mb-1 flex items-center gap-1 text-xs font-medium text-amber-400">
                <AlertCircle size={12} /> Warning
              </p>
              <ul className="list-disc pl-5 text-xs text-amber-300">
                {last.warnings.map((w, i) => (
                  <li key={i}>{w}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
