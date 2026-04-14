// src/components/layout/Sidebar.tsx
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { LayoutDashboard, Calendar, Users, LogOut } from 'lucide-react'

const NAV_ITEMS = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/calendar', label: 'Calendario', icon: Calendar },
  { href: '/clients', label: 'Clienti', icon: Users },
]

async function handleSignOut() {
  'use server'
  const supabase = await createClient()
  await supabase.auth.signOut()
  redirect('/login')
}

export default function Sidebar() {
  return (
    <aside className="flex w-56 flex-col border-r border-[var(--border)] bg-[var(--surface)]">
      <div className="px-4 py-6">
        <span className="text-lg font-semibold text-[var(--text-primary)]">IdeaFlow</span>
      </div>

      <nav className="flex-1 px-2 flex flex-col gap-0.5">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className="flex items-center gap-3 rounded-[8px] px-3 py-2 text-sm text-[var(--text-muted)] transition-colors hover:bg-[var(--background)] hover:text-[var(--text-primary)]"
          >
            <Icon size={16} />
            {label}
          </Link>
        ))}
      </nav>

      <div className="p-2">
        <form action={handleSignOut}>
          <button
            type="submit"
            className="flex w-full items-center gap-3 rounded-[8px] px-3 py-2 text-sm text-[var(--text-muted)] transition-colors hover:bg-[var(--background)] hover:text-[var(--text-primary)]"
          >
            <LogOut size={16} />
            Esci
          </button>
        </form>
      </div>
    </aside>
  )
}
