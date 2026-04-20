// src/app/(freelancer)/chat/[workspaceId]/page.tsx
import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getMessages } from '@/lib/chat/queries'
import { markAsRead } from '@/lib/chat/actions'
import { getWorkspaces } from '@/lib/workspace/queries'
import MessageList from '@/components/chat/MessageList'
import MessageForm from '@/components/chat/MessageForm'

interface Props {
  params: Promise<{ workspaceId: string }>
}

export default async function ChatThreadPage({ params }: Props) {
  const { workspaceId } = await params

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) notFound()

  const workspaces = await getWorkspaces()
  const workspace = workspaces.find((w) => w.id === workspaceId)
  if (!workspace) notFound()

  const messages = await getMessages(workspaceId)
  await markAsRead(workspaceId)

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <div className="animate-mount">
        <h1 className="font-display text-3xl font-bold tracking-tighter text-[var(--text-primary)]">
          Chat — {workspace.name}
        </h1>
      </div>

      <div
        className="animate-mount flex flex-col gap-4 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-4"
        style={{ animationDelay: '60ms' }}
      >
        <div className="min-h-[300px]">
          <MessageList messages={messages} currentUserId={user.id} />
        </div>
        <MessageForm workspaceId={workspaceId} />
      </div>
    </div>
  )
}
