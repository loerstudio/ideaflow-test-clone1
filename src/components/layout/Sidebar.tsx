// src/components/layout/Sidebar.tsx
'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard,
  Calendar,
  Users,
  MessageSquare,
  Lightbulb,
  CalendarCheck,
  LogOut,
} from 'lucide-react'
import { signOut } from '@/lib/auth/actions'
import UnreadBadge from '@/components/chat/UnreadBadge'

interface Props {
  chatUnread?: number
  workspaceIds?: string[]
  currentUserId?: string
  ideasPending?: number
  appointmentsPending?: number
  role?: 'freelancer' | 'client'
}

const NAV_ITEMS = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/calendar', label: 'Calendario', icon: Calendar },
  { href: '/clients', label: 'Clienti', icon: Users },
]

function StaticBadge({ count }: { count: number }) {
  if (count === 0) return null
  return (
    <span className="ml-auto min-w-[18px] rounded-[9999px] bg-[var(--accent)] px-1.5 py-0.5 text-center text-[10px] font-bold leading-none text-white">
      {count > 99 ? '99+' : count}
    </span>
  )
}

export default function Sidebar({
  chatUnread = 0,
  workspaceIds = [],
  currentUserId = '',
  ideasPending = 0,
  appointmentsPending = 0,
  role = 'freelancer',
}: Props) {
  const pathname = usePathname()

  const linkClass = (href: string) => {
    const isActive = pathname === href || pathname.startsWith(href + '/')
    return `flex items-center gap-3 rounded-[8px] px-3 py-2 text-sm transition-colors cursor-pointer ${
      isActive
        ? 'bg-[var(--accent-subtle)] text-[var(--accent)] border-l-2 border-[var(--accent)]'
        : 'text-[var(--text-muted)] hover:bg-[var(--surface-2)] hover:text-[var(--text-primary)]'
    }`
  }

  return (
    <aside className="flex w-56 flex-col border-r border-[var(--border)] bg-[var(--surface)]/80 backdrop-blur-xl">
      <div className="flex items-center gap-3 px-4 py-5">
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
            className="mt-0.5 inline-flex w-fit items-center rounded-[9999px] px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider"
            style={{
              background: role === 'freelancer'
                ? 'var(--gradient-accent)'
                : 'var(--accent-subtle)',
              color: role === 'freelancer' ? '#fff' : 'var(--accent)',
            }}
            aria-label={role === 'freelancer' ? 'Ruolo: admin' : 'Ruolo: cliente'}
          >
            {role === 'freelancer' ? 'Admin' : 'Cliente'}
          </span>
        </div>
      </div>

      <nav className="flex-1 px-2 flex flex-col gap-0.5">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => (
          <Link key={href} href={href} className={linkClass(href)}>
            <Icon size={16} />
            {label}
          </Link>
        ))}

        <div className="my-2 border-t border-[var(--border)]" />

        <Link href="/chat" className={linkClass('/chat')}>
          <MessageSquare size={16} />
          Chat
          <UnreadBadge
            initialCount={chatUnread}
            workspaceIds={workspaceIds}
            currentUserId={currentUserId}
          />
        </Link>

        <Link href="/ideas" className={linkClass('/ideas')}>
          <Lightbulb size={16} />
          Idee
          <StaticBadge count={ideasPending} />
        </Link>

        <Link href="/appointments" className={linkClass('/appointments')}>
          <CalendarCheck size={16} />
          Appuntamenti
          <StaticBadge count={appointmentsPending} />
        </Link>
      </nav>

      <div className="p-2">
        <form action={signOut}>
          <button
            type="submit"
            className="flex w-full cursor-pointer items-center gap-3 rounded-[8px] px-3 py-2 text-sm text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--text-primary)]"
          >
            <LogOut size={16} />
            Esci
          </button>
        </form>
      </div>
    </aside>
  )
}
