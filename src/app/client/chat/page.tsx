// src/app/client/chat/page.tsx
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getClientWorkspace } from '@/lib/workspace/queries'
import { getMessages } from '@/lib/chat/queries'
import { markAsRead } from '@/lib/chat/actions'
import MessageList from '@/components/chat/MessageList'
import MessageForm from '@/components/chat/MessageForm'

export default async function ClientChatPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const workspace = await getClientWorkspace()
  if (!workspace) {
    return (
      <div>
        <h1 className="text-2xl font-semibold text-[var(--text-primary)]">Chat</h1>
        <p className="mt-4 text-sm text-[var(--text-muted)]">
          Non sei ancora associato a un workspace. Contatta il tuo freelancer.
        </p>
      </div>
    )
  }

  const messages = await getMessages(workspace.id)
  await markAsRead(workspace.id)

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <div className="animate-mount">
        <h1 className="font-display text-3xl font-bold tracking-tighter text-[var(--text-primary)]">Chat</h1>
        <p className="mt-1 text-sm text-[var(--text-muted)]">Workspace: {workspace.name}</p>
      </div>

      <div
        className="animate-mount flex flex-col gap-4 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-4"
        style={{ animationDelay: '60ms' }}
      >
        <div className="min-h-[300px]">
          <MessageList messages={messages} currentUserId={user.id} />
        </div>
        <MessageForm workspaceId={workspace.id} />
      </div>
    </div>
  )
}
