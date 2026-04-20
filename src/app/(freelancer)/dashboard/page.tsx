import Link from 'next/link'
import { Plus, Clock, CheckCircle, AlertCircle, TrendingUp, PieChart } from 'lucide-react'
import { getActiveWorkspace } from '@/lib/workspace/queries'
import { getPosts } from '@/lib/posts/queries'
import PostStatusBadge from '@/components/posts/PostStatusBadge'
import ActivityChart from '@/components/dashboard/ActivityChart'
import PlatformDonut from '@/components/dashboard/PlatformDonut'
import StatusBars from '@/components/dashboard/StatusBars'
import type { Platform, PostStatus } from '@/lib/types'

const PLATFORM_COLORS: Record<Platform, string> = {
  instagram: '#E1306C',
  linkedin:  '#0A66C2',
  facebook:  '#1877F2',
  tiktok:    '#00F2EA',
  x:         '#E2E8F0',
}

const WEEKDAY_LABELS = ['Dom', 'Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab']

export default async function DashboardPage() {
  const workspace = await getActiveWorkspace()

  if (!workspace) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-center animate-mount">
        <p className="mb-4 text-[var(--text-muted)]">Nessun workspace. Inizia creandone uno.</p>
        <Link
          href="/clients"
          className="btn-shine cursor-pointer rounded-[9999px] px-4 py-2 text-sm font-semibold text-white transition-all"
          style={{ background: 'var(--gradient-accent)', boxShadow: 'var(--shadow-glow)' }}
        >
          Crea workspace
        </Link>
      </div>
    )
  }

  const posts = await getPosts(workspace.id)
  const now = new Date()
  const in7Days = new Date(now); in7Days.setDate(in7Days.getDate() + 7)

  const upcoming = posts.filter(
    (p) => p.scheduled_at && new Date(p.scheduled_at) >= now && new Date(p.scheduled_at) <= in7Days && p.status !== 'published',
  )
  const pendingApproval = posts.filter(
    (p) => p.status === 'submitted' && p.post_approvals.some((a) => a.status === 'pending'),
  )
  const drafts = posts.filter((p) => p.status === 'draft')

  // ═══ Activity chart — conta post scheduled per giorno, ultimi 7 gg ═══
  const activityData = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(now)
    d.setDate(d.getDate() - (6 - i))
    d.setHours(0, 0, 0, 0)
    const next = new Date(d); next.setDate(next.getDate() + 1)
    const count = posts.filter((p) => {
      if (!p.scheduled_at) return false
      const t = new Date(p.scheduled_at).getTime()
      return t >= d.getTime() && t < next.getTime()
    }).length
    return {
      date: WEEKDAY_LABELS[d.getDay()],
      count,
      isToday: i === 6,
    }
  })

  // ═══ Platform donut ═══
  const platformCounts: Record<Platform, number> = { instagram: 0, linkedin: 0, facebook: 0, tiktok: 0, x: 0 }
  for (const p of posts) {
    for (const v of p.post_versions) platformCounts[v.platform as Platform]++
  }
  const platformSlices = (Object.entries(platformCounts) as [Platform, number][]).map(([platform, count]) => ({
    platform,
    count,
    color: PLATFORM_COLORS[platform],
  }))
  const totalVersions = platformSlices.reduce((a, s) => a + s.count, 0)

  // ═══ Status bars ═══
  const statusCounts = posts.reduce<Record<string, number>>((acc, p) => {
    acc[p.status] = (acc[p.status] ?? 0) + 1
    return acc
  }, {})
  const allStatusRows: Array<{ status: PostStatus; count: number; label: string; color: string }> = [
    { status: 'draft',             count: statusCounts.draft ?? 0,             label: 'Bozze',               color: '#6B6B7F' },
    { status: 'submitted',         count: statusCounts.submitted ?? 0,         label: 'In review',           color: '#A855F7' },
    { status: 'changes_requested', count: statusCounts.changes_requested ?? 0, label: 'Modifiche richieste', color: '#F59E0B' },
    { status: 'approved',          count: statusCounts.approved ?? 0,          label: 'Approvati',           color: '#10B981' },
    { status: 'scheduled',         count: statusCounts.scheduled ?? 0,         label: 'Programmati',         color: '#0EA5E9' },
    { status: 'published',         count: statusCounts.published ?? 0,         label: 'Pubblicati',          color: '#C084FC' },
  ]
  const statusRows = allStatusRows.filter(
    (r) => r.count > 0 || r.status === 'draft' || r.status === 'submitted' || r.status === 'published',
  )

  const statCards = [
    { label: 'In scadenza (7gg)',     value: upcoming.length,       icon: Clock,        color: '#0EA5E9' },
    { label: 'In attesa approvazione', value: pendingApproval.length, icon: AlertCircle,  color: '#F59E0B' },
    { label: 'Bozze',                  value: drafts.length,          icon: CheckCircle,  color: '#A855F7' },
  ]

  return (
    <div className="flex flex-col gap-8">
      {/* Header */}
      <div className="flex items-center justify-between animate-mount">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tighter text-[var(--text-primary)]">Dashboard</h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">{workspace.name}</p>
        </div>
        <Link
          href="/posts/new"
          className="btn-shine flex cursor-pointer items-center gap-2 rounded-[9999px] px-4 py-1.5 text-sm font-semibold text-white transition-all"
          style={{ background: 'var(--gradient-accent)', boxShadow: 'var(--shadow-glow)' }}
        >
          <Plus size={14} />
          Nuovo post
        </Link>
      </div>

      {/* Stat cards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {statCards.map(({ label, value, icon: Icon, color }, i) => (
          <div
            key={label}
            className="card-premium animate-mount cursor-default p-5"
            style={{ animationDelay: `${i * 40}ms` }}
          >
            <div className="flex items-center gap-2 text-[var(--text-muted)]">
              <Icon size={15} style={{ color }} />
              <span className="text-xs font-medium uppercase tracking-wide">{label}</span>
            </div>
            <p
              className="mt-3 font-display text-4xl font-bold tracking-tighter"
              style={{
                background: 'var(--gradient-accent)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
              }}
            >
              {value}
            </p>
          </div>
        ))}
      </section>

      {/* Charts row */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Activity chart — span 2 */}
        <div className="card-premium animate-mount lg:col-span-2" style={{ animationDelay: '120ms' }}>
          <div className="relative overflow-hidden rounded-[16px]">
            {/* Pattern sottofondo */}
            <div className="pattern-grid-lines pattern-fade absolute inset-0 opacity-60" aria-hidden />
            <div className="relative p-5">
              <div className="mb-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <TrendingUp size={14} className="text-[var(--accent)]" />
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    Attività · ultimi 7 giorni
                  </h2>
                </div>
                <span className="font-mono text-[10px] text-[var(--text-muted)]">
                  {activityData.reduce((a, d) => a + d.count, 0)} post programmati
                </span>
              </div>
              <ActivityChart data={activityData} />
            </div>
          </div>
        </div>

        {/* Platform donut */}
        <div className="card-premium animate-mount" style={{ animationDelay: '180ms' }}>
          <div className="relative overflow-hidden rounded-[16px]">
            <div className="pattern-dots pattern-fade absolute inset-0 opacity-60" aria-hidden />
            <div className="relative p-5">
              <div className="mb-4 flex items-center gap-2">
                <PieChart size={14} className="text-[var(--accent)]" />
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Distribuzione piattaforme
                </h2>
              </div>
              <PlatformDonut slices={platformSlices} total={totalVersions} />
            </div>
          </div>
        </div>
      </section>

      {/* Status bars + Post in scadenza row */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-5">
        {/* Status bars — span 2 */}
        <div className="card-premium animate-mount lg:col-span-2" style={{ animationDelay: '240ms' }}>
          <div className="relative overflow-hidden rounded-[16px]">
            <div className="pattern-diagonal absolute inset-0 opacity-70" aria-hidden />
            <div className="relative p-5">
              <h2 className="mb-4 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Stato post
              </h2>
              <StatusBars rows={statusRows} />
            </div>
          </div>
        </div>

        {/* Upcoming posts — span 3 */}
        <div className="card-premium animate-mount lg:col-span-3" style={{ animationDelay: '300ms' }}>
          <div className="p-5">
            <h2 className="mb-4 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              <Clock size={12} />
              Post in scadenza questa settimana
            </h2>

            {upcoming.length === 0 ? (
              <p className="py-6 text-center text-sm text-[var(--text-muted)]">
                Nessun post programmato nei prossimi 7 giorni.
              </p>
            ) : (
              <ul className="flex flex-col gap-2">
                {upcoming.map((post, i) => (
                  <li
                    key={post.id}
                    className="animate-mount flex items-center justify-between rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)]/60 p-3 transition-all hover:border-[var(--border-hover)]"
                    style={{ animationDelay: `${340 + i * 40}ms` }}
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-[var(--text-primary)]">{post.title}</p>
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
            )}
          </div>
        </div>
      </section>

      {posts.length === 0 && (
        <div
          className="card-premium animate-mount p-8 text-center"
          style={{ animationDelay: '120ms' }}
        >
          <p className="mb-4 text-sm text-[var(--text-muted)]">Nessun post ancora. Crea il primo.</p>
          <Link
            href="/posts/new"
            className="btn-shine inline-block cursor-pointer rounded-[9999px] px-4 py-2 text-sm font-semibold text-white transition-all"
            style={{ background: 'var(--gradient-accent)', boxShadow: 'var(--shadow-glow)' }}
          >
            Crea post
          </Link>
        </div>
      )}
    </div>
  )
}
