// src/app/(freelancer)/posts/[id]/page.tsx
//
// Preview freelancer del post: stesso layout che vede il cliente + azioni admin
// (Modifica, Cancella, Sottometti a review, Pubblica).

import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { Pencil, Trash2, Send, CheckCircle } from 'lucide-react'
import { getPostWithMedia } from '@/lib/posts/queries'
import { getActiveWorkspace } from '@/lib/workspace/queries'
import { createClient } from '@/lib/supabase/server'
import PostActions from '@/components/posts/PostActions'
import PublishControls, { type SocialAccountLite } from '@/components/posts/PublishControls'
import MediaThumbnail from '@/components/media/MediaThumbnail'
import PostStatusBadge from '@/components/posts/PostStatusBadge'
import type { Platform } from '@/lib/types'

// IdeaFlow short platform code → Postiz raw identifier used in social_account.platform
const PLATFORM_TO_POSTIZ: Record<string, string> = {
  instagram: 'instagram-standalone',
  tiktok:    'tiktok',
  linkedin:  'linkedin',
  facebook:  'facebook',
  x:         'x',
}

async function getFirstEnabledAccount(
  workspaceId: string,
  postizPlatform: string,
): Promise<SocialAccountLite | null> {
  const supabase = await createClient()
  const { data } = await supabase
    .from('social_account')
    .select('id, label, profile, platform')
    .eq('workspace_id', workspaceId)
    .eq('platform', postizPlatform)
    .eq('disabled', false)
    .limit(1)
    .maybeSingle<SocialAccountLite>()
  return data
}

const PLATFORM_LABEL: Record<Platform, string> = {
  instagram: 'Instagram',
  linkedin:  'LinkedIn',
  facebook:  'Facebook',
  tiktok:    'TikTok',
  x:         'X',
}

interface Props {
  params: Promise<{ id: string }>
}

