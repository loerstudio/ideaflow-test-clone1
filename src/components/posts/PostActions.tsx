'use client'

import { useTransition, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Send, CheckCircle, Trash2 } from 'lucide-react'
import { updatePostStatus } from '@/lib/posts/actions'
import { useToast } from '@/components/ui/Toast'
import type { PostStatus } from '@/lib/types'

interface Props {
  postId: string
  currentStatus: PostStatus
}

export default function PostActions({ postId, currentStatus }: Props) {
  const router = useRouter()
  const { toast } = { toast: useToast() }
  const [pending, startTransition] = useTransition()
  const [confirmingDelete, setConfirmingDelete] = useState(false)

  function changeStatus(next: PostStatus, label: string) {
    startTransition(async () => {
      try {
        await updatePostStatus(postId, next)
        toast.success(label)
        router.refresh()
      } catch (err) {
        toast.error('Errore', {
          description: err instanceof Error ? err.message : undefined,
        })
      }
    })
  }

  async function onDelete() {
    startTransition(async () => {
      try {
        const res = await fetch(`/api/posts/${postId}`, { method: 'DELETE' })
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        toast.success('Post eliminato')
        router.push('/calendar')
        router.refresh()
      } catch (err) {
        toast.error('Errore cancellazione', {
          description: err instanceof Error ? err.message : undefined,
        })
      }
    })
  }

  return (
    <div className="flex items-center gap-1.5">
      {currentStatus === 'draft' && (
        <button
          type="button"
          onClick={() => changeStatus('submitted', 'Post inviato al cliente')}
          disabled={pending}
          className="btn-shine flex cursor-pointer items-center gap-1.5 rounded-[9999px] px-3 py-1.5 text-xs font-semibold text-white transition-all disabled:opacity-50"
          style={{ background: 'var(--gradient-accent)', boxShadow: 'var(--shadow-glow)' }}
        >
          <Send size={12} />
          Sottometti
        </button>
      )}

      {currentStatus === 'approved' && (
        <button
          type="button"
          onClick={() => changeStatus('published', 'Post contrassegnato come pubblicato')}
          disabled={pending}
          className="flex cursor-pointer items-center gap-1.5 rounded-[9999px] px-3 py-1.5 text-xs font-semibold text-white transition-all disabled:opacity-50"
          style={{ background: 'linear-gradient(135deg, #10B981, #059669)' }}
        >
          <CheckCircle size={12} />
          Segna pubblicato
        </button>
      )}

      {!confirmingDelete ? (
        <button
          type="button"
          onClick={() => setConfirmingDelete(true)}
          aria-label="Cancella post"
          className="cursor-pointer rounded-[9999px] border border-[var(--border)] p-1.5 text-[var(--text-muted)] transition-colors hover:border-red-500/40 hover:text-red-400"
        >
          <Trash2 size={12} />
        </button>
      ) : (
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onDelete}
            disabled={pending}
            className="cursor-pointer rounded-[9999px] bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-500 disabled:opacity-50"
          >
            Conferma
          </button>
          <button
            type="button"
            onClick={() => setConfirmingDelete(false)}
            className="cursor-pointer rounded-[9999px] border border-[var(--border)] px-3 py-1.5 text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          >
            Annulla
          </button>
        </div>
      )}
    </div>
  )
}
