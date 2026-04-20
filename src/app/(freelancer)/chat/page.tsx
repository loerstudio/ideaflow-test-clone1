// src/app/(freelancer)/chat/page.tsx
import Link from 'next/link'
import { MessageSquare } from 'lucide-react'
import { getWorkspaces } from '@/lib/workspace/queries'
import { getWorkspacesWithLastMessage } from '@/lib/chat/queries'

export default async function ChatPage() {
  const workspaces = await getWorkspaces()
  const workspaceIds = workspaces.map((w) => w.id)
  const previews = await getWorkspacesWithLastMessage(workspaceIds)

  return (
    <div className="max-w-2xl">
      <h1 className="mb-8 font-display text-3xl font-bold tracking-tighter text-[var(--text-primary)] animate-mount">
        Chat
      </h1>

      {previews.length === 0 ? (
        <p className="text-sm text-[var(--text-muted)]">
          Nessun workspace. Crea un workspace nella pagina Clienti per iniziare.
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          {previews.map((ws, i) => (
            <li key={ws.id} className="animate-mount" style={{ animationDelay: `${i * 40}ms` }}>
              <Link
                href={`/chat/${ws.id}`}
                className="flex items-center gap-4 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-4 transition-colors hover:border-[var(--accent)] hover:bg-[var(--accent-subtle)]"
              >
                <div
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[8px]"
                  style={{ background: 'linear-gradient(135deg, var(--accent), var(--accent-dark))' }}
                >
                  <MessageSquare size={18} className="text-white" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-[var(--text-primary)]">{ws.name}</p>
                  {ws.lastMessage ? (
                    <p className="truncate text-xs text-[var(--text-muted)]">
                      {ws.lastMessage.content}
                    </p>
                  ) : (
                    <p className="text-xs text-[var(--text-muted)]">Nessun messaggio</p>
                  )}
                </div>
                {ws.unreadCount > 0 && (
                  <span className="min-w-[20px] rounded-[9999px] bg-red-500 px-1.5 py-0.5 text-center text-[10px] font-bold text-white">
                    {ws.unreadCount}
                  </span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
