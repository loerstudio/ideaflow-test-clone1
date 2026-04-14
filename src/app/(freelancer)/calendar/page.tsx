// src/app/(freelancer)/calendar/page.tsx
import Link from 'next/link'
import { Plus } from 'lucide-react'
import { getActiveWorkspace } from '@/lib/workspace/queries'
import { getPosts } from '@/lib/posts/queries'
import CalendarView from '@/components/calendar/CalendarView'

export default async function CalendarPage() {
  const workspace = await getActiveWorkspace()

  if (!workspace) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-center">
        <p className="mb-4 text-[var(--text-muted)]">
          Nessun workspace selezionato.
        </p>
        <Link
          href="/clients"
          className="rounded-[9999px] bg-[var(--accent)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--accent-hover)]"
        >
          Crea il tuo primo workspace
        </Link>
      </div>
    )
  }

  const posts = await getPosts(workspace.id)

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-[var(--text-primary)]">
          Calendario
        </h1>
        <Link
          href="/posts/new"
          className="flex items-center gap-2 rounded-[9999px] bg-[var(--accent)] px-4 py-1.5 text-sm font-medium text-white transition-colors hover:bg-[var(--accent-hover)]"
        >
          <Plus size={14} />
          Nuovo post
        </Link>
      </div>
      <CalendarView posts={posts} />
    </div>
  )
}
