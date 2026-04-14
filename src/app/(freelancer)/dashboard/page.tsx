// src/app/(freelancer)/dashboard/page.tsx
import Link from 'next/link'
import { Plus, Clock, CheckCircle, AlertCircle } from 'lucide-react'
import { getActiveWorkspace } from '@/lib/workspace/queries'
import { getPosts } from '@/lib/posts/queries'
import PostStatusBadge from '@/components/posts/PostStatusBadge'

export default async function DashboardPage() {
  const workspace = await getActiveWorkspace()

  if (!workspace) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-center">
        <p className="mb-4 text-[var(--text-muted)]">
          Nessun workspace. Inizia creandone uno.
        </p>
        <Link
          href="/clients"
          className="rounded-[9999px] bg-[var(--accent)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--accent-hover)]"
        >
          Crea workspace
        </Link>
      </div>
    )
  }

  const posts = await getPosts(workspace.id)

  const now = new Date()
  const in7Days = new Date(now)
  in7Days.setDate(in7Days.getDate() + 7)

  const upcoming = posts.filter(
    (p) =>
      p.scheduled_at &&
      new Date(p.scheduled_at) >= now &&
      new Date(p.scheduled_at) <= in7Days &&
      p.status !== 'published'
  )

  const pendingApproval = posts.filter(
    (p) =>
      p.status === 'ready' &&
      p.post_approvals.some((a) => a.status === 'pending')
  )

  const drafts = posts.filter((p) => p.status === 'draft')

  return (
    <div>
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-[var(--text-primary)]">
            Dashboard
          </h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">{workspace.name}</p>
        </div>
        <Link
          href="/posts/new"
          className="flex items-center gap-2 rounded-[9999px] bg-[var(--accent)] px-4 py-1.5 text-sm font-medium text-white transition-colors hover:bg-[var(--accent-hover)]"
        >
          <Plus size={14} />
          Nuovo post
        </Link>
      </div>

      {/* Statistiche */}
      <div className="mb-8 grid grid-cols-3 gap-4">
        <div className="rounded-[8px] border border-[var(--border)] bg-[var(--surface)] p-4">
          <div className="flex items-center gap-2 text-[var(--text-muted)]">
            <Clock size={16} />
            <span className="text-xs font-medium">In scadenza (7 giorni)</span>
          </div>
          <p className="mt-2 text-3xl font-semibold text-[var(--text-primary)]">
            {upcoming.length}
          </p>
        </div>

        <div className="rounded-[8px] border border-[var(--border)] bg-[var(--surface)] p-4">
          <div className="flex items-center gap-2 text-[var(--text-muted)]">
            <AlertCircle size={16} />
            <span className="text-xs font-medium">In attesa approvazione</span>
          </div>
          <p className="mt-2 text-3xl font-semibold text-[var(--text-primary)]">
            {pendingApproval.length}
          </p>
        </div>

        <div className="rounded-[8px] border border-[var(--border)] bg-[var(--surface)] p-4">
          <div className="flex items-center gap-2 text-[var(--text-muted)]">
            <CheckCircle size={16} />
            <span className="text-xs font-medium">Bozze</span>
          </div>
          <p className="mt-2 text-3xl font-semibold text-[var(--text-primary)]">
            {drafts.length}
          </p>
        </div>
      </div>

      {/* Post in scadenza */}
      {upcoming.length > 0 && (
        <section>
          <h2 className="mb-4 text-sm font-medium text-[var(--text-muted)]">
            Post in scadenza questa settimana
          </h2>
          <ul className="flex flex-col gap-2">
            {upcoming.map((post) => (
              <li
                key={post.id}
                className="flex items-center justify-between rounded-[8px] border border-[var(--border)] bg-[var(--surface)] p-3"
              >
                <div>
                  <p className="text-sm font-medium text-[var(--text-primary)]">
                    {post.title}
                  </p>
                  {post.scheduled_at && (
                    <p className="text-xs text-[var(--text-muted)]">
                      {new Date(post.scheduled_at).toLocaleDateString('it-IT', {
                        weekday: 'short',
                        day: 'numeric',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                  )}
                </div>
                <PostStatusBadge status={post.status} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {posts.length === 0 && (
        <div className="rounded-[8px] border border-dashed border-[var(--border)] p-8 text-center">
          <p className="mb-4 text-sm text-[var(--text-muted)]">
            Nessun post ancora. Crea il primo.
          </p>
          <Link
            href="/posts/new"
            className="rounded-[9999px] bg-[var(--accent)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--accent-hover)]"
          >
            Crea post
          </Link>
        </div>
      )}
    </div>
  )
}