export default async function PostDetailPage({ params }: Props) {
  const { id } = await params
  const [post, workspace] = await Promise.all([getPostWithMedia(id), getActiveWorkspace()])
  if (!workspace) redirect('/clients')
  if (!post) notFound()

  // Resolve the first instagram post_version + matching enabled social_account.
  // Slice 1 targets only IG; multi-platform comes in PR2.
  const instagramVersion = post.post_versions.find((v) => v.platform === 'instagram')
  const instagramAccount = instagramVersion
    ? await getFirstEnabledAccount(workspace.id, PLATFORM_TO_POSTIZ.instagram)
    : null
  const canPublishToInstagram =
    post.status === 'approved' &&
    instagramVersion !== undefined &&
    instagramAccount !== null &&
    instagramVersion.media.length > 0

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      {/* Header */}
      <header className="animate-mount flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <div className="mb-2 flex items-center gap-2">
            <PostStatusBadge status={post.status} />
            {post.scheduled_at && (
              <span className="text-xs text-[var(--text-muted)]">
                · {new Date(post.scheduled_at).toLocaleString('it-IT', {
                  weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
                })}
              </span>
            )}
          </div>
          <h1 className="font-display text-3xl font-bold tracking-tighter text-[var(--text-primary)]">
            {post.title}
          </h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">{workspace.name}</p>
        </div>
        <div className="flex shrink-0 gap-2">
          <Link
            href={`/posts/${post.id}/edit`}
            className="flex cursor-pointer items-center gap-1.5 rounded-[9999px] border border-[var(--border)] px-3 py-1.5 text-xs font-medium text-[var(--text-muted)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
          >
            <Pencil size={12} />
            Modifica
          </Link>
          <PostActions postId={post.id} currentStatus={post.status} />
        </div>
      </header>

      {/* Publish to Instagram via Postiz (only when approved + IG version + IG account + media) */}
      {canPublishToInstagram && instagramVersion && instagramAccount && (
        <section
          aria-label="Pubblicazione su Instagram"
          className="animate-mount flex flex-col gap-2 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="text-sm">
            <p className="font-medium text-[var(--text-primary)]">Pronto da pubblicare</p>
            <p className="text-xs text-[var(--text-muted)]">
              Account collegato: <strong className="font-mono">@{instagramAccount.profile ?? instagramAccount.label}</strong>
            </p>
          </div>
          <PublishControls
            postId={post.id}
            versionId={instagramVersion.id}
            account={instagramAccount}
          />
        </section>
      )}

      {/* Versioni per piattaforma */}
      {post.post_versions.length === 0 ? (
        <p className="text-sm text-[var(--text-muted)]">Nessuna versione piattaforma.</p>
      ) : (
        <div className="flex flex-col gap-6">
          {post.post_versions.map((v, i) => (
            <article
              key={v.id}
              className="card-premium animate-mount"
              style={{ animationDelay: `${i * 60}ms` }}
            >
              <div className="p-5">
                <header className="mb-3 flex items-center gap-2">
                  <span
                    className="rounded-[9999px] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white"
                    style={{ background: 'var(--gradient-accent)' }}
                  >
                    {PLATFORM_LABEL[v.platform as Platform] ?? v.platform}
                  </span>
                </header>

                {/* Media */}
                {v.media && v.media.length > 0 && (
                  <div className="mb-4 flex flex-wrap gap-2">
                    {v.media.map((m) => (
                      <MediaThumbnail key={m.id} asset={m} size={128} />
                    ))}
                  </div>
                )}

                {/* Caption */}
                <div className="rounded-[12px] bg-[var(--surface-2)] p-4">
                  <p className="whitespace-pre-wrap text-sm leading-relaxed text-[var(--text-primary)]">
                    {v.caption || (
                      <span className="italic text-[var(--text-muted)]">(nessuna caption)</span>
                    )}
                  </p>
                  {v.hashtags.length > 0 && (
                    <p className="mt-3 flex flex-wrap gap-x-1.5 gap-y-1 font-mono text-xs text-[var(--accent)]">
                      {v.hashtags.map((h) => (
                        <span key={h}>{h.startsWith('#') ? h : `#${h}`}</span>
                      ))}
                    </p>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Feedback cliente */}
      {post.post_approvals.length > 0 && (
        <section className="animate-mount">
          <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Feedback cliente
          </h2>
          <ul className="flex flex-col gap-2">
            {post.post_approvals.map((a) => (
              <li
                key={a.id}
                className="flex items-start gap-3 rounded-[12px] border border-[var(--border)] bg-[var(--surface-2)]/60 p-3"
              >
                <div
                  className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px]"
                  style={{
                    background: a.status === 'approved'
                      ? 'rgba(16,185,129,0.15)'
                      : a.status === 'rejected'
                      ? 'rgba(239,68,68,0.15)'
                      : 'rgba(245,158,11,0.15)',
                    color: a.status === 'approved'
                      ? '#10B981'
                      : a.status === 'rejected'
                      ? '#EF4444'
                      : '#F59E0B',
                  }}
                >
                  <CheckCircle size={13} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-[var(--text-primary)]">
                    {a.status === 'approved' && 'Cliente ha approvato'}
                    {a.status === 'rejected' && 'Cliente ha chiesto modifiche / rifiutato'}
                    {a.status === 'pending' && 'In attesa di risposta'}
                  </p>
                  {a.comment && (
                    <p className="mt-1 whitespace-pre-wrap text-xs text-[var(--text-muted)]">
                      {a.comment}
                    </p>
                  )}
                  <p className="mt-1 font-mono text-[10px] text-[var(--text-muted)]">
                    {new Date(a.updated_at).toLocaleString('it-IT')}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Suggerimenti azioni */}
      {post.status === 'draft' && (
        <div className="flex items-center gap-3 rounded-[12px] border border-[var(--accent)]/30 bg-[var(--accent-subtle)] p-4 text-sm text-[var(--accent)]">
          <Send size={16} />
          <span>
            Il post è in <strong>bozza</strong>. Clicca &quot;Sottometti&quot; sopra per mandarlo in review al cliente.
          </span>
        </div>
      )}

      {post.status === 'changes_requested' && (
        <div className="flex items-center gap-3 rounded-[12px] border border-amber-500/30 bg-amber-500/5 p-4 text-sm text-amber-300">
          <Pencil size={16} />
          <span>
            Il cliente ha chiesto <strong>modifiche</strong>. Leggi il feedback e aggiorna il post.
          </span>
        </div>
      )}

      {/* Link torna al calendario */}
      <div className="flex items-center justify-between border-t border-[var(--border)] pt-4">
        <Link href="/calendar" className="text-xs text-[var(--text-muted)] hover:text-[var(--accent)]">
          ← Torna al calendario
        </Link>
        <span className="font-mono text-[10px] text-[var(--text-muted)]">
          ID: {post.id.slice(0, 8)}
          <Trash2 size={0} />
        </span>
      </div>
    </div>
  )
}
