// src/components/calendar/CalendarDay.tsx
import Link from 'next/link'
import type { PostWithVersions } from '@/lib/types'

const STATUS_COLORS: Record<string, string> = {
  draft: '#E0DDD7',
  ready: '#F5E6D8',
  published: '#C2703A',
  rejected: '#FCA5A5',
}

const STATUS_TEXT: Record<string, string> = {
  draft: '#6B6560',
  ready: '#A85C2E',
  published: '#ffffff',
  rejected: '#991b1b',
}

interface Props {
  day: number | null
  isToday: boolean
  posts: PostWithVersions[]
}

export default function CalendarDay({ day, isToday, posts }: Props) {
  if (day === null) {
    return <div className="min-h-[90px] bg-[var(--background)]" />
  }

  return (
    <div className="min-h-[90px] bg-[var(--background)] p-1">
      <span
        className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-medium ${
          isToday
            ? 'bg-[var(--accent)] text-white'
            : 'text-[var(--text-muted)]'
        }`}
      >
        {day}
      </span>
      <div className="mt-0.5 flex flex-col gap-0.5">
        {posts.slice(0, 3).map((post) => (
          <Link
            key={post.id}
            href={`/posts/${post.id}/edit`}
            className="truncate rounded px-1 py-0.5 text-xs leading-tight"
            style={{
              backgroundColor: STATUS_COLORS[post.status] ?? STATUS_COLORS.draft,
              color: STATUS_TEXT[post.status] ?? STATUS_TEXT.draft,
            }}
          >
            {post.title}
          </Link>
        ))}
        {posts.length > 3 && (
          <span className="text-xs text-[var(--text-muted)]">
            +{posts.length - 3}
          </span>
        )}
      </div>
    </div>
  )
}
