// src/app/(freelancer)/layout.tsx
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getWorkspaces } from '@/lib/workspace/queries'
import { getTotalUnreadCount } from '@/lib/chat/queries'
import { getPendingCount as getIdeasPendingCount } from '@/lib/ideas/queries'
import { getProposedByClientCount } from '@/lib/appointments/queries'
import Sidebar from '@/components/layout/Sidebar'
import TopBar from '@/components/layout/TopBar'

export default async function FreelancerLayout({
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

  if (profile?.role !== 'freelancer') redirect('/client/calendar')

  const [workspaces, chatUnread, ideasPending, appointmentsPending] = await Promise.all([
    getWorkspaces(),
    getTotalUnreadCount(),
    getIdeasPendingCount(),
    getProposedByClientCount(),
  ])

  return (
    <div className="flex min-h-screen bg-[var(--background)]">
      <Sidebar
        chatUnread={chatUnread}
        workspaceIds={workspaces.map((w) => w.id)}
        currentUserId={user.id}
        ideasPending={ideasPending}
        appointmentsPending={appointmentsPending}
        role="freelancer"
      />
      <div className="flex flex-1 flex-col overflow-hidden">
        <TopBar />
        <main className="flex-1 overflow-y-auto p-8">{children}</main>
      </div>
    </div>
  )
}
