'use client'

import { useEffect, useRef, useState, useTransition } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  Bell,
  CheckCheck,
  CheckCircle2,
  Lightbulb,
  MessageSquareText,
  Send,
  Sparkles,
  XCircle,
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { markNotificationRead, markAllNotificationsRead } from '@/lib/notifications/actions'
import type { Notification, NotificationType } from '@/lib/notifications/queries'

interface Props {
  initialNotifications: Notification[]
  initialUnread: number
  currentUserId: string
}

const TYPE_ICON: Record<NotificationType, typeof Bell> = {
  post_submitted:         Send,
  post_approved:          CheckCircle2,
  post_changes_requested: MessageSquareText,
  post_rejected:          XCircle,
  idea_submitted:         Lightbulb,
  idea_approved:          Sparkles,
  idea_rejected:          XCircle,
}

const TYPE_COLOR: Record<NotificationType, string> = {
  post_submitted:         '#A855F7',
  post_approved:          '#10B981',
  post_changes_requested: '#F59E0B',
  post_rejected:          '#EF4444',
  idea_submitted:         '#F59E0B',
  idea_approved:          '#10B981',
  idea_rejected:          '#EF4444',
}

function timeAgo(iso: string): string {
  const s = Math.floor((Date.now() - new Date(iso).getTime()) / 1000)
  if (s < 60) return 'ora'
  if (s < 3600) return `${Math.floor(s / 60)} min fa`
  if (s < 86400) return `${Math.floor(s / 3600)} h fa`
  return `${Math.floor(s / 86400)} g fa`
}

export default function NotificationBell({ initialNotifications, initialUnread, currentUserId }: Props) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [notifications, setNotifications] = useState(initialNotifications)
  const [unread, setUnread] = useState(initialUnread)
  const [pending, startTransition] = useTransition()
  const wrapperRef = useRef<HTMLDivElement>(null)

  // Realtime subscription
  useEffect(() => {
    if (!currentUserId) return
    const supabase = createClient()
    const channel = supabase
      .channel(`notif_${currentUserId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `recipient_id=eq.${currentUserId}`,
        },
        (payload) => {
          const n = payload.new as Notification
          setNotifications((curr) => [n, ...curr].slice(0, 20))
          setUnread((c) => c + 1)
        },
      )
      .subscribe()
    return () => {
      void supabase.removeChannel(channel)
    }
  }, [currentUserId])

  // Close on outside click
  useEffect(() => {
    if (!open) return
    function onClickOutside(e: MouseEvent) {
      if (!wrapperRef.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onClickOutside)
    return () => document.removeEventListener('mousedown', onClickOutside)
  }, [open])

  function onItemClick(n: Notification) {
    if (!n.read_at) {
      setNotifications((curr) =>
        curr.map((x) => (x.id === n.id ? { ...x, read_at: new Date().toISOString() } : x)),
      )
      setUnread((c) => Math.max(0, c - 1))
      startTransition(() => {
        void markNotificationRead(n.id)
      })
    }
    if (n.link) {
      setOpen(false)
      router.push(n.link)
    }
  }

  function onMarkAllRead() {
    const now = new Date().toISOString()
    setNotifications((curr) => curr.map((n) => (n.read_at ? n : { ...n, read_at: now })))
    setUnread(0)
    startTransition(() => {
      void markAllNotificationsRead()
    })
  }

  return (
    <div ref={wrapperRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={`Notifiche${unread > 0 ? ` (${unread} non lette)` : ''}`}
        aria-expanded={open}
        className="relative cursor-pointer rounded-[10px] p-2 text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--text-primary)]"
      >
        <Bell size={16} />
        {unread > 0 && (
          <span
            className="absolute -right-0.5 -top-0.5 flex min-w-[16px] items-center justify-center rounded-[9999px] px-1 text-[9px] font-bold leading-none text-white"
            style={{
              background: 'var(--gradient-accent)',
              boxShadow: '0 0 8px rgba(168,85,247,0.6)',
              height: 16,
            }}
          >
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      {open && (
        <div
          role="menu"
          className="animate-mount absolute right-0 top-[calc(100%+6px)] z-50 w-[360px] max-w-[92vw] overflow-hidden rounded-[14px] border border-[var(--border)] bg-[var(--surface)] backdrop-blur-xl"
          style={{ boxShadow: 'var(--shadow-elevation)' }}
        >
          <header className="flex items-center justify-between border-b border-[var(--border)] px-4 py-3">
            <h3 className="font-display text-sm font-semibold text-[var(--text-primary)]">Notifiche</h3>
            {unread > 0 && (
              <button
                type="button"
                onClick={onMarkAllRead}
                disabled={pending}
                className="flex cursor-pointer items-center gap-1 rounded-[8px] px-2 py-1 text-[10px] font-medium text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--accent)] disabled:opacity-50"
              >
                <CheckCheck size={12} />
                Segna tutte come lette
              </button>
            )}
          </header>

          {notifications.length === 0 ? (
            <p className="px-4 py-8 text-center text-xs text-[var(--text-muted)]">
              Nessuna notifica. Qui arriveranno approvazioni, richieste e aggiornamenti.
            </p>
          ) : (
            <ul className="max-h-[400px] overflow-y-auto">
              {notifications.map((n) => {
                const Icon = TYPE_ICON[n.type]
                const color = TYPE_COLOR[n.type]
                const isUnread = !n.read_at
                const rowClass = `flex cursor-pointer items-start gap-3 border-b border-[var(--border)] px-4 py-3 transition-colors last:border-b-0 ${
                  isUnread ? 'bg-[var(--accent-subtle)]/40' : ''
                } hover:bg-[var(--surface-2)]`
                const rowInner = (
                  <>
                    <div
                      className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px]"
                      style={{ background: `${color}22`, color }}
                    >
                      <Icon size={13} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p
                        className={`text-xs ${
                          isUnread ? 'font-semibold text-[var(--text-primary)]' : 'text-[var(--text-muted)]'
                        }`}
                      >
                        {n.title}
                      </p>
                      {n.body && (
                        <p className="mt-0.5 truncate text-[11px] text-[var(--text-muted)]">{n.body}</p>
                      )}
                      <p className="mt-0.5 font-mono text-[9px] text-[var(--text-muted)]">
                        {timeAgo(n.created_at)}
                      </p>
                    </div>
                    {isUnread && (
                      <span
                        className="mt-1.5 h-2 w-2 shrink-0 rounded-full"
                        style={{ background: 'var(--accent)', boxShadow: '0 0 6px rgba(168,85,247,0.8)' }}
                      />
                    )}
                  </>
                )
                return (
                  <li key={n.id}>
                    {n.link ? (
                      <Link href={n.link} onClick={() => onItemClick(n)} className={rowClass}>
                        {rowInner}
                      </Link>
                    ) : (
                      <button type="button" onClick={() => onItemClick(n)} className={`w-full text-left ${rowClass}`}>
                        {rowInner}
                      </button>
                    )}
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}
