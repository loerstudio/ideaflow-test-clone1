// src/components/posts/PostStatusBadge.tsx
import type { PostStatus } from '@/lib/types'

const LABELS: Record<PostStatus, string> = {
  draft: 'Bozza',
  ready: 'Pronto',
  published: 'Pubblicato',
  rejected: 'Rifiutato',
}

const STYLES: Record<PostStatus, string> = {
  draft: 'bg-[var(--surface)] text-[var(--text-muted)] border border-[var(--border)]',
  ready: 'bg-[var(--accent-light)] text-[var(--accent)]',
  published: 'bg-[var(--accent)] text-white',
  rejected: 'bg-red-100 text-red-700',
}

interface Props {
  status: PostStatus
}

export default function PostStatusBadge({ status }: Props) {
  return (
    <span
      className={`inline-flex items-center rounded-[9999px] px-2 py-0.5 text-xs font-medium ${STYLES[status]}`}
    >
      {LABELS[status]}
    </span>
  )
}
