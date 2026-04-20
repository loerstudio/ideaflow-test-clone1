import Link from 'next/link'
import { Plus } from 'lucide-react'
import { getActiveWorkspace } from '@/lib/workspace/queries'
import { getPosts } from '@/lib/posts/queries'
import CalendarView from '@/components/calendar/CalendarView'

export default async function CalendarPage() {
  const workspace = await getActiveWorkspace()

  if (!workspace) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-center animate-mount">
        <p className="mb-4 text-[var(--text-muted)]">Nessun workspace selezionato.</p>
        <Link href="/clients"
          className="cursor-pointer rounded-[9999px] px-4 py-2 text-sm font-semibold text-white transition-all"
          style={{ background: 'linear-gradient(135deg, #A855F7, #6D28D9)' }}>
          Crea il tuo primo workspace
        </Link>
      </div>
    )
  }

  const posts = await getPosts(workspace.id)

  return (
    <div>
      <div className="mb-6 flex items-center justify-between animate-mount">
        <h1 className="font-display text-3xl font-bold tracking-tighter text-[var(--text-primary)]">Calendario</h1>
        <Link href="/posts/new"
          className="flex cursor-pointer items-center gap-2 rounded-[9999px] px-4 py-1.5 text-sm font-semibold text-white transition-all"
          style={{ background: 'linear-gradient(135deg, #A855F7, #6D28D9)', boxShadow: '0 0 16px rgba(168,85,247,0.25)' }}>
          <Plus size={14} />
          Nuovo post
        </Link>
      </div>
      <div className="animate-mount" style={{ animationDelay: '60ms' }}>
        <CalendarView posts={posts} />
      </div>
    </div>
  )
}
