import Link from 'next/link'
import { Plus } from 'lucide-react'
import WorkspaceSwitcher from './WorkspaceSwitcher'
import NotificationBell from '@/components/notifications/NotificationBell'
import { createClient } from '@/lib/supabase/server'
import { getWorkspaces, getActiveWorkspace } from '@/lib/workspace/queries'
import { getNotifications, getUnreadNotificationsCount } from '@/lib/notifications/queries'

export default async function TopBar() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  const [workspaces, activeWorkspace, notifications, unread] = await Promise.all([
    getWorkspaces(),
    getActiveWorkspace(),
    getNotifications(),
    getUnreadNotificationsCount(),
  ])

  return (
    <header className="flex items-center justify-between border-b border-[var(--border)] bg-[var(--surface)]/80 px-6 py-3 backdrop-blur-xl">
      <WorkspaceSwitcher workspaces={workspaces} activeWorkspace={activeWorkspace} />
      <div className="flex items-center gap-2">
        {user && (
          <NotificationBell
            initialNotifications={notifications}
            initialUnread={unread}
            currentUserId={user.id}
          />
        )}
        <Link
          href="/posts/new"
          className="btn-shine flex cursor-pointer items-center gap-2 rounded-[9999px] px-4 py-1.5 text-sm font-semibold text-white transition-[background,box-shadow]"
          style={{
            background: 'var(--gradient-accent)',
            boxShadow: '0 0 16px var(--accent-glow)',
          }}
        >
          <Plus size={14} />
          Nuovo post
        </Link>
      </div>
    </header>
  )
}
