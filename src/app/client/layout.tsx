// src/app/client/layout.tsx
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { LogOut } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { signOut } from '@/lib/auth/actions'
import NotificationBell from '@/components/notifications/NotificationBell'
import { getNotifications, getUnreadNotificationsCount } from '@/lib/notifications/queries'

export default async function ClientLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('users')
    .select('role')
    .eq('id', user.id)
    .single()

  if (profile?.role !== 'client') redirect('/dashboard')

  const [notifications, unread] = await Promise.all([
    getNotifications(),
    getUnreadNotificationsCount(),
  ])

  return (
    <div className="min-h-screen bg-[var(--background)]">
      <header className="border-b border-[var(--border)] bg-[var(--surface)]/80 backdrop-blur-xl">
        <div className="flex items-center justify-between px-6 py-3">
          <div className="flex items-center gap-3 leading-tight">
            <div
              className="flex h-9 w-9 items-center justify-center rounded-[10px] shrink-0 transition-transform hover:scale-105"
              style={{
                background: 'var(--gradient-accent)',
                boxShadow: '0 0 16px rgba(168,85,247,0.35)',
              }}
            >
              <span className="text-sm font-bold text-white">I</span>
            </div>
            <div className="flex flex-col leading-tight">
              <span className="font-display text-base font-semibold tracking-tight text-[var(--text-primary)]">
                IdeaFlow
              </span>
              <span
                className="mt-0.5 inline-flex w-fit items-center rounded-[9999px] bg-[var(--accent-subtle)] px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[var(--accent)]"
                aria-label="Ruolo: cliente"
              >
                Cliente
              </span>
            </div>
          </div>
          <nav className="flex items-center gap-1">
            {[
              { href: '/client/calendar', label: 'Calendario' },
              { href: '/client/chat', label: 'Chat' },
              { href: '/client/ideas', label: 'Idee' },
              { href: '/client/appointments', label: 'Appuntamenti' },
            ].map(({ href, label }) => (
              <Link
                key={href}
                href={href}
                className="rounded-[8px] px-3 py-1.5 text-sm text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--text-primary)]"
              >
                {label}
              </Link>
            ))}

            <div className="ml-2 flex items-center gap-1 border-l border-[var(--border)] pl-2">
              <NotificationBell
                initialNotifications={notifications}
                initialUnread={unread}
                currentUserId={user.id}
              />
              <form action={signOut}>
                <button
                  type="submit"
                  className="flex cursor-pointer items-center gap-1.5 rounded-[8px] px-3 py-1.5 text-sm text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--text-primary)]"
                  aria-label="Esci"
                >
                  <LogOut size={14} />
                  Esci
                </button>
              </form>
            </div>
          </nav>
        </div>
      </header>
      <main className="p-8">{children}</main>
    </div>
  )
}
