// src/app/client/layout.tsx
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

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

  return (
    <div className="min-h-screen bg-[var(--background)]">
      <header className="border-b border-[var(--border)] bg-[var(--surface)]">
        <div className="flex items-center justify-between px-6 py-3">
          <span className="text-base font-semibold text-[var(--text-primary)]">IdeaFlow</span>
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
          </nav>
        </div>
      </header>
      <main className="p-8">{children}</main>
    </div>
  )
}
