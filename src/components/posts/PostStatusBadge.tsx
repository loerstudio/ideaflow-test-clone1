import type { PostStatus } from '@/lib/types'

const LABELS: Record<PostStatus, string> = {
  draft:              'Bozza',
  submitted:          'In review',
  changes_requested:  'Modifiche richieste',
  approved:           'Approvato',
  rejected:           'Rifiutato',
  scheduled:          'Programmato',
  published:          'Pubblicato',
  failed:             'Errore pubblicazione',
}

const STYLES: Record<PostStatus, string> = {
  draft:              'bg-[var(--surface-2)] text-[var(--text-muted)] border border-[var(--border)]',
  submitted:          'bg-[var(--accent-subtle)] text-[var(--accent)]',
  changes_requested:  'text-amber-300',
  approved:           'text-emerald-400',
  rejected:           'text-red-400',
  scheduled:          'text-sky-400',
  published:          'text-white',
  failed:             'text-red-500',
}

const INLINE_STYLES: Record<PostStatus, React.CSSProperties> = {
  draft:              {},
  submitted:          {},
  changes_requested:  { background: 'rgba(245,158,11,0.10)' },
  approved:           { background: 'rgba(16,185,129,0.10)' },
  rejected:           { background: 'rgba(239,68,68,0.10)' },
  scheduled:          { background: 'rgba(14,165,233,0.10)' },
  published:          { background: 'linear-gradient(135deg, #A855F7, #6D28D9)' },
  failed:             { background: 'rgba(239,68,68,0.18)' },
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
