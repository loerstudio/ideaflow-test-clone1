// src/app/client/calendar/page.tsx
//
// Spazio cliente: post da approvare in evidenza + lista altri post.

import { Sparkles, Inbox } from 'lucide-react'
import { getClientPosts } from '@/lib/posts/client-queries'
import PostApprovalCard from '@/components/client/PostApprovalCard'

export const dynamic = 'force-dynamic'

export default async function ClientCalendarPage() {
  const posts = await getClientPosts()

  const toApprove = posts.filter(
    (p) => p.status === 'submitted' || p.status === 'changes_requested',
  )
  const inProgress = posts.filter(
    (p) => p.status === 'approved' || p.status === 'scheduled',
  )
  const done = posts.filter((p) => p.status === 'published')

  return (
    <div className="mx-auto max-w-3xl">
      {/* Hero header */}
      <header className="mb-8 animate-mount">
        <h1 className="font-display text-3xl font-bold tracking-tighter text-[var(--text-primary)]">
          Spazio cliente
        </h1>
        <p className="mt-1 text-sm text-[var(--text-muted)]">
          Approva i post che il tuo Social Media Manager ti propone.
        </p>
      </header>

      {/* Sezione "Da approvare" — priorità massima */}
      <section className="mb-10 animate-mount" style={{ animationDelay: '60ms' }}>
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
            <Sparkles size={12} />
            Da approvare
            {toApprove.length > 0 && (
              <span
                className="ml-1 rounded-[9999px] px-2 py-0.5 text-[10px] font-bold text-white"
                style={{ background: 'var(--gradient-accent)' }}
              >
                {toApprove.length}
              </span>
            )}
          </h2>
        </div>

        {toApprove.length === 0 ? (
          <div
            className="flex flex-col items-center gap-3 rounded-[16px] border border-dashed border-[var(--border)] bg-[var(--surface)]/40 px-8 py-12 text-center"
          >
            <Inbox size={32} className="text-[var(--text-muted)]" />
            <p className="text-sm text-[var(--text-muted)]">
              Nessun post in attesa. Tutto in pari ✨
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {toApprove.map((post, i) => (
              <div
                key={post.id}
                className="animate-mount"
                style={{ animationDelay: `${120 + i * 60}ms` }}
              >
                <PostApprovalCard post={post} defaultExpanded />
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Sezione "Approvati / Programmati" */}
      {inProgress.length > 0 && (
        <section className="mb-10 animate-mount" style={{ animationDelay: '180ms' }}>
          <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            In programmazione · {inProgress.length}
          </h2>
          <div className="flex flex-col gap-3">
            {inProgress.map((post) => (
              <PostApprovalCard key={post.id} post={post} />
            ))}
          </div>
        </section>
      )}

      {/* Sezione "Pubblicati" */}
      {done.length > 0 && (
        <section className="animate-mount" style={{ animationDelay: '240ms' }}>
          <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Pubblicati · {done.length}
          </h2>
          <div className="flex flex-col gap-3">
            {done.slice(0, 10).map((post) => (
              <PostApprovalCard key={post.id} post={post} />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
