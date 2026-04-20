'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Check, MessageSquareText, X, ChevronDown, ChevronUp } from 'lucide-react'
import { approvePost, requestChanges, rejectPost } from '@/lib/posts/approval-actions'
import MediaThumbnail from '@/components/media/MediaThumbnail'
import PostStatusBadge from '@/components/posts/PostStatusBadge'
import type { PostWithMedia, Platform } from '@/lib/types'

interface Props {
  post: PostWithMedia
  /** Compatto per lista, espanso per dettaglio. */
  defaultExpanded?: boolean
}

const PLATFORM_LABEL: Record<Platform, string> = {
  instagram: 'Instagram',
  linkedin: 'LinkedIn',
  facebook: 'Facebook',
  tiktok: 'TikTok',
  x: 'X',
}

export default function PostApprovalCard({ post, defaultExpanded = false }: Props) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [expanded, setExpanded] = useState(defaultExpanded)
  const [activeTab, setActiveTab] = useState<Platform>(
    (post.post_versions[0]?.platform as Platform) ?? 'instagram',
  )
  const [showCommentBox, setShowCommentBox] = useState<'changes' | 'reject' | null>(null)
  const [comment, setComment] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [doneAction, setDoneAction] = useState<'approved' | 'changes' | 'rejected' | null>(null)

  const canAct = post.status === 'submitted' || post.status === 'changes_requested'
  const activeVersion = post.post_versions.find((v) => v.platform === activeTab) ?? post.post_versions[0]

  function handleAction(action: 'approve' | 'changes' | 'reject') {
    setError(null)
    startTransition(async () => {
      try {
        if (action === 'approve') {
          await approvePost(post.id)
          setDoneAction('approved')
        } else if (action === 'changes') {
          if (!comment.trim()) {
            setError('Scrivi cosa modificare prima di confermare.')
            return
          }
          await requestChanges(post.id, comment)
          setDoneAction('changes')
        } else {
          await rejectPost(post.id, comment.trim() || undefined)
          setDoneAction('rejected')
        }
        setShowCommentBox(null)
        setComment('')
        router.refresh()
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Errore')
      }
    })
  }

  return (
    <article className="card-premium">
      {/* Header */}
      <header className="flex items-center justify-between gap-3 border-b border-[var(--border)] px-5 py-3">
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-display text-base font-semibold tracking-tight text-[var(--text-primary)]">
            {post.title}
          </h3>
          {post.scheduled_at && (
            <p className="text-xs text-[var(--text-muted)]">
              Pianificato: {new Date(post.scheduled_at).toLocaleString('it-IT', {
                weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
              })}
            </p>
          )}
        </div>
        <PostStatusBadge status={post.status} />
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="cursor-pointer rounded-[8px] p-1.5 text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--text-primary)]"
          aria-label={expanded ? 'Riduci' : 'Espandi'}
        >
          {expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        </button>
      </header>

      {expanded && (
        <div className="flex flex-col gap-4 p-5">
          {/* Tab piattaforme */}
          {post.post_versions.length > 1 && (
            <div className="flex gap-1 overflow-x-auto border-b border-[var(--border)] pb-2">
              {post.post_versions.map((v) => {
                const p = v.platform as Platform
                const isActive = p === activeTab
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setActiveTab(p)}
                    className={`shrink-0 rounded-[8px] px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                      isActive
                        ? 'text-white'
                        : 'text-[var(--text-muted)] hover:bg-[var(--surface-2)]'
                    }`}
                    style={isActive ? { background: 'var(--gradient-accent)' } : {}}
                  >
                    {PLATFORM_LABEL[p] ?? p}
                  </button>
                )
              })}
            </div>
          )}

          {activeVersion && (
            <>
              {/* Media */}
              {activeVersion.media && activeVersion.media.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {activeVersion.media.map((m) => (
                    <MediaThumbnail key={m.id} asset={m} size={120} />
                  ))}
                </div>
              )}

              {/* Caption */}
              <div className="rounded-[12px] bg-[var(--surface-2)] p-4">
                <p className="whitespace-pre-wrap text-sm leading-relaxed text-[var(--text-primary)]">
                  {activeVersion.caption || (
                    <span className="italic text-[var(--text-muted)]">(nessun testo)</span>
                  )}
                </p>
                {activeVersion.hashtags.length > 0 && (
                  <p className="mt-3 flex flex-wrap gap-x-1.5 gap-y-1 font-mono text-xs text-[var(--accent)]">
                    {activeVersion.hashtags.map((h) => (
                      <span key={h}>{h.startsWith('#') ? h : `#${h}`}</span>
                    ))}
                  </p>
                )}
              </div>
            </>
          )}

          {/* Commento textarea (per changes_requested o reject) */}
          {canAct && showCommentBox && (
            <div className="flex flex-col gap-2">
              <label className="text-xs font-medium uppercase tracking-wide text-[var(--text-muted)]">
                {showCommentBox === 'changes' ? 'Cosa modificare?' : 'Motivo del rifiuto (opzionale)'}
              </label>
              <textarea
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                rows={3}
                placeholder={
                  showCommentBox === 'changes'
                    ? 'Es. cambia la prima frase della caption, prova un altro hashtag...'
                    : 'Spiega perché il post non va...'
                }
                className="rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
              />
            </div>
          )}

          {error && <p role="alert" className="text-sm text-red-400">{error}</p>}

          {/* Conferma */}
          {doneAction && (
            <p role="status" className="flex items-center gap-1.5 text-sm text-emerald-400">
              <Check size={14} />
              {doneAction === 'approved' && 'Post approvato.'}
              {doneAction === 'changes' && 'Modifiche richieste, il SMM è stato avvisato.'}
              {doneAction === 'rejected' && 'Post rifiutato.'}
            </p>
          )}

          {/* Action bar */}
          {canAct && !doneAction && (
            <div className="flex flex-wrap gap-2 pt-2">
              {showCommentBox ? (
                <>
                  <button
                    type="button"
                    onClick={() => handleAction(showCommentBox === 'changes' ? 'changes' : 'reject')}
                    disabled={pending}
                    className="cursor-pointer rounded-[9999px] px-4 py-2 text-sm font-semibold text-white transition-all disabled:opacity-50"
                    style={{
                      background: showCommentBox === 'changes'
                        ? 'linear-gradient(135deg, #F59E0B, #D97706)'
                        : 'linear-gradient(135deg, #EF4444, #DC2626)',
                    }}
                  >
                    {pending ? '…' : showCommentBox === 'changes' ? 'Invia richiesta' : 'Conferma rifiuto'}
                  </button>
                  <button
                    type="button"
                    onClick={() => { setShowCommentBox(null); setComment(''); setError(null) }}
                    className="cursor-pointer rounded-[9999px] border border-[var(--border)] px-4 py-2 text-sm text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  >
                    Annulla
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => handleAction('approve')}
                    disabled={pending}
                    className="flex cursor-pointer items-center gap-1.5 rounded-[9999px] px-4 py-2 text-sm font-semibold text-white transition-all disabled:opacity-50"
                    style={{
                      background: 'linear-gradient(135deg, #10B981, #059669)',
                      boxShadow: '0 0 16px rgba(16,185,129,0.25)',
                    }}
                  >
                    <Check size={14} />
                    Approva
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowCommentBox('changes')}
                    className="flex cursor-pointer items-center gap-1.5 rounded-[9999px] border border-amber-500/40 bg-amber-500/10 px-4 py-2 text-sm font-medium text-amber-300 hover:bg-amber-500/20"
                  >
                    <MessageSquareText size={14} />
                    Richiedi modifiche
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowCommentBox('reject')}
                    className="flex cursor-pointer items-center gap-1.5 rounded-[9999px] border border-[var(--border)] px-4 py-2 text-sm text-[var(--text-muted)] hover:text-red-400 hover:border-red-500/40"
                  >
                    <X size={14} />
                    Rifiuta
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      )}
    </article>
  )
}
