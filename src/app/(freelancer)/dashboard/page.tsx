import Link from 'next/link'
import { Plus, Clock, CheckCircle, AlertCircle } from 'lucide-react'
import { getActiveWorkspace } from '@/lib/workspace/queries'
import { getPosts } from '@/lib/posts/queries'
import PostStatusBadge from '@/components/posts/PostStatusBadge'

export default async function DashboardPage() {
  const workspace = await getActiveWorkspace()

  if (!workspace) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-center animate-mount">
        <p className="mb-4 text-[var(--text-muted)]">Nessun workspace. Inizia creandone uno.</p>
        <Link
          href="/clients"
          className="cursor-pointer rounded-[9999px] px-4 py-2 text-sm font-semibold text-white transition-all"
          style={{ background: 'linear-gradient(135deg, #A855F7, #6D28D9)', boxShadow: '0 0 16px rgba(168,85,247,0.25)' }}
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
    (p) => p.scheduled_at && new Date(p.scheduled_at) >= now && new Date(p.scheduled_at) <= in7Days && p.status !== 'published'
  )
  const pendingApproval = posts.filter(
    (p) => p.status === 'ready' && p.post_approvals.some((a) => a.status === 'pending')
  )
  const drafts = posts.filter((p) => p.status === 'draft')

  const statCards = [
    { label: 'In scadenza (7gg)', value: upcoming.length, icon: Clock, delay: 0 },
    { label: 'In attesa approvazione', value: pendingApproval.length, icon: AlertCircle, delay: 40 },
    { label: 'Bozze', value: drafts.length, icon: CheckCircle, delay: 80 },
  ]

  return (
    <div>
      <div className="mb-8 flex items-center justify-between animate-mount">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">Dashboard</h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">{workspace.name}</p>
        </div>
        <Link
          href="/posts/new"
          className="flex cursor-pointer items-center gap-2 rounded-[9999px] px-4 py-1.5 text-sm font-semibold text-white transition-all"
          style={{ background: 'linear-gradient(135deg, #A855F7, #6D28D9)', boxShadow: '0 0 16px rgba(168,85,247,0.25)' }}
        >
          <Plus size={14} />
          Nuovo post
        </Link>
      </div>

      {/* Stat cards con stagger */}
      <div className="mb-8 grid grid-cols-3 gap-4">
        {statCards.map(({ label, value, icon: Icon, delay }) => (
          <div
            key={label}
            className="animate-mount rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-5 transition-all hover:border-[var(--border-hover)] cursor-default"
            style={{ animationDelay: `${delay}ms`, boxShadow: '0 2px 12px rgba(0,0,0,0.3)' }}
          >
            <div className="flex items-center gap-2 text-[var(--text-muted)]">
              <Icon size={15} />
              <span className="text-xs font-medium uppercase tracking-wide">{label}</span>
            </div>
            <p className="mt-3 text-3xl font-bold tracking-tight"
               style={{ background: 'linear-gradient(135deg, #A855F7, #6D28D9)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
              {value}
            </p>
          </div>
        ))}
      </div>

      {/* Post in scadenza */}
      {upcoming.length > 0 && (
        <section>
          <h2 className="mb-4 text-xs font-medium uppercase tracking-wide text-[var(--text-muted)]">
            Post in scadenza questa settimana
          </h2>
          <ul className="flex flex-col gap-2">
            {upcoming.map((post, i) => (
              <li
                key={post.id}
                className="animate-mount flex items-center justify-between rounded-[8px] border border-[var(--border)] bg-[var(--surface)] p-3 transition-all hover:border-[var(--border-hover)]"
                style={{ animationDelay: `${120 + i * 40}ms` }}
              >
                <div>
                  <p className="text-sm font-medium text-[var(--text-primary)]">{post.title}</p>
                  {post.scheduled_at && (
                    <p className="text-xs text-[var(--text-muted)]">
                      {new Date(post.scheduled_at).toLocaleDateString('it-IT', {
                        weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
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
        <div className="animate-mount rounded-[12px] border border-dashed border-[var(--border)] p-8 text-center"
             style={{ animationDelay: '120ms' }}>
          <p className="mb-4 text-sm text-[var(--text-muted)]">Nessun post ancora. Crea il primo.</p>
          <Link
            href="/posts/new"
            className="cursor-pointer rounded-[9999px] px-4 py-2 text-sm font-semibold text-white transition-all"
            style={{ background: 'linear-gradient(135deg, #A855F7, #6D28D9)' }}
          >
            Crea post
          </Link>
        </div>
      )}
    </div>
  )
}
