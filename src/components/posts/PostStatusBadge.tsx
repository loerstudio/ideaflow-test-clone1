import type { PostStatus } from '@/lib/types'

const LABELS: Record<PostStatus, string> = {
  draft: 'Bozza',
  ready: 'Pronto',
  published: 'Pubblicato',
  rejected: 'Rifiutato',
}

const STYLES: Record<PostStatus, string> = {
  draft:     'bg-[var(--surface-2)] text-[var(--text-muted)] border border-[var(--border)]',
  ready:     'bg-[var(--accent-subtle)] text-[var(--accent)]',
  published: 'text-white',
  rejected:  'text-red-400',
}

const INLINE_STYLES: Record<PostStatus, React.CSSProperties> = {
  draft:     {},
  ready:     {},
  published: { background: 'linear-gradient(135deg, #A855F7, #6D28D9)' },
  rejected:  { background: 'rgba(239,68,68,0.1)' },
}

interface Props {
  status: PostStatus
}

export default function PostStatusBadge({ status }: Props) {
  return (
    <span
      className={`inline-flex items-center rounded-[9999px] px-2 py-0.5 text-xs font-medium ${STYLES[status]}`}
      style={INLINE_STYLES[status]}
    >
      {LABELS[status]}
    </span>
  )
}
