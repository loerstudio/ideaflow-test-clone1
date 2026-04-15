import Link from 'next/link'
import type { PostWithVersions } from '@/lib/types'

const STATUS_BG: Record<string, string> = {
  draft:     'rgba(168,85,247,0.08)',
  ready:     'rgba(168,85,247,0.18)',
  published: 'linear-gradient(135deg, #A855F7, #6D28D9)',
  rejected:  'rgba(239,68,68,0.15)',
}

const STATUS_COLOR: Record<string, string> = {
  draft:     '#6D6D8A',
  ready:     '#A855F7',
  published: '#ffffff',
  rejected:  '#F87171',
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
        className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-medium`}
        style={isToday ? {
          background: 'linear-gradient(135deg, #A855F7, #6D28D9)',
          color: 'white',
        } : {
          color: 'var(--text-muted)',
        }}
      >
        {day}
      </span>
      <div className="mt-0.5 flex flex-col gap-0.5">
        {posts.slice(0, 3).map((post) => (
          <Link
            key={post.id}
            href={`/posts/${post.id}/edit`}
            className="truncate rounded px-1 py-0.5 text-xs leading-tight cursor-pointer"
            style={{
              background: STATUS_BG[post.status] ?? STATUS_BG.draft,
              color: STATUS_COLOR[post.status] ?? STATUS_COLOR.draft,
            }}
          >
            {post.title}
          </Link>
        ))}
        {posts.length > 3 && (
          <span className="text-xs text-[var(--text-muted)]">+{posts.length - 3}</span>
        )}
      </div>
    </div>
  )
}
