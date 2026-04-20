// PAGINA DEMO/TEST per pipeline upload media (Agente 2).
// TODO: rimuovere o spostare in /posts/new quando integrato definitivamente.

import Link from 'next/link'
import { getActiveWorkspace } from '@/lib/workspace/queries'
import { listWorkspaceMedia, getMediaSignedUrl } from '@/lib/media/queries'
import MediaTestClient from './MediaTestClient'

export const dynamic = 'force-dynamic'

export default async function MediaTestPage() {
  const workspace = await getActiveWorkspace()

  if (!workspace) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-center">
        <p className="mb-4 text-[var(--text-muted)]">
          Nessun workspace attivo. Creane uno prima di testare upload media.
        </p>
        <Link href="/clients" className="text-[var(--accent)] hover:text-[var(--accent-hover)]">
          → Vai a Clienti
        </Link>
      </div>
    )
  }

  const recent = await listWorkspaceMedia(workspace.id, { limit: 12 })

  // Pre-fetch signed URL per le thumbnail (1 round-trip per asset, OK per MVP)
  const recentWithUrls = await Promise.all(
    recent.map(async (m) => ({
      ...m,
      thumb_url: m.thumbnail_path ? await getMediaSignedUrl(m.thumbnail_path, 600) : null,
    })),
  )

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-8">
        <h1 className="font-display text-3xl font-bold tracking-tighter text-[var(--text-primary)]">
          Test pipeline media
        </h1>
        <p className="mt-1 text-sm text-[var(--text-muted)]">
          Workspace: <span className="text-[var(--text-primary)]">{workspace.name}</span>
        </p>
        <p className="mt-2 text-xs text-[var(--text-muted)]">
          Pipeline: validate → exif strip → ffprobe → ffmpeg compress (se &gt;100MB) → thumbnail → storage upload → insert DB
        </p>
      </div>

      <MediaTestClient workspaceId={workspace.id} />

      <section className="mt-12">
        <h2 className="mb-4 text-xs font-medium uppercase tracking-wide text-[var(--text-muted)]">
          Ultimi media caricati ({recentWithUrls.length})
        </h2>

        {recentWithUrls.length === 0 ? (
          <p className="text-sm text-[var(--text-muted)]">Nessun media. Carica il primo qui sopra.</p>
        ) : (
          <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4">
            {recentWithUrls.map((m) => (
              <li
                key={m.id}
                className="flex flex-col gap-1 overflow-hidden rounded-[8px] border border-[var(--border)] bg-[var(--surface)] p-2"
              >
                {m.thumb_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={m.thumb_url}
                    alt={m.id}
                    className="aspect-square w-full rounded-[4px] object-cover"
                  />
                ) : (
                  <div className="aspect-square w-full rounded-[4px] bg-[var(--surface-2)]" />
                )}
                <div className="px-1 pb-1 text-[10px] text-[var(--text-muted)]">
                  <p className="truncate font-mono">{m.kind}</p>
                  <p>
                    {m.width && m.height ? `${m.width}×${m.height}` : '—'}
                    {m.duration_seconds ? ` · ${m.duration_seconds.toFixed(1)}s` : ''}
                  </p>
                  <p>{(m.file_size_bytes / 1024 / 1024).toFixed(1)} MB</p>
                  <p className={m.exif_stripped ? 'text-emerald-400' : 'text-amber-400'}>
                    {m.exif_stripped ? '✓ exif stripped' : '⚠ exif present'}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
